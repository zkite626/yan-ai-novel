#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

async function exists(target) {
  try {
    await fs.access(target);
    return true;
  } catch {
    return false;
  }
}

async function copyDir(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const from = path.join(src, entry.name);
    const to = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(from, to);
    } else {
      await fs.copyFile(from, to);
    }
  }
}

async function run() {
  const cwd = process.cwd();
  const legacyRoot = path.resolve(cwd, "..", "Dramatica-Flow", "books");
  const targetRoot = path.resolve(cwd, "data", "books");

  if (!(await exists(legacyRoot))) {
    console.log("No legacy books directory found, skip migration.");
    return;
  }

  await fs.mkdir(targetRoot, { recursive: true });
  const bookDirs = (await fs.readdir(legacyRoot, { withFileTypes: true })).filter((item) => item.isDirectory());

  const index = [];

  for (const dir of bookDirs) {
    const sourceBook = path.join(legacyRoot, dir.name);
    const targetBook = path.join(targetRoot, dir.name);
    await copyDir(sourceBook, targetBook);

    const configPath = path.join(targetBook, "state", "config.json");
    if (await exists(configPath)) {
      const raw = await fs.readFile(configPath, "utf8");
      try {
        const parsed = JSON.parse(raw);
        index.push({
          id: parsed.id ?? dir.name,
          title: parsed.title ?? dir.name,
          genre: parsed.genre ?? "未分类",
          targetChapters: parsed.target_chapters ?? parsed.targetChapters ?? 0,
        });
      } catch {
        index.push({ id: dir.name, title: dir.name, genre: "未分类", targetChapters: 0 });
      }
    }
  }

  await fs.writeFile(path.join(targetRoot, "_index.json"), JSON.stringify(index, null, 2), "utf8");
  console.log(`Migration done. Books migrated: ${bookDirs.length}`);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
