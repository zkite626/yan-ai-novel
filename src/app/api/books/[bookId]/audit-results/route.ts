import { listChapters } from "@/lib/server/services/chapter-service";
import { getAuditReport } from "@/lib/server/services/audit-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const chapters = await listChapters(bookId);

  const reports = await Promise.all(
    chapters.map(async (item) => ({
      chapter: item.chapter,
      report: await getAuditReport(bookId, item.chapter),
    })),
  );

  return Response.json({ reports });
}
