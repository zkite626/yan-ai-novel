import { z } from "zod";

import { saveSetup } from "@/lib/server/services/studio-service";

const loadSchema = z.object({
  characters: z.unknown().optional(),
  world: z.unknown().optional(),
  events: z.unknown().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = loadSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid setup load payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.characters) {
    await saveSetup(bookId, "characters", parsed.data.characters);
  }
  if (parsed.data.world) {
    await saveSetup(bookId, "world", parsed.data.world);
  }
  if (parsed.data.events) {
    await saveSetup(bookId, "events", parsed.data.events);
  }

  return Response.json({ ok: true });
}
