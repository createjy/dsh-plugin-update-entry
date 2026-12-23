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
| 未做（t5 自身） | rc.4 上的真机启动与浏览器冒烟（本机宿主仍是 0.2.2-rc.5，限制见 §5）。t6 复核已在临时 rc.4 实例上补齐，实测见 §7 |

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
扫描 16 个文件 / 5025 行
纳入考虑的 guide 条目: 71
命中: 0 处（critical(package) 0 / high(member) 0 / medium(code) 0 / info 0），涉及 0 条官方变更
宿主实测: 核查 0 个包命中，0 个因包仍在宿主降级为 info
```

注意 guide 根要指向 `docs/upgrade-guide` 本身。若传 tag 检出的根目录，脚本输出 `guidesConsidered: 0`，那次扫描是空转，不能当证据。

上面的行数是在 `dfdb3ae` 提交上跑出来的。基线 `645d849` 用同一条命令是 5023 行，本提交把 `test/engines.test.mjs` 从 35 行改到 37 行（正例补 rc.3 / rc.4、注释改一行），净 +2，所以现在是 5025 行。复算时请在 `dfdb3ae` 的工作树上跑，别拿基线数字对；扫描对象是源码与测试（`docs/` 不计入，否则本提交新增的 215 行文档会让总数变大）。

## 2. 九个宿主耦合点逐项复核

| # | 检查项 | 结论 | 证据（文件:行 / 命令） | 要改代码吗 |
| --- | --- | --- | --- | --- |
| 1 | 官方升级指南新增条目 | 0 条 | §1 的 `ls docs/upgrade-guide`：24 个目录，最新 `v0.3.0-rc.2`，无 rc.3/rc.4 目录 | 否 |
| 2 | 指南锚点扫描 | 0 命中 | §1.1：16 文件 / 5025 行（基线 `645d849` 为 5023 行，本提交自身 +2 行）/ 71 条 guide / `findingCount: 0` | 否 |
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

- **没有在 0.3.0-rc.4 上真机启动**：本机 DSH 仍是 0.2.2-rc.5。rc.2 时做过临时 profile 的 `dsh web` 冒烟（`HOST-CONTRACT-0.3.0.md` §5），rc.4 未重做；本文件的 rc.4 结论来自 npm 发布包的静态比对与官方 tag 树。**补充（t6 复核）**：rc.4 的真机启动与浏览器冒烟已由 t6 阶段的独立复核在临时实例上补齐，实测数据见 §7——本节说的是 t5 自身的取证范围，两条并不冲突。
- **没有在浏览器内执行 rc.4 的 `client.js`**：点击、浮层、更新进度等运行期行为属于冒烟/验证环节，本次未覆盖。**补充（t6 复核）**：rc.4 的 `client.js` 已在临时实例的浏览器内实测点击、浮层与更新进度，实测数据见 §7——本节说的是 t5 自身的取证范围。
- **指南缺失 ≠ 没有破坏性变更**：如果 rc.3 / rc.4 存在未写进 `docs/upgrade-guide` 的行为变化，只有 §2 的九个耦合点被覆盖。
- 证据目录 `/tmp/rc4probe/` 是解包缓存，可能被清理；重建方式：`npm pack @deepseek-ai/dsh-<pkg>@0.3.0-rc.4`（如 `dsh-app-boot`、`dsh-plugin-manager`、`dsh-client-ui-plugin-manager`、`dsh-client-modules`、`cordis@4.2.1`）后解包到同名目录即可复现上述命令。

## 7. 独立复核的真机取证

> 分节说明：正文到 §5 结束，本节沿用复核记录的分节号（§7）。
> 出处：本节数据由 t6 复核阶段在临时实例上独立跑测，**不是 t5 自身取证**；§5 前两条对 t5 取证范围的描述依然成立。实例宿主是 `/tmp/dshinst-rc4`，`DSH_HOME=/tmp/v6-home`，复核结束后宿主已退出，产物保留在 `/tmp/v6-home`。

### 7.1 实例与启动

| 项 | 实测值 |
| --- | --- |
| 宿主版本 | `/tmp/dshinst-rc4/node_modules/@deepseek-ai/dsh/package.json` 的 `version` = `0.3.0-rc.4` |
| `DSH_HOME` | `/tmp/v6-home` |
| 启动 | `dsh web --no-open --port 0` → `http://127.0.0.1:61445`（`/tmp/v6-home/url.txt`） |
| 引擎闸门 | `host.log` 里 `grep -c "skipping profile bundle"` = `0` |

`host.log` 全文只有一行（就是那条启动 URL），所以这一项只能证明「没有跳过提示」。正向证据在 7.2：boot manifest 里出现了本插件条目，没被引擎闸门丢掉。

### 7.2 加载与锚点

- 首页 `index.html` = **51,770 B**（`home.html` 同为 51,770 B，是更早一次快照，manifest 里的 `rev` 不同）。
- boot manifest 条目原文（此处省略 `url` 字段）：
  `{"id":"dsh-plugin-update-entry","rev":"c44eee187df5","inject":["@deepseek-ai/dsh-client-ui-plugin-manager"],"immediately":true}`
- `[data-plugin-toolbar]` 内 `.pue-all` 存在——批量入口挂上了。
- `cardEnd` 的子节点实测是 `[span.pue-slot > button.pue-btn「更新」][span.X_2TxG_bundleToggle > switch]`：本插件入口在最前，官方开关其后。
- 点 `.pue-all` 弹出 `.pue-panel`（`aria-label` 为「可更新的插件」），`.pue-bulk-item` 列出两条：`dsh-plugin-update-entry 1.0.0 → 1.0.6`、`probe-update-target 1.0.0 → 1.0.1`。

这也顺带证明 §2.2 的静态结论在运行期成立：`data-plugin-*` 属性与 `X_2TxG_` 前缀类名在 0.3.0-rc.4 的构建产物里都还能命中。

### 7.3 三次真实更新

| # | 动作 | 结果 |
| --- | --- | --- |
| 1 | `dsh-plugin-update-entry` 1.0.0 → 1.0.6 | 成功 |
| 2 | `dsh-plugin-update-entry` 1.0.6 → 1.0.7（自更新，即插件更新自己） | 成功 |
| 3 | `probe-update-target` 1.0.0 → 1.0.1 | 成功 |

收尾状态三处一致（profile 声明 / `node_modules` 实装 / `pnpm-lock.yaml`）：

```console
$ node -p "JSON.stringify(require('/tmp/v6-home/profiles/web/package.json').dependencies)"
{ "dsh-plugin-update-entry": "1.0.7", "probe-update-target": "1.0.1" }
$ node -p "require('/tmp/v6-home/profiles/web/node_modules/probe-update-target/package.json').version"
1.0.1
$ sed -n '9,32p' /tmp/v6-home/profiles/web/pnpm-lock.yaml
  .:
    dependencies:
      dsh-plugin-update-entry:
        specifier: 1.0.7
        version: 1.0.7
      probe-update-target:
        specifier: 1.0.1
        version: 1.0.1

packages:

  dsh-plugin-update-entry@1.0.7:
    resolution: {integrity: sha512-UdC62g...（此处截断，原文件为完整 sha512）}
    engines: {dsh: ^0.2.2-rc.1 || ^0.3.0-rc.2}

  probe-update-target@1.0.1:
    resolution: {integrity: sha512-sasvpY+...（同上截断）}
    engines: {dsh: ^0.2.2-rc.1 || ^0.3.0-rc.2}

snapshots:

  dsh-plugin-update-entry@1.0.7: {}

  probe-update-target@1.0.1: {}
```

锁文件里那行 `engines: {dsh: ^0.2.2-rc.1 || ^0.3.0-rc.2}` 是 1.0.6 / 1.0.7 的 manifest 被 pnpm 原样记录下来的结果，也说明 rc.4 宿主解析并接受了扩宽后的范围（§3）。

plugin-manager 自己的操作日志（`profiles/web/.plugin-manager/logs/operation-*/pnpm.log`）留了痕，六次操作对应上面三次更新的卸载与安装：

```console
+ dsh-plugin-update-entry 1.0.6      Done in 924ms
- dsh-plugin-update-entry ^1.0.0     Done in 264ms
+ dsh-plugin-update-entry 1.0.7      Done in 6.3s
- dsh-plugin-update-entry 1.0.6      Done in 167ms
+ probe-update-target 1.0.1          Done in 8.3s
- probe-update-target 1.0.0          Done in 288ms
```

### 7.4 浮层步骤与宿主事件

- 以约 250 ms 的间隔采样 `.pue-step` 的 `data-state`，实测依次点亮：
  `active:检查 1.0.1` → `done:✓检查` / `active:停止并移除 1.0.0` → `done:✓停止并移除` / `active:从…安装 1.0.1`。
- 同一时间抓浏览器的 WS 帧（CDP `Network.webSocketFrameReceived`，按 `plugin-manager/update-state` 过滤）：复核探针抓到宿主在发 `plugin-manager/update-state`，`step` 取到 `checking` / `removing` / `installing` 三个值。这补上了 §2.3 的运行时闭环——rc.4 上事件还在发，而且本插件 `client.js:920` 的订阅在真实更新里被驱动了。
- 三轮更新全程无报错、无卡死。

### 7.5 边界

- 单实例、单平台（macOS）、pnpm 包管理器；Windows / Linux、npm 分支、断网与权限失败路径都没覆盖。
- 复核用的 CDP 驱动是一次性脚本（`/tmp/v6-home/step*.mjs`），宿主已退出；要重跑得按 §5 最后一条重建 rc.4 实例。
- 本节不改变 §4 的改动范围：`client.js` 依然未改。
