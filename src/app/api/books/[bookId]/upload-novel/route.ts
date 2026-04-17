import { z } from "zod";

import { saveChapter } from "@/lib/server/services/chapter-service";

const schema = z.object({
  content: z.string().min(1),
  chapter: z.number().int().positive().optional(),
  title: z.string().optional(),
  splitByChapters: z.boolean().optional(),
});

function splitNovelIntoChapters(content: string): Array<{ chapter: number; title: string; content: string }> {
  const normalized = content.replace(/\r\n/g, "\n");
  const re = /(^|\n)(第[\d一二三四五六七八九十百千零〇两]+章[^\n]*)/g;
  const matches = Array.from(normalized.matchAll(re));

  if (matches.length === 0) {
    return [{ chapter: 1, title: "第1章", content: normalized.trim() }];
  }

  const parts: Array<{ chapter: number; title: string; content: string }> = [];
  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i];
    const start = (current.index ?? 0) + (current[1]?.length ?? 0);
    const title = (current[2] || `第${i + 1}章`).trim();
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? normalized.length) : normalized.length;
    const block = normalized.slice(start, end).trim();
    if (!block) {
      continue;
    }
    parts.push({ chapter: i + 1, title, content: block });
  }

  return parts.length > 0 ? parts : [{ chapter: 1, title: "第1章", content: normalized.trim() }];
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid upload-novel payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.splitByChapters ?? true) {
    const chunks = splitNovelIntoChapters(parsed.data.content);
    const chapters = [];
    for (const item of chunks) {
      chapters.push(
        await saveChapter(bookId, item.chapter, {
          title: item.title,
          content: item.content,
          status: "draft",
        }),
      );
    }
    return Response.json({ ok: true, chapters, count: chapters.length }, { status: 201 });
  }

  const chapter = parsed.data.chapter ?? 1;
  const saved = await saveChapter(bookId, chapter, {
    title: parsed.data.title,
    content: parsed.data.content,
    status: "draft",
  });

  return Response.json({ ok: true, chapter: saved }, { status: 201 });
}
