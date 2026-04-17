import { z } from "zod";

import { getChapter } from "@/lib/server/services/chapter-service";
import { getAuditReport, runAudit } from "@/lib/server/services/audit-service";

function toChapter(raw: string): number | null {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

const inputSchema = z.object({
  content: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const report = await getAuditReport(bookId, normalized);
  if (!report) {
    return Response.json({ error: "Audit report not found" }, { status: 404 });
  }

  return Response.json({ report });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = inputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapterData = await getChapter(bookId, normalized);
  const content = parsed.data.content ?? chapterData?.content;

  if (!content) {
    return Response.json({ error: "No chapter content to audit" }, { status: 404 });
  }

  const report = await runAudit(bookId, normalized, content);
  return Response.json({ report }, { status: 201 });
}
