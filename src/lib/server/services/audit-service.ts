import type { AuditIssue, AuditReport } from "@/lib/types";
import { readJson, writeJson } from "@/lib/server/services/io";

function reportPath(bookId: string, chapter: number): string {
  return `${bookId}/audit/ch${chapter.toString().padStart(4, "0")}.json`;
}

function scoreText(content: string): { score: number; issues: AuditIssue[] } {
  const issues: AuditIssue[] = [];
  const length = content.trim().length;
  let score = 80;

  if (length < 800) {
    score -= 20;
    issues.push({ level: "critical", message: "篇幅偏短，建议补充场景与冲突。" });
  }

  if (!content.includes("“") && !content.includes('"')) {
    score -= 8;
    issues.push({ level: "warning", message: "对话较少，建议增加人物互动。" });
  }

  if (!/[。！？]/.test(content)) {
    score -= 10;
    issues.push({ level: "critical", message: "文本标点异常，可能不是有效正文。" });
  }

  return { score: Math.max(0, Math.min(100, score)), issues };
}

export async function runAudit(bookId: string, chapter: number, content: string): Promise<AuditReport> {
  const analyzed = scoreText(content);
  const report: AuditReport = {
    chapter,
    score: analyzed.score,
    issues: analyzed.issues,
    updatedAt: new Date().toISOString(),
  };
  await writeJson(reportPath(bookId, chapter), report);
  return report;
}

export async function getAuditReport(bookId: string, chapter: number): Promise<AuditReport | null> {
  return readJson<AuditReport | null>(reportPath(bookId, chapter), null);
}
