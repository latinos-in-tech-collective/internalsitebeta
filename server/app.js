'use strict';
// The whole server: sign-in, the record API and the files in web/. No dependencies.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('./db');
const { auth, same, MEMBERS, MIN_PASSWORD, SESSION_MS } = require('./auth');

const WEB = path.join(__dirname, '..', 'web');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
// Everything the browser may ask for. Files not listed here do not exist as far as visitors can tell.
const PUBLIC = new Set(['login.html', 'login.js', 'mark.svg', 'favicon-32.png', 'apple-touch-icon.png']);
const PRIVATE = new Set(['index.html', 'boot.js', 'app.js', 'config.js']);
const COLLECTIONS = new Set(['EVENTS', 'VENUES', 'people', 'pathway', 'orgs', 'deals', 'intros', 'talent', 'calls', 'shifts', 'pastShifts',
  'pastRoles', 'surveys', 'yousaid', 'tellus', 'inbox', 'actions', 'decisions', 'privacy', 'projects', 'tasks', 'hours',
  'REPORTS', 'budgets', 'activity', 'affiliations', 'lists', 'cards']);
const MAX_BODY = 12 * 1024 * 1024;
const COOKIE = 'litc_session';

function readJson(req) {
  return new Promise((resolve, reject) => {
    const fail = (status, message) => reject(Object.assign(new Error(message), { status }));
    if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return fail(415, 'Send JSON.');
    let size = 0; const parts = [];
    req.on('data', d => { size += d.length; if (size > MAX_BODY) { fail(413, 'That is too large to save at once.'); req.pause(); } else parts.push(d); });
    req.on('end', () => { try { const v = JSON.parse(Buffer.concat(parts).toString('utf8')); v && typeof v === 'object' ? resolve(v) : fail(400, 'Send a JSON object.'); } catch { fail(400, 'That is not valid JSON.'); } });
    req.on('error', reject);
  });
}

function validChanges(list) {
  return Array.isArray(list) && list.length <= 20000 && list.every(ch => ch && COLLECTIONS.has(ch.c) &&
    typeof ch.id === 'string' && ch.id.length > 0 && ch.id.length <= 200 && Number.isInteger(ch.base) && ch.base >= 0 &&
    (ch.body === null || (typeof ch.body === 'object' && ch.body !== undefined)));
}

function createApp({ file, setupCode = '', secure = true, demo = false, trustProxy = false }) {
  const store = demo ? null : openDb(file);
  const users = demo ? null : auth(store.db);

  const base = {
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin',
    // app.js and the page set styles inline, so styles allow it. Scripts do not.
    'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    'X-Robots-Tag': 'noindex, nofollow',
    ...(secure ? { 'Strict-Transport-Security': 'max-age=31536000' } : {}),
  };
  const send = (res, status, body, headers = {}) => {
    res.writeHead(status, { ...base, 'Cache-Control': 'no-store', 'Content-Type': 'application/json; charset=utf-8', ...headers });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  const cookie = (value, age) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;
  const tokenOf = req => (req.headers.cookie || '').split(/;\s*/).map(c => c.split('=')).find(c => c[0] === COOKIE)?.[1] || '';
  // Behind a host's proxy, the last forwarded address is the one that proxy saw.
  const ipOf = req => (trustProxy && String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()) || req.socket.remoteAddress;

  function serveFile(res, name) {
    res.writeHead(200, { ...base, 'Cache-Control': 'no-cache', 'Content-Type': TYPES[path.extname(name)] });
    fs.createReadStream(path.join(WEB, name)).pipe(res);
  }

  async function signIn(req, res, first) {
    const { user = '', password = '', code = '' } = await readJson(req);
    if ([user, password, code].some(v => typeof v !== 'string' || v.length > 500)) return send(res, 400, { error: 'Check what you entered.' });
    const keys = [`user:${user}`, `ip:${ipOf(req)}`];
    if (keys.some(users.locked)) return send(res, 429, { error: 'Too many tries. Wait 15 minutes, then try again.' });
    if (first) {
      if (!setupCode) return send(res, 403, { error: 'First-time setup is turned off.' });
      if (!users.isMember(user) || !same(code, setupCode)) { keys.forEach(users.miss); return send(res, 401, { error: 'That name and setup code do not match.' }); }
      if (password.length < MIN_PASSWORD) return send(res, 400, { error: `Use at least ${MIN_PASSWORD} characters.` });
      if (!await users.setPassword(user, password, true)) return send(res, 409, { error: 'This account already has a password. Sign in with it instead.' });
    } else if (!await users.check(user, password)) {
      keys.forEach(users.miss);
      return send(res, 401, { error: 'That name and password do not match.' });
    }
    keys.forEach(users.clear);
    send(res, 200, { ok: true }, { 'Set-Cookie': cookie(users.start(user), SESSION_MS / 1000) });
  }

  async function handle(req, res) {
    const url = new URL(req.url, 'http://workspace');
    const p = url.pathname, m = req.method;
    if (p === '/healthz') return send(res, 200, { ok: true });
    if (demo) {
      if (m !== 'GET') return send(res, 405, { error: 'The demo does not save.' });
      if (p === '/api/state') return send(res, 200, { demo: true });
      const name = p === '/' ? 'index.html' : p.slice(1);
      return PRIVATE.has(name) || PUBLIC.has(name) || name === 'sample-data.js' ? serveFile(res, name) : send(res, 404, { error: 'Not found.' });
    }
    if (m !== 'GET' && m !== 'POST') return send(res, 405, { error: 'Not allowed.' });
    if (m === 'POST' && req.headers.origin) {
      let host = ''; try { host = new URL(req.headers.origin).host; } catch { /* refused below */ }
      if (host !== req.headers.host) return send(res, 403, { error: 'That request came from another site.' });
    }
    if (m === 'POST' && p === '/api/login') return signIn(req, res, false);
    if (m === 'POST' && p === '/api/setup') return signIn(req, res, true);
    if (m === 'GET' && p === '/api/members') return send(res, 200, { members: MEMBERS, setup: !!setupCode, min: MIN_PASSWORD });
    if (m === 'GET' && (p === '/login' || PUBLIC.has(p.slice(1)))) return serveFile(res, p === '/login' ? 'login.html' : p.slice(1));

    const user = users.user(tokenOf(req));
    if (!user) {
      if (p.startsWith('/api/')) return send(res, 401, { error: 'Sign in again.' });
      return send(res, 302, '', { Location: '/login' });
    }
    if (m === 'POST' && p === '/api/logout') { users.end(tokenOf(req)); return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) }); }
    if (m === 'GET' && p === '/api/state') return send(res, 200, { user, rev: store.rev(), records: store.all() });
    if (m === 'GET' && p === '/api/changes') {
      const since = Number(url.searchParams.get('since'));
      if (!Number.isInteger(since) || since < 0) return send(res, 400, { error: 'Say which revision to start from.' });
      return send(res, 200, { rev: store.rev(), records: store.since(since) });
    }
    if (m === 'POST' && p === '/api/changes') {
      const { changes } = await readJson(req);
      if (!validChanges(changes)) return send(res, 400, { error: 'Those changes are not in the expected shape.' });
      return send(res, 200, store.write(changes, user.id));
    }
    if (m === 'GET' && p === '/api/export') {
      return send(res, 200, { exported: new Date().toISOString(), records: store.all() }, { 'Content-Disposition': `attachment; filename="litc-workspace-${new Date().toISOString().slice(0, 10)}.json"` });
    }
    const name = p === '/' ? 'index.html' : p.slice(1);
    if (m === 'GET' && PRIVATE.has(name)) return serveFile(res, name);
    send(res, 404, { error: 'Not found.' });
  }

  const server = http.createServer((req, res) => handle(req, res).catch(e => {
    if (!e.status) console.error(e);
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Something went wrong on the server.' }, { Connection: 'close' });
    else res.destroy();
  }));
  server.on('close', () => store?.close());
  return { server, store, users };
}

module.exports = { createApp };
