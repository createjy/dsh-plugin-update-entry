# 宿主复核记录：DSH 0.3.0-rc.5 → 0.4.0-rc.1

> 对象：`dsh-plugin-update-entry`（复核时 1.0.8，本次升到 1.0.9）
> 基准：`docs/UPGRADE-0.3.0-rc5.md`、`docs/HOST-CONTRACT-0.3.0.md`
> 被测宿主：npm 上的 `@deepseek-ai/dsh-*@0.4.0-rc.1` tarball（解包于 `/tmp/q401/…/package`），对照基线是 `@deepseek-ai/dsh-*@0.3.0-rc.5`（`/tmp/q5b/…/package`）
> 判定日期：2026-12-28

## 0. 结论摘要

| 项 | 结论 |
| --- | --- |
| 官方升级指南新增条目 | 24 个目录，最新 `v0.4.0-alpha.3`；唯一命中的指南是 `v0.4.0-alpha.1/cordis-event-options` |
| 扫描器的 10 条 critical 命中 | **全部误报**：命中的是测试 harness 里 `import { Context, Service } from '@deepseek-ai/cordis'` 的 import 行；这些 harness 没有任何 `ctx.on()/ctx.once()` 调用，包也仍在（npm `@deepseek-ai/cordis@4.3.0`，`dsh@0.4.0-rc.1` 依赖 `~4.3.0`） |
| `engines.dsh` 是否需要改 | **否**。1.0.7 起是 `>=0.2.2-rc.1`（无上限），已覆盖 0.4.0-rc.1 |
| 真正要改的地方 | **官方插件页 UI 改版**：卡片列表 → 左侧列表 + 右侧详情。`cardEnd`/`bundleToggle`/`updatesNote` 和卡片上的状态标签全部消失，列表行改用 `updateDot` + `aria-label` 标记可更新 |
| 本次实际改动 | `client.js`：新增列表行锚点（`entryRow`/`updateDot`）、`data-row` 槽位与 `data-fixed` 浮层；`position()` 增加 `fixed` 分支；`mount()` 支持追加到行尾。另：1.0.9 带上尚未发布的 `knownUpdates`（一键更新读到的更新也挂入口）。测试新增 `test/harness/harness-rail.mjs` + 1 条 `dom` 用例。README、本文件 |
| 真机验证 | 在 `DSH_HOME=/private/tmp/rc1-smoke-home` 起了一台 0.4.0-rc.1 Web 宿主（`--port 0` → 60431），headless Chrome 走完整流程：入口挂载 → 版本列表 → 悬停说明 → 更新 `dsh-free-search 1.6.4 → 1.6.7` → 入口随 `updateDot` 消失 |

**一句话**：0.4.0-rc.1 的指南命中是扫描器误报，插件与宿主之间的数据面（`listBundles`/`listVersions`/`updateBundle`/`update-state`）没变；变的是插件页的列表 DOM —— 旧的 `cardEnd` 锚点在新页面上一个都没有，1.0.9 为它补了「左侧列表行」这条新锚点。

## 1. 指南锚点扫描

```console
$ node ~/.dsh/lazy-toolbox/skills/plugin-fast-adapt/scripts/run.mjs . --target 0.4.0-rc.1
# window 0.3.0-rc.5 → 0.4.0-rc.1，guidesConsidered 24，audit 86/100，smoke ok
# scan: findingCount 10, criticalOrHigh 10
# 日志：~/.cache/dsh-plugin-fast-adapt/runs/2026-12-28T02-33-18-766Z-dsh-plugin-update-entry.json
```

10 条全部是 `guide: v0.4.0-alpha.1/cordis-event-options` / `kind: package` / `symbol: @deepseek-ai/cordis`，`file:line` 都是 harness 的 import 行
（`harness-bulk-filters.mjs:12`、`harness-bulk-gate.mjs:11`、`harness-bulk-nonote.mjs:10`、`harness-bulk-retry.mjs:15`、`harness-bulk-speed.mjs:17`、`harness-bulk-stop.mjs:15`、`harness-bulk.mjs:8`、`harness-card-known.mjs:7`、`harness-noanchor.mjs:19`、`harness-real.mjs:4`）。

指南说的是：cordis 4.x 起 `ctx.on()` / `ctx.once()` 第三参不再是 boolean `prepend`，要写 `{ prepend: true }`。
复核：这 10 个文件里 `ctx.on(` / `ctx.once(` **零命中**（`grep -rnE "\.on\(|\.once\(" test/harness/*.mjs` 只剩 `class Remote extends Service { $on() { return () => {} } }` 这种方法定义），所以不需要改。
另：审计的 10 条 MEDIUM「事件监听或定时器未绑定清理逻辑」是历史噪音（harness 脚本跑完即进程退出，不是插件代码）。

## 2. 官方插件页 UI：0.3 卡片 → 0.4 左侧列表

`@deepseek-ai/dsh-client-ui-plugin-manager` 的 `lib/client.js`：**421,131 B → 500,044 B**，页面结构重写：

| token | 0.3.0-rc.5 | 0.4.0-rc.1 | 说明 |
| --- | --- | --- | --- |
| `data-plugin-package` | 2 | 2 | 元素从 `li` 变成 `div.xh_dMW_entryRow` |
| `data-plugin-body` / `data-plugin-panel` / `data-plugin-toolbar` | 1 / 1 / 1 | 1 / 1 / 1 | **仍在**（`X_2TxG_` 前缀） |
| `cardEnd` | 5 | 3 | 只剩 CSS 里的死符号，DOM 里没有 |
| `bundleToggle` | 4 | 3 | 同上 |
| `statusTag` | 17 | 17 | 详情页版本列表还在用，列表行不用 |
| `updatesNote` | 9 | **0** | 「N 个插件可更新」这句整段删了（locale 也删了） |
| `updateDot` | 0 | **4** | 新列表行尾的「可更新」小圆点 |
| `managementAvailable` | 1 | 1 | 仍在 |

新结构（真机实测）：

- 左栏 `div[data-plugin-package]` → `div.xh_dMW_entryRow[data-enabled][data-plugin-status]`，**唯一子节点**是 `button.xh_dMW_entry[aria-label=<包名>]`，内含 `span.xh_dMW_updateDot[role=img][aria-label="可更新"]`。
- 右栏是 `UnifiedPluginDetail`（`plugins.item.control` / `plugins.detail.actions` 两个插槽都在**详情页**的 actions 行里渲染，列表行没有可用的插槽）。
- 工具栏仍是 `[data-plugin-toolbar]`，但 `updatesNote` 没了 —— 直接导致旧的「一键更新」挂载条件（跟着 `updatesNote` 走）也不成立，1.0.9 之前它挂在 `refresh` 按钮前（`harness-bulk-nonote.mjs` 已覆盖）。

新列表行的 CSS（来自 `xh_dMW_` 模块）：`entryRow{display:flex;align-items:center;position:relative}`，`entry{width:100%;min-height:34px;padding:5px 6px;font-size:13px;display:flex}`。行宽 207px。

## 3. 插件改动（client.js）

1. `SEL.card` 从 `li[data-plugin-package]` 放宽成 `[data-plugin-package]`；新增 `SEL.row = '[class*="entryRow"]'`、`SEL.dot = '[class*="updateDot"]'`。
2. `hasBadge(li)`：除了在 `statusTag` 文本里找「可更新」，也读 `updateDot` 的 `aria-label`（`BADGE_TEXTS` 八种语言）。
3. `scan()`：`const row = !li.querySelector(SEL.end) && li.matches(SEL.row); const end = row ? li : li.querySelector(SEL.end);`（旧卡片有 `cardEnd`，列表行没有，整行就是锚点）。
4. `mount(li, end, name, row)`：`row` 时 `slot.dataset.row = 'true'` 并 `end.append(slot)`（紧跟行自带的按钮）；否则沿用 `insertBefore(slot, end.firstElementChild)`。
5. `ensurePopover()`：`row` 时给浮层打 `data-fixed="true"`；CSS `.pue-pop[data-fixed="true"]{position:fixed;right:auto;z-index:61}`，按钮 CSS 收紧成 22px/11px 以贴合 34px 的行。
6. `position(entry)`：`row` 时用 `getBoundingClientRect()` 取行锚点，`left = clamp(anchor.right + 6, 8, innerWidth - width - 8)`，`top = anchor.top - 4` 并以视口上下边界夹紧（`width` 兜底 320）。因为左栏是滚动容器，绝对定位会被裁掉，所以必须是 viewport 相对定位。
7. 1.0.9 同时带上（未发布的）`knownUpdates`：`一键更新` 读到可安装的新版本时，列表行不必等官方刷新也会出现入口；更新成功后删除。

## 4. 真机验证（0.4.0-rc.1）

环境：`/tmp/dsh-cli-rc1/node_modules/@deepseek-ai/dsh@0.4.0-rc.1`，`DSH_HOME=/private/tmp/rc1-smoke-home`（`profiles/web` 装 `dsh-free-search@1.6.4` + 本插件的 `link:`），`PATH` 里带 pnpm（不然 `listVersions` 会 `spawn pnpm ENOENT`，与插件无关）；headless Chrome 经 CDP 操作。

| 步骤 | 结果 |
| --- | --- |
| 页面加载 | `rows: 8`，`dots: ["dsh-free-search"]`（只有它可更新） |
| 挂载 | `.pue-slot` 1 个、`.pue-btn` 1 个，位于 `dsh-free-search` 的 `entryRow` 内（`row.lastElementChild === slot`）；无 updateDot 的行 0 个 |
| 点开列表 | `.pue-pop[data-fixed="true"]`，`position: fixed`，`left 503px / top 153px`，`320×174`，3 行版本 `1.6.7 / 1.6.6 / 1.6.5` |
| 悬停 | `.pue-notes` 出现，正文是 GitHub Release 的 1.6.7 说明；`pointerleave` 后消失（`false`） |
| 更新 | 点「更新到 1.6.7」→ 确认「更新」→ `profiles/web/package.json` 的 `dsh-free-search` 变成 `1.6.7` |
| 更新后 | 重新检查的页面：`dots: 0`、`slots: 0`、`btns: 0`（入口随可更新标记一起消失） |

`一键更新` 仍正常：点 `.pue-all` 后面板出现 `dsh-free-search 1.6.4 / 正在检查更新`，随后给出 3 个版本；没有 `updatesNote` 也能用。

## 5. 没有变的东西

- `dsh-plugin-manager@0.4.0-rc.1` 的 `lib/index.js` 与 0.3.0-rc.5 只差 1 处（`OPTIONAL_BUNDLES.includes(name)` → `.some(bundle => bundle === name)`）；`plugin-manager/update-state` 事件、`listBundles`/`listVersions`/`updateBundle` 的签名都没变。
- `dsh-app-boot` 的版本闸门仍是 `semver.satisfies(..., { includePrerelease: true })`（`lib/index.js:1424`）。
- 三级传输（service → rpc → fetch）与 `args` 必须具名对象的 wire 形状未变；本插件在 rc.1 上仍先读到 `ctx.get('remote.pluginManager')`。
- 插件自己的 `package.json` 的 `engines.dsh = ">=0.2.2-rc.1"` 覆盖 0.4.0-rc.1，无需改动。

## 6. 测试

- 新增 `test/harness/harness-rail.mjs`：真实的 `@deepseek-ai/cordis` + 真实 `client.js`，DOM 用 rc.1 的 `entryRow[data-plugin-package] > button.xh_dMW_entry > span.xh_dMW_updateDot[aria-label="可更新"]` 形状，含一行没有 dot 的对照。断言：入口挂在行内且位于按钮之后、没有 dot 的行不动、浮层 `data-fixed=true`、版本行、悬停说明、更新调用。
- `test/dom.test.mjs` 新增 1 条用例（读 harness 的 stdout）。
- `node --test test/*.test.mjs` → **43 tests / 43 pass**。

## 7. 限制

- 左侧列表行没有插件插槽（`plugins.item.control` 只在详情页），入口仍是 DOM 注入。官方若再改 `entryRow` 的类名或 `updateDot` 的 `aria-label`，`锚点自检` 会在控制台打一条警告而不是抛错。
- 0.4.0-rc.1 的详情页里，官方自己的「升级到 X」按钮仍在；本插件只覆盖**列表行**入口，没有动详情页。
- 截图（`docs/images/*.png`）仍是 0.3 的卡片布局，README 顶部已注明；0.4 的列表行形状见本文件 §2 的结构说明。
