"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export function CreateBookForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [theme, setTheme] = useState("");
  const [genre, setGenre] = useState("玄幻");
  const [narrativePerspective, setNarrativePerspective] = useState("第三人称有限");
  const [targetWords, setTargetWords] = useState(500000);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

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
        targetWordsPerChapter: 4000,
        targetChapters: Math.max(1, Math.ceil(targetWords / 4000)),
      }),
    });

    const data = (await response.json()) as { book?: { id: string }; error?: string };
    setLoading(false);

    if (!response.ok || !data.book) {
      setMessage(data.error ?? "创建失败");
      return;
    }

    router.push(`/books/${data.book.id}/studio/project`);
  }

  return (
    <div className="rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
      <div className="mb-5 flex flex-col gap-1">
        <h3 className="font-serif-cn text-lg font-semibold tracking-wide text-stone-900">新构思 / New Draft</h3>
        <p className="text-[13px] text-stone-500">创建小说基础信息：名称、简介、主题、类型、叙事视角与目标字数。</p>
      </div>
      <form className="grid gap-4 md:grid-cols-6" onSubmit={onSubmit}>
        <div className="relative group">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">书名 (Title)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            placeholder="如：迷雾之城"
            required
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="relative group md:col-span-2">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">简介 (Synopsis)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            placeholder="一句话概述主线冲突"
            value={synopsis}
            onChange={(event) => setSynopsis(event.target.value)}
          />
        </div>
        <div className="relative group">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">主题 (Theme)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            placeholder="如：命运与选择"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
          />
        </div>
        <div className="relative group">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">题材 (Genre)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            placeholder="如：玄幻、赛博朋克"
            required
            value={genre}
            onChange={(event) => setGenre(event.target.value)}
          />
        </div>
        <div className="relative group">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">叙事视角 (POV)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            placeholder="第一人称 / 第三人称有限"
            required
            value={narrativePerspective}
            onChange={(event) => setNarrativePerspective(event.target.value)}
          />
        </div>
        <div className="relative group">
          <label className="absolute -top-2 left-3 inline-block bg-white px-1 text-[10px] font-bold uppercase tracking-wider text-stone-400 z-10 group-focus-within:text-stone-900">目标字数 (Words)</label>
          <input
            className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-stone-500 shadow-sm"
            min={1}
            max={50000000}
            required
            type="number"
            value={targetWords}
            onChange={(event) => setTargetWords(Number(event.target.value))}
          />
        </div>
        <button
          className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-xl bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-stone-800 disabled:opacity-60"
          disabled={loading}
          type="submit"
        >
          <span className="relative z-10">{loading ? "初始化..." : "立桩 / CREATE"}</span>
          
        </button>
        {message ? (
          <p className="col-span-1 md:col-span-4 rounded-lg bg-red-50 px-4 py-3 text-[13px] font-medium text-red-600 border border-red-100 shadow-sm">
            {message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
