'use strict';
// One SQLite file holds everything: users, sessions, records and their history.
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(file);
  if (file !== ':memory:') fs.chmodSync(file, 0o600);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, password TEXT, updated_at TEXT);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at INTEGER NOT NULL);
    -- rev comes from one counter for the whole workspace, so "what changed since rev N" is one query.
    -- A deleted record keeps its row with a null body, so other browsers hear about the deletion.
    CREATE TABLE IF NOT EXISTS records (
      collection TEXT NOT NULL, id TEXT NOT NULL, body TEXT, rev INTEGER NOT NULL,
      created INTEGER NOT NULL, updated_by TEXT, updated_at TEXT,
      PRIMARY KEY (collection, id));
    CREATE INDEX IF NOT EXISTS records_rev ON records (rev);
    CREATE TABLE IF NOT EXISTS history (
      rev INTEGER PRIMARY KEY, collection TEXT NOT NULL, id TEXT NOT NULL,
      before TEXT, updated_by TEXT, updated_at TEXT);
  `);

  const q = {
    get: db.prepare('SELECT body, rev, created, updated_by FROM records WHERE collection = ? AND id = ?'),
    maxRev: db.prepare('SELECT COALESCE(MAX(rev), 0) AS rev FROM records'),
    put: db.prepare(`INSERT INTO records (collection, id, body, rev, created, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT (collection, id) DO UPDATE SET body = excluded.body, rev = excluded.rev,
      updated_by = excluded.updated_by, updated_at = excluded.updated_at`),
    log: db.prepare('INSERT INTO history (rev, collection, id, before, updated_by, updated_at) VALUES (?, ?, ?, ?, ?, ?)'),
    all: db.prepare('SELECT collection AS c, id, body, rev FROM records WHERE body IS NOT NULL ORDER BY created'),
    since: db.prepare('SELECT collection AS c, id, body, rev, updated_by AS "by" FROM records WHERE rev > ? ORDER BY rev'),
  };
  const row = r => ({ ...r, body: r.body === null ? null : JSON.parse(r.body) });
  const rev = () => q.maxRev.get().rev;

  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const out = fn(); db.exec('COMMIT'); return out; } catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  // Each change names the revision it was based on. If someone else saved that record since, the change
  // is refused and the current version goes back, so nobody's work is silently overwritten.
  function write(changes, user) {
    return tx(() => {
      let next = rev();
      const saved = [], conflicts = [], at = new Date().toISOString();
      for (const ch of changes) {
        const cur = q.get.get(ch.c, ch.id);
        if ((cur ? cur.rev : 0) !== ch.base) {
          conflicts.push({ c: ch.c, id: ch.id, body: cur && cur.body !== null ? JSON.parse(cur.body) : null, rev: cur ? cur.rev : 0, by: cur ? cur.updated_by : null });
          continue;
        }
        next += 1;
        q.log.run(next, ch.c, ch.id, cur ? cur.body : null, user, at);
        q.put.run(ch.c, ch.id, ch.body === null ? null : JSON.stringify(ch.body), next, cur ? cur.created : next, user, at);
        saved.push({ c: ch.c, id: ch.id, rev: next });
      }
      return { saved, conflicts };
    });
  }

  return { db, write, rev, all: () => q.all.all().map(row), since: n => q.since.all(n).map(row), close: () => db.close() };
}

module.exports = { openDb };
