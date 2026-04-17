import { getBook } from "@/lib/server/book-service";
import { aiGenerateOutline } from "@/lib/server/services/narrative-service";
import { getOutline, saveOutline } from "@/lib/server/services/studio-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { idea?: string };

  const current = await getOutline(bookId);
  if (current.length > 0) {
    return Response.json({ outline: current });
  }

  const config = await getBook(bookId);
  let generated = [] as Awaited<ReturnType<typeof aiGenerateOutline>>;

  try {
    generated = await aiGenerateOutline({
      title: config?.title || "未命名小说",
      genre: config?.genre || "未分类",
      targetChapters: config?.targetChapters || 12,
      idea: body.idea?.trim() || undefined,
    });
  } catch {
    generated = Array.from({ length: 12 }).map((_, idx) => {
      const chapter = idx + 1;
      return {
        chapter,
        title: `第${chapter}章`,
        purpose: "推进主线与人物弧光",
        dramaticFunction: "turning",
        summary: `第${chapter}章的自动生成概要。`,
      };
    });
  }

  await saveOutline(bookId, generated);
  return Response.json({ ok: true, outline: generated }, { status: 201 });
}
