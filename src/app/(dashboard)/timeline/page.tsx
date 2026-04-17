import Link from "next/link";
import { listBooks } from "@/lib/server/book-service";
import { Clock } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function GlobalTimelineEntryPage() {
  const books = await listBooks();

  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main 
      className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground bg-background"
      style={{ backgroundImage: noiseBg }}
    >
      <div className="mx-auto w-full max-w-4xl">
        <section className="relative overflow-hidden rounded-[1.5rem] border border-stone-200 bg-white p-8 shadow-sm transition-all hover:border-stone-300 hover:shadow-md">
          {/* Subtle top glare */}
          <div className="absolute top-0 inset-x-0 h-12 bg-gradient-to-b from-stone-50/50 to-transparent pointer-events-none" />
          
          <div className="relative z-10 flex flex-col gap-8">
            {books.length === 0 ? (
              <div className="flex min-h-[200px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-stone-50 p-6 text-center">
                <Clock size={36} className="mb-3 text-stone-300" strokeWidth={1} />
                <p className="text-sm font-medium text-stone-600">暂无可追踪时间线的作品</p>
                <p className="mt-1 text-[13px] text-stone-400">请前往工作台开始创作第一本书</p>
              </div>
            ) : (
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {books.map((book) => (
                  <li key={book.id} className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-stone-200 bg-stone-50/50 p-5 transition-colors hover:bg-white hover:border-stone-300">
                    <div>
                      <p className="font-serif-cn text-lg font-bold text-stone-900 line-clamp-1">{book.title}</p>
                      <p className="mt-1 text-[12px] font-medium uppercase tracking-wider text-stone-400">{book.genre} · {book.id.slice(0,8)}</p>
                    </div>
                    <Link
                      className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-3 py-2 text-[13px] font-bold tracking-wider text-white transition-opacity hover:opacity-90"
                      href={`/books/${book.id}/timeline`}
                    >
                      <Clock size={14} />
                      检视时间线
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
