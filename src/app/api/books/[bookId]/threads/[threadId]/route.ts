import { z } from "zod";

import { deleteThread, updateThread } from "@/lib/server/services/narrative-service";

const updateSchema = z.object({
  title: z.string().optional(),
  type: z.enum(["main", "subplot", "parallel", "flashback"]).optional(),
  status: z.enum(["active", "dormant", "resolved"]).optional(),
  lastChapter: z.number().int().nonnegative().optional(),
  povCharacterId: z.string().optional(),
  weight: z.number().positive().max(2).optional(),
  goal: z.string().optional(),
});

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string; threadId: string }> },
) {
  const { bookId, threadId } = await context.params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid thread update payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const thread = await updateThread(bookId, threadId, parsed.data);
  if (!thread) {
    return Response.json({ error: "Thread not found" }, { status: 404 });
  }

  return Response.json({ thread });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ bookId: string; threadId: string }> },
) {
  const { bookId, threadId } = await context.params;
  const deleted = await deleteThread(bookId, threadId);
  if (!deleted) {
    return Response.json({ error: "Thread not found" }, { status: 404 });
  }
  return Response.json({ ok: true });
}
