import { z } from "zod";

import { importChapterOutlines } from "@/lib/server/services/narrative-service";

const schema = z.object({
  text: z.string().min(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid chapter outlines import payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapterOutlines = await importChapterOutlines(bookId, parsed.data.text);
  return Response.json({ chapterOutlines }, { status: 201 });
}
