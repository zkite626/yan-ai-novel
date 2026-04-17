import { z } from "zod";

import {
  generateChapter,
  listChapters,
  saveChapter,
} from "@/lib/server/services/chapter-service";
import { getOutline } from "@/lib/server/services/studio-service";

const writeSchema = z.object({
  chapter: z.number().int().positive(),
  mode: z.enum(["manual", "generate"]).default("generate"),
  title: z.string().optional(),
  content: z.string().optional(),
  status: z.enum(["draft", "final"]).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const chapters = await listChapters(bookId);
  return Response.json({ chapters });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = writeSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid chapter payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.mode === "manual") {
    if (!parsed.data.content) {
      return Response.json({ error: "content is required in manual mode" }, { status: 400 });
    }

    const chapter = await saveChapter(bookId, parsed.data.chapter, {
      title: parsed.data.title,
      content: parsed.data.content,
      status: parsed.data.status,
    });

    return Response.json({ chapter }, { status: 201 });
  }

  const outline = await getOutline(bookId);
  const outlineItem = outline.find((item) => item.chapter === parsed.data.chapter);
  const chapter = await generateChapter(bookId, parsed.data.chapter, outlineItem);
  return Response.json({ chapter }, { status: 201 });
}
