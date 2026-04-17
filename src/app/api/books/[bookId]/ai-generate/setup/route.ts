import { getBook } from "@/lib/server/book-service";
import { updateBookConfig } from "@/lib/server/book-service";
import {
  aiGenerateCharactersInit,
  aiGenerateProjectInit,
  aiGenerateSetup,
  aiGenerateWorldInit,
} from "@/lib/server/services/narrative-service";
import { getSetup, saveSetup } from "@/lib/server/services/studio-service";

function hasMeaningfulSetup(value: unknown): boolean {
  if (!value || typeof value !== "object") {
    return false;
  }
  const text = JSON.stringify(value);
  return text.length > 24;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    bookTitle?: string;
    genre?: string;
    idea?: string;
    section?: "project" | "characters" | "world" | "all";
  };

  const section = body.section ?? "all";

  const existingCharacters = await getSetup(bookId, "characters");
  const existingWorld = await getSetup(bookId, "world");
  const existingEvents = await getSetup(bookId, "events");

  let characters = existingCharacters;
  let world = existingWorld;
  let events = existingEvents;

  const config = await getBook(bookId);
  const title = body.bookTitle?.trim() || config?.title || "未命名小说";
  const genre = body.genre?.trim() || config?.genre || "未分类";

  if (section === "project") {
    try {
      const project = await aiGenerateProjectInit({
        bookTitle: title,
        genre,
        idea: body.idea?.trim() || undefined,
      });
      const config = await updateBookConfig(bookId, {
        synopsis: project.synopsis,
        styleGuide: project.styleGuide,
        targetWordsPerChapter: project.targetWordsPerChapter,
      });
      return Response.json({ ok: true, section: "project", project: config });
    } catch {
      return Response.json({ error: "AI 初始化项目设定失败" }, { status: 502 });
    }
  }

  if (section === "characters") {
    try {
      const generated = await aiGenerateCharactersInit({
        bookTitle: title,
        genre,
        idea: body.idea?.trim() || undefined,
      });
      await saveSetup(bookId, "characters", generated);
      return Response.json({ ok: true, section: "characters", setup: generated });
    } catch {
      return Response.json({ error: "AI 初始化角色设定失败" }, { status: 502 });
    }
  }

  if (section === "world") {
    try {
      const generated = await aiGenerateWorldInit({
        bookTitle: title,
        genre,
        idea: body.idea?.trim() || undefined,
      });
      await saveSetup(bookId, "world", generated);
      return Response.json({ ok: true, section: "world", setup: generated });
    } catch {
      return Response.json({ error: "AI 初始化世界观失败" }, { status: 502 });
    }
  }

  if (!hasMeaningfulSetup(existingCharacters) || !hasMeaningfulSetup(existingWorld) || !hasMeaningfulSetup(existingEvents)) {
    try {
      const generated = await aiGenerateSetup({
        bookTitle: title,
        genre,
        idea: body.idea?.trim() || undefined,
      });
      characters = generated.characters;
      world = generated.world;
      events = generated.events;
    } catch {
      // Fall back to current setup payload when provider is unavailable.
    }
  }

  await saveSetup(bookId, "characters", characters);
  await saveSetup(bookId, "world", world);
  await saveSetup(bookId, "events", events);

  return Response.json({
    ok: true,
    setup: {
      characters,
      world,
      events,
    },
  });
}
