import type { ChapterOutlineItem, SetupType } from "@/lib/types";
import { readJson, writeJson } from "@/lib/server/services/io";

type JsonObject = Record<string, unknown>;

const DEFAULT_SETUP: Record<SetupType, JsonObject> = {
  characters: {
    version: "1.0",
    characters: [],
  },
  world: {
    version: "1.0",
    world: {
      premise: "",
      theme: "",
      tone: "",
      era: "",
      coreConflict: "",
      taboos: [],
    },
    locations: [],
    factions: [],
    world_rules: [],
  },
  events: {
    version: "1.0",
    seedEventId: "",
    events: [],
  },
};

function asObject(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }
  return value as JsonObject;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function normalizeCharactersSetup(payload: unknown): JsonObject {
  const source = asObject(payload);
  const charactersSource = Array.isArray(source.characters) ? source.characters : [];

  const characters = charactersSource.map((item) => {
    const row = asObject(item);
    const needLegacy = asObject(row.need);
    const worldview = asObject(row.worldview);
    const motivation = asObject(row.motivation);

    const relationshipsSource = Array.isArray(row.relationships) ? row.relationships : [];
    const relationships = relationshipsSource.map((relation) => {
      const rel = asObject(relation);
      return {
        targetId: asString(rel.targetId),
        type: asString(rel.type),
        status: asString(rel.status),
        tension: asNumber(rel.tension, asNumber(rel.intensity, 0)),
        trust: asNumber(rel.trust, 0),
        note: asString(rel.note),
        sceneHook: asString(rel.sceneHook),
      };
    });

    return {
      id: asString(row.id),
      name: asString(row.name),
      role: asString(row.role),
      archetype: asString(row.archetype),
      profile: asString(row.profile),
      background: asString(row.background),
      appearance: asString(row.appearance),
      ability: asString(row.ability),
      want: asString(row.want, asString(row.goal, asString(needLegacy.external))),
      need: asString(row.need, asString(needLegacy.internal)),
      fatalFlaw: asString(row.fatalFlaw, asString(row.flaw)),
      fear: asString(row.fear),
      secret: asString(row.secret),
      innerConflict: asString(row.innerConflict, asString(row.conflict)),
      arcType: asString(row.arcType, asString(row.arc)),
      speechStyle: asString(row.speechStyle, asString(row.voice)),
      tags: asStringArray(row.tags),
      motivation: {
        drivingBelief: asString(motivation.drivingBelief),
        triggerLine: asString(motivation.triggerLine),
      },
      worldview: {
        power: asString(worldview.power),
        trust: asString(worldview.trust),
        coping: asString(worldview.coping),
      },
      behaviorRules: asStringArray(row.behaviorRules),
      forbiddenActions: asStringArray(row.forbiddenActions),
      plotFunctions: asStringArray(row.plotFunctions),
      relationships,
    };
  });

  return {
    version: "1.0",
    characters,
  };
}

function normalizeWorldSetup(payload: unknown): JsonObject {
  const source = asObject(payload);
  const worldSource = asObject(source.world);

  const locations = (Array.isArray(source.locations) ? source.locations : []).map((item) => {
    const row = asObject(item);
    return {
      id: asString(row.id),
      name: asString(row.name),
      description: asString(row.description),
      atmosphere: asString(row.atmosphere),
      dramaticPotential: asString(row.dramaticPotential),
      connections: asStringArray(row.connections),
      faction: asString(row.faction),
    };
  });

  const factions = (Array.isArray(source.factions) ? source.factions : []).map((item) => {
    const row = asObject(item);
    return {
      id: asString(row.id),
      name: asString(row.name),
      description: asString(row.description),
      coreInterest: asString(row.coreInterest),
      fear: asString(row.fear),
      resources: asStringArray(row.resources),
      relations: asObject(row.relations),
    };
  });

  const worldRules = (Array.isArray(source.world_rules) ? source.world_rules : []).map((item) => {
    const row = asObject(item);
    return {
      id: asString(row.id),
      rule: asString(row.rule),
      description: asString(row.description),
      consequence: asString(row.consequence),
      isHard: Boolean(row.isHard),
    };
  });

  return {
    version: "1.0",
    world: {
      premise: asString(worldSource.premise),
      theme: asString(worldSource.theme),
      tone: asString(worldSource.tone),
      era: asString(worldSource.era),
      coreConflict: asString(worldSource.coreConflict),
      taboos: asStringArray(worldSource.taboos),
    },
    locations,
    factions,
    world_rules: worldRules,
  };
}

function normalizeEventsSetup(payload: unknown): JsonObject {
  const source = asObject(payload);
  const eventsSource = Array.isArray(source.events) ? source.events : [];

  const events = eventsSource.map((item) => {
    const row = asObject(item);
    return {
      id: asString(row.id),
      name: asString(row.name),
      type: asString(row.type),
      summary: asString(row.summary),
      preconditions: asStringArray(row.preconditions),
      effects: asStringArray(row.effects),
      triggers: asStringArray(row.triggers),
      stakes: asString(row.stakes),
      suggestedAct: Number(row.suggestedAct) || 1,
      suggestedFunction: asString(row.suggestedFunction),
      povHint: asString(row.povHint),
    };
  });

  return {
    version: "1.0",
    seedEventId: asString(source.seedEventId),
    events,
  };
}

function normalizeSetup(type: SetupType, payload: unknown): JsonObject {
  if (type === "characters") {
    return normalizeCharactersSetup(payload);
  }
  if (type === "world") {
    return normalizeWorldSetup(payload);
  }
  return normalizeEventsSetup(payload);
}

export async function getSetup(bookId: string, type: SetupType): Promise<unknown> {
  const fallback = DEFAULT_SETUP[type];
  const raw = await readJson<unknown>(`${bookId}/setup/${type}.json`, fallback);
  return normalizeSetup(type, raw);
}

export async function saveSetup(bookId: string, type: SetupType, payload: unknown): Promise<void> {
  await writeJson(`${bookId}/setup/${type}.json`, normalizeSetup(type, payload));
}

export async function getOutline(bookId: string): Promise<ChapterOutlineItem[]> {
  return readJson<ChapterOutlineItem[]>(`${bookId}/outline/chapters.json`, []);
}

export async function saveOutline(bookId: string, payload: ChapterOutlineItem[]): Promise<void> {
  await writeJson(`${bookId}/outline/chapters.json`, payload);
}
