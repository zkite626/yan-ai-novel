import { randomUUID } from "node:crypto";

import { z } from "zod";

import { getHooks } from "@/lib/server/services/narrative-service";
import { setHooks } from "@/lib/server/services/narrative-service";

const createSchema = z.object({
  title: z.string().min(1),
  plantedChapter: z.number().int().positive(),
  expectedResolutionChapter: z.number().int().positive().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const hooks = await getHooks(bookId);
  return Response.json({ hooks });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid hook payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const hooks = await getHooks(bookId);
  const hook = {
    id: `hook-${randomUUID().slice(0, 8)}`,
    title: parsed.data.title,
    plantedChapter: parsed.data.plantedChapter,
    expectedResolutionChapter: parsed.data.expectedResolutionChapter,
    status: "open" as const,
  };

  hooks.unshift(hook);
  await setHooks(bookId, hooks);

  return Response.json({ hook }, { status: 201 });
}
