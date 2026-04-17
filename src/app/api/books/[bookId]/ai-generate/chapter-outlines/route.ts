import { aiGenerateDetailedOutlines, getChapterOutlines, setChapterOutlines } from "@/lib/server/services/narrative-service";
import { getOutline } from "@/lib/server/services/studio-service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;

  const existing = await getChapterOutlines(bookId);
  if (existing.length > 0) {
    return Response.json({ chapterOutlines: existing });
  }

  const outline = await getOutline(bookId);
  if (outline.length > 0) {
    await setChapterOutlines(bookId, outline);
    return Response.json({ chapterOutlines: outline }, { status: 201 });
  }

  const generated = await aiGenerateDetailedOutlines(bookId);
  const normalized = generated.map((item) => ({
    chapter: item.chapter,
    title: `第${item.chapter}章`,
    purpose: "推进主线",
    dramaticFunction: "turning",
    summary: item.sceneBeats.join("；"),
  }));
  await setChapterOutlines(bookId, normalized);

  return Response.json({ ok: true, chapterOutlines: normalized }, { status: 201 });
}
