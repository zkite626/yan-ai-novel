import path from "node:path";

import { getStorageAdapter } from "@/lib/storage";

export async function readJson<T>(pathname: string, fallback: T): Promise<T> {
  const storage = getStorageAdapter();
  const raw = await storage.readText(pathname);
  if (!raw) {
    return fallback;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const storage = getStorageAdapter();
  await storage.writeText(pathname, JSON.stringify(data, null, 2));
}

export function chapterFileName(chapter: number): string {
  return `ch${chapter.toString().padStart(4, "0")}`;
}

export function chapterDraftPath(bookId: string, chapter: number): string {
  return path.posix.join(bookId, "chapters", `${chapterFileName(chapter)}_draft.md`);
}

export function chapterFinalPath(bookId: string, chapter: number): string {
  return path.posix.join(bookId, "chapters", `${chapterFileName(chapter)}_final.md`);
}
