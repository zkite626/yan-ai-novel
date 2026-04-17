import OpenAI from "openai";

import type { LlmProvider } from "@/lib/providers/types";
import type { LlmGenerationResult, LlmMessage, LlmProviderSettings } from "@/lib/types";

export class OpenAiCompatibleProvider implements LlmProvider {
  private readonly client: OpenAI;
  private readonly model: string;

  constructor(settings: LlmProviderSettings) {
    const baseURL = settings.baseUrl ?? "https://api.deepseek.com";
    this.model = settings.model;
    this.client = new OpenAI({
      apiKey: settings.apiKey ?? process.env.LLM_API_KEY,
      baseURL,
    });
  }

  async generate(messages: LlmMessage[]): Promise<LlmGenerationResult> {
    const completion = await this.client.chat.completions.create({
      model: this.model,
      messages,
      temperature: 0.8,
    });

    const content = completion.choices[0]?.message?.content ?? "";
    return { content, model: this.model };
  }
}
