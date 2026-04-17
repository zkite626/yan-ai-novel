import { z } from "zod";

import { extractStoryState } from "@/lib/server/services/narrative-service";

const schema = z.object({
  chapter: z.number().int().positive(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid extract-story-state payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const state = await extractStoryState(bookId, parsed.data.chapter);
  return Response.json({ state });
}
