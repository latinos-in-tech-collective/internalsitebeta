'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { database } = require('./fake-supabase');
const denied = { code: '42501' };

test('only the four members can reach anything', async () => {
  const { ids, as, rpc } = await database();
  for (const uid of [null, ids.outsider]) for (const [f, a] of [['workspace_state'], ['workspace_changes', { since: 0 }], ['workspace_save', { changes: [] }]]) await assert.rejects(rpc(uid, f, a), denied, f);
  for (const uid of [null, ids.outsider, ids.rob]) for (const q of ['select * from litc.records', 'select * from litc.history', 'select * from litc.members', 'select litc.who()', `insert into litc.members values ('rob', '${ids.outsider}')`]) await assert.rejects(as(uid, q), denied, q);
  for (const m of ['rob', 'maria', 'brian', 'arturo']) assert.equal(JSON.parse(await rpc(ids[m], 'workspace_state')).member, m);
});

test('removing a sign-in removes its access at once', async () => {
  const { db, ids, rpc } = await database();
  await db.query('delete from auth.users where id = $1', [ids.brian]); await assert.rejects(rpc(ids.brian, 'workspace_state'), denied);
});

test('members see each other’s changes, and a stale edit is refused', async () => {
  const { db, ids, rpc } = await database();
  const save = async (m, change) => JSON.parse(await rpc(ids[m], 'workspace_save', { changes: [change] })), read = async (m, since) => JSON.parse(await rpc(ids[m], 'workspace_changes', { since }));
  const body = { id: 'p1', zebra: 1, apple: { $date: '2027-01-02' }, name: 'It’s "quoted"' };
  assert.deepEqual(await save('rob', { c: 'people', id: 'p1', body, base: 0 }), { saved: [{ c: 'people', id: 'p1', rev: 1 }], conflicts: [] });
  const [seen] = (await read('maria', 0)).records; assert.equal(JSON.stringify(seen.body), JSON.stringify(body), 'keys keep their order'); assert.equal(seen.by, 'rob');
  await save('maria', { c: 'people', id: 'p1', body: { id: 'p1', name: 'Hers' }, base: 1 });
  const stale = await save('rob', { c: 'people', id: 'p1', body: { id: 'p1', name: 'His' }, base: 1 });
  assert.deepEqual([stale.saved.length, stale.conflicts[0].body.name, stale.conflicts[0].by, stale.conflicts[0].rev], [0, 'Hers', 'maria', 2]);
  await save('rob', { c: 'people', id: 'p1', body: null, base: 2 });
  assert.equal(JSON.parse(await rpc(ids.maria, 'workspace_state')).records.length, 0); assert.equal((await read('maria', 2)).records[0].body, null);
  assert.equal((await db.query('select count(*)::int as n from litc.history')).rows[0].n, 3);
});

test('malformed changes are refused and save nothing', async () => {
  const { ids, rpc } = await database(), good = { c: 'people', id: 'p1', body: {}, base: 0 };
  for (const bad of [{ ...good, c: 'users' }, { ...good, id: '' }, { ...good, body: 'x' }, { ...good, body: [] }, { c: 'people', id: 'p2', base: 0 }]) await assert.rejects(rpc(ids.rob, 'workspace_save', { changes: [good, bad] }), undefined, JSON.stringify(bad));
  assert.equal(JSON.parse(await rpc(ids.rob, 'workspace_state')).records.length, 0);
});
