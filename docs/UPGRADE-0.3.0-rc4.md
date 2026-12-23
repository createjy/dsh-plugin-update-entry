# 宿主复核记录：DSH 0.3.0-rc.2 → 0.3.0-rc.4

> 对象：`dsh-plugin-update-entry`（复核时 1.0.5，本次升到 1.0.6）
> 基准：`docs/UPGRADE-0.3.0.md`（rc.2 官方指南 94 条逐条判定）与 `docs/HOST-CONTRACT-0.3.0.md`（rc.2 宿主契约实测）
> 被测宿主：npm 上的 `@deepseek-ai/dsh-*@0.3.0-rc.4` tarball（解包于 `/tmp/rc4probe/`）与官方仓库 tag `dsh-v0.3.0-rc.4`
> 判定日期：2026-12-23

## 0. 结论摘要

| 项 | 结论 |
| --- | --- |
| rc.3 / rc.4 新增的官方升级指南条目 | **0 条**（tag 树内没有 `v0.3.0-rc.3`、`v0.3.0-rc.4` 目录，见 §1） |
| 判定「需要改 `client.js` / `index.js` / `cordis.patch.yml`」 | **0 处** |
| `engines.dsh` 是否需要改 | **否**，`^0.2.2-rc.1 \|\| ^0.3.0-rc.2` 已覆盖 rc.3 / rc.4（矩阵见 §3） |
| 本次实际改动 | 版本升 1.0.6；`test/engines.test.mjs` 正例与注释；README 兼容段；本文件 |
| 未做 | rc.4 上的真机启动与浏览器冒烟（本机宿主仍是 0.2.2-rc.5，限制见 §5） |

**一句话**：rc.3 / rc.4 没有新增官方升级指南条目，§2 的九个宿主耦合点逐项比对未变，插件代码零改动；升 1.0.6 只是把 rc.2 适配提交 `68e805e` 里已经扩宽的 `engines.dsh` 真正发布出去（npm 上的 1.0.5 仍带旧的 `^0.2.2-rc.1`）。

## 1. 取证：rc.3 / rc.4 没有新增官方升级指南条目

```console
$ R=/Users/openclaw/.cache/dsh-plugin-fast-adapt/harness-dsh-v0.3.0-rc.4
$ git -C "$R" describe --tags
dsh-v0.3.0-rc.4
$ git -C "$R" rev-parse --short HEAD
22a53e1
$ node -p "require('$R/package.json').version"
0.3.0-rc.4
$ ls "$R/docs/upgrade-guide" | wc -l
      24
$ ls "$R/docs/upgrade-guide" | tail -3
v0.3.0-alpha.1
v0.3.0-rc.1
v0.3.0-rc.2
$ ls "$R/docs/upgrade-guide" | grep -E 'v0\.3\.0-(rc\.3|rc\.4)'
（无输出，grep 退出码 1）
```

由此能证明的命题只有一条：**截至 tag `dsh-v0.3.0-rc.4`，官方仓库 `docs/upgrade-guide/` 下不存在 `v0.3.0-rc.3` / `v0.3.0-rc.4` 目录，因此没有为这两个版本新增的升级指南条目**。树里 24 个目录覆盖 `v0.1.7-rc.2` 到 `v0.3.0-rc.2` 的连续版本，未见删减迹象，所以在 rc.4 树中缺失也意味着 rc.3 当时没有新增。本次没有单独检出 rc.3 tag。

这**不是**「rc.3 / rc.4 没有破坏性变更」的全称断言——指南没覆盖到的部分由 §2 的宿主耦合点比对兜底，仍未覆盖的部分列在 §5。

### 1.1 指南锚点扫描

```console
$ node ~/.dsh/lazy-toolbox/skills/plugin-fast-adapt/scripts/code-scan.mjs \
    /Users/openclaw/Documents/plugins/plugin-update-entry \
    /Users/openclaw/.cache/dsh-plugin-fast-adapt/harness-dsh-v0.3.0-rc.4/docs/upgrade-guide \
    0.2.2-rc.5 0.3.0-rc.4
...
扫描 16 个文件 / 5023 行
纳入考虑的 guide 条目: 71
命中: 0 处（critical(package) 0 / high(member) 0 / medium(code) 0 / info 0），涉及 0 条官方变更
宿主实测: 核查 0 个包命中，0 个因包仍在宿主降级为 info
```

注意 guide 根要指向 `docs/upgrade-guide` 本身。若传 tag 检出的根目录，脚本输出 `guidesConsidered: 0`，那次扫描是空转，不能当证据。

## 2. 九个宿主耦合点逐项复核

| # | 检查项 | 结论 | 证据（文件:行 / 命令） | 要改代码吗 |
| --- | --- | --- | --- | --- |
| 1 | 官方升级指南新增条目 | 0 条 | §1 的 `ls docs/upgrade-guide`：24 个目录，最新 `v0.3.0-rc.2`，无 rc.3/rc.4 目录 | 否 |
| 2 | 指南锚点扫描 | 0 命中 | §1.1：16 文件 / 5023 行 / 71 条 guide / `findingCount: 0` | 否 |
| 3 | `engines.dsh` 是否覆盖 rc.3/rc.4 | 覆盖 | §3 矩阵：`0.3.0-rc.3=true`、`0.3.0-rc.4=true`、`0.4.0=false` | 否 |
| 4 | 引擎判定闸门实现 | 未变 | `dsh-app-boot@0.3.0-rc.4 lib/index.js:1423` `function satisfies(runtimeVersion, range)`、`:1424` `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`、`:1458` `evaluatePluginCompatibility`、`:3054-3055` 命中即 `throw` | 否 |
| 5 | 官方 DOM 锚点与 CSS 前缀 | 健在 | `dsh-client-ui-plugin-manager@0.3.0-rc.4 lib/client.js:2`（单行 bundle）含 `data-plugin-package` / `data-plugin-panel` / `data-plugin-body` / `data-plugin-toolbar`；CSS module 前缀仍是 `X_2TxG_`（`cardEnd` / `statusTag` / `bundleToggle` / `updatesNote`） | 否 |
| 6 | `plugin-manager/update-state` 事件 | Host 仍发出 | `dsh-plugin-manager@0.3.0-rc.4 lib/types/index.js:802` `this.ownerContext.emit('plugin-manager/update-state', { requestId, step })`；类型声明 `lib/types/types.d.ts:453`；typert 清单 `lib/typert.host.js:1671`；本插件订阅在 `client.js:920` | 否 |
| 7 | `BundleInfo` 字段 | 未变 | plugin-manager 整包 rc.2 → rc.4 只有 `package.json` 不同（`diff -rq`）；`interface BundleInfo` 块 `diff -u` 为空；顶层 18 个字段 | 否 |
| 8 | cordis 4.2.0 → 4.2.1 | 零破坏 | `@deepseek-ai/cordis@4.2.1`；守卫文案 `cordis421/package/lib/index.js:1114` `cannot get property "${prop}" without inject`；`ctx.get` 文档串 `:1188` `Read a service from the store without the inject requirement` | 否 |
| 9 | `dsh.client` 声明与运行时注册形状 | 未变 | `dsh-client-modules@0.3.0-rc.4 lib/index.js:151-169` 的 `parseDshClient` 只接受 `platform` / `inject` / `external` / `immediately`；本包 `package.json` 的 `dsh.client` 只用了 `platform` / `immediately` / `inject`；运行时只传 `{ id, __pure, factory }`（`client.js:366-388`、`client.js:3108`） | 否 |

### 2.1 第 4 条：引擎闸门

```console
$ AB=/tmp/rc4probe/deepseek-ai-dsh-app-boot-0.3.0-rc.4/package
$ node -p "require('$AB/package.json').version"
0.3.0-rc.4
$ grep -n "includePrerelease\|function evaluatePluginCompatibility\|evaluatePluginCompatibility(bundleManifest" "$AB/lib/index.js"
1424:	return range.trim() !== "" && semver.satisfies(runtimeVersion, range, { includePrerelease: true });
1458:function evaluatePluginCompatibility(manifest, exemptions = {}, runtimeVersion = getDshRuntimeVersion()) {
3054:		const issue = evaluatePluginCompatibility(bundleManifest, exemptions);
3055:		if (issue !== void 0 && !issue.exempted) throw new Error(pluginCompatibilityWarning(issue));
```

与 rc.2 的 `docs/HOST-CONTRACT-0.3.0.md` §4（`:1423-1424`、`:3054-3055`）逐字同形，行号也相同。

### 2.2 第 5 条：锚点与 CSS 前缀

```console
$ C=/tmp/rc4probe/deepseek-ai-dsh-client-ui-plugin-manager-0.3.0-rc.4/package/lib/client.js
$ grep -o "data-plugin-package\|data-plugin-panel\|data-plugin-body\|data-plugin-toolbar" "$C" | sort -u
data-plugin-body
data-plugin-package
data-plugin-panel
data-plugin-toolbar
$ grep -o "X_2TxG_[A-Za-z]*" "$C" | sort -u
X_2TxG_bundleToggle
X_2TxG_cardEnd
X_2TxG_statusTag
X_2TxG_updatesNote
```

插件侧选择器在 `client.js:391-401`，全部是 `[data-plugin-*]` 精确属性选择器与 `[class*="cardEnd"]` 这类类名子串匹配，不用 `>` 直接子代，因此不受官方 DOM 层级调整影响。

### 2.3 第 6 条：`plugin-manager/update-state`

```console
$ P=/tmp/rc4probe/deepseek-ai-dsh-plugin-manager-0.3.0-rc.4/package
$ grep -n "plugin-manager/update-state" "$P/lib/types/index.js" "$P/lib/types/types.d.ts" "$P/lib/typert.host.js"
$P/lib/types/index.js:802:                    this.ownerContext.emit('plugin-manager/update-state', { requestId, step });
$P/lib/types/types.d.ts:453:        'plugin-manager/update-state'(progress: PluginUpdateProgress): void;
$P/lib/typert.host.js:1671:        "name": "plugin-manager/update-state",
```

官方页面在 rc.2 上就不再订阅该事件（改为直接重新取数），但 Host 侧的 `emit` 仍在，本插件 `client.js:920` 的 `bus.$on(...)` 订阅继续有效。

### 2.4 第 7 条：`BundleInfo` 与 plugin-manager 整包

```console
$ diff -rq /tmp/rc4probe/rc2/package /tmp/rc4probe/deepseek-ai-dsh-plugin-manager-0.3.0-rc.4/package
Files /tmp/rc4probe/rc2/package/package.json and /tmp/rc4probe/deepseek-ai-dsh-plugin-manager-0.3.0-rc.4/package/package.json differ
$ awk '/interface BundleInfo/,/^}/' /tmp/rc4probe/rc2/package/lib/types/types.d.ts > /tmp/bi-rc2.txt
$ awk '/interface BundleInfo/,/^}/' /tmp/rc4probe/deepseek-ai-dsh-plugin-manager-0.3.0-rc.4/package/lib/types/types.d.ts > /tmp/bi-rc4.txt
$ diff -u /tmp/bi-rc2.txt /tmp/bi-rc4.txt
（无输出）
$ grep -cE '^    [a-zA-Z].*[:?]' /tmp/bi-rc2.txt
18
```

`diff -rq` 只报 `package.json`（版本号），说明除版本号外 rc.2 与 rc.4 的 plugin-manager 发布包逐字节相同——`BundleInfo`、事件、`listVersions`（`lib/types/index.js:728`）、`updateBundle`（`:798`）都在其中，不可能发生签名变化。

### 2.5 第 8 条：cordis 4.2.1

```console
$ node -p "require('/tmp/rc4probe/cordis421/package/package.json').version"
4.2.1
$ grep -n "without inject\|Read a service from the store" /tmp/rc4probe/cordis421/package/lib/index.js
1114:			const error = createAccessError(`cannot get property "${prop}" without inject`);
1188:	* Read a service from the store without the inject requirement.
```

rc.2 时已实测 4.1 → 4.2.0 的破坏项（`ctx.root` 移除、`symbols.config` → `metadata`、`locate` 解析顺序）插件均未使用；4.2.0 → 4.2.1 的守卫文案与 `ctx.get` 语义未变。

### 2.6 第 9 条：`dsh.client` 与注册形状

```console
$ M=/tmp/rc4probe/deepseek-ai-dsh-client-modules-0.3.0-rc.4/package/lib/index.js
$ grep -n "function parseDshClient" "$M"
151:function parseDshClient(pkgName, value) {
$ sed -n '151,169p' "$M"
function parseDshClient(pkgName, value) {
	if (value === void 0) return void 0;
	if (typeof value !== "object" || value === null) throw new Error(`client-modules: ${pkgName} has a non-object dsh.client declaration`);
	const decl = value;
	if (typeof decl.platform !== "string") throw new Error(`client-modules: ${pkgName} dsh.client.platform must be a string`);
	const inject = optionalStringArray(pkgName, "dsh.client.inject", decl.inject);
	const external = optionalStringArray(pkgName, "dsh.client.external", decl.external);
	if (decl.immediately !== void 0 && typeof decl.immediately !== "boolean") throw new Error(`client-modules: ${pkgName} dsh.client.immediately must be a boolean`);
	...
}
```

本包 `package.json` 的 `dsh.client` 是 `{"platform":"web","immediately":true,"inject":["@deepseek-ai/dsh-client-ui-plugin-manager"]}`，键集合在上述四个之内；运行时注册对象在 `client.js:366` 起，只有 `id` / `__pure` / `factory`，由 `client.js:3108` 的 `window.__ModuleLoader__.load(REGISTRATION)` 提交。rc.2 的宿主契约（t2 第 2 条）已实测这套形状在加载器里等价接受，rc.4 没有新增必填声明。

## 3. `engines.dsh` 判定矩阵

```console
$ node -e "const s=require('semver');const r=require('./package.json').engines.dsh;console.log(r);console.log(s.validRange(r,{includePrerelease:true}))"
^0.2.2-rc.1 || ^0.3.0-rc.2
>=0.2.2-rc.1 <0.3.0-0||>=0.3.0-rc.2 <0.4.0-0
$ node -e "const s=require('semver');const r=require('./package.json').engines.dsh;for(const v of ['0.2.1-rc.5','0.2.2-alpha.3','0.2.2-rc.1','0.2.2-rc.2','0.2.2-rc.3','0.2.2-rc.5','0.2.3','0.3.0-alpha.1','0.3.0-rc.1','0.3.0-rc.2','0.3.0-rc.3','0.3.0-rc.4','0.3.0','0.4.0-alpha.1','0.4.0','0.5.0']){console.log(v.padEnd(14),s.satisfies(v,r,{includePrerelease:true}))}"
0.2.1-rc.5     false
0.2.2-alpha.3  false
0.2.2-rc.1     true
0.2.2-rc.2     true
0.2.2-rc.3     true
0.2.2-rc.5     true
0.2.3          true
0.3.0-alpha.1  false
0.3.0-rc.1     false
0.3.0-rc.2     true
0.3.0-rc.3     true
0.3.0-rc.4     true
0.3.0          true
0.4.0-alpha.1  false
0.4.0          false
0.5.0          false
```

- 0.3.0-rc.3 / rc.4 落在 `>=0.3.0-rc.2 <0.4.0-0` 内，不需要改范围。
- `0.3.0-rc.1` 被拒是这个范围的本意（它从未被实测）；`0.3.0-alpha.1` 同理。
- `0.4.0-alpha.1` / `0.4.0` / `0.5.0` 被 `<0.4.0-0` 拒绝，没有误放行。

同一条判定由宿主的 `evaluatePluginCompatibility()` 用相同参数执行（§2.1 `lib/index.js:1424`），所以在 0.3.0-rc.3 / rc.4 上安装闸门会放行。

## 4. 本次实际改动

| 文件 | 位置 | 改动 | 原因 |
| --- | --- | --- | --- |
| `package.json` | `:3` | `version` 1.0.5 → 1.0.6 | 1.0.5 是 npm 上的最后一个发布版，manifest 仍是 `^0.2.2-rc.1`；不发 1.0.6 的话 rc.4 用户装到的还是旧 manifest，会被引擎闸门静默跳过 |
| `package-lock.json` | `:3`、`:9` | 根 `version` 同步 1.0.6 | 与 `package.json` 保持一致 |
| `test/engines.test.mjs` | `:12-13`、`:25-26` | 注释改「0.3.0 rc line through rc.4」；正例补 `0.3.0-rc.3`、`0.3.0-rc.4` | 把兼容承诺钉进测试；负例保持 `0.2.1-rc.5` / `0.2.2-alpha.3` / `0.3.0-alpha.1` / `0.3.0-rc.1` / `0.4.0-alpha.1` / `0.4.0` |
| `README.md` | `:118` | 兼容段补 rc.3 / rc.4 的零改动结论 | 用户可见的兼容承诺 |
| `docs/UPGRADE-0.3.0-rc4.md` | 新增 | 本文件 | 可证伪的 rc.4 复核存档 |

`client.js`、`index.js`、`cordis.patch.yml` 相对 `645d849` 未改动（`git diff 645d849 -- client.js index.js cordis.patch.yml` 为空）。`package.json` 的 `engines.dsh` 本身也不变。

## 5. 限制与未覆盖项

- **没有在 0.3.0-rc.4 上真机启动**：本机 DSH 仍是 0.2.2-rc.5。rc.2 时做过临时 profile 的 `dsh web` 冒烟（`HOST-CONTRACT-0.3.0.md` §5），rc.4 未重做；本文件的 rc.4 结论来自 npm 发布包的静态比对与官方 tag 树。
- **没有在浏览器内执行 rc.4 的 `client.js`**：点击、浮层、更新进度等运行期行为属于冒烟/验证环节，本次未覆盖。
- **指南缺失 ≠ 没有破坏性变更**：如果 rc.3 / rc.4 存在未写进 `docs/upgrade-guide` 的行为变化，只有 §2 的九个耦合点被覆盖。
- 证据目录 `/tmp/rc4probe/` 是解包缓存，可能被清理；重建方式：`npm pack @deepseek-ai/dsh-<pkg>@0.3.0-rc.4`（如 `dsh-app-boot`、`dsh-plugin-manager`、`dsh-client-ui-plugin-manager`、`dsh-client-modules`、`cordis@4.2.1`）后解包到同名目录即可复现上述命令。
