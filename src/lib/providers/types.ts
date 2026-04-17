import type { LlmGenerationResult, LlmMessage, LlmProviderSettings } from "@/lib/types";

export interface LlmProvider {
  generate(messages: LlmMessage[]): Promise<LlmGenerationResult>;
}

export interface LlmProviderFactoryInput {
  settings: LlmProviderSettings;
}
