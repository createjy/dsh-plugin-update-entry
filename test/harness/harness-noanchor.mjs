/* Fail-closed contract for the open-ended `engines.dsh` range (1.0.7+): a
 * future DSH build that renames the anchors this plugin hangs off loads us
 * anyway, because there is no upper bound left to stop it. The plugin must
 * therefore touch nothing in that case — no card entry, no toolbar button, no
 * thrown error — and say so exactly once in the console, naming the running
 * DSH version so a bug report can be acted on.
 *
 * Cases (argv[2]):
 *   page  an unrelated page: anchors absent but no plugin-page evidence
 *         -> silent, nothing mounted
 *   scope the plugins page is there (toolbar + a package row) but
 *         `[data-plugin-body]`/`[data-plugin-panel]` are gone
 *         -> one warning, nothing mounted
 *   card  `[data-plugin-body]` is there and a card carries the update badge
 *         but has no `[class*="cardEnd"]`
 *         -> one warning, nothing mounted
 */
import { JSDOM } from 'jsdom'
import { Context, Service } from '@deepseek-ai/cordis'

const CASE = process.argv[2] || 'page'
const P = 'w6M7KW_'

const bodies = {
  page: `<div id="other"><button id="keep">keep</button></div>`,
  scope: `<div class="${P}toolbar" data-plugin-toolbar data-plugin-header-part="toolbar">
      <span class="${P}updatesNote">1 个插件可更新</span></div>
    <ul class="${P}cards"><li class="${P}card" data-plugin-package="dsh-alpha">
      <span class="${P}statusTag">可更新</span></li></ul>`,
  card: `<div class="${P}pageBody" data-plugin-body><ul class="${P}cards">
      <li class="${P}card" data-plugin-package="dsh-alpha">
      <div class="${P}cardHead"><span class="${P}statusTag">可更新</span></div></li></ul></div>`,
}

const dom = new JSDOM(`<!doctype html><html><body>${bodies[CASE]}</body></html>`, {
  url: 'http://127.0.0.1:62901/',
  pretendToBeVisual: true,
})
const { window } = dom
Object.assign(globalThis, {
  window,
  document: window.document,
  HTMLElement: window.HTMLElement,
  Element: window.Element,
  Node: window.Node,
  MutationObserver: window.MutationObserver,
  getComputedStyle: window.getComputedStyle,
  requestAnimationFrame: (cb) => setTimeout(() => cb(Date.now()), 0),
  cancelAnimationFrame: clearTimeout,
  localStorage: window.localStorage,
  sessionStorage: window.sessionStorage,
})
Object.defineProperty(globalThis, 'crypto', { value: { randomUUID: () => 'req-1' }, configurable: true })
window.__DSH_BOOT__ = { release: { version: '0.3.0' } }
window.__ModuleLoader__ = { load(def) { globalThis.__reg = def } }

const warns = []
console.warn = (...args) => { warns.push(args.map(String).join(' ')) }
globalThis.fetch = async () => ({ ok: false, status: 404, json: async () => ({}) })

const root = new Context()
class Locale extends Service {
  register() { return () => {} }
  bind() { return (k) => k }
}
new Locale(root, 'locale')
class Remote extends Service { $on() { return () => {} } }
new Remote(root, 'remote')

const before = document.body.children.length
const beforeHtml = document.body.innerHTML

await import(new URL('../../client.js', import.meta.url).pathname)
const reg = globalThis.__reg
let threw = null
try {
  await root.plugin({ name: reg.id, inject: reg.inject, apply: reg.factory({}).apply })
  await new Promise((r) => setTimeout(r, 300))
  /* A second scan must not warn again. */
  document.body.appendChild(document.createElement('span'))
  await new Promise((r) => setTimeout(r, 200))
} catch (error) {
  threw = error
}

const injected = document.querySelectorAll('.pue-slot, .pue-pop, .pue-all, .pue-btn')
console.log('0 case', CASE)
console.log('1 threw', threw ? threw.message : false)
console.log('2 injected', injected.length)
console.log('3 bodyUnchanged', document.body.children.length === before + 1 && document.body.innerHTML.startsWith(beforeHtml.split('<span></span>')[0]))
console.log('4 warns', warns.length)
console.log('5 warnText', (warns[0] || '').replace(/\s+/g, ' ').slice(0, 160))
console.log('6 hasVersion', /DSH 0\.3\.0/.test(warns[0] || ''))
process.exit(0)
