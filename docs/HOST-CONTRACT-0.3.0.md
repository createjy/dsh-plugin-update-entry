# 宿主契约实测：DSH 0.2.2-rc.5 → 0.3.0-rc.2

> 产出任务：t2（analyst-host / attempt `48ef31a6-302f-4fc3-a202-8c145840be20`）
> 被测插件：`dsh-plugin-update-entry@1.0.5`（仓库 HEAD `75da64d`）
> 被测宿主：`@deepseek-ai/dsh@0.3.0-rc.2`（registry 实包）
> 结论三态：**成立** / **不成立** / **未定（写清缺什么证据）**

## 0. 方法与证据分级

| 级别 | 做法 | 本次证据 |
| --- | --- | --- |
| 静态对照 | 两个版本的 npm tarball 解包到 `/tmp/rc2pkgs/<pkg>-<ver>/package/` 后逐文件比对，给出 `文件:行号` | 主证据 |
| 真实函数 | 真装 `@deepseek-ai/dsh-app-boot@0.3.0-rc.2`，直接调用它导出的 `evaluatePluginCompatibility()` / `getDshRuntimeVersion()` | 引擎判定 |
| 真机冒烟 | `npm i @deepseek-ai/dsh@0.3.0-rc.2`（665 包 / 762 MB）后以临时 `DSH_HOME` 真跑 `dsh web`，抓 HTTP 首页的 boot manifest | 加载器与引擎的最终判据 |
| 未做 | 浏览器内实际执行插件 `client.js`（属 verifier 冒烟范畴） | 见第 6 节未定清单 |

压缩产物（`lib/client.js` 等为单行）引用时给出**文件 + 代码片段原文**，可 `grep -F` 复现。

---

## 1. cordis 4.1.0 → 4.2.0

安装实证：`dsh@0.3.0-rc.2` 直接依赖 `@deepseek-ai/cordis ~4.2.0`，实装 `node_modules/@deepseek-ai/cordis` 版本为 **4.2.0**；客户端侧 `@deepseek-ai/dsh-client-ui-cordis@0.3.0-rc.2`、`@deepseek-ai/dsh-cordis-client-runner@0.3.0-rc.2` 同样声明 `~4.2.0`（`node -e` 读各自 package.json 输出）。**结论：宿主与浏览器两侧本次都是 4.2.0，升级成立。**

| # | 检查项 | 结论 | 证据 |
| --- | --- | --- | --- |
| 1.1 | `ctx.get(name)` 语义未变 | **成立** | `cordis-4.2.0/package/src/reflect.ts:280` `return getTraceable(this.ctx, this._getImpl(name, strict)?.value)`，`_getImpl` 与 4.1 逐字相同（`strict` 时要求 `impl.ctx.fiber.state === FiberState.ACTIVE`）。运行时探针两版输出一致：`missing via ctx.get = undefined` |
| 1.2 | `ctx.reflect.get(name)` 未变 | **成立** | 同一 mixin 表；探针两版均 `missing via ctx.reflect.get = undefined` |
| 1.3 | `ctx.on()` 未变 | **成立** | mixin 表 `cordis-4.2.0/package/src/reflect.ts:266-269`：`events→on,once,parallel,emit,serial,bail,waterfall`（4.1 同表）；`typeof ctx.on/once/emit/effect/inject` 两版均 `function,function,function,function,function` |
| 1.4 | `inject` 数组语义未变 | **成立** | `cordis-4.1.0/package/src/registry.ts:300` 与 4.2 同签名 `inject(inject: Inject, callback: Plugin.Function<void>)`；探针两版同样输出 `inject order = after-both-plugins \| B-ready:number \| A-ready:number`、`ctx.inject(keys,cb) = inject-cb:c/d`（即：未就绪的插件挂起，服务依次 provide 后按就绪顺序启动） |
| 1.5 | 「未声明 inject 访问服务抛 `cannot get property ... without inject`」守卫仍在 | **成立** | 4.1：`cordis-4.1.0/package/src/reflect.ts:152` `const error = new Error(\`cannot get property "${prop}" without inject\`)`（落盘 `lib/index.js:1257`）<br>4.2：`cordis-4.2.0/package/src/reflect.ts:196` `const error = createAccessError(\`cannot get property "${prop}" without inject\`)`（落盘 `lib/index.js:1114`） |
| 1.6 | 报错文案是否变了 | **不成立（文案一模一样）** | 运行时探针原文（两版逐字相同）：`msg="cannot get property \"neverProvided\" without inject" name=Error ctor=Error instanceofError=true ownKeys=[] hasStack=string stackHead="Error: cannot get property \"neverProvided\" without inject"` |
| 1.7 | 4.2 的 `createAccessError/enhanceAccessError` 是否改变外部可观察行为 | **不成立（不可观察）** | `cordis-4.2.0/package/src/reflect.ts:85` `function createAccessError(message: string): Error` 造的是 stack-less 占位；`:215` `throw e === error ? enhanceAccessError(e) : e` 在抛出边界换成真正的 `new Error(message)`。实测 `instanceof Error===true`、`name==='Error'`、`ownKeys=[]`、`stack` 存在，与 4.1 相同 |
| 1.8 | 本插件用到的 `ctx.effect` 仍在 | **成立** | mixin 表 `fiber→runtime,effect`（`reflect.ts:266-269`，4.1/4.2 同）；插件侧 `client.js:884 / 892 / 900` 三处 `ctx.effect` 不受影响 |
| 1.9 | 4.2 的破坏性 API 变更对本插件无影响 | **成立（未使用）** | 公开 `root` 属性移除：4.1 `src/context.ts:22` `root: this` → 4.2 `src/context.ts:18` `[symbols.root]: this` + `:44` `static readonly root: unique symbol = symbols.root`；`symbols.config → symbols.metadata`、`resolveConfig → mergeIntercept/resolveIntercept`、新增 `locate()` 使服务解析「provisions 先于 committed impl」。插件全库无 `ctx.root` / `ctx.isolate` / `ctx.intercept`（`grep` 无命中） |

**1 行结论：cordis 4.2 对本插件零破坏。** `readService()`（`client.js:60`，`:63` `ctx.get(name)`，`:67` `ctx.reflect && ctx.reflect.get(name)`）与 `NEVER_SENT` 正则（`client.js:1361` `/without inject|cannot get property|has no active Connection|is not a function|not a function/i`）所依赖的文案与语义全部保持。

---

## 2. 加载器契约（`@deepseek-ai/dsh-client-modules`）

两版 `lib/client.js`、`lib/index.js` 均为单行压缩产物，下列片段为该单行内的原文。

| # | 检查项 | 结论 | 证据 |
| --- | --- | --- | --- |
| 2.1 | `load({ id, factory })` 仍被接受 | **成立** | 两版均有 `target.load=registration=>{this.register(registration)}`；插件侧 `client.js:366` `const REGISTRATION = { id: PACKAGE_ID, __pure: {...}, factory() {...} }`、`:3108` `window.__ModuleLoader__.load(REGISTRATION)` 未变 |
| 2.2 | 新增的 `chunk` 分支影响既有写法 | **不成立** | rc2：`const id=registration.chunk===void 0?ownerId:chunkId(ownerId,registration.chunk)`；chunk 名校验 `/^client\.[A-Za-z0-9][A-Za-z0-9._-]*\.js$/`（rc5 常量名 `CLIENT_CHUNK`，rc2 改名 `CLIENT_CHUNK_FILE`，模式相同）。插件不传 `chunk` → 走 `ownerId` 旧路径，与 rc5 完全等价 |
| 2.3 | `ownerId` 去掉 `stripClientSuffix` 的影响 | **不成立（无影响）** | rc5 `const ownerId = stripClientSuffix(registration.id)`；rc2 `const ownerId = registration.id`（改为 `resolveModuleId()` 惰性剥 `/client`）。插件 `PACKAGE_ID='dsh-plugin-update-entry'`（`client.js:37`）无 `/client` 后缀，两种处理同值 |
| 2.4 | 重复注册报错文案未变 | **成立** | 两版逐字相同：`client-modules: duplicate factory registration for "${registrationName}" (bundle executed twice without invalidate?)`。判定条件一变：rc5 `if(this.bootstrapIds.has(id)||this.factories.has(id))` → rc2 `if(this.loadCache.has(id)||this.factories.has(id))`。插件 `client.js:3108-3113` 的兜底 catch 仍按「`duplicate factory registration` + `PACKAGE_ID` 同时出现」吞掉 |
| 2.5 | 新增 `deps`/`provides` 校验影响既有写法 | **不成立（未使用）** | rc2 新增 `chunkFilesOf(registration.deps??[])`、`registration.provides!==void 0 → assertMayProvide`（非 entry 注册或 boot 行非 `immediately` 时抛 `client-modules: ${subject} cannot provide module ids: only the entry registration of a package whose boot graph row is immediately may`）。插件只传 `id/__pure/factory` |
| 2.6 | `invalidate` / HMR 语义变了 | **不成立（净效果相同）** | rc5：`invalidate(id,rev){const normalized=stripClientSuffix(id); …for factories keys key===normalized\|\|key.startsWith(\`${normalized}/client.\`)→delete; loadCache 同前缀 delete}`；rc2：`invalidate(id,rev){this.drop(id,rev,false)}`，`drop` 内 `const normalized=this.resolveModuleId(id)`、`bootstrapIds` 抛错、`staticIds` 直接 return、`generations++`、按 `record.ownerId===normalized` 删 `loadCache`、额外删 `provided` 里 `manifest.id===normalized`、`retain=true` 时存入 `this.replaced`。对本包（单一 factory、无 provides）结论一致：invalidate 后 factory 被丢弃，重载可重新注册成功 |
| 2.7 | `ReleaseChangeGate`（"release changed … plugin updates pause"）是新增 | **不成立（本来就有）** | 两版 `lib/client.js` 各 2 处 `ReleaseChangeGate`、各 1 处 `plugin updates pause until this page reloads` |
| 2.8 | boot graph 行新增必填字段 | **不成立（新增项全可选）** | rc2 `parseBootManifest` 新解析两个**可选**字段：`isolation`（`'script'\|'style'\|'scriptandstyle'`，缺省 `NO_ISOLATION`）与 `config`（object）；必填仍是 `id/url/rev` 字符串（报错原文 `client-modules: boot manifest entry ${where} must carry string id/url/rev`） |
| 2.9 | 新增的 boot 行约束会不会打到本插件 | **不成立** | rc2 新约束仅对声明者生效：`row.immediately===true && isolation.script` → `client-modules: boot manifest entry ${where} cannot isolate scripts of a stage-one row`；script-isolated 行 `initialUrl=row.url` 且不得出现在 batches（`client-modules: boot manifest ${phase} batch names script-isolated entry "${id}"`）。插件在 `package.json` 的 `dsh.client` 只有 `platform/immediately/inject`，没有 `isolation` |
| 2.10 | 真机上 rc2 产出的 boot 行形状 | **成立（已抓真行）** | 临时 `DSH_HOME` 真跑 `dsh web`，首页 HTML（HTTP 200，50 598 B）中的 boot manifest 原文：`{"id":"dsh-plugin-update-entry","url":"plugins/??dsh-plugin-update-entry/client.js&rev=98dbe2f34585","rev":"98dbe2f34585","inject":["@deepseek-ai/dsh-client-ui-plugin-manager"],"immediately":true}` —— 只有 `id/url/rev/inject/immediately`，无 `isolation`、无 `config` |

---

## 3. `pluginInventory/list` 与 `pluginManager/listBundles`

| # | 检查项 | 结论 | 证据 |
| --- | --- | --- | --- |
| 3.1 | `pluginInventory/list` 仍在、仍返回 `managementAvailable` | **成立** | rc2 `dsh-host-plugin-inventory/package/lib/index.js:76` `_list_decorators = [Remote("list")]`、`:112` `async list()`、`:146` `const management = ctx.get("pluginManager") === void 0 ? {} : { managementAvailable: true }`；`typert.host.js` 的 `'pluginInventory/list'` 结果 schema 两版 key 集合**完全一致**：`managementAvailable, entries, entryId, moduleName, meta, title, en, description, icon, error, enabled, fiberPhase, diagnostic, agentPresets, id, name, isDefault, broken, rows, condition`；`invocation: { kind: 'direct' }`、无参数 |
| 3.2 | `listBundles` 返回字段集合差异 | **成立（新增 1 个可选字段，无删除）** | rc2 `dsh-plugin-manager/package/lib/typert.host.js` 中 `'pluginManager/listBundles'` 的 `result.mode='strict'`。顶层 18 个 key 两版**完全相同**：`name, official, availability, installTarget, version, meta, description, listedByDefault, enabled, installed, source, optional, removable, update, readOnlyReason, error, rows, overrides`。<br>唯一差异：rc2 的 `error` 对象新增可选 `platforms`：`'platforms': z.array(z.string()).optional().describe('Present with `unsupported-platform`: the Host platforms the bundle supports.')`（depth-2 key 由 13 → 14）。**无字段被删除**；`warnings` 两版都没有 |
| 3.3 | `update` 枚举未变 | **成立** | `'update': z.union([z.literal("registry"), z.literal("git")]).optional()` 两版逐字相同（与已确认的「宿主仍用 `update: target.kind`」一致） |
| 3.4 | error `code` 枚举未变 | **成立** | 两版 `z.literal` 集合完全相同（20 个：`already-installed / ambiguous-install / bundle-in-use / incompatible-version / invalid-spec / management-required / not-bundle / not-removable / operation-error / stale-approval / stop-profile / unaddressable / unexpected-package / unknown-plugin / unsupported-platform` 及 `availability` 用的 `missing/profile/installation`、`update` 用的 `registry/git`） |
| 3.5 | `listBundles` 的参数变化 | **成立（双向兼容）** | rc5 `parameters: []`（无参）；rc2 变成 `parameters: [ { name: 'options', typeSymbol: '@deepseek-ai/dsh-plugin-manager/types#ListBundlesOptions', acceptsUndefined: true } ]`。`acceptsUndefined: true` ⇒ 插件现有的 `viaTiers('listBundles', [])`（`client.js:2185`）无参调用仍合法 |
| 3.6 | `updateBundle` / `listVersions` 签名未变 | **成立** | `'pluginManager/updateBundle'` 两版参数均 `name, version, options`（`types#UpdateBundleOptions` → `types#PluginUpdateResult`）；`'pluginManager/listVersions'` 两版均 `name, options`（`ListVersionsOptions` → `PluginVersionList`）。与插件 `client.js:1910/2744`（updateBundle）与 `:1396`（listVersions）的调用形状一致 |
| 3.7 | 相关 TS 接口差异 | **成立（均向后兼容）** | `BundleInfo` 两版逐行相同（49 行无 diff）；`PluginUpdateResult` 相同；`UpdateBundleOptions` rc2 新增**可选** `approvedBuilds?: string[]`（注释：保存于移除旧版本之前、更新失败仍保留；传入已不再 pending 的名字会在改动前拒绝更新）；`ListBundlesOptions` 为 rc2 新增类型 |
| 3.8 | 真实运行宿主上 `listBundles` 的实际响应体 | **未定** | 缺证据：需要带 token 的远程调用或浏览器内执行（本轮只验到 wire schema 层 + 首页产物）。冒烟时在 UI 面板看到列表即视为补上 |

---

## 4. engines 判定：语义、矩阵与推荐写法

### 4.1 判定代码（`@deepseek-ai/dsh-app-boot@0.3.0-rc.2`，实装于 `/tmp/dshinst/node_modules/@deepseek-ai/dsh-app-boot`）

```js
// lib/index.js:1423
function satisfies(runtimeVersion, range) {
	return range.trim() !== "" && semver.satisfies(runtimeVersion, range, { includePrerelease: true });
}
// lib/index.js:1426 未满足则返回 { 'engines.dsh': range }
// lib/index.js:1458 evaluatePluginCompatibility(manifest, exemptions = {}, runtimeVersion = getDshRuntimeVersion())
// lib/index.js:1418 getDshRuntimeVersion() —— 读 app-boot 自己的 package.json version
// lib/index.js:3054（loadProfileDirectory 内）
const issue = evaluatePluginCompatibility(bundleManifest, exemptions);
if (issue !== void 0 && !issue.exempted) throw new Error(pluginCompatibilityWarning(issue));
```

- **成立**：`engines.dsh` 存在时**单独决定**，`peerDependencies` 被忽略（`unmetRequirements()` 首个分支直接 return）。
- **成立**：`includePrerelease: true`，所以预发布版参与区间比较。
- **成立**：运行版本取自 **app-boot 的自身版本**；`dsh@0.3.0-rc.2` 对 `@deepseek-ai/dsh-app-boot` 是精确依赖 `0.3.0-rc.2`，两者恒等。实测 `getDshRuntimeVersion() = "0.3.0-rc.2"`。
- **成立**：不满足不是警告而是**跳过 + 结构化诊断**（`pluginCompatibilityWarning()`，`lib/index.js:1480`），profile 组合期还有 `compatibility-preflight`（`lib/index.js:3566-3567`）把该行 deny。

### 4.2 真实宿主函数判定矩阵（直接调用 `evaluatePluginCompatibility()`，`runtimeVersion` 显式传入）

```
getDshRuntimeVersion() = "0.3.0-rc.2"
range                          0.2.2-rc.5 0.2.3-alpha.1    0.3.0-rc.1    0.3.0-rc.2         0.3.0 0.3.0-alpha.1 0.4.0-alpha.1         0.4.0
^0.2.2-rc.1                            ok            ok        REJECT        REJECT        REJECT        REJECT        REJECT        REJECT
^0.2.2-rc.1 || ^0.3.0-rc.1             ok            ok            ok            ok            ok        REJECT        REJECT        REJECT
^0.2.2-rc.1 || ^0.3.0-rc.2             ok            ok        REJECT            ok            ok        REJECT        REJECT        REJECT
>=0.2.2-rc.1 <0.4.0                    ok            ok            ok            ok            ok            ok            ok        REJECT
>=0.2.2-rc.1 <0.3.1                    ok            ok            ok            ok            ok            ok        REJECT        REJECT
^0.3.0-rc.2                        REJECT        REJECT        REJECT            ok            ok        REJECT        REJECT        REJECT
*                                      ok            ok            ok            ok            ok            ok            ok            ok
```

拒绝时的返回对象原文（`range='^0.2.2-rc.1'`，runtime `0.3.0-rc.2`）：

```json
{ "name": "dsh-plugin-update-entry", "version": "1.0.5", "runtimeVersion": "0.3.0-rc.2",
  "requirements": { "engines.dsh": "^0.2.2-rc.1" }, "exempted": false }
```

同矩阵用裸 `semver@7.8.6` + `{includePrerelease:true}` 复核结果一致；`semver.validRange('^0.2.2-rc.1')` 展开为 `>=0.2.2-rc.1 <0.3.0-0` —— 机制是 semver 对带预发布的下界自动补 `-0` 上界，所以 `^0.2.2-rc.1` **天然排除整个 0.3.0**。

**当前 `engines.dsh = "^0.2.2-rc.1"` 在 0.3.0-rc.2 上被拒绝 → 成立（这就是本次破坏性变更的唯一硬阻断）。**

### 4.3 两种能覆盖 0.3.0-rc.2 的写法（真机实测）

| 方案 | 写法 | 覆盖 | 副作用 |
| --- | --- | --- | --- |
| **A（推荐）** | `"^0.2.2-rc.1 \|\| ^0.3.0-rc.2"` | 0.2.2-rc.5 ✓、0.3.0-rc.2 ✓、0.3.0 正式版 ✓ | 不含 0.3.0-rc.1（若未来要回测 rc.1 需换成 B）；不含 0.3.0-alpha.x |
| **B（走廊更宽）** | `"^0.2.2-rc.1 \|\| ^0.3.0-rc.1"` | 0.2.2-rc.5 ✓、0.3.0-rc.1 ✓、0.3.0-rc.2 ✓、0.3.0 ✓ | 仍拒绝 0.3.0-alpha.1 / 0.4.0-alpha.1（合适） |
| 反例 1 | `">=0.2.2-rc.1 <0.4.0"` | 全线打通 | **过宽**：接受 `0.3.0-alpha.1` 与 `0.4.0-alpha.1`，等于放弃预发布保护 |
| 反例 2 | `">=0.2.2-rc.1 <0.3.1"` | 0.2.2-rc.5…0.3.0 | 接受 `0.3.0-alpha.1`，且 `0.3.1` 起失效 |
| 反例 3 | `"^0.3.0-rc.2"` | 仅 0.3.x | 丢掉 0.2.2-rc.5 用户 |

### 4.4 真机对照（同一台机器，临时 profile，只改 `engines.dsh`）

```
# engines.dsh = "^0.2.2-rc.1"
dsh: skipping profile bundle "dsh-plugin-update-entry": Error: Plugin dsh-plugin-update-entry@1.0.5 is
incompatible with dsh 0.3.0-rc.2: requirements {"engines.dsh":"^0.2.2-rc.1"}. Running it may cause crashes
or data loss. Update the plugin or install a plugin version compatible with this dsh runtime. To accept this
risk explicitly, grant the exact-version exemption for dsh-plugin-update-entry@1.0.5 on dsh 0.3.0-rc.2 with
`dsh plugin allow-version` or the plugin manager, then retry the installation or restart dsh.
Exact-version exemption: not active.
→ 首页 HTML 50 307 B，`grep -c dsh-plugin-update-entry` = 0（插件根本没进 boot graph）

# engines.dsh = "^0.2.2-rc.1 || ^0.3.0-rc.2"
（无任何 skipping 提示）
→ 首页 HTML 50 598 B，boot manifest 出现该插件行（见 2.10）
```

**结论**：本次不是「启动即崩」，而是**静默跳过**——宿主照常起，插件永远不加载。这条对用户最难自查，必须在 `engines` 上修掉。

---

## 5. 真机可行性（verifier 可直接照抄）

| # | 检查项 | 结论 | 证据 |
| --- | --- | --- | --- |
| 5.1 | 包存在、bin 名 | **成立** | `https://registry.npmjs.org/@deepseek-ai/dsh/-/dsh-0.3.0-rc.2.tgz`，`package.json` `bin: {"dsh": "lib/bin.js"}`，tarball 5 854 603 B / 解包 12 MB |
| 5.2 | `dsh web` 仍可用 | **成立** | 实跑输出：`dsh web: http://127.0.0.1:60663/?token=N8PNWq…`；`curl -sL` 跟随 303 后 `final HTTP 200, bytes 50598` |
| 5.3 | `dsh web` 的参数语义 | **成立** | `lib/bin-W6I3O0EG.js:128`：`const expanded = first !== void 0 && !first.startsWith("-") && first !== "plugin" ? ["--profile", ...argv] : argv` ⇒ **`dsh web` 等价 `dsh --profile web`**；profile 位于 `$DSH_HOME/profiles`；`--from-default-profile <name>` 用官方模板重建；`--patch <path>` 可叠加；`dsh plugin --profile <name> <pnpm-args>` |
| 5.4 | web 端自身 flags | **成立** | `dsh web --help` 原文：`--host/--no-open/--port/--public-url/--trusted-host/--tls-cert/--tls-key/-h` |
| 5.5 | node 引擎要求 | **成立（但不阻断运行）** | `dsh@0.3.0-rc.2` `engines.node = "^24.22.3 \|\| >=26.13.1"`；本机 nvm 装的是 v20.20.2 / v24.22.0 / v24.22.1 / v26.12.1，**没有一个满足**。npm `engine-strict=false` ⇒ 仅 `npm warn EBADENGINE … required: { node: '^24.22.3 \|\| >=26.13.1' } … current: { node: 'v26.12.1' }`；`grep -rlo "process\.versions\.node" dsh-0.3.0-rc.2/lib/*.js` 与 `…/dsh-app-boot/lib/*.js` 均无命中，唯一出现的 `process.version` 在启动失败报告里（`nodeVersion: process.version`，仅信息性、不参与比较）⇒ dsh 自身不做运行时 node 版本校验。实测在 v26.12.1 上 `dsh --version`、`dsh web` 均正常 |
| 5.6 | 下载体积与耗时 | **成立** | `npm i @deepseek-ai/dsh@0.3.0-rc.2` 实测：`added 665 packages in 10m`，`node_modules` 762 MB；另有 4 个包带安装脚本未执行（`@deepseek-ai/dsh-subprocess-local`、`koffi@3.1.1`、`node-pty@1.2.0-beta.15`、`protobufjs@7.6.6`），`dsh web` 仍可启动 |
| 5.7 | npm 缓存权限坑 | **成立** | 直接 `npm i` 报 `npm error Your cache folder contains root-owned files … sudo chown -R 502:20 /Users/openclaw/.npm`；用 `--cache /tmp/npmcache` 绕过成功 |

### 5.8 命令草稿（照抄即可）

```bash
# 0) 若默认 npm 缓存报 root-owned，统一加 --cache /tmp/npmcache（npx 用环境变量）
export npm_config_cache=/tmp/npmcache

# 1) 临时 profile 根，避免污染真实 ~/.dsh
export DSH_HOME=/tmp/dsh-rc2-smoke
rm -rf "$DSH_HOME" && mkdir -p "$DSH_HOME"

# 2) 起宿主（首次会自动初始化 $DSH_HOME/profiles/web）
npx --yes -p @deepseek-ai/dsh@0.3.0-rc.2 dsh web --no-open --port 0
#    stdout 会打印 dsh web: http://127.0.0.1:<port>/?token=<tok>

# 3) 把被测插件作为 bundle 装进该临时 profile（免 pnpm 的最小做法，实测可行）
P="$DSH_HOME/profiles/web"
mkdir -p "$P/node_modules"
rsync -a --exclude node_modules --exclude .git <repo>/ "$P/node_modules/dsh-plugin-update-entry/"
python3 - "$P/package.json" <<'PY'
import json,sys,pathlib
p=pathlib.Path(sys.argv[1]); d=json.loads(p.read_text())
d.setdefault("dependencies",{})["dsh-plugin-update-entry"]="*"
d["dsh"]["profile"]["bundles"].append("dsh-plugin-update-entry")
p.write_text(json.dumps(d,indent=2)+"\n")
PY
#    也可用：dsh plugin --profile web add <tarball 或本地路径>

# 4) 重启宿主，按下面两条判定
#    ✗ 失败：stdout 出现  dsh: skipping profile bundle "dsh-plugin-update-entry"
#    ✓ 成功：无 skipping，且首页 boot manifest 含 dsh-plugin-update-entry/client.js
URL=$(dsh web --no-open --port 0 2>&1 | grep -o 'http://127.0.0.1:[0-9]*/?token=[A-Za-z0-9_-]*')
curl -sL -c /tmp/cj -b /tmp/cj "$URL" | grep -o 'dsh-plugin-update-entry/client\.js[^"&]*'
```

预计下载：首次 `npx` 约 **760 MB / 665 包 / 约 10 分钟**（走缓存后二次启动 < 30 s）。
node 建议：**24.22.3+ 或 26.13.1+**（虽实测 26.12.1 也能跑，但已低于宿主自声明下限）。

---

## 6. 对实现（t3）的直接结论

1. **必改**：`package.json` 的 `engines.dsh` —— `^0.2.2-rc.1` → 推荐 `^0.2.2-rc.1 || ^0.3.0-rc.2`（方案 A）。不改则宿主静默跳过插件（4.4 原文）。
2. **可不改**：`client.js` 的所有宿主依赖点（`ctx.get`、`ctx.reflect.get`、`ctx.on`、`inject: ['locale']`、`ctx.effect`、`load({id,factory})`、`duplicate factory registration` 兜底、`NEVER_SENT` 正则）——第 1、2 节逐条比对全部保持。
3. **注意**：rc2 的 `register()` 直接用 `registration.id` 当 `ownerId`，所以**不要**给 `PACKAGE_ID` 加 `/client` 后缀（现值为 `'dsh-plugin-update-entry'`，正好安全）。
4. **无需处理**：boot 行新增的 `isolation`/`config`、`provides` 校验、`script` 隔离约束，均只在声明时才生效。

## 7. 未定清单（还缺什么证据）

| 项 | 现状 | 还缺什么 |
| --- | --- | --- |
| 7.1 浏览器内 `client.js` 真实执行（remote 调用、`listBundles` 响应体） | 只验到宿主侧：boot manifest 已包含该插件、`client.js` 被安排进 immediate 批 | 带 token 在真浏览器打开 UI，确认「更新」面板与列表可渲染；即 verifier 的冒烟步骤 |
| 7.2 `pluginManager/listBundles` 的实际返回 JSON | 只有 `typert.host.js` 的 strict wire schema 与 TS 接口对照 | 一次真实远程调用（或浏览器 Network 面板抓包） |
| 7.3 node 低于 24.22.3 时的长跑稳定性 | 只跑了 `--version` 与一次 `dsh web` 启动 | 若 CI 固定 node，建议直接升到 24.22.3+，不必为此冒险 |

## 8. 复现命令（本文件所有动态结论）

```bash
# cordis 对照
npm i --cache /tmp/npmcache c41@npm:@deepseek-ai/cordis@4.1.0 c42@npm:@deepseek-ai/cordis@4.2.0
node /tmp/cordisprobe/probe.mjs c41 ; node /tmp/cordisprobe/probe.mjs c42
node /tmp/cordisprobe/probe2.mjs c41 ; node /tmp/cordisprobe/probe2.mjs c42

# 真实引擎判定
npm i --cache /tmp/npmcache @deepseek-ai/dsh-app-boot@0.3.0-rc.2
node /tmp/bootprobe2/probe.mjs        # 打印 §4.2 矩阵与 getDshRuntimeVersion()

# 真机冒烟
npm i --cache /tmp/npmcache @deepseek-ai/dsh@0.3.0-rc.2   # 665 包 / 762 MB
```

被引用的解包目录：`/tmp/rc2pkgs/{dsh-app-boot,dsh-client-modules,dsh-client-ui-plugin-manager,dsh-host-plugin-inventory,dsh-plugin-manager,dsh,cordis}-<ver>/`。
