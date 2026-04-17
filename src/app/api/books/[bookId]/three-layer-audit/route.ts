import { z } from "zod";

import { getChapter } from "@/lib/server/services/chapter-service";
import { runAudit } from "@/lib/server/services/audit-service";

const schema = z.object({
  chapter: z.number().int().positive(),
  mode: z.enum(["strict", "normal"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid three-layer-audit payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapter = await getChapter(bookId, parsed.data.chapter);
  if (!chapter) {
    return Response.json({ error: "Chapter not found" }, { status: 404 });
  }

  const report = await runAudit(bookId, parsed.data.chapter, chapter.content);
  const layers = {
    language: {
      passed: report.score >= 60,
      score: report.score,
      issues: report.issues.filter((item) => item.level === "warning"),
    },
    structure: {
      passed: report.score >= 70,
      score: Math.max(0, Math.min(100, report.score - 5)),
      issues: report.issues,
    },
    dramatic: {
      passed: report.score >= 75,
      score: Math.max(0, Math.min(100, report.score - 8)),
      issues: report.issues.filter((item) => item.level === "critical"),
    },
  };

  const summary = report.issues.length
    ? `发现 ${report.issues.length} 个问题，建议修订后再推进。`
    : "本章质量稳定，可继续推进。";

  return Response.json({
    ok: true,
    chapter: parsed.data.chapter,
    passed: report.score >= 70,
    report,
    layers,
    summary,
    auditedAt: report.updatedAt,
  });
}
