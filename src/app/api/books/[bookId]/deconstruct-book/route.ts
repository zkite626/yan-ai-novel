import { z } from "zod";

import { createProvider } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";
import { saveChapter } from "@/lib/server/services/chapter-service";
import { saveOutline } from "@/lib/server/services/studio-service";
import type { ChapterOutlineItem } from "@/lib/types";

const schema = z.object({
  content: z.string().min(200),
  importAsDraft: z.boolean().optional().default(true),
});

function splitNovelIntoChunks(content: string): Array<{ chapter: number; title: string; content: string }> {
  const normalized = content.replace(/\r\n/g, "\n").trim();
  const parts = normalized
    .split(/\n(?=第[\d一二三四五六七八九十百千零〇两]+章)/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (parts.length <= 1) {
    const chunkSize = Math.max(1200, Math.floor(normalized.length / 8));
    const chunks: Array<{ chapter: number; title: string; content: string }> = [];
    for (let i = 0; i < normalized.length; i += chunkSize) {
      const chapter = chunks.length + 1;
      chunks.push({
        chapter,
        title: `第${chapter}章`,
        content: normalized.slice(i, i + chunkSize),
      });
    }
    return chunks;
  }

  return parts.map((block, index) => {
    const [first, ...rest] = block.split("\n");
    const chapter = index + 1;
    const title = first.length <= 40 ? first : `第${chapter}章`;
    const body = first.length <= 40 ? rest.join("\n").trim() : block;
    return {
      chapter,
      title,
      content: body || block,
    };
  });
}

async function buildEndingProposal(sourceText: string): Promise<string> {
  const settings = await getModelSettings();
  const provider = createProvider(settings);

  try {
    const result = await provider.generate([
      {
        role: "system",
        content: "你是小说改编编辑，请给出温暖且完整的结局提案，控制在 180 字以内。",
      },
      {
        role: "user",
        content: `请根据这部小说文本给出一个圆满结局提案：\n${sourceText.slice(0, 8000)}`,
      },
    ]);
    return result.content.trim();
  } catch {
    return "主角放下执念，完成对过去的告别，与重要之人重逢并开启新生活，所有未竟之事在告白与行动中得到回应。";
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid deconstruct payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chunks = splitNovelIntoChunks(parsed.data.content).slice(0, 120);

  const outline: ChapterOutlineItem[] = chunks.map((chunk) => ({
    chapter: chunk.chapter,
    title: chunk.title,
    purpose: "提炼原作情节并重组叙事",
    dramaticFunction: "turning",
    summary: chunk.content.slice(0, 120),
  }));

  await saveOutline(bookId, outline);

  if (parsed.data.importAsDraft) {
    for (const chunk of chunks) {
      await saveChapter(bookId, chunk.chapter, {
        title: chunk.title,
        content: chunk.content,
        status: "draft",
      });
    }
  }

  const endingProposal = await buildEndingProposal(parsed.data.content);

  return Response.json({
    success: true,
    chapters: chunks.length,
    endingProposal,
  });
}