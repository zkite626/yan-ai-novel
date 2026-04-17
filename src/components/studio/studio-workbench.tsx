"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";

import type { ChapterOutlineItem, ChapterRecord, TimelineEvent } from "@/lib/types";

const MODULES = [
  "项目设定",
  "角色设定",
  "世界设定",
  "叙事规划",
  "内容生成",
  "审校与发布",
] as const;

type SetupArrayBucket = "characters" | "locations" | "factions" | "world_rules";

function parseJsonSafe<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

function getSetupRows(payload: string, bucket: SetupArrayBucket): Array<Record<string, unknown>> {
  const parsed = parseJsonSafe<Record<string, unknown>>(payload, {});
  const rows = parsed[bucket];
  return Array.isArray(rows) ? (rows as Array<Record<string, unknown>>) : [];
}

function getSetupDefaultColumns(bucket: SetupArrayBucket): string[] {
  if (bucket === "characters") {
    return ["name", "role", "archetype", "want", "need", "fatalFlaw", "arcType"];
  }
  if (bucket === "locations") {
    return ["name", "description"];
  }
  if (bucket === "factions") {
    return ["name", "description"];
  }
  return ["rule", "description"];
}

function getSetupColumns(rows: Array<Record<string, unknown>>, bucket: SetupArrayBucket): string[] {
  if (rows.length === 0) {
    return getSetupDefaultColumns(bucket);
  }
  const keys = new Set<string>();
  for (const row of rows) {
    for (const key of Object.keys(row)) {
      keys.add(key);
    }
  }
  return Array.from(keys);
}

function getNewRowTemplate(bucket: SetupArrayBucket): string {
  if (bucket === "characters") {
    return '{\n  "id": "",\n  "name": "",\n  "role": "",\n  "archetype": "",\n  "profile": "",\n  "want": "",\n  "need": "",\n  "fatalFlaw": "",\n  "arcType": "",\n  "speechStyle": "",\n  "tags": [],\n  "relationships": []\n}';
  }
  if (bucket === "locations") {
    return '{\n  "name": "",\n  "description": "",\n  "culture": ""\n}';
  }
  if (bucket === "factions") {
    return '{\n  "name": "",\n  "description": "",\n  "power": ""\n}';
  }
  return '{\n  "rule": "",\n  "description": ""\n}';
}

function formatDisplayValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "-";
  }
  if (typeof value === "string") {
    return value || "-";
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => formatDisplayValue(item)).filter((item) => item !== "-");
    return items.length > 0 ? items.join("；") : "-";
  }
  if (typeof value === "object") {
    const pairs = Object.entries(value as Record<string, unknown>).map(
      ([key, val]) => `${key}: ${formatDisplayValue(val)}`,
    );
    return pairs.length > 0 ? pairs.join("；") : "-";
  }
  return String(value);
}

export function StudioWorkbench({
  bookId,
  step,
}: {
  bookId: string;
  step: number;
}) {
  const [jsonPayload, setJsonPayload] = useState('{\n  "characters": []\n}');
  const [projectPayload, setProjectPayload] = useState({
    synopsis: "",
    styleGuide: "",
    targetWordsPerChapter: 4000,
  });
  const [outlinePayload, setOutlinePayload] = useState(
    '[\n  {"chapter":1,"title":"开局","purpose":"建立冲突","dramaticFunction":"setup","summary":"主角遭遇重大挫折"}\n]',
  );
  const [chapterNumber, setChapterNumber] = useState(1);
  const [chapterText, setChapterText] = useState("");
  const [chapterList, setChapterList] = useState<ChapterRecord[]>([]);
  const [auditText, setAuditText] = useState("");
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiInitIdea, setAiInitIdea] = useState("");
  const [setupLoaded, setSetupLoaded] = useState(false);
  const [isSetupEditModalOpen, setIsSetupEditModalOpen] = useState(false);
  const [setupEditTarget, setSetupEditTarget] = useState<
    | { kind: "project-field"; field: "targetWordsPerChapter" | "synopsis" | "styleGuide" }
    | { kind: "row"; bucket: SetupArrayBucket; index: number }
    | { kind: "extra"; key: string }
    | { kind: "new-row"; bucket: SetupArrayBucket }
    | null
  >(null);
  const [setupEditMode, setSetupEditMode] = useState<"form" | "json">("form");
  const [newRowMode, setNewRowMode] = useState<"form" | "json">("form");
  const [draftJsonPayload, setDraftJsonPayload] = useState('{\n  "characters": []\n}');
  const [draftProjectPayload, setDraftProjectPayload] = useState({
    synopsis: "",
    styleGuide: "",
    targetWordsPerChapter: 4000,
  });
  const [newRowFields, setNewRowFields] = useState<Array<{ id: number; key: string; value: string }>>([]);
  const [newSetupRowJson, setNewSetupRowJson] = useState('{\n  "name": ""\n}');
  const [targetJsonDraft, setTargetJsonDraft] = useState("{}");
  const nextFieldIdRef = useRef(1);

  const [outlineTitle, setOutlineTitle] = useState("");
  const [outlinePurpose, setOutlinePurpose] = useState("");
  const [outlineSummary, setOutlineSummary] = useState("");
  const [characterViewIndex, setCharacterViewIndex] = useState<number | null>(null);
  const [characterDraft, setCharacterDraft] = useState<Record<string, unknown> | null>(null);
  const [characterModalMode, setCharacterModalMode] = useState<"form" | "json">("form");
  const [characterJsonDraft, setCharacterJsonDraft] = useState("{}");

  const activeTitle = useMemo(() => MODULES[Math.max(0, Math.min(5, step - 1))], [step]);
  const setupType = useMemo<"project" | "characters" | "world">(() => {
    if (step === 1) {
      return "project";
    }
    if (step === 2) {
      return "characters";
    }
    return "world";
  }, [step]);

  const characterRows = getSetupRows(jsonPayload, "characters");
  const locationRows = getSetupRows(jsonPayload, "locations");
  const factionRows = getSetupRows(jsonPayload, "factions");
  const worldRuleRows = getSetupRows(jsonPayload, "world_rules");

  const characterColumns = ["name", "role", "archetype", "want", "need", "arcType"];
  const locationColumns = getSetupColumns(locationRows, "locations");
  const factionColumns = getSetupColumns(factionRows, "factions");
  const worldRuleColumns = getSetupColumns(worldRuleRows, "world_rules");

  const setupExtraEntries = (() => {
    if (setupType === "project") {
      return [] as Array<{ key: string; value: unknown }>;
    }
    const parsed = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
    const hiddenKeys = setupType === "characters" ? ["characters"] : ["world", "locations", "factions", "world_rules"];
    return Object.entries(parsed)
      .filter(([key]) => !hiddenKeys.includes(key))
      .map(([key, value]) => ({ key, value }));
  })();

  const defaultBucket: SetupArrayBucket = setupType === "characters" ? "characters" : "locations";
  const activeDraftBucket: SetupArrayBucket =
    setupEditTarget && (setupEditTarget.kind === "row" || setupEditTarget.kind === "new-row")
      ? setupEditTarget.bucket
      : defaultBucket;

  const draftRows = setupType === "project" ? ([] as Array<Record<string, unknown>>) : getSetupRows(draftJsonPayload, activeDraftBucket);
  const draftColumns = getSetupColumns(draftRows, activeDraftBucket);

  const hasSetupContent = (() => {
    if (setupType === "project") {
      return Boolean(projectPayload.synopsis.trim() || projectPayload.styleGuide.trim());
    }
    if (setupType === "characters") {
      return characterRows.length > 0;
    }
    return locationRows.length > 0 || factionRows.length > 0 || worldRuleRows.length > 0;
  })();
  const canUsePortal = typeof document !== "undefined";

  function allocFieldId(): number {
    const id = nextFieldIdRef.current;
    nextFieldIdRef.current += 1;
    return id;
  }

  function parseCellValue(value: string): unknown {
    const trimmed = value.trim();
    if (!trimmed) {
      return "";
    }
    if (trimmed === "true") {
      return true;
    }
    if (trimmed === "false") {
      return false;
    }
    if (trimmed === "null") {
      return null;
    }
    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric) && /^-?\d+(\.\d+)?$/.test(trimmed)) {
      return numeric;
    }
    if ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]"))) {
      try {
        return JSON.parse(trimmed) as unknown;
      } catch {
        return value;
      }
    }
    return value;
  }

  function createDefaultNewRowFields(bucket: SetupArrayBucket) {
    if (bucket === "characters") {
      return [
        { id: allocFieldId(), key: "name", value: "" },
        { id: allocFieldId(), key: "role", value: "" },
        { id: allocFieldId(), key: "archetype", value: "" },
        { id: allocFieldId(), key: "want", value: "" },
        { id: allocFieldId(), key: "need", value: "" },
        { id: allocFieldId(), key: "fatalFlaw", value: "" },
      ];
    }
    if (bucket === "locations") {
      return [
        { id: allocFieldId(), key: "name", value: "" },
        { id: allocFieldId(), key: "description", value: "" },
        { id: allocFieldId(), key: "culture", value: "" },
      ];
    }
    if (bucket === "factions") {
      return [
        { id: allocFieldId(), key: "name", value: "" },
        { id: allocFieldId(), key: "description", value: "" },
        { id: allocFieldId(), key: "power", value: "" },
      ];
    }
    return [
      { id: allocFieldId(), key: "rule", value: "" },
      { id: allocFieldId(), key: "description", value: "" },
    ];
  }

  function openSetupEditor(
    target:
      | { kind: "project-field"; field: "targetWordsPerChapter" | "synopsis" | "styleGuide" }
      | { kind: "row"; bucket: SetupArrayBucket; index: number }
      | { kind: "extra"; key: string }
      | { kind: "new-row"; bucket: SetupArrayBucket },
  ) {
    setSetupEditMode("form");
    setNewRowMode("form");
    setSetupEditTarget(target);
    if (setupType === "project") {
      setDraftProjectPayload(projectPayload);
      setDraftJsonPayload(JSON.stringify(projectPayload, null, 2));
      if (target.kind === "project-field") {
        setTargetJsonDraft(
          JSON.stringify(
            {
              [target.field]: projectPayload[target.field],
            },
            null,
            2,
          ),
        );
      }
    } else {
      setDraftJsonPayload(jsonPayload);
      const bucket = target.kind === "new-row" || target.kind === "row" ? target.bucket : defaultBucket;
      setNewRowFields(createDefaultNewRowFields(bucket));
      setNewSetupRowJson(getNewRowTemplate(bucket));
      if (target.kind === "row") {
        const rows = getSetupRows(jsonPayload, target.bucket);
        setTargetJsonDraft(JSON.stringify(rows[target.index] ?? {}, null, 2));
      }
      if (target.kind === "extra") {
        const data = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
        setTargetJsonDraft(JSON.stringify(data[target.key] ?? "", null, 2));
      }
    }
    setIsSetupEditModalOpen(true);
  }

  function closeSetupEditor() {
    setIsSetupEditModalOpen(false);
    setSetupEditTarget(null);
  }

  function createEmptyCharacter(): Record<string, unknown> {
    return {
      id: "",
      name: "",
      role: "",
      archetype: "",
      profile: "",
      want: "",
      need: "",
      fatalFlaw: "",
      fear: "",
      arcType: "",
      speechStyle: "",
      motivation: {
        drivingBelief: "",
        triggerLine: "",
      },
      worldview: {
        power: "",
        trust: "",
        coping: "",
      },
      relationships: [],
    };
  }

  function openCharacterCreator() {
    setCharacterViewIndex(null);
    const empty = createEmptyCharacter();
    setCharacterDraft(empty);
    setCharacterModalMode("form");
    setCharacterJsonDraft(JSON.stringify(empty, null, 2));
  }

  function openCharacterViewer(index: number) {
    const row = characterRows[index] ?? {};
    setCharacterViewIndex(index);
    const cloned = JSON.parse(JSON.stringify(row)) as Record<string, unknown>;
    setCharacterDraft(cloned);
    setCharacterModalMode("form");
    setCharacterJsonDraft(JSON.stringify(cloned, null, 2));
  }

  function closeCharacterViewer() {
    setCharacterViewIndex(null);
    setCharacterDraft(null);
  }

  function updateCharacterField(key: string, value: unknown) {
    setCharacterDraft((prev) => ({ ...(prev ?? {}), [key]: value }));
  }

  function updateCharacterNestedField(parent: "motivation" | "worldview", key: string, value: unknown) {
    setCharacterDraft((prev) => {
      const source = prev ?? {};
      const current = source[parent];
      const nested = current && typeof current === "object" && !Array.isArray(current) ? (current as Record<string, unknown>) : {};
      return {
        ...source,
        [parent]: {
          ...nested,
          [key]: value,
        },
      };
    });
  }

  function updateCharacterRelationships(index: number, key: string, value: unknown) {
    setCharacterDraft((prev) => {
      const source = prev ?? {};
      const rows = Array.isArray(source.relationships)
        ? ([...source.relationships] as Array<Record<string, unknown>>)
        : [];
      const target = rows[index] ?? {};
      rows[index] = {
        ...target,
        [key]: value,
      };
      return {
        ...source,
        relationships: rows,
      };
    });
  }

  function addCharacterRelationship() {
    setCharacterDraft((prev) => {
      const source = prev ?? {};
      const rows = Array.isArray(source.relationships)
        ? ([...source.relationships] as Array<Record<string, unknown>>)
        : [];
      rows.push({
        targetId: "",
        type: "",
        status: "",
        tension: 0,
        trust: 0,
        note: "",
        sceneHook: "",
      });
      return {
        ...source,
        relationships: rows,
      };
    });
  }

  function removeCharacterRelationship(index: number) {
    setCharacterDraft((prev) => {
      const source = prev ?? {};
      const rows = Array.isArray(source.relationships)
        ? ([...source.relationships] as Array<Record<string, unknown>>)
        : [];
      rows.splice(index, 1);
      return {
        ...source,
        relationships: rows,
      };
    });
  }

  function saveCharacterViewer() {
    let nextCharacterDraft = characterDraft;
    if (characterModalMode === "json") {
      try {
        const parsed = JSON.parse(characterJsonDraft) as Record<string, unknown>;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
          setMessage("角色 JSON 必须是对象格式。\n例如：{\"name\":\"主角\",\"role\":\"主角\"}");
          return;
        }
        nextCharacterDraft = parsed;
      } catch {
        setMessage("角色 JSON 格式错误，请修正后再保存。");
        return;
      }
    }

    if (!nextCharacterDraft) {
      closeCharacterViewer();
      return;
    }
    const source = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
    const rows = Array.isArray(source.characters)
      ? ([...source.characters] as Array<Record<string, unknown>>)
      : [];
    if (characterViewIndex === null) {
      rows.push(nextCharacterDraft);
    } else {
      rows[characterViewIndex] = nextCharacterDraft;
    }
    setJsonPayload(
      JSON.stringify(
        {
          ...source,
          characters: rows,
        },
        null,
        2,
      ),
    );
    setMessage(
      characterViewIndex === null
        ? "角色草稿已新增，点击“保存当前模块”后写入文件。"
        : "角色草稿已更新，点击“保存当前模块”后写入文件。",
    );
    closeCharacterViewer();
  }

  function applySetupEditorChanges() {
    if (!setupEditTarget) {
      setIsSetupEditModalOpen(false);
      return;
    }

    if (setupType === "project") {
      if (setupEditTarget.kind !== "project-field") {
        setMessage("请点击具体字段进行编辑。\n当前不支持整模块直接编辑。");
        return;
      }
      if (setupEditMode === "form") {
        setProjectPayload(draftProjectPayload);
      } else {
        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(targetJsonDraft) as Record<string, unknown>;
        } catch {
          setMessage("JSON 格式错误，无法应用。\n请确认是对象格式。\n例如：{\"synopsis\":\"...\"}");
          return;
        }
        const field = setupEditTarget.field;
        const value = parsed[field];
        setProjectPayload((prev) => ({
          ...prev,
          [field]: field === "targetWordsPerChapter" ? Number(value) || 4000 : String(value ?? ""),
        }));
      }
      setIsSetupEditModalOpen(false);
      setSetupEditTarget(null);
      setMessage("编辑内容已应用到当前草稿，点击“保存当前模块”后写入文件。");
      return;
    }

    if (setupEditTarget.kind === "new-row") {
      const bucket = setupEditTarget.bucket;
      if (newRowMode === "form") {
        const newRow: Record<string, unknown> = {};
        for (const item of newRowFields) {
          const key = item.key.trim();
          if (!key) {
            continue;
          }
          newRow[key] = parseCellValue(item.value);
        }
        if (Object.keys(newRow).length === 0) {
          setMessage("请至少填写一个字段名与字段值。\n输入框模式支持完整字段录入。");
          return;
        }
        const data = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
        const current = Array.isArray(data[bucket]) ? (data[bucket] as Array<Record<string, unknown>>) : [];
        setJsonPayload(JSON.stringify({ ...data, [bucket]: [...current, newRow] }, null, 2));
      } else {
        let newRow: Record<string, unknown>;
        try {
          newRow = JSON.parse(newSetupRowJson) as Record<string, unknown>;
        } catch {
          setMessage("新增内容必须是合法 JSON 对象。\n例如：{\"name\":\"主角\",\"role\":\"核心视角\"}");
          return;
        }
        if (!newRow || typeof newRow !== "object" || Array.isArray(newRow)) {
          setMessage("请填写 JSON 对象，而不是数组或其他类型。\n例如：{\"name\":\"主角\",\"role\":\"核心视角\"}");
          return;
        }
        const data = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
        const current = Array.isArray(data[bucket]) ? (data[bucket] as Array<Record<string, unknown>>) : [];
        setJsonPayload(JSON.stringify({ ...data, [bucket]: [...current, newRow] }, null, 2));
      }
      setIsSetupEditModalOpen(false);
      setSetupEditTarget(null);
      setMessage("已新增记录，点击“保存当前模块”后写入文件。");
      return;
    }

    if (setupEditTarget.kind === "row") {
      const bucket = setupEditTarget.bucket;
      if (setupEditMode === "form") {
        setJsonPayload(draftJsonPayload);
      } else {
        let row: Record<string, unknown>;
        try {
          row = JSON.parse(targetJsonDraft) as Record<string, unknown>;
        } catch {
          setMessage("行级 JSON 格式错误，无法应用。\n请填写对象格式。\n例如：{\"name\":\"主角\"}");
          return;
        }
        const source = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
        const current = Array.isArray(source[bucket]) ? ([...source[bucket]] as Array<Record<string, unknown>>) : [];
        current[setupEditTarget.index] = row;
        setJsonPayload(JSON.stringify({ ...source, [bucket]: current }, null, 2));
      }
      setIsSetupEditModalOpen(false);
      setSetupEditTarget(null);
      setMessage("已更新该条记录，点击“保存当前模块”后写入文件。");
      return;
    }

    if (setupEditTarget.kind === "extra") {
      const source = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
      if (setupEditMode === "form") {
        setJsonPayload(draftJsonPayload);
      } else {
        setJsonPayload(
          JSON.stringify(
            {
              ...source,
              [setupEditTarget.key]: parseCellValue(targetJsonDraft),
            },
            null,
            2,
          ),
        );
      }
      setIsSetupEditModalOpen(false);
      setSetupEditTarget(null);
      setMessage("已更新该字段，点击“保存当前模块”后写入文件。");
      return;
    }
  }

  function updateDraftRowCell(bucket: SetupArrayBucket, index: number, key: string, value: string) {
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const current = Array.isArray(data[bucket]) ? ([...data[bucket]] as Array<Record<string, unknown>>) : [];
    if (!current[index]) {
      return;
    }
    current[index] = {
      ...current[index],
      [key]: parseCellValue(value),
    };
    setDraftJsonPayload(JSON.stringify({ ...data, [bucket]: current }, null, 2));
  }

  function updateDraftRowNestedCell(
    bucket: SetupArrayBucket,
    index: number,
    parentKey: string,
    childKey: string,
    value: string,
  ) {
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const current = Array.isArray(data[bucket]) ? ([...data[bucket]] as Array<Record<string, unknown>>) : [];
    if (!current[index]) {
      return;
    }
    const parentRaw = current[index][parentKey];
    const parent =
      parentRaw && typeof parentRaw === "object" && !Array.isArray(parentRaw)
        ? (parentRaw as Record<string, unknown>)
        : {};
    current[index] = {
      ...current[index],
      [parentKey]: {
        ...parent,
        [childKey]: parseCellValue(value),
      },
    };
    setDraftJsonPayload(JSON.stringify({ ...data, [bucket]: current }, null, 2));
  }

  function removeDraftRowField(bucket: SetupArrayBucket, index: number, key: string) {
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const current = Array.isArray(data[bucket]) ? ([...data[bucket]] as Array<Record<string, unknown>>) : [];
    if (!current[index]) {
      return;
    }
    const copy = { ...current[index] };
    delete copy[key];
    current[index] = copy;
    setDraftJsonPayload(JSON.stringify({ ...data, [bucket]: current }, null, 2));
  }

  function removeDraftRow(bucket: SetupArrayBucket, index: number) {
    const ok = window.confirm("确认删除这条记录吗？\n该操作会修改当前草稿内容。");
    if (!ok) {
      return;
    }
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const current = Array.isArray(data[bucket]) ? ([...data[bucket]] as Array<Record<string, unknown>>) : [];
    current.splice(index, 1);
    setDraftJsonPayload(JSON.stringify({ ...data, [bucket]: current }, null, 2));
  }

  function removeDraftColumn(bucket: SetupArrayBucket, column: string) {
    const ok = window.confirm(`确认删除字段 ${column} 吗？\n该字段会从当前表格所有记录中移除。`);
    if (!ok) {
      return;
    }
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const current = Array.isArray(data[bucket]) ? ([...data[bucket]] as Array<Record<string, unknown>>) : [];
    const next = current.map((row) => {
      const copy = { ...row };
      delete copy[column];
      return copy;
    });
    setDraftJsonPayload(JSON.stringify({ ...data, [bucket]: next }, null, 2));
  }

  function updateDraftExtraField(key: string, value: string) {
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    setDraftJsonPayload(
      JSON.stringify(
        {
          ...data,
          [key]: parseCellValue(value),
        },
        null,
        2,
      ),
    );
  }

  function updateDraftExtraNestedField(key: string, childKey: string, value: string) {
    const data = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
    const parentRaw = data[key];
    const parent =
      parentRaw && typeof parentRaw === "object" && !Array.isArray(parentRaw)
        ? (parentRaw as Record<string, unknown>)
        : {};

    setDraftJsonPayload(
      JSON.stringify(
        {
          ...data,
          [key]: {
            ...parent,
            [childKey]: parseCellValue(value),
          },
        },
        null,
        2,
      ),
    );
  }

  function addNewFieldRow() {
    setNewRowFields((prev) => [...prev, { id: allocFieldId(), key: "", value: "" }]);
  }

  function updateNewFieldRow(id: number, field: "key" | "value", value: string) {
    setNewRowFields((prev) => prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)));
  }

  function removeNewFieldRow(id: number) {
    setNewRowFields((prev) => prev.filter((item) => item.id !== id));
  }

  function appendOutlineByForm() {
    if (!outlineTitle.trim() || !outlineSummary.trim()) {
      setMessage("请至少填写章节标题和摘要。");
      return;
    }
    const data = parseJsonSafe<ChapterOutlineItem[]>(outlinePayload, []);
    const chapter = data.length + 1;
    const next: ChapterOutlineItem[] = [
      ...data,
      {
        chapter,
        title: outlineTitle.trim(),
        purpose: outlinePurpose.trim() || "推进主线",
        dramaticFunction: "turning",
        summary: outlineSummary.trim(),
      },
    ];
    setOutlinePayload(JSON.stringify(next, null, 2));
    setOutlineTitle("");
    setOutlinePurpose("");
    setOutlineSummary("");
    setMessage("已将大纲表单内容追加到 JSON。你仍可继续手工编辑 JSON。");
  }

  const loadCurrentSetup = useCallback(async () => {
    setBusy(true);
    setMessage("");
    setSetupLoaded(false);

    if (setupType === "project") {
      const response = await fetch(`/api/books/${bookId}/config`);
      const data = (await response.json()) as {
        synopsis?: string;
        styleGuide?: string;
        targetWordsPerChapter?: number;
        error?: string;
      };
      setBusy(false);
      if (!response.ok) {
        setMessage(data.error ?? "加载失败");
        return;
      }
      setProjectPayload({
        synopsis: data.synopsis ?? "",
        styleGuide: data.styleGuide ?? "",
        targetWordsPerChapter: data.targetWordsPerChapter ?? 4000,
      });
      setSetupLoaded(true);
      return;
    }

    const response = await fetch(`/api/books/${bookId}/setup/${setupType}`);
    const data = (await response.json()) as { data?: unknown; error?: string };
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "加载失败");
      return;
    }
    setJsonPayload(JSON.stringify(data.data, null, 2));
    setNewSetupRowJson(getNewRowTemplate(defaultBucket));
    setSetupLoaded(true);
  }, [bookId, setupType, defaultBucket]);

  async function saveSetup() {
    setBusy(true);
    setMessage("");

    if (setupType === "project") {
      const response = await fetch(`/api/books/${bookId}/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projectPayload),
      });
      setBusy(false);
      setMessage(response.ok ? "项目设定已保存。" : "保存失败。");
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonPayload);
    } catch {
      setBusy(false);
      setMessage("JSON 格式错误。");
      return;
    }

    const response = await fetch(`/api/books/${bookId}/setup/${setupType}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });

    setBusy(false);
    setMessage(response.ok ? "设定已保存。" : "保存失败。");
  }

  async function initializeSetup(mode: "system" | "ai") {
    setBusy(true);
    setMessage("");

    if (setupType === "project") {
      if (mode === "system") {
        const response = await fetch(`/api/books/${bookId}/config`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ synopsis: "", styleGuide: "" }),
        });
        setBusy(false);
        if (!response.ok) {
          setMessage("系统初始化失败。");
          return;
        }
        await loadCurrentSetup();
        setMessage("项目设定已系统初始化。");
        return;
      }

      const response = await fetch(`/api/books/${bookId}/ai-generate/setup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: "project", idea: aiInitIdea.trim() || undefined }),
      });
      setBusy(false);
      if (!response.ok) {
        setMessage("AI 初始化失败。");
        return;
      }
      await loadCurrentSetup();
      setMessage("项目设定已 AI 初始化。");
      return;
    }

    if (mode === "system") {
      const payload =
        setupType === "characters"
          ? { characters: [] }
          : { locations: [], factions: [], world_rules: [] };

      const response = await fetch(`/api/books/${bookId}/setup/${setupType}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      setBusy(false);
      if (!response.ok) {
        setMessage("系统初始化失败。");
        return;
      }
      await loadCurrentSetup();
      setMessage("设定已系统初始化。");
      return;
    }

    const response = await fetch(`/api/books/${bookId}/ai-generate/setup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section: setupType, idea: aiInitIdea.trim() || undefined }),
    });
    setBusy(false);
    if (!response.ok) {
      setMessage("AI 初始化失败。");
      return;
    }
    await loadCurrentSetup();
    setMessage("设定已 AI 初始化。");
  }

  useEffect(() => {
    if (step >= 1 && step <= 3) {
      queueMicrotask(() => {
        void loadCurrentSetup();
      });
    }
  }, [step, loadCurrentSetup]);

  useEffect(() => {
    if (!isSetupEditModalOpen) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeSetupEditor();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isSetupEditModalOpen]);

  async function saveOutline() {
    setBusy(true);
    setMessage("");
    let parsed: ChapterOutlineItem[];
    try {
      parsed = JSON.parse(outlinePayload) as ChapterOutlineItem[];
    } catch {
      setBusy(false);
      setMessage("大纲 JSON 格式错误。");
      return;
    }

    const response = await fetch(`/api/books/${bookId}/outline`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed),
    });

    setBusy(false);
    setMessage(response.ok ? "大纲已保存。" : "保存失败。");
  }

  async function generateChapter() {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/books/${bookId}/chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapter: chapterNumber, mode: "generate" }),
    });

    const data = (await response.json()) as { chapter?: { content?: string }; error?: string };
    setBusy(false);

    if (!response.ok) {
      setMessage(data.error ?? "生成失败。");
      return;
    }

    setChapterText(data.chapter?.content ?? "");
    setMessage("章节草稿已生成。");
  }

  async function saveChapter(status: "draft" | "final") {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/books/${bookId}/chapters/${chapterNumber}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `第${chapterNumber}章`,
        content: chapterText,
        status,
      }),
    });

    setBusy(false);
    setMessage(response.ok ? `章节已保存为 ${status}。` : "保存失败。");
  }

  async function refreshChapterList() {
    const response = await fetch(`/api/books/${bookId}/chapters`);
    const data = (await response.json()) as { chapters?: ChapterRecord[] };
    setChapterList(data.chapters ?? []);
  }

  async function runAudit() {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/books/${bookId}/audit/${chapterNumber}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: chapterText || undefined }),
    });

    const data = (await response.json()) as { report?: { score: number; issues: { message: string }[] }; error?: string };
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "审计失败。");
      return;
    }

    const lines = [
      `评分: ${data.report?.score ?? 0}`,
      ...(data.report?.issues ?? []).map((item) => `- ${item.message}`),
    ];
    setAuditText(lines.join("\n"));
    setMessage("审计完成。");
  }

  async function rebuildTimeline() {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/books/${bookId}/timeline?rebuild=1`);
    const data = (await response.json()) as { events?: TimelineEvent[]; error?: string };
    setBusy(false);
    if (!response.ok) {
      setMessage(data.error ?? "时间线生成失败。");
      return;
    }

    setTimeline(data.events ?? []);
    setMessage("时间线已更新。");
  }

  async function exportBook(format: "txt" | "md") {
    setBusy(true);
    setMessage("");
    const response = await fetch(`/api/books/${bookId}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format }),
    });
    const data = (await response.json()) as { result?: { path: string }; error?: string };
    setBusy(false);

    if (!response.ok) {
      setMessage(data.error ?? "导出失败。");
      return;
    }

    setMessage(`导出完成: ${data.result?.path}`);
  }

  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main
      className="relative flex min-h-full w-full flex-col px-4 md:px-10 py-6 md:py-10 pb-24 text-foreground bg-background"
      style={{ backgroundImage: noiseBg }}
    >
      <div className="mx-auto w-full max-w-6xl min-w-0 z-10 flex flex-col gap-6">
        <header className="rounded-2xl border border-stone-200/60 bg-white/70 p-5 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-medium tracking-wide">{activeTitle}</h2>
              <p className="mt-1 text-[13px] text-stone-500">多Agent协作创作工作台：规划、生成、审校与发布统一编排。</p>
            </div>
            <div className="flex gap-3 text-[13px] font-medium tracking-wide">
              <Link className="rounded-full border border-stone-300 bg-white px-4 py-2 text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900 hover:shadow-md" href={`/books/${bookId}/timeline`}>
                多线时间线
              </Link>
              <Link className="rounded-full bg-stone-900 px-4 py-2 text-white shadow-sm transition hover:bg-stone-800 hover:shadow-md" href="/books">
                返回书架
              </Link>
            </div>
          </div>
        </header>

        <section className="mt-2 grid gap-6">
          {(step === 1 || step === 2 || step === 3) && (
            <article className="rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
              <h2 className="text-lg font-semibold tracking-wide text-stone-900">
                {setupType === "project" ? "项目设定 / Project" : null}
                {setupType === "characters" ? "角色设定 / Characters" : null}
                {setupType === "world" ? "世界设定 / World" : null}
              </h2>
              <p className="mt-2 text-xs text-stone-500">
                {setupType === "project" ? "默认读取本书配置文件，仅展示项目相关字段。" : null}
                {setupType === "characters" ? "仅维护角色资料与定位，不与世界观字段混写。" : null}
                {setupType === "world" ? "此页面按世界元设定、规则、地点、派系四类分开展示与编辑。" : null}
              </p>

              {setupType === "project" ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-white/80 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">项目字段（点击单项编辑）</p>
                  <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200">
                    <table className="w-full min-w-[280px] md:min-w-[640px] table-fixed md:table-fixed border-collapse text-sm">
                      <tbody>
                        <tr className="border-b border-stone-200 bg-stone-50/70">
                          <th className="w-24 md:w-40 px-3 py-2 text-left text-xs font-semibold text-stone-600">字段</th>
                          <th className="px-3 py-2 text-left text-xs font-semibold text-stone-600">值</th>
                          <th className="w-24 px-3 py-2 text-left text-xs font-semibold text-stone-600">操作</th>
                        </tr>
                        <tr className="border-b border-stone-200">
                          <td className="px-3 py-2 text-xs text-stone-500">每章目标字数</td>
                          <td className="px-3 py-2 text-sm text-stone-700">{projectPayload.targetWordsPerChapter}</td>
                          <td className="px-3 py-2">
                            <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "project-field", field: "targetWordsPerChapter" })} type="button">查看/编辑</button>
                          </td>
                        </tr>
                        <tr className="border-b border-stone-200">
                          <td className="px-3 py-2 text-xs text-stone-500">简介</td>
                          <td className="px-3 py-2 text-sm text-stone-700">{projectPayload.synopsis || "-"}</td>
                          <td className="px-3 py-2">
                            <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "project-field", field: "synopsis" })} type="button">查看/编辑</button>
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-2 text-xs text-stone-500">风格约束</td>
                          <td className="px-3 py-2 text-sm text-stone-700">{projectPayload.styleGuide || "-"}</td>
                          <td className="px-3 py-2">
                            <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "project-field", field: "styleGuide" })} type="button">查看/编辑</button>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {setupType !== "project" ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">完整录入入口</p>
                      <p className="mt-1 text-xs text-stone-500">默认锁定。点击具体条目的“编辑”可只改该条内容；新增请使用“新增记录”。</p>
                    </div>
                    {setupType === "characters" ? (
                      <button className="rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white" onClick={openCharacterCreator} type="button">新增角色</button>
                    ) : (
                      <span className="text-xs text-stone-500">世界设定请在下方三类分区分别新增。</span>
                    )}
                  </div>
                </div>
              ) : null}

              {setupType === "characters" ? (
                <div className="mt-4 overflow-x-auto rounded-xl border border-stone-200 bg-white/80">
                  <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
                    <thead>
                      <tr className="bg-stone-50/80">
                        {characterColumns.map((column) => (
                          <th key={`char-h-${column}`} className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">
                            {column}
                          </th>
                        ))}
                        <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {characterRows.map((row, index) => (
                        <tr key={`char-${index}`} className="border-b border-stone-100 last:border-0">
                          {characterColumns.map((column) => {
                            const value = row[column];
                            return (
                              <td key={`char-c-${index}-${column}`} className="px-3 py-2 align-top text-sm text-stone-800">
                                <span className="whitespace-pre-wrap break-words text-sm text-stone-700">{formatDisplayValue(value)}</span>
                              </td>
                            );
                          })}
                          <td className="px-3 py-2">
                            <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openCharacterViewer(index)} type="button">查看/编辑</button>
                          </td>
                        </tr>
                      ))}
                      {characterRows.length === 0 ? (
                        <tr>
                          <td className="px-3 py-3 text-xs text-stone-500" colSpan={characterColumns.length + 1}>
                            当前暂无角色记录，可在上方完整录入新增。
                          </td>
                        </tr>
                      ) : null}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {setupType === "world" ? (
                <div className="mt-4 space-y-4">
                  <div className="rounded-xl border border-stone-200 bg-white/80">
                    <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/70 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">世界元设定（world）</p>
                      <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "extra", key: "world" })} type="button">查看/编辑 world</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
                        <thead>
                          <tr className="bg-stone-50/50">
                            <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">字段</th>
                            <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">值</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const source = parseJsonSafe<Record<string, unknown>>(jsonPayload, {});
                            const world =
                              source.world && typeof source.world === "object" && !Array.isArray(source.world)
                                ? (source.world as Record<string, unknown>)
                                : {};
                            const entries = Object.entries(world);

                            if (entries.length === 0) {
                              return (
                                <tr>
                                  <td className="px-3 py-3 text-xs text-stone-500" colSpan={2}>
                                    当前未配置 world 元设定，可点击右上角编辑。
                                  </td>
                                </tr>
                              );
                            }

                            return entries.map(([key, value]) => (
                              <tr key={`world-meta-${key}`} className="border-b border-stone-100 last:border-0">
                                <td className="px-3 py-2 text-sm font-medium text-stone-700">{key}</td>
                                <td className="px-3 py-2 text-sm text-stone-700">{formatDisplayValue(value)}</td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white/80">
                    <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/70 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">世界设定（规则）</p>
                      <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "new-row", bucket: "world_rules" })} type="button">新增规则</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
                        <thead>
                          <tr className="bg-stone-50/50">
                            {worldRuleColumns.map((column) => (
                              <th key={`rule-h-${column}`} className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">{column}</th>
                            ))}
                            <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {worldRuleRows.map((row, index) => (
                            <tr key={`rule-${index}`} className="border-b border-stone-100 last:border-0">
                              {worldRuleColumns.map((column) => {
                                const value = row[column];
                                return (
                                  <td key={`rule-c-${index}-${column}`} className="px-3 py-2 align-top text-sm text-stone-800">
                                    <span className="whitespace-pre-wrap break-words text-sm text-stone-700">{formatDisplayValue(value)}</span>
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2"><button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "row", bucket: "world_rules", index })} type="button">查看/编辑</button></td>
                            </tr>
                          ))}
                          {worldRuleRows.length === 0 ? (
                            <tr><td className="px-3 py-3 text-xs text-stone-500" colSpan={worldRuleColumns.length + 1}>当前暂无世界规则记录。</td></tr>
                          ) : null}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white/80">
                    <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/70 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">地点设定</p>
                      <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "new-row", bucket: "locations" })} type="button">新增地点</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
                        <thead>
                          <tr className="bg-stone-50/50">
                            {locationColumns.map((column) => (
                              <th key={`loc-h-${column}`} className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">{column}</th>
                            ))}
                            <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {locationRows.map((row, index) => (
                            <tr key={`loc-${index}`} className="border-b border-stone-100 last:border-0">
                              {locationColumns.map((column) => {
                                const value = row[column];
                                return (
                                  <td key={`loc-c-${index}-${column}`} className="px-3 py-2 align-top text-sm text-stone-800">
                                    <span className="whitespace-pre-wrap break-words text-sm text-stone-700">{formatDisplayValue(value)}</span>
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2"><button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "row", bucket: "locations", index })} type="button">查看/编辑</button></td>
                            </tr>
                          ))}
                          {locationRows.length === 0 ? (
                            <tr><td className="px-3 py-3 text-xs text-stone-500" colSpan={locationColumns.length + 1}>当前暂无地点记录。</td></tr>
                          ) : null}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-stone-200 bg-white/80">
                    <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50/70 px-3 py-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-stone-600">派系设定</p>
                      <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "new-row", bucket: "factions" })} type="button">新增派系</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[760px] table-fixed border-collapse text-sm">
                        <thead>
                          <tr className="bg-stone-50/50">
                            {factionColumns.map((column) => (
                              <th key={`fac-h-${column}`} className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">{column}</th>
                            ))}
                            <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">操作</th>
                          </tr>
                        </thead>
                        <tbody>
                          {factionRows.map((row, index) => (
                            <tr key={`fac-${index}`} className="border-b border-stone-100 last:border-0">
                              {factionColumns.map((column) => {
                                const value = row[column];
                                return (
                                  <td key={`fac-c-${index}-${column}`} className="px-3 py-2 align-top text-sm text-stone-800">
                                    <span className="whitespace-pre-wrap break-words text-sm text-stone-700">{formatDisplayValue(value)}</span>
                                  </td>
                                );
                              })}
                              <td className="px-3 py-2"><button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "row", bucket: "factions", index })} type="button">查看/编辑</button></td>
                            </tr>
                          ))}
                          {factionRows.length === 0 ? (
                            <tr><td className="px-3 py-3 text-xs text-stone-500" colSpan={factionColumns.length + 1}>当前暂无派系记录。</td></tr>
                          ) : null}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : null}

              {setupType !== "project" && setupExtraEntries.length > 0 ? (
                <div className="mt-4 overflow-hidden rounded-xl border border-stone-200 bg-white/80">
                  <div className="border-b border-stone-200 bg-stone-50/70 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-stone-600">
                    其他 JSON 字段（完整显示）
                  </div>
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-stone-50/50">
                        <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">字段</th>
                        <th className="border-b border-stone-200 px-3 py-2 text-left text-xs font-semibold text-stone-600">值（支持 JSON）</th>
                      </tr>
                    </thead>
                    <tbody>
                      {setupExtraEntries.map((entry) => (
                        <tr key={`extra-${entry.key}`} className="border-b border-stone-100 last:border-0">
                          <td className="px-3 py-2 text-sm font-medium text-stone-700">{entry.key}</td>
                          <td className="px-3 py-2">
                            <div className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-700">
                              {formatDisplayValue(entry.value)}
                            </div>
                            <button className="mt-2 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={() => openSetupEditor({ kind: "extra", key: entry.key })} type="button">查看/编辑该字段</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {setupType !== "project" ? (
                <textarea
                  className="mt-4 min-h-56 w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-[14px] text-stone-600 font-mono shadow-inner outline-none"
                  value={jsonPayload}
                  readOnly
                />
              ) : null}

              {!hasSetupContent && setupLoaded ? (
                <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">当前模块暂无内容，可初始化</p>
                  <label className="mt-3 grid gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">AI 初始化补充方向（可选）</span>
                    <input
                      className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
                      placeholder="例如：黑暗权谋 + 成长逆袭"
                      value={aiInitIdea}
                      onChange={(event) => setAiInitIdea(event.target.value)}
                    />
                  </label>
                  <div className="mt-3 flex gap-3">
                    <button
                      className="rounded-full border border-stone-300 bg-white px-4 py-2 text-[13px] font-medium text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
                      onClick={() => void initializeSetup("system")}
                      type="button"
                    >
                      系统初始化
                    </button>
                    <button
                      className="rounded-full bg-stone-900 px-4 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-stone-800"
                      onClick={() => void initializeSetup("ai")}
                      type="button"
                    >
                      AI 初始化
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="mt-4 flex gap-3">
                <button className="rounded-full border border-stone-300 bg-white px-5 py-2 text-[13px] font-medium text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900" onClick={saveSetup} type="button">保存当前模块</button>
              </div>
            </article>
          )}

          {step === 4 && (
            <article className="rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
              <h2 className="text-lg font-semibold tracking-wide text-stone-900">章节大纲规划 / Outline</h2>
              <div className="mt-4 rounded-xl border border-stone-200 bg-white/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">完整录入（表单追加到 JSON）</p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                  <label className="grid gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">章节标题</span>
                    <input
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
                      placeholder="例如：雨夜断桥"
                      value={outlineTitle}
                      onChange={(event) => setOutlineTitle(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">章节目标（可选）</span>
                    <input
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
                      placeholder="例如：主角首次越线"
                      value={outlinePurpose}
                      onChange={(event) => setOutlinePurpose(event.target.value)}
                    />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">章节摘要</span>
                    <input
                      className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
                      placeholder="用 1~2 句写清冲突与结果"
                      value={outlineSummary}
                      onChange={(event) => setOutlineSummary(event.target.value)}
                    />
                  </label>
                </div>
                <button
                  className="mt-3 rounded-full border border-stone-300 bg-white px-4 py-2 text-[13px] font-medium text-stone-700 transition hover:border-stone-900 hover:text-stone-900"
                  onClick={appendOutlineByForm}
                  type="button"
                >
                  追加到 JSON
                </button>
              </div>
              <textarea
                className="mt-4 min-h-64 w-full rounded-xl border border-stone-200 bg-white/50 px-4 py-3 text-[14px] text-stone-800 font-mono shadow-inner outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-400/20"
                value={outlinePayload}
                onChange={(event) => setOutlinePayload(event.target.value)}
              />
              <button className="mt-4 rounded-full bg-stone-900 px-5 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-stone-800" onClick={saveOutline} type="button">
                保存大纲
              </button>
            </article>
          )}

          {step === 5 && (
            <article className="rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
              <h2 className="text-lg font-semibold tracking-wide text-stone-900">章节写作 / Draft</h2>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-stone-600">第</span>
                  <input
                    className="w-16 rounded-lg border border-stone-200 bg-white/50 px-3 py-1.5 text-center text-[14px] font-semibold outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-400/20"
                    min={1}
                    type="number"
                    value={chapterNumber}
                    onChange={(event) => setChapterNumber(Number(event.target.value))}
                  />
                  <span className="text-[13px] font-semibold text-stone-600">章</span>
                </div>
                <div className="h-6 w-[1px] bg-stone-300"></div>
                <button className="rounded-full bg-stone-900 px-4 py-1.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-stone-800" onClick={generateChapter} type="button">AI 生成草稿</button>
                <button className="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-[13px] font-medium text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900" onClick={() => saveChapter("draft")} type="button">保存草稿</button>
                <button className="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-[13px] font-medium text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900" onClick={() => saveChapter("final")} type="button">保存定稿</button>
                <button className="rounded-full border border-stone-300 bg-stone-100 px-4 py-1.5 text-[13px] font-medium text-stone-600 transition hover:bg-stone-200 hover:text-stone-900" onClick={refreshChapterList} type="button">刷新列表</button>
              </div>
              <textarea
                className="mt-5 min-h-72 w-full rounded-xl border border-stone-200 bg-white/50 px-5 py-4 text-[15px] font-serif-cn leading-relaxed text-stone-800 shadow-inner outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-400/20"
                value={chapterText}
                onChange={(event) => setChapterText(event.target.value)}
              />
              {chapterList.length > 0 ? (
                <ul className="mt-5 space-y-2 text-[14px] text-stone-600 bg-stone-50/50 p-4 rounded-xl border border-stone-200/50">
                  {chapterList.map((item) => (
                    <li key={item.chapter} className="flex items-center gap-3">
                      <span className="font-semibold text-stone-900">第 {item.chapter} 章</span>
                      <span className="h-1 w-1 rounded-full bg-stone-300" />
                      <span className="flex-1 truncate">{item.title}</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${item.status === "final" ? "bg-stone-900 text-white" : "bg-stone-200 text-stone-700"}`}>
                        {item.status.toUpperCase()}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : null}
            </article>
          )}

          {step === 6 && (
            <article className="rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
              <h2 className="text-lg font-semibold tracking-wide text-stone-900">审计与发布 / Audit & Export</h2>
              <div className="mt-4 flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold text-stone-600">第</span>
                  <input
                    className="w-16 rounded-lg border border-stone-200 bg-white/50 px-3 py-1.5 text-center text-[14px] font-semibold outline-none focus:border-stone-400 focus:ring-2 focus:ring-stone-400/20"
                    min={1}
                    type="number"
                    value={chapterNumber}
                    onChange={(event) => setChapterNumber(Number(event.target.value))}
                  />
                  <span className="text-[13px] font-semibold text-stone-600">章</span>
                </div>
                <div className="h-6 w-[1px] bg-stone-300"></div>
                <button className="rounded-full bg-stone-900 px-4 py-1.5 text-[13px] font-medium text-white shadow-sm transition hover:bg-stone-800" onClick={runAudit} type="button">运行审计</button>
              </div>
              <pre className="mt-5 min-h-40 whitespace-pre-wrap rounded-xl border border-stone-200 bg-stone-50/80 px-4 py-4 text-[13px] text-stone-700 font-mono shadow-inner outline-none">{auditText || "暂无审计结果...等待运行"}</pre>
              <div className="mt-4 flex gap-3">
                <button className="rounded-full bg-stone-900 px-5 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-stone-800" onClick={() => exportBook("txt")} type="button">导出为 TXT</button>
                <button className="rounded-full border border-stone-300 bg-white px-5 py-2 text-[13px] font-medium text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900" onClick={() => exportBook("md")} type="button">导出为 MD</button>
                <div className="h-8 w-[1px] bg-stone-300 mx-1"></div>
                <button className="rounded-full border border-stone-300 bg-stone-100 px-5 py-2 text-[13px] font-medium text-stone-700 transition hover:bg-stone-200 hover:text-stone-900" onClick={rebuildTimeline} type="button">分析重建时间线数据</button>
              </div>
              {timeline.length > 0 ? (
                <ul className="mt-6 grid gap-2">
                  {timeline.map((event) => (
                    <li key={`${event.chapter}-${event.title}`} className="rounded-xl border border-stone-200/60 bg-white shadow-sm px-4 py-3 flex items-center justify-between text-[14px]">
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-stone-800">第{event.chapter}章</span>
                        <span className="h-1 w-1 rounded-full bg-stone-300" />
                        <span className="font-medium text-stone-600">{event.title}</span>
                      </div>
                      <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[11px] font-bold text-stone-600 tracking-wider uppercase">
                        {event.type}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-stone-300 bg-stone-50/50 p-8 text-center">
                  <p className="text-[13px] font-medium text-stone-500">暂未生成时间线事件记录</p>
                </div>
              )}
            </article>
          )}
        </section>

        {message && (
          <div className="fixed bottom-8 left-[50%] -translate-x-[50%] z-50 pointer-events-none">
             <div className="rounded-full border border-stone-200/60 bg-stone-900/90 backdrop-blur-md px-6 py-2 shadow-xl text-[13px] font-medium tracking-wide text-white">
                {busy && <span className="mr-2 inline-block h-2 w-2 animate-pulse rounded-full bg-stone-300"></span>}
                {message}
             </div>
          </div>
        )}

        {canUsePortal && isSetupEditModalOpen && setupEditTarget
          ? createPortal(
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 backdrop-blur-[1.5px] px-4" onClick={closeSetupEditor}>
            <div className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-stone-900">
                  {setupEditTarget.kind === "project-field" ? "查看与编辑字段" : null}
                  {setupEditTarget.kind === "row" ? "查看与编辑记录" : null}
                  {setupEditTarget.kind === "extra" ? `查看与编辑字段：${setupEditTarget.key}` : null}
                  {setupEditTarget.kind === "new-row" ? "新增记录" : null}
                </h3>
                <div className="flex items-center gap-2">
                  <Link
                    className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700"
                    href="/tutorial"
                    target="_blank"
                  >
                    查看教程
                  </Link>
                  <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={closeSetupEditor} type="button">
                    关闭
                  </button>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${setupEditMode === "form" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                  onClick={() => setSetupEditMode("form")}
                  type="button"
                >
                  输入框模式
                </button>
                <button
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${setupEditMode === "json" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                  onClick={() => {
                    if (setupEditTarget.kind === "project-field") {
                      setTargetJsonDraft(
                        JSON.stringify(
                          {
                            [setupEditTarget.field]: draftProjectPayload[setupEditTarget.field],
                          },
                          null,
                          2,
                        ),
                      );
                    }
                    if (setupEditTarget.kind === "row") {
                      setTargetJsonDraft(JSON.stringify(draftRows[setupEditTarget.index] ?? {}, null, 2));
                    }
                    if (setupEditTarget.kind === "extra") {
                      const draftData = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
                      setTargetJsonDraft(JSON.stringify(draftData[setupEditTarget.key] ?? "", null, 2));
                    }
                    setSetupEditMode("json");
                  }}
                  type="button"
                >
                  JSON 模式
                </button>
              </div>

              {setupEditMode === "form" && setupEditTarget.kind === "project-field" ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                  {setupEditTarget.field === "targetWordsPerChapter" ? (
                    <input
                      className="h-11 w-64 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500"
                      min={300}
                      max={100000}
                      type="number"
                      value={draftProjectPayload.targetWordsPerChapter}
                      onChange={(event) =>
                        setDraftProjectPayload((prev) => ({
                          ...prev,
                          targetWordsPerChapter: Number(event.target.value) || 4000,
                        }))
                      }
                    />
                  ) : (
                    <textarea
                      className="min-h-28 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-500"
                      value={String(draftProjectPayload[setupEditTarget.field] ?? "")}
                      onChange={(event) =>
                        setDraftProjectPayload((prev) => ({
                          ...prev,
                          [setupEditTarget.field]: event.target.value,
                        }))
                      }
                    />
                  )}
                </div>
              ) : null}

              {setupEditMode === "form" && setupEditTarget.kind === "row" ? (
                <div className="mt-4 space-y-3">
                  {Object.entries(draftRows[setupEditTarget.index] ?? {}).map(([key, value]) => (
                    <div key={`row-field-${key}`}>
                      {value && typeof value === "object" && !Array.isArray(value) ? (
                        <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3">
                          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">{key}（子字典）</p>
                          <div className="mt-2 space-y-2">
                            {Object.entries(value as Record<string, unknown>).map(([subKey, subValue]) => (
                              <div key={`row-sub-${key}-${subKey}`} className="grid grid-cols-12 gap-2">
                                <div className="col-span-4 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700">{subKey}</div>
                                <input
                                  className="col-span-8 h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500"
                                  value={typeof subValue === "string" ? subValue : JSON.stringify(subValue ?? "")}
                                  onChange={(event) =>
                                    updateDraftRowNestedCell(
                                      setupEditTarget.bucket,
                                      setupEditTarget.index,
                                      key,
                                      subKey,
                                      event.target.value,
                                    )
                                  }
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-12 gap-2">
                          <div className="col-span-4 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2 text-sm font-semibold text-stone-700">{key}</div>
                          <input
                            className="col-span-7 h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500"
                            value={typeof value === "string" ? value : JSON.stringify(value ?? "")}
                            onChange={(event) => updateDraftRowCell(setupEditTarget.bucket, setupEditTarget.index, key, event.target.value)}
                          />
                          <button className="col-span-1 rounded-lg border border-red-300 bg-red-50 text-xs font-semibold text-red-700" onClick={() => removeDraftRowField(setupEditTarget.bucket, setupEditTarget.index, key)} type="button">删</button>
                        </div>
                      )}
                    </div>
                  ))}
                  <div className="pt-1">
                    <button className="rounded-full border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700" onClick={() => removeDraftRow(setupEditTarget.bucket, setupEditTarget.index)} type="button">删除整条记录</button>
                  </div>
                </div>
              ) : null}

              {setupEditMode === "form" && setupEditTarget.kind === "extra" ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                  {(() => {
                    const draftData = parseJsonSafe<Record<string, unknown>>(draftJsonPayload, {});
                    const value = draftData[setupEditTarget.key];
                    if (value && typeof value === "object" && !Array.isArray(value)) {
                      return (
                        <div className="space-y-2">
                          {Object.entries(value as Record<string, unknown>).map(([subKey, subValue]) => (
                            <div key={`extra-sub-${subKey}`} className="grid grid-cols-12 gap-2">
                              <div className="col-span-4 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-700">{subKey}</div>
                              <input
                                className="col-span-8 h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500"
                                value={typeof subValue === "string" ? subValue : JSON.stringify(subValue ?? "")}
                                onChange={(event) => updateDraftExtraNestedField(setupEditTarget.key, subKey, event.target.value)}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    }
                    return (
                      <textarea
                        className="min-h-28 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-stone-500"
                        value={typeof value === "string" ? value : JSON.stringify(value ?? "", null, 2)}
                        onChange={(event) => updateDraftExtraField(setupEditTarget.key, event.target.value)}
                      />
                    );
                  })()}
                </div>
              ) : null}

              {setupEditMode === "form" && setupEditTarget.kind === "new-row" ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                  <div className="flex gap-2">
                    <button
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${newRowMode === "form" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                      onClick={() => setNewRowMode("form")}
                      type="button"
                    >
                      输入框模式
                    </button>
                    <button
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${newRowMode === "json" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                      onClick={() => setNewRowMode("json")}
                      type="button"
                    >
                      JSON 模式
                    </button>
                  </div>
                  {newRowMode === "form" ? (
                    <div className="mt-3 space-y-2">
                      {newRowFields.map((item) => (
                        <div key={item.id} className="grid grid-cols-12 gap-2">
                          <input className="col-span-4 h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" placeholder="字段名" value={item.key} onChange={(event) => updateNewFieldRow(item.id, "key", event.target.value)} />
                          <input className="col-span-7 h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" placeholder="字段值（支持 JSON）" value={item.value} onChange={(event) => updateNewFieldRow(item.id, "value", event.target.value)} />
                          <button className="col-span-1 rounded-lg border border-red-300 bg-red-50 text-xs font-semibold text-red-700" onClick={() => removeNewFieldRow(item.id)} type="button">删</button>
                        </div>
                      ))}
                      <button className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700" onClick={addNewFieldRow} type="button">新增字段</button>
                    </div>
                  ) : (
                    <textarea
                      className="mt-3 min-h-40 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-mono outline-none focus:border-stone-500"
                      value={newSetupRowJson}
                      onChange={(event) => setNewSetupRowJson(event.target.value)}
                    />
                  )}
                </div>
              ) : null}

              {setupEditMode === "json" ? (
                <textarea
                  className="mt-4 min-h-80 w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm font-mono outline-none focus:border-stone-500"
                  value={setupEditTarget.kind === "new-row" ? newSetupRowJson : targetJsonDraft}
                  onChange={(event) => {
                    if (setupEditTarget.kind === "new-row") {
                      setNewSetupRowJson(event.target.value);
                      return;
                    }
                    setTargetJsonDraft(event.target.value);
                  }}
                />
              ) : null}

              {(setupType !== "project" && setupEditTarget.kind === "row" && setupEditMode === "form") ? (
                <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">列级删除</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {draftColumns.map((column) => (
                      <button key={`target-column-${column}`} className="rounded-full border border-red-300 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700" onClick={() => removeDraftColumn(setupEditTarget.bucket, column)} type="button">删除字段 {column}</button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="mt-5 flex justify-end gap-2">
                <button className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700" onClick={closeSetupEditor} type="button">取消</button>
                <button className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white" onClick={applySetupEditorChanges} type="button">保存修改</button>
              </div>
            </div>
          </div>,
          document.body,
        )
          : null}

        {canUsePortal && characterViewIndex !== null && characterDraft
          ? createPortal(
          <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 backdrop-blur-[1.5px] px-4" onClick={closeCharacterViewer}>
            <div className="max-h-[92vh] w-full max-w-5xl overflow-auto rounded-2xl border border-stone-200 bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-stone-900">{characterViewIndex === null ? "新增角色" : "角色查看与编辑"}</h3>
                <div className="flex items-center gap-2">
                  <Link
                    className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700"
                    href="/tutorial"
                    target="_blank"
                  >
                    查看教程
                  </Link>
                  <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={closeCharacterViewer} type="button">关闭</button>
                </div>
              </div>

              <div className="mt-3 flex gap-2">
                <button
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${characterModalMode === "form" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                  onClick={() => setCharacterModalMode("form")}
                  type="button"
                >
                  输入框模式
                </button>
                <button
                  className={`rounded-full px-4 py-2 text-xs font-semibold ${characterModalMode === "json" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700"}`}
                  onClick={() => {
                    setCharacterJsonDraft(JSON.stringify(characterDraft, null, 2));
                    setCharacterModalMode("json");
                  }}
                  type="button"
                >
                  JSON 模式
                </button>
              </div>

              {characterModalMode === "form" ? (
              <>
              <section className="mt-4 grid gap-3 md:grid-cols-3">
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">角色 ID</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.id ?? "")} onChange={(event) => updateCharacterField("id", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">名称</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.name ?? "")} onChange={(event) => updateCharacterField("name", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">角色定位</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.role ?? "")} onChange={(event) => updateCharacterField("role", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">原型</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.archetype ?? "")} onChange={(event) => updateCharacterField("archetype", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Want（外在目标）</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.want ?? "")} onChange={(event) => updateCharacterField("want", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">Need（内在需求）</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.need ?? "")} onChange={(event) => updateCharacterField("need", event.target.value)} />
                </label>
              </section>

              <section className="mt-4 grid gap-3 md:grid-cols-2">
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">fatalFlaw</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.fatalFlaw ?? "")} onChange={(event) => updateCharacterField("fatalFlaw", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">arcType</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.arcType ?? "")} onChange={(event) => updateCharacterField("arcType", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">fear</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.fear ?? "")} onChange={(event) => updateCharacterField("fear", event.target.value)} />
                </label>
                <label className="grid gap-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">speechStyle</span>
                  <input className="h-10 rounded-lg border border-stone-300 px-3 text-sm outline-none focus:border-stone-500" value={String(characterDraft.speechStyle ?? "")} onChange={(event) => updateCharacterField("speechStyle", event.target.value)} />
                </label>
              </section>

              <section className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Motivation（子字典）</p>
                <div className="mt-2 grid gap-3 md:grid-cols-2">
                  <label className="grid gap-1.5">
                    <span className="text-xs text-stone-500">drivingBelief</span>
                    <input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500" value={String(((characterDraft.motivation as Record<string, unknown> | undefined)?.drivingBelief) ?? "")} onChange={(event) => updateCharacterNestedField("motivation", "drivingBelief", event.target.value)} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs text-stone-500">triggerLine</span>
                    <input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500" value={String(((characterDraft.motivation as Record<string, unknown> | undefined)?.triggerLine) ?? "")} onChange={(event) => updateCharacterNestedField("motivation", "triggerLine", event.target.value)} />
                  </label>
                </div>
              </section>

              <section className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Worldview（子字典）</p>
                <div className="mt-2 grid gap-3 md:grid-cols-3">
                  <label className="grid gap-1.5">
                    <span className="text-xs text-stone-500">power</span>
                    <input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500" value={String(((characterDraft.worldview as Record<string, unknown> | undefined)?.power) ?? "")} onChange={(event) => updateCharacterNestedField("worldview", "power", event.target.value)} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs text-stone-500">trust</span>
                    <input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500" value={String(((characterDraft.worldview as Record<string, unknown> | undefined)?.trust) ?? "")} onChange={(event) => updateCharacterNestedField("worldview", "trust", event.target.value)} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className="text-xs text-stone-500">coping</span>
                    <input className="h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none focus:border-stone-500" value={String(((characterDraft.worldview as Record<string, unknown> | undefined)?.coping) ?? "")} onChange={(event) => updateCharacterNestedField("worldview", "coping", event.target.value)} />
                  </label>
                </div>
              </section>

              <section className="mt-4 rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Relationships（子数组对象）</p>
                  <button className="rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-semibold text-stone-700" onClick={addCharacterRelationship} type="button">新增关系</button>
                </div>
                <div className="mt-3 space-y-3">
                  {(Array.isArray(characterDraft.relationships)
                    ? (characterDraft.relationships as Array<Record<string, unknown>>)
                    : []
                  ).map((relation, idx) => (
                    <div key={`rel-${idx}`} className="rounded-lg border border-stone-200 bg-white p-3">
                      <div className="grid gap-2 md:grid-cols-4">
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500" placeholder="targetId" value={String(relation.targetId ?? "")} onChange={(event) => updateCharacterRelationships(idx, "targetId", event.target.value)} />
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500" placeholder="type" value={String(relation.type ?? "")} onChange={(event) => updateCharacterRelationships(idx, "type", event.target.value)} />
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500" placeholder="status" value={String(relation.status ?? "")} onChange={(event) => updateCharacterRelationships(idx, "status", event.target.value)} />
                        <button className="rounded-lg border border-red-300 bg-red-50 text-xs font-semibold text-red-700" onClick={() => removeCharacterRelationship(idx)} type="button">删除关系</button>
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500" placeholder="tension" type="number" value={String(relation.tension ?? 0)} onChange={(event) => updateCharacterRelationships(idx, "tension", Number(event.target.value) || 0)} />
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500" placeholder="trust" type="number" value={String(relation.trust ?? 0)} onChange={(event) => updateCharacterRelationships(idx, "trust", Number(event.target.value) || 0)} />
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500 md:col-span-2" placeholder="sceneHook" value={String(relation.sceneHook ?? "")} onChange={(event) => updateCharacterRelationships(idx, "sceneHook", event.target.value)} />
                        <input className="h-9 rounded-lg border border-stone-300 px-2 text-sm outline-none focus:border-stone-500 md:col-span-4" placeholder="note" value={String(relation.note ?? "")} onChange={(event) => updateCharacterRelationships(idx, "note", event.target.value)} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
              </>
              ) : (
                <textarea
                  className="mt-4 min-h-[480px] w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm font-mono outline-none focus:border-stone-500"
                  value={characterJsonDraft}
                  onChange={(event) => setCharacterJsonDraft(event.target.value)}
                />
              )}

              <div className="mt-5 flex justify-end gap-2">
                <button className="rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700" onClick={closeCharacterViewer} type="button">取消</button>
                <button className="rounded-full bg-stone-900 px-4 py-2 text-sm font-medium text-white" onClick={saveCharacterViewer} type="button">{characterViewIndex === null ? "新增角色" : "保存角色修改"}</button>
              </div>
            </div>
          </div>,
          document.body,
        )
          : null}
      </div>
    </main>
  );
}
