import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/**
 * The DOM behaviours — button placement, version list, hover notes, and the
 * update call — need a document, so they run in jsdom against the real
 * `client.js`. Each harness in `test/harness/` reproduces one transport shape
 * the browser can meet:
 *
 *   harness-real.mjs       a cordis service (`remote.pluginManager`) exists
 *   harness-transport.mjs  only `connection.rpc.call` is available
 *   harness-fetch.mjs      no service at all; only `fetch` reaches the Host
 *
 * They are separate processes on purpose: the module keeps its state, so a
 * second scenario in the same process would read the first one's caches.
 */
const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const harness = (name) => join(here, 'harness', name);

const hasJsdom = existsSync(join(root, 'node_modules', 'jsdom'));
const hasCordis = existsSync(join(root, 'node_modules', '@deepseek-ai', 'cordis'));
const noJsdom = hasJsdom ? false : 'run `npm install` first: the DOM harness needs jsdom';
const noCordis = hasCordis ? false : 'run `npm install` first: this harness needs @deepseek-ai/cordis';

function run(file, env = {}) {
  return execFileSync(process.execPath, [harness(file)], {
    encoding: 'utf8',
    timeout: 120000,
    env: { ...process.env, ...env },
  });
}

test('dom: service transport renders the button, versions, hover notes and updates', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-real.mjs');
  assert.match(output, /1 button 更新 beforeSwitch true/);
  assert.match(output, /2 rows \[ '0\.2\.100/);
  assert.match(output, /4 hover 0\.2\.100发布于/);
  assert.match(output, /5 afterLeave false/);
  assert.match(output, /6a confirm 将从 0\.2\.96 更新到 0\.2\.100/);
  assert.match(output, /7 update .*已更新到 0\.2\.100/);
  assert.match(output, /\["updateBundle","dsh-mcp-connector","0\.2\.100"\]/);
});

/**
 * The bulk surface hangs off the toolbar instead of a card: a button after the
 * official "N plugins can be updated" note, a panel listing every updatable
 * package, a per-item version picker, and release notes on those version rows.
 * The note is React state and vanishes during a refresh, so the harness removes
 * it mid-flow to prove the panel and a running batch survive.
 */
test('dom: the toolbar offers one-click updates for every updatable plugin', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk.mjs');
  assert.match(output, /1 button 一键更新 afterNote true/);
  assert.match(output, /2 panel true expanded true/);
  assert.match(output, /2c names \[ 'dsh-free-search', 'dsh-mcp-connector', 'dsh-model-think-level' \]/);
  /* A package the Host lists but cannot install here must be called out, not
   * silently dropped from the run. */
  assert.match(output, /2e blocked \[ 'dsh-model-think-level\|没有可直接安装的新版本' \]/);
  assert.match(output, /3b rows \[ '0\.9\.43', '0\.9\.42' \]/);
  assert.match(output, /4 hover true 0\.9\.43发布于/);
  assert.match(output, /5 afterLeave false/);
  /* A version check finishing in the background rebuilds the panel body. The
   * open notes must stay pinned to the same package+version row instead of
   * vanishing mid-read. */
  assert.match(output, /5b reopened 0\.9\.43发布于/);
  assert.match(output, /5c survived true 0\.9\.43发布于.* pinned 0\.9\.43/);
  assert.match(output, /6 retarget \[ '0\.9\.42', '0\.2\.100', '选择版本' \]/);
  /* Pressing Refresh hides the official note for minutes. The one-click entry
   * is the fast path that skips that serial check, so it must survive. */
  assert.match(output, /7 noteGone button true panel true inToolbar true count 3/);
  assert.match(output, /\["updateBundle","dsh-free-search","0\.9\.42"\],\["updateBundle","dsh-mcp-connector","0\.2\.100"\]/);
  assert.match(output, /9b foot 2 个已更新，0 个失败/);
  assert.match(output, /9d panelAlive true/);
  assert.match(output, /'dsh-model-think-level:已跳过'/);
});

/**
 * Two reports from the page, and the same root cause: `listBundles` calls a
 * package updatable when it *could* be updated, which is not the same as "a
 * newer version exists", and a version read that never landed is not the same
 * as "nothing to install".
 *
 *   - a package whose registry answer held no versions must not occupy a row
 *     claiming it is up to date;
 *   - a batch whose reads all failed must stay runnable — the first version of
 *     this footer counted only rows that already had a target, so it read
 *     "更新 0 个" and was disabled, which is exactly how a real update (the
 *     reported `dsh-model-think-level` 2.6.1) looked undetected. The run now
 *     re-reads those rows first.
 */
test('dom: the bulk panel hides up-to-date rows and retries unread ones', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-filters.mjs');
  /* dsh-ops answered "listed" with no versions: hidden, not shown as up to date. */
  assert.match(output, /1 rows \["dsh-dead","dsh-flaky"\]/);
  assert.match(output, /1b noUpToDateNote true/);
  /* A failed read is labelled as one, and the footer stays enabled. */
  assert.match(output, /2 picks \["error\|重试","error\|重试"\]/);
  assert.match(output, /3 runButton 更新 2 个 disabled false/);
  /* The run re-reads the unread row, which then updates. */
  assert.match(output, /4 updates \[\["updateBundle","dsh-flaky","2\.6\.4"\]\]/);
  assert.match(output, /4b readsAfterRun \{"dsh-flaky":2,"dsh-dead":2\}/);
  /* The row whose second read also failed is reported, not silently dropped. */
  assert.match(output, /4c states \["dsh-dead:已跳过","dsh-flaky:2\.6\.4"\]/);
  assert.match(output, /4d foot 1 个已更新，0 个失败 · 1 个已跳过/);
  assert.match(output, /4e opsHidden true/);
});

/**
 * A package the bulk panel found an update for must also get its card entry
 * when the official "可更新" badge is missing — the badge only appears after
 * the official refresh, which the bulk path deliberately skips. The entry has
 * to open with the already-read version list and switch off after success.
 */
test('dom: a bulk-detected update also mounts the card entry without a badge', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-card-known.mjs');
  assert.match(output, /1 beforeBulk \[false,false,false\]/);
  assert.match(output, /2 afterBulk \[true,false,false\]/);
  assert.match(output, /2b badgeAbsent true/);
  assert.match(output, /3 popover true versions \["2\.6\.4","2\.6\.3"\]/);
  assert.match(output, /3b chip 已安装 2\.5\.0/);
  assert.match(output, /4 updates \[\["updateBundle","dsh-flaky","2\.6\.4"\]\]/);
  assert.match(output, /4b entryGone true/);
});

/**
 * The official "N plugins can be updated" note only exists once every
 * background check finished, so pressing Refresh hides it for minutes. The
 * one-click entry is the fast path that skips that serial check, so it has to
 * survive the note being gone — otherwise the only way to reach it is to wait
 * for the slow refresh it was built to avoid.
 */
test('dom: the one-click entry stays on the toolbar without the official note', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-nonote.mjs');
  assert.match(output, /1 mounted true inToolbar true noteAbsent true/);
  /* Two registry rows, one of them answered with no versions: one row shows,
   * and the button advertises that same number rather than the raw count. */
  assert.match(output, /2 rows \["dsh-free-search"\]/);
  assert.match(output, /2b gitHidden true/);
  assert.match(output, /2c count 1 hidden false/);
  /* The note returning must reorder the button after it, never duplicate it. */
  assert.match(output, /3 afterNote true oneButton 1/);
  /* Leaving the tab takes the toolbar; the button and panel go with it. */
  assert.match(output, /4 noToolbar true panelClosed true/);
});

/**
 * A failed version check must not strand a bulk row. The card never had this
 * bug because opening it re-queries whenever the cache is stale and offers a
 * 重试 button when the query failed; the panel queried once at list time, so a
 * single transient failure left the row permanently showing "正在检查更新" and
 * clicking it produced nothing. This harness fails the check twice — at list
 * time and again on the retry that expanding triggers — and then proves the
 * row's own 重试 recovers and the update goes through.
 */
test('dom: a failed version check in the bulk panel is recoverable', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-retry.mjs');
  assert.match(output, /1 button 一键更新/);
  /* Not "正在检查更新": a failure has to be labelled as one. */
  assert.match(output, /2 failedPick 重试/);
  assert.match(output, /2b note 与 DSH 的连接尚未就绪/);
  /* Expanding re-queries, exactly like opening the card. */
  assert.match(output, /3 open true/);
  assert.match(output, /3b attempts 2/);
  assert.match(output, /4 retryOffered true/);
  assert.match(output, /4b rows \[ '0\.84\.1', '0\.84\.0' \]/);
  assert.match(output, /4c attempts 3/);
  assert.match(output, /4d pick 0\.84\.1/);
  assert.match(output, /\["updateBundle","dsh-context","0\.84\.1"\]/);
});

/**
 * DSH 0.2.2-rc.2 renamed every CSS-module class prefix (`w6M7KW_` -> `X_2TxG_`).
 * The plugin never matches a full class name, only substrings such as
 * `[class*="cardEnd"]`, so the entry must mount identically on the new build.
 * This runs the same harness against rc.2's prefix.
 */
test('dom: 0.2.2-rc.2 class prefixes still mount the entry', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-real.mjs', { PUE_PREFIX: 'X_2TxG_' });
  assert.match(output, /0 prefix X_2TxG_/);
  assert.match(output, /1 button 更新 beforeSwitch true/);
  assert.match(output, /2 rows \[ '0\.2\.100/);
  assert.match(output, /4 hover 0\.2\.100发布于/);
  assert.match(output, /5 afterLeave false/);
  assert.match(output, /7 update .*已更新到 0\.2\.100/);
  assert.match(output, /\["updateBundle","dsh-mcp-connector","0\.2\.100"\]/);
});

/**
 * DSH 0.2.2-rc.5 brought the `w6M7KW_` prefix back, and it renders the status
 * badge with a second hash token in front (`_tag_brmue_4 w6M7KW_statusTag`).
 * The plugin matches `[class*="statusTag"]`, so both spellings must mount.
 */
test('dom: 0.2.2-rc.5 class prefixes still mount the entry', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-real.mjs', {
    PUE_PREFIX: 'w6M7KW_',
    PUE_BADGE_CLASS: '_tag_brmue_4 w6M7KW_statusTag',
  });
  assert.match(output, /0 prefix w6M7KW_/);
  assert.match(output, /1 button 更新 beforeSwitch true/);
  assert.match(output, /2 rows \[ '0\.2\.100/);
  assert.match(output, /5 afterLeave false/);
  assert.match(output, /7 update .*已更新到 0\.2\.100/);
  assert.match(output, /\["updateBundle","dsh-mcp-connector","0\.2\.100"\]/);
});

/**
 * The gateway transport (`connection.rpc.call`) is the tier that works even
 * when the namespace service is not mounted in this fiber. Its `args` must be
 * ONE plain object keyed by parameter name — an array is refused by the Host
 * with `Remote payload must contain exactly one plain-object args field`.
 */
test('dom: connection.rpc transport passes named-argument objects', { skip: noJsdom }, () => {
  const output = run('harness-transport.mjs');
  assert.match(output, /rows \[ '0\.9\.42/);
  assert.match(output, /\["pluginManager\/listVersions","name\+options"\]/);
});

/**
 * The wire tier (`POST /api/pluginManager/<method>`) must carry the whole
 * feature when no cordis service resolves at all — the failure mode the live
 * page actually hit. This harness gives the module a hostile context (every
 * service read returns undefined) and only a fetch.
 */
test('dom: the /api wire tier works with no cordis services', { skip: noJsdom }, () => {
  const output = run('harness-fetch.mjs');
  assert.match(output, /1 button 更新 beforeSwitch true/);
  assert.match(output, /3 rows \[ '0\.9\.43/);
  assert.match(output, /4 hover 0\.9\.43发布于/);
  assert.match(output, /5 afterLeave false/);
  assert.match(output, /7 outcome .*已更新到 0\.9\.43/);
  assert.match(output, /\["updateBundle","name\+version\+options","0\.9\.43"\]/);
});

/**
 * The Host concatenates one classic script per batch. When a stale graph row
 * names this same file under a second id (seen after the rename), those bytes
 * land in one script twice. Two `const` declarations of the same name is a
 * parse error, so the whole batch dies before any line runs — and every package
 * scheduled after us with it. The bundle is function-wrapped for that reason,
 * and only the loader's own duplicate error for our id is swallowed.
 *
 * This harness runs in node:vm with no DOM on purpose: the property under test
 * is script-level, not page-level.
 */
test('duplicate: a batch that embeds this bundle twice still loads', { skip: noJsdom }, () => {
  const output = run('harness-duplicate.mjs');
  assert.match(output, /1 batch threw false/);
  assert.match(output, /2 registered \["dsh-plugin-update-entry","later-package"\]/);
  assert.match(output, /3 unrelated duplicate threw true/);
  assert.match(output, /4 our id count 1/);
});

/**
 * The official page asks `pluginInventory/list` first and refuses to manage
 * plugins when the deployment has no manageable profile. Reading `listBundles`
 * alone skips that gate, so the panel would offer updates the page cannot
 * apply. This harness answers `managementAvailable: false`, asserts no bundle
 * was even read, then flips it and proves the panel's retry lists normally.
 */
test('dom: the bulk panel respects the management gate', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-gate.mjs');
  assert.match(output, /1 gate true rows 0/);
  /* The gate must answer before any bundle is read: a panel that lists first
   * and asks later has already promised something it cannot do. */
  assert.match(output, /1b noBundlesRead true/);
  assert.match(output, /1c retry 重新读取/);
  assert.match(output, /2 listed \["dsh-free-search"\] gateGone true/);
  assert.match(output, /2b count 1/);
});

/**
 * Two things a run has to promise: unticked rows are left alone (partial
 * updates), and stopping is honest — the install already sent cannot be
 * recalled, so the panel says it is stopping, and one click on the toolbar
 * entry afterwards starts a fresh check instead of only closing the result.
 */
test('dom: unticked rows are skipped and a stopped run can start again', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-stop.mjs');
  assert.match(output, /1b boxes dsh-alpha:true dsh-beta:true dsh-gamma:true/);
  assert.match(output, /2 untick 更新 2 个 skip true excluded true notExpanded true/);
  assert.match(output, /2b deselectAll 更新 0 个 disabled true/);
  assert.match(output, /3 selectAll 更新 3 个/);
  assert.match(output, /4 running true stop 停止/);
  /* The click has to change what is on screen: an unchanged footer is what made
   * the stop button look dead while a multi-minute install ran. */
  assert.match(output, /5 stop true disabled true label 正在停止/);
  assert.match(output, /6 done dsh-alpha0\.1\.1(\d+s)? \| dsh-beta未勾选，已跳过 \| dsh-gamma已停止，未更新/);
  assert.match(output, /6b updates \[\["updateBundle","dsh-alpha","0\.1\.1"\]\]/);
  assert.match(output, /7 restart panel true reads 1->2/);
});

/**
 * A batch of sixteen shows two costs the panel used to hide: the version
 * re-read that never landed was retried one round trip at a time, and a
 * multi-minute install showed nothing at all. This pins the concurrent
 * re-read, the live clock, the per-row duration and the writer-lock retry.
 */
test('dom: unread versions are re-read in parallel and installs show their time', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-bulk-speed.mjs');
  assert.match(output, /1 peakReads 4/);
  /* A writer-lock timeout means the request never reached pnpm: it is queued
   * again after the batch drains rather than reported as a failed update. */
  assert.match(output, /4 locks \{"dsh-locky":1\} updates \["dsh-a","dsh-b","dsh-c","dsh-d","dsh-locky","dsh-locky"\]/);
  assert.match(output, /2 elapsed true true/);
  assert.match(output, /3b took 5/);
  assert.match(output, /5 eta true/);
});

/**
 * 1.0.7 opens `engines.dsh` so a future host still loads this bundle. The
 * contract that keeps that safe is fail-closed: when the anchors the plugin
 * hangs off are gone, it mounts nothing, throws nothing, and warns exactly
 * once — naming the running DSH version — but only when the page still looks
 * like the official plugins page (an unrelated page stays silent).
 */
test('dom: a changed plugin page layout mounts nothing and warns once', { skip: noJsdom || noCordis }, () => {
  for (const caseName of ['page', 'scope', 'card']) {
    const output = execFileSync(process.execPath, [harness('harness-noanchor.mjs'), caseName], {
      encoding: 'utf8',
      timeout: 120000,
      env: { ...process.env },
    });
    assert.match(output, new RegExp(`0 case ${caseName}`));
    assert.match(output, /1 threw false/);
    assert.match(output, /2 injected 0/);
    assert.match(output, /3 bodyUnchanged true/);
    if (caseName === 'page') {
      assert.match(output, /4 warns 0/);
    } else {
      assert.match(output, /4 warns 1/);
      assert.match(output, /6 hasVersion true/);
      assert.match(output, /5 warnText.*layout is not recognised/);
    }
  }
});

/**
 * 0.4.0-rc.1 turned the card list into a left rail: each package is a
 * `div.entryRow[data-plugin-package]` whose only child is a `<button>` that
 * carries an `updateDot[aria-label]` instead of a status tag, and there is no
 * `cardEnd` to insert before a switch. The entry has to sit after that button,
 * open a fixed-positioned popover (the rail clips), and leave rows without a
 * dot alone.
 */
test('dom: 0.4.0-rc.1 rail rows get the entry after the row button', { skip: noJsdom || noCordis }, () => {
  const output = run('harness-rail.mjs');
  assert.match(output, /0 rows 2 slots 1/);
  assert.match(output, /1 button 更新 row dsh-mcp-connector/);
  assert.match(output, /1b order true/);
  assert.match(output, /1c untouched true/);
  assert.match(output, /2 rows \[ '0\.2\.1002026-11-01✓', '0\.2\.992026-10-20✓' \]/);
  assert.match(output, /3b fixed true \d+px \d+px/);
  assert.match(output, /4 hover .*修复 MCP 连接超时/);
  assert.match(output, /5 afterLeave false/);
  assert.match(output, /popoverAlive true rowsNow 2/);
  assert.match(output, /6c confirm true/);
  assert.match(output, /7 update .*已更新到 0\.2\.100/);
  assert.match(output, /8 calls \[\["listVersions","dsh-mcp-connector","\{\}"\],\["updateBundle","dsh-mcp-connector","0\.2\.100"\]\]/);
});
