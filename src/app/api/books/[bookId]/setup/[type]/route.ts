import { z } from "zod";

import { getSetup, saveSetup } from "@/lib/server/services/studio-service";
import type { SetupType } from "@/lib/types";

const setupTypeSchema = z.enum(["characters", "world", "events"]);

function parseType(value: string): SetupType | null {
  const parsed = setupTypeSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string; type: string }> },
) {
  const { bookId, type } = await context.params;
  const normalized = parseType(type);
  if (!normalized) {
    return Response.json({ error: "Invalid setup type" }, { status: 400 });
  }

  const data = await getSetup(bookId, normalized);
  return Response.json({ type: normalized, data });
}

export async function PUT(
  request: Request,
  context: { params: Promise<{ bookId: string; type: string }> },
) {
  const { bookId, type } = await context.params;
  const normalized = parseType(type);
  if (!normalized) {
    return Response.json({ error: "Invalid setup type" }, { status: 400 });
  }

  const body = await request.json();
  await saveSetup(bookId, normalized, body);
  return Response.json({ ok: true });
}
