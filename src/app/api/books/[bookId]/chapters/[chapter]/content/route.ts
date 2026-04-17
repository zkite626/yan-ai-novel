import { getChapter, saveChapter } from "@/lib/server/services/chapter-service";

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

  return Response.json({ content: data.content, chapter: data.chapter, status: data.status });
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

  const body = (await request.json()) as { content?: string; title?: string };
  if (!body.content?.trim()) {
    return Response.json({ error: "content is required" }, { status: 400 });
  }

  const saved = await saveChapter(bookId, normalized, {
    content: body.content,
    title: body.title,
    status: "draft",
  });

  return Response.json({ chapter: saved });
}
