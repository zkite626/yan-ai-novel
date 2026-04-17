import { z } from "zod";

import { exportBook } from "@/lib/server/services/export-service";

const schema = z.object({
  bookId: z.string().min(1),
  format: z.enum(["txt", "md"]).default("txt"),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid action/export payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const exported = await exportBook(parsed.data.bookId, parsed.data.format);
  return Response.json({ exported }, { status: 201 });
}
