import { z } from "zod";

import { importOutline } from "@/lib/server/services/narrative-service";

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
    return Response.json({ error: "Invalid outline import payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const outline = await importOutline(bookId, parsed.data.text);
  return Response.json({ outline }, { status: 201 });
}
