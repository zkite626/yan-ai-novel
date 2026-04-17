import { CLOUD_STORAGE_ENABLED } from "@/lib/config";
import { CloudBlobStorageAdapter } from "@/lib/storage/cloud";
import { LocalFsStorageAdapter } from "@/lib/storage/local";
import type { StorageAdapter } from "@/lib/storage/types";

export function getStorageAdapter(): StorageAdapter {
  if (CLOUD_STORAGE_ENABLED) {
    return new CloudBlobStorageAdapter();
  }

  return new LocalFsStorageAdapter();
}
