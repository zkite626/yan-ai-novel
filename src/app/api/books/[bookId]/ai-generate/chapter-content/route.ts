import { z } from "zod";

import { generateChapter } from "@/lib/server/services/chapter-service";
import { getOutline } from "@/lib/server/services/studio-service";

const schema = z.object({
  chapter: z.number().int().positive().optional(),
  chapter_number: z.number().int().positive().optional(),
  style_override: z.string().optional(),
}).refine((value) => value.chapter || value.chapter_number, {
  message: "chapter or chapter_number is required",
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid chapter content payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapterNumber = parsed.data.chapter_number ?? parsed.data.chapter;
  if (!chapterNumber) {
    return Response.json({ error: "chapter or chapter_number is required" }, { status: 400 });
  }
  const outline = await getOutline(bookId);
  const matched = outline.find((item) => item.chapter === chapterNumber);
  const chapter = await generateChapter(bookId, chapterNumber, matched);
  return Response.json({ ok: true, chapter }, { status: 201 });
}
