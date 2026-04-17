"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, BookText, Clock3, FolderCog, Library, Monitor, Moon, Settings, Sparkles, Sun, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { ComponentType } from "react";
import { useEffect, useMemo, useSyncExternalStore, useState } from "react";

const MODULES: Array<{ key: string; name: string }> = [
  { key: "project", name: "项目设定" },
  { key: "characters", name: "角色设定" },
  { key: "world", name: "世界设定" },
  { key: "outline", name: "叙事规划" },
  { key: "writing", name: "内容生成" },
  { key: "audit", name: "审校改写" },
];

const navItems = [
  { name: "我的书架", href: "/books", icon: Library },
  { name: "导入导出与拆书", href: "/books/import", icon: FolderCog },
  { name: "全局时间线", href: "/timeline", icon: Clock3 },
  { name: "教程", href: "/tutorial", icon: BookText },
  { name: "系统设置", href: "/settings", icon: Settings },
];

type ThemeMode = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "yan-ui-theme";
const THEME_CHANGE_EVENT = "yan-theme-change";

function readThemeMode(): ThemeMode {
  if (typeof window === "undefined") {
    return "system";
  }
  const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
  return raw === "light" || raw === "dark" || raw === "system" ? raw : "system";
}

function subscribeThemeMode(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handler = () => onStoreChange();
  window.addEventListener("storage", handler);
  window.addEventListener(THEME_CHANGE_EVENT, handler);

  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(THEME_CHANGE_EVENT, handler);
  };
}

const TOOL_SECTIONS = [
  { key: "creative", name: "创意与风格" },
  { key: "analysis", name: "分析与重写" },
  { key: "world", name: "设定与资产" },
] as const;

type AppSidebarProps = {
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

type BookNavItem = { id: string; title: string };

export function AppSidebar({ mobileOpen, onCloseMobile }: AppSidebarProps) {
  const pathname = usePathname();

  const bookMatch = pathname.match(/\/books\/([^/]+)/);
  const bookId = bookMatch ? bookMatch[1] : null;
  const [bookTitle, setBookTitle] = useState("当前小说");
  const [recentBooks, setRecentBooks] = useState<BookNavItem[]>([]);
  const themeMode = useSyncExternalStore(subscribeThemeMode, readThemeMode, () => "system");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/books");
        const data = (await response.json().catch(() => ({}))) as {
          books?: Array<{ id?: string; title?: string }>;
        };
        if (!cancelled && response.ok) {
          const items = (data.books ?? [])
            .filter((item): item is { id: string; title?: string } => typeof item.id === "string")
            .slice(0, 6)
            .map((item) => ({ id: item.id, title: item.title?.trim() || `小说 ${item.id.slice(0, 8)}` }));
          setRecentBooks(items);
        }
      } catch {
        if (!cancelled) {
          setRecentBooks([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!bookId) {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch(`/api/books/${bookId}`);
        const data = (await response.json().catch(() => ({}))) as { book?: { title?: string } };
        if (!cancelled && response.ok) {
          setBookTitle(data.book?.title?.trim() || `小说 ${bookId.slice(0, 8)}`);
        }
      } catch {
        if (!cancelled) {
          setBookTitle(`小说 ${bookId.slice(0, 8)}`);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [bookId]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", themeMode);
  }, [themeMode]);

  function changeThemeMode(mode: ThemeMode) {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }

  const currentModule = useMemo(() => {
    const matched = MODULES.find((item) => pathname === `/books/${bookId}/studio/${item.key}`);
    return matched?.name ?? "创作页";
  }, [bookId, pathname]);

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-stone-950/35 transition-opacity duration-200 lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onCloseMobile}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[290px] shrink-0 flex-col overflow-y-auto border-r border-stone-200/60 bg-surface pt-6 pb-6 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.06)] backdrop-blur-xl transition-transform duration-300 lg:static lg:w-[300px] lg:translate-x-0 lg:pt-8 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
      <button
        type="button"
        onClick={onCloseMobile}
        className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-full border border-stone-300 bg-white text-stone-700 lg:hidden"
        aria-label="关闭导航"
      >
        <X size={16} />
      </button>
      <div className="px-8 pb-10 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-900 text-white shadow-md shadow-stone-900/20">
          <BookOpen className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex flex-col">
          <span className="font-serif-cn text-[17px] font-semibold leading-tight tracking-wide text-stone-900">
            言
          </span>
          <span className="text-[10px] uppercase font-bold tracking-widest text-stone-400">
            Yan AI
          </span>
        </div>
      </div>

      <nav className="w-full px-4 flex flex-col gap-1.5">
        {navItems.map((item) => {
          const isBooksBase = item.href === "/books";
          const isActive = isBooksBase
            ? pathname === "/books"
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`group relative flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-300 ${
                isActive ? "text-stone-900" : "text-stone-500 hover:text-stone-900 hover:bg-stone-100/50"
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-bg"
                  className="absolute inset-0 rounded-xl border border-stone-100 bg-white shadow-[0_2px_12px_-2px_rgba(0,0,0,0.05),0_1px_4px_-1px_rgba(0,0,0,0.02)]"
                  initial={false}
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-indicator"
                  className="absolute left-0 top-[20%] bottom-[20%] w-[3px] rounded-r-full bg-stone-900"
                  initial={false}
                  transition={{ type: "spring", stiffness: 350, damping: 30 }}
                />
              )}
              <item.icon className={`relative z-10 h-[18px] w-[18px] ${isActive ? "stroke-2" : "stroke-[1.5px] group-hover:scale-105"}`} />
              <span className="relative z-10 flex-1 tracking-wide">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {!bookId ? (
        <section className="mt-4 px-4">
          <article className="rounded-2xl border border-stone-200/70 bg-white/75 p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">最近小说</p>
            {recentBooks.length > 0 ? (
              <>
                <div className="mt-2 space-y-1.5">
                  {recentBooks.map((book) => (
                    <SidebarSubLink
                      key={book.id}
                      active={pathname.startsWith(`/books/${book.id}`)}
                      href={`/books/${book.id}`}
                      icon={BookOpen}
                      label={book.title}
                      onNavigate={onCloseMobile}
                    />
                  ))}
                </div>
              </>
            ) : <p className="mt-2 text-xs text-stone-500">还没有最近记录，先创建或导入一本书。</p>}
          </article>
        </section>
      ) : null}

      {bookId ? (
        <AnimatePresence initial={false}>
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 px-4"
          >
            <article className="rounded-2xl border border-stone-200/70 bg-white/75 p-4 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-500">当前小说</p>
              <h3 className="mt-2 line-clamp-2 font-serif-cn text-base font-bold text-stone-900">{bookTitle}</h3>
              <p className="mt-1 text-xs text-stone-500">当前模块：{currentModule}</p>

              <div className="mt-3 space-y-1.5 border-t border-stone-200 pt-3">
                <SidebarSubLink active={pathname === `/books/${bookId}`} href={`/books/${bookId}`} icon={BookText} label="作品简介" onNavigate={onCloseMobile} />
                <SidebarSubLink active={pathname.startsWith(`/books/${bookId}/read`)} href={`/books/${bookId}/read`} icon={BookOpen} label="在线阅读" onNavigate={onCloseMobile} />
                {MODULES.map((module) => (
                  <SidebarSubLink
                    key={module.key}
                    active={pathname === `/books/${bookId}/studio/${module.key}`}
                    href={`/books/${bookId}/studio/${module.key}`}
                    icon={BookOpen}
                    label={module.name}
                    onNavigate={onCloseMobile}
                  />
                ))}
              </div>

              <div className="mt-4 border-t border-stone-200 pt-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-stone-500">创作增强中心</p>
                <div className="mt-2 space-y-1.5">
                  {TOOL_SECTIONS.map((section) => (
                    <SidebarSubLink
                      key={section.key}
                      active={pathname === `/books/${bookId}/tools/${section.key}`}
                      href={`/books/${bookId}/tools/${section.key}`}
                      icon={Sparkles}
                      label={section.name}
                      onNavigate={onCloseMobile}
                    />
                  ))}
                </div>
              </div>
            </article>
          </motion.section>
        </AnimatePresence>
      ) : null}

      <div className="relative mt-auto px-6 pt-6">
        <div className="rounded-xl border border-stone-200/50 bg-white/70 p-4">
          <p className="text-xs font-semibold text-stone-800">主题模式</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <ThemeModeButton active={themeMode === "light"} icon={Sun} label="白天" onClick={() => changeThemeMode("light")} />
            <ThemeModeButton active={themeMode === "dark"} icon={Moon} label="夜晚" onClick={() => changeThemeMode("dark")} />
            <ThemeModeButton active={themeMode === "system"} icon={Monitor} label="系统" onClick={() => changeThemeMode("system")} />
          </div>
        </div>
      </div>
    </aside>
    </>
  );
}

function SidebarSubLink({
  href,
  label,
  active,
  icon: Icon,
  onNavigate,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: ComponentType<{ className?: string; size?: number }>;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[12px] font-medium transition ${
        active
          ? "bg-stone-900 text-white"
          : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"
      }`}
    >
      <Icon size={14} className="shrink-0" />
      <span className="line-clamp-1">{label}</span>
    </Link>
  );
}

function ThemeModeButton({
  active,
  label,
  icon: Icon,
  onClick,
}: {
  active: boolean;
  label: string;
  icon: ComponentType<{ size?: number }>;
  onClick: () => void;
}) {
  return (
    <button
      className={`flex items-center justify-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold transition ${
        active
          ? "bg-stone-900 text-white"
          : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
      }`}
      onClick={onClick}
      type="button"
    >
      <Icon size={13} />
      {label}
    </button>
  );
}
