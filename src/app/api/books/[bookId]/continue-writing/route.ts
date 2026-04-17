import { z } from "zod";

import { continueWriting } from "@/lib/server/services/narrative-service";

const schema = z.object({
  count: z.number().int().min(1).max(50).default(1),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid continue-writing payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const generated = await continueWriting(bookId, parsed.data.count);
  return Response.json({ generated }, { status: 201 });
}
