import { createProvider } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";
import {
  chapterDraftPath,
  chapterFinalPath,
  readJson,
  writeJson,
} from "@/lib/server/services/io";
import type { ChapterContent, ChapterOutlineItem, ChapterRecord } from "@/lib/types";
import { getStorageAdapter } from "@/lib/storage";

const WRITE_AGENT_SYSTEM =
  "你是写作执行 Agent（Writing Agent）。请输出可直接发布的小说正文片段，确保人物行为一致、情节推进清晰、段落节奏紧凑。";

function chapterMetaPath(bookId: string): string {
  return `${bookId}/chapters/_meta.json`;
}

export async function listChapters(bookId: string): Promise<ChapterRecord[]> {
  return readJson<ChapterRecord[]>(chapterMetaPath(bookId), []);
}

async function upsertChapterMeta(bookId: string, record: ChapterRecord): Promise<void> {
  const meta = await listChapters(bookId);
  const index = meta.findIndex((item) => item.chapter === record.chapter);
  if (index >= 0) {
    meta[index] = record;
  } else {
    meta.push(record);
    meta.sort((a, b) => a.chapter - b.chapter);
  }
  await writeJson(chapterMetaPath(bookId), meta);
}

export async function getChapter(bookId: string, chapter: number): Promise<ChapterContent | null> {
  const storage = getStorageAdapter();
  const finalRaw = await storage.readText(chapterFinalPath(bookId, chapter));
  if (finalRaw) {
    return {
      chapter,
      title: `第${chapter}章`,
      content: finalRaw,
      status: "final",
      updatedAt: new Date().toISOString(),
    };
  }

  const draftRaw = await storage.readText(chapterDraftPath(bookId, chapter));
  if (!draftRaw) {
    return null;
  }

  return {
    chapter,
    title: `第${chapter}章`,
    content: draftRaw,
    status: "draft",
    updatedAt: new Date().toISOString(),
  };
}

export async function saveChapter(
  bookId: string,
  chapter: number,
  input: { content: string; title?: string; status?: "draft" | "final" },
): Promise<ChapterContent> {
  const status = input.status ?? "draft";
  const title = input.title?.trim() || `第${chapter}章`;
  const pathname = status === "final" ? chapterFinalPath(bookId, chapter) : chapterDraftPath(bookId, chapter);

  const storage = getStorageAdapter();
  await storage.writeText(pathname, input.content);

  const now = new Date().toISOString();
  await upsertChapterMeta(bookId, {
    chapter,
    status,
    updatedAt: now,
    title,
  });

  return {
    chapter,
    title,
    content: input.content,
    status,
    updatedAt: now,
  };
}

export async function generateChapter(bookId: string, chapter: number, outline?: ChapterOutlineItem): Promise<ChapterContent> {
  const settings = await getModelSettings();
  const provider = createProvider(settings);

  const prompt = [
    `请创作小说第${chapter}章。`,
    outline ? `标题: ${outline.title}` : "标题: 自动章节",
    outline ? `叙事目标: ${outline.purpose}` : "叙事目标: 推进剧情",
    outline ? `摘要: ${outline.summary}` : "摘要: 通过冲突与选择推进角色成长。",
    "要求: 1200-1800字，包含场景动作、对话与心理活动，文风稳定。",
  ].join("\n");

  const result = await provider.generate([
    { role: "system", content: WRITE_AGENT_SYSTEM },
    { role: "user", content: prompt },
  ]);

  return saveChapter(bookId, chapter, {
    title: outline?.title ?? `第${chapter}章`,
    content: result.content,
    status: "draft",
  });
}
