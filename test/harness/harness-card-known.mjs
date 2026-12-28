/* A package the bulk panel has found an update for must also get its card
   entry, even though the official "可更新" badge never rendered (that badge
   only exists after the official refresh, which the bulk path skips). The
   card entry then has to work: open the popover with the already-read
   version list, run the update, and disappear after success. */
import { JSDOM } from 'jsdom'
import { Context, Service } from '@deepseek-ai/cordis'

const P = process.env.PUE_PREFIX || 'w6M7KW_'
const card = (name) => `
<li class="${P}card" data-plugin-package="${name}">
  <div class="${P}cardHead"><div class="${P}cardMain"><div class="${P}titleRow">
    <button class="${P}cardTitle">${name}</button></div></div>
  <div class="${P}cardEnd"><span class="${P}bundleToggle">
    <button role="switch" aria-checked="true"></button></span></div></div></li>`
const dom = new JSDOM(`<!doctype html><html><body>
<div class="${P}toolbar" data-plugin-toolbar="true">
  <span class="${P}updatesNote" data-tone="info">2 个插件可更新</span>
  <button aria-label="刷新">刷新</button>
</div>
<div class="${P}pageBody" data-plugin-body><ul class="${P}cards">
${card('dsh-flaky')}${card('dsh-ops')}${card('dsh-plain')}
</ul></div></body></html>`, { url: 'http://127.0.0.1:62885/' })
const { window } = dom
Object.assign(globalThis, {
  window, document: window.document, HTMLElement: window.HTMLElement,
  Element: window.Element, Node: window.Node, MutationObserver: window.MutationObserver,
  getComputedStyle: window.getComputedStyle,
  requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: clearTimeout,
  localStorage: window.localStorage, sessionStorage: window.sessionStorage,
})
Object.defineProperty(globalThis, 'crypto', { value: { randomUUID: () => `req-${Math.random().toString(16).slice(2)}` }, configurable: true })
window.__ModuleLoader__ = { load(def) { globalThis.__reg = def } }

const calls = []
globalThis.fetch = async (url) => {
  calls.push(String(url))
  if (String(url).includes('registry')) {
    return { ok: true, json: async () => ({ version: '9.9.9', repository: { url: 'git+https://github.com/example-org/x.git' } }) }
  }
  if (String(url).includes('api.github.com')) {
    return { ok: true, json: async () => ([{ tag_name: 'v2.6.4', published_at: '2026-11-02T00:00:00Z', html_url: 'https://github.com/example-org/x/releases/tag/v2.6.4', body: '说明' }]) }
  }
  return { ok: false, status: 404, json: async () => ({}) }
}

const root = new Context()
class Locale extends Service {
  register() { return () => {} }
  bind() { return (k) => k }
}
new Locale(root, 'locale')
class Remote extends Service { $on() { return () => {} } }
new Remote(root, 'remote')

const CLIENT = new URL('../../client.js', import.meta.url).pathname
await import(CLIENT)
const reg = globalThis.__reg

class Ns extends Service {
  async listBundles() {
    calls.push(['listBundles'])
    return { ok: true, value: [
      { name: 'dsh-flaky', installed: true, updatable: true, version: '2.5.0' },
      { name: 'dsh-ops', installed: true, updatable: true, version: '0.9.1' },
    ] }
  }
  async listVersions(name) {
    calls.push(['listVersions', name])
    if (name === 'dsh-ops') {
      return { ok: true, value: { status: 'listed', installed: '0.9.1', registry: 'registry.npmjs.org', versions: [] } }
    }
    return { ok: true, value: {
      status: 'listed', installed: '2.5.0', registry: 'registry.npmjs.org',
      versions: [
        { version: '2.6.4', publishedAt: '2026-11-12T00:00:00Z', tags: ['latest'], prerelease: false, bundle: true },
        { version: '2.6.3', publishedAt: '2026-10-20T00:00:00Z', tags: [], prerelease: false, bundle: true },
      ],
    } }
  }
  async updateBundle(name, version) {
    calls.push(['updateBundle', name, version])
    await new Promise((r) => setTimeout(r, 10))
    return { ok: true, value: { from: '2.5.0', to: version, step: 'install', result: { changed: true, application: 'applied' } } }
  }
}
new Ns(root, 'remote.pluginManager')

const tick = (ms = 120) => new Promise((r) => setTimeout(r, ms))
const cardOf = (name) => document.querySelector(`li[data-plugin-package="${name}"]`)
const entryOn = (name) => cardOf(name).querySelector('.pue-btn')

await root.plugin({ name: reg.id, inject: reg.inject, apply: reg.factory({}).apply })
await tick(250)
console.log('1 beforeBulk', JSON.stringify([entryOn('dsh-flaky'), entryOn('dsh-ops'), entryOn('dsh-plain')].map(Boolean)))

const all = document.querySelector('.pue-all')
all.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await tick(600)
console.log('2 afterBulk', JSON.stringify([entryOn('dsh-flaky'), entryOn('dsh-ops'), entryOn('dsh-plain')].map(Boolean)))
console.log('2b badgeAbsent', !cardOf('dsh-flaky').querySelector('[class*="statusTag"]'))

const button = entryOn('dsh-flaky')
button.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await tick(200)
const pop = cardOf('dsh-flaky').querySelector('.pue-pop')
console.log('3 popover', Boolean(pop), 'versions', JSON.stringify([...pop.querySelectorAll('.pue-row')].map((n) => n.getAttribute('data-version'))))
console.log('3b chip', pop.querySelector('.pue-chip')?.textContent.trim())

const primary = [...pop.querySelectorAll('.pue-primary')].find((b) => /更新到/.test(b.textContent))
primary.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await tick(80)
const confirm = [...pop.querySelectorAll('.pue-primary')].find((b) => b.textContent.trim() === '更新')
confirm.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await tick(900)
console.log('4 updates', JSON.stringify(calls.filter((c) => c[0] === 'updateBundle')))
console.log('4b entryGone', !entryOn('dsh-flaky'))
