import Link from "next/link";
import { ArrowLeft, RefreshCw, GitCommit } from "lucide-react";

import { getTimeline } from "@/lib/server/services/timeline-service";

export const dynamic = "force-dynamic";

const TYPE_STYLE: Record<string, string> = {
  conflict: "bg-rose-100 text-rose-900 border-rose-200",
  emotion: "bg-orange-100 text-orange-900 border-orange-200",
  info: "bg-emerald-100 text-emerald-900 border-emerald-200",
  position: "bg-cyan-100 text-cyan-900 border-cyan-200",
  key: "bg-indigo-100 text-indigo-900 border-indigo-200",
  other: "bg-stone-100 text-stone-800 border-stone-200",
};

export default async function TimelinePage({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const events = await getTimeline(bookId);

  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;

  return (
    <main
      className="relative flex min-h-full w-full flex-col px-4 py-8 pb-24 text-foreground bg-background"
      style={{ backgroundImage: noiseBg }}
    >
      <div className="mx-auto w-full max-w-6xl relative z-10 flex flex-col gap-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
             <Link className="flex items-center justify-center p-2 rounded-full border border-stone-300 bg-white/70 shadow-sm text-stone-600 hover:text-stone-900 hover:bg-stone-50 transition" href={`/books/${bookId}/studio/audit`}>
                <ArrowLeft size={16} strokeWidth={2.5} />
             </Link>
             <div>
               <h2 className="text-xl font-medium tracking-wide">多线叙事事件记录 / Timeline</h2>
               <p className="mt-1 text-[13px] text-stone-500 font-medium">查看小说内部世界线的数据推演详情。</p>
             </div>
          </div>
          
          <div className="flex gap-3 text-[13px] font-medium tracking-wide">
            <a
              className="flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2 text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900 hover:shadow-md"
              href={`/api/books/${bookId}/timeline?rebuild=1`}
            >
              <RefreshCw size={14} />
              分析全本重构
            </a>
          </div>
        </header>

        {events.length === 0 ? (
          <section className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-stone-50/50 py-24 text-[14px] text-stone-500 font-medium">
            <GitCommit className="mb-4 text-stone-300 w-10 h-10" strokeWidth={1} />
            暂无时间线事件数据。先在创作模块生成并保存内容，再点击重构时间线。
          </section>
        ) : (
          <div className="relative mt-8">
            <div className="absolute top-0 bottom-0 left-[31px] w-[2px] bg-stone-200"></div>

            <section className="grid gap-6 pl-16 w-full">
              {events.map((event, idx) => (
                <div key={`${event.chapter}-${event.title}-${idx}`} className="relative">
                   <div className="absolute top-6 -left-[2.75rem] h-[10px] w-[10px] rounded-full ring-[4px] ring-white bg-stone-900 z-10 shadow-sm"></div>
                   <article className="rounded-2xl border border-stone-200/60 bg-white/80 p-6 shadow-[0px_4px_24px_rgba(0,0,0,0.02)] backdrop-blur-md transition hover:shadow-[0px_4px_32px_rgba(0,0,0,0.04)]">
                     <div className="flex flex-wrap items-center gap-3 text-[13px]">
                       <span className="rounded-full bg-stone-900 text-white px-3 py-1 font-semibold shadow-sm">第 {event.chapter} 章</span>
                       <span className={`rounded-full border px-3 py-1 font-bold uppercase tracking-wider text-[11px] shadow-sm ${TYPE_STYLE[event.type] ?? TYPE_STYLE.other}`}>
                         {event.type}
                       </span>
                     </div>
                     <h2 className="mt-4 text-[17px] font-semibold text-stone-900">{event.title}</h2>
                     <p className="mt-2 text-[14px] leading-relaxed text-stone-600 font-medium">{event.detail}</p>
                   </article>
                </div>
              ))}
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
