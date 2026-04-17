import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

import { CLOUD_STORAGE_ENABLED, CLOUD_STORAGE_ROOT, DATA_ROOT } from "@/lib/config";
import type { BookConfig, BookSummary } from "@/lib/types";
import { getStorageAdapter } from "@/lib/storage";

const BOOK_INDEX_FILE = "_index.json";

async function readIndex(): Promise<BookSummary[]> {
  const storage = getStorageAdapter();
  const raw = await storage.readText(BOOK_INDEX_FILE);
  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw) as BookSummary[];
  } catch {
    return [];
  }
}

async function writeIndex(index: BookSummary[]): Promise<void> {
  const storage = getStorageAdapter();
  await storage.writeText(BOOK_INDEX_FILE, JSON.stringify(index, null, 2));
}

async function loadConfigTemplate(): Promise<Partial<BookConfig>> {
  const configTemplatePath = path.resolve(process.cwd(), "public", "templates", "config.json");
  try {
    const content = await fs.readFile(configTemplatePath, "utf8");
    return JSON.parse(content) as Partial<BookConfig>;
  } catch {
    return {};
  }
}

export async function listBooks(): Promise<BookSummary[]> {
  return readIndex();
}

export async function createBook(input: {
  title: string;
  genre: string;
  theme?: string;
  narrativePerspective?: string;
  targetChapters: number;
  targetWords?: number;
  targetWordsPerChapter?: number;
  synopsis?: string;
  protagonistId?: string;
  styleGuide?: string;
  customForbiddenWords?: string[];
}): Promise<BookConfig> {
  const storage = getStorageAdapter();
  const id = `book-${randomUUID().slice(0, 8)}`;
  const template = await loadConfigTemplate();

  const targetWordsPerChapter = input.targetWordsPerChapter ?? template.targetWordsPerChapter ?? 4000;
  const targetChapters = input.targetChapters ?? template.targetChapters ?? 120;
  const targetWords = input.targetWords ?? template.targetWords ?? targetChapters * targetWordsPerChapter;

  const book: BookConfig = {
    id,
    title: input.title,
    genre: input.genre,
    theme: input.theme?.trim() || template.theme || "",
    narrativePerspective:
      input.narrativePerspective?.trim() || template.narrativePerspective || "第三人称有限",
    targetChapters,
    targetWords,
    targetWordsPerChapter,
    synopsis: input.synopsis?.trim() || template.synopsis || "",
    protagonistId: input.protagonistId ?? "",
    styleGuide: input.styleGuide ?? template.styleGuide ?? "",
    customForbiddenWords: input.customForbiddenWords ?? [],
    status: "planning",
    createdAt: new Date().toISOString(),
  };

  await storage.writeText(`${id}/state/config.json`, JSON.stringify(book, null, 2));
  await storage.writeText(`${id}/outline/chapters.json`, "[]");
  await storage.writeText(`${id}/timeline/events.json`, "[]");

  const templatesRoot = path.resolve(process.cwd(), "public", "templates");
  const setupFiles: Array<{ type: "characters" | "world" | "events"; fallback: string }> = [
    { type: "characters", fallback: '{"version":"1.0","characters":[]}' },
    {
      type: "world",
      fallback:
        '{"version":"1.0","world":{"premise":"","theme":"","tone":"","era":"","coreConflict":"","taboos":[]},"locations":[],"factions":[],"world_rules":[]}',
    },
    { type: "events", fallback: '{"version":"1.0","seedEventId":"","events":[]}' },
  ];

  for (const file of setupFiles) {
    let content = file.fallback;
    try {
      content = await fs.readFile(path.join(templatesRoot, `${file.type}.json`), "utf8");
    } catch {
      content = file.fallback;
    }
    await storage.writeText(`${id}/setup/${file.type}.json`, content);
  }

  const index = await readIndex();
  index.unshift({
    id: book.id,
    title: book.title,
    genre: book.genre,
    theme: book.theme,
    targetChapters: book.targetChapters,
    targetWords: book.targetWords,
    targetWordsPerChapter: book.targetWordsPerChapter,
  });
  await writeIndex(index);

  return book;
}

export async function getBook(bookId: string): Promise<BookConfig | null> {
  const storage = getStorageAdapter();
  const raw = await storage.readText(`${bookId}/state/config.json`);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as BookConfig;
  } catch {
    return null;
  }
}

export async function updateBookConfig(
  bookId: string,
  patch: Partial<
    Pick<
      BookConfig,
      | "title"
      | "genre"
      | "theme"
      | "narrativePerspective"
      | "targetChapters"
      | "targetWords"
      | "targetWordsPerChapter"
      | "synopsis"
      | "protagonistId"
      | "styleGuide"
      | "customForbiddenWords"
    >
  >,
): Promise<BookConfig | null> {
  const current = await getBook(bookId);
  if (!current) {
    return null;
  }

  const updated: BookConfig = {
    ...current,
    title: patch.title ?? current.title,
    genre: patch.genre ?? current.genre,
    theme: patch.theme ?? current.theme,
    narrativePerspective: patch.narrativePerspective ?? current.narrativePerspective,
    targetChapters: patch.targetChapters ?? current.targetChapters,
    targetWords: patch.targetWords ?? current.targetWords,
    targetWordsPerChapter: patch.targetWordsPerChapter ?? current.targetWordsPerChapter,
    synopsis: patch.synopsis ?? current.synopsis,
    protagonistId: patch.protagonistId ?? current.protagonistId,
    styleGuide: patch.styleGuide ?? current.styleGuide,
    customForbiddenWords: patch.customForbiddenWords ?? current.customForbiddenWords,
  };

  const storage = getStorageAdapter();
  await storage.writeText(`${bookId}/state/config.json`, JSON.stringify(updated, null, 2));

  const index = await readIndex();
  const found = index.find((item) => item.id === bookId);
  if (found) {
    found.title = updated.title;
    found.genre = updated.genre;
    found.theme = updated.theme;
    found.targetChapters = updated.targetChapters;
    found.targetWords = updated.targetWords;
    found.targetWordsPerChapter = updated.targetWordsPerChapter;
    await writeIndex(index);
  }

  return updated;
}

export async function deleteBook(bookId: string): Promise<boolean> {
  const index = await readIndex();
  const filtered = index.filter((item) => item.id !== bookId);
  if (filtered.length === index.length) {
    return false;
  }
  await writeIndex(filtered);

  const root = CLOUD_STORAGE_ENABLED ? CLOUD_STORAGE_ROOT : DATA_ROOT;
  const bookDir = path.resolve(root, bookId);
  await fs.rm(bookDir, { recursive: true, force: true });
  return true;
}
