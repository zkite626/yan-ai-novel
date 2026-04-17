import type { LlmProvider } from "@/lib/providers/types";
import type { LlmGenerationResult, LlmMessage, LlmProviderSettings } from "@/lib/types";

export class OllamaProvider implements LlmProvider {
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(settings: LlmProviderSettings) {
    this.baseUrl = settings.baseUrl ?? "http://127.0.0.1:11434";
    this.model = settings.model;
  }

  async generate(messages: LlmMessage[]): Promise<LlmGenerationResult> {
    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama request failed with status ${response.status}`);
    }

    const data = (await response.json()) as { message?: { content?: string } };
    return {
      content: data.message?.content ?? "",
      model: this.model,
    };
  }
}
