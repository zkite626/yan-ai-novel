import { getAuditReport } from "@/lib/server/services/audit-service";

function toChapter(raw: string): number | null {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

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
