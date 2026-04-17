"use client";

import { useState } from "react";

export function BookIntroPanel({
  bookId,
  initialTitle,
  initialSynopsis,
  initialTheme,
  initialGenre,
  initialNarrativePerspective,
  initialTargetWords,
}: {
  bookId: string;
  initialTitle: string;
  initialSynopsis: string;
  initialTheme: string;
  initialGenre: string;
  initialNarrativePerspective: string;
  initialTargetWords: number;
}) {
  const [title, setTitle] = useState(initialTitle);
  const [synopsis, setSynopsis] = useState(initialSynopsis);
  const [theme, setTheme] = useState(initialTheme);
  const [genre, setGenre] = useState(initialGenre);
  const [narrativePerspective, setNarrativePerspective] = useState(initialNarrativePerspective);
  const [targetWords, setTargetWords] = useState(initialTargetWords);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  async function saveSynopsis() {
    setSaving(true);
    setMessage("");

    const response = await fetch(`/api/books/${bookId}/config`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        synopsis,
        theme,
        genre,
        narrativePerspective,
        targetWords,
      }),
    });

    const data = (await response.json().catch(() => ({}))) as { error?: string };
    setSaving(false);

    if (!response.ok) {
      setMessage(data.error ?? "简介保存失败");
      return;
    }

    setMessage("作品简介已保存");
  }

  return (
    <section className="rounded-2xl border border-stone-200/70 bg-white/75 p-6 shadow-sm backdrop-blur-md">
      <h2 className="text-lg font-semibold text-stone-900">作品简介内容</h2>
      <p className="mt-1 text-sm text-stone-500">这里维护基础信息：名称、简介、主题、类型、叙事视角与目标字数。</p>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">小说名称</span>
          <input
            className="rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 outline-none focus:border-stone-500"
            placeholder="例如：雾海灯塔"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">小说主题</span>
          <input
            className="rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 outline-none focus:border-stone-500"
            placeholder="例如：秩序与自由"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">小说类型</span>
          <input
            className="rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 outline-none focus:border-stone-500"
            placeholder="例如：玄幻 / 科幻 / 悬疑"
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">叙事视角</span>
          <input
            className="rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 outline-none focus:border-stone-500"
            placeholder="例如：第三人称有限"
            value={narrativePerspective}
            onChange={(event) => setNarrativePerspective(event.target.value)}
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">目标总字数</span>
          <input
            className="rounded-xl border border-stone-300 bg-white p-3 text-sm text-stone-900 outline-none focus:border-stone-500"
            min={1}
            type="number"
            value={targetWords}
            onChange={(event) => setTargetWords(Number(event.target.value) || 0)}
          />
        </label>
      </div>
      <textarea
        className="mt-4 min-h-40 w-full rounded-xl border border-stone-300 bg-white p-4 text-sm leading-relaxed text-stone-900 outline-none focus:border-stone-500"
        placeholder="写下这本书的世界背景、主线冲突与阅读导语。"
        value={synopsis}
        onChange={(event) => setSynopsis(event.target.value)}
      />
      <div className="mt-3 flex items-center gap-3">
        <button
          className="rounded-xl bg-stone-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
          disabled={saving}
          onClick={() => void saveSynopsis()}
          type="button"
        >
          {saving ? "保存中..." : "保存简介"}
        </button>
        {message ? <p className="text-sm text-stone-600">{message}</p> : null}
      </div>
    </section>
  );
}
