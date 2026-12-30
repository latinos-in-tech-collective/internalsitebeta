'use strict';
const { open, join, everyScreen, add: addOne, saved, day, assert } = require('./browser');
module.exports = async ({ browser, live, p }) => {
  const db = live.backend; let all = [];
  const refresh = async () => { all = await db.all(); };
  const rows = c => all.filter(r => r.c === c).map(r => r.body);
  const add = async (...a) => { await addOne(...a); await refresh(); };
  const show = async x => { await p.evaluate(v => { const b = document.createElement('button'); b.dataset.open = v; document.querySelector('#main').append(b); b.click(); b.remove(); }, x); };
  const settle = async page => { await page.waitForTimeout(450); await saved(page); await refresh(); };
  for (const [n, e, cat] of [['Test One', 'one@example.com', 'Group leader'], ['Test Two', 'two@example.com', 'Funder'], ['Test Three', 'three@example.com', 'Builder']])
    await add(p, 'person', { name: n, email: e, cat, owner: 'rob', org: n === 'Test Two' ? 'Profile Only Org' : '' });
  await add(p, 'org', { name: 'Example Group', type: 'Community group', contact: 'Test One', owner: 'brian' });
  await add(p, 'venue', { name: 'Example Hall', town: 'Cambridge', area: 'Kendall Square', type: 'Bar', kind: 'Free', short: 'Free', cap: '80', step: 'Yes', contact: 'Test Contact' });
  await add(p, 'event', { name: 'Upcoming Test', kind: 'Main', date: day(40), place: 'Example Hall', b1: 'rob', b2: 'maria' });
  await add(p, 'event', { name: 'Past Test', kind: 'Community-run', date: day(-30), place: 'Somewhere', b1: 'brian' });
  await add(p, 'shift', { role: 'Setup', time: '5 to 6 pm', need: '2' });
  await add(p, 'project', { name: 'Upcoming Test plan', owner: 'rob', event: { index: 1 }, task: 'Book the room' });
  await add(p, 'task', { title: 'Second task', owner: 'maria' });
  await add(p, 'action', { text: 'Send the thing', owner: 'arturo' });
  await add(p, 'intro', { from: 'Test One', to: 'Test Two', via: 'Rob Cecil', dir: 'Up' });
  await add(p, 'deal', { org: 'Example Group', pkg: 'event', stage: 'Asked', owner: 'maria' });
  await add(p, 'call', { tag: 'DJ', event: { index: 1 }, pay: 'Volunteer' });
  await add(p, 'talent', { name: 'Test Three', tag: 'DJ', owner: 'rob' });
  await add(p, 'volunteer', { person: 'Test Three', poc: 'rob' });
  await add(p, 'decision', { what: 'Meet monthly', yes: '1', no: '0' });
  await add(p, 'feedback', { kind: 'Idea', about: 'An event', text: 'More chairs' });
  await add(p, 'privacy', { person: 'Test Two', kind: 'See my data', owner: 'rob' });
  await p.evaluate(() => { location.hash = 'budgets'; }); await p.click('[data-act^="new|budget"]'); await p.fill('#nf-p0', '500'); await p.click('[data-newform] button[type=submit]'); await settle(p);
  const [, two] = rows('people'), up = rows('EVENTS').find(e => e.name === 'Upcoming Test'), past = rows('EVENTS').find(e => e.name === 'Past Test');
  assert.equal(two.name, 'Test Two'); assert.equal(rows('budgets')[0].planned[0], 500); assert.deepEqual(up.date, { $date: day(40) }); assert.equal(rows('projects')[0].id, 'pj-' + up.id);

  // Move records forward
  await show('deal:' + rows('deals')[0].id); await p.selectOption('[data-status^="deal"]', 'Received'); await settle(p);
  assert.equal(rows('deals')[0].stage, 'Received'); assert.ok(rows('deals')[0].received);
  await show('org:' + rows('orgs')[0].id); await p.selectOption('[data-status^="dir"]', 'Listed'); await settle(p); assert.equal(rows('orgs')[0].listed, true);
  await p.evaluate(() => { location.hash = 'feedback'; }); await p.click('[data-act^="tellack"]'); await settle(p); assert.equal(rows('tellus')[0].status, 'Acknowledged');
  await p.evaluate(() => { location.hash = 'decisions'; }); for (let i = 0; i < 4; i++) await p.selectOption(`[id^="vote-"][id$="-${i}"]`, i ? 'Yes' : 'No'); await p.click('[data-act^="votesave"]'); await settle(p); assert.equal(rows('decisions')[0].result, 'Carried');

  // Log a conversation with a follow-up, then undo it
  await show('relate:' + two.id); await p.fill('[data-pd] [name=note]', 'Talked about the fund'); await p.fill('[data-pd] [name=next]', 'Send notes'); await p.fill('[data-pd] [name=due]', day(3)); await p.click('[data-pd] [type=submit]'); await settle(p);
  assert.equal(rows('activity').length, 1); assert.equal(rows('actions').length, 2); assert.equal(rows('people')[1].activity, undefined);
  await p.click('#toast-undo'); await settle(p); assert.equal(rows('activity').length, 0); assert.equal(rows('actions').length, 1);

  // Edit an organization that exists only on a profile
  await p.evaluate(() => { location.hash = 'partners'; }); const aff = await p.$eval('[data-open^="org:aff"]', e => e.dataset.open); await show(aff.replace('org', 'personedit')); await p.fill('[data-org-edit] [name=about]', 'A test fund'); await p.click('[data-org-edit] [type=submit]'); await settle(p); assert.equal(rows('affiliations')[0].about, 'A test fund');

  // Photo
  await show('personedit:' + two.id); await p.setInputFiles('[name=portrait]', require('node:path').join(__dirname, '..', 'apple-touch-icon.png')); await p.click('[data-pd="edit"] [type=submit]'); await p.waitForTimeout(500); await settle(p); assert.match(rows('people')[1].portrait, /^data:image\/jpeg/);

  // Import a Luma export for the past event, with a duplicate, a declined guest, a no-show and a bad address
  await p.evaluate(() => { location.hash = 'add'; });
  await p.setInputFiles('#csv-in', { name: 'guests.csv', mimeType: 'text/csv', buffer: Buffer.from('name,first_name,last_name,email,phone_number,created_at,approval_status,checked_in_at\n"One, Test",Test,One,ONE@example.com,,x,approved,2026-11-12T23:00\nNew Person,New,Person,new@example.com,,x,approved,2026-11-12T23:05\nNew Person,New,Person,new@example.com,,x,approved,2026-11-12T23:05\nNo Show,No,Show,noshow@example.com,,x,approved,\nDeclined,De,Clined,declined@example.com,,x,declined,\nBad,Bad,,not-an-email,,x,approved,\n') });
  await p.selectOption('#csv-event', past.id); await p.click('[data-act="csvimport"]'); await settle(p);
  let ev = rows('EVENTS').find(e => e.id === past.id); assert.equal(ev.guests.length, 2); assert.equal(ev.rsvp, 3); assert.equal(rows('people').length, 6);
  assert.equal(rows('people')[0].stage, 'Attendee'); assert.equal(rows('people')[0].name, 'Test One'); assert.equal(rows('people').find(x => x.email === 'new@example.com').upd, false);
  await p.click('#toast-undo'); await settle(p); assert.equal(rows('people').length, 3); assert.equal(rows('EVENTS').find(e => e.id === past.id).guests.length, 0); assert.equal(rows('people')[0].stage, 'Contact');

  // Everything opens with data in it, survives a reload, and a reload alone writes nothing
  await everyScreen(p, 'filled'); await settle(p);
  const rev = await db.rev(); await p.reload(); await p.waitForSelector('#nav a', { state: 'attached' }); await everyScreen(p, 'reloaded'); await settle(p);
  assert.equal(await db.rev(), rev, 'opening the workspace again should not write anything');

  // A second member on a phone sees it, and edits made at the same time do not overwrite each other
  const q = await open(browser, 'phone', { width: 390, height: 844 }); await join(q, live.url, 'maria'); await everyScreen(q, 'phone');
  for (const id of await q.$$eval('#nav a', a => a.map(x => x.getAttribute('href').slice(1)))) { await q.evaluate(v => { location.hash = v; }, id); await q.waitForTimeout(40); const over = await q.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(over <= 1, `#${id} is ${over}px too wide on a phone`); }
  const setText = (page, t) => page.evaluate(([id, text]) => { location.hash = 'actions'; window.LITC.actions.find(a => a.id === id).text = text; window.LITC_SYNC.soon(); }, [rows('actions')[0].id, t]);
  await setText(q, 'Maria’s wording'); await settle(q);
  await setText(p, 'Rob’s wording'); await p.waitForFunction(() => /changed .* while you were editing/.test(document.querySelector('#toast').innerText));
  await refresh(); assert.equal(rows('actions')[0].text, 'Maria’s wording'); assert.match(await p.innerText('#toast'), /Maria/); assert.equal(await p.evaluate(() => window.LITC.actions[0].text), 'Maria’s wording');
  await settle(p); await p.evaluate(() => { document.activeElement?.blur(); }); await setText(q, 'Later wording'); await settle(q);
  await p.waitForFunction(() => window.LITC.actions[0].text === 'Later wording', null, { timeout: 20000 });

  // Losing the session keeps the change and saves it after signing in again
  await p.evaluate(() => localStorage.clear()); await setText(p, 'Typed while signed out'); await p.waitForFunction(() => /Signed out/.test(document.querySelector('#save-state').textContent));
  const again = await p.context().newPage(); await join(again, live.url, 'rob');
  await p.waitForFunction(() => document.querySelector('#save-state').textContent === 'Saved', null, { timeout: 20000 }); await refresh(); assert.equal(rows('actions')[0].text, 'Typed while signed out');

  // Backup, password change, sign out
  assert.ok(await again.isVisible('#save-state'), 'the save status is in view');
  const [file] = await Promise.all([again.waitForEvent('download'), again.click('.acct summary').then(() => again.click('[data-act="backup"]'))]); assert.equal(JSON.parse(require('node:fs').readFileSync(await file.path(), 'utf8')).records.length, all.length);
  await again.click('.acct summary'); await again.click('a[href="login.html#password"]'); await again.fill('#password', 'wrong'); await again.fill('#new', 'another good password'); await again.click('#go'); await again.waitForSelector('#err:visible');
  await again.fill('#password', 'correct horse battery'); await again.click('#go'); await again.waitForSelector('text=Your password is changed.'); await again.click('#back a'); await again.click('.acct summary'); await again.click('[data-act="signout"]'); await again.waitForURL(/login\.html$/);
  await again.goto(live.url); await again.waitForURL(/login\.html$/); await join(again, live.url, 'rob', 'another good password');

  // An account that is not one of the four sees nothing
  const out = await open(browser, 'outsider'); await out.goto(live.url); await out.waitForURL(/login\.html$/); await out.fill('#email', 'outsider@example.com'); await out.fill('#password', 'correct horse battery'); await out.click('#go');
  await out.waitForSelector('text=This account is not set up yet'); assert.equal(await out.evaluate(() => window.LITC), undefined);
};
