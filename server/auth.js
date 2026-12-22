'use strict';
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);

const MEMBERS = [
  { id: 'rob', name: 'Rob Cecil' },
  { id: 'maria', name: 'Maria Chiang' },
  { id: 'brian', name: 'Brian Madrigal' },
  { id: 'arturo', name: 'Arturo Natella' },
];
const MIN_PASSWORD = 12;
const SESSION_MS = 14 * 24 * 3600 * 1000;
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(String(a))), Buffer.from(sha(String(b))));

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  return `${salt.toString('hex')}:${(await scrypt(password, salt, 64)).toString('hex')}`;
}
async function checkPassword(password, stored) {
  // Do the same work when there is no password yet, so timing does not say which accounts are set up.
  const [salt, hash] = (stored || `${'00'.repeat(16)}:${'00'.repeat(64)}`).split(':');
  const got = await scrypt(password, Buffer.from(salt, 'hex'), 64);
  return crypto.timingSafeEqual(got, Buffer.from(hash, 'hex')) && !!stored;
}

function auth(db) {
  for (const m of MEMBERS) db.prepare('INSERT OR IGNORE INTO users (id) VALUES (?)').run(m.id);
  const getUser = db.prepare('SELECT password FROM users WHERE id = ?');
  const fails = new Map(); // key -> { n, until }

  const api = {
    isMember: id => MEMBERS.some(m => m.id === id),
    hasPassword: id => !!getUser.get(id)?.password,
    async setPassword(id, password, onlyIfUnset = false) {
      const hash = await hashPassword(password);
      const r = db.prepare(`UPDATE users SET password = ?, updated_at = ? WHERE id = ?${onlyIfUnset ? ' AND password IS NULL' : ''}`)
        .run(hash, new Date().toISOString(), id);
      if (r.changes) db.prepare('DELETE FROM sessions WHERE user_id = ?').run(id);
      return !!r.changes;
    },
    check: (id, password) => checkPassword(password, getUser.get(id)?.password),
    start(id) {
      const token = crypto.randomBytes(32).toString('base64url');
      db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(sha(token), id, Date.now() + SESSION_MS);
      return token;
    },
    user(token) {
      if (!token) return null;
      const s = db.prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ?').get(sha(token), Date.now());
      return s && api.isMember(s.user_id) ? MEMBERS.find(m => m.id === s.user_id) : null;
    },
    end: token => db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token || '')),
    // Ten misses in a row lock that key for 15 minutes.
    locked(key) { const f = fails.get(key); if (f && f.until < Date.now()) fails.delete(key); return (fails.get(key)?.n || 0) >= 10; },
    miss(key) {
      if (fails.size > 10000) fails.clear();
      const f = fails.get(key) || { n: 0 }; fails.set(key, { n: f.n + 1, until: Date.now() + 15 * 60000 });
    },
    clear: key => fails.delete(key),
  };
  return api;
}

module.exports = { auth, same, MEMBERS, MIN_PASSWORD, SESSION_MS };
