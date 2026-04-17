import { getChapter, saveChapter } from "@/lib/server/services/chapter-service";

function toChapter(raw: string): number | null {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

export async function POST(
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

  const promoted = await saveChapter(bookId, normalized, {
    title: data.title,
    content: data.content,
    status: "final",
  });

  return Response.json({ chapter: promoted });
}
