# 竞品与生态调研（2026-12-21）

> 动手前按「智能多点产生」原则，先看 GitHub 与 DSH 插件市场有没有类似轮子。
> 结论：**非常多，而且很卷。** 纯上下文看板 / 成本监控已经没有空位；给模型看的 meter、存档点提醒、交接、进度管理、子代理聚合也都分别有人在做。我们设想的「双向读数 + 关键节点提醒记录存档点」只能作为差异化切口，或者先想清楚是否集成 / 贡献给已有插件。

## 调研范围

- 插件市场：[awesome-dsh-plugin](https://awesome-dsh-plugin.com/)（DSH 社区插件索引，也是 dsh-market 的数据源）。站上显示约 16,706 个插件；本鱼拉到的 CDN 索引 `dsh-plugin-catalog/index.json` 快照含 8,781 条。
- GitHub：按关键词搜索仓库，抓取重点仓库 README 阅读。星数为 2026-12-21 抓取值（约数）。
- 粗筛命中（按标题 / 描述关键词，同一插件可多组命中）：上下文 / 压缩 145、交接 / 存档 157、模型提醒 393、进度 / 任务 1116、子代理 355、成本 / 计费 608。

## 最值得关注的同类

### A. 上下文仪表 / 洞察（主要给人看）

- **[dsh-context](https://github.com/bowenliang123/dsh-context)**（≈5.7k★，被 DSH 官方推荐）——本类头号选手：上下文洞察页（KPI、7 天成本、活动热力图、技能/工具调用统计）、Context 标签页（统计、组成、时间线、上下文浏览器、事件、文件活动、命令执行）、**Fleet 标签页**（当前 Agent / 父级 / 每个子 Agent 的实时卡片）、`/context` 命令、按 models.dev 的价格估算成本（DeepSeek 分峰谷）。与内置 `contextPressure` / `contextBreakdown` 口径一致。
- **DSH 内置**：ContextMeter 环与弹窗（已用 %、约已用 / 窗口、系统提示词 / 工具定义 / 对话消息构成）、会话统计、Token 用量弹窗——fish-meter 0.3.0 的胶囊与弹窗正在和它撞车。
- 其他：[dsh-context-budget](https://github.com/kiive357q/dsh-context-budget)（实时上下文条 + 增长 sparkline + 目录 token 扫描 + 自定义模型价格）、context-vista、dsh-plugin-context-meter、dsh-context-monitor、dsh-context-guard（见 B）等。

### B. 给模型看的 meter / 模型自管上下文（我们最核心的方向）

- **[dsh-freehand](https://github.com/overboming/dsh-freehand)**（≈3★）——Freehand 论文的 DSH **preset** 移植：只有 bash、一份模型自己编辑的 context 文件、每次模型调用后追加一行 meter（上下文 tokens / 占比 / 自上次编辑的增量 / 输入输出缓存 / 耗时 / 价格 / context 文件路径）。「给模型看的 meter」已经有人直接做了，而且就是论文原味。
- **[dsh-agent-compact](https://github.com/MimicHunterZ/dsh-agent-compact)**（≈5★）——模型主动调用 `context_compact`，自己选对话跨度、自写 checkpoint 摘要；原文先归档（可回读）；上下文每增长 50k tokens 提醒模型考虑压缩；系统提示里也教模型主动用。
- **[dsh-compact-relay](https://github.com/cfanzx/dsh-compact-relay)**（≈7★）——输入框上下文环；进入「可压缩区间」时**在系统提示里告诉模型当前容量与区间**，让模型自己判断何时记录压缩节点；压缩前预览确认；九段式交接 + 接力条。
- **[dsh-context-guard](https://github.com/2JumpSinA/dsh-context-guard)**（市场中文描述）——会话标题旁占用徽章；45% 时往工作目录写 `HANDOVER.md` 交接草稿（改过哪些文件、花了多少钱、最近几轮在聊什么）；60% 提醒收尾；压缩发生时还会处理。和「存档点提醒」几乎正面重叠。
- **[dsh-auto-memory](https://github.com/Aik358/dsh-auto-memory)**（≈217★）——主动记忆 + Astra 式上下文管理：默认开启水位提醒、四段 handoff note（任务状态 / 目标 / 试过的方法 / 下一步）、交接账本与 PLAN 白板、可选自动继续。
- **[dsh-powerkit](https://github.com/hwc66626/dsh-powerkit)**（≈2★，较旧）——16 模块里的上下文哨兵（warn/critical、压缩前保留用户纠正摘要）、checkpoints（每轮自动 + 手动、断点续跑提示词）、任务清单每轮重注入、token meter / budget。
- **[dsh-degeneration-kit](https://github.com/walksls/dsh-degeneration-kit)**（≈29★）——检测复读退化并清理退化思考块；配套 `dsh-auto-checkpoint` 在压缩前落档；明确区分「别崩」与「别失忆」。
- **[dsh-context-relay](https://github.com/rezon-aki/dsh-context-relay)**（≈7★）——长任务接力：水位线（提醒 → 预算线 → 交接线）、阶段协议、工作台账（待办注入 + completion gate）、压缩 / 交接、双层 Lead/队友/架构师。注意它要求 DSH ≥ 0.3.0-rc.2。
- ADkun/dsh-adg-compact：把「何时折、折什么」部分放权给模型，原文进本地归档可检索。

### C. 交接 / 存档点 / 任务进度

- **[dsh-super-kanban](https://github.com/topmindspace/dsh-super-kanban)**（≈194★）——把会话整理成任务卡：自动提取目标、进展、阻塞、交付物；会话交接；子任务、验收条件、续做草稿；看板 / 侧栏 / 浮层。
- **dsh-task-anchor**（7starsseeker）：中途插话时保护原任务；未完成 todo 在后续回合继续以「挂起工作」提醒直到完成或取消。
- **dsh-completion-guard**（GreenLv）：把重要条件和完成依据保存在本机，压缩 / 恢复后重新带回，防止漏掉约束或「只做了一半就说完成」。
- **dsh-handoff-session**（BlueOcean3214）：长会话降智前自动写交接文档、同目录开新会话，子代理状态迁移，输入框下方常驻压力提示。
- **[ctx-handoff-sentinel](https://github.com/Arid-G1FT/ctx-handoff-sentinel)**（≈1★）：行为自检三问（不能动的约束 / 改过的文件及原因 / 下一步 + 可运行验证命令）；DSH 插件 + 通用 skill；压缩 / 压力 / 步数触发，判红时主动问是否写交接单。
- 回滚类：dsh-rewind、dsh-checkpoint-rewind、dsh-file-history、dsh-sieve 的 checkpoints & rewind（不是提醒类，但与「存档点」相关）。
- 会话管理：dsh-session-manager（含压缩阈值设置）、dsh-session-chains 等。

### D. 子代理树 / 成本 / 监控

- **dsh-context** 的 Fleet 标签页与 KPI 已覆盖父子代理网络和子代理生命周期。
- **dsh-session-timer**（5alex52）：Session 头部芯片显示整棵 Session 树（含子代理）的活跃时间与 token 总量。
- **dsh-token-metrics**（hugoyee75-cmyk，≈28★）：按来源（主会话 / 子代理 / workflow）、模型、供应商、项目、账号、日期拆分 token 与成本（含峰谷计价）、余额与配额、失败请求。
- dsh-api-dashboard（133563825as-ai）：多平台余额 + 会话与子代理消耗估算 + 峰谷计价。
- 成本：[dsh-cost-meter](https://github.com/Han-1413141/dsh-cost-meter)（≈863★：按会话 / 每日费用、预算百分比、余额、历史、官方价格同步）、[BeckChiang/dsh-cost-meter](https://github.com/BeckChiang/dsh-cost-meter)（按请求时刻锁定峰谷价、本轮 / 累计拆分、判断「上下文或预算是否该交接」并预测）、fancr-code/dsh-plugin-usage-meter、dsh-usage-plugin、dsh-token-metrics 等一大批。
- whale-widget 当前只有单日消耗金额与账号余额；这块的市场竞品比它细得多。

## 与 fish-meter 的定位对照

1. **0.3.0 的 UI 撞内置**：上下文胶囊 + 弹窗和内置 ContextMeter 重复，方向已明确（删 / 改 / 只留工具）。
2. **「给模型看的 meter」不是空白**：dsh-freehand、dsh-agent-compact、dsh-compact-relay、dsh-auto-memory 都在做；差别是它们偏 preset 级（freehand）或压缩 / 交接单点，还没有一个把它当成通用、常驻、轻量的仪表。
3. **「存档点提醒」有多个相近实现**：context-guard（45% 自动写 HANDOVER.md、60% 提醒）、compact-relay（模型可感知容量 + 交接）、auto-checkpoint（阈值落档）、ctx-handoff-sentinel（行为自检）、context-relay（水位线 + 交接）。多数是重流程（换会话、团队、审批）或只看 token 水位。
4. **「任务进度」有人做**：super-kanban（看板）、task-anchor（todo 重注入）、completion-guard（防假完成），但没有和上下文 / 成本仪表合成同一组读数。
5. **还没见到完全同款**：

   > 同一套读数，**同时**喂给人 + 模型；在「上下文过长 / 压缩不及时 / 短任务或分段任务收尾 / 输出开始退化为极简压缩风格」这些决策点，发出轻量的「记录存档点」建议；不接管会话、不自动压缩、不换 preset。

   最直接的潜在对手：dsh-context-guard、dsh-compact-relay、dsh-agent-compact、dsh-freehand、dsh-auto-memory、dsh-degeneration-kit。

## 下一步建议

- 先挑 2–3 个装到**独立测试 profile**（别动当前 desktop profile）做对照：dsh-freehand（模型可读 meter 行）、dsh-agent-compact（模型主动压缩 + nudge）、dsh-context-guard（占用 → HANDOVER.md → 提醒）。
- 重点观察：模型是否真的会读；提醒在什么阈值 / 时机不烦人；存档点格式是否该统一；与内置自动压缩如何配合。
- 再决定我们是做「轻量双向仪表」，还是把想法贡献给现有插件（例如给 dsh-context 或 context-guard 提 PR）。

## 主要链接

- 插件市场：<https://awesome-dsh-plugin.com/> · 数据源仓库 <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin>
- 市场插件：<https://github.com/dsh-market/dsh-market>
- Freehand 论文：<https://arxiv.org/abs/2612.02442>
- 重点竞品：dsh-context、dsh-freehand、dsh-agent-compact、dsh-context-guard、dsh-compact-relay、dsh-auto-memory、dsh-context-relay、dsh-powerkit、dsh-degeneration-kit、dsh-super-kanban、dsh-handoff-session、dsh-task-anchor、dsh-completion-guard、dsh-cost-meter（Han-1413141）、dsh-token-metrics（hugoyee75-cmyk）、dsh-session-timer（5alex52）
