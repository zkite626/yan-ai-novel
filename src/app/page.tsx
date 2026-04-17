import Link from "next/link";
import {
  ArrowRight,
  Binary,
  BookOpenText,
  Compass,
  Feather,
  Layers,
  Sparkles,
} from "lucide-react";

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#efe9dc] px-6 py-6 text-stone-900 md:px-12">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(60,52,42,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(60,52,42,0.08) 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />
      <div className="pointer-events-none absolute -top-20 right-[-120px] h-[420px] w-[420px] rounded-full bg-[#d97439]/20 blur-[90px]" />
      <div className="pointer-events-none absolute bottom-[-120px] left-[-140px] h-[460px] w-[460px] rounded-full bg-[#347a78]/20 blur-[100px]" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between rounded-2xl border border-stone-700/20 bg-[#f8f2e8]/80 px-5 py-4 shadow-[0_8px_24px_-16px_rgba(0,0,0,0.28)] backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-stone-900 text-white">
            <BookOpenText className="h-4 w-4" strokeWidth={2.5} />
          </div>
          <p className="font-serif-cn text-[19px] font-bold tracking-wide">YAN AI NOVEL</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Link className="rounded-xl px-4 py-2 text-stone-700 transition hover:bg-stone-200/60" href="/tutorial">
            教程
          </Link>
          <Link className="rounded-xl bg-stone-900 px-4 py-2 text-white transition hover:bg-stone-800" href="/books">
            进入书架
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto mt-8 grid w-full max-w-6xl gap-5 lg:grid-cols-[1.35fr_0.9fr]">
        <article className="overflow-hidden rounded-3xl border border-stone-700/20 bg-[#f8f1e7] p-7 shadow-[0_26px_40px_-30px_rgba(0,0,0,0.5)]">
          <p className="inline-flex items-center gap-2 rounded-full border border-stone-700/30 bg-[#fff]/60 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-600">
            <Binary size={12} />
            Agent-first Writer OS
          </p>
          <h1 className="mt-5 max-w-3xl font-serif-cn text-5xl font-bold leading-[1.08] tracking-tight md:text-7xl">
            把长篇小说
            <span className="mx-2 inline-block rotate-[-1.5deg] rounded-xl bg-[#d97439] px-3 py-1 text-[#fff7ef] shadow-sm">
              当作系统
            </span>
            来创作
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-8 text-stone-700 md:text-lg">
            YAN 把“设定-叙事-写作-审校”拆成可维护流程，不再只靠一次性提示词。你的故事资产全部落地到本地文件，模型可替换，节奏可追溯。
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link className="group inline-flex items-center gap-2 rounded-2xl bg-stone-900 px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-stone-800" href="/books">
              立即开始
              <ArrowRight size={16} className="transition group-hover:translate-x-1" />
            </Link>
            <Link className="inline-flex items-center gap-2 rounded-2xl border border-stone-700/35 bg-white/60 px-6 py-3 text-sm font-semibold text-stone-700 transition hover:bg-white" href="/tutorial">
              快速上手
              <Compass size={16} />
            </Link>
          </div>
        </article>

        <article className="grid gap-4">
          <StatCard icon={Sparkles} title="多 Agent 协作" value="6 模块" desc="同一工作台串联设定与写作闭环" />
          <StatCard icon={Layers} title="可替换模型" value="3 Provider" desc="DeepSeek / OpenAI-compatible / Ollama" />
          <StatCard icon={Feather} title="本地优先存储" value="0 数据库依赖" desc="作品结构直接落地为 JSON + Markdown" />
        </article>
      </section>

      <section className="relative z-10 mx-auto mt-8 grid w-full max-w-6xl gap-5 md:grid-cols-3">
        <FeatureTile
          title="设定不会丢"
          desc="角色、世界、事件、伏笔与关系图都可持续编辑，不是一次性生成后难以维护。"
          badge="Structured JSON"
        />
        <FeatureTile
          title="写作可迭代"
          desc="从细纲到章节再到审校结果，所有改写过程有迹可循，方便反复打磨。"
          badge="Draft → Audit → Revise"
        />
        <FeatureTile
          title="工程化创作"
          desc="把小说当成系统工程：目标、约束、资产和节奏都能被管理。"
          badge="Long-form Pipeline"
        />
      </section>

      <footer className="relative z-10 mx-auto mt-12 w-full max-w-6xl pb-6 text-center text-xs font-semibold tracking-[0.15em] text-stone-500">
        YAN AI NOVEL · {new Date().getFullYear()} · WRITE WITH SYSTEM, NOT CHAOS
      </footer>
    </main>
  );
}

function StatCard({
  icon: Icon,
  title,
  value,
  desc,
}: {
  icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  title: string;
  value: string;
  desc: string;
}) {
  return (
    <article className="rounded-2xl border border-stone-700/20 bg-[#f8f2e8] p-5 shadow-[0_18px_30px_-26px_rgba(0,0,0,0.45)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-20px_rgba(0,0,0,0.35)]">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-500">{title}</p>
        <div className="rounded-md bg-stone-900 p-2 text-white">
          <Icon size={14} />
        </div>
      </div>
      <p className="font-serif-cn text-2xl font-bold text-stone-900">{value}</p>
      <p className="mt-2 text-sm leading-6 text-stone-600">{desc}</p>
    </article>
  );
}

function FeatureTile({ title, desc, badge }: { title: string; desc: string; badge: string }) {
  return (
    <article className="rounded-2xl border border-stone-700/20 bg-[#f9f4eb] p-5 transition hover:bg-[#fdf8f1]">
      <p className="inline-flex rounded-full border border-stone-700/25 bg-white/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-stone-600">
        {badge}
      </p>
      <h2 className="mt-3 font-serif-cn text-2xl font-bold text-stone-900">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-stone-700">{desc}</p>
    </article>
  );
}
