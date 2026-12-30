'use strict';
/* Loads the workspace and starts app.js. With no Supabase address in config.js it uses sample-data.js and nothing is
   saved. With one, it asks for a sign-in, loads the records and keeps the browser and the database in step through the
   three functions in supabase/1-schema.sql.
   app.js edits plain objects in memory. After each interaction this file compares them with what the
   server last had and sends only the records that changed, so app.js never has to call "save". */
(() => {
  const CFG = window.LITC_CONFIG;
  const D = (y, m, d) => new Date(y, m - 1, d);
  const midnight = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const diff = (a, b) => Math.round((b - a) / 864e5);
  const newId = prefix => prefix + Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(4)), b => (b % 36).toString(36)).join('');

  // ---------- Dates ----------
  // Dates travel as local calendar time ("2027-03-04" or "2027-03-04T18:00:00"), so a due date is the same
  // day for everyone whatever their time zone.
  const two = n => String(n).padStart(2, '0');
  function encodeDate(d) {
    const day = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
    return d.getHours() || d.getMinutes() || d.getSeconds() ? `${day}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}` : day;
  }
  function encode(v, skip) {
    if (v instanceof Date) return isNaN(v) ? null : { $date: encodeDate(v) };
    if (Array.isArray(v)) return v.map(x => encode(x));
    if (v && typeof v === 'object') {
      const o = {};
      for (const k of Object.keys(v)) if (v[k] !== undefined && typeof v[k] !== 'function' && !(skip && skip.has(k))) o[k] = encode(v[k]);
      return o;
    }
    // A blob: address only works in this tab. The real picture replaces it a moment later.
    return typeof v === 'string' && v.startsWith('blob:') ? '' : v;
  }
  function decode(v) {
    if (Array.isArray(v)) return v.map(decode);
    if (v && typeof v === 'object') {
      if (typeof v.$date === 'string') { const [y, m, d, h = 0, n = 0, s = 0] = v.$date.split(/[-T:]/).map(Number); return new Date(y, m - 1, d, h, n, s); }
      return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, decode(x)]));
    }
    return v;
  }

  // ---------- Collections ----------
  const BY_ID = ['EVENTS', 'VENUES', 'people', 'orgs', 'deals', 'intros', 'talent', 'calls', 'shifts', 'tellus', 'inbox', 'actions', 'decisions', 'privacy', 'projects', 'tasks', 'hours', 'activity'];
  const KEY = { ...Object.fromEntries(BY_ID.map(c => [c, 'id'])), pathway: 'pid', surveys: 'event', affiliations: 'key' };
  const DICTS = ['budgets', 'REPORTS'];
  const SKIP = { people: new Set(['activity']) }; // rebuilt from the activity collection

  // ---------- Sync ----------
  const base = new Map(), known = new Map(); // key -> revision, key -> JSON the server has
  const keyOf = (c, id) => c + '\u0000' + id;
  let L, hooks, lastRev = 0, timer = 0, sending = false, again = false, retry = 0, state = 'Saved', needSignIn = false;

  function setState(text) {
    state = text;
    const el = document.getElementById('save-state');
    if (el) { el.textContent = text; el.dataset.bad = String(!/^Sav/.test(text)); }
  }
  function snapshot() {
    const now = new Map(), put = (c, id, v, skip) => { const body = encode(v, skip); now.set(keyOf(c, id), { c, id, body, json: JSON.stringify(body) }); };
    for (const c in KEY) for (const r of L[c]) put(c, String(r[KEY[c]]), r, SKIP[c]);
    for (const c of DICTS) for (const id in L[c]) if (L[c][id]) put(c, id, L[c][id]);
    for (const [name, b] of Object.entries(hooks.boards)) {
      if (!b.lists) continue;
      put('lists', name, { lists: b.lists });
      for (const id in b.cards) {
        const x = b.cards[id];
        put('cards', name + ':' + id, name === 'organizer' ? { id, pid: x.pid, labels: x.labels, note: x.note, due: x.due, done: x.done } : x);
      }
    }
    return now;
  }
  function pending() {
    const now = snapshot(), out = [];
    for (const [k, r] of now) if (known.get(k) !== r.json) out.push({ c: r.c, id: r.id, body: r.body, base: base.get(k) || 0, json: r.json });
    for (const k of known.keys()) if (!now.has(k)) { const [c, id] = k.split('\u0000'); out.push({ c, id, body: null, base: base.get(k) || 0 }); }
    return out;
  }
  function remember(rec) {
    const k = keyOf(rec.c, rec.id); base.set(k, rec.rev);
    if (rec.body === null) known.delete(k); else known.set(k, JSON.stringify(rec.body));
  }
  // Put a record from the server into memory. Existing objects are updated in place, because app.js holds
  // references to them.
  function apply(rec) {
    const { c, id } = rec, body = rec.body === null ? null : decode(rec.body);
    remember(rec);
    if (c === 'lists') { if (hooks.boards[id]) hooks.boards[id].lists = body ? body.lists : null; return; }
    if (c === 'cards') {
      const at = id.indexOf(':'), b = hooks.boards[id.slice(0, at)], cid = id.slice(at + 1); if (!b) return;
      if (body) b.cards[cid] = Object.assign(b.cards[cid] || {}, body); else delete b.cards[cid];
      return;
    }
    if (DICTS.includes(c)) { if (body) L[c][id] = body; else delete L[c][id]; return; }
    const list = L[c], i = list.findIndex(r => String(r[KEY[c]]) === id);
    if (!body) { if (i >= 0) list.splice(i, 1); }
    else if (i < 0) list.push(body);
    else { const r = list[i]; for (const k of Object.keys(r)) delete r[k]; Object.assign(r, body); }
  }

  class SignedOut extends Error {}
  class NotMember extends Error {}
  let sb;
  async function rpc(name, args) {
    const { data, error: off } = await sb.auth.getSession(); // renews the sign-in when it is due
    if (!data.session) { if (off && off.name === 'AuthRetryableFetchError') throw off; throw new SignedOut(); }
    const r = await sb.rpc(name, args);
    if (!r.error) return r.data;
    if (r.status === 401) throw new SignedOut();
    if (r.error.code === '42501') throw new NotMember(r.error.message);
    throw new Error(r.error.message || `The database answered ${r.status}.`);
  }
  function trouble(e) {
    if (e instanceof SignedOut) {
      needSignIn = true; setState('Signed out. Not saved');
      hooks.notify('You are signed out, so your latest changes are not saved yet. Sign in from the tab that opens, then come back here.', 'signin');
    } else { setState('Not saved. Trying again'); console.error(e); }
    clearTimeout(timer); retry = Math.min(retry + 1, 6);
    timer = setTimeout(push, 2500 * 2 ** (retry - 1));
  }
  const label = r => { const b = r.body || {}; return b.name || b.title || b.text || b.what || b.org || ({ lists: 'the board’s lists', budgets: 'a budget', cards: 'a board card' }[r.c] || 'a record'); };

  async function push() {
    clearTimeout(timer);
    if (sending) { again = true; return; }
    const changes = pending();
    if (!changes.length) { if (!needSignIn) setState('Saved'); return; }
    sending = true; setState('Saving…');
    try {
      const sent = new Map(changes.map(x => [keyOf(x.c, x.id), x]));
      const { saved, conflicts } = await rpc('workspace_save', { changes: changes.map(({ c, id, body, base: b }) => ({ c, id, body, base: b })) });
      for (const s of saved) { const k = keyOf(s.c, s.id), x = sent.get(k); base.set(k, s.rev); if (x.body === null) known.delete(k); else known.set(k, x.json); }
      if (conflicts.length) {
        conflicts.forEach(apply); hooks.index(); hooks.refresh();
        const told = conflicts.filter(r => r.c !== 'cards');
        if (told.length) hooks.notify(`${hooks.who(told[0].by) || 'Someone else'} changed ${label(told[0])} while you were editing it${told.length > 1 ? `, and ${told.length - 1} more` : ''}. Their version is showing. Make your change again if you still need it.`);
      }
      retry = 0; needSignIn = false; setState('Saved');
    } catch (e) { sending = false; trouble(e); return; }
    sending = false;
    if (again) { again = false; push(); }
  }
  const soon = () => { if (!hooks || retry) return; clearTimeout(timer); timer = setTimeout(push, 350); };

  async function pull() {
    // Wait while a form is open: taking in a newer version now would let the form save over it unnoticed.
    if (!hooks || sending || document.hidden || hooks.busy()) return;
    try {
      const { rev, records } = await rpc('workspace_changes', { since: lastRev });
      if (sending || hooks.busy()) return;
      const news = records.filter(r => r.rev > (base.get(keyOf(r.c, r.id)) || 0));
      if (news.length) {
        const mine = new Set(pending().map(x => keyOf(x.c, x.id)));
        const take = news.filter(r => !mine.has(keyOf(r.c, r.id)));
        take.forEach(apply);
        if (take.length) { hooks.index(); hooks.refresh(); }
      }
      lastRev = rev;
      if (needSignIn) push();
      else if (+midnight() !== +L.TODAY && !pending().length) location.reload(); // a new day changes every "due in"
    } catch (e) { if (e instanceof SignedOut && !needSignIn) trouble(e); }
  }

  window.LITC_SYNC = {
    state: () => state,
    soon,
    start(h) {
      hooks = h;
      for (const type of ['click', 'submit', 'change', 'input', 'drop', 'keyup']) document.addEventListener(type, soon);
      setInterval(pull, 15000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) push(); else pull(); });
      window.addEventListener('beforeunload', ev => { if (hooks && (sending || pending().length)) { push(); ev.preventDefault(); } });
      push();
    },
    async signOut() {
      await push();
      if (pending().length && !confirm('Some changes are not saved yet. Sign out anyway?')) return;
      hooks = null; clearTimeout(timer);
      await sb.auth.signOut({ scope: 'local' });
      location.replace('login.html');
    },
    async backup() {
      await push();
      const { rev, records } = await rpc('workspace_state'), a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify({ exported: new Date().toISOString(), rev, records }, null, 1)], { type: 'application/json' }));
      a.download = `litc-workspace-${encodeDate(midnight())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    },
  };

  // ---------- Start ----------
  function load(src) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Could not load ' + src)); document.body.append(s); }); }
  // Phones show each table cell with its column name.
  new MutationObserver(() => {
    for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, p = c; while ((p = p.previousElementSibling)) i += p.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; }
  }).observe(document, { childList: true, subtree: true });

  async function start() {
    const { url, key } = CFG.supabase;
    if (!url || !key) { await load('sample-data.js'); Object.assign(window.LITC, { sample: true, newId }); await load('app.js'); return; }
    if (/^sb_secret_/.test(key)) throw new Error('config.js holds a secret key. Replace it with the publishable key, and revoke the secret one in Supabase.');
    await load('vendor/supabase.js');
    sb = window.supabase.createClient(url, key);
    let data;
    try { data = await rpc('workspace_state'); } catch (e) {
      if (e instanceof SignedOut) { location.replace('login.html'); return; }
      if (e instanceof NotMember) {
        document.getElementById('workspace-page').innerHTML = '<h1>This account is not set up yet</h1><p>You are signed in, but this account is not linked to an E-Board profile. Whoever runs the workspace can link it with supabase/2-members.sql.</p><p><button type="button" class="btn">Sign out</button></p>';
        document.querySelector('#workspace-page button').onclick = async () => { await sb.auth.signOut({ scope: 'local' }); location.replace('login.html'); };
        return;
      }
      throw e;
    }
    L = window.LITC = { ...CFG, sample: false, me: CFG.BOARD.find(m => m.id === data.member), newId, TODAY: midnight(), D, add, diff, KEY: {}, yousaid: [], pastShifts: [], pastRoles: [], budgets: {}, REPORTS: {}, boards: {} };
    for (const c in KEY) L[c] = [];
    lastRev = data.rev;
    for (const rec of data.records) {
      remember(rec);
      const body = decode(rec.body);
      if (rec.c === 'lists') (L.boards[rec.id] ||= { cards: {} }).lists = body.lists;
      else if (rec.c === 'cards') { const at = rec.id.indexOf(':'); (L.boards[rec.id.slice(0, at)] ||= { cards: {} }).cards[rec.id.slice(at + 1)] = body; }
      else if (DICTS.includes(rec.c)) L[rec.c][rec.id] = body;
      else L[rec.c].push(body);
    }
    await load('app.js');
  }
  start().catch(e => { console.error(e); document.getElementById('workspace-page').innerHTML = '<h1>The workspace did not load</h1><p>Check your connection and reload the page.</p>'; });
})();
