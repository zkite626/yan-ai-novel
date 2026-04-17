"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, Settings } from "lucide-react";
import { useEffect, useState } from "react";

type BooksStatsResponse = {
  books?: Array<{ targetChapters?: number; targetWordsPerChapter?: number }>;
};

function BookshelfStats() {
  const [stats, setStats] = useState({ active: 0, completed: 0, words: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/books')
      .then(res => res.json() as Promise<BooksStatsResponse>)
      .then(data => {
        const books = data.books || [];
        // Estimate total target words from per-book chapter and word settings.
        const totalWords = books.reduce(
          (acc, book) => acc + ((book.targetChapters || 0) * (book.targetWordsPerChapter || 4000)),
          0,
        );
        setStats({ active: books.length, completed: 0, words: totalWords });
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const formatWordCount = (count: number): string => {
    if (count < 1000) return count.toString();
    if (count < 10000) return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
    if (count < 1000000) return (count / 10000).toFixed(1).replace(/\.0$/, '') + 'W';
    return (count / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  };

  if (loading) return <div className="h-10 w-32 animate-pulse rounded-full bg-stone-200/50" />;

  return (
    <div className="flex items-center gap-3 mr-2">
      {[
        { label: '创作中', value: stats.active, unit: '本' },
        { label: '已完结', value: stats.completed, unit: '本' },
        { label: '总字数', value: formatWordCount(stats.words), unit: '字' },
      ].map((item, index) => (
        <div
          key={index}
          className="group relative flex min-w-[52px] cursor-default flex-col items-center justify-center rounded-[18px] px-3 py-1.5 transition-transform hover:-translate-y-[2px]"
          style={{
            boxShadow: `inset 0 0 10px rgba(255,255,255,0.8), 0 2px 6px rgba(0,0,0,0.03)`,
            backgroundColor: "rgba(255,255,255,0.7)",
            border: "1px solid rgba(231,229,228,0.8)"
          }}
        >
          <span className="mb-[2px] text-[10px] font-semibold tracking-wide text-stone-500">
            {item.label}
          </span>
          <span className="font-mono text-[14px] font-bold leading-none text-stone-800">
            {item.value}
            {item.unit && <span className="ml-[2px] text-[10px] font-medium opacity-60">{item.unit}</span>}
          </span>
        </div>
      ))}
    </div>
  );
}

export function TopBar({ onOpenSidebar }: { onOpenSidebar?: () => void }) {
  const pathname = usePathname();

  let title = "我的书架";

  if (pathname === "/settings") {
    title = "系统设置";
  } else if (pathname === "/tutorial") {
    title = "教程";
  } else if (pathname === "/books/import") {
    title = "导入导出与拆书";
  } else if (pathname === "/timeline") {
    title = "全局时间线";
  } else if (/^\/books\/[^/]+\/read(?:\/|$)/.test(pathname)) {
    title = "章节阅读";
  } else if (/^\/books\/[^/]+\/tools(?:\/|$)/.test(pathname)) {
    title = "创作增强中心";
  } else if (/^\/books\/[^/]+\/timeline(?:\/|$)/.test(pathname)) {
    title = "作品时间线";
  } else if (/^\/books\/[^/]+\/studio(?:\/|$)/.test(pathname)) {
    title = "创作工作台";
  } else if (/^\/books\/[^/]+(?:\/|$)/.test(pathname)) {
    title = "作品详情";
  }

  return (
    <header className="sticky top-0 z-30 flex h-[68px] w-full shrink-0 items-center justify-between border-b border-stone-200/60 bg-white/70 px-3 backdrop-blur-xl md:h-[74px] md:px-8">
      <div className="z-10 flex flex-1 items-center gap-2">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-700 shadow-sm lg:hidden"
          aria-label="打开导航"
        >
          <Menu size={16} />
        </button>
      </div>

      <h2 className="absolute left-[50%] top-[50%] m-0 max-w-[46%] -translate-x-[50%] -translate-y-[50%] overflow-hidden text-ellipsis whitespace-nowrap font-serif-cn text-[17px] font-bold tracking-wide text-stone-900 drop-shadow-sm md:text-[22px]">
        {title}
      </h2>
      
      <div className="z-10 flex flex-1 flex-shrink-0 items-center justify-end gap-2 md:gap-3">
        {pathname === "/books" && <div className="hidden md:block"><BookshelfStats /></div>}
        
        {pathname.includes("/books") && (
          <Link
            className="flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3 py-2 text-[12px] font-medium tracking-wide text-stone-700 shadow-sm transition hover:border-stone-900 hover:text-stone-900 hover:shadow-md active:scale-95 md:gap-2 md:px-4 md:py-[10px] md:text-[13px]"
            href="/settings"
          >
            <Settings size={14} strokeWidth={2} />
            <span className="hidden sm:inline">系统设置</span>
          </Link>
        )}
      </div>
    </header>
  );
}
