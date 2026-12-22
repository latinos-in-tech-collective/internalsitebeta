'use strict';
// Optional browser check: npm i --no-save playwright && node test/browser.js
// Opens every screen in the demo, in an empty workspace, and after adding one of everything.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { createApp } = require('../server/app');
const PASS = 'correct horse battery', CODE = 'a-long-setup-code';
const BAD = /\bNaN\b|undefined|Invalid Date|Infinity|\[object|\bnull\b/;
const errors = [];

async function serve(opts) { const a = createApp({ file: ':memory:', setupCode: CODE, secure: false, ...opts }); await new Promise(r => a.server.listen(0, '127.0.0.1', r)); a.url = `http://127.0.0.1:${a.server.address().port}`; return a; }
async function open(browser, where, size) { const c = await browser.newContext({ viewport: size || { width: 1360, height: 900 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(`${where}: ${e.stack.split('\n').slice(0, 3).join(' ')}`)); p.on('console', m => { if (m.type() === 'error' && !/status of 40[19]/.test(m.text())) errors.push(`${where} console: ${m.text()}`); }); return p; }
async function join(p, url, user) { await p.goto(url + '/login'); await p.click('#alt'); await p.selectOption('#user', user); await p.fill('#code', CODE); await p.fill('#password', PASS); await p.click('#go'); await p.waitForSelector('#nav a', { state: 'attached' }); }
async function everyScreen(p, where) {
  const ids = await p.$$eval('#nav a', a => a.map(x => x.getAttribute('href').slice(1))); ids.push('actions');
  for (const id of ids) {
    await p.evaluate(v => { location.hash = v; }, id); await p.waitForFunction(v => document.body.dataset.view === v, id);
    const text = await p.innerText('body'), bad = text.match(new RegExp(`.{0,60}(${BAD.source}).{0,40}`)), html = await p.innerHTML('#workspace-page');
    if (bad) errors.push(`${where} #${id} shows: ${bad[0]}`);
    if (/(width|height|left):(NaN|undefined|Infinity)/.test(html)) errors.push(`${where} #${id} has a broken bar`);
    for (const r of await p.$$eval('#workspace-page [data-open]', els => [...new Map(els.map(e => [e.dataset.open.split(':')[0], e.dataset.open])).values()])) {
      const opened = await p.evaluate(x => { const b = document.querySelector(`#workspace-page [data-open="${CSS.escape(x)}"]`); if (!b) return null; b.click(); const t = document.querySelector('#drawer-b').innerText; document.querySelector('#drawer-x').click(); return t; }, r);
      if (opened && BAD.test(opened)) errors.push(`${where} ${r} shows: ${opened.match(new RegExp(`.{0,60}(${BAD.source}).{0,40}`))[0]}`);
      await p.evaluate(v => { location.hash = v; }, id);
    }
  }
}
const saved = p => p.waitForFunction(() => document.querySelector('#save-state')?.textContent === 'Saved', null, { timeout: 8000 });
async function add(p, type, values) {
  await p.evaluate(t => { const b = document.createElement('button'); b.dataset.act = 'new|' + t; document.querySelector('#main').append(b); b.click(); b.remove(); }, type);
  await p.waitForSelector(`[data-newform="${type}"]`);
  for (const [k, v] of Object.entries(values)) { const el = p.locator(`[data-newform] #nf-${k}`), tag = await el.evaluate(e => e.tagName + (e.type || '')); if (/SELECT/.test(tag)) await el.selectOption(v); else if (/checkbox/.test(tag)) await el.setChecked(v); else await el.fill(v); }
  await p.click('[data-newform] button[type=submit]'); await p.waitForTimeout(60);
  if (await p.locator('#nf-err:visible').count()) throw new Error(`${type}: ${await p.innerText('#nf-err')}`);
  await p.waitForTimeout(450); await saved(p);
}
const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
module.exports = { serve, open, join, everyScreen, add, saved, day, errors, chromium, assert };

if (require.main === module) (async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const demo = await serve({ demo: true }); let p = await open(browser, 'demo'); await p.goto(demo.url); await p.waitForSelector('#nav a', { state: 'attached' }); await everyScreen(p, 'demo');
  const live = await serve(); p = await open(browser, 'live'); await join(p, live.url, 'rob'); await everyScreen(p, 'empty');
  await require('./browser-steps')({ browser, live, p });
  await browser.close();
  for (const a of [demo, live]) { a.server.close(); a.server.closeAllConnections(); }
  if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
  console.log('Every screen opened cleanly.');
})().catch(e => { console.error([...new Set(errors)].join('\n')); console.error(e); process.exit(1); });
