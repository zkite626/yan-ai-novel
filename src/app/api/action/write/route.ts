import { z } from "zod";

import { generateChapter } from "@/lib/server/services/chapter-service";
import { getOutline } from "@/lib/server/services/studio-service";

const schema = z.object({
  bookId: z.string().min(1),
  chapter: z.number().int().positive(),
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid action/write payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const outline = await getOutline(parsed.data.bookId);
  const item = outline.find((x) => x.chapter === parsed.data.chapter);
  const chapter = await generateChapter(parsed.data.bookId, parsed.data.chapter, item);
  return Response.json({ chapter }, { status: 201 });
}
