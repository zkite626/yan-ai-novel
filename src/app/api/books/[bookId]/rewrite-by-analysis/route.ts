import { z } from "zod";

import { getChapter, saveChapter } from "@/lib/server/services/chapter-service";
import { runAudit } from "@/lib/server/services/audit-service";
import { aiRewriteText } from "@/lib/server/services/narrative-service";

const schema = z.object({
  chapter: z.number().int().positive(),
  saveAs: z.enum(["draft", "final"]).default("draft"),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid rewrite-by-analysis payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapterData = await getChapter(bookId, parsed.data.chapter);
  if (!chapterData) {
    return Response.json({ error: "Chapter not found" }, { status: 404 });
  }

  const report = await runAudit(bookId, parsed.data.chapter, chapterData.content);
  const instruction = report.issues.length
    ? `请根据以下问题重写并修复：${report.issues.map((item) => item.message).join("；")}`
    : "请在保持剧情不变的前提下，优化节奏、动作描写和对话自然度。";

  let rewritten = chapterData.content;
  try {
    rewritten = await aiRewriteText({
      content: chapterData.content,
      instruction,
    });
  } catch {
    rewritten = `${chapterData.content.trim()}\n\n[一键重写建议] ${instruction}`;
  }

  const saved = await saveChapter(bookId, parsed.data.chapter, {
    title: chapterData.title,
    content: rewritten,
    status: parsed.data.saveAs,
  });

  return Response.json({
    report,
    chapter: saved,
    instruction,
  });
}