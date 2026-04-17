import path from "node:path";

import { listChapters } from "@/lib/server/services/chapter-service";
import { chapterDraftPath, chapterFinalPath } from "@/lib/server/services/io";
import { getStorageAdapter } from "@/lib/storage";
import type { ExportResult } from "@/lib/types";

export async function exportBook(bookId: string, format: "txt" | "md"): Promise<ExportResult> {
  const chapters = await listChapters(bookId);
  const storage = getStorageAdapter();

  const blocks: string[] = [];
  for (const item of chapters) {
    const content =
      (await storage.readText(chapterFinalPath(bookId, item.chapter))) ??
      (await storage.readText(chapterDraftPath(bookId, item.chapter))) ??
      "";

    if (!content) {
      continue;
    }

    blocks.push(`# ${item.title}\n\n${content}\n`);
  }

  const outputName = `book_export.${format}`;
  const relative = path.posix.join(bookId, "exports", outputName);
  await storage.writeText(relative, blocks.join("\n\n"));

  return {
    format,
    path: relative,
  };
}
