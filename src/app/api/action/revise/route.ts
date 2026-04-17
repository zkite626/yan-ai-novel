import { z } from "zod";

import { getChapter, saveChapter } from "@/lib/server/services/chapter-service";
import { aiRewriteText } from "@/lib/server/services/narrative-service";

const REVISE_AGENT_HINT = "请按修订 Agent 模式执行：保留核心事实，优先修复节奏、语气、角色一致性。";

const textReviseSchema = z.object({
  content: z.string().min(1),
  instruction: z.string().min(1),
});

const chapterReviseSchema = z.object({
  bookId: z.string().min(1),
  chapter: z.number().int().positive(),
  mode: z.string().optional(),
  instruction: z.string().optional(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const textParsed = textReviseSchema.safeParse(body);
  if (textParsed.success) {
    try {
      const revised = await aiRewriteText({
        content: textParsed.data.content,
        instruction: `${REVISE_AGENT_HINT} ${textParsed.data.instruction}`,
      });
      return Response.json({ ok: true, revised });
    } catch {
      const revised = `${textParsed.data.content.trim()}\n\n[修订要求] ${textParsed.data.instruction.trim()}`;
      return Response.json({ ok: true, revised });
    }
  }

  const chapterParsed = chapterReviseSchema.safeParse(body);
  if (!chapterParsed.success) {
    return Response.json({ error: "Invalid action/revise payload", issues: chapterParsed.error.flatten() }, { status: 400 });
  }

  const chapter = await getChapter(chapterParsed.data.bookId, chapterParsed.data.chapter);
  if (!chapter) {
    return Response.json({ error: "Chapter not found" }, { status: 404 });
  }

  const instruction =
    chapterParsed.data.instruction?.trim() ||
    (chapterParsed.data.mode ? `按模式 ${chapterParsed.data.mode} 修订该章节。` : "优化文笔、节奏与对话自然度。");

  let revised = chapter.content;
  try {
    revised = await aiRewriteText({
      content: chapter.content,
      instruction: `${REVISE_AGENT_HINT} ${instruction}`,
    });
  } catch {
    revised = `${chapter.content.trim()}\n\n[修订模式] ${instruction}`;
  }

  const saved = await saveChapter(chapterParsed.data.bookId, chapterParsed.data.chapter, {
    title: chapter.title,
    content: revised,
    status: "final",
  });

  return Response.json({ ok: true, revised, chapter: saved });
}
