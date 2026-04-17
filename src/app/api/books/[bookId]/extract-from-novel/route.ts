import { z } from "zod";

import { getBook } from "@/lib/server/book-service";
import { aiGenerateSetup } from "@/lib/server/services/narrative-service";
import { saveSetup } from "@/lib/server/services/studio-service";

const schema = z.object({
  text: z.string().min(1),
  genre: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid extract payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const book = await getBook(bookId);
  const truncated = parsed.data.text.slice(0, 15000);

  let extracted;
  try {
    extracted = await aiGenerateSetup({
      bookTitle: book?.title || "未命名小说",
      genre: parsed.data.genre || book?.genre || "未分类",
      idea: `请从以下小说文本提取角色、世界与事件设定：\n${truncated}`,
    });
  } catch {
    extracted = {
      characters: { characters: [] },
      world: { world: {} },
      events: { events: [] },
    };
  }

  await saveSetup(bookId, "characters", extracted.characters);
  await saveSetup(bookId, "world", extracted.world);
  await saveSetup(bookId, "events", extracted.events);

  return Response.json({ ok: true, data: extracted, extracted });
}
