# dsh-context 分析：许可证、模型侧触点与 fork 评估

> 调研日期 2026-12-21，源码快照：`bowenliang123/dsh-context` 的 `main`，package 0.97.0。

## 结论

- **许可证是 Apache-2.0**（LICENSE 文件 + package.json 的 `license` 字段都确认）。可以 fork 改造，保留 LICENSE / NOTICE、显著标注修改、别用原名暗示官方背书。
- **不是纯仪表板**，但对模型的触碰很轻：
  1. **可选的 system prompt 前后缀注入**：`config.promptPrefix` / `config.promptSuffix`，默认都是空字符串。`host/promptInjection.ts` 向 `systemPrompt` 注册两节：`dsh-context:prompt-prefix`（在 `HARNESS_IDENTITY` 之前 1000 位）和 `dsh-context:prompt-suffix`（在 `DEPLOYMENT_PERSONA_SUFFIX` 之后 1000 位）。对包括子代理在内的所有 Agent 生效；默认空文本不产生任何文字。
  2. **`agent/pre-step` 补 id**：`host/stepIdentity.ts` 监听 `agent/pre-step`，对 `kind === 'enter'` 决策里缺 `id` 的消息补 `dshctx-<uuid>`（只加 id，不改内容），供上下文追踪。
  3. **没有注册任何 LLM 工具**（源码里搜不到 `ctx.tools.register` 之类的调用）；`/context` 是客户端 slash 命令，点开一个 UI 弹窗，不是给模型用的工具。
- 其余全部是只读观测与展示：`sessionProjections`（timeline、headers、activity 等）+ HTTP 快照 / 概览路由 + React 客户端（上下文洞察页、Context 标签页、Fleet 标签页、右侧栏、`/context` 弹窗、设置页）。

## 源码规模与结构

- `src/` 约 600 个文件；host（投影 / 路由 / 归集 / 定价 / 版本 / 注入）、client（组件 / 面板 / 多语言 i18n 8 种语言）、shared、tests。
- 宿主半边主要做：`ctx.sessionProjections.register(...)` 若干投影；`watchSnapshotRoute` / `watchOverviewRoute` / `watchPromptInjection` 等路由与注入；折叠历史数据（foldState / fold*）与定价映射。
- 客户端：大量 UI 组件（timeline、browser、fleet、overview、pulse 等），通过 DSH 的 slot / 面版接入。
- 工程要求高（见其 AGENTS.md）：TypeScript、bun / vitest、每文件 100% 覆盖、7 种语言 i18n、多 DSH 版本兼容。

## 如果 fork 来折腾

好处：

- 上下文洞察页、时间线、上下文浏览器、Fleet（父子代理）、成本估算、i18n、主题、响应式都是现成的；
- 已经有 system prompt prefix / suffix 注入点，外加 pre-step 钩子，扩展成「模型可读 meter / 存档点提醒」有现成入口；
- Apache-2.0 宽松。

代价与注意：

- 体量大、维护重；上游迭代快（0.97.0 说明发得很勤），长期同步成本高；
- 强依赖 DSH 内部 projections / 事件 / 路由，需要跟 DSH 版本持续适配；
- 如果只是想加一个「双向 meter + 存档点」，独立小插件或向上游提 PR 可能比 fork 整个仪表更划算；若想直接复用它的 UI / 数据管道做「上下文洞察 + 双向仪表」的二合一，fork 是合理的。
- 无论 fork 还是 PR：保留 Apache-2.0 的 LICENSE / NOTICE、在文档里说明来源与改动；如果另起名字发布，别用「dsh-context」混淆。

## 建议

- 先做小实验验证「动态模型可读 meter 放在 system prompt 末尾或作为 user 消息追加」的可行性与效果（注意别破坏前缀缓存，可参考 freehand 的 user 消息做法）。
- 若决定做完整产品，优先 fork dsh-context：保留它的观测层，把「双向 meter + 存档点状态 + 检索入口」做成新模块；否则以独立插件形式把想法贡献给上游。

## 参考

- 仓库：<https://github.com/bowenliang123/dsh-context>
- 关键源码：`src/host/promptInjection.ts`、`src/host/stepIdentity.ts`、`src/client/command.ts`
