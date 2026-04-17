import { getModelSettings } from "@/lib/server/model-settings-service";

export async function GET() {
  const settings = await getModelSettings();
  const configured = Boolean(settings.model && settings.provider);
  const apiReady = settings.provider === "ollama" ? true : Boolean(settings.apiKey);
  return Response.json({
    configured,
    provider: settings.provider,
    api_ready: apiReady,
    apiReady,
    model: settings.model,
    updatedAt: settings.updatedAt,
  });
}
