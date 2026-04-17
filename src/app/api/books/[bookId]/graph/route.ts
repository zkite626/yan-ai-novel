import { getChapterOutlines } from "@/lib/server/services/narrative-service";
import { getHooks } from "@/lib/server/services/narrative-service";
import { readJson } from "@/lib/server/services/io";
import { getOutline } from "@/lib/server/services/studio-service";

interface GraphNode {
  id: string;
  label: string;
  chapter?: number;
  type: "outline" | "detail" | "character" | "faction" | "event";
}

interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  type: "progression" | "foreshadow" | "resolution" | "entity-link";
}

function normalizeNameList(rows: unknown): string[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows
    .map((item) => {
      if (!item || typeof item !== "object") {
        return "";
      }
      const data = item as Record<string, unknown>;
      return typeof data.name === "string" && data.name.trim() ? data.name.trim() : "";
    })
    .filter(Boolean)
    .slice(0, 120);
}

function textIncludesName(text: string, name: string): boolean {
  if (!text || !name) {
    return false;
  }
  return text.includes(name);
}

export async function GET(
  request: Request,
  context: { params: Promise<{ bookId: string }> },
) {
  const { bookId } = await context.params;
  const searchParams = new URL(request.url).searchParams;
  const edgeTypesParam = (searchParams.get("edgeTypes") ?? "").trim();
  const includeEntities = searchParams.get("includeEntities") !== "false";
  const requestedEdgeTypes = edgeTypesParam
    .split(",")
    .map((item) => item.trim())
    .filter((item): item is GraphEdge["type"] =>
      item === "progression" || item === "foreshadow" || item === "resolution" || item === "entity-link",
    );

  const [outline, chapterOutlines, hooks, charactersData, worldData, eventsData] = await Promise.all([
    getOutline(bookId),
    getChapterOutlines(bookId),
    getHooks(bookId),
    readJson<{ characters?: unknown[] }>(`${bookId}/setup/characters.json`, { characters: [] }),
    readJson<{ factions?: unknown[] }>(`${bookId}/setup/world.json`, { factions: [] }),
    readJson<{ events?: unknown[] }>(`${bookId}/setup/events.json`, { events: [] }),
  ]);

  const source = chapterOutlines.length > 0 ? chapterOutlines : outline;

  const nodes: GraphNode[] = source.map((item) => ({
    id: `ch-${item.chapter}`,
    label: `第${item.chapter}章 ${item.title}`,
    chapter: item.chapter,
    type: chapterOutlines.length > 0 ? "detail" : "outline",
  }));

  const chapterTextMap = new Map<string, string>();
  source.forEach((item) => {
    chapterTextMap.set(
      `ch-${item.chapter}`,
      [item.title, item.summary, item.purpose, item.dramaticFunction].filter(Boolean).join(" "),
    );
  });

  const edges: GraphEdge[] = [];
  for (let i = 0; i < nodes.length - 1; i += 1) {
    const current = nodes[i];
    const next = nodes[i + 1];
    edges.push({
      id: `${current.id}->${next.id}`,
      source: current.id,
      target: next.id,
      label: "剧情推进",
        type: "progression",
    });
  }

  if (includeEntities) {
    const characterNames = normalizeNameList(charactersData.characters ?? []);
    const factionNames = normalizeNameList(worldData.factions ?? []);
    const eventNames = normalizeNameList(eventsData.events ?? []);

    const chapterNodeIds = nodes.map((item) => item.id);
    const entityGroups: Array<{ kind: GraphNode["type"]; prefix: string; names: string[] }> = [
      { kind: "character", prefix: "char", names: characterNames },
      { kind: "faction", prefix: "fac", names: factionNames },
      { kind: "event", prefix: "evt", names: eventNames },
    ];

    for (const group of entityGroups) {
      group.names.forEach((name, index) => {
        const entityId = `${group.prefix}-${index + 1}`;
        nodes.push({
          id: entityId,
          label: name,
          type: group.kind,
        });

        for (const chapterNodeId of chapterNodeIds) {
          const chapterText = chapterTextMap.get(chapterNodeId) ?? "";
          if (!textIncludesName(chapterText, name)) {
            continue;
          }

          edges.push({
            id: `${chapterNodeId}->${entityId}`,
            source: chapterNodeId,
            target: entityId,
            label: `${name} 关联章节`,
            type: "entity-link",
          });
        }
      });
    }
  }

  const nodeSet = new Set(nodes.map((item) => item.id));
  for (const hook of hooks) {
    if (!hook.expectedResolutionChapter || hook.expectedResolutionChapter <= hook.plantedChapter) {
      continue;
    }

    const source = `ch-${hook.plantedChapter}`;
    const target = `ch-${hook.expectedResolutionChapter}`;

    if (!nodeSet.has(source) || !nodeSet.has(target)) {
      continue;
    }

    edges.push({
      id: `${source}->${target}-hook-${hook.id}`,
      source,
      target,
      label: hook.status === "resolved" ? `伏笔回收: ${hook.title}` : `伏笔待回收: ${hook.title}`,
      type: hook.status === "resolved" ? "resolution" : "foreshadow",
    });
  }

  const filteredEdges = requestedEdgeTypes.length
    ? edges.filter((item) => requestedEdgeTypes.includes(item.type))
    : edges;

  return Response.json({
    nodes,
    edges: filteredEdges,
    totalNodes: nodes.length,
    totalEdges: filteredEdges.length,
    availableEdgeTypes: ["progression", "foreshadow", "resolution", "entity-link"],
    appliedEdgeTypes: requestedEdgeTypes,
    includeEntities,
  });
}