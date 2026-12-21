# 记忆、临时文件与存档：官方设计对照（DSH / Codex / Claude Code）

> 调研日期：2026-12-21。问题：在「给模型看的 meter / 自管上下文」里，记忆、临时文件、会话外备份如何体现？DSH 官方、Codex、Claude Code 各自怎么做？

## 先给结论

- 三个产品都在走「**文件化的持久记忆 + 可检索 + 能扛住压缩**」，但落点不同：
  - **DSH**：机制与扩展点。append-only Session log 是唯一真相；AGENTS.md 指令文件；skills；可选 compaction；spill；plan / goal / todo；不内置长期记忆，官方给的是「接第三方 memory MCP」的指南（默认关闭）。
  - **Codex**：AGENTS.md 放必须规则 + 可选的**本地 memories**（后台生成/合并，存 `$CODEX_HOME/memories*`，默认关闭）。
  - **Claude Code**：CLAUDE.md（或 AGENTS.md）+ **默认开启的 auto memory**（按 git 仓库存 `~/.claude/projects/<project>/memory/`，`MEMORY.md` 作索引 + 按需读主题文件）+ `/rewind` 检查点。
- 三者都没有把「**每步 meter + 任务进度临时文档 + 存档点提醒 + 检索**」做成内置的一体化仪表——这正是 fish-meter 可以补的位。
- 共同经验：记忆/笔记应是可读文件；要标记来源与时间；压缩后从磁盘重新加载；给用户看/改/删的入口；不要往记忆里放密钥。

## 对照表

| 能力 | DSH 官方 | Codex | Claude Code |
|---|---|---|---|
| 项目/用户指令文件 | AGENTS.md / CLAUDE.md（`dsh-agent-instructions`；dsh-base 默认启用，每条链 65,536 字节预算），按工作目录发现、文件操作触发新层级 | AGENTS.md（自动枚举并合并注入，后目录覆盖前者） | CLAUDE.md + `.claude/rules/` + 支持 AGENTS.md；按目录层级加载 |
| 模型自动写的长期记忆 | 无内置；官方文档给三家第三方 memory MCP 默认关闭示例（Memorix / MCP Reference Memory / Engram） | Local Memories：从合格历史聊天后台生成，`/memories` 控制；存 `$CODEX_HOME/memories_v2/`（或旧 v1）；默认关闭，需 `[features] memories = true`；敏感字段脱敏；空闲后生成 | **Auto memory**（本地会话默认开）：Claude 自己写 `user` / `feedback` / `project` / `reference` 四类笔记，存 `~/.claude/projects/<project>/memory/`；`MEMORY.md` 是索引（启动加载前 200 行 / 25KB），主题文件按需读；子代理也可有自己的 auto memory |
| 压缩 | Compaction 是可插拔 seam；摘要作为 `user/message` surface replace，原始事件日志保留；`compaction/*` 是 log-only 事件 | `/responses/compact`、`/compact`，自动/后台压缩；恢复会话能加载压缩后的历史；官方提醒长线程/多次压缩可能降准确性 | 自动压缩；先清旧工具输出再总结；**CLAUDE.md 和 auto memory 从磁盘重载，压缩后仍在**；可 `/compact` 带 focus |
| 检查点/回退 | Session log 可 fork/resume；没有内置 `/rewind` 式文件快照（社区插件在做） | 会话 resume；未见内置文件级 rewind | `/rewind`：每个 prompt 开头建 checkpoint，保留最近 100 个；可恢复代码/对话、从某处总结；Bash-only 改动追不到，子代理编辑不保证恢复 |
| 进度/任务状态 | `plan`（log-only，不进模型 transcript）、goal、todo、subagent/workflow 等 | 更多靠 AGENTS.md / 项目文件；官方建议压缩前把关键要求、决定、待验证项写进项目文件 | TodoWrite + plan mode 等工具；checkpoint/rewind 是恢复不是交接 |
| 临时/溢出文件 | 大工具输出 spill 到本地文件；subagent 独立 session；session 日志 JSONL | 会话日志 + 压缩摘要；本地 memories | 会话 transcript + auto memory 文件 + checkpoint 快照 |

## DSH 官方细节

- **Session log 是唯一真相**：append-only 事件日志，resume / fork / 回放都从它派生。
- **AGENTS.md / CLAUDE.md**：`dsh-agent-instructions` 包从用户全局（`$DSH_HOME/AGENTS.md` 等）和工作目录链加载，默认预算 65,536 字节/链；文件操作发现更深目录的新文件，resume 时对账。
- **记忆**：官方没有内置 memory 子系统；`docs/user/guide/mcp-memory.md` 给 Memorix、MCP Reference Memory、Engram 三个 MCP 配置示例（默认关闭），并建议一句通用指令：「When the user asks you to remember something, call a memory write tool. When historical information may be relevant, search memory and use relevant results.」
- **Skills**：从文件系统按需加载的说明/流程（SKILL.md），不是情景记忆。
- **Compaction**：可选 capability seam；摘要用 `user/message` + surface replace，原始日志保留；另有 image-offload、tool-result pruner 等可选能力。
- **Spill**：超大工具输出落盘，可按需回查。
- 官方倾向：**机制 + 插件生态**，把具体记忆策略留给插件 / MCP。

## Codex 细节

- [官方 Memories 文档](https://learn.chatgpt.com/docs/customization/memories.md)：本地 memories 默认关闭；开启后 Codex 在会话空闲后后台生成记忆文件，跳过活跃或过短的会话、对敏感字段脱敏、额度紧张时跳过；`/memories` 控制当前 chat 是否可用/可贡献；有 `memories.generate_memories`、`memories.use_memories`、`memories.disable_on_external_context`、`memories.extract_model`、`memories.consolidation_model` 等配置。
- 存储：`$CODEX_HOME/memories_v2/`（或旧 `memories/`；迁移期可能双写）。官方说把这些当成生成状态，别把手工编辑当作主控制面。
- AGENTS.md：自动枚举并合并注入，当消息发给模型；要求始终生效的团队规则仍应写 AGENTS.md / 项目文档。
- 压缩：`/compact` 或模型侧 compaction；长会话建议把关键约束 / 决定 / 待验证项落到项目文件。

## Claude Code 细节

- [Memory 文档](https://code.claude.com/docs/en/memory.md)：`CLAUDE.md`（人写）vs auto memory（Claude 自己写）。Auto memory 存 `~/.claude/projects/<project>/memory/`（按 git 仓库共享 worktree），目录含 `MEMORY.md` 索引 + 主题文件；启动只加载 `MEMORY.md` 前 200 行或 25KB，主题文件按需用文件工具读；写入时记录 `modified` 时间；`/memory` 查看/编辑。
- Auto memory 四类：`user`、`feedback`、`project`、`reference`；不存能从代码库推导的信息，也不存 CLAUDE.md 已有的内容。
- Auto memory 本地会话默认开启；可 `/memory` 或 settings 关。
- 压缩后：project-root CLAUDE.md 和 auto memory 重新从磁盘载入，对话里的临时指令可能丢。
- [Checkpointing](https://code.claude.com/docs/en/checkpointing.md)：`/rewind` 或 `/undo`；每个 prompt 一个 checkpoint，保留最近 100 个；可还原代码+对话、只还原代码/对话、从某处总结；局限：Bash-only 改动不追踪、子代理编辑不一定恢复、不是版本控制替代品。

## 对 fish-meter 的启发

1. **文件化**：Claude 的「索引 + 主题文件」与 Codex 的「生成状态」说明，模型自写记忆要有人可读的文件形态 + 索引 + 时间戳，而不是只塞进向量库。
2. **何时写**：三者都没有在「短任务收尾 / 分段结尾 / 压缩前」主动让模型写交接；DSH 插件生态里 context-guard / compact-relay / auto-checkpoint 等在做类似的事，但偏阈值。
3. **可追溯**：checkpoint 应关联 session id + seq / 文件路径 / git 状态；恢复时人能核对。
4. **别当唯一规则源**：Codex 明确说 memories 是 recall layer，规则要写 AGENTS.md。我们的存档点也应遵循：完成标准 / 约束放项目文件，checkpoint 是可检索的过程记忆。
5. **压缩后仍在**：Claude 的「CLAUDE.md 和 auto memory 从磁盘重载」值得学——存档点也应在压缩 / 换会话后自动提供入口。
