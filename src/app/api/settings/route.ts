import { z } from "zod";

import { getModelSettings, saveModelSettings } from "@/lib/server/model-settings-service";

const newSchema = z.object({
  provider: z.enum(["deepseek", "openai-compatible", "ollama"]).optional(),
  baseUrl: z.string().optional().or(z.literal("")),
  apiKey: z.string().optional().or(z.literal("")),
  model: z.string().min(1).optional(),
});

const legacySchema = z.object({
  llm_provider: z.string().optional(),
  deepseek_base_url: z.string().optional(),
  deepseek_model: z.string().optional(),
  deepseek_api_key: z.string().optional(),
  ollama_base_url: z.string().optional(),
  ollama_model: z.string().optional(),
  custom_base_url: z.string().optional(),
  custom_model: z.string().optional(),
  custom_api_key: z.string().optional(),
});

function maskKey(raw?: string): string {
  if (!raw) {
    return "";
  }
  return raw.length > 6 ? `${raw.slice(0, 6)}***` : raw;
}

export async function GET() {
  const settings = await getModelSettings();

  return Response.json({
    settings,
    llm_provider: settings.provider,
    deepseek_base_url:
      settings.provider === "deepseek" ? settings.baseUrl ?? "https://api.deepseek.com" : "https://api.deepseek.com",
    deepseek_model: settings.provider === "deepseek" ? settings.model : "deepseek-chat",
    deepseek_api_key: settings.provider === "deepseek" ? maskKey(settings.apiKey) : "",
    ollama_base_url:
      settings.provider === "ollama" ? settings.baseUrl ?? "http://127.0.0.1:11434" : "http://127.0.0.1:11434",
    ollama_model: settings.provider === "ollama" ? settings.model : "qwen2.5:7b",
    custom_base_url: settings.provider === "openai-compatible" ? settings.baseUrl ?? "" : "",
    custom_model: settings.provider === "openai-compatible" ? settings.model : "",
    custom_api_key: settings.provider === "openai-compatible" ? maskKey(settings.apiKey) : "",
    default_temperature: "0.7",
    auditor_model: "",
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsedNew = newSchema.safeParse(body);
  const parsedLegacy = legacySchema.safeParse(body);

  if (!parsedNew.success && !parsedLegacy.success) {
    return Response.json(
      {
        error: "Invalid settings payload",
        issues: {
          new: parsedNew.error.flatten(),
          legacy: parsedLegacy.error.flatten(),
        },
      },
      { status: 400 },
    );
  }

  let provider: "deepseek" | "openai-compatible" | "ollama" = "deepseek";
  let baseUrl: string | undefined;
  let apiKey: string | undefined;
  let model = "deepseek-chat";

  if (parsedNew.success && (parsedNew.data.provider || parsedNew.data.model || parsedNew.data.baseUrl)) {
    provider = parsedNew.data.provider ?? "deepseek";
    model = parsedNew.data.model?.trim() || (provider === "ollama" ? "qwen2.5:7b" : "deepseek-chat");
    baseUrl = parsedNew.data.baseUrl?.trim() || undefined;
    apiKey = parsedNew.data.apiKey?.trim() || undefined;
  } else if (parsedLegacy.success) {
    const legacyProvider = (parsedLegacy.data.llm_provider || "deepseek").toLowerCase();
    if (legacyProvider === "ollama") {
      provider = "ollama";
      model = parsedLegacy.data.ollama_model?.trim() || "qwen2.5:7b";
      baseUrl = parsedLegacy.data.ollama_base_url?.trim() || "http://127.0.0.1:11434";
      apiKey = undefined;
    } else if (legacyProvider !== "deepseek") {
      provider = "openai-compatible";
      model = parsedLegacy.data.custom_model?.trim() || "gpt-4o-mini";
      baseUrl = parsedLegacy.data.custom_base_url?.trim() || undefined;
      apiKey = parsedLegacy.data.custom_api_key?.trim() || undefined;
    } else {
      provider = "deepseek";
      model = parsedLegacy.data.deepseek_model?.trim() || "deepseek-chat";
      baseUrl = parsedLegacy.data.deepseek_base_url?.trim() || "https://api.deepseek.com";
      apiKey = parsedLegacy.data.deepseek_api_key?.trim() || undefined;
    }
  }

  const settings = await saveModelSettings({
    provider,
    baseUrl,
    apiKey,
    model,
  });

  return Response.json({ ok: true, settings }, { status: 201 });
}
