import { z } from "zod";

import { createThread, getThreads } from "@/lib/server/services/narrative-service";

const threadSchema = z.object({
  id: z.string().min(1).optional(),
  title: z.string().min(1),
  type: z.enum(["main", "subplot", "parallel", "flashback"]).default("subplot"),
  status: z.enum(["active", "dormant", "resolved"]).default("active"),
  lastChapter: z.number().int().nonnegative().default(0),
  povCharacterId: z.string().optional(),
  weight: z.number().positive().max(2).optional(),
  goal: z.string().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const threads = await getThreads(bookId);
  return Response.json({ threads });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = threadSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid thread payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const thread = await createThread(bookId, parsed.data);
  return Response.json({ thread }, { status: 201 });
}
