import Link from "next/link";
import { listBooks } from "@/lib/server/book-service";
import { BookshelfActions } from "@/components/books/bookshelf-actions";
import { BookMarked, Compass, FileText, Sparkles, BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function BooksPage() {
  const books = await listBooks();
  const totalWords = books.reduce((acc, item) => acc + (item.targetWords ?? item.targetChapters * (item.targetWordsPerChapter ?? 4000)), 0);

  // Create subtle patterns/noise for an editorial background feel
  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main
      className="relative flex min-h-full w-full flex-col bg-background px-4 py-8 pb-24 text-foreground md:px-10 md:px-10 md:py-10"
      style={{ backgroundImage: noiseBg }}
    >
      <div className="mx-auto w-full max-w-6xl space-y-8">
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.3fr_1fr]">
          <article className="relative overflow-hidden rounded-3xl border border-stone-200/70 bg-white/75 p-6 shadow-[0_16px_38px_-24px_rgba(0,0,0,0.25)] backdrop-blur-md">
            <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-stone-100/70 blur-2xl" />
            <p className="text-xs uppercase tracking-[0.24em] text-stone-500">Bookshelf Studio</p>
            <h1 className="mt-2 font-serif-cn text-3xl font-bold tracking-wide text-stone-900 md:text-4xl">把灵感变成可持续推进的长篇叙事</h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-stone-600">在这里管理作品、统一设定与章节节奏。你可以快速新建、导入、导出，或直接回到任一作品继续创作。</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-600">作品 {books.length} 部</span>
              <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-600">预估总字数 {totalWords.toLocaleString()} 字</span>
            </div>
          </article>

          <article className="rounded-3xl border border-stone-200/70 bg-white/75 p-6 shadow-[0_16px_38px_-24px_rgba(0,0,0,0.25)] backdrop-blur-md">
            <p className="text-xs uppercase tracking-[0.24em] text-stone-500">Quick Paths</p>
            <div className="mt-4 grid grid-cols-1 gap-3">
              <Link className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-800 transition hover:border-stone-300 hover:shadow-sm" href="/books/import">
                <span className="inline-flex items-center gap-2"><Compass size={15} /> 导入现有项目</span>
                <span className="text-xs text-stone-500">JSON</span>
              </Link>
              <Link className="group flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-4 py-3 text-sm font-semibold text-stone-800 transition hover:border-stone-300 hover:shadow-sm" href="/timeline">
                <span className="inline-flex items-center gap-2"><Sparkles size={15} /> 全局时间线视图</span>
                <span className="text-xs text-stone-500">Timeline</span>
              </Link>
            </div>
          </article>
        </section>

        <section>
          <BookshelfActions books={books} />
        </section>

        <section className="relative w-full">
          <div className="mb-6 flex items-end justify-between md:mb-8">
             <div className="flex flex-col gap-1">
               <h2 className="font-serif-cn text-2xl font-bold tracking-wide text-stone-900 md:text-[28px]">最近作品</h2>
               <span className="text-sm text-stone-500">按书架顺序展示，点击可继续创作与阅读</span>
             </div>
          </div>

          {books.length === 0 ? (
            <div className="flex min-h-[300px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 p-6 text-center">
              <BookMarked size={48} className="mb-4 text-stone-300" strokeWidth={1} />
              <p className="text-lg font-medium text-stone-600">暂无作品</p>
              <p className="mt-2 max-w-xs text-sm text-stone-400">你的书架还是空的。请使用上方按钮新建作品，或导入已有作品。</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {books.map((book, idx) => {
                const spines = [
                  "from-stone-200 to-stone-400",
                  "from-orange-100 to-rose-200",
                  "from-emerald-100 to-teal-200",
                  "from-sky-100 to-indigo-200",
                  "from-amber-100 to-yellow-200"
                ];
                const spineClass = spines[idx % spines.length];

                return (
                  <div
                    key={book.id}
                    className="group relative flex h-full min-h-[220px] flex-col overflow-hidden rounded-r-[18px] rounded-l-[6px] border border-stone-200/80 bg-white/75 shadow-[0_4px_20px_-8px_rgba(0,0,0,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_16px_30px_-14px_rgba(0,0,0,0.14)]"
                  >
                    <div className="absolute top-0 right-0 left-8 h-8 bg-gradient-to-b from-white/90 to-transparent z-0 pointer-events-none"></div>

                    <div className={`absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-b ${spineClass} shadow-[inset_-3px_0_6px_rgba(0,0,0,0.04),inset_2px_0_4px_rgba(255,255,255,0.3)] border-r border-black/5 z-0 pointer-events-none`}></div>
                    <div className="absolute left-8 top-0 bottom-0 w-[1px] bg-white/40 z-0 pointer-events-none"></div>

                    <div className="relative z-10 flex h-full flex-1 flex-col p-6 pb-5 pl-14">
                      <div className="mb-4 flex items-start">
                         <span className="inline-flex items-center justify-center rounded-sm bg-stone-100 px-2 py-0.5 text-[11px] font-semibold tracking-wider text-stone-600 shadow-sm border border-stone-200/50">
                           {book.genre || "小说"}
                         </span>
                      </div>

                      <h3 className="line-clamp-2 font-serif-cn text-[22px] font-bold leading-[1.3] text-stone-900">
                        {book.title}
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold text-stone-500">
                        <span className="rounded-full bg-stone-100 px-2 py-1">目标章节 {book.targetChapters}</span>
                        <span className="rounded-full bg-stone-100 px-2 py-1">每章 {book.targetWordsPerChapter ?? 4000} 字</span>
                      </div>

                      <div className="mt-auto grid grid-cols-3 gap-2 pt-6">
                        <Link
                          className="col-span-2 flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-3 py-2.5 text-[13px] font-bold tracking-wide text-white transition-all hover:bg-stone-800 hover:shadow-md active:scale-95 border border-transparent hover:border-stone-700"
                          href={`/books/${book.id}`}
                        >
                          <FileText size={13} />
                          作品简介
                        </Link>
                        <Link
                          className="flex items-center justify-center rounded-xl border border-stone-300 bg-white px-2 py-2.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100"
                          href={`/books/${book.id}/tools`}
                          title="创作增强"
                        >
                          工具
                        </Link>
                        <Link
                          className="col-span-3 flex items-center justify-center gap-2 rounded-xl bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
                          href={`/books/${book.id}/read`}
                          title="在线阅读"
                        >
                          <BookOpen size={16} strokeWidth={2} />
                          在线阅读
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
