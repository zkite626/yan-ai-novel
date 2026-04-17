import { readJson } from "@/lib/server/services/io";

interface CharacterSetup {
  characters?: unknown[];
}

interface WorldData {
  factions?: unknown[];
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;

  const [characters, world] = await Promise.all([
    readJson<CharacterSetup>(`${bookId}/setup/characters.json`, { characters: [] }),
    readJson<WorldData>(`${bookId}/setup/world.json`, { factions: [] }),
  ]);

  const factionCards = world.factions ?? [];

  const payload = {
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    bookId,
    statistics: {
      characters: characters.characters?.length ?? 0,
      factions: factionCards.length,
    },
    characters: characters.characters ?? [],
    factions: factionCards,
  };

  return new Response(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${bookId}-cards-export.json"`,
    },
  });
}