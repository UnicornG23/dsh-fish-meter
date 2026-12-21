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

   - 触发条件草案：上下文水位高 + 连续 ≥2 轮有效文本输出低于同阶段基线 + 任务仍在跑（有工具调用 / 尚未交付）；先只读记录 + 离线验证，再上线。
   - **缓存注意**：工具集在静态前缀里，切模式导致工具增删会让缓存重排一次 → 建议模式变更后在下一会话生效；尾部追加不破坏已有前缀缓存。
   - 工具 schema 本身也占固定前缀 token；`tool-only` 不是字面上的零 token，只是没有动态提示词。
3. **小范围 fork**：直接在 dsh-context 上改，不新造轮子；保留 Apache-2.0 许可与上游署名。

## 本地验证结果（2026-12-21）

- 上游 0.97.0 已导入本地 fork 并初始化 git；`main` 保存上游快照，工作在 `feat/bidirectional-gauge` 分支。
- 依赖安装：本机无 bun；pnpm 的 `devEngines.runtime` 会尝试下载 bun 并卡在 TLS 证书错误。临时移除 `devEngines` 用 `pnpm install --no-frozen-lockfile --ignore-scripts` 装完依赖，再还原 `package.json` / `pnpm-lock.yaml`。
- `pnpm run build` 成功（tsdown 产出 `lib/index.js`、`lib/client.js`）。
- `tests/host/stepIdentity.spec.ts` 在 vitest 下通过（17 个断言）。
- 完整 `pnpm run check`（bun lint / typecheck / 100% 覆盖率）尚未在这台机器上跑通。

## 下一步（按顺序）

1. **M0 只读观测**：在 fork 的 dsh-context 里先做人类侧「输出缩水量 / 健康灯（灰黄红）」，零模型注入；用现有会话日志离线验证信号。
2. **`agentSignal` 开关骨架**：`config.ts` 增加字段 + `shared/types.ts` + 客户端设置页 + 8 种语言 i18n；`off` / `tool-only` / `event-opt-in` 三档。
3. **`tool-only` 工具**：一个只读工具返回当前上下文压力、缓存命中、近期输出趋势；不动系统提示词、不逐轮追加。
4. **`event-opt-in` 尾锚**：仅在触发条件满足时追加一行 `[gauge] ...`，带冷却与开关；先做 A/B 验证。
5. **存档点协议**：`MEMORY.md`（开窗冻结）+ `HANDOFF.md`（≤30 行）+ 手动「记录存档点」按钮；「用 HANDOFF 开新会话」但保留旧会话。
6. **RAGFlow 适配**：checkpoint 写入 / 检索封装成可选适配器；UI 回执 + `RAG_META` / `STALE_WARN`；模型侧按工具调用或 opt-in 注入。

## 风险 / 待验证

- RAGFlow 部署较重；先确认本地已有实例或部署方案。
- dsh-context 上游迭代快，fork 后需定期同步；尽量把改动收敛到少量文件。
- 输出缩水信号需要去噪（短确认、纯工具轮、任务收尾）；先用现有会话日志离线统计。
- 本仓库的完整质量门（bun/100% 覆盖）在当前环境跑不全，改动时尽量补 vitest 测试。
