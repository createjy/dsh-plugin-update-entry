import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import semver from 'semver';

/**
 * DSH refuses to install a plugin whose `engines.dsh` range rejects the running
 * build (`unmetRequirements` in `@deepseek-ai/dsh-app-boot`), evaluated with
 * `includePrerelease: true`. Since 1.0.7 the range is open-ended on purpose:
 * an upper bound is what made a 0.2.x install vanish from the boot manifest
 * after the host moved to 0.3.0, taking self-update with it. The minimum is
 * the oldest build the plugin was checked against; everything newer loads, and
 * a host that changes the plugin page layout is met by the runtime self-check
 * (no mount, one console warning) instead of a version gate.
 */
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const accepts = (version) => semver.satisfies(version, manifest.engines.dsh, { includePrerelease: true });

test('engines.dsh has no upper bound', () => {
  assert.match(manifest.engines.dsh, /^>=0\.2\.2-rc\.1$/);
});

test('engines.dsh accepts every build from the verified minimum onwards', () => {
  assert.equal(accepts('0.2.2-rc.1'), true, 'the desktop build the plugin was verified on');
  assert.equal(accepts('0.2.2-rc.2'), true, 'the next desktop build, verified against its packages');
  assert.equal(accepts('0.2.2-rc.5'), true, 'the build the plugin was re-verified on');
  assert.equal(accepts('0.2.3'), true, 'later patches of the same minor line');
  assert.equal(accepts('0.3.0-rc.1'), true, 'earlier prerelease of the 0.3.0 line');
  assert.equal(accepts('0.3.0-rc.2'), true, 'the build this plugin was adapted to');
  assert.equal(accepts('0.3.0-rc.4'), true, 'the 0.3.0 line, host contract re-checked');
  assert.equal(accepts('0.3.0-rc.5'), true, 'the current latest, host contract re-checked');
  assert.equal(accepts('0.3.0'), true, 'the stable release of the adapted line');
  assert.equal(accepts('0.4.0-alpha.1'), true, 'next minor, loads with the runtime self-check');
  assert.equal(accepts('0.4.0-rc.1'), true, 'the rail-list layout this plugin was adapted to');
  assert.equal(accepts('0.4.1-alpha.1'), true, 'the latest alpha, re-verified against its packages');
  assert.equal(accepts('0.4.1-alpha.2'), true, 'the next alpha, cordis 4.3.1 symbol hosts');
  assert.equal(accepts('0.4.0'), true, 'next minor, loads with the runtime self-check');
  assert.equal(accepts('9.0.0'), true, 'a far future major still loads');
});

test('engines.dsh refuses only builds older than the verified minimum', () => {
  assert.equal(accepts('0.2.1-rc.5'), false, 'older minor line');
  assert.equal(accepts('0.2.2-alpha.3'), false, 'earlier prerelease of the minimum');
});

test('dsh.client does not pin the plugin to an official client package', () => {
  assert.equal('inject' in manifest.dsh.client, false,
    'a missing or failed official package must not stop this module from loading');
});

test('client.js no longer reads the deprecated cordis reflection alias', () => {
  /* DSH 0.4.1-alpha.1 (cordis 4.3) — guide `cordis-symbol-hosts`: the
   * `ctx.reflect` alias is deprecated in favour of `ctx[Context.services]`.
   * `ctx.get` stays the primary read; the symbol host replaces the fallback. */
  const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
  assert.equal(source.includes('ctx.reflect'), false, 'use ctx.get / Symbol.for("cordis.services")');
  assert.match(source, /Symbol\.for\('cordis\.services'\)/);
});
