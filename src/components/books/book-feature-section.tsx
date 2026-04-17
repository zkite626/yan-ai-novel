"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Lightbulb, RefreshCw, Sparkles, Upload } from "lucide-react";

type ToolSectionKey = "creative" | "analysis" | "world";

interface InspirationItem {
  id: string;
  title: string;
  summary: string;
  tags: string[];
}

interface PromptTemplateItem {
  key: string;
  name: string;
  category: string;
  content: string;
  isActive: boolean;
}

interface TemplateHistoryEntry {
  id: string;
  key: string;
  template: PromptTemplateItem & { updatedAt: string };
  action: "update" | "import-replace" | "rollback";
  createdAt: string;
}

interface HookItem {
  id: string;
  title: string;
  plantedChapter: number;
  expectedResolutionChapter?: number;
  status: "open" | "resolved";
}

interface GraphData {
  nodes: Array<{ id: string; label: string; chapter?: number; type?: "outline" | "detail" | "character" | "faction" | "event" }>;
  edges: Array<{ id: string; source: string; target: string; type?: "progression" | "foreshadow" | "resolution" | "entity-link" }>;
}

interface ToolStatusData {
  sections: {
    creative: {
      inspirations: number;
      templates: number;
      styleUpdatedAt: string | null;
    };
    analysis: {
      graphNodes: number;
      graphEdges: number;
    };
    world: {
      hooksOpen: number;
      hooksResolved: number;
      careerSystems: number;
      characters: number;
      factions: number;
      locations: number;
      worldRules: number;
    };
  };
}

interface StyleState {
  styleName: string;
  description: string;
  promptContent: string;
  negativePrompt: string;
  targetWordsPerChapter: number;
}

const defaultStyle: StyleState = {
  styleName: "默认风格",
  description: "",
  promptContent: "保持叙事连贯、细节扎实、人物行为一致。",
  negativePrompt: "避免空洞抒情与重复描述。",
  targetWordsPerChapter: 4000,
};

const sectionMeta: Record<ToolSectionKey, { title: string; subtitle: string }> = {
  creative: { title: "创意与风格", subtitle: "灵感、风格、Prompt 模板与章节字数限制" },
  analysis: { title: "分析与重写", subtitle: "章节图谱与根据分析一键重写" },
  world: { title: "设定与资产", subtitle: "职业体系、角色/派系卡片、伏笔管理（遵循 JSON_SPEC v1.0）" },
};

const sectionKeys: ToolSectionKey[] = ["creative", "analysis", "world"];

const panelClass = "rounded-2xl border border-stone-200/60 bg-white/70 p-5 shadow-sm backdrop-blur-md";
const inputClass = "rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500";
const textareaClass = "rounded-xl border border-stone-300 bg-white p-3 text-sm outline-none transition focus:border-stone-500";
const jsonTextareaClass = "rounded-xl border border-stone-300 bg-white p-3 text-xs font-mono leading-6 outline-none transition focus:border-stone-500";
const primaryButtonClass = "rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60";
const secondaryButtonClass = "rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-60";

function isToolSectionKey(value: string): value is ToolSectionKey {
  return sectionKeys.includes(value as ToolSectionKey);
}

function downloadTextFile(fileName: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function formatJsonString(value: string): string {
  try {
    return JSON.stringify(JSON.parse(value) as unknown, null, 2);
  } catch {
    return value;
  }
}

export function BookFeatureSection({ bookId, section }: { bookId: string; section: string }) {
  const safeSection: ToolSectionKey = isToolSectionKey(section) ? section : "creative";

  const [message, setMessage] = useState("");
  const [busyKey, setBusyKey] = useState("");

  const [ideaInput, setIdeaInput] = useState("");
  const [ideas, setIdeas] = useState<InspirationItem[]>([]);

  const [style, setStyle] = useState<StyleState>(defaultStyle);

  const [templates, setTemplates] = useState<PromptTemplateItem[]>([]);
  const [templateHistoryByKey, setTemplateHistoryByKey] = useState<Record<string, TemplateHistoryEntry[]>>({});
  const [selectedTemplateKey, setSelectedTemplateKey] = useState("");
  const [templateImportJson, setTemplateImportJson] = useState(
    '{\n  "templates": [\n    {\n      "key": "chapter_generation",\n      "name": "章节生成模板",\n      "category": "chapter",\n      "content": "保持人物一致性与冲突推进。",\n      "isActive": true\n    }\n  ]\n}',
  );

  const [graphData, setGraphData] = useState<GraphData>({ nodes: [], edges: [] });
  const [edgeTypeFilter, setEdgeTypeFilter] = useState<Array<"progression" | "foreshadow" | "resolution" | "entity-link">>([
    "progression",
    "foreshadow",
    "resolution",
    "entity-link",
  ]);
  const [includeEntityNodes, setIncludeEntityNodes] = useState(true);

  const [rewriteChapter, setRewriteChapter] = useState(1);
  const [rewriteResult, setRewriteResult] = useState("");

  const [careersJson, setCareersJson] = useState('{\n  "systems": [\n    {\n      "id": "xiuxian",\n      "name": "修仙境界",\n      "levels": ["炼气", "筑基", "金丹", "元婴", "化神"]\n    }\n  ]\n}');

  const [cardsImportJson, setCardsImportJson] = useState('{\n  "characters": [],\n  "factions": [],\n  "merge": true\n}');

  const [hooks, setHooks] = useState<HookItem[]>([]);
  const [hookTitle, setHookTitle] = useState("");
  const [hookChapter, setHookChapter] = useState(1);
  const [hookExpectedChapter, setHookExpectedChapter] = useState<number | "">("");

  const [statusData, setStatusData] = useState<ToolStatusData | null>(null);

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.key === selectedTemplateKey) ?? null,
    [templates, selectedTemplateKey],
  );

  const refreshBasics = useCallback(async () => {
    const [ideasRes, styleRes, templatesRes, hooksRes] = await Promise.all([
      fetch(`/api/books/${bookId}/inspiration`),
      fetch(`/api/books/${bookId}/writing-style`),
      fetch(`/api/books/${bookId}/prompt-templates`),
      fetch(`/api/books/${bookId}/hooks`),
    ]);

    if (ideasRes.ok) {
      const data = (await ideasRes.json()) as { ideas: InspirationItem[] };
      setIdeas(data.ideas ?? []);
    }

    if (styleRes.ok) {
      const data = (await styleRes.json()) as {
        style: Omit<StyleState, "targetWordsPerChapter">;
        targetWordsPerChapter: number;
      };
      setStyle({
        styleName: data.style.styleName,
        description: data.style.description,
        promptContent: data.style.promptContent,
        negativePrompt: data.style.negativePrompt,
        targetWordsPerChapter: data.targetWordsPerChapter,
      });
    }

    if (templatesRes.ok) {
      const data = (await templatesRes.json()) as {
        templates: PromptTemplateItem[];
        historyByTemplateKey?: Record<string, TemplateHistoryEntry[]>;
      };
      const rows = data.templates ?? [];
      setTemplates(rows);
      setTemplateHistoryByKey(data.historyByTemplateKey ?? {});
      if (rows.length > 0) {
        setSelectedTemplateKey((current) => current || rows[0].key);
      }
    }

    if (hooksRes.ok) {
      const data = (await hooksRes.json()) as { hooks: HookItem[] };
      setHooks(data.hooks ?? []);
    }

    const careersRes = await fetch(`/api/books/${bookId}/careers`);
    if (careersRes.ok) {
      const data = (await careersRes.json()) as unknown;
      setCareersJson(JSON.stringify(data, null, 2));
    }

    const statusRes = await fetch(`/api/books/${bookId}/tools/status`);
    if (statusRes.ok) {
      const data = (await statusRes.json()) as ToolStatusData;
      setStatusData(data);
    }
  }, [bookId]);

  useEffect(() => {
    void refreshBasics();
  }, [refreshBasics]);

  async function runWithBusy(key: string, action: () => Promise<void>) {
    setBusyKey(key);
    setMessage("");
    try {
      await action();
    } catch {
      setMessage("操作失败，请稍后重试。");
    } finally {
      setBusyKey("");
    }
  }

  async function generateInspiration() {
    await runWithBusy("inspiration", async () => {
      const response = await fetch(`/api/books/${bookId}/inspiration`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idea: ideaInput, count: 3 }),
      });
      const data = (await response.json()) as { ideas?: InspirationItem[]; error?: string };

      if (!response.ok) {
        setMessage(data.error ?? "灵感生成失败");
        return;
      }
      setIdeas((prev) => [...(data.ideas ?? []), ...prev]);
      setMessage("灵感已生成");
    });
  }

  async function saveStyle() {
    await runWithBusy("style", async () => {
      const response = await fetch(`/api/books/${bookId}/writing-style`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(style),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "写作风格保存失败");
        return;
      }
      setMessage("写作风格与章节字数限制已保存");
    });
  }

  async function saveCurrentTemplate() {
    if (!selectedTemplate) {
      return;
    }
    await runWithBusy("template", async () => {
      const response = await fetch(`/api/books/${bookId}/prompt-templates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(selectedTemplate),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "模板保存失败");
        return;
      }
      setMessage("Prompt 模板已保存");
    });
  }

  async function importTemplates() {
    await runWithBusy("template-import", async () => {
      let payload: unknown;
      try {
        payload = JSON.parse(templateImportJson);
      } catch {
        setMessage("模板导入 JSON 格式不正确");
        return;
      }

      const response = await fetch(`/api/books/${bookId}/prompt-templates`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as { error?: string; imported?: number };
      if (!response.ok) {
        setMessage(data.error ?? "模板批量导入失败");
        return;
      }

      await refreshBasics();
      setMessage(`已导入 ${data.imported ?? 0} 条模板`);
    });
  }

  async function loadGraph() {
    await runWithBusy("graph", async () => {
      const params = new URLSearchParams();
      if (edgeTypeFilter.length > 0) {
        params.set("edgeTypes", edgeTypeFilter.join(","));
      }
      params.set("includeEntities", includeEntityNodes ? "true" : "false");
      const response = await fetch(`/api/books/${bookId}/graph?${params.toString()}`);
      const data = (await response.json()) as GraphData & { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "图谱加载失败");
        return;
      }
      setGraphData({ nodes: data.nodes ?? [], edges: data.edges ?? [] });
      setMessage("章节关系图谱已更新");
    });
  }

  async function rollbackCurrentTemplate() {
    if (!selectedTemplate) {
      return;
    }

    await runWithBusy("template-rollback", async () => {
      const response = await fetch(
        `/api/books/${bookId}/prompt-templates/${encodeURIComponent(selectedTemplate.key)}/rollback`,
        {
          method: "POST",
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "模板回滚失败");
        return;
      }
      await refreshBasics();
      setMessage("模板已回滚到上一版");
    });
  }

  async function restoreTemplateVersion(historyId: string) {
    if (!selectedTemplate) {
      return;
    }

    await runWithBusy("template-restore", async () => {
      const response = await fetch(
        `/api/books/${bookId}/prompt-templates/${encodeURIComponent(selectedTemplate.key)}/rollback`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ historyId }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "版本恢复失败");
        return;
      }

      await refreshBasics();
      setMessage("模板已恢复到指定历史版本");
    });
  }

  function toggleEdgeType(type: "progression" | "foreshadow" | "resolution" | "entity-link") {
    setEdgeTypeFilter((prev) => {
      if (prev.includes(type)) {
        return prev.filter((item) => item !== type);
      }
      return [...prev, type];
    });
  }

  async function rewriteByAnalysis() {
    await runWithBusy("rewrite", async () => {
      const response = await fetch(`/api/books/${bookId}/rewrite-by-analysis`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapter: rewriteChapter, saveAs: "draft" }),
      });
      const data = (await response.json()) as {
        chapter?: { content: string };
        error?: string;
      };
      if (!response.ok) {
        setMessage(data.error ?? "一键重写失败");
        return;
      }
      setRewriteResult(data.chapter?.content ?? "");
      setMessage(`章节 ${rewriteChapter} 已按分析建议重写`);
    });
  }

  async function saveCareers() {
    await runWithBusy("careers", async () => {
      let payload: unknown;
      try {
        payload = JSON.parse(careersJson);
      } catch {
        setMessage("职业体系 JSON 格式不正确");
        return;
      }

      const response = await fetch(`/api/books/${bookId}/careers`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "职业体系保存失败");
        return;
      }
      setMessage("职业等级体系已保存");
    });
  }

  async function exportCards() {
    await runWithBusy("cards-export", async () => {
      const response = await fetch(`/api/books/${bookId}/cards/export`);
      if (!response.ok) {
        setMessage("卡片导出失败");
        return;
      }
      const text = await response.text();
      downloadTextFile(`${bookId}-cards-export.json`, text, "application/json; charset=utf-8");
      setMessage("角色/派系卡片已导出");
    });
  }

  async function importCards() {
    await runWithBusy("cards-import", async () => {
      let payload: unknown;
      try {
        payload = JSON.parse(cardsImportJson);
      } catch {
        setMessage("卡片导入 JSON 格式不正确");
        return;
      }

      const response = await fetch(`/api/books/${bookId}/cards/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "卡片导入失败");
        return;
      }
      setMessage("角色/派系卡片已导入");
    });
  }

  async function createHook() {
    await runWithBusy("hooks", async () => {
      const response = await fetch(`/api/books/${bookId}/hooks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: hookTitle,
          plantedChapter: hookChapter,
          expectedResolutionChapter:
            typeof hookExpectedChapter === "number" && hookExpectedChapter > 0 ? hookExpectedChapter : undefined,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "伏笔创建失败");
        return;
      }
      setHookTitle("");
      setHookExpectedChapter("");
      await refreshBasics();
      setMessage("伏笔已创建");
    });
  }

  async function toggleHookStatus(hook: HookItem) {
    await runWithBusy("hook-status", async () => {
      const endpoint = hook.status === "open" ? "resolve" : "reopen";
      const response = await fetch(`/api/books/${bookId}/hooks/${hook.id}/${endpoint}`, {
        method: "POST",
      });
      if (!response.ok) {
        setMessage("伏笔状态更新失败");
        return;
      }
      await refreshBasics();
      setMessage("伏笔状态已更新");
    });
  }

  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main className="relative flex min-h-full w-full flex-col bg-background px-4 py-6 pb-24 text-foreground md:px-10 md:py-8">
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: noiseBg }} />
      <div className="mx-auto w-full max-w-6xl min-w-0 space-y-6">
        <section className="relative rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-serif-cn text-3xl font-semibold">{sectionMeta[safeSection].title}</h1>
              <p className="mt-1 text-sm text-stone-500">{sectionMeta[safeSection].subtitle}</p>
            </div>
            <div className="flex items-center gap-3">
              <Link className={secondaryButtonClass} href={`/books/import?bookId=${encodeURIComponent(bookId)}`}>
                导入导出与拆书
              </Link>
              <Link className={secondaryButtonClass} href={`/books/${bookId}/timeline`}>
                多线时间线
              </Link>
              <Link className={secondaryButtonClass} href="/books">
                返回书架
              </Link>
            </div>
          </div>
          <p className="mt-3 rounded-xl border border-stone-200/70 bg-stone-50/70 px-4 py-2 text-xs text-stone-600">
            增强中心聚焦创作与设定资产能力；导入导出与拆书已迁移到独立功能中心。
          </p>
          {message ? <p className="mt-3 rounded-xl border border-stone-200/70 bg-stone-100 px-4 py-2 text-sm text-stone-700">{message}</p> : null}
        </section>

        {statusData ? (
          <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            <article className="rounded-xl border border-stone-200 bg-white/75 p-4">
              <p className="text-xs uppercase tracking-wider text-stone-500">创意状态</p>
              <p className="mt-1 text-sm text-stone-700">灵感 {statusData.sections.creative.inspirations} 条</p>
              <p className="text-sm text-stone-700">模板 {statusData.sections.creative.templates} 个</p>
            </article>
            <article className="rounded-xl border border-stone-200 bg-white/75 p-4">
              <p className="text-xs uppercase tracking-wider text-stone-500">分析状态</p>
              <p className="mt-1 text-sm text-stone-700">图谱节点 {statusData.sections.analysis.graphNodes}</p>
              <p className="text-sm text-stone-700">图谱连线 {statusData.sections.analysis.graphEdges}</p>
            </article>
            <article className="rounded-xl border border-stone-200 bg-white/75 p-4">
              <p className="text-xs uppercase tracking-wider text-stone-500">设定状态</p>
              <p className="mt-1 text-sm text-stone-700">伏笔 开放 {statusData.sections.world.hooksOpen}</p>
              <p className="text-sm text-stone-700">伏笔 回收 {statusData.sections.world.hooksResolved}</p>
            </article>
            <article className="rounded-xl border border-stone-200 bg-white/75 p-4">
              <p className="text-xs uppercase tracking-wider text-stone-500">资产状态</p>
              <p className="mt-1 text-sm text-stone-700">角色 {statusData.sections.world.characters}</p>
              <p className="text-sm text-stone-700">派系 {statusData.sections.world.factions}</p>
              <p className="text-sm text-stone-700">地点 {statusData.sections.world.locations}</p>
              <p className="text-sm text-stone-700">规则 {statusData.sections.world.worldRules}</p>
            </article>
          </section>
        ) : null}

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {safeSection === "creative" ? (
            <>
              <article className={panelClass}>
                <h2 className="flex items-center gap-2 text-lg font-semibold"><Lightbulb size={18} /> 灵感模式</h2>
                <textarea
                  className={`mt-3 min-h-24 w-full ${textareaClass}`}
                  placeholder="输入你的创作灵感或题材想法"
                  value={ideaInput}
                  onChange={(event) => setIdeaInput(event.target.value)}
                />
                <button
                  className={`mt-3 ${primaryButtonClass}`}
                  disabled={!ideaInput.trim() || busyKey === "inspiration"}
                  onClick={() => void generateInspiration()}
                  type="button"
                >
                  {busyKey === "inspiration" ? "生成中..." : "生成灵感点子"}
                </button>
                <div className="mt-3 space-y-2">
                  {ideas.slice(0, 5).map((item) => (
                    <div key={item.id} className="rounded-lg border border-stone-200 bg-stone-50/50 p-3">
                      <p className="text-sm font-semibold text-stone-800">{item.title}</p>
                      <p className="mt-1 text-xs text-stone-600">{item.summary}</p>
                    </div>
                  ))}
                </div>
              </article>

              <article className={panelClass}>
                <h2 className="flex items-center gap-2 text-lg font-semibold"><Sparkles size={18} /> 自定义写作风格 + 章节字数限制</h2>
                <div className="mt-3 grid gap-3">
                  <input className={inputClass} value={style.styleName} onChange={(event) => setStyle((prev) => ({ ...prev, styleName: event.target.value }))} placeholder="风格名称" />
                  <input className={inputClass} value={style.description} onChange={(event) => setStyle((prev) => ({ ...prev, description: event.target.value }))} placeholder="风格描述" />
                  <textarea className={`min-h-20 ${textareaClass}`} value={style.promptContent} onChange={(event) => setStyle((prev) => ({ ...prev, promptContent: event.target.value }))} placeholder="正向提示词" />
                  <textarea className={`min-h-16 ${textareaClass}`} value={style.negativePrompt} onChange={(event) => setStyle((prev) => ({ ...prev, negativePrompt: event.target.value }))} placeholder="负向约束" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-stone-600">每章目标字数</span>
                    <input type="number" min={300} max={100000} className={`w-32 ${inputClass}`} value={style.targetWordsPerChapter} onChange={(event) => setStyle((prev) => ({ ...prev, targetWordsPerChapter: Number(event.target.value) || 4000 }))} />
                  </div>
                </div>
                <button className={`mt-3 ${primaryButtonClass}`} disabled={busyKey === "style"} onClick={() => void saveStyle()} type="button">保存风格配置</button>
              </article>

              <article className={`${panelClass} lg:col-span-2`}>
                <h2 className="text-lg font-semibold">Prompt 调整界面</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-[240px_1fr]">
                  <div className="space-y-2">
                    {templates.map((item) => (
                      <button
                        key={item.key}
                        className={`w-full rounded-xl border px-3 py-2 text-left text-sm ${item.key === selectedTemplateKey ? "border-stone-900 bg-stone-100 text-stone-900" : "border-stone-300 bg-white text-stone-600"}`}
                        onClick={() => setSelectedTemplateKey(item.key)}
                        type="button"
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                  <div>
                    {selectedTemplate ? (
                      <>
                        <input
                          className={`w-full ${inputClass}`}
                          value={selectedTemplate.name}
                          onChange={(event) =>
                            setTemplates((prev) =>
                              prev.map((item) =>
                                item.key === selectedTemplate.key ? { ...item, name: event.target.value } : item,
                              ),
                            )
                          }
                        />
                        <textarea
                          className={`mt-2 min-h-28 w-full ${textareaClass}`}
                          value={selectedTemplate.content}
                          onChange={(event) =>
                            setTemplates((prev) =>
                              prev.map((item) =>
                                item.key === selectedTemplate.key ? { ...item, content: event.target.value } : item,
                              ),
                            )
                          }
                        />
                          <div className="mt-2 flex flex-wrap gap-2">
                            <button className={primaryButtonClass} disabled={busyKey === "template"} onClick={() => void saveCurrentTemplate()} type="button">保存模板</button>
                            <button className={secondaryButtonClass} disabled={busyKey === "template-rollback"} onClick={() => void rollbackCurrentTemplate()} type="button">回滚上一版</button>
                          </div>
                      </>
                    ) : (
                      <p className="text-sm text-stone-500">暂无模板</p>
                    )}
                  </div>
                </div>
                <div className="mt-4 rounded-xl border border-stone-200 bg-stone-50/40 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">模板批量导入（深度等价）</p>
                  <textarea
                    className={`mt-2 min-h-28 w-full ${jsonTextareaClass}`}
                    value={templateImportJson}
                    onChange={(event) => setTemplateImportJson(event.target.value)}
                    onBlur={() => setTemplateImportJson((prev) => formatJsonString(prev))}
                  />
                  <button
                    className={`mt-2 ${secondaryButtonClass}`}
                    disabled={busyKey === "template-import"}
                    onClick={() => void importTemplates()}
                    type="button"
                  >
                    批量导入模板
                  </button>
                </div>
                {selectedTemplate ? (
                  <div className="mt-4 rounded-xl border border-stone-200 bg-white p-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">模板历史版本</p>
                    <div className="mt-2 space-y-2">
                      {(templateHistoryByKey[selectedTemplate.key] ?? []).slice(0, 8).map((entry) => (
                        <div key={entry.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-200 bg-stone-50/40 p-2.5">
                          <div>
                            <p className="text-xs font-medium text-stone-700">{entry.template.name} · {entry.action}</p>
                            <p className="text-[11px] text-stone-500">{new Date(entry.createdAt).toLocaleString()}</p>
                          </div>
                          <button
                            className="rounded-lg border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-stone-700 transition hover:bg-stone-100 disabled:opacity-60"
                            disabled={busyKey === "template-restore"}
                            onClick={() => void restoreTemplateVersion(entry.id)}
                            type="button"
                          >
                            恢复此版本
                          </button>
                        </div>
                      ))}
                      {(templateHistoryByKey[selectedTemplate.key] ?? []).length === 0 ? (
                        <p className="text-xs text-stone-500">暂无该模板的历史版本</p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </article>
            </>
          ) : null}

          {safeSection === "analysis" ? (
            <>
              <article className={panelClass}>
                <h2 className="text-lg font-semibold">根据分析一键重写</h2>
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-sm text-stone-600">章节</span>
                  <input type="number" min={1} className={`w-24 ${inputClass}`} value={rewriteChapter} onChange={(event) => setRewriteChapter(Number(event.target.value) || 1)} />
                  <button className={primaryButtonClass} disabled={busyKey === "rewrite"} onClick={() => void rewriteByAnalysis()} type="button">一键重写</button>
                </div>
                {rewriteResult ? <pre className="mt-3 max-h-52 overflow-auto rounded-xl bg-stone-900 p-3 text-xs text-stone-100">{rewriteResult}</pre> : null}
              </article>

              <article className={`${panelClass} lg:col-span-2`}>
                <h2 className="text-lg font-semibold">思维链与章节关系图谱</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    { key: "progression", label: "剧情推进" },
                    { key: "foreshadow", label: "伏笔待回收" },
                    { key: "resolution", label: "伏笔已回收" },
                    { key: "entity-link", label: "实体关联" },
                  ].map((item) => {
                    const checked = edgeTypeFilter.includes(item.key as "progression" | "foreshadow" | "resolution" | "entity-link");
                    return (
                      <button
                        key={item.key}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${checked ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700"}`}
                        onClick={() => toggleEdgeType(item.key as "progression" | "foreshadow" | "resolution" | "entity-link")}
                        type="button"
                      >
                        {item.label}
                      </button>
                    );
                  })}
                  <button
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium ${includeEntityNodes ? "border-stone-900 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700"}`}
                    onClick={() => setIncludeEntityNodes((prev) => !prev)}
                    type="button"
                  >
                    实体节点
                  </button>
                </div>
                <button className={`mt-3 inline-flex items-center gap-2 ${secondaryButtonClass}`} disabled={busyKey === "graph"} onClick={() => void loadGraph()} type="button"><RefreshCw size={14} />刷新图谱</button>
                <div className="mt-3 overflow-x-auto rounded-xl border border-stone-200 bg-white p-3">
                  {graphData.nodes.length === 0 ? (
                    <p className="text-sm text-stone-500">暂无图谱数据，点击刷新后生成。</p>
                  ) : (
                    <svg height={220} width={Math.max(900, graphData.nodes.length * 160)}>
                      {graphData.edges.map((edge) => {
                        const sourceIndex = graphData.nodes.findIndex((n) => n.id === edge.source);
                        const targetIndex = graphData.nodes.findIndex((n) => n.id === edge.target);
                        if (sourceIndex < 0 || targetIndex < 0) {
                          return null;
                        }
                        const x1 = 80 + sourceIndex * 160;
                        const x2 = 80 + targetIndex * 160;
                        const color = edge.type === "foreshadow" ? "#b45309" : edge.type === "resolution" ? "#047857" : edge.type === "entity-link" ? "#0369a1" : "#a8a29e";
                        return <line key={edge.id} x1={x1} y1={110} x2={x2} y2={110} stroke={color} strokeWidth={2} />;
                      })}
                      {graphData.nodes.map((node, index) => {
                        const x = 80 + index * 160;
                        const fill = node.type === "character" ? "#1d4ed8" : node.type === "faction" ? "#7c3aed" : node.type === "event" ? "#be123c" : "#1c1917";
                        const title = node.chapter ? `第${node.chapter}章` : node.type === "character" ? "角色" : node.type === "faction" ? "派系" : node.type === "event" ? "事件" : "节点";
                        return (
                          <g key={node.id}>
                            <circle cx={x} cy={110} r={34} fill={fill} />
                            <text x={x} y={114} textAnchor="middle" fill="#fafaf9" fontSize={12}>
                              {title}
                            </text>
                            <text x={x} y={165} textAnchor="middle" fill="#57534e" fontSize={12}>
                              {node.label.slice(0, 12)}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  )}
                </div>
              </article>
            </>
          ) : null}

          {safeSection === "world" ? (
            <>
              <article className={panelClass}>
                <h2 className="text-lg font-semibold">职业等级体系</h2>
                <textarea className={`mt-3 min-h-36 w-full ${jsonTextareaClass}`} value={careersJson} onChange={(event) => setCareersJson(event.target.value)} onBlur={() => setCareersJson((prev) => formatJsonString(prev))} />
                <button className={`mt-3 ${primaryButtonClass}`} disabled={busyKey === "careers"} onClick={() => void saveCareers()} type="button">保存职业体系</button>
              </article>

              <article className={panelClass}>
                <h2 className="text-lg font-semibold">角色/派系卡片导入导出</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button className={`inline-flex items-center gap-2 ${secondaryButtonClass}`} disabled={busyKey === "cards-export"} onClick={() => void exportCards()} type="button"><Download size={14} />导出角色/派系</button>
                  <button className={`inline-flex items-center gap-2 ${secondaryButtonClass}`} disabled={busyKey === "cards-import"} onClick={() => void importCards()} type="button"><Upload size={14} />导入角色/派系</button>
                </div>
                <p className="mt-2 text-xs text-stone-500">导入 JSON 仅支持 `characters` 与 `factions` 字段。</p>
                <textarea className={`mt-3 min-h-28 w-full ${jsonTextareaClass}`} value={cardsImportJson} onChange={(event) => setCardsImportJson(event.target.value)} onBlur={() => setCardsImportJson((prev) => formatJsonString(prev))} />
              </article>

              <article className={`${panelClass} lg:col-span-2`}>
                <h2 className="text-lg font-semibold">伏笔管理</h2>
                <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-[1fr_120px_150px_120px]">
                  <input className={inputClass} placeholder="伏笔标题" value={hookTitle} onChange={(event) => setHookTitle(event.target.value)} />
                  <input type="number" min={1} className={inputClass} value={hookChapter} onChange={(event) => setHookChapter(Number(event.target.value) || 1)} />
                  <input type="number" min={1} className={inputClass} placeholder="预期回收章(可选)" value={hookExpectedChapter} onChange={(event) => setHookExpectedChapter(event.target.value ? Number(event.target.value) : "")} />
                  <button className={primaryButtonClass} disabled={busyKey === "hooks" || !hookTitle.trim()} onClick={() => void createHook()} type="button">新增伏笔</button>
                </div>
                <div className="mt-3 space-y-2">
                  {hooks.slice(0, 12).map((hook) => (
                    <div key={hook.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50/40 p-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-800">{hook.title}</p>
                        <p className="text-xs text-stone-500">埋入章节 {hook.plantedChapter} · 状态 {hook.status === "open" ? "未回收" : "已回收"}</p>
                      </div>
                      <button className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100" onClick={() => void toggleHookStatus(hook)} type="button">
                        {hook.status === "open" ? "标记回收" : "重新打开"}
                      </button>
                    </div>
                  ))}
                </div>
              </article>
            </>
          ) : null}

        </section>
      </div>
    </main>
  );
}
