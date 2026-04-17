import { z } from "zod";

import { saveChapter } from "@/lib/server/services/chapter-service";
import { splitBookWithAgent } from "@/lib/server/services/split-book-agent";
import { saveOutline } from "@/lib/server/services/studio-service";
import type { ChapterOutlineItem } from "@/lib/types";

const jsonSchema = z.object({
  files: z
    .array(
      z.object({
        fileName: z.string().min(1),
        text: z.string().min(1),
      }),
    )
    .min(1),
  importAsDraft: z.boolean().optional().default(true),
  maxChapters: z.number().int().min(1).max(500).optional().default(300),
});

function parseBoolean(value: FormDataEntryValue | null, fallback: boolean): boolean {
  if (typeof value !== "string") {
    return fallback;
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  return fallback;
}

function parseNumber(value: FormDataEntryValue | null, fallback: number): number {
  if (typeof value !== "string") {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function parseRequestPayload(request: Request): Promise<{
  files: Array<{ fileName: string; text: string }>;
  importAsDraft: boolean;
  maxChapters: number;
}> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    const fileEntries = formData.getAll("files").filter((entry): entry is File => entry instanceof File);

    const files = await Promise.all(
      fileEntries.map(async (file) => ({
        fileName: file.name || "untitled.txt",
        text: await file.text(),
      })),
    );

    return {
      files,
      importAsDraft: parseBoolean(formData.get("importAsDraft"), true),
      maxChapters: Math.max(1, Math.min(500, parseNumber(formData.get("maxChapters"), 300))),
    };
  }

  const body = await request.json();
  const parsed = jsonSchema.safeParse(body);
  if (!parsed.success) {
    throw new Error("Invalid split-agent payload");
  }

  return parsed.data;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;

  let payload: {
    files: Array<{ fileName: string; text: string }>;
    importAsDraft: boolean;
    maxChapters: number;
  };

  try {
    payload = await parseRequestPayload(request);
  } catch {
    return Response.json({ error: "Invalid split-agent payload" }, { status: 400 });
  }

  if (!payload.files.length) {
    return Response.json({ error: "至少上传一个 TXT 文件" }, { status: 400 });
  }

  const result = splitBookWithAgent(payload.files, payload.maxChapters);
  if (result.chapters.length === 0) {
    return Response.json({ error: "未识别到可拆分内容，请检查上传文本" }, { status: 400 });
  }

  const outline: ChapterOutlineItem[] = result.chapters.map((item) => ({
    chapter: item.chapter,
    title: item.title,
    purpose: "拆书导入章节",
    dramaticFunction: "turning",
    summary: item.content.slice(0, 120),
  }));

  await saveOutline(bookId, outline);

  let importedCount = 0;
  if (payload.importAsDraft) {
    for (const chapter of result.chapters) {
      await saveChapter(bookId, chapter.chapter, {
        title: chapter.title,
        content: chapter.content,
        status: "draft",
      });
      importedCount += 1;
    }
  }

  return Response.json({
    ok: true,
    sourceCount: result.sourceCount,
    mergedLength: result.mergedLength,
    totalChapters: result.chapters.length,
    importedCount,
    preview: result.chapters.slice(0, 20).map((item) => ({
      chapter: item.chapter,
      title: item.title,
      source: item.source,
      contentPreview: item.content.slice(0, 140),
      length: item.content.length,
    })),
  });
}
