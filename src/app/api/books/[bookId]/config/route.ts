import { z } from "zod";

import { getBook, updateBookConfig } from "@/lib/server/book-service";

const configSchema = z.object({
  title: z.string().optional(),
  genre: z.string().optional(),
  theme: z.string().optional(),
  novel_theme: z.string().optional(),
  narrativePerspective: z.string().optional(),
  narrative_perspective: z.string().optional(),
  targetChapters: z.number().int().positive().max(2000).optional(),
  target_chapters: z.number().int().positive().max(2000).optional(),
  targetWords: z.number().int().positive().max(50000000).optional(),
  target_words: z.number().int().positive().max(50000000).optional(),
  targetWordsPerChapter: z.number().int().positive().max(100000).optional(),
  target_words_per_chapter: z.number().int().positive().max(100000).optional(),
  synopsis: z.string().optional(),
  protagonistId: z.string().optional(),
  protagonist_id: z.string().optional(),
  styleGuide: z.string().optional(),
  style_guide: z.string().optional(),
  forbidden: z.string().optional(),
  customForbiddenWords: z.array(z.string()).optional(),
  custom_forbidden_words: z.array(z.string()).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const config = await getBook(bookId);
  if (!config) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }
  return Response.json({
    config,
    ...config,
    theme: config.theme,
    novel_theme: config.theme,
    narrativePerspective: config.narrativePerspective,
    narrative_perspective: config.narrativePerspective,
    targetWords: config.targetWords,
    target_words: config.targetWords,
    target_chapters: config.targetChapters,
    target_words_per_chapter: config.targetWordsPerChapter,
    synopsis: config.synopsis,
    protagonist_id: config.protagonistId,
    style_guide: config.styleGuide,
    custom_forbidden_words: config.customForbiddenWords,
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = configSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid config payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const forbiddenArray = parsed.data.forbidden
    ? parsed.data.forbidden
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean)
    : undefined;

  const updated = await updateBookConfig(bookId, {
    title: parsed.data.title,
    genre: parsed.data.genre,
    theme: parsed.data.theme ?? parsed.data.novel_theme,
    narrativePerspective:
      parsed.data.narrativePerspective ?? parsed.data.narrative_perspective,
    targetChapters: parsed.data.targetChapters ?? parsed.data.target_chapters,
    targetWords: parsed.data.targetWords ?? parsed.data.target_words,
    targetWordsPerChapter: parsed.data.targetWordsPerChapter ?? parsed.data.target_words_per_chapter,
    synopsis: parsed.data.synopsis,
    protagonistId: parsed.data.protagonistId ?? parsed.data.protagonist_id,
    styleGuide: parsed.data.styleGuide ?? parsed.data.style_guide,
    customForbiddenWords:
      parsed.data.customForbiddenWords ?? parsed.data.custom_forbidden_words ?? forbiddenArray,
  });
  if (!updated) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }

  return Response.json({ ok: true, message: "配置已更新", config: updated });
}
