# Yan-ai-novel 架构说明（v1.0.0）

## 1. 架构目标

Yan-ai-novel 采用 Next.js 全栈架构，目标是为长篇小说创作提供：

- 可落地执行的流程化写作能力
- 可追溯、可导出、可迁移的数据管理能力
- 可替换模型提供商的统一调用边界
- 无数据库依赖的低维护成本部署模式

## 2. 技术基线

- 前端与服务端框架：Next.js App Router
- 语言：TypeScript
- 数据持久化：本地文件系统（默认）
- 数据库：v1.0.0 不引入数据库
- 默认模型：DeepSeek（deepseek-chat）
- 可选模型：OpenAI-Compatible、Ollama

## 3. 分层设计

### 3.1 表现层

目录：src/app、src/components

职责：

- 提供工作台、时间线、设置等页面
- 承载模块化多Agent创作交互
- 向 API 层发起操作请求

### 3.2 接口层

目录：src/app/api

职责：

- 暴露 REST 接口
- 执行请求校验与参数归一化
- 调用领域层服务并返回统一响应

### 3.3 领域服务层

目录：src/lib/server

职责：

- 书籍生命周期管理
- 设定、大纲、章节、审计、时间线、导出等核心业务
- 叙事增强能力（线程、伏笔、因果链、情感弧线）

### 3.4 模型提供层

目录：src/lib/providers

职责：

- 抽象统一 Provider 接口
- 对接 DeepSeek、OpenAI-Compatible、Ollama
- 屏蔽不同厂商调用差异

### 3.5 存储适配层

目录：src/lib/storage

职责：

- 提供统一读写接口
- 默认本地适配器
- 预留云对象存储适配能力

## 4. 核心数据路径

- data/books/_index.json：书籍索引
- data/books/_settings/model-settings.json：模型配置
- data/books/{bookId}/state/config.json：书籍配置
- data/books/{bookId}/setup/*.json：角色/世界/事件设定
- data/books/{bookId}/outline/*.json：大纲与细纲
- data/books/{bookId}/chapters/*.md：章节草稿与定稿
- data/books/{bookId}/audit/*.json：审计结果
- data/books/{bookId}/timeline/events.json：时间线事件

## 5. 运行链路（简版）

1. 页面层触发 API 请求
2. API 层做校验与参数映射
3. 领域层编排模型调用与数据读写
4. Provider 层执行模型生成
5. 存储层落盘并返回结果

## 6. 可扩展点

- CloudBlobStorageAdapter 可替换为真实对象存储实现
- 可在领域层新增流式编排与任务队列能力
- 可追加更细粒度审计规则与质量评分器
