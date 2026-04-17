import { z } from "zod";

import { getChapter } from "@/lib/server/services/chapter-service";
import { runAudit } from "@/lib/server/services/audit-service";

const schema = z.object({
  bookId: z.string().min(1),
  chapter: z.number().int().positive(),
  content: z.string().optional(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid action/audit payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapter = await getChapter(parsed.data.bookId, parsed.data.chapter);
  const content = parsed.data.content ?? chapter?.content;
  if (!content) {
    return Response.json({ error: "No content to audit" }, { status: 404 });
  }

  const report = await runAudit(parsed.data.bookId, parsed.data.chapter, content);
  return Response.json({ report }, { status: 201 });
}
