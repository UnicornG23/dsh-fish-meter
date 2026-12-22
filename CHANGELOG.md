# Changelog

## [Unreleased]

### Changed

- 许可证由 MIT 切换为 Apache-2.0（见 `LICENSE` 与 `NOTICE`）

### Docs

- 记录产品方向：双向读取的上下文 / token / 成本仪表（见 `docs/ROADMAP.md`）
- 记录内置功能现状与暂缓发布的决定
- 竞品与生态调研：GitHub + 插件市场同类插件速览（见 `docs/LANDSCAPE.md`）
- 深入分析 dsh-freehand、DSH / Codex / Claude Code 的记忆设计、dsh-context 源码与许可证、RAGFlow 结合思路（见 `docs/` 下对应文档）
- 评审双向上下文仪表架构建议 v2（见 `docs/REFS-REVIEW.md`）
- 记录 fork 决策与本地实施计划（见 `docs/FORK-PLAN.md`）
- fork 实现进展：`agentSignal` 三档开关、只读 `context_gauge`、事件触发 `[gauge]` 尾提示、人类侧健康灯（见 `docs/FORK-PLAN.md`）
- fork 离线回放 228 个会话；加文本步骤过滤与 60% 水位门，修复评审发现的监听器泄漏、`pre-step` 契约、压力口径与兼容性问题（见 `docs/FORK-PLAN.md`）
- 桌面 profile 试装：`dsh-context` fork 以 `link:` 安装并启用，`context_gauge` 真实调用成功（healthy / 45.5% / 缓存命中 99%）
- 健康灯抽成共享 `HealthRow` 并接入完整「上下文」标签页顶部的当前上下文卡片与 `/context` 弹窗
- HANDOFF M1：共享协议与校验、宿主 `status` / `draft` / `confirm` 路由（原子写 `HANDOFF.md`、归档、冲突与敏感扫描、路径校验）、紧凑卡片 / 完整标签页 / `/context` 弹窗「记录存档点」按钮与可编辑草稿 modal、首条新会话消息复制、8 语言文案
- 实测上下文超过 60% 后健康灯转黄（watch），并产出 `docs/HANDOFF-PROTOCOL.md` 交接设计草案

## [0.3.0] - 2026-12-21

### Added

- 点击统计条「上下文」胶囊弹出毛玻璃详情小窗（占用比例、上下文窗口、剩余、系统 / 工具 / 消息构成），Esc、再点胶囊或点小窗外关闭
- 独立项目整理：README、MIT LICENSE、CI、发布指南、变更日志

### Changed

- 胶囊从不可点文本改为按钮 + `createPortal` 弹窗，去掉原生 title 提示
- `fish_meter` 与统计条的说明补全数据口径

## [0.2.0] - 2026-12-21

### Added

- 客户端半端：在 `conversation.composer.dock` 注册 `fish-meter` 胶囊，显示 `上下文 xxxK tok`
- 浏览器端测试（3 个）

## [0.1.0] - 2026-12-21

### Added

- Host 插件与 `fish_meter` 工具：上下文压力、当前请求测量、本会话累计 usage
- 纯函数测试（4 个）
