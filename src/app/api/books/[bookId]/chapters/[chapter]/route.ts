import { z } from "zod";

import { getChapter, saveChapter } from "@/lib/server/services/chapter-service";

const chapterSchema = z.object({
  title: z.string().optional(),
  content: z.string().min(1),
  status: z.enum(["draft", "final"]).optional(),
});

function toChapter(raw: string): number | null {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const data = await getChapter(bookId, normalized);
  if (!data) {
    return Response.json({ error: "Chapter not found" }, { status: 404 });
  }

  return Response.json({ chapter: data });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = chapterSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const saved = await saveChapter(bookId, normalized, {
    title: parsed.data.title,
    content: parsed.data.content,
    status: parsed.data.status,
  });

  return Response.json({ chapter: saved });
}
