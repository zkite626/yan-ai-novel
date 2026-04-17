import Link from "next/link";
import { notFound } from "next/navigation";

import { getBook } from "@/lib/server/book-service";
import { getChapter, listChapters } from "@/lib/server/services/chapter-service";

export const dynamic = "force-dynamic";

export default async function BookReadChapterPage({
  params,
}: {
  params: Promise<{ bookId: string; chapter: string }>;
}) {
  const { bookId, chapter } = await params;
  const chapterNumber = Number(chapter);

  if (!Number.isInteger(chapterNumber) || chapterNumber <= 0) {
    notFound();
  }

  const [book, chapterData, chapterList] = await Promise.all([
    getBook(bookId),
    getChapter(bookId, chapterNumber),
    listChapters(bookId),
  ]);

  if (!chapterData) {
    notFound();
  }

  const sorted = [...chapterList].sort((a, b) => a.chapter - b.chapter);
  const index = sorted.findIndex((item) => item.chapter === chapterNumber);
  const prev = index > 0 ? sorted[index - 1] : null;
  const next = index >= 0 && index < sorted.length - 1 ? sorted[index + 1] : null;

  return (
    <main className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground md:px-10 md:px-10 bg-background">
      <div className="mx-auto w-full max-w-4xl space-y-5">
        <header className="rounded-2xl border border-stone-200/70 bg-white/75 p-5 shadow-sm backdrop-blur-md">
          <p className="text-xs uppercase tracking-[0.2em] text-stone-500">章节阅读</p>
          <h1 className="mt-2 font-serif-cn text-2xl font-bold text-stone-900">{book?.title ?? "作品"} · 第 {chapterNumber} 章</h1>
          <p className="mt-1 text-sm text-stone-500">{chapterData.title}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50" href={`/books/${bookId}/read`}>
              返回目录
            </Link>
            {prev ? (
              <Link className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50" href={`/books/${bookId}/read/${prev.chapter}`}>
                上一章
              </Link>
            ) : null}
            {next ? (
              <Link className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50" href={`/books/${bookId}/read/${next.chapter}`}>
                下一章
              </Link>
            ) : null}
          </div>
        </header>

        <article className="rounded-2xl border border-stone-200/70 bg-white p-6 leading-8 text-stone-800 shadow-sm">
          <div className="whitespace-pre-wrap text-[16px]">{chapterData.content}</div>
        </article>
      </div>
    </main>
  );
}
