import { getChapterOutlines, getHooks } from "@/lib/server/services/narrative-service";
import { readJson } from "@/lib/server/services/io";
import { getOutline } from "@/lib/server/services/studio-service";

interface PromptTemplateItem {
  key: string;
  name: string;
  category: string;
  content: string;
  isActive: boolean;
  updatedAt: string;
}

interface InspirationItem {
  id: string;
  title: string;
  summary: string;
  tags: string[];
  createdAt: string;
}

interface CareerSystemState {
  systems?: Array<{ id: string; name: string }>;
}

interface WorldSetupState {
  locations?: unknown[];
  factions?: unknown[];
  world_rules?: unknown[];
}

interface WritingStyleState {
  updatedAt?: string;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;

  const [ideas, templates, hooks, careers, outline, chapterOutlines, writingStyle, characters, world] =
    await Promise.all([
      readJson<InspirationItem[]>(`${bookId}/inspiration/ideas.json`, []),
      readJson<PromptTemplateItem[]>(`${bookId}/prompts/templates.json`, []),
      getHooks(bookId),
      readJson<CareerSystemState>(`${bookId}/setup/careers.json`, { systems: [] }),
      getOutline(bookId),
      getChapterOutlines(bookId),
      readJson<WritingStyleState>(`${bookId}/state/writing-style.json`, {}),
      readJson<{ characters?: unknown[] }>(`${bookId}/setup/characters.json`, { characters: [] }),
      readJson<WorldSetupState>(`${bookId}/setup/world.json`, {
        locations: [],
        factions: [],
        world_rules: [],
      }),
    ]);

  const graphSource = chapterOutlines.length > 0 ? chapterOutlines : outline;
  const progressionEdges = Math.max(graphSource.length - 1, 0);

  const hookEdges = hooks.filter(
    (item) => item.expectedResolutionChapter && item.expectedResolutionChapter > item.plantedChapter,
  );

  return Response.json({
    updatedAt: new Date().toISOString(),
    sections: {
      creative: {
        inspirations: ideas.length,
        templates: templates.length,
        styleUpdatedAt: writingStyle.updatedAt ?? null,
      },
      analysis: {
        graphNodes: graphSource.length,
        graphEdges: progressionEdges + hookEdges.length,
      },
      world: {
        hooksOpen: hooks.filter((item) => item.status === "open").length,
        hooksResolved: hooks.filter((item) => item.status === "resolved").length,
        careerSystems: careers.systems?.length ?? 0,
        characters: characters.characters?.length ?? 0,
        factions: world.factions?.length ?? 0,
        locations: world.locations?.length ?? 0,
        worldRules: world.world_rules?.length ?? 0,
      },
      ops: {
        importEnabled: true,
        exportFormats: ["md", "txt"],
      },
    },
  });
}
