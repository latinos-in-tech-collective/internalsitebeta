'use strict';
// Runs the real supabase/*.sql in a local Postgres (PGlite), behind just enough of Supabase's sign-in and RPC addresses to test the site.
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { PGlite } = require('@electric-sql/pglite');
const PASS = 'correct horse battery', PEOPLE = ['rob', 'maria', 'brian', 'arturo', 'outsider'];
const sql = f => fs.readFileSync(path.join(__dirname, '..', 'supabase', f), 'utf8');

async function database() {
  const db = new PGlite();
  // The parts of a Supabase project that the schema relies on, with its older, looser defaults for new functions.
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated; alter default privileges in schema public grant execute on functions to anon, authenticated;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;`);
  const ids = Object.fromEntries(PEOPLE.map(p => [p, crypto.randomUUID()]));
  for (const p in ids) await db.query('insert into auth.users values ($1, $2)', [ids[p], `${p[0].toUpperCase()}${p.slice(1)}@example.com`]);
  await db.exec(sql('1-schema.sql')); await db.exec(sql('1-schema.sql')); await db.exec(sql('2-members.sql'));
  // Run a query the way the API would: as anon or authenticated, with the account's id. Gives back text, as Postgres wrote it.
  const as = (uid, query, args = []) => db.transaction(async tx => {
    await tx.query(`select set_config('request.uid', $1, true)`, [uid || '']); await tx.exec(`set local role ${uid ? 'authenticated' : 'anon'}`);
    return (await tx.query(query, args)).rows;
  });
  const rpc = async (uid, name, args = {}) => (await as(uid, { workspace_state: 'select public.workspace_state()::text as r', workspace_changes: 'select public.workspace_changes($1::bigint)::text as r', workspace_save: 'select public.workspace_save($1::text::json)::text as r' }[name],
    name === 'workspace_state' ? [] : name === 'workspace_changes' ? [args.since] : [JSON.stringify(args.changes)]))[0].r;
  return { db, ids, as, rpc };
}

async function fakeSupabase() {
  const { db, ids, rpc } = await database(), passwords = Object.fromEntries(PEOPLE.map(p => [p, PASS])), refresh = new Map();
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const user = p => ({ id: ids[p], aud: 'authenticated', role: 'authenticated', email: p + '@example.com', app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
  const session = p => { const now = Math.floor(Date.now() / 1000), rt = crypto.randomUUID(); refresh.set(rt, p); return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: ids[p], exp: now + 3600, role: 'authenticated', n: rt })}.c2ln`, token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: rt, user: user(p) }; };
  const whoIs = q => { try { const c = JSON.parse(Buffer.from((q.headers.authorization || '').split('.')[1], 'base64url')); return PEOPLE.find(p => ids[p] === c.sub); } catch { return undefined; } };
  async function handle(q, r) {
    let text = ''; for await (const d of q) text += d;
    const body = text ? JSON.parse(text) : {}, u = new URL(q.url, 'http://x'), p = u.pathname.slice(3), me = whoIs(q);
    const send = (status, v) => { r.writeHead(status, { 'Content-Type': 'application/json' }); r.end(typeof v === 'string' ? v : JSON.stringify(v)); };
    if (p === '/auth/v1/token') {
      const who = u.searchParams.get('grant_type') === 'password' ? PEOPLE.find(x => x + '@example.com' === body.email && passwords[x] === body.password) : refresh.get(body.refresh_token);
      return who ? send(200, session(who)) : send(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    }
    if (p === '/auth/v1/user' && me) { if (q.method === 'PUT') passwords[me] = body.password; return send(200, user(me)); }
    if (p === '/auth/v1/logout') { r.writeHead(204); return r.end(); }
    if (p.startsWith('/rest/v1/rpc/')) {
      try { return send(200, await rpc(me && ids[me], p.slice(13), body)); } catch (e) { return send(e.code === '42501' ? (me ? 403 : 401) : 400, { code: e.code, message: e.message }); }
    }
    send(404, {});
  }
  return { handle, all: async () => JSON.parse(await rpc(ids.rob, 'workspace_state')).records, rev: async () => (await db.query('select coalesce(max(rev), 0)::int as n from litc.records')).rows[0].n };
}
module.exports = { database, fakeSupabase, PASS };
