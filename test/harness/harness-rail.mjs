/* Real cordis + real client.js on the 0.4.0-rc.1 plugin page: the card list
   became a left rail of `div.entryRow[data-plugin-package]` rows that carry no
   `cardEnd` and no status tag — only an `updateDot` with an aria-label. */
import { JSDOM } from 'jsdom'
import { Context, Service } from '@deepseek-ai/cordis'

const dom = new JSDOM(`<!doctype html><html><body>
<div class="X_2TxG_pageBody" data-plugin-body>
  <div class="X_2TxG_toolbar" data-plugin-toolbar="true">
    <button class="D8qCfW_button X_2TxG_addButton" aria-label="刷新" aria-busy="false">刷新</button>
  </div>
  <div class="xh_dMW_navigation">
    <div class="xh_dMW_entries">
      <div class="xh_dMW_entryRow" data-enabled="true" data-plugin-package="dsh-mcp-connector" data-plugin-status="running">
        <button type="button" class="xh_dMW_entry" aria-label="dsh-mcp-connector">
          <span class="xh_dMW_icon" aria-hidden="true"></span>
          <span class="xh_dMW_entryTitle"><span class="xh_dMW_label">dsh-mcp-connector</span></span>
          <span class="xh_dMW_updateDot" role="img" aria-label="可更新"></span>
        </button>
      </div>
      <div class="xh_dMW_entryRow" data-enabled="true" data-plugin-package="dsh-ops" data-plugin-status="running">
        <button type="button" class="xh_dMW_entry" aria-label="dsh-ops">
          <span class="xh_dMW_icon" aria-hidden="true"></span>
          <span class="xh_dMW_entryTitle"><span class="xh_dMW_label">dsh-ops</span></span>
        </button>
      </div>
    </div>
  </div>
</div></body></html>`, { url: 'http://127.0.0.1:62886/' })
const { window } = dom
Object.assign(globalThis, {
  window, document: window.document, HTMLElement: window.HTMLElement,
  Element: window.Element, Node: window.Node, MutationObserver: window.MutationObserver,
  getComputedStyle: window.getComputedStyle,
  requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: clearTimeout,
  localStorage: window.localStorage, sessionStorage: window.sessionStorage,
})
Object.defineProperty(globalThis, 'crypto', { value: { randomUUID: () => 'req-1' }, configurable: true })
window.__ModuleLoader__ = { load(def) { globalThis.__reg = def } }

const calls = []
globalThis.fetch = async (url) => {
  calls.push(String(url))
  if (String(url).includes('registry')) return { ok: true, json: async () => ({ version: '0.2.100', repository: { url: 'git+https://github.com/duhu2000/dsh-mcp-connector.git' } }) }
  if (String(url).includes('api.github.com')) return { ok: true, json: async () => ([
    { tag_name: 'v0.2.100', published_at: '2026-11-01T00:00:00Z', html_url: 'https://github.com/duhu2000/dsh-mcp-connector/releases/tag/v0.2.100', body: '修复 · 修复 MCP 连接超时' },
  ]) }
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

// the gateway mounts namespaces as their own fiber under a dotted name
class Ns extends Service {
  async listVersions(name, options) {
    calls.push(['listVersions', name, JSON.stringify(options)])
    return { ok: true, value: { status: 'listed', installed: '0.2.96', registry: 'registry.npmmirror.com', versions: [
      { version: '0.2.100', publishedAt: '2026-11-01T00:00:00Z', tags: ['latest'], prerelease: false, bundle: true },
      { version: '0.2.99', publishedAt: '2026-10-20T00:00:00Z', tags: [], prerelease: false, bundle: true },
    ] } }
  }
  async updateBundle(name, version, options) {
    calls.push(['updateBundle', name, version])
    return { ok: true, value: { from: '0.2.96', to: version, step: 'install', result: { changed: true, application: 'applied' } } }
  }
}
if (process.env.PUE_NO_SERVICE) { console.log('NO_SERVICE mode') } else new Ns(root, 'remote.pluginManager')

await root.plugin({ name: reg.id, inject: reg.inject, apply: reg.factory({}).apply })
await new Promise((r) => setTimeout(r, 200))

const rows = [...document.querySelectorAll('[class*="entryRow"]')]
const slots = [...document.querySelectorAll('.pue-slot')]
const btn = document.querySelector('.pue-btn')
console.log('0 rows', rows.length, 'slots', slots.length)
console.log('1 button', btn?.textContent.trim(), 'row', btn?.closest('[class*="entryRow"]')?.getAttribute('data-plugin-package'))
console.log('1b order', slots.length === 1 && slots[0].parentElement === rows[0] && rows[0].lastElementChild === slots[0])
console.log('1c untouched', rows[1].querySelector('.pue-slot') === null)
btn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await new Promise((r) => setTimeout(r, 400))
const pop = document.querySelector('.pue-pop')
console.log('2 rows', [...document.querySelectorAll('.pue-row')].map((r) => r.textContent.trim().slice(0, 22)))
console.log('3 body', document.querySelector('.pue-body')?.textContent.trim().slice(0, 60))
console.log('3b fixed', pop?.dataset.fixed, pop?.style.left, pop?.style.top)

const row = document.querySelectorAll('.pue-row')[0]
row.dispatchEvent(new window.PointerEvent('pointerenter', { bubbles: false }))
await new Promise((r) => setTimeout(r, 400))
console.log('4 hover', document.querySelector('.pue-notes')?.textContent.trim().slice(0, 60))
row.dispatchEvent(new window.PointerEvent('pointerleave', { bubbles: false }))
await new Promise((r) => setTimeout(r, 400))
console.log('5 afterLeave', !!document.querySelector('.pue-notes'))
console.log('popoverAlive', !!document.querySelector('.pue-pop'), 'rowsNow', document.querySelectorAll('.pue-row').length)
const rowBtn = [...document.querySelectorAll('.pue-row')][0]
rowBtn.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await new Promise((r) => setTimeout(r, 200))
const foot = [...document.querySelectorAll('.pue-pop button')].find((b) => /^更新到/.test(b.textContent.trim()))
foot.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await new Promise((r) => setTimeout(r, 200))
console.log('6a confirm', document.querySelector('.pue-confirm')?.textContent.trim().slice(0, 50))
const go = [...document.querySelectorAll('.pue-pop button')].find((b) => b.textContent.trim() === '更新')
console.log('6 popText', document.querySelector('.pue-pop')?.textContent.trim().slice(0, 160))
console.log('6b buttons', [...document.querySelectorAll('.pue-pop button')].map((b) => b.textContent.trim().slice(0, 20)))
console.log('6c confirm', !!go)
go.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
await new Promise((r) => setTimeout(r, 500))
console.log('7 update', document.querySelector('.pue-pop')?.textContent.trim().slice(0, 80))
console.log('8 calls', JSON.stringify(calls.filter((c) => Array.isArray(c))))
