import { z } from "zod";

import { getChapterOutlines, setChapterOutlines } from "@/lib/server/services/narrative-service";

const schema = z.array(
  z.object({
    chapter: z.number().int().positive(),
    title: z.string().min(1),
    purpose: z.string().min(1),
    dramaticFunction: z.string().min(1),
    summary: z.string().min(1),
  }),
);

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const chapterOutlines = await getChapterOutlines(bookId);
  return Response.json({ chapterOutlines });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid chapter outlines payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  await setChapterOutlines(bookId, parsed.data);
  return Response.json({ ok: true });
}
