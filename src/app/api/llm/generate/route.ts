import { z } from "zod";

import { createProvider } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";
import type { LlmProviderSettings } from "@/lib/types";

const requestSchema = z.object({
  prompt: z.string().min(1),
  settings: z
    .object({
      provider: z.enum(["deepseek", "openai-compatible", "ollama"]),
      baseUrl: z.string().url().optional().or(z.literal("")),
      apiKey: z.string().optional().or(z.literal("")),
      model: z.string().min(1),
    })
    .optional(),
});

function normalizeSettings(input: LlmProviderSettings): LlmProviderSettings {
  return {
    provider: input.provider,
    model: input.model.trim(),
    baseUrl: input.baseUrl?.trim() ? input.baseUrl.trim() : undefined,
    apiKey: input.apiKey?.trim() ? input.apiKey.trim() : undefined,
  };
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = requestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const saved = await getModelSettings();
  const settings = normalizeSettings(parsed.data.settings ?? saved);
  const provider = createProvider(settings);

  try {
    const result = await provider.generate([
      { role: "system", content: "你是长篇小说创作助手。" },
      { role: "user", content: parsed.data.prompt.trim() },
    ]);

    return Response.json({
      content: result.content,
      model: result.model,
      provider: settings.provider,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown provider error";
    return Response.json({ error: message }, { status: 502 });
  }
}