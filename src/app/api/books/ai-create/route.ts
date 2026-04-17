import { z } from "zod";

import { createBook, updateBookConfig } from "@/lib/server/book-service";
import {
  aiGenerateBookBlueprint,
  aiGenerateCharactersInit,
  aiGenerateOutline,
  aiGenerateProjectInit,
  aiGenerateSetup,
  aiGenerateWorldInit,
} from "@/lib/server/services/narrative-service";
import { saveOutline, saveSetup } from "@/lib/server/services/studio-service";

const aiCreateSchema = z.object({
  idea: z.string().min(8).max(5000),
  genreHint: z.string().max(100).optional(),
  toneHint: z.string().max(120).optional(),
  audienceHint: z.string().max(120).optional(),
  targetWordsHint: z.number().int().min(50000).max(3000000).optional(),
});

function pickFirstCharacterId(payload: unknown): string {
  if (!payload || typeof payload !== "object") {
    return "";
  }
  const list = (payload as { characters?: unknown[] }).characters;
  if (!Array.isArray(list) || list.length === 0) {
    return "";
  }
  const first = list[0];
  if (!first || typeof first !== "object") {
    return "";
  }
  const id = (first as { id?: unknown }).id;
  return typeof id === "string" ? id : "";
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as unknown;
  const parsed = aiCreateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid payload",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  try {
    const idea = parsed.data.idea.trim();

    const blueprint = await aiGenerateBookBlueprint({
      idea,
      genreHint: parsed.data.genreHint?.trim() || undefined,
      toneHint: parsed.data.toneHint?.trim() || undefined,
      audienceHint: parsed.data.audienceHint?.trim() || undefined,
      targetWordsHint: parsed.data.targetWordsHint,
    });

    const project = await aiGenerateProjectInit({
      bookTitle: blueprint.title,
      genre: blueprint.genre,
      idea,
    }).catch(() => ({
      synopsis: blueprint.synopsis,
      styleGuide: blueprint.styleGuide,
      targetWordsPerChapter: blueprint.targetWordsPerChapter,
    }));

    const [characters, world, setupPack] = await Promise.all([
      aiGenerateCharactersInit({ bookTitle: blueprint.title, genre: blueprint.genre, idea }).catch(() => ({ characters: [] })),
      aiGenerateWorldInit({ bookTitle: blueprint.title, genre: blueprint.genre, idea }).catch(() => ({
        world: {},
        locations: [],
        factions: [],
        world_rules: [],
      })),
      aiGenerateSetup({ bookTitle: blueprint.title, genre: blueprint.genre, idea }).catch(() => ({
        characters: { characters: [] },
        world: { world: {}, locations: [], factions: [], world_rules: [] },
        events: { events: [] },
      })),
    ]);

    const targetWordsPerChapter = Math.max(1200, Math.min(8000, project.targetWordsPerChapter || blueprint.targetWordsPerChapter));
    const targetWords = Math.max(50000, Math.min(3000000, blueprint.targetWords));
    const targetChapters = Math.max(8, Math.min(600, Math.ceil(targetWords / Math.max(1, targetWordsPerChapter))));

    const book = await createBook({
      title: blueprint.title,
      genre: blueprint.genre,
      theme: blueprint.theme,
      narrativePerspective: blueprint.narrativePerspective,
      targetWords,
      targetWordsPerChapter,
      targetChapters,
      synopsis: project.synopsis || blueprint.synopsis,
      styleGuide: project.styleGuide || blueprint.styleGuide,
    });

    const outlineTarget = Math.max(12, Math.min(30, Math.ceil(targetChapters * 0.2)));
    const outline = await aiGenerateOutline({
      title: blueprint.title,
      genre: blueprint.genre,
      targetChapters: outlineTarget,
      idea,
    }).catch(() => []);

    await saveSetup(book.id, "characters", characters);
    await saveSetup(book.id, "world", world);
    await saveSetup(book.id, "events", setupPack.events);
    await saveOutline(book.id, outline);

    const protagonistId = pickFirstCharacterId(characters) || pickFirstCharacterId(setupPack.characters);
    if (protagonistId) {
      await updateBookConfig(book.id, { protagonistId });
    }

    return Response.json(
      {
        ok: true,
        book,
        setup: {
          characters,
          world,
          events: setupPack.events,
        },
        outline,
      },
      { status: 201 },
    );
  } catch {
    return Response.json({ error: "AI 新建小说失败，请检查模型服务后重试" }, { status: 502 });
  }
}
