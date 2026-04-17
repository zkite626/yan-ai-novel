import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpenText, FileText, Sparkles, Timer } from "lucide-react";

import { BookIntroPanel } from "@/components/books/book-intro-panel";
import { getBook } from "@/lib/server/book-service";
import { listChapters } from "@/lib/server/services/chapter-service";

export default async function BookEntryPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const [book, chapters] = await Promise.all([getBook(bookId), listChapters(bookId)]);

  if (!book) {
    notFound();
  }

  return (
    <main className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground md:px-10 md:px-10 bg-background">
      <div className="mx-auto w-full max-w-5xl space-y-6">
        <section className="rounded-2xl border border-stone-200/70 bg-white/75 p-6 shadow-sm backdrop-blur-md">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">作品简介</p>
          <h1 className="mt-2 font-serif-cn text-4xl font-bold text-stone-900">{book.title}</h1>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">题材</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{book.genre}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">主题</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{book.theme || "-"}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">叙事视角</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{book.narrativePerspective || "-"}</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">目标字数</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{book.targetWords ?? book.targetChapters * (book.targetWordsPerChapter ?? 4000)} 字</p>
            </div>
            <div className="rounded-xl border border-stone-200 bg-white p-4">
              <p className="text-xs text-stone-500">已写章节</p>
              <p className="mt-1 text-sm font-semibold text-stone-900">{chapters.length} 章</p>
            </div>
          </div>
        </section>

        <BookIntroPanel
          bookId={bookId}
          initialTitle={book.title}
          initialSynopsis={book.synopsis ?? ""}
          initialTheme={book.theme ?? ""}
          initialGenre={book.genre}
          initialNarrativePerspective={book.narrativePerspective ?? "第三人称有限"}
          initialTargetWords={book.targetWords ?? book.targetChapters * (book.targetWordsPerChapter ?? 4000)}
        />

        <section className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Link className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm" href={`/books/${bookId}/read`}>
            <BookOpenText size={18} className="text-stone-700" />
            <p className="mt-3 text-sm font-semibold text-stone-900">在线阅读</p>
            <p className="mt-1 text-xs text-stone-500">进入章节目录与逐章阅读页面</p>
          </Link>
          <Link className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm" href={`/books/${bookId}/studio/project`}>
            <Sparkles size={18} className="text-stone-700" />
            <p className="mt-3 text-sm font-semibold text-stone-900">进入创作</p>
            <p className="mt-1 text-xs text-stone-500">从项目设定开始进入多Agent工作台</p>
          </Link>
          <Link className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm" href={`/books/${bookId}/tools`}>
            <FileText size={18} className="text-stone-700" />
            <p className="mt-3 text-sm font-semibold text-stone-900">创作增强中心</p>
            <p className="mt-1 text-xs text-stone-500">分析、风格、卡片、拆书等工具集合</p>
          </Link>
          <Link className="rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm" href={`/books/${bookId}/timeline`}>
            <Timer size={18} className="text-stone-700" />
            <p className="mt-3 text-sm font-semibold text-stone-900">时间线</p>
            <p className="mt-1 text-xs text-stone-500">查看并重建事件演化链路</p>
          </Link>
        </section>
      </div>
    </main>
  );
}
