import { z } from "zod";

import {
  getDetailedOutlines,
  upsertDetailedOutline,
} from "@/lib/server/services/narrative-service";

function toChapter(raw: string): number | null {
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
}

const schema = z.object({
  sceneBeats: z.array(z.string().min(1)).min(1),
  characterGoals: z.array(z.string().min(1)).min(1),
  conflictPoint: z.string().min(1),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const all = await getDetailedOutlines(bookId);
  const detailedOutline = all.find((item) => item.chapter === normalized);
  if (!detailedOutline) {
    return Response.json({ error: "Detailed outline not found" }, { status: 404 });
  }

  return Response.json({ detailedOutline });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string; chapter: string }> },
) {
  const { bookId, chapter } = await context.params;
  const normalized = toChapter(chapter);
  if (!normalized) {
    return Response.json({ error: "Invalid chapter" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid detailed outline payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const detailedOutline = await upsertDetailedOutline(bookId, normalized, {
    chapter: normalized,
    sceneBeats: parsed.data.sceneBeats,
    characterGoals: parsed.data.characterGoals,
    conflictPoint: parsed.data.conflictPoint,
  });

  return Response.json({ detailedOutline });
}
