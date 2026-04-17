import { resolveDefaultSettings } from "@/lib/providers/factory";
import { getStorageAdapter } from "@/lib/storage";
import type { LlmProviderSettings, SavedModelSettings } from "@/lib/types";

const SETTINGS_FILE = "_settings/model-settings.json";

export async function getModelSettings(): Promise<SavedModelSettings> {
  const storage = getStorageAdapter();
  const raw = await storage.readText(SETTINGS_FILE);
  const defaults = resolveDefaultSettings();

  if (!raw) {
    return {
      ...defaults,
      updatedAt: new Date(0).toISOString(),
    };
  }

  try {
    const parsed = JSON.parse(raw) as SavedModelSettings;
    return {
      provider: parsed.provider,
      baseUrl: parsed.baseUrl,
      apiKey: parsed.apiKey,
      model: parsed.model,
      updatedAt: parsed.updatedAt ?? new Date(0).toISOString(),
    };
  } catch {
    return {
      ...defaults,
      updatedAt: new Date(0).toISOString(),
    };
  }
}

export async function saveModelSettings(input: LlmProviderSettings): Promise<SavedModelSettings> {
  const storage = getStorageAdapter();
  const saved: SavedModelSettings = {
    provider: input.provider,
    baseUrl: input.baseUrl,
    apiKey: input.apiKey,
    model: input.model,
    updatedAt: new Date().toISOString(),
  };

  await storage.writeText(SETTINGS_FILE, JSON.stringify(saved, null, 2));
  return saved;
}