# 宿主复核记录：DSH 0.4.0-rc.1 → 0.4.1-alpha.1

> 对象：`dsh-plugin-update-entry`（复核时 1.0.9，本次升到 1.0.10）
> 基准：`docs/UPGRADE-0.4.0-rc1.md`、`docs/HOST-CONTRACT-0.3.0.md`
> 被测宿主：npm 上的 `@deepseek-ai/dsh-*@0.4.1-alpha.1` tarball（解包于 `/tmp/q411/…/package`），对照基线是 `@deepseek-ai/dsh-*@0.4.0-rc.1`（`/tmp/q401/…/package`）
> 判定日期：2026-12-31

## 0. 结论摘要

| 项 | 结论 |
| --- | --- |
| 官方升级指南命中 | 0 条（`guidesConsidered 14`，`findingCount 0`）。0.4.1-alpha.1 自己新增 17 条指南、0.4.0-rc.2 新增 1 条，均与 client-only 插件无关（我们不用 `ctx.bail`/`ctx.serial`、`CordisError`、`ctx.on()`，`entry.uid` 是自有字段） |
| `engines.dsh` 是否需要改 | **否**。1.0.7 起是 `>=0.2.2-rc.1`（无上限），已覆盖 0.4.1-alpha.1 |
| 插件代码是否要改 | **否**。插件页 UI 锚点计数完全不变，数据面方法签名不变，真机全流程通过 |
| 本次实际改动 | 只有版本/文档/测试：`package.json` 1.0.9 → **1.0.10**、`test/engines.test.mjs` 补 `0.4.1-alpha.1` 正例、README 兼容段、本文件。**`client.js` 与 `index.js` 零改动** |
| 宿主侧差异 | 全部是内部 Cordis 包名别名（`cordis` ↔ `@deepseek-ai/cordis`）与 fiber 生命周期读取的写法（`uid !== null` → `.isDisposed`、`state === 2` → `.isLive`/`.isReady`） |
| 真机验证 | 0.4.1-alpha.1 Web 宿主（`--port 0` → 53993），headless Chromium：入口挂到列表行 → 版本列表 → 悬停说明 → 更新 `dsh-free-search 1.7.0 → 1.8.2` → 入口随可更新圆点消失 |

**一句话**：0.4.1-alpha.1 对我们是一次零改动升级——指南扫描 0 命中、插件页 DOM 一个锚点没变；宿主侧的改动只是在内部把 `cordis` 这个包名按别名映射回 `@deepseek-ai/cordis`，并改用 fiber 的 `isDisposed`/`isLive` 读状态。

## 1. 指南锚点扫描

```console
$ node ~/.dsh/lazy-toolbox/skills/plugin-fast-adapt/scripts/run.mjs . --target 0.4.1-alpha.1
# window 0.4.0-rc.1 → 0.4.1-alpha.1，guidesConsidered 14，audit 91/100，smoke ok
# scan: findingCount 0, criticalOrHigh 0；typecheck skipped（无 typecheck script）
# 日志：~/.cache/dsh-plugin-fast-adapt/runs/2026-12-31T14-21-46-086Z-dsh-plugin-update-entry.json
```

- 第一次 `run.mjs` 在 clone 指南的临时目录改名处撞上 `ENOTEMPTY`（上一次 already-cloned 的目录残留），导致 scan skipped；重跑用已缓存的 `harness-dsh-v0.4.1-alpha.1` 即可。
- 0.4.1-alpha.1 的 17 条指南：`agent-preset-select`、`auto-review-response-review`、`browser-binary-results`、`cordis-bail-result`、`cordis-fiber-error`、`cordis-fiber-liveness`、`cordis-fiber-signal`、`cua-preset-tools`、`deepseek-credential-sources`、`file-creation-mode`、`inbox-admitting-projection`、`local-shell-providers`、`pi-ai-1-12-model-catalog`、`schedule-cleanup`、`session-modes`、`sidebar-text-preview`、`workspace-installation-directory`。加上 0.4.0-rc.2 的 `new-text-file-permissions`，和我们的 client-only / DOM 注入范围都不相交。
- 审计保持 11 条 MEDIUM 历史噪音（harness 脚本的「监听器未清理」，脚本跑完即进程退出），无高等级项。

## 2. 宿主包差异（token 级 diff）

| 包 | 0.4.0-rc.1 → 0.4.1-alpha.1 | 与插件的关系 |
| --- | --- | --- |
| `dsh-client-ui-plugin-manager/lib/client.js` | 500,044 → 500,807 B。新增 `CORDIS_PACKAGE_ALIASES`（`cordis`→`@deepseek-ai/cordis`、`cosmokit`→`@deepseek-ai/cosmokit`、`schemastery`…）；CSS 多一行 `corner-shape: inherit` | **无**。`entryRow`/`updateDot`/`updateLabel` 等锚点 token 计数不变（见 §3） |
| `dsh-plugin-manager/lib/index.js` | 160,509 → 160,800 B。新增 `isProtectedPlugin(name)`，用 `cordisPackageAlias` 认别名包；`fiber.uid !== null` → `!fiber.isDisposed` | **无**。`listBundles`/`listVersions`/`updateBundle` 出现次数 17/9/7 不变；remote descriptor 只是行号位移 |
| `dsh-app-boot/lib/index.js` | 252,282 → 257,085 B。新增 `aliasCordisRequest` / `cordisPackageAlias` / `sameCordisPackage`，`findEntry` 改 `findEntry$1`，对 bare `cordis` 请求按别名找条目 | **无**。版本闸门仍是 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })` |
| `dsh-client-modules/lib/{client,index}.js` | `state === ACTIVE` → `.isReady`；`uid === null` → `.isDisposed`；`state === 2` → `.isLive`；commit 串 `ffc697b`→`dbc578b` | **无**。`__ModuleLoader__.load` 契约与 `dsh.client` 解析没变 |
| `dsh-host-plugin-inventory` | 未变 | — |

## 3. 插件页锚点计数（rc.1 → alpha.1，逐个 token 复核）

`data-plugin-package` 2→2、`data-plugin-body` 1→1、`data-plugin-panel` 1→1、`data-plugin-toolbar` 1→1、`cardEnd` 3→3、`bundleToggle` 3→3、`statusTag` 17→17、`updatesNote` 0→0、`managementAvailable` 1→1、`updateDot` 4→4、`entryRow` 9→9、`updateLabel` 9→9、`versionsUpdateLabel` 11→11、`updatesAvailable` 0→0。

真机 DOM 仍为：`div.xh_dMW_entryRow[data-plugin-package]` → `button.xh_dMW_entry > span.xh_dMW_updateDot[role=img][aria-label=…]`；`[data-plugin-toolbar]`、`[data-plugin-body]`、`[data-plugin-panel]` 都在。

## 4. 真机验证（0.4.1-alpha.1）

环境：`/tmp/dsh-cli-411/node_modules/@deepseek-ai/dsh@0.4.1-alpha.1`（`node …/lib/bin.js --version` → `0.4.1-alpha.1`），`DSH_HOME=/private/tmp/rc411-home`，`profiles/web` 装本插件 `link:` + `dsh-free-search@1.7.0`；`PATH` 里带 pnpm；Web 宿主 `--port 0` → **53993**；headless Chromium + Playwright。

| 步骤 | 结果 |
| --- | --- |
| 初始 | `rows: 8`，`dots: 0`，`slots: 0`，`btns: 0`；工具栏 `Update all`（`.pue-all`）1 个 |
| 点 `Update all` | 面板显示 `Everything is up to date`（官方 7 个内置包都最新）——`updatesNote` 没了也不影响挂载 |
| 装入 1.7.0 后重启再点 `Update all` | `btns: ["Update dsh-free-search"]`，`.pue-slot[data-row="true"]` 的父节点是 `div.xh_dMW_entryRow[data-plugin-package="dsh-free-search"]`，`updateDot` 1 个 |
| 点开 `.pue-btn` | `.pue-pop[data-fixed="true"]`，`position: fixed`，`rect [503,153,320,328]`，视口 `1440×900`；版本行 1.8.2 / 1.8.1 / 1.8.0 / 1.7.10…（13 个，含已弃用行） |
| 悬停版本行 | `.pue-notes` 出现（`1.8.2 …`，来自 GitHub Release），`afterLeave False` |
| 选最新版本并确认 | 出现 `Check 1.8.2`/`Stop and remove 1.7.0`/`Install 1.8.2`/`Reinstall 1.7.0` 四步；随后浮层关闭、`slots: 0`、`btns: 0`、`dots: 0` |
| 落到磁盘 | `profiles/web/package.json` 的 `dsh-free-search` 为 `1.8.2`（`node_modules/…/package.json` version 也是 `1.8.2`） |
| 控制台 | 0 error |

说明：本次验证宿主的 UI 语言为英文（新的空白 `DSH_HOME` 默认 en）。中文文案由同一份 `DICT.zh` 提供，与 0.4.0-rc.1 相同。

## 5. 没有变的东西

- `plugin-manager/update-state` 事件、`listBundles`/`listVersions`/`updateBundle` 的签名与 wire 形状。
- 三级传输（`service → rpc → fetch`）与 `args` 必须具名对象的约束；本插件在 alpha.1 上仍先读到 `ctx.get('remote.pluginManager')`。
- 列表行锚点（`entryRow` / `updateDot`）与 `data-fixed` 浮层定位——rc.1 的适配原样工作。
- `engines.dsh = ">=0.2.2-rc.1"`，不需要改。

## 6. 测试

- `test/engines.test.mjs` 增加 `accepts('0.4.1-alpha.1') === true`。
- `node --test test/*.test.mjs` → **43 tests / 43 pass**（与 1.0.9 同套；本次没有新增 harness）。

## 7. 限制

- 还是 DOM 注入，不是官方插槽：官方若再改 `entryRow` 或 `updateDot`，运行时锚点自检会在控制台打警告。
- README 顶部截图仍是 0.3 卡片布局（0.4 的列表行形状见 `docs/UPGRADE-0.4.0-rc1.md` §2）。
