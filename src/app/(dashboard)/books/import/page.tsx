"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileJson, Files, FolderUp, Upload } from "lucide-react";

type TabKey = "import" | "export" | "split";

type BookItem = {
  id: string;
  title: string;
  genre?: string;
};

type SplitAgentResponse = {
  ok?: boolean;
  error?: string;
  totalChapters?: number;
  importedCount?: number;
  sourceCount?: number;
  mergedLength?: number;
  preview?: Array<{ chapter: number; title: string; source: string; contentPreview: string; length: number }>;
};

export default function ImportProjectPage() {
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<TabKey>("import");

  const [books, setBooks] = useState<BookItem[]>([]);
  const [booksLoading, setBooksLoading] = useState(true);

  const [raw, setRaw] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedBookId, setSelectedBookId] = useState("");
  const [exportFormat, setExportFormat] = useState<"md" | "txt">("md");
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMessage, setExportMessage] = useState("");

  const [splitFiles, setSplitFiles] = useState<File[]>([]);
  const [splitImportAsDraft, setSplitImportAsDraft] = useState(true);
  const [splitMaxChapters, setSplitMaxChapters] = useState(240);
  const [splitLoading, setSplitLoading] = useState(false);
  const [splitMessage, setSplitMessage] = useState("");
  const [splitResult, setSplitResult] = useState<SplitAgentResponse | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch("/api/books");
        const data = (await response.json().catch(() => ({}))) as { books?: BookItem[] };
        if (!cancelled && response.ok) {
          const rows = data.books ?? [];
          setBooks(rows);
            const fromQuery = new URLSearchParams(window.location.search).get("bookId")?.trim();
          const initialBookId = fromQuery && rows.some((book) => book.id === fromQuery)
            ? fromQuery
            : rows[0]?.id ?? "";
          setSelectedBookId(initialBookId);
        }
      } finally {
        if (!cancelled) {
          setBooksLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const selectedBook = useMemo(
    () => books.find((item) => item.id === selectedBookId) ?? null,
    [books, selectedBookId],
  );

  async function onPickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    const text = await file.text();
    setRaw(text);
    setError("");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setImportLoading(true);
    setError("");

    let payload: unknown;
    try {
      payload = JSON.parse(raw);
    } catch {
      setImportLoading(false);
      setError("JSON 格式不正确，请检查后重试。");
      return;
    }

    const response = await fetch("/api/books/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as {
      book?: { id: string };
      error?: string;
      issues?: unknown;
    };

    setImportLoading(false);

    if (!response.ok || !data.book) {
      setError(data.error ?? "导入失败，请确认 JSON 字段包含 title / genre / targetChapters。");
      return;
    }

    router.push(`/books/${data.book.id}/studio/project`);
    router.refresh();
  }

  async function onExport(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBookId) {
      setExportMessage("请先选择作品");
      return;
    }

    setExportLoading(true);
    setExportMessage("");

    const response = await fetch(`/api/books/${selectedBookId}/export?format=${exportFormat}`);
    if (!response.ok) {
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      setExportLoading(false);
      setExportMessage(data.error ?? "导出失败");
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = (selectedBook?.title || "book_export").replace(/[\\/:*?"<>|]/g, "_");
    link.href = url;
    link.download = `${safeTitle}.${exportFormat}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setExportLoading(false);
    setExportMessage("导出成功，文件已开始下载。");
  }

  async function onSplitSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedBookId) {
      setSplitMessage("请先选择要写入章节的作品");
      return;
    }
    if (splitFiles.length === 0) {
      setSplitMessage("请至少上传一个 TXT 文件");
      return;
    }

    const formData = new FormData();
    for (const file of splitFiles) {
      formData.append("files", file);
    }
    formData.append("importAsDraft", String(splitImportAsDraft));
    formData.append("maxChapters", String(splitMaxChapters));

    setSplitLoading(true);
    setSplitMessage("");
    setSplitResult(null);

    const response = await fetch(`/api/books/${selectedBookId}/split-agent`, {
      method: "POST",
      body: formData,
    });

    const data = (await response.json().catch(() => ({}))) as SplitAgentResponse;
    setSplitLoading(false);

    if (!response.ok || !data.ok) {
      setSplitMessage(data.error ?? "拆书失败，请检查 TXT 内容后重试。");
      return;
    }

    setSplitResult(data);
    setSplitMessage(`拆书完成，共识别 ${data.totalChapters ?? 0} 章，写入 ${data.importedCount ?? 0} 章。`);
    router.refresh();
  }

  const example = `{
  "title": "迷雾深海",
  "genre": "悬疑",
  "targetChapters": 80,
  "chapters": [
    { "chapter": 1, "title": "风暴前夜", "content": "...", "status": "draft" }
  ],
  "outline": [],
  "timeline": []
}`;

  return (
    <main className="relative flex min-h-full w-full flex-col bg-background px-4 py-8 pb-24 text-foreground md:px-10 md:py-10">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header className="rounded-3xl border border-stone-200/70 bg-white/75 p-6 shadow-[0_14px_34px_-20px_rgba(0,0,0,0.18)] backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-serif-cn text-3xl font-semibold">导入导出与拆书中心</h1>
              <p className="mt-1 text-sm text-stone-500">外置独立功能：项目导入、整书导出、多 TXT 拆书 Agent。</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button className={`rounded-xl px-4 py-2 text-sm font-medium transition ${activeTab === "import" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`} onClick={() => setActiveTab("import")} type="button">导入项目</button>
              <button className={`rounded-xl px-4 py-2 text-sm font-medium transition ${activeTab === "export" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`} onClick={() => setActiveTab("export")} type="button">导出作品</button>
              <button className={`rounded-xl px-4 py-2 text-sm font-medium transition ${activeTab === "split" ? "bg-stone-900 text-white" : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50"}`} onClick={() => setActiveTab("split")} type="button">拆书 Agent</button>
            </div>
          </div>
        </header>

        {activeTab === "import" ? (
          <section className="rounded-2xl border border-stone-200/80 bg-white/75 p-6 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.15)] backdrop-blur-md">
            <form className="grid gap-4" onSubmit={onSubmit}>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50">
                  <Upload size={16} />
                  选择 JSON 文件
                  <input accept="application/json,.json" className="hidden" onChange={onPickFile} type="file" />
                </label>
                <span className="text-xs text-stone-500">支持完整项目结构，也支持仅含基础字段与章节列表。</span>
              </div>

              <label className="grid gap-2">
                <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-stone-500">
                  <FileJson size={14} />
                  项目 JSON
                </span>
                <textarea
                  className="min-h-[320px] rounded-xl border border-stone-300 bg-stone-50/50 p-4 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setRaw(event.target.value)}
                  placeholder="在此粘贴项目 JSON"
                  required
                  value={raw}
                />
              </label>

              {error ? <p className="text-sm text-red-600">{error}</p> : null}

              <div className="flex items-center justify-end gap-3">
                <button
                  className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={importLoading}
                  type="submit"
                >
                  {importLoading ? "导入中..." : "导入并进入"}
                </button>
              </div>
            </form>

            <div className="mt-6 rounded-2xl border border-stone-200/70 bg-white/60 p-6">
              <h2 className="text-lg font-semibold text-stone-800">JSON 示例</h2>
              <pre className="mt-3 overflow-x-auto rounded-xl bg-stone-900 p-4 text-xs text-stone-100">{example}</pre>
            </div>
          </section>
        ) : null}

        {activeTab === "export" ? (
          <section className="rounded-2xl border border-stone-200/80 bg-white/75 p-6 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.15)] backdrop-blur-md">
            <form className="grid gap-4 md:max-w-xl" onSubmit={onExport}>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">选择作品</span>
                <select
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setSelectedBookId(event.target.value)}
                  value={selectedBookId}
                >
                  {booksLoading ? <option value="">加载中...</option> : null}
                  {!booksLoading && books.length === 0 ? <option value="">暂无可导出作品</option> : null}
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>{book.title}</option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">导出格式</span>
                <select
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setExportFormat(event.target.value as "md" | "txt")}
                  value={exportFormat}
                >
                  <option value="md">Markdown (.md)</option>
                  <option value="txt">Text (.txt)</option>
                </select>
              </label>

              {exportMessage ? <p className="text-sm text-stone-700">{exportMessage}</p> : null}

              <div>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={exportLoading || !selectedBookId}
                  type="submit"
                >
                  <Download size={16} />
                  {exportLoading ? "导出中..." : "下载导出"}
                </button>
              </div>
            </form>
          </section>
        ) : null}

        {activeTab === "split" ? (
          <section className="rounded-2xl border border-stone-200/80 bg-white/75 p-6 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.15)] backdrop-blur-md">
            <form className="grid gap-4" onSubmit={onSplitSubmit}>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">写入目标作品</span>
                  <select
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setSelectedBookId(event.target.value)}
                    value={selectedBookId}
                  >
                    {booksLoading ? <option value="">加载中...</option> : null}
                    {!booksLoading && books.length === 0 ? <option value="">暂无作品，请先新建</option> : null}
                    {books.map((book) => (
                      <option key={book.id} value={book.id}>{book.title}</option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">最多生成章节数</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    max={500}
                    min={1}
                    onChange={(event) => setSplitMaxChapters(Number(event.target.value) || 240)}
                    type="number"
                    value={splitMaxChapters}
                  />
                </label>
              </div>

              <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50">
                <FolderUp size={16} />
                上传多个 TXT 文件
                <input
                  accept=".txt,text/plain"
                  className="hidden"
                  multiple
                  onChange={(event) => setSplitFiles(Array.from(event.target.files ?? []))}
                  type="file"
                />
              </label>

              {splitFiles.length > 0 ? (
                <div className="rounded-xl border border-stone-200 bg-stone-50/60 p-3 text-sm text-stone-700">
                  <p className="font-medium">已选择 {splitFiles.length} 个文件：</p>
                  <ul className="mt-2 grid grid-cols-1 gap-1 text-xs text-stone-600 md:grid-cols-2">
                    {splitFiles.slice(0, 12).map((file) => (
                      <li key={`${file.name}-${file.lastModified}`} className="inline-flex items-center gap-1">
                        <Files size={12} />
                        {file.name}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <label className="inline-flex items-center gap-2 text-sm text-stone-700">
                <input checked={splitImportAsDraft} onChange={(event) => setSplitImportAsDraft(event.target.checked)} type="checkbox" />
                拆分后直接写入章节草稿
              </label>

              {splitMessage ? <p className="text-sm text-stone-700">{splitMessage}</p> : null}

              <div>
                <button
                  className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={splitLoading || !selectedBookId || splitFiles.length === 0}
                  type="submit"
                >
                  <Upload size={16} />
                  {splitLoading ? "拆书处理中..." : "启动拆书 Agent"}
                </button>
              </div>
            </form>

            {splitResult?.preview?.length ? (
              <div className="mt-6 rounded-2xl border border-stone-200/70 bg-white/60 p-5">
                <h2 className="text-lg font-semibold text-stone-800">拆分预览</h2>
                <p className="mt-1 text-xs text-stone-500">
                  来源 {splitResult.sourceCount ?? 0} 个文件，总长度 {(splitResult.mergedLength ?? 0).toLocaleString()} 字符。
                </p>
                <div className="mt-4 space-y-3">
                  {splitResult.preview.map((item) => (
                    <article key={`${item.chapter}-${item.title}-${item.source}`} className="rounded-xl border border-stone-200 bg-stone-50/40 p-3">
                      <p className="text-sm font-semibold text-stone-800">第 {item.chapter} 章 · {item.title}</p>
                      <p className="mt-1 text-xs text-stone-500">来源文件：{item.source} · 字数 {item.length}</p>
                      <p className="mt-2 text-sm text-stone-700">{item.contentPreview}</p>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>
    </main>
  );
}