"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Download, FolderInput, Plus, Sparkles, Trash2 } from "lucide-react";
import { createPortal } from "react-dom";

type BookItem = {
  id: string;
  title: string;
  genre: string;
  targetChapters: number;
  targetWordsPerChapter?: number;
};

type ExportFormat = "txt" | "md";

interface BookshelfActionsProps {
  books: BookItem[];
}

export function BookshelfActions({ books }: BookshelfActionsProps) {
  const router = useRouter();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAiCreateModal, setShowAiCreateModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [theme, setTheme] = useState("");
  const [genre, setGenre] = useState("玄幻");
  const [narrativePerspective, setNarrativePerspective] = useState("第三人称有限");
  const [targetWords, setTargetWords] = useState(500000);
  const [targetWordsPerChapter, setTargetWordsPerChapter] = useState(4000);
  const [createLoading, setCreateLoading] = useState(false);
  const [createMessage, setCreateMessage] = useState("");

  const [aiIdea, setAiIdea] = useState("");
  const [aiGenreHint, setAiGenreHint] = useState("");
  const [aiToneHint, setAiToneHint] = useState("");
  const [aiAudienceHint, setAiAudienceHint] = useState("");
  const [aiTargetWords, setAiTargetWords] = useState(500000);
  const [aiCreateLoading, setAiCreateLoading] = useState(false);
  const [aiCreateMessage, setAiCreateMessage] = useState("");

  const [selectedBookId, setSelectedBookId] = useState<string>(books[0]?.id ?? "");
  const [format, setFormat] = useState<ExportFormat>("md");
  const [exportLoading, setExportLoading] = useState(false);
  const [exportMessage, setExportMessage] = useState("");

  const [deleteBookId, setDeleteBookId] = useState<string>(books[0]?.id ?? "");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteMessage, setDeleteMessage] = useState("");

  const targetChapters = Math.max(1, Math.ceil(targetWords / Math.max(1, targetWordsPerChapter)));
  const canUsePortal = typeof document !== "undefined";

  const selectedTitle = useMemo(
    () => books.find((item) => item.id === selectedBookId)?.title ?? "",
    [books, selectedBookId],
  );

  const selectedDeleteBook = useMemo(
    () => books.find((item) => item.id === deleteBookId) ?? null,
    [books, deleteBookId],
  );

  async function onCreateBookSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreateLoading(true);
    setCreateMessage("");

    const response = await fetch("/api/books", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        synopsis,
        theme,
        genre,
        narrativePerspective,
        targetWords,
        targetWordsPerChapter,
        targetChapters,
      }),
    });

    const data = (await response.json()) as { book?: { id: string }; error?: string };
    setCreateLoading(false);

    if (!response.ok || !data.book) {
      setCreateMessage(data.error ?? "创建失败");
      return;
    }

    setShowCreateModal(false);
    setTitle("");
    setSynopsis("");
    setTheme("");
    setGenre("玄幻");
    setNarrativePerspective("第三人称有限");
    setTargetWords(500000);
    setTargetWordsPerChapter(4000);
    router.push(`/books/${data.book.id}/studio/project`);
    router.refresh();
  }

  async function onExportSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBookId) {
      setExportMessage("请选择要导出的作品");
      return;
    }

    setExportLoading(true);
    setExportMessage("");

    const response = await fetch(`/api/books/${selectedBookId}/export?format=${format}`);

    if (!response.ok) {
      let message = "导出失败";
      try {
        const payload = (await response.json()) as { error?: string };
        message = payload.error ?? message;
      } catch {
        message = "导出失败";
      }
      setExportLoading(false);
      setExportMessage(message);
      return;
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = selectedTitle ? selectedTitle.replace(/[\\/:*?"<>|]/g, "_") : "book_export";
    link.href = url;
    link.download = `${safeTitle}.${format}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setExportLoading(false);
    setShowExportModal(false);
    setExportMessage("");
  }

  async function onAiCreateSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!aiIdea.trim()) {
      setAiCreateMessage("请先输入小说核心想法");
      return;
    }

    setAiCreateLoading(true);
    setAiCreateMessage("");

    const response = await fetch("/api/books/ai-create", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        idea: aiIdea,
        genreHint: aiGenreHint,
        toneHint: aiToneHint,
        audienceHint: aiAudienceHint,
        targetWordsHint: aiTargetWords,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as { book?: { id: string }; error?: string };
    setAiCreateLoading(false);

    if (!response.ok || !data.book) {
      setAiCreateMessage(data.error ?? "AI 新建失败，请稍后重试");
      return;
    }

    setShowAiCreateModal(false);
    setAiIdea("");
    setAiGenreHint("");
    setAiToneHint("");
    setAiAudienceHint("");
    setAiTargetWords(500000);
    router.push(`/books/${data.book.id}/studio/project`);
    router.refresh();
  }

  async function onDeleteSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!deleteBookId) {
      setDeleteMessage("请选择要删除的作品");
      return;
    }
    if (!selectedDeleteBook) {
      setDeleteMessage("未找到要删除的作品");
      return;
    }
    if (deleteConfirmText.trim() !== selectedDeleteBook.title) {
      setDeleteMessage("请输入完整书名以确认删除");
      return;
    }

    setDeleteLoading(true);
    setDeleteMessage("");

    const response = await fetch(`/api/books/${deleteBookId}`, {
      method: "DELETE",
    });

    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setDeleteLoading(false);

    if (!response.ok) {
      setDeleteMessage(data.error ?? "删除失败，请稍后重试");
      return;
    }

    setShowDeleteModal(false);
    setDeleteConfirmText("");
    setDeleteMessage("");
    router.refresh();
  }

  return (
    <>
      <div className="rounded-2xl border border-stone-200/80 bg-white/75 p-5 shadow-[0_10px_30px_-16px_rgba(0,0,0,0.15)] backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-stone-800"
            onClick={() => {
              setCreateMessage("");
              setShowCreateModal(true);
            }}
            type="button"
          >
            <Plus size={16} />
            新建小说
          </button>

          <button
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-100"
            onClick={() => {
              setAiCreateMessage("");
              setShowAiCreateModal(true);
            }}
            type="button"
          >
            <Sparkles size={16} />
            AI 新增小说
          </button>

          <Link
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50"
            href="/books/import"
          >
            <FolderInput size={16} />
            导入作品
          </Link>

          <button
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:border-stone-400 hover:bg-stone-50"
            onClick={() => {
              setExportMessage("");
              setSelectedBookId(books[0]?.id ?? "");
              setShowExportModal(true);
            }}
            type="button"
          >
            <Download size={16} />
            导出作品
          </button>

          <button
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:border-red-300 hover:bg-red-100"
            onClick={() => {
              setDeleteBookId(books[0]?.id ?? "");
              setDeleteConfirmText("");
              setDeleteMessage("");
              setShowDeleteModal(true);
            }}
            type="button"
          >
            <Trash2 size={16} />
            删除作品
          </button>
        </div>
      </div>

      {canUsePortal && showCreateModal
        ? createPortal(
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <button
            aria-label="关闭弹窗"
            className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px]"
            onClick={() => setShowCreateModal(false)}
            type="button"
          />
          <div className="relative w-full max-w-3xl rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-2xl backdrop-blur-md">
            <h3 className="font-serif-cn text-2xl font-semibold text-stone-900">新建小说</h3>
            <p className="mt-1 text-sm text-stone-500">填写基础信息，完成后将直接进入工作台。</p>

            <form className="mt-6 grid gap-4" onSubmit={onCreateBookSubmit}>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">书名</span>
                <input
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="例如：迷雾深处的灯塔"
                  required
                  value={title}
                />
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">小说简介</span>
                <textarea
                  className="min-h-24 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setSynopsis(event.target.value)}
                  placeholder="简要描述核心冲突、主线目标与世界背景"
                  value={synopsis}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">小说主题</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setTheme(event.target.value)}
                    placeholder="例如：命运与选择"
                    value={theme}
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">题材</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setGenre(event.target.value)}
                    required
                    value={genre}
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">叙事视角</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setNarrativePerspective(event.target.value)}
                    placeholder="第一人称 / 第三人称有限"
                    value={narrativePerspective}
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">目标总字数</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    min={1}
                    max={50000000}
                    onChange={(event) => setTargetWords(Number(event.target.value) || 0)}
                    required
                    type="number"
                    value={targetWords}
                  />
                </label>

                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">每章目标字数</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    max={100000}
                    min={300}
                    onChange={(event) => setTargetWordsPerChapter(Number(event.target.value))}
                    required
                    type="number"
                    value={targetWordsPerChapter}
                  />
                </label>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600">
                自动计算目标章节：
                <span className="ml-2 font-semibold text-stone-900">{targetChapters} 章</span>
              </div>

              {createMessage ? <p className="text-sm text-red-600">{createMessage}</p> : null}

              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  onClick={() => setShowCreateModal(false)}
                  type="button"
                >
                  取消
                </button>
                <button
                  className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={createLoading}
                  type="submit"
                >
                  {createLoading ? "创建中..." : "创建并进入"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )
        : null}

      {canUsePortal && showAiCreateModal
        ? createPortal(
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <button
            aria-label="关闭弹窗"
            className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px]"
            onClick={() => setShowAiCreateModal(false)}
            type="button"
          />
          <div className="relative w-full max-w-3xl rounded-2xl border border-emerald-200/60 bg-white/70 p-6 shadow-2xl backdrop-blur-md">
            <h3 className="font-serif-cn text-2xl font-semibold text-stone-900">AI 新增小说</h3>
            <p className="mt-1 text-sm text-stone-500">输入一个创意，系统会自动生成项目配置、角色/世界/事件设定与初始大纲。</p>

            <form className="mt-6 grid gap-4" onSubmit={onAiCreateSubmit}>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">核心想法</span>
                <textarea
                  className="min-h-28 rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setAiIdea(event.target.value)}
                  placeholder="例如：一个失去记忆的缉妖人，在不断复现的案发现场中寻找自己真实身份"
                  required
                  value={aiIdea}
                />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">题材偏好</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setAiGenreHint(event.target.value)}
                    placeholder="悬疑 / 奇幻 / 都市..."
                    value={aiGenreHint}
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">风格偏好</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setAiToneHint(event.target.value)}
                    placeholder="冷峻 / 诗性 / 爽感..."
                    value={aiToneHint}
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">目标读者</span>
                  <input
                    className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                    onChange={(event) => setAiAudienceHint(event.target.value)}
                    placeholder="例如：男频成长向"
                    value={aiAudienceHint}
                  />
                </label>
              </div>

              <label className="grid gap-2 md:max-w-xs">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">目标总字数（建议）</span>
                <input
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  max={3000000}
                  min={50000}
                  onChange={(event) => setAiTargetWords(Number(event.target.value) || 500000)}
                  type="number"
                  value={aiTargetWords}
                />
              </label>

              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-900">
                不确定字段怎么写？可先打开顶部教程查看字典字段说明，再回到这里填写。AI 会基于你的输入自动补足缺失信息。
              </p>

              {aiCreateMessage ? <p className="text-sm text-red-600">{aiCreateMessage}</p> : null}

              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  onClick={() => setShowAiCreateModal(false)}
                  type="button"
                >
                  取消
                </button>
                <button
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={aiCreateLoading}
                  type="submit"
                >
                  {aiCreateLoading ? "AI 创建中..." : "开始 AI 创建"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )
        : null}

      {canUsePortal && showExportModal
        ? createPortal(
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <button
            aria-label="关闭弹窗"
            className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px]"
            onClick={() => setShowExportModal(false)}
            type="button"
          />
          <div className="relative w-full max-w-xl rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-2xl backdrop-blur-md">
            <h3 className="font-serif-cn text-2xl font-semibold text-stone-900">导出作品</h3>
            <p className="mt-1 text-sm text-stone-500">选择作品并下载导出文件。</p>

            <form className="mt-6 grid gap-4" onSubmit={onExportSubmit}>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">选择作品</span>
                <select
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setSelectedBookId(event.target.value)}
                  required
                  value={selectedBookId}
                >
                  {books.length === 0 ? <option value="">暂无可导出项目</option> : null}
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">导出格式</span>
                <select
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setFormat(event.target.value as ExportFormat)}
                  value={format}
                >
                  <option value="md">Markdown (.md)</option>
                  <option value="txt">Text (.txt)</option>
                </select>
              </label>

              {exportMessage ? <p className="text-sm text-red-600">{exportMessage}</p> : null}

              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  onClick={() => setShowExportModal(false)}
                  type="button"
                >
                  取消
                </button>
                <button
                  className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={exportLoading || books.length === 0}
                  type="submit"
                >
                  {exportLoading ? "导出中..." : "下载导出"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )
        : null}

      {canUsePortal && showDeleteModal
        ? createPortal(
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <button
            aria-label="关闭弹窗"
            className="absolute inset-0 bg-black/55 backdrop-blur-[1.5px]"
            onClick={() => setShowDeleteModal(false)}
            type="button"
          />
          <div className="relative w-full max-w-xl rounded-2xl border border-red-200/60 bg-white/70 p-6 shadow-2xl backdrop-blur-md">
            <h3 className="flex items-center gap-2 font-serif-cn text-2xl font-semibold text-stone-900">
              <AlertTriangle className="text-red-600" size={22} />
              删除小说
            </h3>
            <p className="mt-1 text-sm text-stone-500">这是不可逆操作，将删除该作品的全部内容与配置文件。</p>

            <form className="mt-6 grid gap-4" onSubmit={onDeleteSubmit}>
              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">选择作品</span>
                <select
                  className="rounded-xl border border-stone-300 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-stone-500"
                  onChange={(event) => setDeleteBookId(event.target.value)}
                  required
                  value={deleteBookId}
                >
                  {books.length === 0 ? <option value="">暂无可删除项目</option> : null}
                  {books.map((book) => (
                    <option key={book.id} value={book.id}>
                      {book.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-stone-500">输入书名确认删除</span>
                <input
                  className="rounded-xl border border-red-200 bg-white px-4 py-3 text-sm text-stone-900 outline-none transition focus:border-red-400"
                  onChange={(event) => setDeleteConfirmText(event.target.value)}
                  placeholder={selectedDeleteBook?.title ?? "请输入完整书名"}
                  value={deleteConfirmText}
                />
              </label>

              {deleteMessage ? <p className="text-sm text-red-600">{deleteMessage}</p> : null}

              <div className="mt-2 flex items-center justify-end gap-3">
                <button
                  className="rounded-xl border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-100"
                  onClick={() => setShowDeleteModal(false)}
                  type="button"
                >
                  取消
                </button>
                <button
                  className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={deleteLoading || books.length === 0}
                  type="submit"
                >
                  {deleteLoading ? "删除中..." : "确认删除"}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  );
}