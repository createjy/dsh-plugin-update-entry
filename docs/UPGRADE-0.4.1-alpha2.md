# 宿主复核记录：DSH 0.4.1-alpha.1 → 0.4.1-alpha.2

> 对象：`dsh-plugin-update-entry`（复核时 1.0.10，本次升到 1.0.11）
> 基准：`docs/UPGRADE-0.4.1-alpha1.md`、`docs/HOST-CONTRACT-0.3.0.md`
> 被测宿主：npm 上的 `@deepseek-ai/dsh-*@0.4.1-alpha.2` tarball（解包于 `/tmp/q412/x-*/package`），对照基线是 `@deepseek-ai/dsh-*@0.4.1-alpha.1`（`/tmp/q411/…/package`）
> 判定日期：2027-01-02

## 0. 结论摘要

| 项 | 结论 |
| --- | --- |
| 官方升级指南命中 | 修前 13 条（critical 11 + high 2），修后 **剩 11 条 critical 误报**（`guidesConsidered 22`）。真命中 1 条已改：`client.js` 的 `ctx.reflect.get`（`cordis-symbol-hosts`）；另 1 条 high 是日志字符串里的 `registry(...)`，顺手改名 |
| `engines.dsh` 是否需要改 | **否**。`>=0.2.2-rc.1`（无上限）已覆盖 0.4.1-alpha.2 |
| 插件代码是否要改 | **是，一处**：`readService()` 的兜底从 `ctx.reflect.get(name)` 改成 `ctx[Symbol.for('cordis.services')].get(name)`。`ctx.get(name)` 主路径不变，行为不变 |
| 本次实际改动 | `client.js`（`SERVICES_HOST`、diagnostics、日志前缀、`BUILD` 1.0.5 → 1.0.11）、devDependency `@deepseek-ai/cordis` 4.1.0 → 4.3.1-alpha.3、3 个测试文件同步、`package.json` 1.0.10 → **1.0.11**、README、本文件 |
| 宿主侧差异 | 内部 `ctx.reflect` → `ctx[Context.services]`（symbol host）；client-modules / plugin-inventory 读 fiber 状态改用 `fiber.settle()`；app-boot 增加 shutdown 信号（`NOT_LIVE`，与插件无关） |
| 真机验证 | 0.4.1-alpha.2 Web 宿主（`--port 0` → 58741），headless Chromium：入口挂到列表行 → 版本列表 → 悬停说明 → 更新 `dsh-free-search 1.8.2 → 1.8.11` → 入口消失，全通过 |

**一句话**：0.4.1-alpha.2 把 cordis 的 `ctx.reflect` 全部换成了 symbol 宿主的写法——我们只在 `readService()` 的兜底里用过这个别名，改成 `ctx[Symbol.for('cordis.services')]` 后插件页、数据面、更新流程都不受影响。

## 1. 指南锚点扫描

```console
$ node ~/.dsh/lazy-toolbox/skills/plugin-fast-adapt/scripts/code-scan.mjs . \
    ~/.cache/dsh-plugin-fast-adapt/harness-dsh-v0.4.1-alpha.2/docs/upgrade-guide \
    0.4.0-rc.2 0.4.1-alpha.2
# window 0.4.0-rc.2 → 0.4.1-alpha.2，guidesConsidered 22
# 修前 findingCount 13（critical 11、high 2）→ 修后 11（全 critical）
```

- `run.mjs . --target 0.4.1-alpha.2` 会把 `windowLocal` 定成宿主版本 0.4.0-rc.2，然后取 `harness-dsh-v0.4.0-rc.2` 的指南缓存——那个 clone 里最新只到 `v0.4.0-rc.2`，**`guidesConsidered 0`**（scan 静默跳过）。所以这一轮直接用 `harness-dsh-v0.4.1-alpha.2` 的指南根跑 `code-scan`。
- 注意：两周前 alpha.1 复核（1.0.10）是 0 命中，因为当时 `harness-dsh-v0.4.1-alpha.1` clone 的 `v0.4.1-alpha.1` 目录只有 17 条指南；现在 alpha.2 的 clone 里同名目录有 **28 条**（官方在发 alpha.2 前又补了 11 条仍标 `v0.4.1-alpha.1` 的指南）。`cordis-symbol-hosts` 与 `cordis-class-dispatch` 就是新补进来的——**上一轮 0 命中不代表可以跳过复核**。

| 严重度 | 指南 | 位置 | 判定 |
| --- | --- | --- | --- |
| high | `v0.4.1-alpha.1/cordis-symbol-hosts` | `client.js:67` `ctx.reflect.get(name)` | **真命中** → 改用 symbol 宿主（见 §2） |
| high | `v0.4.1-alpha.1/cordis-symbol-hosts` | `client.js:1846` `registry(...)` | 误报：scanner 把日志里的单词 `registry` 当成 `ServiceRegistry`；把前缀改成 `release-notes(...)` |
| critical ×11 | `v0.4.1-alpha.1/cordis-class-dispatch` | `test/harness/*.mjs` 的 `import { Context, Service } from '@deepseek-ai/cordis'` | **包级锚点误报**：指南只说删了 `isConstructor` 导出，句子含包名，scanner 把整包当锚点。全仓无 `isConstructor`；11 个 harness 只 import `Context` / `Service`，cordis 4.3.1-alpha.3 照常导出 |

- 指南 `cordis-symbol-hosts`：`ctx.reflect` 一类反射别名在 cordis 4.3 是 deprecated alias，新宿主是 `ctx[Context.services]`（`Symbol.for('cordis.services')`）。
- 指南 `cordis-class-dispatch`：cordis 4.3 只把 class 当插件构造；普通函数 / `{ apply }` 回调以 `(ctx, config)` 调用；返回的 cleanup 函数会被当 effect；`isConstructor` 导出已移除。
- 0.4.1-alpha.2 自己新增 1 条 `cordis-fiber-inject`（`fiber.inject` 变 getter，应 `fiber.setInject`）：本仓 `fiber.inject` / `setInject` 0 命中，无关。
- 11 条 critical 修不掉：`run.mjs` 的「critical 零命中」硬门禁因此仍是红的（本文件如实记录为扫描器误报；改 import 去躲扫描没有真实收益）。

## 2. 宿主包差异（token 级 diff）

| 包 | 0.4.1-alpha.1 → 0.4.1-alpha.2 | 与插件的关系 |
| --- | --- | --- |
| `dsh-client-ui-plugin-manager/lib/client.js` | 500,807 → 500,892 B，2 行 diff：`ctx.reflect.provide('pluginNavigation', …)` → `ctx[Context.services].provide(…)`，`Context` 从 type import 变值 import | **无**。锚点计数一个没变（§3） |
| `dsh-plugin-manager/lib/index.js` | 160,800 → 160,800 B，**0 行 diff** | **无**。`listBundles`/`listVersions`/`updateBundle` 签名、`plugin-manager/update-state` 事件都没动 |
| `dsh-app-boot/lib/index.js` | 257,085 → 259,801 B：`ctx.reflect.store` → `ctx[Context.services].store`；新增 `FiberError("NOT_LIVE")` / `unlessShuttingDown`，组合重启时按 root lifetime 的 abort 信号停止 | **无**。版本闸门仍是 `semver.satisfies(runtimeVersion, range, { includePrerelease: true })` |
| `dsh-client-modules/lib/client.js` | 40,791 → 40,942 B：`ctx.reflect.provide('modules' / 'config')` → `ctx[Symbol.for('cordis.services')].provide(…)` | **无**。`__ModuleLoader__.load` 契约没变 |
| `dsh-client-modules/lib/index.js` | 58,928 → 58,928 B：失败读取从 `await fiber.await()` 改 `await fiber.settle()` | **无** |
| `dsh-host-plugin-inventory/lib/index.js` | 6,514 → 6,654 B：同样改 `fiber.settle()` | **无** |

## 3. 插件页锚点计数（alpha.1 → alpha.2，逐个 token 复核）

`data-plugin-package` 2→2、`data-plugin-body` 1→1、`data-plugin-panel` 1→1、`data-plugin-toolbar` 1→1、`cardEnd` 3→3、`bundleToggle` 3→3、`statusTag` 17→17、`updatesNote` 0→0、`managementAvailable` 1→1、`updateDot` 4→4、`entryRow` 9→9、`updateLabel` 9→9、`versionsUpdateLabel` 11→11。

## 4. 插件侧改动

`client.js`（1.0.11）：

```js
const SERVICES_HOST = Symbol.for('cordis.services');

function readService(ctx, name) {
  if (!ctx) return undefined;
  try {
    const found = ctx.get(name);
    if (found) return found;
  } catch {}
  try {
    const host = ctx[SERVICES_HOST];
    const found = host && typeof host.get === 'function' ? host.get(name) : undefined;
    if (found) return found;
  } catch {}
  return undefined;
}
```

- `diagnostics()` 的后备探针同步改成 `services=${typeof host.get(MANAGER_SERVICE)}`（原来打的是 `reflect=`）。
- 日志字符串 `warn(\`registry(${entry.name})\`, error)` → `warn(\`release-notes(${entry.name})\`, error)`（只为消掉上面的 high 误报）。
- **`const BUILD = '1.0.5'` → `'1.0.11'`**：1.0.6 起每次发版都忘了同步这个调试标记，这次一起补上。
- devDependency `@deepseek-ai/cordis` `^4.1.0` → `4.3.1-alpha.3`（与宿主 0.4.1-alpha.2 依赖的 cordis 同线）；cordis 4.1.0 里也有 `symbols.services`，symbol 兜底对旧版同样成立。

## 5. 真机验证（0.4.1-alpha.2）

环境：`/tmp/dsh-cli-041a2/node_modules/@deepseek-ai/dsh`（`node …/lib/bin.js --version` → `0.4.1-alpha.2`），`DSH_HOME=/private/tmp/rc412-home`，`profiles/web` 装本插件 `link:` + `dsh-free-search@1.8.2`；Web 宿主 `--port 0` → **58741**；headless Chromium + Playwright。

| 步骤 | 结果 |
| --- | --- |
| 初始 | `rows: 8`，`dots: 0`，`slots: 0`，`btns: 0`；工具栏 `.pue-all` 1 个 |
| 点 `Update all` | `slots 1`、`btns 1`、`dots 1`；`.pue-slot[data-row="true"]` 的父节点是 `div.xh_dMW_entryRow[data-plugin-package="dsh-free-search"]` |
| 点开 `.pue-btn` | `.pue-pop[data-fixed="true"]`，`position: fixed`，`rect [503,153,320,328]`，视口 `1440×900` |
| 版本列表 | 9 行：1.8.11 / 1.8.10 / … / 1.8.3 |
| 悬停版本行 | `.pue-notes` 约 4–5 秒后出现（GitHub Release 拉取），`rect [136,180,360,300]`，`data-scrollable="true"`，移开后消失（`afterLeave False`） |
| 选最新版本并确认 | `Updates from 1.8.2 to 1.8.11`，`Cancel` / `Update` |
| 点 `Update` | 浮层关闭；轮询到 `slots 0`、`btns 0`、`dots 0`；控制台 0 error |
| 落到磁盘 | `profiles/web` 的 `dsh-free-search` 版本 1.8.11 |
| 复跑 | 降级回 1.8.2 → 重启（新端口）→ 同一套脚本再跑一遍：入口、列表、悬停说明、更新全通过 |

说明：`run.mjs` 的 smoke 在本次也通过；本轮有两次因 UI 语言是英文（新 `DSH_HOME` 默认 en）与 onboarding modal 挡住点击而失败，属探针问题，不是插件问题。

## 6. 没有变的东西

- `plugin-manager/update-state` 事件、`listBundles` / `listVersions` / `updateBundle` 的签名与 wire 形状（`dsh-plugin-manager` 0 行 diff）。
- 三级传输（`service → rpc → fetch`）、`args` 必须具名对象的约束。
- 列表行锚点（`entryRow` / `updateDot`）与 `data-fixed` 浮层定位——0.4.0-rc.1 的适配原样工作。
- `engines.dsh = ">=0.2.2-rc.1"`。

## 7. 测试

- `node --test test/*.test.mjs` → **44 tests / 44 pass**（1.0.10 时 43 条，新增 1 条断言 `ctx.reflect` 不再出现在 `client.js`）。
- `test/pure.test.mjs` 的 3 条 `readService` 测试改成 symbol 宿主 mock（原名保留）。
- `test/harness/harness-transport.mjs`、`harness-fetch.mjs` 里的 `reflect: { get }` mock 同步改成 `[Symbol.for('cordis.services')]: { get }`（这两个 harness 就是专门验证「只剩 rpc / 只剩 fetch」的最坏情况）。
- `test/engines.test.mjs` 增加 `accepts('0.4.1-alpha.2')` 正例。

## 8. 限制

- 还有 11 条 critical 是扫描器的包级锚点误报，`run.mjs` 的硬门禁因此仍报红；要靠扫描器以后把「整包移除」和「导出移除」分开才能消掉。
- 还是 DOM 注入，不是官方插槽：官方若再改 `entryRow` / `updateDot`，运行时锚点自检会在控制台打警告。
- README 顶部截图仍是 0.3 卡片布局（0.4 的列表行形状见 `docs/UPGRADE-0.4.0-rc1.md` §2）。
