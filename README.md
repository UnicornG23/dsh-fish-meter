# dsh-fish-meter · 大肥鱼饭量计

> **Fork 说明**：本仓库 fork 自 [bowenliang123/dsh-context](https://github.com/bowenliang123/dsh-context)（Apache-2.0，导入版本 0.97.0），目标是把它改造成双向读取的上下文仪表：健康灯、交接建议、手动 HANDOFF 存档点等。当前仓库里还保留着 fork 前的 `dsh-fish-meter` 0.3.0 插件代码；方向与进展见 [docs/ROADMAP.md](docs/ROADMAP.md)、[docs/FORK-PLAN.md](docs/FORK-PLAN.md)，上游归属见 [NOTICE](NOTICE)。

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的只读「计量表」小插件：
在输入框下方的会话统计条里多出一格 **上下文 xxxK tok**，单击弹出同款毛玻璃小窗；同时注册一个 `fish_meter` 工具，让模型也能量一量会话吃了多少 token。

## 功能

- **统计条胶囊**：线框小鱼 + `上下文 424K tok`，排在 `conversation.composer.dock` 里内置的 `activity`、`usage` 之后（`order: 2`）。
  - 单击：弹出毛玻璃小窗，显示「上下文用量」、精确已用 token、占用比例、上下文窗口、剩余量，以及系统 / 工具 / 消息的构成。
  - 再点胶囊、按 Esc、点击小窗外均可关闭。
  - 数据来自客户端 `contextPressure` / `contextBreakdown` 投影，口径与内置上下文环一致（`projectedTokens ?? pressureTokens`）。
- **`fish_meter` 工具**：返回当前会话的上下文压力（已用 / 窗口）、当前请求测量、本会话累计的输入 / 输出 / 缓存读 / 缓存写 / 推理 / 合计 token；`format: "json"` 给结构化数据。
- **只读**：不写会话，不发额外的模型请求。

## 环境要求

- DSH Desktop `0.2.3-alpha.3` 上开发并验证；`engines.dsh` 声明为 `^0.2.3-alpha.3`。
- 其它 DSH 版本与 Web 端（`dsh web`）未测试。

## 安装

### 方式一：DSH Desktop 插件管理页面

把仓库 clone 到本地（或下载 zip 解压），在 **插件（Plugins）→ 添加插件** 里选择本地插件目录。

### 方式二：命令行

```sh
git clone https://github.com/UnicornG23/dsh-fish-meter.git
cd dsh-fish-meter
# Desktop 端的 profile 名通常是 desktop；Web 端通常是 web
dsh plugin --profile desktop add link:.
```

装完**重启一次 DSH**，让新的客户端模块进入模块图。若 `dsh plugin` 子命令不可用，就用方式一。

### 方式三：用 `plugin_manager` 工具（给会自己装插件的 agent）

```
install_bundle target=<本仓库绝对路径>
```

> 实测经验：如果新增了客户端模块但统计条没出现小鱼，把 bundle 停用再启用一次（或重启 DSH），让客户端图重新组装。

## 使用

### 统计条

安装成功并在会话里发送过消息后，输入框下面会出现：

```
N 轮 M 步 · X tok/s  |  X tok · 缓存命中 Y%  |  上下文 Z tok  （…内置的上下文环）
```

点开「上下文 Z tok」，小窗里会列出：

| 项 | 说明 |
|---|---|
| 上下文用量（标题右侧） | 精确已用 token 数 |
| 占用比例 | 已用 / 窗口，取整百分比 |
| 上下文窗口 | 当前模型路由的窗口大小 |
| 剩余 | 窗口 − 已用 |
| 系统 / 工具 / 消息 | 上下文构成；数据缺失时不显示 |

### `fish_meter` 工具

```js
fish_meter({})
fish_meter({ format: "json" })
```

文本输出示例：

```
🍚 大肥鱼饭量计
会话：session-xxxx
上下文压力：212,751 / 1,048,576 tokens（20.3%）
当前请求测量：212,803 tokens（基线 212,803 + 增量 0；surface 158,968）
本会话累计（54 次模型回复）：
  输入 151,935（缓存读 5,675,136 / 写 0）
  输出 55,192 · 推理 0
  合计 5,882,263 tokens
```

## 数据口径与限制

- 上下文压力：`tokenMeter.contextPressure(session)`；累计用量：会话 `assistant/message` 事件的 `usage` 求和（截至上一次模型回复）。
- 只统计当前会话事件，**不合并子代理会话**。
- 「推理 0」表示模型提供方没有上报推理 token，不代表没有推理。
- 还没有量到数据时，工具会给出占位，胶囊不渲染。
- 胶囊与弹窗的可见文案目前是中文，没走客户端 locale。
- 弹窗样式复用宿主内置统计弹窗的主题 token（`--dsw-*`）与 `position-anchor` 定位，要求 Chromium 125+（DSH Desktop 自带内核满足）。

## 开发

```sh
git clone https://github.com/UnicornG23/dsh-fish-meter.git
cd dsh-fish-meter
npm test        # Host 4 个 + 客户端 3 个，共 7 个测试，零依赖
npm run check   # node --check 三个入口
```

目录结构：

```
.
├─ client.js              # 浏览器半端：统计条胶囊 + 毛玻璃弹窗
├─ lib/
│  ├─ index.js            # Host 半端：注册 fish_meter 工具
│  └─ meter.js            # 纯函数：usage 汇总、文本报告
├─ locale/                # 插件展示信息（en / zh）
├─ icon.svg
├─ cordis.patch.yml       # bundle patch
├─ test/                  # 无框架断言脚本
├─ docs/NOTES.md          # 折腾记录
├─ CHANGELOG.md
├─ PUBLISHING.md          # 发布到 GitHub 的步骤
└─ .github/workflows/ci.yml
```

## 灵感

Freehand 论文《Freehand: The Bitter Lesson Comes to Agent Harnesses》主张把 shell、记忆和「计量表」交还给模型——本项目就是给自己装一块小计量表。

## 路线图

当前 0.3.0 暂不发布，先探索「双向读取的上下文仪表」方向：模型能读来辅助操作，人也能读来辅助决策。详细记录见 [docs/ROADMAP.md](docs/ROADMAP.md)。

## 许可

[Apache-2.0](LICENSE) © 2026 UnicornG23
