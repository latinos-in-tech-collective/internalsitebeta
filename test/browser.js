'use strict';
// Optional browser check: npm install && npm run test:browser
// Opens every screen as GitHub Pages serves it (plain files under /internalsitebeta/, no server), then signed in to an
// empty workspace and after adding one of everything. The database is the real schema in a local Postgres; sign-in is a stand-in.
const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path');
const { chromium } = require('playwright');
const { fakeSupabase, PASS } = require('./fake-supabase');
const BAD = /\bNaN\b|undefined|Invalid Date|Infinity|\[object|\bnull\b/;
const errors = [];

async function staticSite(backend) {
  const root = path.join(__dirname, '..'), missing = [], types = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const server = http.createServer((q, r) => {
    if (backend && q.url.startsWith('/sb/')) return backend.handle(q, r);
    if (backend && q.url.endsWith('/config.js')) { r.writeHead(200, { 'Content-Type': 'text/javascript' }); return r.end(fs.readFileSync(path.join(root, 'config.js'), 'utf8') + `window.LITC_CONFIG.supabase = { url: 'http://${q.headers.host}/sb', key: 'sb_publishable_test' };`); }
    const u = q.url.split('?')[0], f = u.startsWith('/internalsitebeta/') && path.join(root, u.slice(18) || 'index.html');
    if (q.method !== 'GET' || !f || !fs.existsSync(f)) { missing.push(q.method + ' ' + u); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'text/plain' }); r.end(fs.readFileSync(f)); });
  await new Promise(r => server.listen(0, '127.0.0.1', r)); return { server, missing, backend, url: `http://127.0.0.1:${server.address().port}/internalsitebeta/` };
}
// The controls that change a record work on the dummy data too.
async function dummySteps(p) {
  const at = v => p.evaluate(x => { location.hash = x; }, v), L = f => p.evaluate(f);
  await at('sponsors'); await p.locator('tr[data-open^="deal:"]').first().click(); await p.selectOption('[data-status^="deal"]', 'Received'); assert.equal(await L(() => document.querySelector('[data-status^="deal"]').value), 'Received'); await p.click('#drawer-x');
  await at('feedback'); await p.locator('[data-act^="tellack"]').first().click(); await at('privacy'); await p.locator('[data-act^="privdone"]').first().click();
  await at('budgets'); await p.click('[data-act^="new|budget"]'); await p.fill('#nf-p0', '777'); await p.click('[data-newform] button[type=submit]'); assert.ok(await L(() => Object.values(LITC.budgets).some(b => b.planned[0] === 777)));
  await at('calendar'); await p.click('[data-act="new|event"]'); await p.fill('#nf-name', 'Dummy event'); await p.fill('#nf-place', 'Somewhere'); await p.click('[data-newform] button[type=submit]'); assert.ok(await L(() => LITC.EVENTS.some(e => e.name === 'Dummy event')));
  const n = await L(() => LITC.people.length); await at('add'); await p.click('[data-act="csvsample"]'); await p.click('[data-act="csvimport"]'); assert.equal(await L(() => LITC.people.length), n + 3); await p.click('#toast-undo'); assert.equal(await L(() => LITC.people.length), n);
}
async function open(browser, where, size) { const c = await browser.newContext({ viewport: size || { width: 1360, height: 900 } }), p = await c.newPage(); p.on('pageerror', e => errors.push(`${where}: ${e.stack.split('\n').slice(0, 3).join(' ')}`)); p.on('console', m => { if (m.type() === 'error' && !/status of 40[0139]/.test(m.text())) errors.push(`${where} console: ${m.text()}`); }); return p; }
async function join(p, url, user, password = PASS) { await p.goto(url); await p.waitForURL(/login\.html$/); await p.fill('#email', user + '@example.com'); await p.fill('#password', password); await p.click('#go'); await p.waitForSelector('#nav a', { state: 'attached' }); }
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
module.exports = { staticSite, fakeSupabase, open, join, everyScreen, add, saved, day, errors, chromium, assert };

if (require.main === module) (async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const pages = await staticSite(); let p = await open(browser, 'pages'); await p.goto(pages.url); await p.waitForSelector('#nav a', { state: 'attached' }); await everyScreen(p, 'pages'); await dummySteps(p); await everyScreen(p, 'pages after edits');
  assert.deepEqual(pages.missing, [], 'every file Pages needs is there');
  const live = await staticSite(await fakeSupabase()); p = await open(browser, 'live'); await join(p, live.url, 'rob'); await everyScreen(p, 'empty');
  await require('./browser-steps')({ browser, live, p });
  await browser.close();
  for (const a of [pages, live]) { a.server.close(); a.server.closeAllConnections(); }
  if (errors.length) { console.error([...new Set(errors)].join('\n')); process.exit(1); }
  console.log('Every screen opened cleanly.');
})().catch(e => { console.error([...new Set(errors)].join('\n')); console.error(e); process.exit(1); });
