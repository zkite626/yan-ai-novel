import { z } from "zod";

import { aiContinueOutline, continueWriting } from "@/lib/server/services/narrative-service";
import { getOutline, saveOutline } from "@/lib/server/services/studio-service";

const schema = z.object({
  count: z.number().int().min(1).max(50).default(3),
  idea: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid ai-continue outline payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const outline = await getOutline(bookId);
  let generated = [] as Awaited<ReturnType<typeof aiContinueOutline>>;

  try {
    generated = await aiContinueOutline(outline, parsed.data.count, parsed.data.idea?.trim() || undefined);
  } catch {
    generated = await continueWriting(bookId, parsed.data.count);
  }

  await saveOutline(bookId, [...outline, ...generated]);
  return Response.json({ ok: true, generated });
}
