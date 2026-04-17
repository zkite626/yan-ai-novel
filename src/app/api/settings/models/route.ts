import { z } from "zod";

import { getCommonModels } from "@/lib/providers/factory";
import { getModelSettings, saveModelSettings } from "@/lib/server/model-settings-service";

const modelSettingsSchema = z.object({
  provider: z.enum(["deepseek", "openai-compatible", "ollama"]),
  baseUrl: z.string().url().optional().or(z.literal("")),
  apiKey: z.string().optional().or(z.literal("")),
  model: z.string().min(1),
});

export async function GET() {
  const settings = await getModelSettings();

  return Response.json({
    settings,
    commonModels: getCommonModels(),
    providers: ["deepseek", "openai-compatible", "ollama"],
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = modelSettingsSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json(
      {
        error: "Invalid payload",
        issues: parsed.error.flatten(),
      },
      { status: 400 },
    );
  }

  const normalizedBaseUrl = parsed.data.baseUrl?.trim() ? parsed.data.baseUrl.trim() : undefined;
  const normalizedApiKey = parsed.data.apiKey?.trim() ? parsed.data.apiKey.trim() : undefined;

  const saved = await saveModelSettings({
    provider: parsed.data.provider,
    baseUrl: normalizedBaseUrl,
    apiKey: normalizedApiKey,
    model: parsed.data.model.trim(),
  });

  return Response.json({ settings: saved }, { status: 201 });
}
