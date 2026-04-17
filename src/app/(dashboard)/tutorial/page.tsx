import { BookText, Compass, Lightbulb, ListChecks } from "lucide-react";

const setupDictionary = [
  {
    section: "project（项目）",
    items: [
      { key: "synopsis", desc: "小说一句话总纲。写清主角目标、阻碍力量和失败代价。" },
      { key: "styleGuide", desc: "写作风格约束。建议包含叙事视角、句式节奏、冲突密度、收束方式。" },
      { key: "targetWordsPerChapter", desc: "每章目标字数。推荐 1800~5000，过高会影响稳定性。" },
    ],
  },
  {
    section: "characters（角色）",
    items: [
      { key: "want / need", desc: "want 是外在目标，need 是内在成长需求，二者冲突越强越好写。" },
      { key: "fatalFlaw", desc: "角色致命缺陷，最好能直接触发剧情灾难。" },
      { key: "relationships", desc: "角色关系数组，至少写清 targetId、type、status 与 tension。" },
    ],
  },
  {
    section: "world（世界观）",
    items: [
      { key: "world", desc: "元设定字典，建议先写 premise/theme/tone/coreConflict。" },
      { key: "locations", desc: "地点数组。每个地点至少写 name、description、dramaticPotential。" },
      { key: "world_rules", desc: "世界规则，建议包含 rule、consequence，避免无代价超能力。" },
    ],
  },
  {
    section: "events（事件）",
    items: [
      { key: "events", desc: "关键事件数组。建议每条都写 stakes 与 triggers。" },
      { key: "seedEventId", desc: "故事导火索事件 ID。通常选第一个真正改变主角处境的事件。" },
    ],
  },
];

const quickFlow = [
  "先在书架创建项目（可选：AI 新增小说）",
  "进入工作台第 1 步，补全 synopsis 与 styleGuide",
  "在角色与世界设定中优先写核心冲突相关字段",
  "用叙事规划生成大纲，再逐章写作并审计",
  "每次大改都先保存 JSON，再进行 AI 续写",
];

export default function TutorialPage() {
  return (
    <main className="min-h-full bg-background px-4 py-8 pb-24 text-foreground md:px-10">
      <div className="mx-auto w-full max-w-5xl">
        <section className="rounded-3xl border border-stone-200 bg-white/85 p-7 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-stone-900 text-white">
              <BookText size={20} />
            </div>
            <div>
              <h1 className="font-serif-cn text-3xl font-bold">YAN 创作教程</h1>
              <p className="mt-1 text-sm text-stone-600">重点讲清字段字典怎么填，避免空设定和无效 JSON。</p>
            </div>
          </div>
        </section>

        <section className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="mb-3 flex items-center gap-2 text-stone-800">
              <Compass size={16} />
              <h2 className="text-base font-semibold">新手快速流程</h2>
            </div>
            <ol className="space-y-2 text-sm text-stone-700">
              {quickFlow.map((item, index) => (
                <li key={item} className="flex gap-2">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </article>

          <article className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5">
            <div className="mb-3 flex items-center gap-2 text-amber-900">
              <Lightbulb size={16} />
              <h2 className="text-base font-semibold">填写原则</h2>
            </div>
            <ul className="space-y-2 text-sm text-amber-900">
              <li>先填冲突，再填细节：目标、阻碍、代价优先于华丽设定。</li>
              <li>对象字段尽量结构化：不要把整段说明塞进单一字符串字段。</li>
              <li>AI 生成后必须人工校准：尤其是角色关系与世界规则的一致性。</li>
              <li>表单不够用时切换 JSON 模式，保存前先检查格式合法。</li>
            </ul>
          </article>
        </section>

        <section className="mt-6 rounded-2xl border border-stone-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2 text-stone-800">
            <ListChecks size={16} />
            <h2 className="text-base font-semibold">字段字典说明</h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {setupDictionary.map((group) => (
              <article key={group.section} className="rounded-xl border border-stone-200 bg-stone-50/60 p-4">
                <h3 className="text-sm font-semibold text-stone-900">{group.section}</h3>
                <ul className="mt-3 space-y-2 text-sm text-stone-700">
                  {group.items.map((item) => (
                    <li key={`${group.section}-${item.key}`}>
                      <span className="font-semibold text-stone-900">{item.key}：</span>
                      <span>{item.desc}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}