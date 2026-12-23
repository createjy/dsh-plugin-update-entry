# 宿主复核记录：DSH 0.3.0-rc.4 → 0.3.0-rc.5

> 对象：`dsh-plugin-update-entry`（复核时 1.0.7，本次升到 1.0.8）
> 基准：`docs/UPGRADE-0.3.0.md`（rc.2 官方指南 94 条逐条判定）、`docs/HOST-CONTRACT-0.3.0.md`（rc.2 宿主契约实测）、`docs/UPGRADE-0.3.0-rc4.md`（rc.4 复核）
> 被测宿主：npm 上的 `@deepseek-ai/dsh-*@0.3.0-rc.5` tarball（解包于 `/tmp/q5-*/package`）与官方仓库 tag `dsh-v0.3.0-rc.5`
> 判定日期：2026-12-23

## 0. 结论摘要

| 项 | 结论 |
| --- | --- |
| rc.5 新增的官方升级指南条目 | **0 条**（tag 树内没有 `v0.3.0-rc.3` / `v0.3.0-rc.4` / `v0.3.0-rc.5` 目录，见 §1） |
| 判定「需要改 `client.js` / `index.js` / `cordis.patch.yml`」 | **0 处** |
| `engines.dsh` 是否需要改 | **否**，`>=0.2.2-rc.1` 无上限，已覆盖 rc.5（矩阵见 §3） |
| 本次实际改动 | 版本升 1.0.8；`test/engines.test.mjs` 正例补 rc.5 与文案；README 两处；本文件 |
| 未做 | rc.5 上的真机启动与浏览器冒烟（本机宿主仍是 0.2.2-rc.5，限制见 §5） |

**一句话**：rc.5 没有新增官方升级指南条目，§2 的九个宿主耦合点逐项比对未变（四个官方包与 rc.4 逐字节比对：UI 与 plugin-manager 的代码文件完全相同，app-boot 只差 `package.json`，client-modules 只差一行 commit 字符串），插件代码零改动；升 1.0.8 是把 rc.5 这个宿主版本写进测试与兼容承诺。

## 1. 取证：rc.5 没有新增官方升级指南条目

```console
$ R=/Users/openclaw/.cache/dsh-plugin-fast-adapt/harness-dsh-v0.3.0-rc.5
$ git -C "$R" describe --tags
dsh-v0.3.0-rc.5
$ git -C "$R" rev-parse --short HEAD
42235f1
$ node -p "require('$R/package.json').version"
0.3.0-rc.5
$ ls "$R/docs/upgrade-guide" | wc -l
      24
$ ls "$R/docs/upgrade-guide" | tail -3
v0.3.0-alpha.1
v0.3.0-rc.1
v0.3.0-rc.2
$ ls "$R/docs/upgrade-guide" | grep -E 'v0\.3\.0-(rc\.3|rc\.4|rc\.5)'
（无输出，grep 退出码 1）
```

由此能证明的命题只有一条：**截至 tag `dsh-v0.3.0-rc.5`，官方仓库 `docs/upgrade-guide/` 下不存在 `v0.3.0-rc.3` / `v0.3.0-rc.4` / `v0.3.0-rc.5` 目录，因此没有为这三个版本新增的升级指南条目**。树里 24 个目录覆盖 `v0.1.7-rc.2` 到 `v0.3.0-rc.2`，与 rc.4 时相同。

这**不是**「rc.5 没有破坏性变更」的全称断言——指南没覆盖到的部分由 §2 的宿主耦合点比对兜底，仍未覆盖的部分列在 §5。

### 1.1 指南锚点扫描

```console
$ node ~/.dsh/lazy-toolbox/skills/plugin-fast-adapt/scripts/code-scan.mjs \
    /Users/openclaw/Documents/plugins/plugin-update-entry \
    /Users/openclaw/.cache/dsh-plugin-fast-adapt/harness-dsh-v0.3.0-rc.5/docs/upgrade-guide \
    0.2.2-rc.5 0.3.0-rc.5
...
扫描 17 个文件 / 5203 行
纳入考虑的 guide 条目: 71
命中: 0 处（critical(package) 0 / high(member) 0 / medium(code) 0 / info 0），涉及 0 条官方变更
宿主实测: 核查 0 个包命中，0 个因包仍在宿主降级为 info
```

注意 guide 根要指向 `docs/upgrade-guide` 本身。扫描对象是源码与测试（`docs/` 不计入）。行数 5203 来自本提交前的 `21adab3` 工作树；本文件新增后不再一致，复算请在 `21adab3` 上跑。

## 2. 九个宿主耦合点逐项复核

| # | 检查项 | 结论 | 证据（文件:行 / 命令） | 要改代码吗 |
| --- | --- | --- | --- | --- |
| 1 | 官方升级指南新增条目 | 0 条 | §1 的 `ls docs/upgrade-guide`：24 个目录，最新 `v0.3.0-rc.2`，无 rc.3/rc.4/rc.5 目录 | 否 |
| 2 | 指南锚点扫描 | 0 命中 | §1.1：17 文件 / 5203 行 / 71 条 guide / `findingCount: 0` | 否 |
| 3 | `engines.dsh` 是否覆盖 rc.5 | 覆盖 | §3 矩阵：`0.3.0-rc.5=true`、`>=0.2.2-rc.1` 无上限 | 否 |
| 4 | 引擎判定闸门实现 | 未变 | `dsh-app-boot@0.3.0-rc.5 lib/index.js:1423` `function satisfies(runtimeVersion, range)`、`:1424` `semver.satisfies(runtimeVersion, range, { includePrerelease: true })`、`:1458` `evaluatePluginCompatibility`、`:3054-3055` 命中即 `throw` | 否 |
| 5 | 官方 DOM 锚点与 CSS 前缀 | 健在 | `dsh-client-ui-plugin-manager@0.3.0-rc.5 lib/client.js`（421,131 B，与 rc.4 **逐字节相同**）含 `data-plugin-package`×2 / `data-plugin-panel`×1 / `data-plugin-body`×1 / `data-plugin-toolbar`×1；CSS module 前缀仍是 `X_2TxG_`（587 次；`cardEnd` / `statusTag` / `bundleToggle` / `updatesNote` 都在） | 否 |
| 6 | `plugin-manager/update-state` 事件 | Host 仍发出 | `dsh-plugin-manager@0.3.0-rc.5 lib/types/index.js:802` `this.ownerContext.emit('plugin-manager/update-state', { requestId, step })`；类型声明 `lib/types/types.d.ts:453`；typert 清单 `lib/typert.host.js:1671`；本插件订阅在 `client.js:921` | 否 |
| 7 | `BundleInfo` 字段 | 未变 | plugin-manager 的 `lib/types/index.js` 与 rc.4 **逐字节相同**（`diff -q` 无输出）；`interface BundleInfo` 块 `diff -u` 为空；顶层 18 个字段 | 否 |
| 8 | cordis 4.2.1 | 零破坏 | 三个 rc.5 包 `package.json` 均依赖 `"@deepseek-ai/cordis": "~4.2.1"`，与 rc.4 相同；rc.2 时已实测 4.2.0 → 4.2.1 的守卫文案与 `ctx.get` 语义未变 | 否 |
| 9 | `dsh.client` 声明与运行时注册形状 | 未变 | `dsh-client-modules@0.3.0-rc.5 lib/index.js:151` `function parseDshClient(pkgName, value)`（该文件与 rc.4 唯一差别是 `:906` 的 commit 字符串 `63fc956` → `2166715`）；本包 `package.json` 的 `dsh.client` 只用了 `platform` / `immediately` / `inject`；运行时只传 `{ id, __pure, factory }`（`client.js:366-388`、`client.js:3154`） | 否 |

### 2.1 第 4 条：引擎闸门

```console
$ AB=/tmp/q5-dsh-app-boot/package
$ node -p "require('$AB/package.json').version"
0.3.0-rc.5
$ grep -n "includePrerelease\|function evaluatePluginCompatibility\|evaluatePluginCompatibility(bundleManifest" "$AB/lib/index.js"
1424:	return range.trim() !== "" && semver.satisfies(runtimeVersion, range, { includePrerelease: true });
1458:function evaluatePluginCompatibility(manifest, exemptions = {}, runtimeVersion = getDshRuntimeVersion()) {
3054:		const issue = evaluatePluginCompatibility(bundleManifest, exemptions);
```

与 rc.4 的 `docs/UPGRADE-0.3.0-rc4.md` §2.1 逐字同形，行号也相同。app-boot 整包 `diff -rq` 只报 `package.json`（以及 rc.4 解包目录多出的 `package-lock.json` / `node_modules`）。

### 2.2 第 5 条：锚点与 CSS 前缀

```console
$ C=/tmp/q5-dsh-client-ui-plugin-manager/package/lib/client.js
$ wc -c "$C"
  421131 /tmp/q5-dsh-client-ui-plugin-manager/package/lib/client.js
$ grep -o "data-plugin-package\|data-plugin-panel\|data-plugin-body\|data-plugin-toolbar" "$C" | sort | uniq -c
   1 data-plugin-body
   2 data-plugin-package
   1 data-plugin-panel
   1 data-plugin-toolbar
$ grep -o "X_2TxG_[A-Za-z]*" "$C" | grep -E "cardEnd|statusTag|bundleToggle|updatesNote" | sort -u
X_2TxG_bundleToggle
X_2TxG_cardEnd
X_2TxG_statusTag
X_2TxG_updatesNote
$ diff -q /tmp/rc4probe/deepseek-ai-dsh-client-ui-plugin-manager-0.3.0-rc.4/package/lib/client.js "$C"
（无输出）
```

rc.5 的 UI client.js 与 rc.4 逐字节相同，所以锚点与前缀结论直接沿用 rc.4 的实测。插件侧选择器在 `client.js:391-401`，全部是 `[data-plugin-*]` 精确属性选择器与 `[class*="cardEnd"]` 这类类名子串匹配。

### 2.3 第 6 条：`plugin-manager/update-state`

```console
$ P=/tmp/q5-dsh-plugin-manager/package
$ grep -n "plugin-manager/update-state" "$P/lib/types/index.js" "$P/lib/types/types.d.ts" "$P/lib/typert.host.js"
$P/lib/types/index.js:802:                    this.ownerContext.emit('plugin-manager/update-state', { requestId, step });
$P/lib/types/types.d.ts:453:        'plugin-manager/update-state'(progress: PluginUpdateProgress): void;
$P/lib/typert.host.js:1671:        "name": "plugin-manager/update-state",
```

plugin-manager 的 `lib/types/index.js` 与 rc.4 逐字节相同；本插件 `client.js:921` 的 `bus.$on(...)` 订阅继续有效。

### 2.4 第 7 条：`BundleInfo` 与 plugin-manager 整包

```console
$ diff -q /tmp/rc4probe/deepseek-ai-dsh-plugin-manager-0.3.0-rc.4/package/lib/types/index.js \
          /tmp/q5-dsh-plugin-manager/package/lib/types/index.js
（无输出）
$ awk '/interface BundleInfo/,/^}/' /tmp/q5-dsh-plugin-manager/package/lib/types/types.d.ts > /tmp/bi-rc5.txt
$ diff -u /tmp/bi-rc4.txt /tmp/bi-rc5.txt
（无输出）
$ grep -cE '^    [a-zA-Z].*[:?]' /tmp/bi-rc5.txt
18
```

`diff -rq` 只报 `package.json`（版本号），所以 rc.4 → rc.5 的 plugin-manager 发布包除版本号外逐字节相同——`BundleInfo`、事件、`listVersions`、`updateBundle` 都在其中，不可能发生签名变化。

### 2.5 第 8 条：cordis 4.2.1

```console
$ grep -h '"@deepseek-ai/cordis"' /tmp/q5-dsh-app-boot/package/package.json \
    /tmp/q5-dsh-plugin-manager/package/package.json \
    /tmp/q5-dsh-client-ui-plugin-manager/package/package.json
"@deepseek-ai/cordis": "~4.2.1"   （三个包都是）
```

rc.2 时已实测 4.1 → 4.2.0 的破坏项（`ctx.root` 移除、`symbols.config` → `metadata`、`locate` 解析顺序）插件均未使用；4.2.0 → 4.2.1 的守卫文案与 `ctx.get` 语义未变。rc.5 的依赖范围未变。

### 2.6 第 9 条：`dsh.client` 与注册形状

```console
$ M=/tmp/q5-clients-modules/package/lib/index.js
$ grep -n "function parseDshClient" "$M"
151:function parseDshClient(pkgName, value) {
$ diff -u /tmp/rc4probe/deepseek-ai-dsh-client-modules-0.3.0-rc.4/package/lib/index.js "$M"
-		const commit = "63fc956";
+		const commit = "2166715";
```

`client-modules` 的 rc.4 → rc.5 唯一代码差别是构造函数里的 commit 字符串，`parseDshClient` 与整份解析/构图逻辑未变。本包 `package.json` 的 `dsh.client` 是 `{"platform":"web","immediately":true,"inject":["@deepseek-ai/dsh-client-ui-plugin-manager"]}`，键集合在上述四个之内；运行时注册对象在 `client.js:366` 起，只有 `id` / `__pure` / `factory`，由 `client.js:3154` 的 `window.__ModuleLoader__.load(REGISTRATION)` 提交。

## 3. `engines.dsh` 判定矩阵

```console
$ node -e "const s=require('semver');const r=require('./package.json').engines.dsh;console.log(r)"
>=0.2.2-rc.1
$ node -e "const s=require('semver');const r=require('./package.json').engines.dsh;for(const v of ['0.2.1-rc.5','0.2.2-alpha.3','0.2.2-rc.1','0.2.2-rc.2','0.2.2-rc.5','0.2.3','0.3.0-alpha.1','0.3.0-rc.1','0.3.0-rc.2','0.3.0-rc.4','0.3.0-rc.5','0.3.0','0.4.0-alpha.1','0.4.0','0.5.0','9.0.0']){console.log(v.padEnd(14),s.satisfies(v,r,{includePrerelease:true}))}"
0.2.1-rc.5     false
0.2.2-alpha.3  false
0.2.2-rc.1     true
0.2.2-rc.2     true
0.2.2-rc.5     true
0.2.3          true
0.3.0-alpha.1  true
0.3.0-rc.1     true
0.3.0-rc.2     true
0.3.0-rc.4     true
0.3.0-rc.5     true
0.3.0          true
0.4.0-alpha.1  true
0.4.0          true
0.5.0          true
9.0.0          true
```

- 1.0.7 起 `engines.dsh` 只有下限，`0.3.0-rc.5` 及之后任何版本都会被引擎闸门放行。
- 早于下限的 `0.2.1-rc.5` / `0.2.2-alpha.3` 仍被拒（下限是最后一个实测版本）。
- 同一条判定由宿主的 `evaluatePluginCompatibility()` 用相同参数执行（§2.1 `lib/index.js:1424`）。

## 4. 本次实际改动

| 文件 | 位置 | 改动 | 原因 |
| --- | --- | --- | --- |
| `package.json` | `:3` | `version` 1.0.7 → 1.0.8 | 把 rc.5 写进一个可安装的发布版本 |
| `package-lock.json` | `:3`、`:9` | 根 `version` 同步 1.0.8 | 与 `package.json` 保持一致 |
| `test/engines.test.mjs` | `:30-31` | rc.4 用例文案改「the 0.3.0 line」；新增 `0.3.0-rc.5` 正例 | 把兼容承诺钉进测试 |
| `README.md` | `:111`、`:118`、`:119` | tarball 示例指向 v1.0.8；兼容段补 rc.5 零改动一句；CSS 前缀一句改准确（0.2.2-rc.5 桌面构建是 `w6M7KW_`，0.3.0-rc.5 是 `X_2TxG_`） | 用户可见的兼容承诺，并纠正上一版把前缀说反的句子 |
| `docs/UPGRADE-0.3.0-rc5.md` | 新增 | 本文件 | 可证伪的 rc.5 复核存档 |

`client.js`、`index.js`、`cordis.patch.yml` 相对 `21adab3` 未改动（`git diff 21adab3 -- client.js index.js cordis.patch.yml` 为空）。

## 5. 限制与未覆盖项

- **没有在 0.3.0-rc.5 上真机启动**：本机 DSH 仍是 0.2.2-rc.5，磁盘余量也放不下第二份 ~700 MB 的临时实例；本文件的 rc.5 结论来自 npm 发布包的静态比对与官方 tag 树。rc.4 的真机冒烟（`docs/UPGRADE-0.3.0-rc4.md` §7）与本文件互为补充，但不是在 rc.5 上跑的。
- **没有在浏览器内执行 rc.5 的 `client.js`**：点击、浮层、更新进度等运行期行为未在 rc.5 上覆盖；因为 rc.5 的 UI bundle 与 rc.4 逐字节相同，rc.4 的浏览器实测结论可以沿用，但没有 rc.5 自己的运行期证据。
- **指南缺失 ≠ 没有破坏性变更**：如果 rc.5 存在未写进 `docs/upgrade-guide` 的行为变化，只有 §2 的九个耦合点被覆盖。
- 证据目录 `/tmp/q5-*/package` 是解包缓存，可能被清理；重建方式：`npm pack @deepseek-ai/dsh-<pkg>@0.3.0-rc.5`（`dsh-app-boot`、`dsh-plugin-manager`、`dsh-client-ui-plugin-manager`、`dsh-client-modules`）后解包到同名目录即可复现上述命令。
