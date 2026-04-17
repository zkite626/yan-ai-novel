import { readJson, writeJson } from "@/lib/server/services/io";

interface PromptTemplateItem {
  key: string;
  name: string;
  category: string;
  content: string;
  isActive: boolean;
  updatedAt: string;
}

interface TemplateHistoryEntry {
  id: string;
  key: string;
  template: PromptTemplateItem;
  action: "update" | "import-replace" | "rollback";
  createdAt: string;
}

function templatePath(bookId: string): string {
  return `${bookId}/prompts/templates.json`;
}

function templateHistoryPath(bookId: string): string {
  return `${bookId}/prompts/template-history.json`;
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string; templateKey: string }> },
) {
  const { bookId, templateKey } = await context.params;
  const now = new Date().toISOString();
  let historyId: string | undefined;
  try {
    const body = (await request.json()) as { historyId?: unknown };
    historyId = typeof body.historyId === "string" && body.historyId.trim() ? body.historyId.trim() : undefined;
  } catch {
    historyId = undefined;
  }

  const templates = await readJson<PromptTemplateItem[]>(templatePath(bookId), []);
  const history = await readJson<TemplateHistoryEntry[]>(templateHistoryPath(bookId), []);

  const historyIndex = history.findIndex((item) => {
    if (item.key !== templateKey) {
      return false;
    }
    if (!historyId) {
      return true;
    }
    return item.id === historyId;
  });
  if (historyIndex < 0) {
    return Response.json({ error: "No rollback history for this template" }, { status: 404 });
  }

  const target = history[historyIndex];
  const currentIndex = templates.findIndex((item) => item.key === templateKey);
  const current = currentIndex >= 0 ? templates[currentIndex] : null;

  if (current) {
    history.unshift({
      id: `${templateKey}-${Date.now()}`,
      key: templateKey,
      template: current,
      action: "rollback",
      createdAt: now,
    });
  }

  const restored: PromptTemplateItem = {
    ...target.template,
    updatedAt: now,
  };

  if (currentIndex >= 0) {
    templates[currentIndex] = restored;
  } else {
    templates.push(restored);
  }

  history.splice(historyIndex + (current ? 1 : 0), 1);

  await writeJson(templatePath(bookId), templates);
  await writeJson(templateHistoryPath(bookId), history.slice(0, 300));

  return Response.json({
    template: restored,
    rolledBackFrom: target,
  });
}
