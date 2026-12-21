# 深入分析：dsh-freehand（模型可读 meter + 自管上下文）

> 调研日期：2026-12-21。源码快照：`overboming/dsh-freehand` 的 `main`，package 0.1.2，MIT。
> 结构：`index.js`（1122 行）+ `cordis.patch.yml` + 3 个离线测试套件。上游论文：[Freehand (arXiv:2612.02442)](https://arxiv.org/abs/2612.02442)。

## 一句话

它把 DSH 变成一个「Freehand preset」：约 300 词的 system prompt、一个 shell、一份模型自己编辑的 context 文件、每次模型调用后追加一行 meter。其余工具、压缩、提醒全部关掉。

## 1. 三根支柱在 DSH 里怎么落

| 支柱 | DSH 实现 |
|---|---|
| 短描述性 prompt | `dsh-persona`，`complete: true`；prefix 约 300 词；不注入 harness 身份、工作流、规则、提醒（cwd / sandbox / approval 运行上下文仍在） |
| 一个 shell | `dsh-tool-bash` / `dsh-tool-pwsh`，`timeoutMs` 由模型每次自选；关掉后台运行与超时转后台；每个 agent 用 `ctx.tools.restrict({ allow: [...] })` 限到一种 shell |
| meter + 自有记忆 | `freehand-context` 插件：context 文件 + 每次模型调用一行 meter |

`cordis.patch.yml` 显式省略：file / edit / search、todo、plan、goal、subagent、skills、web，以及 `compaction-basic`、`tool-result-pruner`；还过滤掉了 Host 的 `repeat-tool-reminder`。

## 2. context 文件

- 路径：`<workspace>/.freehand/<sessionId>/context.json`（默认 `sessionScoped: true`，并发会话互不覆盖）；首次写入会把 `.freehand/` 加进 `.git/info/exclude`。
- 内容：镜像「下一次会发给模型的 surface 消息」，按顺序、带 durable `seq`：

```json
{
  "file": "This file is your context: ...",
  "how_to_edit": ["9 条规则"],
  "tools": "bash/pwsh only ...",
  "status": "context edit applied: ...",
  "items": [
    { "seq": 12, "role": "user", "text": "..." },
    { "seq": 13, "role": "assistant", "text": "...", "toolCalls": [ ... ] },
    { "seq": 14, "role": "tool", "callId": "call_1", "text": "..." }
  ]
}
```

- 支持的编辑：
  - 改 `item.text` → 原位替换；
  - 加 `replaces: [startSeq, endSeq]` + `text` → 把一段连续消息换成一条消息；
  - 删 item → 连续被删的一段折成一条短注记（tool result 变 `[pruned]`）；
  - 加 `images: [...]` → 通过 Host `attachments` 成为图片块。
- DSH 请求是冻结的，文件不能直接替换请求；插件在每次 `agent/pre-step` 读取文件、校验后，把编辑提交成与 compaction 同款的 **durable surface replacement**：`session.append(..., { surfaceOp: { op: 'replace', startSeq, endSeq }, sourceEventSeqs })`。所以编辑可重放、在 UI 可见、下一轮 meter 立刻按新大小计价。
- 不变量：
  1. 用位置而不是算数——span 按当前 surface 查找；
  2. tool call 与对应 tool result 必须同进同出；
  3. 非法编辑整次拒绝，原样保留文件字节，并把原因写进 meter 的 `status`；
  4. 模型没读过的 seq 会被拒绝（要求重新读文件）；assistant 消息只能被 span 覆盖、不能原位改写；tool result 可缩短不能单独删除。
- 结果：context 文件是**工作区里的可读 JSON**，人和模型都能直接看。

## 3. meter 行

每次模型调用前（`agent/pre-step`）生成一条 **user-role 消息**；第 1 步并进本次 admitted messages，后续步骤直接 append 到 surface。

```
[freehand] turn 4, step 7 | context 58,400 tokens (5.8% of 1,000,000), +8.7k since last edit | 74k in (46k cached) 2.9k out | 6.1 min elapsed | 1 context edit (last 75k -> 50k) | ¥1.94 | context file: .freehand/session-2f1a/context.json
```

- 口径：`tokenMeter.measure(session).surfaceTokens || totalTokens`、`tokenMeter.contextPressure(session).contextWindow`；有 `prices` 配置时按表算钱，否则回落宿主 `usage.costUsd`。
- 它是普通 user 消息，模型可以保留、缩短或一起删。
- **没有「什么时候该整理」的规则或主动提醒**，完全交给模型。论文观察：短任务几乎不编辑（AutomationBench 0.2%），长任务才频繁（Terminal-Bench Science 59–64%）。

## 4. 为什么值得研究

- 目前最接近论文原味的 DSH 实现：**给模型看的 meter 行 + 模型可编辑的 context 镜像 + 最小 shell** 三件套齐全。
- 可直接借用的工程做法：
  - 行格式（turn/step、context tokens/占比、增量、in/out/cached、耗时、编辑次数、成本、文件路径）；
  - 「文件 = 可编辑的 context 工作副本」，编辑走 durable surface replacement；
  - 编辑校验（配对、位置解析、原子拒绝）；
  - 每步重复文件路径，长 step 里不失效。
- 限制也清楚：
  - **preset 级**替换，不是普通会话里可开关的插件；用了它基本只剩一个 shell；
  - context 文件只是当前 surface 的镜像（可编辑工作副本），不是「任务进度 / 决策 / 交接」的结构化文档；
  - meter 是每步一条 user 消息，会增加少量 token；没有阈值提醒、没有 UI 趋势、没有跨会话记忆；
  - 依赖模型自觉（会用 bash 编辑 JSON、会判断何时整理）；强模型才适用。

## 5. 对 fish-meter 的启发

- 直接借：meter 行的信息结构、context 文件可编辑的理念、durable replacement 的边界校验。
- 需补齐：它没有的「存档点语义」——把当前进度 / 决策 / 下一步写进一份可交接、可追溯、可被 RAG 索引的文档；也没有人机双向的阈值 / 退化感知提醒。
- 结论：把 dsh-freehand 当作「模型可读 meter」的参考实现，而不是直接 fork（它是 preset 级，和通用双向仪表目标不同）。
