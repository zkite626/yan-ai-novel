"use client";

import Link from "next/link";

type ToolSectionKey = "creative" | "analysis" | "world" | "ops";

const toolSections: Array<{
  key: ToolSectionKey;
  name: string;
  subtitle: string;
  items: string[];
}> = [
  {
    key: "creative",
    name: "创意与风格",
    subtitle: "灵感、风格、Prompt 模板",
    items: ["灵感模式", "自定义写作风格", "Prompt 调整界面", "章节字数限制"],
  },
  {
    key: "analysis",
    name: "分析与重写",
    subtitle: "章节图谱与分析驱动重写",
    items: ["思维链与章节关系图谱", "根据分析一键重写"],
  },
  {
    key: "world",
    name: "设定与资产",
    subtitle: "世界设定资产管理（JSON_SPEC v1.0）",
    items: ["职业等级体系", "角色/派系卡片导入导出", "伏笔管理"],
  },
  {
    key: "ops",
    name: "导入导出与拆书",
    subtitle: "项目迁移与文本拆解",
    items: ["数据导入导出", "拆书功能"],
  },
];

export function BookFeatureHub({ bookId }: { bookId: string }) {
  const noiseBg = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`;
  const secondaryButtonClass = "rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50";

  return (
    <main className="relative flex min-h-full w-full flex-col bg-background px-4 py-6 pb-24 text-foreground md:px-10 md:py-8">
      <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: noiseBg }} />
      <div className="mx-auto w-full max-w-6xl min-w-0 space-y-6">
        <section className="relative rounded-2xl border border-stone-200/60 bg-white/70 p-6 shadow-sm backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-serif-cn text-3xl font-semibold">创作增强中心</h1>
              <p className="mt-1 text-sm text-stone-500">增强能力已拆为多个子页。请选择对应场景进入，不再全部塞在一个页面。</p>
            </div>
            <div className="flex items-center gap-3">
              <Link className={secondaryButtonClass} href={`/books/${bookId}/timeline`}>
                多线时间线
              </Link>
              <Link className={secondaryButtonClass} href="/books">
                返回书架
              </Link>
            </div>
          </div>
          <p className="mt-3 rounded-xl border border-stone-200/70 bg-stone-50/70 px-4 py-2 text-xs text-stone-600">
            所有增强能力均基于书本目录内 JSON 文件运作，并遵循 docs/JSON_SPEC.md（v1.0）结构。
          </p>
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {toolSections.map((section) => (
            <Link
              key={section.key}
              href={`/books/${bookId}/tools/${section.key}`}
              className="rounded-2xl border border-stone-200/60 bg-white/70 p-5 shadow-sm backdrop-blur-md transition hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md"
            >
              <p className="text-xs uppercase tracking-widest text-stone-500">{section.subtitle}</p>
              <h2 className="mt-2 text-xl font-semibold text-stone-900">{section.name}</h2>
              <ul className="mt-3 space-y-1 text-sm text-stone-600">
                {section.items.map((item) => (
                  <li key={item}>· {item}</li>
                ))}
              </ul>
              <p className="mt-4 text-sm font-medium text-stone-800">进入分组</p>
            </Link>
          ))}
        </section>
      </div>
    </main>
  );
}
