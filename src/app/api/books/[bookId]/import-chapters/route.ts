import { z } from "zod";

import { saveChapter } from "@/lib/server/services/chapter-service";

const itemSchema = z.object({
  chapter: z.number().int().positive(),
  title: z.string().optional(),
  content: z.string().min(1),
  status: z.enum(["draft", "final"]).optional(),
});

const schema = z.object({
  chapters: z.array(itemSchema).min(1).optional(),
  rawText: z.string().optional(),
  content: z.string().optional(),
}).refine((value) => value.chapters?.length || value.rawText || value.content, {
  message: "chapters or rawText/content is required",
});

function parseRawChapters(text: string): Array<z.infer<typeof itemSchema>> {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const segments = normalized
    .split(/\n(?=第[\d一二三四五六七八九十百千零〇两]+章)/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (segments.length === 0) {
    return [{ chapter: 1, content: normalized, title: "第1章", status: "draft" }];
  }

  return segments.map((block, index) => {
    const [first, ...rest] = block.split("\n");
    const title = first.length < 40 ? first : `第${index + 1}章`;
    const content = first.length < 40 ? rest.join("\n").trim() : block;
    return {
      chapter: index + 1,
      title,
      content: content || block,
      status: "draft" as const,
    };
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid import-chapters payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const chapterInput = parsed.data.chapters ?? parseRawChapters(parsed.data.rawText ?? parsed.data.content ?? "");

  const saved = [];
  for (const item of chapterInput) {
    saved.push(
      await saveChapter(bookId, item.chapter, {
        title: item.title,
        content: item.content,
        status: item.status,
      }),
    );
  }

  return Response.json({ ok: true, chapters: saved, count: saved.length }, { status: 201 });
}
