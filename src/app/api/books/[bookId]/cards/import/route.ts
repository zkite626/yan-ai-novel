import { z } from "zod";

import { readJson, writeJson } from "@/lib/server/services/io";

const payloadSchema = z.object({
  characters: z.array(z.unknown()).optional().default([]),
  factions: z.array(z.unknown()).optional().default([]),
  merge: z.boolean().optional().default(true),
});

function getIdentity(item: unknown): string {
  if (!item || typeof item !== "object") {
    return "";
  }
  const value = item as Record<string, unknown>;
  const id = typeof value.id === "string" ? value.id : "";
  const name = typeof value.name === "string" ? value.name : "";
  return id || name;
}

function mergeByIdentity(existing: unknown[], incoming: unknown[]): unknown[] {
  const map = new Map<string, unknown>();
  for (const item of existing) {
    const key = getIdentity(item);
    if (key) {
      map.set(key, item);
    }
  }
  for (const item of incoming) {
    const key = getIdentity(item);
    if (key) {
      map.set(key, item);
    }
  }

  const withoutIdentity = incoming.filter((item) => !getIdentity(item));
  return [...map.values(), ...withoutIdentity];
}

export async function POST(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const body = await request.json();
  const parsed = payloadSchema.safeParse(body);

  if (!parsed.success) {
    return Response.json({ error: "Invalid cards import payload", issues: parsed.error.flatten() }, { status: 400 });
  }

  const existingCharacters = await readJson<{ characters: unknown[] }>(`${bookId}/setup/characters.json`, {
    characters: [],
  });
  const existingWorld = await readJson<{ factions?: unknown[] }>(`${bookId}/setup/world.json`, {
    factions: [],
  });

  const mergedCharacters = parsed.data.merge
    ? mergeByIdentity(existingCharacters.characters ?? [], parsed.data.characters)
    : parsed.data.characters;
  const mergedFactions = parsed.data.merge
    ? mergeByIdentity(existingWorld.factions ?? [], parsed.data.factions)
    : parsed.data.factions;

  await writeJson(`${bookId}/setup/characters.json`, { characters: mergedCharacters });
  await writeJson(`${bookId}/setup/world.json`, {
    ...existingWorld,
    factions: mergedFactions,
  });

  return Response.json({
    success: true,
    statistics: {
      characters: mergedCharacters.length,
      factions: mergedFactions.length,
    },
  });
}