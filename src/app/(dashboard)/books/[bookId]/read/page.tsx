import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";

import { getBook } from "@/lib/server/book-service";
import { listChapters } from "@/lib/server/services/chapter-service";

export const dynamic = "force-dynamic";

export default async function BookReadIndexPage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const [book, chapters] = await Promise.all([getBook(bookId), listChapters(bookId)]);

  return (
    <main className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground md:px-10 md:px-10 bg-background">
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <section className="rounded-2xl border border-stone-200/70 bg-white/75 p-6 shadow-sm backdrop-blur-md">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">在线阅读</p>
          <h1 className="mt-2 font-serif-cn text-3xl font-bold text-stone-900">{book?.title ?? "作品"}</h1>
          <p className="mt-2 text-sm text-stone-500">按章节阅读已落盘的内容（优先显示定稿，其次草稿）。</p>
        </section>

        {chapters.length === 0 ? (
          <section className="flex min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/60 p-6 text-center">
            <BookOpen className="h-10 w-10 text-stone-300" strokeWidth={1.2} />
            <p className="mt-3 text-sm font-medium text-stone-600">暂无可阅读章节</p>
            <Link className="mt-4 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50" href={`/books/${bookId}/studio/writing`}>
              前往内容生成
            </Link>
          </section>
        ) : (
          <section className="rounded-2xl border border-stone-200/70 bg-white/80 p-5">
            <ul className="space-y-2">
              {chapters.map((chapter) => (
                <li key={chapter.chapter}>
                  <Link
                    className="flex items-center justify-between rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm transition hover:border-stone-300 hover:bg-stone-50"
                    href={`/books/${bookId}/read/${chapter.chapter}`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-full bg-stone-900 px-2.5 py-1 text-xs font-semibold text-white">第 {chapter.chapter} 章</span>
                      <span className="font-medium text-stone-800">{chapter.title}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span>{chapter.status === "final" ? "定稿" : "草稿"}</span>
                      <ChevronRight size={14} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
