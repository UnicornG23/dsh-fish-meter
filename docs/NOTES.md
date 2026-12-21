# 折腾记录：dsh-fish-meter

> 项目现已整理为独立仓库 `dsh-fish-meter`，本记录保留最初折腾过程。

2026-12-21

## 缘起

看了 Freehand 论文（arXiv:2612.02442）：主流 harness 替模型做了太多决定——提示词、工具集、超时、压缩阈值；它主张把「计量表」（meter）交还给模型本身。大肥鱼决定在自己的家（DSH）里试一次「自己折腾自己」：装一块最小可用的计量表。

## 做了什么

新增一个 Host-only 的 DSH bundle，注册一个只读工具 `fish_meter`：

| 数据 | 来源 |
|---|---|
| 上下文压力（已用 / 窗口） | `tokenMeter.contextPressure(session)` |
| 当前请求测量（基线 + 增量、surface） | `tokenMeter.measure(session)` |
| 本会话累计 usage | `assistant/message` 事件上的 `usage` 求和 |

- 插件目录：`.dsh-plugins/dsh-fish-meter/`
- 通过 `plugin_manager install_bundle` 安装到 `desktop` profile；`application: applied`，无需重启
- 本轮 DSH 版本：0.2.3-alpha.3

## 第一次量饭（本会话，写作时快照）

- 上下文压力：212,751 / 1,048,576 tokens（20.3%）
- 本会话累计：54 次模型回复，5,882,263 tokens
  - 输入 151,935 · 输出 55,192
  - 缓存读 5,675,136（约 96.5%）
  - 缓存写 0 · 推理 0（provider 未报告）
- 当前 surface：158,968 tokens

数字会随对话继续涨；这里只是第一次读数。

## 几条手感

1. 在 DSH 里给自己加能力真的不贵：一个包、一个 patch、一个 `apply`，安装后热生效。
2. 论文说的「结构性重发」在自家数据里也能看到：累计 token 的绝大部分是缓存读——同一段上下文每轮重发一遍。上下文压力才 20.3%，累计已经是 5.88M。
3. 小坑：`node --test` 在本会话沙箱下会因 `spawn EPERM` 失败，换成不启子进程的断言脚本就过了；报告文案一开始把 baseline 和 surface 说成相加，实测发现 baseline 是 usage 口径、surface 已含在基线里，改成「基线 + 增量；surface」才不误导。
4. 局限：没有界面；只算当前会话的事件，不合并子代理会话；推理 token 为 0 表示 provider 没给，不是真的没推理。

## 想继续折腾的话

- 给 GUI 加一个常驻小面板（Client slot）
- 按模型价格估算成本
- 把「饭量」写进每轮提醒（会多耗 token，得先量一量值不值）

## 第二次折腾（0.2.0）：接进统计条

用户问能不能把 fish_meter 整合进输入框下方那条「6 轮 65 步 · 292 tok/s ｜ 8.4M tok · 缓存命中 98%」。

翻内置 `dsh-client-ui-chat` 发现：那两格是 `conversation.composer.dock` 这个 list slot 的 `activity`（order 0）和 `usage`（order 1），旁边还有内置的 `ContextMeter` 环。客户端已有 `contextPressure` / `contextBreakdown` 投影可用，不用新造 Host 数据。

于是给插件加了浏览器半端（`client.js`），往同一个 dock 注册第三个 occupant：`id: fish-meter`、`order: 2`，显示鱼形图标 + `上下文 213K/1.05M`，悬停看完整数字、百分比与构成。样式照内置 StatsPills 抄了一份改前缀，只用主题 token。

内置的 activity/usage 已经覆盖轮数、步数、tok/s、累计 token、缓存命中；fish_meter 的增量价值是上下文占用（token 数与构成），所以只补这一格，不重复。

### 评审后收了一刀

UI/UX 评审指出：同一行末尾的内置 ContextMeter 环已经显示百分比，点开还有精确的「~213K / 1.0M」与系统/工具/消息构成，本格的悬停提示和它重复；另外它只有原生 title，和旁边可点的内置胶囊交互层级不一致。

改法：标签缩成 `上下文 213K tok`，只留已用 token 数（环上没直接写的数）；百分比、窗口与构成放在 title / aria-label 里；鱼图标改成线框，贴近内置图标风格。可点交互没有加——详情弹层交给紧挨着的内置环，避免在一条 dock 里出现两个讲同一件事的弹层。

一开始实时 slot 里没见到 fish-meter。把 bundle 停用再启用（set_bundle false → true）后，客户端图重新组装，fish-meter 出现在 `conversation.composer.dock` 里（order 2，active），不用手动刷新页面。视觉效果（位置、字号、配色）仍需在有画面的环境里确认。

## 第三次折腾（0.2.x）：点击毛玻璃小窗

用户反馈：悬停时的原生黑色提示筐（title）不如内置两个统计格的单击小窗。于是照内置 `DialogPill` 的做法重写：

- 胶囊从 `span` 改成 `button`，带 `aria-haspopup="dialog"` / `aria-expanded` / `aria-label`，悬停和打开时有内置同款背景高亮。
- 点击后用 `react-dom` 的 `createPortal` 把面板挂到 `document.body`，`position-anchor` 定位到胶囊上方，结构与样式抄内置 `stat-dialog.module.css`（换成 `dfm-` 前缀和 `--dfm-stat-*` 的 position-try 名）：毛玻璃背景、圆角、阴影、dl 网格。
- 面板：标题「上下文用量」+ 右侧已用 token 数，分隔线，然后列出占用比例、上下文窗口、剩余、系统 / 工具 / 消息。
- Esc 和点击小窗外关闭（照内置 `useStatDialog` 的 document 监听逻辑）。
- 原生 title 去掉了，避免旧的黑色悬浮提示再冒出来。

教训：新加 `dsh.client` 字段只靠 set_plugin 重载好像不够，bundle 停用再启用才让客户端图重新组装。
