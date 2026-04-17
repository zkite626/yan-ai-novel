import { DEFAULT_MODEL, DEFAULT_PROVIDER } from "@/lib/config";
import { OllamaProvider } from "@/lib/providers/ollama";
import { OpenAiCompatibleProvider } from "@/lib/providers/openai-compatible";
import type { LlmProvider } from "@/lib/providers/types";
import type { LlmProviderSettings } from "@/lib/types";

const COMMON_MODELS = [
  "deepseek-chat",
  "gpt-4o-mini",
  "gpt-4.1-mini",
  "qwen-plus",
  "llama3.1:8b",
] as const;

export function getCommonModels() {
  return COMMON_MODELS;
}

export function resolveDefaultSettings(): LlmProviderSettings {
  if (DEFAULT_PROVIDER === "ollama") {
    return {
      provider: "ollama",
      baseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
      model: process.env.OLLAMA_MODEL ?? "qwen2.5:7b",
    };
  }

  if (DEFAULT_PROVIDER === "openai-compatible") {
    return {
      provider: "openai-compatible",
      baseUrl: process.env.LLM_BASE_URL,
      apiKey: process.env.LLM_API_KEY,
      model: DEFAULT_MODEL,
    };
  }

  return {
    provider: "deepseek",
    baseUrl: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY ?? process.env.LLM_API_KEY,
    model: process.env.DEEPSEEK_MODEL ?? "deepseek-chat",
  };
}

export function createProvider(settings: LlmProviderSettings): LlmProvider {
  if (settings.provider === "ollama") {
    return new OllamaProvider(settings);
  }

  return new OpenAiCompatibleProvider(settings);
}
