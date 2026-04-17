import { z } from "zod";

import { getBook, updateBookConfig } from "@/lib/server/book-service";
import { readJson, writeJson } from "@/lib/server/services/io";

interface BookWritingStyle {
  styleName: string;
  description: string;
  promptContent: string;
  negativePrompt: string;
  updatedAt: string;
}

const payloadSchema = z.object({
  styleName: z.string().min(1),
  description: z.string().optional().default(""),
  promptContent: z.string().min(1),
  negativePrompt: z.string().optional().default(""),
  targetWordsPerChapter: z.number().int().positive().max(100000).optional(),
});

function stylePath(bookId: string): string {
  return `${bookId}/state/writing-style.json`;
}

function defaultStyle(): BookWritingStyle {
  return {
    styleName: "默认风格",
    description: "",
    promptContent: "保持叙事连贯、细节扎实、人物行为一致。",
    negativePrompt: "避免空洞抒情与重复描述。",
    updatedAt: new Date(0).toISOString(),
  };
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const config = await getBook(bookId);

  if (!config) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }

  const style = await readJson<BookWritingStyle>(stylePath(bookId), defaultStyle());
  return Response.json({
    style,
    targetWordsPerChapter: config.targetWordsPerChapter ?? 4000,
  });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = payloadSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid writing style payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const style: BookWritingStyle = {
    styleName: parsed.data.styleName,
    description: parsed.data.description,
    promptContent: parsed.data.promptContent,
    negativePrompt: parsed.data.negativePrompt,
    updatedAt: new Date().toISOString(),
  };

  await writeJson(stylePath(bookId), style);

  const fullStyleGuide = [
    `【风格名】${style.styleName}`,
    style.description ? `【风格说明】${style.description}` : "",
    `【正向提示】${style.promptContent}`,
    style.negativePrompt ? `【负向约束】${style.negativePrompt}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const updated = await updateBookConfig(bookId, {
    styleGuide: fullStyleGuide,
    targetWordsPerChapter: parsed.data.targetWordsPerChapter,
  });

  if (!updated) {
    return Response.json({ error: "Book not found" }, { status: 404 });
  }

  return Response.json({
    style,
    targetWordsPerChapter: updated.targetWordsPerChapter ?? 4000,
  });
}