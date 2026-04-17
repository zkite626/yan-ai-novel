# Yan-ai-novel 开发约定（v1.0.0）

## 1. 目录约定

- src/app：页面与 API 路由
- src/components：复用组件
- src/lib/server：服务端业务逻辑
- src/lib/providers：模型提供商抽象与实现
- src/lib/storage：存储适配器抽象与实现
- data/books：本地持久化数据目录
- docs：架构、规范与报告文档

## 2. 命名规范

- 目录与文件：kebab-case
- 组件与类型：PascalCase
- 函数与变量：camelCase
- 常量：UPPER_SNAKE_CASE

## 3. API 设计规范

- 所有请求参数必须进行校验（zod）
- 响应结构优先保持稳定与可预测
- 资源类接口命名示例：/api/books
- 动作类接口命名示例：/api/action/write
- 兼容层允许同一接口接受 camelCase 与 snake_case 字段

## 4. 模型接入规范

- 默认 Provider：deepseek
- 默认模型：deepseek-chat
- 必须支持：
  - deepseek
  - openai-compatible
  - ollama
- 新增 Provider 时必须复用统一 LlmProvider 接口

## 5. 存储规范

- v1.0.0 不引入数据库
- 统一通过存储适配器读写
- 默认本地实现：LocalFsStorageAdapter
- 云扩展实现：CloudBlobStorageAdapter
- JSON 文件结构规范见 `docs/JSON_SPEC.md`
- 索引文件约定：
  - _index.json
  - _settings/model-settings.json

## 6. 版本管理规范

- 当前产品版本：1.0.0
- 版本号需在 package.json、锁文件与文档保持一致

## 7. 代码质量规范

- TypeScript 严格模式
- 提交前至少通过：npm run lint、npm run build
- 修改时优先最小化变更范围，避免无关重排
