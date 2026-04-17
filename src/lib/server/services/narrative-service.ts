import { randomUUID } from "node:crypto";

import { createProvider } from "@/lib/providers/factory";
import { getModelSettings } from "@/lib/server/model-settings-service";
import { getChapter, listChapters } from "@/lib/server/services/chapter-service";
import { getOutline, saveOutline } from "@/lib/server/services/studio-service";
import { readJson, writeJson } from "@/lib/server/services/io";
import type {
  CausalLink,
  DetailedOutlineItem,
  EmotionalArc,
  HookItem,
  RelationshipItem,
  ThreadItem,
  ChapterOutlineItem,
} from "@/lib/types";

function hooksPath(bookId: string): string {
  return `${bookId}/narrative/hooks.json`;
}

function relationshipsPath(bookId: string): string {
  return `${bookId}/narrative/relationships.json`;
}

function threadsPath(bookId: string): string {
  return `${bookId}/narrative/threads.json`;
}

function causalPath(bookId: string): string {
  return `${bookId}/narrative/causal-chain.json`;
}

function emotionsPath(bookId: string): string {
  return `${bookId}/narrative/emotional-arcs.json`;
}

function chapterOutlinesPath(bookId: string): string {
  return `${bookId}/outline/chapter-outlines.json`;
}

function detailedOutlinePath(bookId: string): string {
  return `${bookId}/outline/detailed-outline.json`;
}

export async function getHooks(bookId: string): Promise<HookItem[]> {
  return readJson<HookItem[]>(hooksPath(bookId), []);
}

export async function setHooks(bookId: string, hooks: HookItem[]): Promise<void> {
  await writeJson(hooksPath(bookId), hooks);
}

export async function resolveHook(bookId: string, hookId: string): Promise<HookItem | null> {
  const hooks = await getHooks(bookId);
  const found = hooks.find((item) => item.id === hookId);
  if (!found) {
    return null;
  }
  found.status = "resolved";
  await setHooks(bookId, hooks);
  return found;
}

export async function reopenHook(bookId: string, hookId: string): Promise<HookItem | null> {
  const hooks = await getHooks(bookId);
  const found = hooks.find((item) => item.id === hookId);
  if (!found) {
    return null;
  }
  found.status = "open";
  await setHooks(bookId, hooks);
  return found;
}

export async function getRelationships(bookId: string): Promise<RelationshipItem[]> {
  return readJson<RelationshipItem[]>(relationshipsPath(bookId), []);
}

export async function setRelationships(bookId: string, relationships: RelationshipItem[]): Promise<void> {
  await writeJson(relationshipsPath(bookId), relationships);
}

export async function getThreads(bookId: string): Promise<ThreadItem[]> {
  return readJson<ThreadItem[]>(threadsPath(bookId), []);
}

export async function setThreads(bookId: string, threads: ThreadItem[]): Promise<void> {
  await writeJson(threadsPath(bookId), threads);
}

export async function createThread(
  bookId: string,
  input: Omit<ThreadItem, "id"> & { id?: string },
): Promise<ThreadItem> {
  const threads = await getThreads(bookId);
  const created: ThreadItem = {
    ...input,
    id: input.id?.trim() || `thread-${randomUUID().slice(0, 8)}`,
  };
  threads.push(created);
  await setThreads(bookId, threads);
  return created;
}

export async function updateThread(
  bookId: string,
  threadId: string,
  patch: Partial<Omit<ThreadItem, "id">>,
): Promise<ThreadItem | null> {
  const threads = await getThreads(bookId);
  const found = threads.find((item) => item.id === threadId);
  if (!found) {
    return null;
  }
  Object.assign(found, patch);
  await setThreads(bookId, threads);
  return found;
}

export async function deleteThread(bookId: string, threadId: string): Promise<boolean> {
  const threads = await getThreads(bookId);
  const filtered = threads.filter((item) => item.id !== threadId);
  if (filtered.length === threads.length) {
    return false;
  }
  await setThreads(bookId, filtered);
  return true;
}

export async function getThreadStatus(bookId: string): Promise<{
  active: number;
  dormant: number;
  resolved: number;
}> {
  const threads = await getThreads(bookId);
  return {
    active: threads.filter((item) => item.status === "active").length,
    dormant: threads.filter((item) => item.status === "dormant").length,
    resolved: threads.filter((item) => item.status === "resolved").length,
  };
}

export async function getCausalChain(bookId: string): Promise<CausalLink[]> {
  return readJson<CausalLink[]>(causalPath(bookId), []);
}

export async function getEmotionalArcs(bookId: string): Promise<EmotionalArc[]> {
  return readJson<EmotionalArc[]>(emotionsPath(bookId), []);
}

export async function getChapterOutlines(bookId: string): Promise<ChapterOutlineItem[]> {
  return readJson<ChapterOutlineItem[]>(chapterOutlinesPath(bookId), []);
}

export async function setChapterOutlines(bookId: string, data: ChapterOutlineItem[]): Promise<void> {
  await writeJson(chapterOutlinesPath(bookId), data);
}

export async function importOutline(bookId: string, text: string): Promise<ChapterOutlineItem[]> {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  const parsed: ChapterOutlineItem[] = lines.map((line, index) => ({
    chapter: index + 1,
    title: line.slice(0, 20) || `第${index + 1}章`,
    purpose: "推进主线",
    dramaticFunction: "turning",
    summary: line,
  }));

  await saveOutline(bookId, parsed);
  return parsed;
}

export async function importChapterOutlines(bookId: string, text: string): Promise<ChapterOutlineItem[]> {
  const parsed = await importOutline(bookId, text);
  await setChapterOutlines(bookId, parsed);
  return parsed;
}

export async function continueWriting(
  bookId: string,
  count: number,
): Promise<ChapterOutlineItem[]> {
  const current = await getOutline(bookId);
  const start = current.length + 1;
  const generated: ChapterOutlineItem[] = [];

  for (let i = 0; i < count; i += 1) {
    const chapter = start + i;
    generated.push({
      chapter,
      title: `第${chapter}章 自动续写`,
      purpose: "延展冲突并推进人物弧线",
      dramaticFunction: "turning",
      summary: `自动续写章节 ${chapter} 的剧情摘要。`,
    });
  }

  const merged = [...current, ...generated];
  await saveOutline(bookId, merged);
  return generated;
}

export async function getDetailedOutlines(bookId: string): Promise<DetailedOutlineItem[]> {
  return readJson<DetailedOutlineItem[]>(detailedOutlinePath(bookId), []);
}

export async function upsertDetailedOutline(
  bookId: string,
  chapter: number,
  payload: DetailedOutlineItem,
): Promise<DetailedOutlineItem> {
  const all = await getDetailedOutlines(bookId);
  const index = all.findIndex((item) => item.chapter === chapter);
  if (index >= 0) {
    all[index] = payload;
  } else {
    all.push(payload);
    all.sort((a, b) => a.chapter - b.chapter);
  }
  await writeJson(detailedOutlinePath(bookId), all);
  return payload;
}

export async function aiGenerateDetailedOutlines(bookId: string): Promise<DetailedOutlineItem[]> {
  const outline = await getOutline(bookId);
  const detailed = outline.map((item) => ({
    chapter: item.chapter,
    sceneBeats: [
      `开场推进: ${item.summary}`,
      "中段冲突升级",
      "结尾抛出新问题",
    ],
    characterGoals: ["主角求生", "配角试探"],
    conflictPoint: "目标与代价冲突",
  }));
  await writeJson(detailedOutlinePath(bookId), detailed);
  return detailed;
}

export async function aiGenerateDetailedOutlineForChapter(
  bookId: string,
  chapter: number,
  extraPoints?: string,
): Promise<DetailedOutlineItem> {
  const outline = await getOutline(bookId);
  const base = outline.find((item) => item.chapter === chapter);
  const prompt = [
    `为第 ${chapter} 章生成细纲 JSON。`,
    `章节标题: ${base?.title || `第${chapter}章`}`,
    `章节摘要: ${base?.summary || "推进剧情"}`,
    extraPoints ? `额外剧情点: ${extraPoints}` : "额外剧情点: 无",
    "仅输出 JSON 对象，字段: chapter,sceneBeats,characterGoals,conflictPoint。",
  ].join("\n");

  try {
    const content = await generateText("你是小说细纲编辑，只输出合法 JSON。", prompt);
    const raw = JSON.parse(extractJsonBlock(content)) as Partial<DetailedOutlineItem>;
    const item: DetailedOutlineItem = {
      chapter,
      sceneBeats: raw.sceneBeats?.length ? raw.sceneBeats : [base?.summary || "开场冲突", "中段升级", "结尾悬念"],
      characterGoals: raw.characterGoals?.length ? raw.characterGoals : ["推进主角目标", "制造阻碍"],
      conflictPoint: raw.conflictPoint?.trim() || "目标与代价发生冲突",
    };
    await upsertDetailedOutline(bookId, chapter, item);
    return item;
  } catch {
    const fallback: DetailedOutlineItem = {
      chapter,
      sceneBeats: [base?.summary || "开场冲突", "中段升级", "结尾悬念"],
      characterGoals: ["推进主角目标", "制造阻碍"],
      conflictPoint: "目标与代价发生冲突",
    };
    await upsertDetailedOutline(bookId, chapter, fallback);
    return fallback;
  }
}

export async function extractStoryState(bookId: string, chapter: number): Promise<{
  chapter: number;
  summary: string;
}> {
  const content = await getChapter(bookId, chapter);
  return {
    chapter,
    summary: content?.content.slice(0, 140) ?? "",
  };
}

export async function extractStoryStateBatch(bookId: string): Promise<Array<{ chapter: number; summary: string }>> {
  const chapters = await listChapters(bookId);
  const result: Array<{ chapter: number; summary: string }> = [];
  for (const item of chapters) {
    result.push(await extractStoryState(bookId, item.chapter));
  }
  return result;
}

const AGENT_SYSTEM = {
  setupArchitect: "你是设定总架构 Agent（Setup Architect），擅长为长篇中文小说输出可落地、可持续扩展的结构化 JSON。你必须只输出合法 JSON。",
  projectInit: "你是新书初始化 Agent（Project Init Agent），负责生成新建小说的简介、风格约束和章节字数策略。你必须只输出合法 JSON。",
  aiBookCreator: "你是 AI 新书创建 Agent（Book Creator Agent），负责从用户粗略想法生成可直接落地的新书蓝图。你必须只输出合法 JSON。",
  characterInit: "你是角色设计 Agent（Character Forge Agent），负责构建可写长篇的角色资产。你必须只输出合法 JSON。",
  worldInit: "你是世界观设计 Agent（World Builder Agent），负责构建世界元设定、地点、派系与规则。你必须只输出合法 JSON。",
  narrativePlanner: "你是叙事规划 Agent（Narrative Planner Agent），使用六段推进法输出章节规划，确保主线压力递进与回收闭环。你必须只输出合法 JSON。",
  detailPlanner: "你是小说细纲编辑，只输出合法 JSON。",
  rewriteEditor: "你是文本改写 Agent（Revision Agent），在不改变核心情节事实的前提下提升叙事质量。只输出改写结果文本。",
} as const;

export type AiBookBlueprint = {
  title: string;
  genre: string;
  theme: string;
  narrativePerspective: string;
  synopsis: string;
  styleGuide: string;
  targetWords: number;
  targetWordsPerChapter: number;
  targetChapters: number;
};

function extractJsonBlock(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const withoutFence = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return withoutFence.trim();
  }
  return trimmed;
}

async function generateText(system: string, user: string): Promise<string> {
  const settings = await getModelSettings();
  const provider = createProvider(settings);
  const result = await provider.generate([
    { role: "system", content: system },
    { role: "user", content: user },
  ]);
  return result.content;
}

export async function aiGenerateSetup(input: {
  bookTitle: string;
  genre: string;
  idea?: string;
}): Promise<{ characters: unknown; world: unknown; events: unknown }> {
  const prompt = [
    `请为小说《${input.bookTitle}》生成写作设定。`,
    `题材: ${input.genre}`,
    input.idea ? `核心想法: ${input.idea}` : "核心想法: 自行补全一个高冲突切入点",
    "仅输出 JSON，结构为 {\"characters\":{...},\"world\":{...},\"events\":{...}}。",
    "characters 字段至少含 4 个角色，world 至少含 4 个地点，events 至少含 6 个事件。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.setupArchitect, prompt);
  const parsed = JSON.parse(extractJsonBlock(content)) as {
    characters?: unknown;
    world?: unknown;
    events?: unknown;
  };

  return {
    characters: parsed.characters ?? { characters: [] },
    world: parsed.world ?? { world: {} },
    events: parsed.events ?? { events: [] },
  };
}

export async function aiGenerateProjectInit(input: {
  bookTitle: string;
  genre: string;
  idea?: string;
}): Promise<{ synopsis: string; styleGuide: string; targetWordsPerChapter: number }> {
  const prompt = [
    `你正在初始化小说《${input.bookTitle}》的项目信息。`,
    `题材: ${input.genre}`,
    input.idea ? `用户补充方向: ${input.idea}` : "用户补充方向: 无",
    "仅输出 JSON：{\"synopsis\":\"...\",\"styleGuide\":\"...\",\"targetWordsPerChapter\":数字}",
    "synopsis 必须包含：主角目标、阻碍力量、失败代价、读者承诺。",
    "styleGuide 必须包含：叙事视角建议、句式节奏、冲突密度、章节收束方式。",
    "targetWordsPerChapter 建议在 1800~5000 之间，按题材给出合理值。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.projectInit, prompt);
  const parsed = JSON.parse(extractJsonBlock(content)) as {
    synopsis?: string;
    styleGuide?: string;
    targetWordsPerChapter?: number;
  };

  return {
    synopsis: parsed.synopsis?.trim() || "",
    styleGuide: parsed.styleGuide?.trim() || "保持叙事连贯，冲突明确，角色行为一致。",
    targetWordsPerChapter:
      typeof parsed.targetWordsPerChapter === "number" && parsed.targetWordsPerChapter > 300
        ? Math.floor(parsed.targetWordsPerChapter)
        : 4000,
  };
}

export async function aiGenerateBookBlueprint(input: {
  idea: string;
  genreHint?: string;
  toneHint?: string;
  audienceHint?: string;
  targetWordsHint?: number;
}): Promise<AiBookBlueprint> {
  const prompt = [
    "请根据用户意图生成一本可直接创建的中文长篇小说蓝图。",
    `用户想法: ${input.idea}`,
    input.genreHint ? `题材偏好: ${input.genreHint}` : "题材偏好: 自主判断最匹配题材",
    input.toneHint ? `风格偏好: ${input.toneHint}` : "风格偏好: 兼顾商业可读性与文学质感",
    input.audienceHint ? `目标读者: ${input.audienceHint}` : "目标读者: 泛网文读者",
    input.targetWordsHint ? `预期总字数: ${input.targetWordsHint}` : "预期总字数: 20万~80万",
    "仅输出 JSON，字段为：",
    '{"title":"","genre":"","theme":"","narrativePerspective":"","synopsis":"","styleGuide":"","targetWords":500000,"targetWordsPerChapter":4000,"targetChapters":120}',
    "约束：title 不能为空；targetWords 范围 50000~3000000；targetWordsPerChapter 范围 1200~8000；targetChapters 范围 8~600。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.aiBookCreator, prompt);
  const parsed = JSON.parse(extractJsonBlock(content)) as Partial<AiBookBlueprint>;

  const targetWords = Math.max(
    50000,
    Math.min(3000000, Math.floor(Number(parsed.targetWords) || input.targetWordsHint || 500000)),
  );
  const targetWordsPerChapter = Math.max(
    1200,
    Math.min(8000, Math.floor(Number(parsed.targetWordsPerChapter) || 4000)),
  );
  const targetChapters = Math.max(
    8,
    Math.min(600, Math.floor(Number(parsed.targetChapters) || Math.ceil(targetWords / targetWordsPerChapter))),
  );

  return {
    title: parsed.title?.trim() || `新书计划-${new Date().toISOString().slice(0, 10)}`,
    genre: parsed.genre?.trim() || input.genreHint?.trim() || "奇幻",
    theme: parsed.theme?.trim() || "成长与选择",
    narrativePerspective: parsed.narrativePerspective?.trim() || "第三人称有限",
    synopsis: parsed.synopsis?.trim() || "一个主角在高压世界中争取目标并付出代价的故事。",
    styleGuide: parsed.styleGuide?.trim() || "保持冲突驱动叙事，章节结尾保留悬念并推进角色弧线。",
    targetWords,
    targetWordsPerChapter,
    targetChapters,
  };
}

export async function aiGenerateCharactersInit(input: {
  bookTitle: string;
  genre: string;
  idea?: string;
}): Promise<unknown> {
  const prompt = [
    `为小说《${input.bookTitle}》初始化角色设定。`,
    `题材: ${input.genre}`,
    input.idea ? `补充方向: ${input.idea}` : "补充方向: 无",
    "仅输出 JSON：{\"characters\":[{\"id\":\"\",\"name\":\"\",\"role\":\"\",\"archetype\":\"\",\"profile\":\"\",\"want\":\"\",\"need\":\"\",\"fatalFlaw\":\"\",\"fear\":\"\",\"secret\":\"\",\"arcType\":\"\",\"speechStyle\":\"\",\"background\":\"\",\"tags\":[],\"relationships\":[]}]}",
    "至少生成 5 名角色，覆盖：主角、反派核心、盟友、导师/引路人、摇摆角色。",
    "角色必须可直接用于长篇写作：目标链条清晰、缺陷可触发冲突、关系可持续演化。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.characterInit, prompt);
  const parsed = JSON.parse(extractJsonBlock(content)) as { characters?: unknown[] };
  return {
    characters: Array.isArray(parsed.characters) ? parsed.characters : [],
  };
}

export async function aiGenerateWorldInit(input: {
  bookTitle: string;
  genre: string;
  idea?: string;
}): Promise<unknown> {
  const prompt = [
    `为小说《${input.bookTitle}》初始化世界观。`,
    `题材: ${input.genre}`,
    input.idea ? `补充方向: ${input.idea}` : "补充方向: 无",
    "仅输出 JSON：{\"world\":{...},\"locations\":[...],\"factions\":[...],\"world_rules\":[...]}",
    "world 需包含 premise/theme/tone/era/coreConflict/taboos。",
    "locations 至少 4 个，factions 至少 2 个，world_rules 至少 3 条。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.worldInit, prompt);
  const parsed = JSON.parse(extractJsonBlock(content)) as {
    world?: unknown;
    locations?: unknown[];
    factions?: unknown[];
    world_rules?: unknown[];
  };
  return {
    world:
      parsed.world && typeof parsed.world === "object" && !Array.isArray(parsed.world)
        ? parsed.world
        : {},
    locations: Array.isArray(parsed.locations) ? parsed.locations : [],
    factions: Array.isArray(parsed.factions) ? parsed.factions : [],
    world_rules: Array.isArray(parsed.world_rules) ? parsed.world_rules : [],
  };
}

export async function aiGenerateOutline(input: {
  title: string;
  genre: string;
  targetChapters: number;
  idea?: string;
}): Promise<ChapterOutlineItem[]> {
  const chapters = Math.max(6, Math.min(50, input.targetChapters || 12));
  const prompt = [
    `为小说《${input.title}》生成 ${chapters} 章的大纲数组。`,
    `题材: ${input.genre}`,
    input.idea ? `用户想法: ${input.idea}` : "用户想法: 按标准三幕结构推进",
    "仅输出 JSON 数组。每项字段: chapter,title,purpose,dramaticFunction,summary。",
    "dramaticFunction 使用 six-phase 标签：opening/escalation/turning/fallout/decision/aftershock。",
    "六段推进法：起势、建压、转折、失控、决断、余波；后半段冲突强度必须高于前半段。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.narrativePlanner, prompt);
  const raw = JSON.parse(extractJsonBlock(content)) as Array<Partial<ChapterOutlineItem>>;

  return raw.map((item, index) => ({
    chapter: Number(item.chapter) > 0 ? Number(item.chapter) : index + 1,
    title: item.title?.trim() || `第${index + 1}章`,
    purpose: item.purpose?.trim() || "推进主线",
    dramaticFunction: item.dramaticFunction?.trim() || "turning",
    summary: item.summary?.trim() || `第${index + 1}章剧情推进。`,
  }));
}

export async function aiContinueOutline(
  existing: ChapterOutlineItem[],
  count: number,
  idea?: string,
): Promise<ChapterOutlineItem[]> {
  const start = existing.length + 1;
  const prompt = [
    `已有大纲共 ${existing.length} 章，请续写 ${count} 章。`,
    idea ? `续写方向: ${idea}` : "续写方向: 保持既有风格并提升冲突",
    "仅输出 JSON 数组，每项字段: chapter,title,purpose,dramaticFunction,summary。",
    `chapter 从 ${start} 开始递增。`,
    "续写章节必须承接上一章未解决冲突，并在本批次末章抛出新悬念。",
  ].join("\n");

  const content = await generateText(AGENT_SYSTEM.narrativePlanner, prompt);
  const raw = JSON.parse(extractJsonBlock(content)) as Array<Partial<ChapterOutlineItem>>;

  return raw.slice(0, count).map((item, index) => ({
    chapter: Number(item.chapter) > 0 ? Number(item.chapter) : start + index,
    title: item.title?.trim() || `第${start + index}章`,
    purpose: item.purpose?.trim() || "推进主线",
    dramaticFunction: item.dramaticFunction?.trim() || "transition",
    summary: item.summary?.trim() || `第${start + index}章剧情延展。`,
  }));
}

export async function aiRewriteText(input: {
  content: string;
  instruction: string;
  contextBefore?: string;
  contextAfter?: string;
}): Promise<string> {
  const prompt = [
    "请按用户指令重写指定段落。",
    `指令: ${input.instruction}`,
    `前文: ${(input.contextBefore ?? "").slice(-800) || "（无）"}`,
    `原文: ${input.content}`,
    `后文: ${(input.contextAfter ?? "").slice(0, 800) || "（无）"}`,
    "只输出重写后的段落，不要解释。",
  ].join("\n\n");

  return generateText(AGENT_SYSTEM.rewriteEditor, prompt);
}
