import { extractStoryStateBatch } from "@/lib/server/services/narrative-service";
import { listChapters } from "@/lib/server/services/chapter-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as {
    fromChapter?: number;
    toChapter?: number;
    force?: boolean;
  };

  const all = await extractStoryStateBatch(bookId);

  if (body.fromChapter || body.toChapter) {
    const from = body.fromChapter ?? 1;
    const to = body.toChapter ?? Number.MAX_SAFE_INTEGER;
    const states = all.filter((item) => item.chapter >= from && item.chapter <= to);
    return Response.json({ ok: true, states, total: all.length, extracted: states.length });
  }

  const chapters = await listChapters(bookId);
  return Response.json({ ok: true, states: all, total: chapters.length, extracted: all.length });
}
