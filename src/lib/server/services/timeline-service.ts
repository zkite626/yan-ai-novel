import type { TimelineEvent } from "@/lib/types";
import { listChapters } from "@/lib/server/services/chapter-service";
import { getStorageAdapter } from "@/lib/storage";
import { chapterDraftPath, chapterFinalPath, writeJson, readJson } from "@/lib/server/services/io";

function timelinePath(bookId: string): string {
  return `${bookId}/timeline/events.json`;
}

function extractEvent(chapter: number, content: string): TimelineEvent {
  const firstLine = content.split("\n").find((line) => line.trim().length > 0) ?? `第${chapter}章`;
  const lower = content.toLowerCase();

  let type: TimelineEvent["type"] = "other";
  if (lower.includes("冲突") || lower.includes("对抗")) {
    type = "conflict";
  } else if (lower.includes("秘密") || lower.includes("真相")) {
    type = "info";
  } else if (lower.includes("情绪") || lower.includes("心里")) {
    type = "emotion";
  } else if (lower.includes("抵达") || lower.includes("离开")) {
    type = "position";
  }

  return {
    chapter,
    type,
    title: firstLine.slice(0, 40),
    detail: content.slice(0, 140),
  };
}

export async function rebuildTimeline(bookId: string): Promise<TimelineEvent[]> {
  const storage = getStorageAdapter();
  const chapters = await listChapters(bookId);
  const events: TimelineEvent[] = [];

  for (const item of chapters) {
    const finalRaw = await storage.readText(chapterFinalPath(bookId, item.chapter));
    const draftRaw = await storage.readText(chapterDraftPath(bookId, item.chapter));
    const source = finalRaw ?? draftRaw;
    if (!source) {
      continue;
    }
    events.push(extractEvent(item.chapter, source));
  }

  await writeJson(timelinePath(bookId), events);
  return events;
}

export async function getTimeline(bookId: string): Promise<TimelineEvent[]> {
  return readJson<TimelineEvent[]>(timelinePath(bookId), []);
}
