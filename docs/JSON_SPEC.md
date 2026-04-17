# Yan-ai-novel JSON 文件规范（v1.0）

本规范用于统一项目内所有核心 JSON 数据结构，目标是：

- 结构稳定：便于接口与 UI 长期演进。
- 写作友好：字段名直接对应小说创作语义。
- 单一规范：全链路统一使用同一字段与版本。

## 通用规则

1. 所有 JSON 文件必须使用 UTF-8 编码。
2. 顶层对象优先使用固定字段名，不使用动态键承载主数据。
3. 数组元素统一为对象，不混用字符串与对象。
4. 布尔与数字字段保持原始类型，不使用字符串替代。
5. 展示层可换行/格式化，但不得修改原始存储语义。

## 书籍目录结构

- `data/books/_index.json`：书籍索引
- `data/books/{bookId}/state/config.json`：书籍配置
- `data/books/{bookId}/setup/characters.json`：角色设定
- `data/books/{bookId}/setup/world.json`：世界设定
- `data/books/{bookId}/setup/events.json`：事件库
- `data/books/{bookId}/outline/chapters.json`：章节大纲
- `data/books/{bookId}/timeline/events.json`：时间线事件

## 1) `_index.json` 规范

元素结构：

- `id: string`
- `title: string`
- `genre: string`
- `targetChapters: number`
- `targetWordsPerChapter: number`

## 2) `state/config.json` 规范

- `id: string`
- `title: string`
- `genre: string`
- `targetChapters: number`
- `targetWordsPerChapter: number`
- `synopsis: string`
- `protagonistId: string`
- `styleGuide: string`
- `customForbiddenWords: string[]`
- `status: string`
- `createdAt: string (ISO8601)`

## 3) `setup/characters.json` 规范

顶层：

- `version: "1.0"`
- `characters: Character[]`

`Character`：

- `id: string`
- `name: string`
- `role: string`
- `archetype: string`
- `profile: string`
- `background: string`
- `appearance: string`
- `ability: string`
- `want: string`
- `need: string`
- `fatalFlaw: string`
- `fear: string`
- `secret: string`
- `innerConflict: string`
- `arcType: string`
- `speechStyle: string`
- `tags: string[]`
- `motivation.drivingBelief: string`
- `motivation.triggerLine: string`
- `worldview.power: string`
- `worldview.trust: string`
- `worldview.coping: string`
- `behaviorRules: string[]`
- `forbiddenActions: string[]`
- `plotFunctions: string[]`
- `relationships: Array<{ targetId: string; type: string; status: string; tension: number; trust: number; note: string; sceneHook: string }>`


## 4) `setup/world.json` 规范

顶层：

- `version: "1.0"`
- `world: WorldMeta`
- `locations: Location[]`
- `factions: Faction[]`
- `world_rules: WorldRule[]`

`WorldMeta`：

- `premise: string`
- `theme: string`
- `tone: string`
- `era: string`
- `coreConflict: string`
- `taboos: string[]`

`Location`：

- `id: string`
- `name: string`
- `description: string`
- `atmosphere: string`
- `dramaticPotential: string`
- `connections: string[]`
- `faction: string`

`Faction`：

- `id: string`
- `name: string`
- `description: string`
- `coreInterest: string`
- `fear: string`
- `resources: string[]`
- `relations: Record<string, number>`

`WorldRule`：

- `id: string`
- `rule: string`
- `description: string`
- `consequence: string`
- `isHard: boolean`

## 5) `setup/events.json` 规范

顶层：

- `version: "1.0"`
- `seedEventId: string`
- `events: StoryEvent[]`

`StoryEvent`：

- `id: string`
- `name: string`
- `type: string`
- `summary: string`
- `preconditions: string[]`
- `effects: string[]`
- `triggers: string[]`
- `stakes: string`
- `suggestedAct: number`
- `suggestedFunction: string`
- `povHint: string`
