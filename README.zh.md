# @mxy-qm/dsh-memo

[English](README.md) | 中文

给 **DSH 桌面端**（DeepSeek Harness）会话头部右上角添加一个**备忘录按钮**：点开弹出当前会话的速记面板，可直接记事，并和当前会话的输入框双向互通。与会话头部其他工具按钮同排同规格（32px pill）。

**这是给用户自己的速记本**：纯客户端插件，没有模型工具、没有宿主逻辑、没有回环服务；与 agent 完全无关。

当前版本 **0.3.1**，适配 **DSH `^0.3.0-rc.2`**。

## 行为

| 元素 | 行为 |
|---|---|
| 按钮 | 32px pill + 清单图标；当前会话有条目时右上角红点徽标（99+ 封顶） |
| 面板 | 点击按钮弹出（宽 320px，锚定按钮下方右对齐、视口内钳制；点外部 / Esc / ✕ 关闭） |
| 条目 | 纯清单：文本（保留换行、自动换行）+ 相对时间；**点击整行 = 复制全文 + 填入输入框 + 移除这一条**（相当于把备忘搬进输入框），面板提示「已复制并填入」约 1.5 秒 |
| 从输入框记下 | 面板标题栏「从输入框记下」：把输入框当前内容存成一条备忘（置顶），随后**复制到剪贴板并清空输入框文字**（附件不动）；提示「已记下并复制」约 1.5 秒 |
| 移除 | hover 行尾出现 ✕，点击只删这一条（不会误触复制/填入）；不放进输入框也能直接删 |
| 输入 | 多行输入框：Enter 提交、Shift+Enter 换行、自动增高至 120px |
| 排序 | 新记的在上（创建时间倒序） |
| 上限 | 单条 ≤500 字；每会话 ≤500 条；超限提示且不写入 |

## 与输入框互通

- **读草稿**用槽位的标准 prop `useInput((state) => state?.draft ?? "")`；**写草稿**用 `inputActions.setDraft(text)`（官方：整段替换并把光标落到末尾）。都是 session 作用域槽位自带的标准 props，不需要任何私有接口或额外依赖。
- **从输入框记下**：输入框为空（或仅空白）时按钮禁用；草稿超 500 字或本会话已满 500 条时按现有规则提示，**不清空、不复制**。复制失败仍保存并清空，提示写明「复制未成功」。
- **点击备忘 = 复制 + 填入输入框 + 移除该条**：输入框为空 → 直接填入备忘全文；已有内容 → 去掉末尾空白后换行追加，不覆盖。同一 1 秒标记窗口内重复点击不重复复制/追加。
- **优雅降级**：槽位没提供 `useInput` / `inputActions` 时，标题栏按钮禁用、点击行**只复制、不移除也不填入**（时间位显示「已复制」）。

## 数据

- `localStorage` 键 `dsh.memo.v1`：按会话 id 分键存 `{ id, text, createdAt, updatedAt }`（`createSnapshotStore` 持久化），跨重启保留；
- 会话切换时按钮/徽标/面板自动跟随当前会话，各会话数据互相独立；
- 会话 fork / 交接后备忘不跟随新会话（会话 id 变化）。

## DSH 0.3.0-rc.2 适配要点

| 变更 | 原因 |
|---|---|
| `require("@deepseek-ai/dsh-client-ui-primitives/client")` | 0.3.0 起 primitives 是动态插件包，包根是空 Host 入口，浏览器半边必须走 `/client` 子路径 |
| 组件由槽位直接收到 `sessionId` | `conversation.session.header.utilities` 是 `session` 作用域槽位，框架把 `sessionId` 作为标准 prop 下发；不再读私有会话快照（`inject` 因此只剩 `slots` / `locale`） |
| 复制改用 `useClipboardCopy` | 官方 primitives 已提供剪贴板写入与「已复制」反馈，无需自维护剪贴板兜底与计时器 |
| 样式标签随 `ctx.effect` 一起回收 | 插件重载不再残留 `<style data-plugin>` |
| manifest 声明 `engines.dsh: "^0.3.0-rc.2"`、`dsh.client.inject`、cordis peer `~4.2.0` | DSH 大版本不兼容时由框架明确拒绝，避免运行时白屏 |

## 安装

### 方式一：从 Git 仓库安装（或发布 npm 后按包名安装）

在 DSH 中打开 **插件 → 添加插件**（或调用 `plugin_manager install_bundle`），填入：

- Git 仓库地址：`https://github.com/Mxy-qm/dsh-memo.git`
- 或 npm 包名（发布后）：`@mxy-qm/dsh-memo`

### 方式二：本地目录（`link:`）安装

```bash
git clone https://github.com/Mxy-qm/dsh-memo.git
```

在 DSH 中打开 **插件 → 添加插件**（或调用 `plugin_manager install_bundle`），粘贴克隆下来的本地 `dsh-memo` 目录绝对路径即可。

### 启用与生效

1. 在插件页确认 `@mxy-qm/dsh-memo` 已启用（或调用 `plugin_manager set_bundle`）。
2. DSH 0.3.0 在 HMR 开启时支持安装/启用即热加载；如果会话头部按钮没有立即出现，重启一次 DSH 即可。
3. 验收：`plugin_manager list_bundles` 中 `installed` / `enabled` / `removable` 均为 `true`、rows 含 `dsh-memo`。卸载：插件页一键移除（`localStorage` 中的旧备忘数据残留无害）。

## 目录

```text
lib/client.js        浏览器半边：词典、按钮、徽标、弹出面板、样式、localStorage 存储、与输入框互通
lib/index.js         宿主半边：空 apply（纯 UI 插件，仅为出现在 Loader / 插件清单）
cordis.patch.yml     bundle 层：insert 一行 dsh-memo（相对路径入口）
locale/en|zh.json    插件页标题 / 描述 / 中文详情页指向（meta）
icon.svg             原创便签图标
scripts/smoke.mjs    沙箱冒烟（52 用例：加载/激活/注册/渲染/增删复制/超限/输入框互通与移除/降级/会话隔离）
scripts/check.mjs    安装前自查：语法、无 BOM、manifest 契约（含 engines/inject/exports/files/license）、/client 子路径、patch 行、locale/icon
```

## 验证命令

使用本机 `node`（或 DSH 自带 Node 运行时，如 `%USERPROFILE%\.dsh\dsh-runtimes\...` / `~/.dsh/dsh-runtimes/...`）：

```bash
npm test       # 运行 node scripts/smoke.mjs（冒烟矩阵）
npm run check  # 运行 node scripts/check.mjs .（契约自查）
```

## 已知限制

- 数据在浏览器 `localStorage`：清应用数据/换机器不跟随；将来要文件化再升级宿主存储（结构不变）；
- 面板定位是自写 hook（`usePanelPosition`）：出厂 `useAnchoredPosition` 首帧量到 0 宽会把面板顶出屏幕，所以不用它；
- 输入框「追加」是经官方 `setDraft` 整段改写：已有草稿里的 `@` 引用芯片 / 引用块会变成普通文字（官方未将运行时 `appendDraft` 暴露到 `InputActions`）；
- 「从输入框记下」清空只清文字，不动草稿里的附件；
- 面板里自己写的草稿与输入框草稿互不影响（面板关闭再打开仍保留自己那段文字）；
- 依赖出厂插槽 `conversation.session.header.utilities`（`session` 作用域）与 primitives 的 `/client` 子路径；DSH 大版本变更若挪动它们，按钮消失但无其它影响。

## 许可证

本项目基于 **MIT-NC / MITNC-1.0（MIT + NO CLAUDE）** 协议（`LicenseRef-MITNC-1.0`）发布，完整条款见 [LICENSE](LICENSE)。

- **对非排除方的 MIT 宽松授权**：除排除方外的任何个人与组织均可自由使用、复制、修改、合并、发布、分发、再许可及销售本作品（个人与商业用途均允许），只需保留版权声明与第 2 条排除条款的向下传递（flow-down）。
- **No Claude 排除条款**：不向 Anthropic, PBC 及其关联方、代表其行事的人员，以及其爬虫/模型/训练/评测/蒸馏管线（含 Claude、Claude Code、ClaudeBot 等）授予任何许可或权利，并明示保留文本与数据挖掘（TDM）退出权；衍生作品须继续保留该排除条款。
- **许可性质说明**：由于包含针对特定主体的排除限制，MITNC-1.0 属于自定义**源代码可用（source-available）**许可，而非 OSI 认可的标准开源（Open Source）许可证。
