'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../server/app');

const CODE = 'a-long-setup-code', PASS = 'correct horse battery';
async function run(t, opts = {}) {
  const app = createApp({ file: ':memory:', setupCode: CODE, secure: true, ...opts });
  await new Promise(r => app.server.listen(0, '127.0.0.1', r));
  t.after(() => { app.server.close(); app.server.closeAllConnections(); });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const call = (path, { body, cookie, headers = {} } = {}) => fetch(base + path, { redirect: 'manual', method: body ? 'POST' : 'GET',
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body && JSON.stringify(body) });
  const join = async user => (await call('/api/setup', { body: { user, password: PASS, code: CODE } })).headers.get('set-cookie').split(';')[0];
  return { app, call, join };
}

test('nothing private is served without a session', async t => {
  const { call } = await run(t);
  for (const p of ['/', '/app.js', '/config.js', '/boot.js']) assert.equal((await call(p)).status, 302, p);
  for (const p of ['/api/state', '/api/changes?since=0', '/api/export']) assert.equal((await call(p)).status, 401, p);
  assert.equal((await call('/api/changes', { body: { changes: [] } })).status, 401);
  assert.equal((await call('/login')).status, 200);
});

test('files outside the list are not served, even when signed in', async t => {
  const { call, join } = await run(t); const cookie = await join('rob');
  for (const p of ['/sample-data.js', '/../package.json', '/%2e%2e/package.json', '/server/app.js']) assert.equal((await call(p, { cookie })).status, 404, p);
});

test('setup works once per member, needs the code, and sets a safe cookie', async t => {
  const { call } = await run(t);
  const body = { user: 'rob', password: PASS, code: CODE };
  assert.equal((await call('/api/setup', { body: { ...body, code: 'wrong' } })).status, 401);
  assert.equal((await call('/api/setup', { body: { ...body, user: 'stranger' } })).status, 401);
  assert.equal((await call('/api/setup', { body: { ...body, password: 'short' } })).status, 400);
  const ok = await call('/api/setup', { body });
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; .*Secure/);
  assert.equal((await call('/api/setup', { body: { ...body, password: 'another password' } })).status, 409);
  assert.equal((await call('/api/login', { body: { user: 'rob', password: PASS } })).status, 200);
});

test('setup is off without a code, and an empty password never signs in', async t => {
  const { call } = await run(t, { setupCode: '' });
  assert.equal((await call('/api/setup', { body: { user: 'rob', password: PASS, code: '' } })).status, 403);
  assert.equal((await call('/api/login', { body: { user: 'rob', password: '' } })).status, 401);
});

test('repeated wrong passwords lock the account', async t => {
  const { call, join } = await run(t); await join('rob');
  for (let i = 0; i < 10; i++) assert.equal((await call('/api/login', { body: { user: 'rob', password: 'nope' } })).status, 401);
  assert.equal((await call('/api/login', { body: { user: 'rob', password: PASS } })).status, 429);
});

test('signing out ends the session', async t => {
  const { call, join } = await run(t); const cookie = await join('rob');
  assert.equal((await call('/api/logout', { cookie, body: {} })).status, 200);
  assert.equal((await call('/api/state', { cookie })).status, 401);
});

test('posts from another site are refused', async t => {
  const { call, join } = await run(t); const cookie = await join('rob');
  assert.equal((await call('/api/changes', { cookie, body: { changes: [] }, headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await call('/api/changes', { cookie, body: { changes: [] }, headers: { 'Content-Type': 'text/plain' } })).status, 415);
});

test('members see each other’s changes, and a stale edit is refused', async t => {
  const { app, call, join } = await run(t); const rob = await join('rob'), maria = await join('maria');
  const save = async (cookie, change) => (await call('/api/changes', { cookie, body: { changes: [change] } })).json();
  const first = await save(rob, { c: 'people', id: 'p1', body: { id: 'p1', name: 'Test' }, base: 0 });
  assert.equal(first.saved[0].rev, 1);
  const seen = await (await call('/api/changes?since=0', { cookie: maria })).json();
  assert.deepEqual([seen.records[0].body.name, seen.records[0].by], ['Test', 'rob']);
  await save(maria, { c: 'people', id: 'p1', body: { id: 'p1', name: 'Maria’s' }, base: 1 });
  const stale = await save(rob, { c: 'people', id: 'p1', body: { id: 'p1', name: 'Rob’s' }, base: 1 });
  assert.deepEqual([stale.saved.length, stale.conflicts[0].body.name, stale.conflicts[0].by], [0, 'Maria’s', 'maria']);
  await save(rob, { c: 'people', id: 'p1', body: null, base: 2 });
  assert.equal((await (await call('/api/state', { cookie: maria })).json()).records.length, 0);
  assert.equal((await (await call('/api/changes?since=2', { cookie: maria })).json()).records[0].body, null);
  assert.equal(app.store.db.prepare('SELECT COUNT(*) AS n FROM history').get().n, 3);
});

test('malformed changes are refused', async t => {
  const { call, join } = await run(t); const cookie = await join('rob');
  for (const ch of [{ c: 'users', id: 'rob', body: {}, base: 0 }, { c: 'people', id: '', body: {}, base: 0 }, { c: 'people', id: 'p1', body: 'x', base: 0 }, { c: 'people', id: 'p1', base: 0 }])
    assert.equal((await call('/api/changes', { cookie, body: { changes: [ch] } })).status, 400, JSON.stringify(ch));
});
