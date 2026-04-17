import fs from "node:fs/promises";
import path from "node:path";

import { DATA_ROOT } from "@/lib/config";
import type { StorageAdapter } from "@/lib/storage/types";

export class LocalFsStorageAdapter implements StorageAdapter {
  private readonly root = DATA_ROOT;

  private resolvePath(pathname: string): string {
    return path.resolve(this.root, pathname);
  }

  async readText(pathname: string): Promise<string | null> {
    try {
      return await fs.readFile(this.resolvePath(pathname), "utf8");
    } catch {
      return null;
    }
  }

  async writeText(pathname: string, content: string): Promise<void> {
    const finalPath = this.resolvePath(pathname);
    await fs.mkdir(path.dirname(finalPath), { recursive: true });
    await fs.writeFile(finalPath, content, "utf8");
  }

  async list(prefix: string): Promise<string[]> {
    const finalPath = this.resolvePath(prefix);
    try {
      const entries = await fs.readdir(finalPath);
      return entries;
    } catch {
      return [];
    }
  }

  async exists(pathname: string): Promise<boolean> {
    try {
      await fs.access(this.resolvePath(pathname));
      return true;
    } catch {
      return false;
    }
  }
}
