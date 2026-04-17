# Yan AI Novel

面向中文长篇小说创作的 AI 工作台。  
从设定、大纲、章节生成到审计导出，提供一条可落地、可追溯、可迁移的创作链路。

## Why This Project

很多 AI 写作工具只解决“生成一段文本”，而长篇创作真正需要的是：

- 持续迭代的结构化设定（角色、世界、事件）
- 稳定推进的章节规划与写作节奏
- 可复查的审计与修订闭环
- 可控的数据资产（本地优先，不依赖数据库）

Yan AI Novel 的目标就是把这些能力整合到一个统一工作台里。

## Highlights

- Multi-agent workflow: 设定、规划、写作、审计分层协作
- Local-first storage: 默认文件系统持久化，便于备份与迁移
- Multi-model support: DeepSeek / OpenAI-Compatible / Ollama
- Narrative tooling: 伏笔、线程、关系、因果链、情感弧线、时间线
- Import / Export / Split: 项目导入导出与多 TXT 拆书能力
- Next.js full-stack: App Router + API Routes + TypeScript

## Tech Stack

- Framework: Next.js 16 (App Router)
- Language: TypeScript
- UI: React 19 + Tailwind CSS 4 + Framer Motion
- Validation: Zod
- Model SDK: OpenAI-compatible SDK + Ollama API
- Storage: local FS adapter (cloud adapter reserved)

## Quick Start

### 1. Requirements

- Node.js 20+
- npm 10+

### 2. Install

```bash
npm install
cp .env.example .env.local
```

### 3. Run

```bash
npm run dev
```

Open:

- http://localhost:3000

### 4. Verify

```bash
npm run lint
npm test
npm run build
```

## Scripts

```bash
npm run dev            # start dev server
npm run build          # production build
npm run start          # start production server
npm run lint           # run eslint
npm test               # node:test smoke tests
npm run migrate:legacy # migrate from legacy data source
npm run cli            # run Yan CLI
npm run yan            # alias of cli
```

## Project Structure

```text
src/
  app/                 # pages and API routes
  components/          # UI components
  lib/
    providers/         # LLM providers abstraction
    server/services/   # domain services
    storage/           # storage adapters

scripts/
  yan-cli.mjs
  migrate-from-dramatica.mjs

data/books/            # local persisted workspace data
```

## Core Product Flows

### 1) Book Lifecycle

- Create book
- Configure project metadata and writing targets
- Manage setup files (characters/world/events)

### 2) Writing Pipeline

- Generate/import outline
- Generate chapter draft
- Edit and promote to final
- Run audit and rewrite

### 3) Narrative Analysis

- Hooks lifecycle (open/resolved)
- Threads status and evolution
- Graph edges (progression/foreshadow/resolution/entity-link)
- Timeline rebuild and inspection

### 4) Data Ops

- Import project JSON
- Export txt/md
- Upload multiple TXT files and split into chapters

## API Overview

Representative endpoints:

- `GET /api/health`
- `GET /api/books`, `POST /api/books`
- `GET /api/books/:bookId`, `DELETE /api/books/:bookId`
- `PUT /api/books/:bookId/config`
- `GET|PUT /api/books/:bookId/setup/:type`
- `GET|PUT /api/books/:bookId/outline`
- `POST /api/books/:bookId/chapters` (generate/manual)
- `POST /api/books/:bookId/audit/:chapter`
- `POST /api/books/:bookId/rewrite-by-analysis`
- `GET|POST /api/books/:bookId/export`
- `POST /api/books/:bookId/split-agent`

## Storage Model

No database required in v1.

Data is persisted under `data/books`:

- `_index.json`
- `_settings/model-settings.json`
- `{bookId}/state/config.json`
- `{bookId}/setup/*.json`
- `{bookId}/outline/*.json`
- `{bookId}/chapters/*.md`
- `{bookId}/audit/*.json`
- `{bookId}/timeline/events.json`

## Environment Variables

See `.env.example`.

Common keys:

- `LLM_PROVIDER` (`deepseek` / `openai-compatible` / `ollama`)
- `LLM_MODEL`
- `DEEPSEEK_BASE_URL`, `DEEPSEEK_API_KEY`, `DEEPSEEK_MODEL`
- `LLM_BASE_URL`, `LLM_API_KEY`
- `OLLAMA_BASE_URL`, `OLLAMA_MODEL`
- `DATA_ROOT`
- `CLOUD_STORAGE_ENABLED`, `CLOUD_STORAGE_ROOT`

## Documentation

- `docs/ARCHITECTURE.md`
- `docs/CONVENTIONS.md`
- `docs/PHASE_REPORT.md`
- `docs/PARITY_REPORT_DRAMATICA_FLOW.md`

## Current Status

- Stage: functional MVP with deep feature parity focus
- Verified: lint + build passing
- Data strategy: local-first, migration-friendly

## Roadmap

- Better collaboration workflows (versioned snapshots / conflict handling)
- Stronger eval and regression testing for narrative quality
- Optional task queue and async generation orchestration
- Cloud storage production adapters

## Contributing

Issues and PRs are welcome.

Recommended before PR:

1. Keep changes focused and minimal.
2. Run `npm run lint && npm test && npm run build`.
3. Add/update docs when behavior changes.

## License

This repository is currently marked as private in `package.json`.
Add a formal `LICENSE` file if you plan to open-source it.
