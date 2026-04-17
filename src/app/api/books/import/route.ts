import { z } from "zod";

import { createBook } from "@/lib/server/book-service";
import { saveChapter } from "@/lib/server/services/chapter-service";
import { getStorageAdapter } from "@/lib/storage";

const chapterSchema = z.object({
  chapter: z.number().int().positive(),
  title: z.string().optional(),
  content: z.string().default(""),
  status: z.enum(["draft", "final"]).optional(),
});

const bookSchema = z.object({
  title: z.string().min(1),
  genre: z.string().min(1),
  theme: z.string().optional(),
  narrativePerspective: z.string().optional(),
  targetChapters: z.number().int().positive().max(2000),
  targetWords: z.number().int().positive().max(50000000).optional(),
  targetWordsPerChapter: z.number().int().positive().max(20000).optional(),
  synopsis: z.string().optional(),
  styleGuide: z.string().optional(),
  customForbiddenWords: z.array(z.string()).optional(),
});

const importPayloadSchema = z
  .object({
    title: z.string().optional(),
    genre: z.string().optional(),
    theme: z.string().optional(),
    narrativePerspective: z.string().optional(),
    targetChapters: z.number().optional(),
    targetWords: z.number().optional(),
    targetWordsPerChapter: z.number().optional(),
    synopsis: z.string().optional(),
    styleGuide: z.string().optional(),
    customForbiddenWords: z.array(z.string()).optional(),
    book: bookSchema.partial().optional(),
    chapters: z.array(chapterSchema).optional(),
    outline: z.unknown().optional(),
    timeline: z.unknown().optional(),
    setup: z
      .object({
        characters: z.unknown().optional(),
        world: z.unknown().optional(),
        events: z.unknown().optional(),
      })
      .optional(),
  })
  .passthrough();

export async function POST(request: Request) {
  const body = await request.json();
  const parsedPayload = importPayloadSchema.safeParse(body);

  if (!parsedPayload.success) {
    return Response.json(
      {
        error: "Invalid import payload",
        issues: parsedPayload.error.flatten(),
      },
      { status: 400 },
    );
  }

  const payload = parsedPayload.data;
  const bookInput = {
    title: payload.book?.title ?? payload.title,
    genre: payload.book?.genre ?? payload.genre,
    theme: payload.book?.theme ?? payload.theme,
    narrativePerspective:
      payload.book?.narrativePerspective ?? payload.narrativePerspective,
    targetChapters: payload.book?.targetChapters ?? payload.targetChapters,
    targetWords: payload.book?.targetWords ?? payload.targetWords,
    targetWordsPerChapter: payload.book?.targetWordsPerChapter ?? payload.targetWordsPerChapter,
    synopsis: payload.book?.synopsis ?? payload.synopsis,
    styleGuide: payload.book?.styleGuide ?? payload.styleGuide,
    customForbiddenWords: payload.book?.customForbiddenWords ?? payload.customForbiddenWords,
  };

  const validatedBook = bookSchema.safeParse(bookInput);
  if (!validatedBook.success) {
    return Response.json(
      {
        error: "Missing or invalid book fields",
        issues: validatedBook.error.flatten(),
      },
      { status: 400 },
    );
  }

  const book = await createBook(validatedBook.data);
  const storage = getStorageAdapter();

  if (payload.outline !== undefined) {
    await storage.writeText(`${book.id}/outline/chapters.json`, JSON.stringify(payload.outline, null, 2));
  }

  if (payload.timeline !== undefined) {
    await storage.writeText(`${book.id}/timeline/events.json`, JSON.stringify(payload.timeline, null, 2));
  }

  if (payload.setup?.characters !== undefined) {
    await storage.writeText(`${book.id}/setup/characters.json`, JSON.stringify(payload.setup.characters, null, 2));
  }
  if (payload.setup?.world !== undefined) {
    await storage.writeText(`${book.id}/setup/world.json`, JSON.stringify(payload.setup.world, null, 2));
  }
  if (payload.setup?.events !== undefined) {
    await storage.writeText(`${book.id}/setup/events.json`, JSON.stringify(payload.setup.events, null, 2));
  }

  const chapters = payload.chapters ?? [];
  const importedChapters = [...chapters].sort((a, b) => a.chapter - b.chapter);

  for (const chapter of importedChapters) {
    await saveChapter(book.id, chapter.chapter, {
      title: chapter.title,
      content: chapter.content,
      status: chapter.status ?? "draft",
    });
  }

  return Response.json(
    {
      book,
      imported: {
        chapters: importedChapters.length,
        hasOutline: payload.outline !== undefined,
        hasTimeline: payload.timeline !== undefined,
      },
    },
    { status: 201 },
  );
}