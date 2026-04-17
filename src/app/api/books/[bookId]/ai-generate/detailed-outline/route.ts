import { z } from "zod";

import {
  aiGenerateDetailedOutlineForChapter,
  aiGenerateDetailedOutlines,
} from "@/lib/server/services/narrative-service";

const schema = z.object({
  chapter: z.number().int().positive().optional(),
  chapter_number: z.number().int().positive().optional(),
  extra_points: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = (await request.json().catch(() => ({}))) as unknown;
  const parsed = schema.safeParse(body);

  if (parsed.success) {
    const chapter = parsed.data.chapter ?? parsed.data.chapter_number;
    if (chapter) {
      const detailedOutline = await aiGenerateDetailedOutlineForChapter(
        bookId,
        chapter,
        parsed.data.extra_points,
      );
      return Response.json({ ok: true, data: detailedOutline, detailedOutline }, { status: 201 });
    }
  }

  const detailedOutlines = await aiGenerateDetailedOutlines(bookId);
  return Response.json({ ok: true, detailedOutlines }, { status: 201 });
}
