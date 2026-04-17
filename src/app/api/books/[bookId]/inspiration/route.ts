import { randomUUID } from "node:crypto";

import { z } from "zod";

import { createProvider } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";
import { readJson, writeJson } from "@/lib/server/services/io";

interface InspirationItem {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  createdAt: string;
}

const requestSchema = z.object({
  idea: z.string().min(1),
  count: z.number().int().min(1).max(6).default(3),
});

function inspirationPath(bookId: string): string {
  return `${bookId}/inspiration/ideas.json`;
}

function parseIdeas(text: string, fallbackIdea: string, count: number): InspirationItem[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, count);

  if (lines.length === 0) {
    return Array.from({ length: count }).map((_, index) => ({
      id: randomUUID(),
      title: `灵感方向 ${index + 1}`,
      summary: `${fallbackIdea} · 变体 ${index + 1}`,
      tags: ["灵感", "创作"],
      createdAt: new Date().toISOString(),
    }));
  }

  return lines.map((line, index) => {
    const [titlePart, ...rest] = line.replace(/^[-*\d.\s]+/, "").split("：");
    const title = (titlePart || `灵感方向 ${index + 1}`).trim();
    const summary = (rest.join("：") || line).trim();
    return {
      id: randomUUID(),
      title,
      summary,
      tags: ["灵感"],
      createdAt: new Date().toISOString(),
    };
  });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const ideas = await readJson<InspirationItem[]>(inspirationPath(bookId), []);
  return Response.json({ ideas });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = requestSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid inspiration payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const settings = await getModelSettings();
  const provider = createProvider(settings);

  let generated = "";
  try {
    const result = await provider.generate([
      {
        role: "system",
        content:
          "你是网文灵感策划师。输出若干条简短灵感，每条一行，格式为：标题：一句话梗概。",
      },
      {
        role: "user",
        content: `基于这个想法生成 ${parsed.data.count} 条灵感：${parsed.data.idea}`,
      },
    ]);
    generated = result.content;
  } catch {
    generated = "";
  }

  const newIdeas = parseIdeas(generated, parsed.data.idea, parsed.data.count);
  const existing = await readJson<InspirationItem[]>(inspirationPath(bookId), []);
  const ideas = [...newIdeas, ...existing].slice(0, 50);
  await writeJson(inspirationPath(bookId), ideas);

  return Response.json({ ideas: newIdeas }, { status: 201 });
}