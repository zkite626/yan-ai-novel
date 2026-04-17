"use client";

import { motion } from "framer-motion";

export function BrandHero() {
  return (
    <section className="mx-auto mt-12 w-full max-w-6xl">
      <motion.p
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="font-serif-cn text-sm tracking-[0.25em] text-teal-800"
      >
        AI ASSISTED LONG-FORM FICTION STUDIO
      </motion.p>

      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.08 }}
        className="mt-3 max-w-4xl text-4xl leading-tight font-semibold md:text-6xl"
      >
        把灵感变成 <span className="font-serif-cn text-teal-800">可持续推进</span> 的长篇小说
      </motion.h1>

      <motion.p
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.18 }}
        className="mt-5 max-w-2xl text-base leading-7 text-slate-700 md:text-lg"
      >
        Yan-ai-novel 以叙事结构驱动创作流程，支持章节规划、多线程时间线、审计修订闭环与多模型切换。
      </motion.p>
    </section>
  );
}
