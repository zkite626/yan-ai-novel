import { z } from "zod";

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

const templateSchema = z.object({
  key: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  content: z.string().min(1),
  isActive: z.boolean().default(true),
});

const importSchema = z.object({
  templates: z.array(templateSchema).min(1),
});

function templatePath(bookId: string): string {
  return `${bookId}/prompts/templates.json`;
}

function templateHistoryPath(bookId: string): string {
  return `${bookId}/prompts/template-history.json`;
}

async function appendTemplateHistory(bookId: string, entries: TemplateHistoryEntry[]): Promise<void> {
  if (entries.length === 0) {
    return;
  }
  const existing = await readJson<TemplateHistoryEntry[]>(templateHistoryPath(bookId), []);
  const next = [...entries, ...existing].slice(0, 300);
  await writeJson(templateHistoryPath(bookId), next);
}

function defaults(): PromptTemplateItem[] {
  const now = new Date(0).toISOString();
  return [
    {
      key: "outline_generation",
      name: "大纲生成模板",
      category: "outline",
      content: "请根据书名、题材与目标章节数生成结构完整的大纲。",
      isActive: true,
      updatedAt: now,
    },
    {
      key: "chapter_generation",
      name: "章节生成模板",
      category: "chapter",
      content: "请在保持人物一致性的前提下生成章节正文，突出冲突推进。",
      isActive: true,
      updatedAt: now,
    },
    {
      key: "analysis_rewrite",
      name: "分析重写模板",
      category: "rewrite",
      content: "根据审计问题逐条修复，并保持原剧情主线不变。",
      isActive: true,
      updatedAt: now,
    },
  ];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const templates = await readJson<PromptTemplateItem[]>(templatePath(bookId), defaults());
  const history = await readJson<TemplateHistoryEntry[]>(templateHistoryPath(bookId), []);

  const historyByTemplateKey = history.reduce<Record<string, TemplateHistoryEntry[]>>((acc, item) => {
    if (!acc[item.key]) {
      acc[item.key] = [];
    }
    if (acc[item.key].length < 20) {
      acc[item.key].push(item);
    }
    return acc;
  }, {});

  return Response.json({ templates, historyCount: history.length, historyByTemplateKey });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = templateSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid prompt template payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const templates = await readJson<PromptTemplateItem[]>(templatePath(bookId), defaults());
  const index = templates.findIndex((item) => item.key === parsed.data.key);
  const next: PromptTemplateItem = {
    ...parsed.data,
    updatedAt: new Date().toISOString(),
  };

  if (index >= 0) {
    await appendTemplateHistory(bookId, [
      {
        id: `${parsed.data.key}-${Date.now()}`,
        key: parsed.data.key,
        template: templates[index],
        action: "update",
        createdAt: new Date().toISOString(),
      },
    ]);
    templates[index] = next;
  } else {
    templates.push(next);
  }

  await writeJson(templatePath(bookId), templates);
  return Response.json({ template: next }, { status: 201 });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = importSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid prompt templates import payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const now = new Date().toISOString();
  const currentTemplates = await readJson<PromptTemplateItem[]>(templatePath(bookId), defaults());
  await appendTemplateHistory(
    bookId,
    currentTemplates.map((item, index) => ({
      id: `${item.key}-${Date.now()}-${index}`,
      key: item.key,
      template: item,
      action: "import-replace" as const,
      createdAt: now,
    })),
  );

  const templates: PromptTemplateItem[] = parsed.data.templates.map((item) => ({
    ...item,
    updatedAt: now,
  }));
  await writeJson(templatePath(bookId), templates);

  return Response.json({ templates, imported: templates.length });
}