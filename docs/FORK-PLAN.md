# Fork 实施计划：dsh-context-gauge

> 2026-12-21。用户拍板：先试 RAGFlow；模型侧「工具调用」与「事件触发 opt-in 注入」做开关；先小范围 fork dsh-context。
> Fork 仓库：`F:\GameProject\dsh-context-gauge`（分支 `feat/bidirectional-gauge`，基于上游 dsh-context 0.97.0，Apache-2.0，基座提交 `5f432e0`）。详见 [FORK.md](F:/GameProject/dsh-context-gauge/FORK.md)。

## 已拍板

1. **RAG 后端**：先接 RAGFlow，做成可选适配层；等检索链路验证后再考虑本地轻量方案。
2. **模型侧通道三档开关**（`agentSignal`）：

| 模式 | 新增工具 | 自动注入 | 适用 |
|---|---|---|---|
| `off` | 否 | 否 | 纯人类 UI，模型侧零新增 |
| `tool-only`（默认） | 是：一个只读上下文/仪表工具 | 否 | 模型想读时自己调用，不逐轮打扰 |
| `event-opt-in` | 是 | 是：只在触发时向尾部追加一行短遥测，带冷却 | 长对话退化救援，默认关、显式开启 |

   - 触发条件（已落地）：`step > 1`（回合进行中）、主会话（跳过 `subagent` 会话）、宿主侧只统计带文本的 assistant 步骤、水位 ≥ 60% 且输出缩水；8 个 seq 冷却。
   - **缓存注意**：工具集在静态前缀里；切换模式立即生效，但会让缓存重排一次 → 建议切换后开新会话；pre-step 提示是追加消息，不重写历史。
   - 工具 schema 本身也占固定前缀 token；`tool-only` 不是字面上的零 token，只是没有动态提示词。
3. **小范围 fork**：直接在 dsh-context 上改，不新造轮子；保留 Apache-2.0 许可与上游署名。

## 本地验证结果（2026-12-21）

- 上游 0.97.0 已导入本地 fork 并初始化 git；`main` 保存上游快照，工作在 `feat/bidirectional-gauge` 分支。
- 依赖安装：本机无 bun；pnpm 的 `devEngines.runtime` 会尝试下载 bun 并卡在 TLS 证书错误。临时移除 `devEngines` 用 `pnpm install --no-frozen-lockfile --ignore-scripts` 装完依赖，再还原 `package.json` / `pnpm-lock.yaml`。
- `pnpm run build` 成功（tsdown 产出 `lib/index.js`、`lib/client.js`）。
- 临时把 Bun 1.5.0 下载到 `.tmp` 并加入 PATH：`pnpm run check --full` 完整门禁通过（bun lint、bun check 类型检查、全量覆盖率）；本地 `tsc` 的源码与测试两份配置也通过。
- 全量 vitest：154 个测试文件，3527 passed / 140 skipped；全量覆盖率：275 个文件全部 100%。
- 离线回放 228 个会话 / 28,604 步：加水位门后 UI watch 773、handoff 85；宿主文本过滤后缩水标记 31、事件触发 22。
- 2026-12-21 19:30 已通过插件管理器以 `link:F:/GameProject/dsh-context-gauge` 装入 desktop profile（返回 `application: applied`）；真实会话调用 `context_gauge` 成功：`healthy`、压力 45.5%、会话缓存命中 99%、最近输出 417/262 vs 基线 1905；宿主日志确认启用已应用并完成 279 个会话的投影回填。
- `scripts/check.sh` 会以临时工作区索引计算指纹，运行期间不要同时改文件；临时 Bun 不写入项目依赖。

## 已落地（2026-12-21，`feat/bidirectional-gauge`）

### 模型侧三档开关 `agentSignal`

- `off`：不注册工具、不注入。
- `tool-only`（默认）：只注册一个只读工具 `context_gauge`，不改系统提示词、不追加消息。返回健康等级、上下文压力、会话累计缓存命中率、最近输出与基线。
- `event-opt-in`：在工具之外监听 `agent/pre-step`；仅当 **step > 1**、**主会话**（`header.origin !== 'subagent'`）、**输出缩水 + 上下文水位 ≥ 60%** 时，把一个 user 消息追加到 `decision.messages`（符合 pre-step 契约，由 agent loop 放在尾部），文案：`[gauge] context 70% | outputs 40, 45 tok vs baseline 200 | consider summarizing progress or wrapping up soon`；同一会话 8 个 seq 内不重复。
- 读取数据：`session.snapshotEvents()` 增量扫描 `assistant/message` usage（只保留最近 32 个带文本步骤的输出，跳过 `interrupted`）；压力取宿主的 `contextPressure` + `contextTimeline` 投影，与 UI 共用 `occupancyOf`（`projectedTokens` 优先、0.1 取整）；缓存命中 = `cacheRead / (input + cacheRead + cacheWrite)`（会话累计）。
- 配置通过 volatile `.get()` 读取；宿主在 `loader/volatile-update` 时动态注册 / 注销 `context_gauge`，监听器注册在注入作用域的 `effect` 里，服务重载不会重复触发。切换立即生效；切模式会改变工具 schema，使静态前缀缓存重排一次，建议新会话继续。工具对所有 agent 可用，事件提示仅主会话。
- 设置页新增 “Model Signal” 分组，8 种语言文案齐全。

### 人类侧健康灯（M0）

- 共享纯函数 `src/shared/gauge.ts::computeGaugeHealth` / `occupancyOf`；共享组件 `src/client/components/healthRow.tsx`（`makeHealthRow`）+ `src/client/contextHealth.ts`（取最近 21 个请求）在**紧凑 Context 面板**、**完整「上下文」标签页顶部的当前上下文卡片**与 **`/context` 弹窗**显示同一行状态：
  - 健康：绿灯；
  - 上下文偏高（水位 60–80%，无缩水升级）：黄灯“上下文偏高” + “记录存档点”；
  - 建议换弹（水位 ≥ 80%，或 ≥ 60% 且输出缩水）：红灯“建议换弹” + “记录存档点”；
  - 数据不足（无水位也无输出）：不显示。
- 阈值（当前是常量）：水位 60% → watch；80% → handoff；输出缩水 = 最近 2 步输出 ≤ 此前最多 8 步中位数基线的 50%，且基线 ≥ 60 tokens；**缩水只在 ≥ 60% 水位时计入**。宿主侧只统计带文本步骤并跳过 interrupted；面板侧仍用近期 `RequestRecord.output`（未按文本过滤，只有水位门）。
- 离线回放（228 个会话 / 28,604 步）：初版原始缩水标记 2,573/28,568（约 9%），其中 83% 的最后两步没有文本 → 加水位门后 UI 缩水 85 步（0.3%）；宿主再按文本步骤过滤后缩水标记 31、事件触发 22（watch 773、handoff 85）。阈值与 8 步冷却还需真实会话校准。
- 零模型自动注入：健康灯只存在于人类 UI；`off` / `tool-only` 下不向模型写任何文字（`event-opt-in` 也只追加那一行）。

### 改动文件

- 新增：`src/shared/gauge.ts`、`src/host/agentSignal.ts`、`tests/shared/gauge.spec.ts`、`tests/host/agentSignal.spec.ts`。
- 修改：`src/shared/types.ts`、`src/host/config.ts`、`src/host/index.ts`、`src/client/settings.ts`、`src/client/components/settingsCard.tsx`、`src/client/components/contextPanel.tsx`、`src/client/styles/contextPanel.css`、`src/client/headline.ts`、8 个 `src/client/i18n*.ts`、`docs/compatibility.md`，以及对应测试断言。

### 评审修复（子代理 gauge-review）

- 监听器注册移入 `inner.effect`，避免注入服务重载时重复注册。
- 事件提示改走 `decision.messages`，不再直接 `session.append`。
- 宿主压力改用与 UI 一致的投影 + 共享 `occupancyOf` 公式。
- `session.eventAt` → `session.snapshotEvents()`；跳过 interrupted 与纯工具轮；事件提示跳过 subagent 会话。
- 设置提示 / 文档改为“立即生效，建议新会话”；模型侧文案改为中性（提醒总结 / 收尾），不承诺存档点能力。
- 兼容性说明记录：fork 新增能力仅在 DSH 0.2.3-alpha.3 验证（见 fork `docs/compatibility.md`）。
- 健康灯抽成共享 `HealthRow` / `contextHealthOf`，紧凑卡片、完整「上下文」标签页与 `/context` 弹窗共用，并补齐测试。

### 桌面 profile 试装（2026-12-21 19:30）

- 通过 `plugin_manager install_bundle` 以 `link:F:/GameProject/dsh-context-gauge` 安装；profile `package.json` 已写入依赖与 bundle（backup：`package.json.bak-before-gauge-20261221-193001`、`cordis.patch.yml.bak-before-gauge-20261221-193001`）。
- 宿主日志：`Plugin enable dsh-context: applied`；投影回填 279 个会话后完成。
- 后续进展（同日）：用户截图已确认完整 Context 仪表盘、紧凑卡片与完整标签页健康灯渲染；HANDOFF M1 已实现并通过门禁，等待首次真实点击演练。日志里既有 renderer `React #185` 订阅错误，在本次安装前（当日 01:32 起）就反复出现，不是本次安装独有。
- 回滚：`plugin_manager set_bundle target=dsh-context enabled=false`（或卸载 / 还原备份）。

### HANDOFF M1（手动交接，2026-12-21）

- 共享协议 `src/shared/handoff.ts`：front matter + 9 个英文小节（Goal / State / Done / Verified / Decisions / Blockers & Assumptions / Next action (single) / Do not / Pointers）；正文非空行 ≤30、总大小 ≤8KB；Done 项需证据指针；Next action 必须单行且不含模糊词（or / 或者 / 看情况 / tbd / maybe）；拒绝 TODO 占位符与敏感信息（sk-、私钥、Authorization、常见 token 等）。
- 宿主 `src/host/handoff.ts` 与路由 `POST /api/dsh-context/handoff`：`status` / `draft` / `confirm`；草稿为确定性模板（英文占位符 + 最近用户请求 / git 状态 / 路径指针）；确认时服务端补齐 front matter，校验后在同目录原子替换 `HANDOFF.md`；旧文件先归档到 `.dsh/handoff/archive/<时间>-<handoff_id>.md`；baseHash 不一致返回冲突且不改文件；同 workspace 写入串行化；拒绝符号链接/越界路径；成功后返回 handoff_id、内容 hash、归档路径与新会话首条消息（含“先读 HANDOFF.md”、handoff_id、hash、title/goal/state/next action）。
- 前端共享组件 `src/client/components/handoffEntry.tsx` + `src/client/handoff.ts`：紧凑 Context 卡片、完整「上下文」标签页顶部卡片、`/context` 弹窗都有「记录存档点」按钮；modal 支持编辑、重新生成、取消、确认写入、错误/校验 issues/冲突展示，成功后显示新会话首条消息与复制按钮；8 种语言文案齐全。
- 测试与质量门：154 个测试文件、3527 passed / 140 skipped、275 个文件 100% 覆盖；lint 483 / typecheck 481 文件；`pnpm run build` 通过。
- 限制（M1 未做）：只读 `context_handoff` 工具、自动开新会话、自动建议（M2）、`MEMORY.md`、RAGFlow、10 会话离线回放与真实交接演练；`stale` 目前仅是 `status` 的 expectedHash 对比，draft 返回的 stale 恒为 false。

## 下一步（按顺序）

1. **首次真实交接演练（现在）**：在当前黄灯会话点「记录存档点」→ 用准备好的内容编辑草稿 → 确认写入 `F:\GameProject\HANDOFF.md` → 复制新会话首条消息 → 新会话继续；验收新会话可直接执行 Next action。
2. **M1 收尾**：按 HANDOFF-PROTOCOL §13 做 10 会话离线回放与真实演练记录；视需要补只读 `context_handoff` 工具与自动开新会话。
3. **M2**：健康灯 / 输出缩水 / 收尾触发建议与冷却、`MEMORY.md`（开窗冻结）与主题文件；阈值 / 冷却用真实会话校准。
4. **RAGFlow 适配**：checkpoint 写入 / 检索封装成可选适配器；UI 回执 + `RAG_META` / `STALE_WARN`；模型侧按工具调用或 opt-in 注入。

## 风险 / 待验证

- RAGFlow 部署较重；先确认本地已有实例或部署方案。
- dsh-context 上游迭代快，fork 后需定期同步；尽量把改动收敛到少量文件。
- 面板侧缩水标记仍使用原始输出 token（未按文本过滤），只加了水位门；真实会话验证时可能仍需调整。
- 已装进 desktop profile；完整 Context 仪表盘与健康灯已确认，设置页三档切换 / `event-opt-in` 触发与 HANDOFF M1 首次点击尚未确认；阈值和 8 步冷却目前是常量，后续可能做成配置。
- 新增能力（`agentSignal` / `context_gauge` / 健康灯）仅在 DSH Desktop Beta 0.2.3-alpha.3 验证；上游声明的旧版本线未验证，已记录在 fork 的 `docs/compatibility.md`。
