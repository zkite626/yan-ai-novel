export interface StorageAdapter {
  readText(pathname: string): Promise<string | null>;
  writeText(pathname: string, content: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
  exists(pathname: string): Promise<boolean>;
}
