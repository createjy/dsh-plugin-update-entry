# DSH 0.2.2-rc.5 → 0.3.0-rc.2 升级指南逐条判定

> 对象：`dsh-plugin-update-entry` 1.0.5（`engines.dsh = ^0.2.2-rc.1`）
> 判定基准：官方升级指南 `deepseek-harness/docs/upgrade-guide/<version>/<change>/guide.md`（中文版 `guide.zh.md`）
> 判定日期：2026-12-15 · 语料 sha：`3c8592f5417a5cb74e52832ac656260f3a3b58ee`（该树的根 `package.json` 版本为 `0.3.0-rc.2`）

## 0. 结论摘要

| 项 | 结论 |
|---|---|
| 走廊内官方指南总数 | **94 条**（任务给的语料 `/tmp/guide-rc2/root` 只有 91 条，缺 `v0.3.0-alpha.1`、`v0.3.0-rc.1`、`v0.3.0-rc.2` 三个目录，已补齐，见 §1） |
| 判定「影响本插件」（要求改 `client.js` / `index.js` / `dsh.client` / 注册方式 / 锚点） | **0 条** |
| 判定「不适用」 | **94 条** |
| 需要改代码的位置 | 无。唯一必须改的是**声明**：`package.json:25-27` 的 `engines.dsh`（依据主机的 `engines.dsh` 安装/激活闸门，不是某条指南条目，见 §5.1） |
| 顺带必须改的测试 | `test/engines.test.mjs:28` 目前断言 `0.3.0-rc.1` 必须被**拒绝**，改 `engines.dsh` 后该用例会失败，必须同步改（见 §5.2） |
| 环境阻塞项 | 本机 `node -v` = **v26.12.1**，不满足 DSH 0.3.0-rc.2 的 `engines.node = ^24.22.3 || >=26.13.1`（`semver.satisfies` 实测 `false`）；真机冒烟前必须切换 Node（见 §5.3） |

**一句话**：这条走廊没有任何一条官方指南要求 Client 插件改注册方式、改 `dsh.client` 声明、改 DOM 锚点或改 `pluginManager` 系列 Remote 的字段；适配工作量集中在 `engines.dsh` 声明与随之而来的 `test/engines.test.mjs` 负例，以及宿主的 Node 版本前提。

## 1. 语料完整性（必须先看）

任务给的语料 `/tmp/guide-rc2/root/` 共 91 份，覆盖到 `v0.2.3-alpha.4`，**不含走廊终点**。用 `api.github.com` 列目录确认上游存在三个额外版本目录（`raw.githubusercontent.com` 与 `api.github.com` 在本机可达，`github.com` 直连不通）：

```
GET /repos/deepseek-ai/deepseek-harness/contents/docs/upgrade-guide?ref=3c8592f5417a5cb74e52832ac656260f3a3b58ee
→ ... v0.2.3-alpha.4 · v0.3.0-alpha.1 · v0.3.0-rc.1 · v0.3.0-rc.2
```

补齐明细（已存 `/tmp/guide-rc2/extra/`）：

| 版本 | 变更 | 抓取来源 |
|---|---|---|
| `v0.3.0-alpha.1` | `client-ui-rewind-removed` | `raw.githubusercontent.com/.../3c8592f.../docs/upgrade-guide/v0.3.0-alpha.1/client-ui-rewind-removed/guide.zh.md`（2810 B） |
| `v0.3.0-rc.1` | `cua-bundle-retired` | 同路径 `.../v0.3.0-rc.1/cua-bundle-retired/guide.zh.md`（1358 B） |
| `v0.3.0-rc.2` | `cua-native-cleanup` | 同路径 `.../v0.3.0-rc.2/cua-native-cleanup/guide.md`（1661 B，该条只有英文版 `guide.md`，`guide.zh.md` 上游不存在/抓取超时） |

所以本报告按 **94 条**判定，其中 3 条是本报告新增的、语料里原本没有的。**若只按 91 条交付，走廊终点的三条会缺判**，但这三条经逐条核对仍全部「不适用」（§2 末三行）。

## 2. 插件侧形态事实（判定基准，可复现）

| 代号 | 事实 | 位置 / 复现方式 |
|---|---|---|
| **F1** | Host 半边是空 `apply()`，不注册任何 Host 符号 | `index.js:9` `export function apply() {}` |
| **F2** | `client.js` 全文 **0 条** `import`/`require`；不 import React、不 import 任何 `@deepseek-ai/*` 运行时包 | `grep -nE '^\s*(import\|export)\s' client.js` → 空；`grep -n 'require(' client.js` → 空；`grep -c react client.js` → 0；`ui-slots`/`ui-primitives`/`ui-dockkit`/`ui-plugin-manager` 在 `client.js` 内均 0 命中 |
| **F3** | DOM 锚点表只有 9 项，靠语义 `data-*` 属性与类名子串，**不含 `>` 直接子代组合器** | `client.js:391-401`：`scope:'[data-plugin-body]'`、`scopeAlt:'[data-plugin-panel]'`、`card:'li[data-plugin-package]'`、`end:'[class*="cardEnd"]'`、`badge:'[class*="statusTag"]'`、`toggle:'[class*="bundleToggle"]'`、`switch:'[role="switch"]'`、`toolbar:'[data-plugin-toolbar]'`、`note:'[class*="updatesNote"]'` |
| **F4** | 注册方式是 `window.__ModuleLoader__.load({id, factory})`，整包在 `;(function(){…})()` 内，并只吞本包 id 的 `duplicate factory registration` | `client.js:33`（IIFE）、`client.js:366`（`REGISTRATION`）、`client.js:3108`、`client.js:3109-3112`（吞错） |
| **F5** | `package.json` 里与宿主相关的只有三处：`dsh.bundle.patch`、`dsh.client`（`platform:web` / `immediately:true` / `inject:["@deepseek-ai/dsh-client-ui-plugin-manager"]`）、`engines.dsh ^0.2.2-rc.1`；**没有 `engines.node`，没有 `react`/`react-dom` 依赖** | `package.json:13-24`、`package.json:25-27`、`package.json:62-66`（devDeps 只有 `@deepseek-ai/cordis`、`jsdom`、`semver`） |
| **F6** | 传输三层：`ctx.get('remote.pluginManager')` → `connection.rpc.call('/api', 'pluginManager/<method>', {args})` → `POST /api/pluginManager/<method>`；用到 `listBundles` / `listVersions` / `updateBundle` / `pluginInventory/list` | `client.js:950`（rpc）、`client.js:952-954`、`client.js:969-980`（POST 信封 `{type:'client-request', rpcId, method, payload:{args}}`）、`client.js:989-991`、`client.js:2131`、`client.js:2137-2148` |
| **F7** | 只**订阅**宿主事件，不 emit：`bus.$on('plugin-manager/update-state', …)`；全文 `ctx.emit` 0 命中；`stopEvents()` 只在 fiber 清理里调用，不在 dispatch 中 dispose | `client.js:920`、`client.js:904-914`（effect 清理）；`grep -c 'ctx.emit' client.js` → 0 |
| **F8** | 语言与主题：只用 `ctx.locale.register(NS, DICT)` 与 `service.locale.bind(NS)`；样式只用 `--dsw-*` CSS 变量（24 个不同 token），不调用 `ctx.theme`、不注册 slot 组件 | `client.js:886`、`client.js:3078`（`inject:['locale']`）、`grep -o '\-\-dsw-[a-z0-9-]*' client.js \| sort -u \| wc -l` → 24 |
| **F9** | 不注册 React/slot：`ctx.slots` 0 命中；DOM 注入靠 `MutationObserver` 观察 `document.body`（`childList:true, subtree:true`）后自行插入节点，锚点消失即整体不做（fail-closed） | `client.js:1043-1044`、`client.js:1074-1101`、`client.js:1-16`（文件头契约注释） |
| **F10** | 不碰的命名空间（全部 0 命中）：`ctx.rewind`、`ctx.sessionQuery`、`ctx.sessionData`、`execHost`、`forgePanel`、`cua.`、`ctx.emit`、`ctx.slots` | `grep -c` 逐个实测为 0（见 F2/F7/F9） |
| **F11** | 不引用任何被退役的 bundle 包名：`personalized`、`deepseek-chat-import`、`dsh-cua`、`office` 在 `client.js` 内 0 命中 | `grep -ci` 实测 0 |

## 3. 逐条判定表（94 条，一条不漏）

判定依据列使用 §2 的事实代号 + 分组（分组定义见 §4）。判定只有两值：**影响** / **不适用**。

### 3.1 `0.2.2-rc.5`（14 条）

| # | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|
| 1 | `archive-worktrees-without-sandbox-policy` | 归档 Session 视为授权删除检出目录，清理不再读沙箱策略 | 不适用 | G2 · F1/F2 |
| 2 | `compaction-summary-preview` | 压缩标记改带 `summaryEventSeq`，视图数据去掉 `summary` 字段 | 不适用 | G2 · F1 |
| 3 | `cua-activity-helper` | macOS CUA 握手新增 `recentActivityWindowMs` | 不适用 | G1 · F10（`cua.` 0） |
| 4 | `cua-held-inputs` | CUA 程序结束后报告跨回合仍按住的键/按钮 | 不适用 | G1 · F10 |
| 5 | `cua-system-input` | `useSystemPointer`→`useSystemInput`、`systemPointer`→`systemInput` 等改名 | 不适用 | G1 · F10 |
| 6 | `independent-action-cards` | Action 卡片跨后续轮次保持可操作 | 不适用 | G9 · F1 |
| 7 | `list-agents-capacity` | `list_agents` 结构化结果改为 `{ running, limit, agents }` | 不适用 | G9 · F1（本插件不调工具） |
| 8 | `office-single-skill` | 四个 Office 技能合并为单个 `office` | 不适用 | G9 · F1 |
| 9 | `personalized-recommendations-bundle-retired` | 移除「个性化推荐」bundle 及其 patch | 不适用 | G8 · F11（包名 0 命中） |
| 10 | `pi-image-resize-defaults` | 请求图片区分 `maxImageBytes` 硬上限与软目标 | 不适用 | G3 · F1 |
| 11 | `ptc-default-scoped-repl` | PTC 执行模式默认改 `persistent-in-memory` | 不适用 | G3 · F1 |
| 12 | `sdk-prompt-time-zone` | SDK prompt 默认上报进程时区 | 不适用 | G9 · F1 |
| 13 | `session-query-inspect-session-removed` | 移除 `ctx.sessionQuery.inspectSession` | 不适用 | G2 · F10（`sessionQuery` 0） |
| 14 | `system-prompt-integrations` | `system/message` 改为章节增量更新 | 不适用 | G9 · F1 |

### 3.2 `0.2.3-alpha.1`（1 条）

| # | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|
| 15 | `node-24-22-3` | DSH 要求 Node `^24.22.3 \|\| >=26.13.1`（内置 undici 含 2026-11 安全修复） | 不适用（插件代码）+ 环境前提 | F5（`package.json` 无 `engines.node`；`client.js` 只用浏览器 API，`index.js` 空 apply，均不依赖特定 Node 版本）。但**本机 Node v26.12.1 不满足该范围**，属冒烟前置条件，见 §5.3 |

### 3.3 `0.2.3-alpha.2`（30 条）

| # | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|
| 16 | `apply-patch-default-on` | `tool-fs.applyPatch` 默认改为开启 | 不适用 | G3 · F1 |
| 17 | `bundle-row-package-selection` | bundle 插入的插件行改加载「bundle 自己声明的那份包」，不再被 `<profile>/node_modules` 副本替换 | 不适用 | G8 · 见 §4.5 逐条复核 |
| 18 | `client-packages-dynamic-plugins` | `ui-slots`/`ui-primitives`/`ui-dockkit` 改为 `immediately: true` 动态插件包 | 不适用 | G5 · 见 §4.1 逐条复核 |
| 19 | `conversation-focus-kinds` | `ConversationViewRequest.focus` 由字符串改为带 `kind` 的 `ConversationFocus` | 不适用 | G5 · F9（不注册 View Definition） |
| 20 | `cordis-inspect-providers-host-runner` | Host 检查提供方移入 `cordis-host-runner` | 不适用 | G9 · F1 |
| 21 | `cua-macos-show` | 新增 `app.show()` / `window.show()` | 不适用 | G1 · F10 |
| 22 | `cua-windows-partial-observations` | Windows `getState` 可返回部分树 + `hasUnreadRows` | 不适用 | G1 · F10 |
| 23 | `desktop-channel-convergence` | Desktop 更新渠道默认收敛到 `stable` 并需显式解锁 | 不适用 | G9 · F1/F5（本插件不碰 Desktop settings） |
| 24 | `factory-content-roots` | Factory 渲染新增根元素 `[data-slot-factory="…"]` | 不适用（含冒烟注记） | G5 · F3（选择器无 `>`，不落在 slot 出口；该新增元素只影响 slot 出口内的直接子代选择器）。冒烟见 §6 |
| 25 | `forge-local-changes-head` | `forgePanel.diffBases(session, head, query)` 等新增 `head` | 不适用 | G4 · F10（`forgePanel` 0） |
| 26 | `forge-review-lists-host-scope` | `forgePanel.reviewLists` 参数改为 `ForgeReviewRepository`（必填 `host`） | 不适用 | G4 · F10 |
| 27 | `forge-viewer-list-rows` | `ChangeRequestSummary` 去掉 `closingIssues` | 不适用 | G4 · F10 |
| 28 | `general-settings-group-slots` | 部分内置设置行从 `settings.general.item` 移到分组 slot | 不适用 | G5 · F9（`ctx.slots` 0） |
| 29 | `headless-session-preset` | `--session-id` 改经 `agentPresets` 服务读取 | 不适用 | G2 · F1 |
| 30 | `hoc-slot-children-outlet` | `hoc` 层 children 外包一层 `[data-slot-children="key"]` | 不适用（含冒烟注记） | G5 · F3/F9。冒烟见 §6 |
| 31 | `invalid-tool-arguments-code` | 非法工具参数改报 `INVALID_TOOL_ARGUMENTS` | 不适用 | G3 · F1 |
| 32 | `list-item-roots` | `list` slot 每条贡献新增 `[data-slot-item]` 行根 | 不适用（含冒烟注记） | G5 · F3（本插件不查询 slot 出口）。冒烟见 §6 |
| 33 | `office-tools-renamed-document` | `dsh-tool-office`→`dsh-tool-document`，工具改 `document_*` | 不适用 | G9 · F1 |
| 34 | `react-19-client-runtime` | 客户端插件运行在 React 19.3 上，`@types/react` 19.3 | 不适用 | G5 · 见 §4.2 逐条复核 |
| 35 | `responsive-standard-props` | `GlobalStandardProps` 增加 `useMediaQuery` / `useMobile` | 不适用 | G5 · F2/F9（不写 Slot 组件） |
| 36 | `sdk-cordis-inspect` | `sdk` profile 挂 `cordis-host-runner` + `tool-cordis` | 不适用 | G9 · F1 |
| 37 | `session-panel-indicators` | 会话面板开关角标改为共用 6×6 容器，不再为元素设样式 | 不适用 | G5 · F9 |
| 38 | `slot-class-name-props` | `contextMenu.button` 与首屏品牌标志移除 `className` prop | 不适用 | G5 · F9 |
| 39 | `sqlite-event-rows` | SQLite Session 存储改为每事件一行，`frameEvents` 取消 | 不适用 | G2 · F1 |
| 40 | `theme-standard-prop` | Slot 组件新增**必需** `useTheme` 标准 prop，插件不再注入私有主题源 | 不适用 | G5 · F8/F9（本插件不注册 Slot 组件，不注入主题源；用 `--dsw-*` CSS 变量，本条不动 token 名）。冒烟见 §6 |
| 41 | `time-context-reminder` | `time-context` 读数改用 `<system-reminder>` 包裹 | 不适用 | G9 · F1 |
| 42 | `tool-registry-roots` | 工具执行器改为根注册表（`native-tool-registry` / `ptc-tool-registry`） | 不适用 | G3 · F1/F10 |
| 43 | `voice-input-cloud-default` | 语音输入默认 `auto`（cloud 优先） | 不适用 | G9 · F1 |
| 44 | `windows-cua-identities` | Windows 应用权限标识与 `getApp` 权限属性 | 不适用 | G1 · F10 |
| 45 | `workspace-changes-timeout` | 工作区改动的 git 命令超时 `30000`→`3000` | 不适用 | G2 · F1 |

### 3.4 `0.2.3-alpha.3`（24 条）

| # | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|
| 46 | `chat-node-presentation-hook` | `conversation.chat.node` renderer 由槽位提供 `usePresentation`，删除 `PresentationInjected` | 不适用 | G5 · F9 |
| 47 | `cordis-emit-error-isolation` | `ctx.emit()` 运行全部监听器，同步错误合并为 `AggregateError`，拒绝记日志 | 不适用 | G6 · 见 §4.3 逐条复核 |
| 48 | `cordis-listener-removal-snapshot` | 活跃 dispatch 中先被注销的监听器不再执行 | 不适用 | G6 · 见 §4.4 逐条复核 |
| 49 | `cua-application-authorization` | helper `getApp` 省略 `authorization.persistable`，握手仍用协议 1 | 不适用 | G1 · F10 |
| 50 | `cua-macos-other-spaces` | macOS CUA 处理其他 Space 的窗口 | 不适用 | G1 · F10 |
| 51 | `cua-macos-window-obscured` | 被遮挡的指针目标改为可派发并报告遮挡 | 不适用 | G1 · F10 |
| 52 | `cua-system-input-default` | 省略 `blockSystemInput` 时默认禁止显式系统输入 | 不适用 | G1 · F10 |
| 53 | `desktop-files-remote` | 原生文件操作移出 `session` 命名空间到 `desktopFiles/*` | 不适用 | G9 · F1（不调 `session/*`） |
| 54 | `desktop-three-channels` | 桌面版新增公开 `develop` 渠道 | 不适用 | G9 · F1 |
| 55 | `directory-picker-composition` | `directory-picker` 改为常驻注册的 Factory | 不适用 | G5/G9 · F9 |
| 56 | `environment-protocol-1` | 执行环境 daemon 线协议改为 `{major:1,minor:…}` | 不适用 | G7 · F10（`execHost`/`environment` 0） |
| 57 | `liveshare-plugin-offer-waits-for-bundles` | LiveShare 等插件管理器报告 bundle 列表后才开放插件方法 | 不适用 | G8 · 见 §4.6 逐条复核 |
| 58 | `macos-cua-foreground-input` | macOS 前台动作前的输入空隙检查与复查节奏 | 不适用 | G1 · F10 |
| 59 | `message-feedback-live-sessions` | 消息反馈改走活跃 Session 的 `messageFeedback/*` | 不适用 | G2 · F1 |
| 60 | `models-remote` | 设置控制器经 `models` Remote 提供目录与默认模型 | 不适用 | G9 · F1 |
| 61 | `pi-ai-model-catalog` | pi-ai 1.3.0→1.8.0 模型目录增删 | 不适用 | G3 · F1 |
| 62 | `pi-ai-request-defaults` | pi-ai 1.8.0 请求默认值变更 | 不适用 | G3 · F1 |
| 63 | `ptc-state-loss` | 持久 PTC 提供方改发 `ptc-runtime/state-lost` 提醒 | 不适用 | G3 · F1 |
| 64 | `session-construction-data` | 移除 `Session.create` / `fromRestore` / `SessionStore.create` 等 | 不适用 | G2 · F1 |
| 65 | `session-data-package` | 新增 `@deepseek-ai/dsh-session-data` 数据层与 `ctx.sessionData` | 不适用 | G2 · F10（`sessionData` 0） |
| 66 | `session-empty-seed` | 空 seed 创建的 Session 日志为空 | 不适用 | G2 · F1 |
| 67 | `session-panel-indicator-removed` | 会话面板开关不再声明 `indicator` 插槽 | 不适用 | G5 · F9 |
| 68 | `session-store-package` | `@deepseek-ai/dsh-session` 拆出 `dsh-session-store` 提供 `ctx.sessions` | 不适用 | G2 · F1 |
| 69 | `tool-call-parent` | `ToolExecutionInput.parent` 改为 `ToolCallParent`（`{token, environment}`） | 不适用 | G3 · F1 |

### 3.5 `0.2.3-alpha.4`（22 条）

| # | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|
| 70 | `agent-creation-registry` | `AgentLoop.createAgent/resume/createFromData` 移入 `ctx.agents` | 不适用 | G2 · F1 |
| 71 | `app-cast-frame-rate` | 应用投屏 `frameRate` 默认 `30`→`15` | 不适用 | G1 · F10 |
| 72 | `cua-macos-window-watches` | `recentActivityWindowMs` 默认改为当次操作起 30000 ms | 不适用 | G1 · F10 |
| 73 | `cua-windows-user-active` | Windows 桌面动作可能返回 `USER_ACTIVE` | 不适用 | G1 · F10 |
| 74 | `declarative-agent-config` | `dsh-agent-loop` 不再接受声明式 `agents` 数组 | 不适用 | G2 · F1 |
| 75 | `deepseek-chat-import-bundle-retired` | 移除「DeepSeek 会话导入」bundle 角色 | 不适用 | G8 · F11（包名 0 命中） |
| 76 | `exec-host-rename` | `dsh-environment`→`dsh-exec-host`，`ctx.execHosts`、`exec-hosts/change` | 不适用 | G7 · F10 |
| 77 | `exec-host-ssh-bootstrap-settings` | SSH ripgrep 下载设置移入 `bootstrap` | 不适用 | G7 · F1 |
| 78 | `exec-host-ssh-node-runtime` | SSH 执行主机默认准备受管 Node | 不适用 | G7 · F1 |
| 79 | `forge-tool-missing-failure` | `ForgeFailure.code`/`ForgeReadiness.state` 新增 `tool-missing` | 不适用 | G4 · F10 |
| 80 | `forge-viewer-list-queries` | `ForgeViewerQuery` 新增必填 `state`/`order`/`author` | 不适用 | G4 · F10 |
| 81 | `pi-ai-1-9-model-catalog` | pi-ai 1.8.0→1.9.0 模型目录增删 | 不适用 | G3 · F1 |
| 82 | `projection-cache-cached-snapshot-options` | 投影缓存去掉 `cachedPredecessorTitle`，改 `getProjectionsFromCache` | 不适用 | G2 · F1 |
| 83 | `ptc-bootstrap-protocol` | `PROGRAM_PROTOCOL_VERSION` 5→6（`disableNodeApi`） | 不适用 | G3 · F1 |
| 84 | `session-data-service-binding` | `new ArraySessionData(log, service)` 需显式绑定服务 | 不适用 | G2 · F1 |
| 85 | `session-panel-activities-api` | `ctx.sessionActivities`→`ctx.sessionPanelActivities` | 不适用 | G5 · F9 |
| 86 | `session-projection-publication` | 投影变更通知按被驱动事件两遍驱动 | 不适用 | G2 · F1 |
| 87 | `session-projection-stopped-units` | 投影读取报告停止单元而不是抛错 | 不适用 | G2 · F1 |
| 88 | `session-state-map` | Session 状态改经 `ctx.sessionData.register({key,init,apply,…})` | 不适用 | G2 · F10 |
| 89 | `subagent-continuable-provider` | 移除 `SubagentProvider.prepareContinuable()`，改 `continuable: true` | 不适用 | G2 · F1 |
| 90 | `unrecorded-session-preset` | 无预设记录的会话在 Web 首轮记录预设 | 不适用 | G2 · F1 |
| 91 | `working-directory-context-plugin` | `Current working directory` 行移到 `@deepseek-ai/dsh-working-directory-context` | 不适用 | G9 · F1 |

### 3.6 `0.3.0-alpha.1` / `0.3.0-rc.1` / `0.3.0-rc.2`（各 1 条，本报告补齐）

| # | 版本 | 变更 | 一句话内容 | 判定 | 依据 |
|---|---|---|---|---|---|
| 92 | `v0.3.0-alpha.1` | `client-ui-rewind-removed` | 移除实验性 `@deepseek-ai/dsh-client-ui-rewind` bundle、`ctx.rewind` 服务与 `rewind` Remote，以及已发送消息下的撤回控件 | 不适用 | G5 · F10（`ctx.rewind` 0 命中）；本插件未安装该 bundle，`cordis.patch.yml:1-4` 只插入自己的 `id: plugin-update-entry` 行，`package.json:13-24` 的 `dsh.client.inject` 也不含它；指南自己也写明「未安装或引用…的部署不受影响」 |
| 93 | `v0.3.0-rc.1` | `cua-bundle-retired` | 自动电脑操作从可选 `@deepseek-ai/dsh-cua-bundle` 移入内置插件配置（`ui-cua.enabled`，默认关闭） | 不适用 | G1 · F10（`cua.` 0）；本插件不在插件页新增行，只往既有 `li[data-plugin-package]` 行里插自己的按钮（F3），CUA 行是否存在不影响锚点解析 |
| 94 | `v0.3.0-rc.2` | `cua-native-cleanup` | CUA 包移出 `packages/experimental/` 后旧 native 产物阻塞 `make clean` | 不适用 | G1 · 本插件是外部插件包，不在 DSH 源码树内构建，该指南只影响从源码构建 DSH 的人 |

## 4. 「不适用」分组依据（点名清单）

每个分组给出「为什么这一组一定不适用」的插件侧事实。表中每行的依据列已标分组号，所以每条变更都能追到组。分组编号只用于归类依据，不是互斥划分（例如 #55 同时涉及 G5 与 G9，涉及同一行的两处说明在两组的清单里都会点名），行与组的最终对应以判定表「依据」列为准。

### G1 · CUA / 桌面自动化
`cua-activity-helper`、`cua-held-inputs`、`cua-system-input`(#3-5)、`cua-macos-show`、`cua-windows-partial-observations`、`windows-cua-identities`(#21,22,44)、`cua-application-authorization`、`cua-macos-other-spaces`、`cua-macos-window-obscured`、`cua-system-input-default`、`macos-cua-foreground-input`(#49-52,58)、`app-cast-frame-rate`、`cua-macos-window-watches`、`cua-windows-user-active`(#71-73)、`cua-bundle-retired`、`cua-native-cleanup`(#93,94)。
事实：`client.js`/`index.js` 全文 `cua.` 0 命中，无 `app.*`/`window.*` 桌面调用（F10）。

### G2 · Session / 投影 / 持久化数据层
`archive-worktrees-without-sandbox-policy`、`compaction-summary-preview`(#1,2)、`session-query-inspect-session-removed`(#13)、`headless-session-preset`(#29)、`sqlite-event-rows`(#39)、`workspace-changes-timeout`(#45)、`message-feedback-live-sessions`(#59)、`session-construction-data`、`session-data-package`、`session-empty-seed`、`session-store-package`(#64-66,68)、`agent-creation-registry`、`declarative-agent-config`、`projection-cache-cached-snapshot-options`、`session-data-service-binding`、`session-projection-publication`、`session-projection-stopped-units`、`session-state-map`、`subagent-continuable-provider`、`unrecorded-session-preset`(#70,74,82,84,86-90)。
事实：Host 半边空实现（F1）；`sessionQuery`/`sessionData` 0 命中（F10）；不 import 任何 session 包（F2）。本插件的"版本列表"来自 `pluginManager/listVersions`，与 Session 数据层无关（F6）。

### G3 · 工具 / PTC / pi-ai
`pi-image-resize-defaults`、`ptc-default-scoped-repl`(#10,11)、`apply-patch-default-on`、`invalid-tool-arguments-code`、`tool-registry-roots`(#16,31,42)、`pi-ai-model-catalog`、`pi-ai-request-defaults`、`ptc-state-loss`、`tool-call-parent`(#61-63,69)、`pi-ai-1-9-model-catalog`、`ptc-bootstrap-protocol`(#81,83)。
事实：F1（无 Host 逻辑）+ `tool-registry`/`tool-fs` 0 命中（F10）；不定义工具、不跑 PTC 程序。

### G4 · Forge
`forge-local-changes-head`、`forge-review-lists-host-scope`、`forge-viewer-list-rows`(#25-27)、`forge-tool-missing-failure`、`forge-viewer-list-queries`(#79,80)。
事实：`forgePanel` 0 命中（F10）；不 import `@deepseek-ai/dsh-experimental-forge`（F2）。

### G5 · Client UI / Slot / React 组件契约
`client-packages-dynamic-plugins`(#18)、`conversation-focus-kinds`(#19)、`factory-content-roots`(#24)、`general-settings-group-slots`(#28)、`hoc-slot-children-outlet`(#30)、`list-item-roots`(#32)、`react-19-client-runtime`(#34)、`responsive-standard-props`(#35)、`session-panel-indicators`(#37)、`slot-class-name-props`(#38)、`theme-standard-prop`(#40)、`chat-node-presentation-hook`(#46)、`directory-picker-composition`(#55)、`session-panel-indicator-removed`(#67)、`session-panel-activities-api`(#85)、`client-ui-rewind-removed`(#92)。
事实：这批全是 React 组件 / Slot 注册 / 标准 props 的契约。本插件**不 import React、不 import ui-slots/ui-primitives/ui-dockkit、不调用 `ctx.slots`**（F2/F9），它用原生 DOM 往官方插件页的行里插节点（F3/F9）。因此组件层契约变化既不要求它改代码，也不会通过 React 类型/`tsc` 打到它（本仓库没有 `tsc` 步骤，`package.json:57-60` 只有 `node --test` 与 DOM harness）。

### G6 · Cordis 事件分发语义
`cordis-emit-error-isolation`(#47)、`cordis-listener-removal-snapshot`(#48)。
事实：本插件只做**订阅方**，不调 `ctx.emit`（F7）；`stopEvents()` 在 fiber 清理里调用，不在同一次 dispatch 中 dispose 自己（`client.js:904-914`）。指南给的影响面是「调用并捕获 `ctx.emit` 监听器错误」「在同一次分发中注销监听器 / 解析 `ctx.events.dispatch()`」的代码，两类都不成立。

### G7 · 执行环境 / exec-host / SSH
`environment-protocol-1`(#56)、`exec-host-rename`、`exec-host-ssh-bootstrap-settings`、`exec-host-ssh-node-runtime`(#76-78)。
事实：`execHost` 0 命中（F10）；F1。

### G8 · bundle 生命周期与 profile 装配
`personalized-recommendations-bundle-retired`(#9)、`bundle-row-package-selection`(#17)、`liveshare-plugin-offer-waits-for-bundles`(#57)、`deepseek-chat-import-bundle-retired`(#75)。
事实：本插件不引用被退役的 bundle 包名（F11）；它自己的行由 `cordis.patch.yml:1-4` 插入，且不 import 任何 `@deepseek-ai/*` 运行时包（F2），所以「bundle 的行加载 bundle 自己那份包」的规则变化对它没有可观测差异。

### G9 · 其余 Host 行为 / 文档 / 设置
`independent-action-cards`、`list-agents-capacity`、`office-single-skill`、`sdk-prompt-time-zone`、`system-prompt-integrations`(#6-8,12,14)、`cordis-inspect-providers-host-runner`、`desktop-channel-convergence`、`office-tools-renamed-document`、`sdk-cordis-inspect`(#20,23,33,36)、`time-context-reminder`、`voice-input-cloud-default`(#41,43)、`desktop-files-remote`、`desktop-three-channels`、`models-remote`(#53,54,60)、`working-directory-context-plugin`(#91)。
事实：F1（Host 空实现）+ F2（不 import 相关包）。

### 4.x 六条重点复核

**4.1 `client-packages-dynamic-plugins`（#18）——复核原判：仍为「不适用」**
指南改的是 DSH 自己三个包的**包根形态**：包根在 Node 里变成只导出空 `apply` 的 Host 入口，`__$dsh_client_module_manifest` 导出取消，推荐写法改成 `<包名>/client`；同时明确保留了两条兼容承诺——「已构建插件的 `require('<包名>')` 从模块表拿到的导出与 `require('<包名>/client')` 相同」，且「现有的包根 import 和扩展仍能编译，在浏览器中也仍能加载」。影响面被指南自己限定为「在 Node 中运行这些包的代码或读取 manifest 导出的测试和工具，以及组合完整 Web 客户端的自定义 `cordis.yml`」。本插件不 import 这三个包中的任何一个（`ui-slots`/`ui-primitives`/`ui-dockkit` 在 `client.js` 0 命中，F2），也不是自定义 Web 组合（没有自己的 `cordis.yml`），所以三条影响面都不成立。**注意**：`dsh.client.inject` 里那个 `@deepseek-ai/dsh-client-ui-plugin-manager`（`package.json:20-22`）不在本条变更的三个包之内，94 条指南对它 0 命中。

**4.2 `react-19-client-runtime`（#34）——复核原判：仍为「不适用」**
指南的影响面是「从共享模块表导入 `react` / `react/jsx-runtime` / `react-dom` / `react-dom/client` 的客户端插件」，迁移第 1 步是「在每个客户端插件的 manifest 中，把 `react` 与 `react-dom` 设为 `^19.3.1`，把 `@types/react` 与 `@types/react-dom` 设为 `~19.3`」，第 2 步是「删除插件自带的 React 副本」。本插件的 `package.json` 里**没有** `react`/`react-dom` 任何条目（`dependencies` 不存在，`devDependencies` 只有 `@deepseek-ai/cordis`/`jsdom`/`semver`，`package.json:62-66`），`client.js` 里 `react` 0 命中（F2）——既没有副本可删，也没有声明可改。指南列的已移除 API（`ReactDOM.render`、`findDOMNode`、字符串 ref、`propTypes`、`defaultProps` 等）本插件一个都没用，因为它根本没有 React 代码。原判成立。

**4.3 `cordis-emit-error-isolation`（#47）——不适用**
本插件不调用 `ctx.emit`（F7），不在插件代码里捕获监听器错误类型，也不依赖进程级 `unhandledRejection`；指南影响面三条一条不沾。**遗留观察**（不构成本次适配项）：`client.js:920` 的监听器体 `advance(payload)` 若同步抛出，在旧语义下会打断同一次 emit 的后续监听器，在新语义下会以 `AggregateError` 抛给发起方——两种都属"我们自己抛错"，与本条升级无关；若要更稳，可另行在 `advance` 外加一层 `try/catch`，但不属于本走廊的必需改动。

**4.4 `cordis-listener-removal-snapshot`（#48）——不适用**
影响面是「在同一次分发中由另一个监听器注销某监听器、或 dispose 其所属 fiber 的插件」，以及「在后续移除之前就解析 `ctx.events.dispatch()` 的代码」。本插件只在 fiber 清理时 `stopEvents()`（`client.js:904-914`），没有 `ctx.events.dispatch()` 调用（0 命中）。

**4.5 `bundle-row-package-selection`（#17）——不适用**
指南改的是 Loader **行**加载哪份包（bundle 在 `dependencies`/`optionalDependencies` 里声明过的包，行改加载 bundle 自己那份）。本插件的行由自己的 `cordis.patch.yml` 插入、包名 `dsh-plugin-update-entry` 由 profile 的 `node_modules` 提供；`package.json` 没有声明任何 `@deepseek-ai/*` 运行时依赖（F2/F5），因此不存在"被 bundle 的同名副本替换"的场景。指南也明确「已安装插件自己的 import 不变」。

**4.6 `liveshare-plugin-offer-waits-for-bundles`（#57）——不适用**
这条改的是 LiveShare 属主主机的时序（等插件管理器报告就绪的 bundle 列表）。它不改 `pluginManager` 的任何方法签名或字段，也不改插件页 DOM。本插件读 `listBundles`（F6）的行为不受影响。

## 5. 「影响」项（0 条）与真正的适配动作

**走廊 94 条里没有一条要求本插件改代码。** 所以本节没有"官方修法原文摘录对应的代码行"可列。但把插件从 0.2.2-rc.5 装到 0.3.0-rc.2 上，有两件事**必须**做，它们的依据不是某条指南条目，而是宿主契约与环境：

### 5.1 `engines.dsh` 必须从 `^0.2.2-rc.1` 改到覆盖 `0.3.0-rc.2`
- 现状：`package.json:25-27` → `"engines": { "dsh": "^0.2.2-rc.1" }`。
- 实测（本机 `node -e` 用仓库自带 `semver`，`includePrerelease:true`）：
  - `^0.2.2-rc.1` 对 `0.3.0-rc.2` = **false**（`^0.2.x` 的上界是 `<0.3.0`）；
  - `^0.3.0-rc.2` 对 `0.3.0-rc.2` = **true**，对 `0.2.2-rc.5` = false。
- 为什么必须改：宿主用 `engines.dsh` 做安装/激活闸门（本会话 `plugin_manager` 工具契约原文：「Unmet DSH version requirements (engines.dsh, else DSH peer dependencies) block installation and activation」），仓库自己的测试注释也写明「DSH refuses to install a plugin whose `engines.dsh` range rejects the running build」（`test/engines.test.mjs:7-8`）。走廊里能佐证"运行时确实做版本校验"的指南是 `v0.3.0-alpha.1/client-ui-rewind-removed`：「已安装的 `0.3.0-alpha.1` registry 副本无法通过运行时的 peer 版本校验」。
- 具体改哪一行：`package.json:26`。要覆盖整条走廊则用 `^0.3.0-rc.2`（只接受 0.3.0 起）或 `>=0.2.2-rc.1 <0.4.0-0`（同时接受 0.2.2-rc.5 与 0.3.0-rc.2，实测两者皆 true）。选哪个是发布策略问题，不是指南要求。
- 注意 `includePrerelease` 不会被自动加上：范围必须写成能匹配 prerelease 的形式（仓库既有注释 `test/engines.test.mjs:9-11` 已说明宿主用 `includePrerelease: true` 求值）。

### 5.2 改 `engines.dsh` 会打破一条现有测试，必须同步改
`test/engines.test.mjs:28` 现在断言：
```js
assert.equal(accepts('0.3.0-rc.1'), false, 'next minor may break the card DOM');
```
以及 `test/engines.test.mjs:19-22` 的四个正例（`0.2.2-rc.1`/`0.2.2-rc.2`/`0.2.2-rc.5`/`0.2.3`）。
只要 `engines.dsh` 改成覆盖 0.3.0 的范围，第 28 行必失败；第 19-22 行是否失败取决于最终范围（若选 `^0.3.0-rc.2`，四条正例全失败）。**这是本走廊唯一会因适配而"必须动"的既有测试**。

### 5.3 环境前提：Node 版本不达标（不是插件问题，但会挡住真机冒烟）
- DSH 0.3.0-rc.2 的 `engines.node` = `^24.22.3 || >=26.13.1`（上游根 `package.json` 实测，sha `3c8592f`；指南 `v0.2.3-alpha.1/node-24-22-3` 首次引入）。
- 本机 `node -v` = **v26.12.1**；`semver.satisfies('26.12.1','^24.22.3 || >=26.13.1',{includePrerelease:true})` = **false**（26.12.1 < 26.13.1）。
- 本机 nvm 现有：`v20.20.2`、`v24.22.0`、`v24.22.1`、`v26.12.1`。其中 `v24.22.0`/`v24.22.1` **也不满足** `^24.22.3`（差 patch）。也就是说本机目前没有任何一个满足 DSH 0.3.0-rc.2 的 Node：要么装 `v24.22.3+`，要么装 `v26.13.1+`。
- 影响面：装/启 0.3.0-rc.2 可能被闸门拒绝；`node --test` 本身在 v26.12.1 上仍可跑（纯语法/API 层面无影响）。

## 6. 三个必答问题

### a) 有没有任何一条要求 Client 插件改注册方式或 `dsh.client` 声明？
**没有。** 94 条里与客户端模块装配相关的只有 3 条，逐条都不成立：
1. `client-packages-dynamic-plugins`（#18）：只改 `ui-slots`/`ui-primitives`/`ui-dockkit` 三个包的包根形态，并显式保留浏览器侧 `require` 兼容；本插件不 import 这三个包（F2），`dsh.client.inject` 里的 `@deepseek-ai/dsh-client-ui-plugin-manager` 不在这条范围内，94 条对它 0 命中。
2. `react-19-client-runtime`（#34）：要求"manifest 里把 react/react-dom 设为 `^19.3.1`"，本插件根本没有这两个条目（F5/F2）。
3. `responsive-standard-props`（#35）第 4 步：给"自定义 Web roster"加 `@deepseek-ai/dsh-client-ui-responsive` 的 `dsh.client` 行；本插件不是 roster/组合（`package.json:13-24` 只声明自己），不启用那些插件。
注册方式 `window.__ModuleLoader__.load({id, factory})`（`client.js:3108`，F4）在 94 条中无一提及；`__$dsh_client_module_manifest` 只在 #18 里出现，且说的是那三个包自己的包根导出，不是加载器 API。

### b) 有没有任何一条改了本插件依赖的 DOM 锚点或 CSS 前缀？
**没有。** 
- 94 条中改 DOM 形状的只有 4 条：#24 `factory-content-roots`、#30 `hoc-slot-children-outlet`、#32 `list-item-roots`、#38 `slot-class-name-props`。它们新增/调整的是 **slot 出口内**的 `[data-slot-factory="…"]`、`[data-slot-children="…"]`、`[data-slot-item]` 包裹元素与 `contextMenu.button`/品牌标志的 `className` prop。
- 对 `data-plugin-package` / `data-plugin-panel` / `data-plugin-body` / `data-plugin-toolbar` 以及 `cardEnd` / `statusTag` / `bundleToggle` / `updatesNote` 四个类名，94 条指南全文 **0 命中**（`grep -c 'data-plugin'` 与 `grep -c 'cardEnd\|statusTag\|bundleToggle'` 均为 0）。
- 本插件的选择器表（`client.js:391-401`，F3）**不含 `>` 直接子代组合器**，而 4 条 slot 指南的迁移动作针对的正是"直接子代选择器"（`factory-content-roots` 迁移第 1 步原文：「更新插件 CSS 和 DOM 查询中的直接子元素选择器（`>`）」），所以即便插件页内部有 slot 出口新增包裹层，本插件按属性/类名子串的就地查询也不会失效。
- 目标版本源级复核（sha `3c8592f`，`packages/client/ui-plugin-manager/src/client/`）：`PluginManagerPage.tsx:613` 仍有 `data-plugin-package={pkg.name}`、`:1811` `data-plugin-panel`、`:1820` `data-plugin-body`、`:1840` `data-plugin-toolbar`；`css.cardEnd`(:495,:524)、`css.statusTag`(:471,:624,:626,:627,:881)、`css.bundleToggle`(:433)、`css.updatesNote`(:1841)；`PluginManagerPage.module.css` 仍定义 `.cardEnd`/`.statusTag`/`.bundleToggle`/`.updatesNote` 四个类。**结论：锚点在 0.3.0-rc.2 的源码里全部健在**（构建产物里的哈希类名仍需冒烟确认，见 §7）。
- `--dsw-*` 设计变量：94 条里只有 `session-panel-indicators` 提到两个 token 作为示例，没有一条重命名 token。

### c) 有没有任何一条改了 `listBundles` / `listVersions` / `updateBundle` / `pluginInventory` 的字段或语义？
**没有。** 94 条指南全文对这四个符号（以及事件名 `plugin-manager/update-state`）**0 命中**。
- 相邻的两条容易被误判，已单独复核：#57 `liveshare-plugin-offer-waits-for-bundles` 只让 LiveShare 等"插件管理器报告 bundle 列表就绪"，是 LiveShare 侧时序，不改方法签名/字段；#17 `bundle-row-package-selection` 改的是 Loader 行加载哪份包，与这四个 Remote 方法无关。
- 本插件的调用点（F6）：`client.js:950`（rpc 通道）、`client.js:952-954`（`listBundles`/`listVersions`/`updateBundle` 三个方法名与参数形状）、`client.js:989-991`（POST 通道同一组）、`client.js:2131`（`pluginInventory/list`）、`client.js:920`（订阅 `plugin-manager/update-state`）。这些调用**无需任何改动**。
- 一个方法学说明：指南语料只覆盖"官方记录的破坏性变更"，不覆盖未记录的字段漂移。若真机冒烟发现 `listVersions`/`listBundles` 返回形状与插件期望不符，那是"需实测"项（§7），不是指南条目。

## 7. 需要真机冒烟确认的项（指南未覆盖 ≠ 一定没问题）

以下 5 项在 94 条指南里没有对应条目，但属于本插件的运行期契约，建议冒烟时逐项过一遍：

1. **构建产物的哈希类名**：`[class*="cardEnd"]` 等依赖 CSS Modules 类名保留 `cardEnd` 子串。源码层面已确认（§6b），但 vite/tsdown 的类名生成策略变化会让子串消失——本插件对此 fail-closed（`client.js:1-16` 契约），失效表现是"按钮不出现"而不是报错，冒烟时必须肉眼确认按钮在。
2. **`dsh.client.inject` 的包是否仍在模块表里**：`@deepseek-ai/dsh-client-ui-plugin-manager`（`package.json:20-22`）。94 条没有退役它，但若该包在 0.3.0 里改了导出名，注入会挂起。真机检查 `window.__DSH_BOOT__.entries` 是否含它。
3. **`--dsw-*` 变量仍在**：CSS 用了 24 个 `--dsw-*` 变量（F8）。指南没改 token，但主题系统在 0.2.3-alpha.2 改过 `useTheme`（#40），冒烟时看暗色下按钮/弹层是否仍有颜色（缺失变量表现为透明/继承色）。
4. **`plugin-manager/update-state` 事件仍在发**：`client.js:920`。指南 0 命中该事件名。源级信号需要留意：0.3.0-rc.2 的官方插件页 `PluginManagerPage.tsx` 与 `manager-store.ts` 对字符串 `plugin-manager/update-state` **均 0 命中**——官方页面不再订阅它（改为直接调 `listVersions`/`listBundles` 重新取数）。这不等于 Host 不再发（事件可能由 Host 插件广播、官方页面只是不消费），但意味着**没有官方实现可作参照**，必须真机确认：更新一个插件时进度是否走动；若不走动，`client.js:920` 订阅处需要退回轮询兜底。
5. **`ctx.locale.register` 签名**：`client.js:886`。94 条无 `locale` 变更条目，冒烟时确认中英文案正常。

## 8. 给下游的交接清单

| 动作 | 文件:行 | 依据 |
|---|---|---|
| 改 `engines.dsh`（选 `^0.3.0-rc.2` 或 `>=0.2.2-rc.1 <0.4.0-0`） | `package.json:26` | §5.1 |
| 同步改 engines 负例/正例 | `test/engines.test.mjs:19-22`、`test/engines.test.mjs:28` | §5.2 |
| 冒烟前切 Node 到 `24.22.3+` 或 `26.13.1+` | 环境（非仓库文件） | §5.3 |
| 冒烟 5 项 | 见 §7 | §7 |
| `client.js` / `index.js` / `cordis.patch.yml` / `dsh.client` | **无需改动** | §3、§6 |

## 9. 判定方法说明（可复现）

- 语料读取：`/tmp/guide-rc2/root/<version>/<change>/guide.md`（91 份，中文版）；第 92-94 条读 `/tmp/guide-rc2/extra/<version>__<change>__guide*.md`。
- 逐条判定流程：① 读 `## 变更` 与 `## 迁移` 全文；② 抽影响面关键词（`第三方`/`外部插件`/符号名）；③ 与 §2 的插件侧事实对照；④ 只有"本插件 import 了该包 / 调用了该符号 / 处于该形态"三者之一成立才判「影响」。
- 关键 grep（在仓库根执行，结果为 0 即该符号未被使用）：
  `ctx.emit`、`ctx.slots`、`ctx.rewind`、`sessionQuery`、`sessionData`、`forgePanel`、`cua.`、`execHost`、`ui-slots`、`ui-primitives`、`ui-dockkit`、`react`、`tool-registry`、`personalized`、`deepseek-chat-import`。
  唯一非 0 的是 `pluginInventory`（8 处，都在 `client.js` 的传输层，见 F6）。
