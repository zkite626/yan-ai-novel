import path from "node:path";

export const APP_NAME = "Yan-ai-novel";
export const APP_VERSION = "1.0.0";

export const DEFAULT_PROVIDER = process.env.LLM_PROVIDER ?? "deepseek";
export const DEFAULT_MODEL = process.env.LLM_MODEL ?? "deepseek-chat";

export const DATA_ROOT = process.env.DATA_ROOT
  ? path.resolve(process.env.DATA_ROOT)
  : path.resolve(process.cwd(), "data", "books");

export const CLOUD_STORAGE_ENABLED = process.env.CLOUD_STORAGE_ENABLED === "true";
export const CLOUD_STORAGE_ROOT = process.env.CLOUD_STORAGE_ROOT
  ? path.resolve(process.env.CLOUD_STORAGE_ROOT)
  : path.resolve(process.cwd(), "data", "cloud-books");
