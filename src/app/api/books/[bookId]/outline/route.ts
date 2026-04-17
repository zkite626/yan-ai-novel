import { z } from "zod";

import { getOutline, saveOutline } from "@/lib/server/services/studio-service";

const outlineItemSchema = z.object({
  chapter: z.number().int().positive(),
  title: z.string().min(1),
  purpose: z.string().min(1),
  dramaticFunction: z.string().min(1),
  summary: z.string().min(1),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const outline = await getOutline(bookId);
  return Response.json({ outline });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = z.array(outlineItemSchema).safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid outline payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  await saveOutline(bookId, parsed.data);
  return Response.json({ ok: true });
}
