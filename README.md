# dsh-thinking-toggle

[English](README.en.md) | 简体中文

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)（DSH）的输入框加一个**思考开关按钮**：点一下开启模型思考，再点一下关闭，如此循环。

DSH 模型菜单里那个「推理等级」（reasoning effort）平时要点两三次才能翻到，这个插件把它变成一次点击。

## 它做什么

按钮出现在输入框工具行（composer toolbar）左侧，显示两态之一：

- **思考**（圆点高亮）——当前处于某个思考档位，例如 `high`、`max`，或模型默认档。
- **未思考**（圆点灰）——当前是 `off`。

点一下就在 `off` 与「上次的思考档位」之间切换：

- 关：把推理等级设为 `off`。
- 开：回到上次用的档位；没有记忆时用模型默认档，再退化为该模型最高的思考档。

它读写的是内置模型菜单用的同一份「每会话模型目录」，提交走同一个 `session.selectModel`，所以：

- 这里切了，模型菜单里显示的等级会跟着变，反过来也一样；
- 这次选择会被记为后续新会话的默认值（和手工在模型菜单里选一样）。

## 安装

**方式一：插件页（推荐）**

在 DSH 侧栏打开 **Plugins**，在 **Add plugin** 里填入 npm 包名：

```text
dsh-thinking-toggle
```

也可以从 **Discover** 装：把收录了本插件的市场索引加进 **Index sources**，搜索 “thinking toggle”。

**方式二：命令行**

```bash
dsh plugin --profile desktop add dsh-thinking-toggle
```

`--profile` 换成你自己的 profile 名（Web 通常是 `web`，桌面客户端是 `desktop`）。装完刷新页面，或新开一个会话。

**方式三：从源码**

```bash
git clone https://github.com/CHENJIAMIAN/dsh-thinking-toggle.git
```

然后在 **Plugins → Add plugin** 里选这个目录。

## 使用

打开任意会话，看输入框工具行：非推理模型不会出现按钮；推理模型会出现「思考 / 未思考」。点它即可切换。按钮的悬停提示会说明下一次点击是开还是关。

## 何时按钮不出现

这是有意为之，不是故障：

- 当前模型**没有声明推理等级**（不是推理模型）——没有可切的东西。
- 当前模型声明了等级，但没有 `off` 档或没有任何非 `off` 档——无法构成两态。
- 「被动子代理（addressed subagent）」会话——那种会话不允许改模型路由。
- 还没选好模型（新会话尚未选模型）。

## 工作原理

一个纯前端 bundle，没有 Host 端逻辑、不新增会话事件类型：

- 在 `conversation.input.left` 槽位注册一个 React 组件作为按钮。
- 通过内置 `@deepseek-ai/dsh-client-ui-model-selection` 的 `ctx.modelDirectories.directoryFor(sessionId)` 读当前会话的模型目录（模型、可选推理等级、当前选择）。
- 点击时调用同一目录的 `select({ provider, model, reasoningEffort })`，即 `session.selectModel`。

样式只用 DSH 主题变量（`--dsw-alias-*`），跟随明暗主题。

## 限制

- 只在 Web GUI 的输入框工具行出现；终端 / 无头场景没有它。
- 依赖内置 `dsh-client-ui-model-selection`；该包不在的 profile 里按钮不注册（不会报错崩页面）。
- 「开启」目标态是记忆的档位，不提供「固定到某个档」的设置项；想固定就先在模型菜单里选一次，之后开关会记住。
- 不发网络请求、不读文件、不采集任何数据。

## 兼容性

需要 DSH `>=0.2.2-rc.5 <0.5.0`（`package.json` 的 `engines.dsh`；覆盖 0.4.x，0.4.1-alpha.1 下已核对所用槽位与模型目录接口仍在）。

## License

MIT