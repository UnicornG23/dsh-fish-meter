# 方向思考：fish-meter / 存档点 × RAGFlow

> 2026-12-21。把「双向上下文仪表 + 存档点」与 RAG 结合（例如 [infiniflow/ragflow](https://github.com/infiniflow/ragflow)），做成提高 agent 工作能力和人机协同效率的东西。

## RAGFlow 是什么

- 开源 RAG 引擎 + Agent 能力；许可证 Apache-2.0。
- 核心：DeepDoc 文档理解（版面分析、OCR、表格识别）、模板分块（可视化、可人工干预）、Agentic Retrieval（多步检索、Low / Medium / High / Ultra 思考档位）、MCP 检索工具（README 提到 agent skills 插件，`.mcp.json` 连 `http://127.0.0.1:9380/api/v1/mcp`）、HTTP API / Python SDK。

## 和 fish-meter 的天然结合点

我们的方向：上下文 / token / 成本仪表 + 模型与人都能读 + 关键节点提醒「记录存档点」。RAGFlow 可以作为**存档点的长期记忆 / 检索后端**：

1. **触发**：上下文压力 / 压缩不及时 / 短任务或分段收尾 / 输出退化成极简压缩风格 → 仪表向人和模型建议「现在记录存档点」。
2. **写**：生成结构化的 checkpoint 文档（Markdown / JSON），始终先落本地可读文件；可选通过 RAGFlow API / MCP 把这份文档（连同标签）索引进项目知识库。
3. **存**：字段建议——仓库 / 工作目录、sessionId + seq 范围、时间、任务目标、当前阶段、已完成 / 未完成、关键决策与理由、约束、改动文件、未解决问题 / 风险、下一步 + 验收命令、产物引用、当时的上下文 / 花费快照、supersedes 关系。
4. **读**：新会话启动 / 压缩后 / 换任务 / 用户要接续时，通过 RAGFlow 检索相关的历史存档点与决策；DSH 已支持 MCP client，可直接接 RAGFlow MCP 工具让模型按需检索，或由插件在固定边界注入压缩后的 top-k 片段（带来源指针）。
5. **核对**：人和模型看到同一条存档点（同一来源、同一版本）；UI 可显示来源链接、时间、最后修改、后续是否被推翻；模型检索结果附带 session / seq 便于回到原文。
6. **治理**：写入前脱敏（密钥、token、个人数据）；按项目 / 用户隔离数据集；管理分块粒度与更新时间；冲突时新决策覆盖旧决策；人可修改 / 删除 / 标记过期。

## 为什么值得做

- RAG 解决「跨会话、跨天、跨压缩」的记忆可恢复性；我们的仪表解决「什么时候该记、记什么、给谁看」。两边互补，而不是重复。
- RAGFlow 的 DeepDoc / 分块可视化直接支持项目文档（PRD、设计文档、PDF），可以把「项目长期知识 + 会话存档点」放在同一检索面里。
- 对用户：不用手工翻会话；对模型：在上下文受限时也能按需召回旧决策，降低重复试错。

## 先做小的（不要一上来就上重服务）

- **MVP（不依赖 RAGFlow）**：checkpoint 写入本地 `.fish-meter/checkpoints/<date>/<session>.md`（或类似）+ 一个 `fish_meter` 工具读 / 写 / 列存档点；新会话通过系统提示指针 / 工具按需读取。这已经能验证「提醒 + 存档点」的价值。
- **MVP+**：加轻量本地检索（关键词 / BM25 / 文件索引），再考虑向量；或接 DSH 官方推荐的那类 memory MCP。
- **RAGFlow 适配器**：把 checkpoint 写入 / 检索封装成可选后端（HTTP API 或 MCP），按配置开关；不强绑。
- 评估指标：上下文节省、存档点被真实读回的次数 / 准确率、跨会话任务恢复成功率、人工修改率、每个任务花费变化。

## 风险与未解问题

- RAGFlow 是重部署（服务 / 数据库 / 解析资源），不适合所有人；保持「可选」。
- 检索召回失败 / 错误片段可能误导模型；需要来源可见、可降级回原始会话。
- 脱敏与权限、嵌入服务成本与延迟。
- 触发时机与频率：提醒太多会变噪声；哪些信号（token 压力、压缩事件、任务阶段 / 结束、输出风格退化）可信还需实验。
- 模型写 checkpoint 的格式质量：需要模板 + 校验（必填字段、可执行验证命令）；可借鉴 `compact-relay` 的九段式 / 四段式 handoff 结构。

## 参考

- RAGFlow：<https://github.com/infiniflow/ragflow>
- DSH 官方 MCP memory 指南：安装文档 `docs/user/guide/mcp-memory.md`
- dsh-freehand / dsh-agent-compact / dsh-context-guard / dsh-compact-relay（见 [LANDSCAPE.md](LANDSCAPE.md)）
