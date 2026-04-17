import fs from "node:fs/promises";
import path from "node:path";

import { CLOUD_STORAGE_ROOT } from "@/lib/config";
import type { StorageAdapter } from "@/lib/storage/types";

export class CloudBlobStorageAdapter implements StorageAdapter {
  private resolvePath(pathname: string): string {
    return path.resolve(CLOUD_STORAGE_ROOT, pathname);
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
    try {
      return await fs.readdir(this.resolvePath(prefix));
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
