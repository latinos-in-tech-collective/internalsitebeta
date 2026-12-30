
/* LiTC workspace: the screens. boot.js loads the records into window.LITC and saves what changes.
   L.sample is true while the site runs on dummy data: made-up records, nothing saved. */
{
  'use strict';
  const L = window.LITC;
  const NOW = L.TODAY;
  const add = L.add, diff = L.diff;
  // The year the targets and the calendar cover. The first plan year is 2027.
  const YEAR = Math.max(2027, NOW.getFullYear());
  const $ = (s, el = document) => el.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fd = d => d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
  const fdy = d => d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const fdw = d => d ? d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : '';
  const ftime = d => d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const k$ = n => n >= 1000 ? '$' + (Math.round(n / 100) / 10).toLocaleString('en-US') + 'K' : money(n);
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const sum = a => a.reduce((x, y) => x + y, 0);
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : (ws || w + 's')}`;
  const median = a => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const dueText = d => { const n = diff(NOW, d); return n < 0 ? `${plural(-n, 'day')} overdue` : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n <= 6 ? `Due in ${n} days` : `Due ${fd(d)}`; };
  const dueLow = d => { const t = dueText(d); return t.charAt(0).toLowerCase() + t.slice(1); };
  const KEEP_CASE = ['E-Board', 'Wellness Club', 'Tech Week', 'Luma', 'Unidos', 'LiTC', 'Latino', 'Growth night', 'Ceiba night'];
  const lc = s => KEEP_CASE.reduce((t, k) => t.replace(new RegExp(k, 'gi'), k), String(s).replace(/\b[A-Z][a-z][\w']*/g, w => w.charAt(0).toLowerCase() + w.slice(1)));
  const estLabel = m => m < 60 ? `${m} min` : m === 60 ? '1 hour' : `${(m / 60).toFixed(1).replace('.0', '')} hours`;
  const toDate = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };

  const P = {}, E = {}, V = {}, O = {}, TK = {}, PJ = {}, B = {}, BR = {}, ORGN = {}, FORM = {};
  // Look-ups by id. Run again after records arrive from another browser.
  function indexRecords() {
    for (const m of [P, E, V, O, ORGN, TK, PJ]) for (const k of Object.keys(m)) delete m[k];
    L.people.forEach(x => { P[x.id] = x; });
    L.EVENTS.forEach(x => { E[x.id] = x; });
    L.VENUES.forEach(x => { V[x.id] = x; });
    L.orgs.forEach(x => { O[x.id] = x; ORGN[x.name] = x; });
    L.tasks.forEach(x => { TK[x.id] = x; });
    L.projects.forEach(x => { PJ[x.id] = x; });
  }
  indexRecords();
  L.BOARD.forEach(x => { B[x.id] = x; });
  L.BRING.forEach(x => { BR[x.id] = x; });
  L.FORMS.forEach(x => { FORM[x.id] = x; });
  const LUCIA = L.KEY.lucia; // sample data only: the event lead in the "View as" preview

  const who = k => B[k] ? B[k].first : P[k] ? P[k].name : k === 'other3' ? 'The other three' : '';
  const andList = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  const names = ks => andList(ks.map(who));
  const lk = (type, id, text) => `<button type="button" class="lk" data-open="${type}:${id}">${esc(text)}</button>`;
  const pl = id => P[id] ? lk('person', id, P[id].name) : '';
  const ownerLink = k => P[k] && role === 'board' ? pl(k) : esc(who(k));
  const pill = (t, cls = '') => `<span class="pill ${cls}">${esc(t)}</span>`;
  const TONE_LABEL = { complete: 'Complete', action: 'Action needed', attention: 'Needs attention', on_track: 'On track', upcoming: 'Upcoming' };
  const TONE_ORDER = { action: 0, attention: 1, on_track: 2, upcoming: 3, complete: 4 };
  const tone = t => toneBadge(t);
  const STATUS = { pending: 'Pending', scheduled: 'Scheduled', in_progress: 'In progress', waiting: 'Waiting', done: 'Done' };
  const STATUS_ORDER = ['pending', 'scheduled', 'in_progress', 'waiting', 'done'];
  const dot = b => b ? `<span class="tag"><span class="dot d-${b}" aria-hidden="true"></span>${esc(BR[b].name)}</span>` : '<span class="mut">No profile yet</span>';
  const bar = (f, cls = '') => `<span class="bar ${cls}"><i style="width:${(Math.max(0, Math.min(1, f || 0)) * 100).toFixed(1)}%"></i></span>`;
  const sbar = (parts, cls = '') => `<span class="bar ${cls}">${parts.map(([f, c]) => `<i class="${c}" style="width:${(Math.max(0, Math.min(1, f || 0)) * 100).toFixed(1)}%"></i>`).join('')}</span>`;
  const row = (label, viz, val) => `<div class="row"><span class="rl" title="${esc(label)}">${esc(label)}</span>${viz}<span class="rv">${esc(val)}</span></div>`;
  const where = e => e.venue ? V[e.venue].name : e.place || 'Venue to be announced';
  const runBy = e => e.pair?.length ? `Run by ${names(e.pair)}${e.lead ? `, with ${who(e.lead)} as event lead` : ''}` : e.lead ? `Run by ${who(e.lead)}, ${lc(P[e.lead]?.role || 'lead')}` : 'Nobody is assigned to run it yet';
  // The event the overview screens lead with: the next main one, or the next of any kind.
  const upcoming = () => L.EVENTS.filter(e => e.date >= NOW).sort((a, b) => a.date - b.date);
  const nextEvent = () => L.sample ? E.e5 : upcoming().find(e => e.kind === 'Main') || upcoming()[0] || null;
  const TILE = '<span class="tile" aria-hidden="true"><svg viewBox="0 0 100 100" fill="currentColor"><rect x="14" y="20" width="8" height="34"/><rect x="14" y="46" width="24" height="8"/><rect x="46" y="46" width="8" height="8"/><rect x="62" y="46" width="24" height="8"/><rect x="70" y="54" width="8" height="34"/></svg></span>';
  const LOCK = '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
  // Line icons, drawn on a 24 by 24 grid
  const ICP = {
    home: '<path d="M4 11 12 4l8 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    add: '<path d="M12 3.5v10"/><path d="m8 9.5 4 4 4-4"/><path d="M4.5 14v4.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V14"/>',
    people: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19.5c.6-3.3 2.8-5.2 5.5-5.2s4.9 1.9 5.5 5.2"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.2 14.4c2.4.1 3.9 1.8 4.3 4.6"/>',
    map: '<circle cx="12" cy="5.5" r="2"/><circle cx="5.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/><path d="M11 7.3 6.5 16.2M13 7.3l4.5 8.9M7.5 18h9"/>',
    partners: '<rect x="3.5" y="8.5" width="7" height="11.5" rx="1"/><rect x="13.5" y="4" width="7" height="16" rx="1"/><path d="M6.5 12h1M6.5 15.5h1M16.5 8h1M16.5 11.5h1M16.5 15h1"/>',
    sponsors: '<circle cx="12" cy="12" r="8.5"/><path d="M14.6 9.3c-.5-.8-1.4-1.3-2.6-1.3-1.5 0-2.6.8-2.6 1.9 0 2.6 5.2 1.4 5.2 4.1 0 1.1-1.1 2-2.6 2-1.2 0-2.2-.5-2.7-1.3M12 6.5v11"/>',
    venues: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
    talent: '<path d="m12 3.8 2.4 5 5.4.7-4 3.7 1 5.3L12 15.9l-4.8 2.6 1-5.3-4-3.7 5.4-.7Z"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    projects: '<path d="M4 4v16.5"/><rect x="6.5" y="5.5" width="8.5" height="3.2" rx="1.6"/><rect x="9.5" y="10.4" width="10" height="3.2" rx="1.6"/><rect x="7.5" y="15.3" width="6.5" height="3.2" rx="1.6"/>',
    actions: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="m8.5 12.3 2.4 2.4 4.8-5.3"/>',
    shifts: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    budgets: '<path d="M11 4.6A7.5 7.5 0 1 0 19.4 13H11Z"/><path d="M14 3.5a7 7 0 0 1 6.5 6.5H14Z"/>',
    pathway: '<path d="M4 20h4.5v-4.5H13V11h4.5V6.5H20"/><path d="m16.5 4 3.5 2.5-3.5 2.5"/>',
    feedback: '<path d="M5 4.5h14A1.5 1.5 0 0 1 20.5 6v9a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V6A1.5 1.5 0 0 1 5 4.5Z"/><path d="M8 9h8M8 12h5"/>',
    inbox: '<path d="M3.5 13.5 6.3 5h11.4l2.8 8.5V18a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 18Z"/><path d="M3.5 13.5H8l1.4 2.5h5.2l1.4-2.5h4.5"/>',
    decisions: '<path d="M12 4v15.5M7.5 19.5h9M5 7.5h14"/><path d="m5 7.5-2.6 5.6a2.7 2.7 0 0 0 5.2 0Z"/><path d="m19 7.5-2.6 5.6a2.7 2.7 0 0 0 5.2 0Z"/>',
    privacy: '<path d="M12 3.5 19 6v5.6c0 4.3-3 7.5-7 8.9-4-1.4-7-4.6-7-8.9V6Z"/><path d="m9.2 12 2 2 3.8-4"/>',
    why: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
    site: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5s1.1-6.1 3.4-8.5Z"/>',
    data: '<ellipse cx="12" cy="6" rx="7.5" ry="2.7"/><path d="M4.5 6v12c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7V6"/><path d="M4.5 12c0 1.5 3.4 2.7 7.5 2.7s7.5-1.2 7.5-2.7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    upload: '<path d="M12 15.5V4"/><path d="m7.5 8.5 4.5-4.5 4.5 4.5"/><path d="M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15"/>',
    sync: '<path d="M19.5 8.5A8 8 0 0 0 5.6 6.4M4.5 3.5v3.8h3.8"/><path d="M4.5 15.5a8 8 0 0 0 13.9 2.1M19.5 20.5v-3.8h-3.8"/>',
    form: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M8.5 8h7M8.5 12h7M8.5 16h4"/>',
    person: '<circle cx="10" cy="8" r="3.5"/><path d="M3.5 20c.7-3.6 3.3-5.6 6.5-5.6 1.2 0 2.3.3 3.3.8"/><path d="M18 14v6M15 17h6"/>',
    task: '<path d="m4 6.5 1.5 1.5L8.5 5M4 12.5 5.5 14l3-3"/><path d="M11.5 6.5H20M11.5 12.5H20M11.5 18.5H20M4.5 18.5h4"/>',
    event: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.2 7 7.8 6 7.8-6"/>',
    phone: '<path d="M6.6 3.5h2.8l1.5 4-2 1.3a11 11 0 0 0 5.3 5.3l1.3-2 4 1.5v2.8a2 2 0 0 1-2.2 2A16.6 16.6 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2Z"/>',
    linkedin: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8 10.5V16M8 7.7v.1M11.5 16v-5.5M11.5 13.2c0-1.8 1-2.8 2.4-2.8s2.1 1 2.1 2.8V16"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="3.8"/><path d="M16.9 7.1v.1"/>',
    link: '<path d="M10.2 13.8a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1"/><path d="M13.8 10.2a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
    user: '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20c.8-3.9 3.7-6 7.5-6s6.7 2.1 7.5 6"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6A1.5 1.5 0 0 0 14 4.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  };
  const icon = (k, cls = '') => `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICP[k] || ICP.form}</svg>`;
  const NEW_ICON = { person: 'person', volunteer: 'pathway', intro: 'map', org: 'partners', deal: 'sponsors', venue: 'venues', call: 'talent', talent: 'talent', event: 'event', task: 'task', action: 'actions', decision: 'decisions', feedback: 'feedback' };
  const NEW_ITEMS = [
    ['person', 'Person', 'Someone you met in person'],
    ['intro', 'Introduction', 'Who asked to meet whom'],
    ['org', 'Organization', 'A group, company or investor'],
    ['deal', 'Sponsorship', 'An ask, a pledge or a payment'],
    ['venue', 'Venue', 'A room, its contact and its cost'],
    ['call', 'Call for event talent', L.sample ? 'Posted on the public site' : 'A role an event needs'],
    ['talent', 'Event talent', 'A person or business we book'],
    ['event', 'Event', 'One that a lead runs'],
    ['task', 'Task', 'On any project’s plan'],
    ['action', 'Action', 'From the Sunday meeting'],
    ['volunteer', 'Volunteer', 'Starts the leader pathway'],
    ['decision', 'Decision', 'With the vote'],
    ['feedback', 'Feedback', 'Heard by email or in person'],
  ];
  const goAttr = g => g[0].startsWith('open:') ? `data-open="${esc(g[0].slice(5))}"` : `data-go="${esc(g[0])}"${g[2] ? ` data-arg="${esc(g[2])}"` : ''}`;
  const dayOnly = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const whenTxt = d => { if (!d) return 'Just now'; const n = diff(dayOnly(d), NOW); return n === 0 ? (d.getHours() || d.getMinutes() ? ftime(d) : 'Today') : n === 1 ? 'Yesterday' : fd(d); };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // State
  let role = 'board';
  let cur = '';
  const st = {
    intro: true,
    people: { q: '', stage: '', bring: '', owner: '', cat: '', page: 0, view: 'table' },
    organizer: { kind: 'people', palette: ['building', 'capital', 'community', 'story', 'follow', 'intro'], q: '', star: false, lists: null, cards: {}, adding: '', addingList: false, renaming: '', menu: '' },
    actionboard: { kind: 'actions', palette: ['project', 'event', 'pv', 'comms', 'stuck', 'follow'], q: '', star: false, lists: null, cards: {}, adding: '', addingList: false, renaming: '', menu: '' },
    map: { dir: '', tab: '', by: '', sel: '', edge: '', trail: [], page: 0 },
    partners: { type: '' },
    venues: { kind: '', step: '', cap: '', town: '', set: '', status: 'all', view: 'ma' },
    talent: { tag: '' },
    projects: { id: '', open: {}, focus: false, fb: null, editing: '', adding: false, filter: 'active', q: '', reveal: false },
    actions: { owner: '', status: 'Open', view: 'table' },
    budgets: { event: 'e5' },
    shifts: { event: 'e5', q: '', who: '', page: 0 },
    inbox: { form: '' },
    site: { form: 'updates', apply: '' },
  };
  const NO_TOGGLE = new Set(['venues|status', 'venues|view', 'people|view', 'actions|view', 'projects|filter', 'budgets|event', 'site|form', 'actions|status', 'shifts|event']);

  // Why we track each thing: the demo's point.
  const WHY = {
    people: { what: 'People and their stage', why: 'One person can be a member, a volunteer and a connector. Separate outreach from event participation. Record goals and offers, the last meaningful conversation, the owner and the next promise.', target: '250 people with a profile by year end', from: 'Luma check-ins, the website forms and the intake form', owner: 'Members and community: Rob and Arturo' },
    map: { what: 'Introductions, across and up', why: 'We are the hub: we make the connection and the two people keep the relationship. Logging each ask means none falls through, and across or up shows whether we are moving people toward money, influence and access.', target: '60 introductions requested, half ending in a meeting', from: 'Asks at events, by email and through the website. The connector logs each step', owner: 'Whoever makes the connection' },
    partners: { what: 'Partners and groups', why: 'Groups, employee resource groups and companies reach people we do not know yet. One row per organization keeps the last ask and the next step together, and written consent comes before any group goes in the directory.', target: 'Written consent for every listed group', from: 'The Bring your group in and Partner with us forms, plus our own outreach', owner: 'Partners and sponsors: Maria and Brian. Brian runs group intake and Rob lists each group' },
    sponsors: { what: 'Sponsorship', why: 'Six events need sponsors, and $100K is the year’s goal. Pledged is not received, so we track both, and each sponsor gets a partner report within a week of their event.', target: '$100K by year end, and a partner report within 7 days', from: 'Sponsor conversations and invoices', owner: 'Partners and sponsors: Maria and Brian' },
    venues: { what: 'Venues', why: 'Every two months we need a room. Who to call, what it cost last time and when we were last there means we stop starting from zero, and we check step-free access before we book. The map shows where we have been, town by town, and the report counts venues by town, setting, cost and size, for a grant report or for picking the next room.', target: 'Step-free access confirmed before every booking', from: 'Quotes, contracts and each event’s debrief', owner: 'Operations and money: Rob and Arturo, with each event’s pair' },
    talent: { what: 'Calls for event talent and the event roster', why: 'Our calls for event talent are public. Tracking each event role shows what each event still needs and who we already know, and the optional Latino-owned box shows how much we spend in our own community. Each one has a full record, the same as a person’s: how to reach them, what they want to do and how each night went.', target: 'Every call answered by its deadline', from: 'The talent form on our website, or added by hand', owner: 'Each event’s pair' },
    calendar: { what: 'Events', why: 'Six main events, two months apart, each with a sponsor. Plans, shifts, budgets, talent and surveys all hang from the calendar, so a date change shows everywhere at once.', target: '6 main events, 6 with a sponsor', from: 'Our calendar, with Luma for RSVPs and check-ins', owner: 'All four, one pair per event' },
    projects: { what: 'Event plans and tasks', why: 'Each event takes two months to build. Main tasks with dates, owners and what each step waits on show what is stuck before it is late. As in Amaru Motion, status comes only from the work: a step overdue or due within a day, a main task past its planned end, or a project behind its pace. A warning stays until the work behind it is done.', target: 'Thank-you email the next day, media within 48 hours, partner report within a week', from: 'The event template, then the pair’s updates', owner: 'Each event’s pair and lead' },
    actions: { what: 'Actions from the Sunday meeting', why: 'No action leaves the Sunday meeting without an owner and a date. Open and late actions per owner keep the load even across the four of us.', target: 'One owner and a date on every action', from: 'Sunday meetings, debriefs and website follow-ups', owner: 'The person named on each action' },
    shifts: { what: 'Volunteer shifts at every event', why: 'Events run on volunteers. Each event has its own shifts, filled a week out, so the four of us host on the night instead of doing everything. One roster across events shows who keeps showing up and who might be carrying too much.', target: 'Every shift filled 7 days before its event', from: 'Volunteer sign-ups for each event, then Luma check-ins on the night', owner: 'Members and community: Rob and Arturo, with each event’s lead' },
    budgets: { what: 'Event budgets', why: 'Amaru holds the money for now. Each event’s planned and actual cost keeps the yearly report honest and the next sponsor ask accurate.', target: 'Each event within its planned budget', from: 'Quotes, invoices and receipts', owner: 'Operations and money: Rob and Arturo' },
    pathway: { what: 'Volunteers on the leader pathway', why: 'Volunteers become leads through five steps, in the order of the OFA manual: an introductory one-on-one, a first task, a role test, a confirmation one-on-one after an E-Board vote, then coaching. A good first task makes someone an active volunteer, with no vote. Seeing who is at each step shows who is waiting on us.', target: '6 volunteers beyond the E-Board, and every offer answered within 3 days', from: 'The volunteer form, one-on-ones and scorecards', owner: 'Members and community: Rob and Arturo, with each candidate’s point of contact' },
    feedback: { what: 'Surveys and Tell us', why: 'Our charter promises a public channel, complaints about the E-Board included. We acknowledge within 3 days, answer within 2 weeks, and the you said, we did list goes in the yearly report.', target: 'Acknowledge in 3 days, answer in 2 weeks', from: 'The survey in each thank-you email, and the Tell us form', owner: 'Members and community: Rob and Arturo. A complaint about one of the four goes to the other three' },
    inbox: { what: 'Website submissions', why: 'Every website submission becomes a person and a follow-up, so nobody waits on us. Time to first reply is the measure.', target: 'First reply within 3 days, directory items within the week', from: 'The forms on our public site', owner: 'Routed by form, as each row shows' },
    decisions: { what: 'Decisions and votes', why: 'What we decided, when and by what vote, so settled questions stay settled and new leads can see how we got here.', target: 'Every decision logged with its vote', from: 'Sunday meetings and async votes', owner: 'All four' },
    privacy: { what: 'Privacy requests and consent', why: 'People trust us with their information. Every request gets an owner and a due date, consent is recorded per person, and nothing in the workspace goes to sponsors or partners.', target: 'An owner and a due date on every request', from: 'The intake form, the Tell us form and email', owner: 'Members and community: Rob and Arturo' },
    hours: { what: 'Hours a month per E-Board member', why: 'Monthly events would burn the four of us out. Hours a month show when to hand work to leads, before anyone burns out.', target: 'A ceiling we set together', from: 'A one-line check-in at the Sunday meeting', owner: 'All four' },
  };
  const why = id => { const w = WHY[id]; return w ? `<details class="why"><summary>Why we track this</summary><div class="why-b"><p>${esc(w.why)}</p><dl><div><dt>Target</dt><dd>${esc(w.target)}</dd></div><div><dt>Comes from</dt><dd>${esc(w.from)}</dd></div><div><dt>Owner</dt><dd>${esc(w.owner)}</dd></div></dl></div></details>` : ''; };
  const navGroup = id => { const g = NAV.find(n => n[1].some(x => x[0] === id)); return g ? g[0] : 'Workspace'; };
  const navTitle = id => { const n = NAV.flatMap(g => g[1]).find(x => x[0] === id); return n ? n[1] : ''; };
  // The buttons at the top of each page: how information gets onto that page.
  const HEAD_ACTS = {
    people: [['new', 'person', 'Add a person']],
    map: [['new', 'intro', 'Log an introduction']],
    partners: [['new', 'org', 'Add an organization']],
    sponsors: [['new', 'deal', 'Add a sponsorship']],
    venues: [['new', 'venue', 'Add a venue']],
    talent: [['new', 'talent', 'Add event talent'], ['new', 'call', 'Post a call for event talent']],
    calendar: L.sample ? [['luma', '', 'Sync Luma now'], ['new', 'event', 'Add an event']] : [['new', 'event', 'Add an event']],
    projects: [['new', 'task', 'Add a task']],
    actions: [['new', 'action', 'Add an action']],
    pathway: [['new', 'volunteer', 'Add a volunteer']],
    feedback: [['new', 'feedback', 'Log feedback']],
    decisions: [['new', 'decision', 'Record a decision']],
    inbox: [['go', 'add', 'How information gets in'], ['go', 'site', L.sample ? 'Send a test form' : 'Log a form']],
  };
  const head = (title, sub) => {
    const acts = role === 'board' ? HEAD_ACTS[cur] || [] : cur === 'projects' ? HEAD_ACTS.projects : [];
    const btns = acts.map(([a, arg, label], i) => {
      if (a === 'go') return `<button type="button" class="btn sm" data-go="${arg}">${esc(label)}</button>`;
      if (a === 'luma') return `<button type="button" class="btn sm" data-act="luma">${icon('sync')}${esc(label)}</button>`;
      return `<button type="button" class="btn sm${i === acts.length - 1 ? ' ember' : ''}" data-act="new|${arg}">${icon('plus')}${esc(label)}</button>`;
    }).join('');
    return `<header class="vh"><div class="vh-t"><p class="kick"><span class="kdot" aria-hidden="true"></span>${esc(navGroup(cur))}</p><h1>${esc(title)}</h1>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}</div>${btns ? `<div class="vh-a">${btns}</div>` : ''}</header><div class="fade" aria-hidden="true"></div>`;
  };
  const figs = list => `<div class="figs">${list.map(([v, l]) => `<div class="fig"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
  const chips = (view, key, opts, label) => `<div class="chips" role="group" aria-label="${esc(label)}">${opts.map(([v, t]) => `<button type="button" class="chip" data-f="${view}|${key}|${esc(v)}" aria-pressed="${String(st[view][key]) === String(v)}">${esc(t)}</button>`).join('')}</div>`;
  const tbl = (cols, rows, open, cls = 'stack') => `<div class="tw"><table class="${cls}"><thead><tr>${cols.map(c => `<th${c.n ? ' class="n"' : ''}>${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr${open ? ` data-open="${open(r)}" tabindex="0"` : ''}>${cols.map(c => `<td${c.n ? ' class="n"' : ''}>${c.f(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const pager = (view, total, size) => { const p = st[view].page, pages = Math.max(1, Math.ceil(total / size)); return `<div class="pager"><span class="mut s">${total ? `${p * size + 1} to ${Math.min(total, (p + 1) * size)} of ${total}` : 'Nothing matches'}</span><span><button type="button" class="btn sm" data-act="page|${view}|-1" ${p === 0 ? 'disabled' : ''}>Previous</button> <button type="button" class="btn sm" data-act="page|${view}|1" ${p >= pages - 1 ? 'disabled' : ''}>Next</button></span></div>`; };

  // Plans, read the way Amaru Motion reads them. Status comes only from the work: an open task overdue or
  // due within a day, a phase running past its planned end, and the project's pace. Being the current phase
  // makes a pill green, never yellow. The timeline, the project header and signal line, the list, the
  // roadmap and Home all read plan(), so they can't disagree, and finishing a task anywhere moves them all.
  const dayCount = n => plural(n, 'day');
  const taskCount = n => plural(n, 'task');
  const projectClock = n => n < 0 ? dayCount(-n)+' overdue' : n===0 ? 'Due today' : 'T−'+dayCount(n);
  const dueLabel = (days,d) => projectClock(days)+' · '+fd(d);
  const phaseClock = ph => ph.done===ph.total ? fd(ph.end)+' · Complete' : dueLabel(diff(NOW,ph.end),ph.end);
  const estimateLabel = m => { if (!m || m <= 0) return null; const h = Math.floor(m / 60), r = Math.round(m % 60); return h ? `About ${h} hr${r ? ` ${r} min` : ''}` : `About ${r} min`; };
  const listOf = a => a.length <= 3 ? andList(a) : `${a.slice(0, 2).join(', ')} and ${a.length - 2} more`;
  const isOpenT = t => t.status !== 'done';
  const pjTasks = pj => pj.phases.flatMap(ph => ph.tasks.map(id => TK[id]));
  const isClosed = pj => pj.end < NOW && pjTasks(pj).every(t => t.status === 'done');
  const waitOn = t => t.deps.map(id => TK[id]).filter(d => d && isOpenT(d)).map(d => d.title);
  const taskTone = t => { if (t.status === 'done') return 'complete'; const n = diff(NOW, t.due); return n < 0 ? 'action' : n <= 1 ? 'attention' : 'on_track'; };
  const worse = (a, b) => (a.tone === b.tone ? 0 : a.tone === 'action' ? -1 : 1) || a.days - b.days || a.kind - b.kind;
  function plan(pj) {
    const all = pjTasks(pj);
    const unblocksOf = t => all.filter(o => isOpenT(o) && o.deps.includes(t.id)).map(o => o.title);
    const waiting = t => waitOn(t).length > 0 || !!t.waiting;
    const step = (t, ph, i) => {
      const days = diff(NOW, t.due);
      return { taskId: t.id, title: t.title, owner: t.owner, phase: i, phaseTitle: ph.name, due: { d: t.due, days, label: dueLabel(days, t.due) },
        starts: ph.start > NOW ? `Starts ${fd(ph.start)}` : null, estimate: estimateLabel(t.est), waitingOn: waitOn(t),
        waitingFor: t.waiting && isOpenT(t) ? t.waiting : null, unblocks: unblocksOf(t), notes: t.note || null };
    };
    // What to do in a phase, in order: work that can be done now before work waiting on something, then soonest due.
    const stepsOf = ph => ph.tasks.map(id => TK[id]).filter(isOpenT).map((t, k) => ({ t, k }))
      .sort((a, b) => Number(waiting(a.t)) - Number(waiting(b.t)) || a.t.due - b.t.due || a.k - b.k).map(x => x.t);
    const clause = t => { const u = unblocksOf(t); if (!u.length) return ''; const [f, ...o] = u; return `; ${f}${o.length ? ` and ${o.length} more` : ''} ${o.length ? 'are' : 'is'} waiting on it`; };
    const issues = [];
    let firstOpenSeen = false;
    const phases = pj.phases.map((ph, i) => {
      const work = ph.tasks.map(id => TK[id]), open = work.filter(isOpenT);
      const done = work.length - open.length, total = work.length, complete = total > 0 && done === total;
      const begun = (ph.start || pj.start) <= NOW;
      const firstOpen = !complete && !firstOpenSeen;
      if (!complete) firstOpenSeen = true;
      const current = !complete && ((firstOpen && begun) || done > 0);
      const own = [];
      open.forEach(t => {
        const days = diff(NOW, t.due);
        if (days < 0) own.push({ tone: 'action', reason: `${t.title} is ${dayCount(-days)} overdue${clause(t)}.`, days, task: t, phase: i, kind: 0 });
        else if (days <= 1) own.push({ tone: 'attention', reason: `${t.title} · ${dueLabel(days,t.due)}${clause(t)}.`, days, task: t, phase: i, kind: 0 });
      });
      if (open.length && ph.end) {
        const days = diff(NOW, ph.end), left = `with ${taskCount(open.length)} still open`;
        if (days < 0) own.push({ tone: 'action', reason: `${ph.name} was planned to finish ${fd(ph.end)}, ${left}.`, days, task: null, phase: i, kind: 1 });
        else if (days <= 1) own.push({ tone: 'attention', reason: `${ph.name} · ${dueLabel(days,ph.end)}, ${left}.`, days, task: null, phase: i, kind: 1 });
      }
      own.sort(worse);
      issues.push(...own);
      const steps = stepsOf(ph);
      // A flagged task leads its phase's card: that is what the warning is about.
      const flagged = own[0] && own[0].task ? steps.find(t => t === own[0].task) : null;
      const ordered = flagged ? [flagged, ...steps.filter(t => t !== flagged)] : steps;
      const later = pj.phases.map((p, j) => [p, j]).slice(i + 1).find(([p]) => stepsOf(p).length);
      const then = ordered[1] ? step(ordered[1], ph, i) : later ? step(stepsOf(later[0])[0], later[0], later[1]) : null;
      let tone, label;
      if (complete) [tone, label] = ['complete', 'Complete'];
      else if (own[0]) [tone, label] = [own[0].tone, TONE_LABEL[own[0].tone]];
      else if (current) [tone, label] = ['on_track', done === 0 ? 'Ready to start' : 'On track'];
      else [tone, label] = ['upcoming', 'Upcoming'];
      return { i, title: ph.name, tone, label, reason: own[0] ? own[0].reason : null, done, total, start: ph.start, end: ph.end, current,
        next: ordered[0] ? step(ordered[0], ph, i) : null, then, finished: work.filter(t => !isOpenT(t)).map(t => t.title) };
    });
    const done = all.filter(t => !isOpenT(t)).length, total = all.length;
    const base = { done, total, phases, issues };
    if (isClosed(pj)) return Object.assign(base, { closed: true, tone: 'complete', label: 'Complete', headline: 'This project is complete', reason: null, moreIssues: 0, next: null });
    // The project's own pace, weighted by each task's estimate.
    const due = pj.end, start = pj.start || NOW;
    let wd = 0, wt = 0;
    all.forEach(t => { const w = t.est || 1; wt += w; if (!isOpenT(t)) wd += w; });
    const completion = wt ? wd / wt : 0, daysLeft = diff(NOW, due), span = diff(start, due);
    const timeUsed = Math.max(0, Math.min(1, span > 0 ? diff(start, NOW) / span : 0));
    const percent = `${Math.round(completion * 100)}%`;
    const pIssue = (tone, reason) => ({ tone, reason, days: daysLeft, task: null, phase: null, kind: 2 });
    if (total) {
      if (daysLeft < 0 && completion < 1) issues.push(pIssue('action', `The project was due ${fd(due)}, with ${taskCount(total - done)} still open.`));
      else if (daysLeft < 3 && completion < 0.7) issues.push(pIssue('action', `${dueLabel(daysLeft,due)} · ${percent} of the work done.`));
      else if (daysLeft < 7 && completion < 0.7) issues.push(pIssue('attention', `${dueLabel(daysLeft,due)} · ${percent} of the work done.`));
      if (completion < timeUsed - 0.15) issues.push(pIssue('attention', `${percent} of the work is done and ${Math.round(timeUsed * 100)}% of the time has passed.`));
    }
    issues.sort(worse);
    const worst = issues[0], currentPhase = phases.find(p => p.current), firstOpen = phases.find(p => p.tone !== 'complete');
    const issuePhase = worst && worst.phase != null ? phases[worst.phase] : null;
    const next = (issuePhase && issuePhase.next) || (currentPhase && currentPhase.next) || (firstOpen && firstOpen.next) || null;
    const nextLine = next ? `Next: ${next.title}${next.due ? ` · ${next.due.label}` : next.starts ? ` · ${next.starts}` : ''}.` : null;
    Object.assign(base, { next, completion, timeUsed });
    if (worst) return Object.assign(base, { tone: worst.tone, label: TONE_LABEL[worst.tone], headline: `${issuePhase ? issuePhase.title : 'This project'} ${worst.tone === 'action' ? 'needs action' : 'needs attention'}`, reason: worst.reason, moreIssues: issues.length - 1 });
    if (!total) return Object.assign(base, { tone: 'upcoming', label: 'No tasks yet', headline: 'Add a task to start planning', reason: null, moreIssues: 0 });
    if (done === total) return Object.assign(base, { tone: 'complete', label: 'All tasks done', headline: 'Every task is done', reason: null, moreIssues: 0 });
    if (currentPhase) return Object.assign(base, { tone: 'on_track', label: 'On track', headline: 'On track', reason: nextLine, moreIssues: 0 });
    const startsAt = firstOpen ? firstOpen.start : pj.start;
    return Object.assign(base, { tone: 'upcoming', label: 'Upcoming', headline: 'Nothing is due yet', reason: firstOpen && startsAt > NOW ? `${firstOpen.title} starts ${fd(startsAt)}.` : nextLine, moreIssues: 0 });
  }

  // Measures
  const mainEvents = () => L.EVENTS.filter(e => e.kind === 'Main' && e.date.getFullYear() === YEAR);
  const isSponsored = e => L.deals.some(d => d.event === e.id && d.pkg === 'event' && (d.stage === 'Received' || d.stage === 'Pledged'));
  const amt = s => sum(L.deals.filter(d => d.stage === s).map(d => d.amount));
  const measures = () => ({
    profiles: L.people.filter(p => p.profile).length,
    intros: L.intros.length,
    met: L.intros.filter(i => i.stage === 'Met').length,
    rec: amt('Received'), pled: amt('Pledged'), asked: amt('Asked'),
    back: L.pathway.filter(x => x.cameBack).length,
    ny: L.pathway.filter(x => x.notYet).length,
    active: L.pathway.filter(x => ['Active volunteer', 'Role test', 'Confirmation one-on-one', 'Confirmed lead'].includes(x.step)).length,
    held: mainEvents().filter(e => e.date < NOW).length,
    sponsored: mainEvents().filter(isSponsored).length,
  });
  const shiftTotals = ev => { const s = L.shifts.filter(x => x.event === ev); return { need: sum(s.map(x => x.need)), filled: sum(s.map(x => x.people.length)) }; };
  const pkgName = id => L.PACKAGES.find(k => k.id === id).name;

  function attention() {
    const out = [];
    L.projects.forEach(pj => plan(pj).issues.forEach(x => out.push({ tone: x.tone, text: x.reason, meta: `${x.task ? who(x.task.owner) + ' · ' : ''}${pj.name}`, go: 'projects', arg: pj.id, d: x.task ? x.task.due : add(NOW, x.days) })));
    L.actions.forEach(a => {
      if (a.status === 'Open' && a.due < NOW) out.push({ tone: 'action', text: `${a.text}: ${plural(-diff(NOW, a.due), 'day')} overdue.`, meta: `${names(a.owners)} · Actions`, go: 'actions', d: a.due });
      if (a.status === 'Stuck') out.push({ tone: 'attention', text: `${a.text} is stuck.`, meta: `${names(a.owners)} · Actions`, go: 'actions', d: a.due });
    });
    L.inbox.forEach(x => { if (!x.replied && diff(NOW, x.due) <= 1) out.push({ tone: x.due < NOW ? 'action' : 'attention', text: `${FORM[x.form].name} from ${P[x.pid] ? P[x.pid].name : 'a visitor'}: first reply ${x.due < NOW ? `was due ${fd(x.due)}` : dueLow(x.due)}.`, meta: `${who(x.owner)} · Website inbox`, go: 'inbox', d: x.due }); });
    L.pathway.forEach(c => { if (c.step === 'Introductory one-on-one' && !c.welcomed) { const d = add(c.offered, 3); out.push({ tone: d < NOW ? 'action' : 'attention', text: `${P[c.pid].name} offered to help. The one-on-one invite is ${dueLow(d)}.`, meta: `${who(c.poc)} · Leader pathway`, go: 'pathway', d }); } });
    L.deals.forEach(d => { if (d.stage === 'Asked' && d.answerBy && diff(NOW, d.answerBy) <= 7) out.push({ tone: 'attention', text: `${d.org}’s answer on the ${lc(pkgName(d.pkg))} package is due ${fd(d.answerBy)}.`, meta: `${who(d.owner)} · Sponsors`, go: 'sponsors', d: d.answerBy }); });
    shiftEvents().forEach(ev => { const g = shiftTotals(ev.id), n = diff(NOW, fillBy(ev)); if (g.filled < g.need && !(ev.shiftsOpen && ev.shiftsOpen > NOW) && n <= 10) out.push({ tone: n < 0 ? 'action' : 'attention', text: `${ev.name} shifts: ${g.filled} of ${g.need} filled, ${plural(diff(NOW, ev.date), 'day')} out.`, meta: 'Rob and Arturo · Volunteer shifts', go: 'shifts', arg: ev.id, d: fillBy(ev) }); });
    L.tellus.forEach(f => { if (f.status === 'New') out.push({ tone: 'attention', text: `New ${lc(f.kind)} through Tell us. Acknowledge by ${fd(add(f.on, 3))}.`, meta: `${who(f.owner)} · Feedback`, go: 'feedback', d: add(f.on, 3) }); });
    return out.sort((a, b) => TONE_ORDER[a.tone] - TONE_ORDER[b.tone] || a.d - b.d);
  }

  // ---------- Home ----------
  const longDate = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const PACE = Math.max(0, diff(new Date(YEAR, 0, 1), NOW) / 365);
  // A year target is met, on pace for the date, close to pace, or behind. Always shown with its label.
  const kstate = (f, pace) => f >= 1 ? ['met', 'Target met'] : NOW.getFullYear() < YEAR ? ['none', `${YEAR} target`] : f >= pace ? ['on', 'On pace'] : f >= pace * 0.8 ? ['close', 'Close'] : ['behind', 'Behind'];
  function vHome() {
    const m = measures(), att = attention();
    const gap = 100000 - m.rec - m.pled;
    const e = nextEvent(), g = e ? shiftTotals(e.id) : { need: 0, filled: 0 }, k1 = L.calls.find(c => c.id === 'k1');
    const days = e ? diff(NOW, e.date) : 0, plan5 = e && PJ['pj-' + e.id];
    const T = [
      ['Main events held', `${m.held} of 6`, m.held / 6, L.sample ? ['on', 'On schedule'] : kstate(m.held / 6, PACE), e ? `Next is ${e.name}, ${fd(e.date)}` : 'None on the calendar yet', 'calendar'],
      ['Events with a sponsor', `${m.sponsored} of 6`, m.sponsored / 6, kstate(m.sponsored / 6, PACE), L.sample ? 'The year-end ask is out' : 'Target 6 by year end', 'sponsors'],
      ['People with a profile', String(m.profiles), m.profiles / 250, kstate(m.profiles / 250, PACE), 'Target 250 by year end', 'people'],
      ['Introductions requested', String(m.intros), m.intros / 60, kstate(m.intros / 60, PACE), 'Target 60 by year end', 'map'],
      ['Ended in a meeting', pct(m.met, m.intros) + '%', m.met / (m.intros || 1) / 0.5, m.intros ? kstate(m.met / m.intros / 0.5, 1) : ['none', 'No requests yet'], 'Target: half of all requests', 'map'],
      ['Volunteers beyond the E-Board', String(m.active), m.active / 6, kstate(m.active / 6, PACE), 'Target 6 by year end', 'pathway'],
      ['Sponsorship committed', k$(m.rec + m.pled), (m.rec + m.pled) / 1e5, kstate((m.rec + m.pled) / 1e5, PACE), `${k$(m.rec)} received, of $100K`, 'sponsors'],
      ['“Not yet” who came back', `${m.back} of ${m.back + m.ny}`, m.back / Math.max(1, m.back + m.ny), ['none', 'No target'], m.ny ? `The other ${m.ny} each have a next task` : 'Nobody is at “not yet”', 'pathway'],
    ];
    const tiles = T.map(([l, v, f, [sk, sl], s, go]) => `<li class="kt"><span class="kt-l">${esc(l)}</span><span class="kt-v"><b>${esc(v)}</b><span class="kt-st st-${sk}">${esc(sl)}</span></span><span class="kbar st-${sk}"><i style="width:${(Math.max(0.03, Math.min(1, f)) * 100).toFixed(1)}%"></i></span><span class="kt-s">${esc(s)}</span><button type="button" data-go="${go}" aria-label="${esc(`${l}: ${v}, ${sl}. Open ${navTitle(go)}`)}"></button></li>`).join('');
    const met = [m.profiles >= 250 ? 'people' : '', m.intros >= 60 ? 'introductions' : ''].filter(Boolean);
    const started = L.people.length || L.EVENTS.some(x => x.date >= NOW) || L.intros.length || L.deals.length;
    const headline = !L.sample && !started ? 'Start with the people you know' : gap <= 0 ? 'Past the year’s sponsorship target' : !L.sample && !met.length ? `${k$(gap)} of the ${YEAR} sponsorship target still to land` : met.length ? `Past the year’s target on ${andList(met)}, with ${k$(gap)} of sponsorship still to land` : `On pace in most areas, with ${k$(gap)} of sponsorship still to land`;
    return `<section class="brief"><p class="kick"><span class="kdot" aria-hidden="true"></span>Briefing · ${esc(longDate(NOW))}</p>
      <h1>${esc(headline)}</h1>
      <p class="lede">${!e ? 'No event is on the calendar yet. ' : `${esc(e.name)} is ${days ? plural(days, 'day') + ' out' : 'today'}. ${g.need ? `${g.filled} of ${g.need} volunteer shifts are filled${L.sample ? `, the panel has ${k1.booked} of ${k1.need} speakers` : ''}. ` : 'It has no volunteer shifts yet. '}`}${att.length ? `${plural(att.length, 'item')} across the workspace ${att.length === 1 ? 'needs' : 'need'} a look.` : 'Nothing needs attention.'}</p></section>
    ${L.sample && st.intro ? `<aside class="note" aria-label="About this demo"><div><h2 class="h3">This is the LiTC workspace at full size, nine months into 2027</h2><p>One private site for the four of us: people, introductions, partners, venues, events and the plans behind them, fed by our public site and Luma. Its project timelines and connection map borrow from Amaru Motion. New, at the top, shows how information goes in, and View as switches to what a volunteer event lead would see.</p></div><div class="note-a"><button type="button" class="btn" data-go="add">How information gets in</button><button type="button" class="btn" data-go="projects">Open a project timeline</button><button type="button" class="btn" data-act="as-lead">View as an event lead</button><button type="button" class="lk" data-act="hide-intro">Hide this</button></div></aside>` : ''}
    ${!e ? `<section class="nm" aria-label="The next move"><div><p class="kick"><span class="kdot" aria-hidden="true"></span>The next move</p><h2>${L.people.length ? 'Put the next event on the calendar' : 'Bring in your contacts'}</h2><p>${L.people.length ? 'Shifts, budgets, talent calls and the plan all hang from the event.' : 'Import a Luma guest list or another spreadsheet, or add people one at a time.'}</p><div class="nm-a"><button type="button" class="btn ember" ${L.people.length ? 'data-act="new|event"' : 'data-go="add"'}>${L.people.length ? 'Add an event' : 'Import a spreadsheet'}</button><button type="button" class="btn" data-act="new|${L.people.length ? 'person' : 'event'}">${L.people.length ? 'Add a person' : 'Add an event'}</button></div></div></section>` : `<section class="nm" aria-label="The next move"><div><p class="kick"><span class="kdot" aria-hidden="true"></span>The next move</p><h2>${!g.need ? `Add volunteer shifts for ${esc(e.name)}` : g.filled < g.need ? `Fill the last ${plural(g.need - g.filled, 'shift')} for ${esc(e.name)}` : `${esc(e.name)} is fully staffed`}</h2><p>${g.need ? `${g.filled} of ${g.need} volunteer shifts are filled, and every shift should be filled by ${esc(fd(fillBy(e)))}, a week before the event. ` : ''}${esc(runBy(e))}.</p><div class="nm-a">${g.need ? `<button type="button" class="btn ember" data-go="shifts" data-arg="${e.id}">Staff the shifts</button>` : '<button type="button" class="btn ember" data-act="new|shift">Add a shift</button>'}${plan5 ? `<button type="button" class="btn" data-go="projects" data-arg="${plan5.id}">Open the timeline</button>` : ''}</div></div><div class="cd" aria-hidden="true"><b>${days}</b><span>${days === 1 ? 'day' : 'days'} to go</span></div></section>`}
    <h2 class="sr">Year one measures</h2><ul class="kpis">${tiles}</ul>
    ${L.projects.length ? homeProjects() : ''}
    <div class="two">
      <section><div class="sec-h"><h2>Needs attention</h2><span class="kick">${att.length} open</span></div><ol class="att">${att.slice(0, 8).map(a => `<li><span>${tone(a.tone)}</span><div><button type="button" class="lk strong" data-go="${a.go}"${a.arg ? ` data-arg="${a.arg}"` : ''}>${esc(a.text)}</button><span class="mut s">${esc(a.meta)}</span></div></li>`).join('') || '<li><span></span><p class="mut">Nothing needs attention.</p></li>'}</ol>${att.length > 8 ? `<p class="mut s">And ${att.length - 8} more across the workspace.</p>` : ''}</section>
      <section><div class="sec-h"><h2>Coming in</h2><button type="button" class="lk s" data-go="add">How information gets in</button></div><ul class="feed">${homeFeed().map(feedLi).join('') || '<li><span></span><p class="mut">Nothing new yet.</p></li>'}</ul></section>
    </div>
    ${e ? `<section class="nx">${nextUp()}</section>` : ''}
    <section><h2>What the numbers say</h2><div class="grid">${panels()}</div></section>`;
  }
  function homeFeed() {
    const out = [];
    L.inbox.slice().sort((a, b) => b.at - a.at).slice(0, 4).forEach(x => out.push({ ic: 'form', c: 'b', text: `${FORM[x.form].name}: ${P[x.pid] ? P[x.pid].name : 'a visitor'}`, meta: `Website form · ${who(x.owner)} follows up`, at: x.at, attr: P[x.pid] ? `data-open="person:${x.pid}"` : 'data-go="inbox"' }));
    if (L.sample) out.push({ ic: 'sync', c: 'g', text: `Luma: ${E.e5.rsvp} RSVPs for Growth night`, meta: 'Nightly sync of RSVPs and check-ins', at: new Date(2027, 8, 15, 2, 0), attr: 'data-go="calendar"' });
    L.pathway.filter(c => c.step === 'Introductory one-on-one' && !c.welcomed).forEach(c => out.push({ ic: 'pathway', c: 'e', text: `${P[c.pid].name} offered to volunteer`, meta: `Leader pathway · ${who(c.poc)} sends the one-on-one invite`, at: c.offered, attr: `data-open="cand:${c.pid}"` }));
    L.tellus.filter(f => f.status === 'New' && f.about !== 'An E-Board member').forEach(f => out.push({ ic: 'feedback', c: 'e', text: `New ${lc(f.kind)} through Tell us`, meta: `About ${lc(f.about)}`, at: f.on, attr: 'data-go="feedback"' }));
    return out.sort((a, b) => b.at - a.at).slice(0, 7).map(it => Object.assign(it, { when: whenTxt(it.at) }));
  }
  const feedLi = it => `<li><span class="fic ${it.c}" aria-hidden="true">${icon(it.ic)}</span><div><button type="button" class="lk" ${it.attr}>${esc(it.text)}</button><span class="s">${esc(it.meta)}</span></div><time>${esc(it.when)}</time></li>`;
  function nextUp() {
    const e = nextEvent(), pj = PJ['pj-' + e.id], g = shiftTotals(e.id), b = L.budgets[e.id], calls = L.calls.filter(c => c.event === e.id);
    const k1 = L.calls.find(c => c.id === 'k1'), k2 = L.calls.find(c => c.id === 'k2');
    const sp = L.deals.filter(d => d.event === e.id);
    return `<p class="kick"><span class="kdot" aria-hidden="true"></span>${e.kind === 'Main' ? 'Next main event' : 'Next event'}</p><h2>${esc(e.name)}</h2>
      <p class="big">${esc(fdw(e.date))}, ${esc(e.time)}, at ${V[e.venue] ? lk('venue', e.venue, V[e.venue].name) : esc(where(e))}</p>
      <p>${esc(runBy(e))}.</p>
      ${pj ? `<p class="nx-st">${toneBadge(plan(pj).tone, plan(pj).label)} <button type="button" class="lk" data-go="projects" data-arg="${pj.id}">Open the timeline</button></p>` : ''}
      <dl class="facts">
        <div><dt>RSVPs</dt><dd>${e.rsvp || 'None recorded'}</dd></div>
        <div><dt>Volunteer shifts</dt><dd>${g.need ? `${g.filled} of ${g.need} filled` : 'None yet'}</dd></div>
        ${L.sample ? `<div><dt>Panel</dt><dd>${k1.booked} of ${k1.need} booked</dd></div>
        <div><dt>Photographer</dt><dd>Call closes ${fd(k2.deadline)}</dd></div>` : calls.map(c => `<div><dt>${esc(c.tag)}</dt><dd>${c.booked} of ${c.need} booked</dd></div>`).join('')}
        <div><dt>Budget committed</dt><dd>${b && sum(b.planned) ? `${money(sum(b.actual))} of ${money(sum(b.planned))}` : 'No budget yet'}</dd></div>
        <div><dt>Sponsors</dt><dd>${sp.map(d => `${esc(d.org)}, ${lc(d.stage)}`).join('; ') || 'None yet'}</dd></div>
      </dl>`;
  }
  const panel = (title, line, body, go, goText) => `<section class="panel"><h3>${esc(title)}</h3><p class="mut s">${esc(line)}</p>${body}${go ? `<p class="more"><button type="button" class="lk s" data-go="${go}">${esc(goText)}</button></p>` : ''}</section>`;
  function panels() {
    const m = measures();
    const p1 = mainEvents().filter(e => e.guests.length).map(e => { const r = e.returning, n = e.guests.length; return row(e.name, sbar([[r / n, ''], [(n - r) / n, 'l2']]), `${r} back, ${n - r} new`); }).join('');
    const guests = L.people.filter(p => p.ci > 0);
    const bk = [['1 event', p => p.ci === 1], ['2 events', p => p.ci === 2], ['3 or 4', p => p.ci >= 3 && p.ci <= 4], ['5 or more', p => p.ci >= 5]].map(([l, f]) => [l, guests.filter(f).length]);
    const bmax = Math.max(...bk.map(x => x[1]));
    const p2 = bk.map(([l, n]) => row(l, bar(n / bmax), plural(n, 'person', 'people'))).join('') + `<p class="s mut">${(sum(guests.map(p => p.ci)) / (guests.length || 1)).toFixed(1)} check-ins per guest on average, counting 2026.</p>`;
    const sN = PW.map(x => [x.n ? `${x.n}. ${x.col}` : x.col, L.pathway.filter(c => c.step === x.step).length]);
    const smax = Math.max(...sN.map(x => x[1]));
    const p3 = sN.map(([s, n]) => row(s, bar(n / smax), plural(n, 'person', 'people'))).join('');
    const rep = L.inbox.filter(x => x.replied);
    const hrs = rep.map(x => (x.replied - x.at) / 36e5);
    const byForm = L.FORMS.map(f => [f.name, rep.filter(x => x.form === f.id).map(x => (x.replied - x.at) / 36e5)]).filter(x => x[1].length);
    const p4 = `<p class="kpi">${hrs.length ? `<b>${Math.round(median(hrs))} hours</b> median first reply, ${pct(hrs.filter(h => h <= 72).length, hrs.length)}% within 3 days` : 'No replies logged yet.'}</p>` + byForm.map(([n, h]) => row(n, bar(median(h) / 96), `${Math.round(median(h))} hours`)).join('');
    const I = L.intros, up = I.filter(i => i.dir === 'Up').length;
    const reach = [['Asked', I.length], ['Offered', I.filter(i => ['Offered', 'Introduced', 'Met'].includes(i.stage)).length], ['Introduced', I.filter(i => ['Introduced', 'Met'].includes(i.stage)).length], ['Met', m.met]];
    const p5 = row('Up or across', sbar([[up / I.length, ''], [(I.length - up) / I.length, 'l2']]), `${up} up, ${I.length - up} across`) + reach.map(([l, n]) => row(l, bar(n / I.length), String(n))).join('');
    const p6 = sbar([[m.rec / 1e5, ''], [m.pled / 1e5, 'l2'], [m.asked / 1e5, 'l3']], 'lg') + `<p class="s">${k$(m.rec)} received, ${k$(m.pled)} pledged and ${k$(m.asked)} asked and waiting on an answer.</p>`;
    const openA = L.actions.filter(a => a.status === 'Open');
    const ownersRows = L.BOARD.map(b => [b.first, openA.filter(a => a.owners.includes(b.id))]).concat([['Leads', openA.filter(a => a.owners.some(o => !B[o]))]]);
    const amax = Math.max(1, ...ownersRows.map(r => r[1].length));
    const p7 = ownersRows.map(([n, list]) => { const od = list.filter(a => a.due < NOW).length; return row(n, sbar([[od / amax, ''], [(list.length - od) / amax, 'l2']]), `${list.length} open, ${od} late`); }).join('');
    const hmax = 40;
    const p8 = L.hours.map(h => `<div class="hm"><span class="s">${esc(B[h.id].first)}</span><div class="hcols" role="img" aria-label="${esc(B[h.id].first)}: ${h.h.join(', ')} hours, January to August">${h.h.map((x, i) => `<i style="height:${(x / hmax * 100).toFixed(0)}%" title="${L.MONTHS[i]}: ${x} hours"></i>`).join('')}<span class="ceil" style="bottom:${(30 / hmax * 100).toFixed(0)}%"></span></div></div>`).join('') + `<p class="s mut">January to August. The dashed line is an example ceiling of 30 hours a month; the real one is ours to set.</p>`;
    return [
      panel('Returning guests', 'Guests at each main event who had been before.', p1, 'calendar', 'Open the calendar'),
      panel('Check-ins per person', 'How often the same people come back.', p2, 'people', 'Open People'),
      panel('Volunteers by pathway step', 'Who is moving toward a lead role, and who is waiting on us.', p3, 'pathway', 'Open the leader pathway'),
      panel('Time to first reply', 'From a website form to our first reply.', p4, 'inbox', 'Open the website inbox'),
      panel('Introductions, across and up', 'This year’s asks and how far each got.', p5, 'map', 'Open Connections'),
      panel('Sponsorship against $100K', 'Pledged is not received, so we track both.', p6, 'sponsors', 'Open Sponsors'),
      panel('Open actions per owner', 'From the Sunday meetings, so the load stays even.', p7, 'actions', 'Open Actions'),
      ...(L.hours.length ? [panel('Hours a month per E-Board member', 'Self-reported at the Sunday check-in.', p8, 'why', 'Why we track hours')] : []),
    ].join('');
  }

  // ---------- Storyboard view (Trello-style lists and cards) ----------
  const KBL = { building: ['Building', 'blue'], capital: ['Capital', 'green'], community: ['Community', 'yellow'], story: ['Story', 'red'], follow: ['Needs follow-up', 'orange'], intro: ['Open to intros', 'purple'], project: ['Project', 'blue'], event: ['Event', 'green'], pv: ['Partners and venues', 'purple'], comms: ['Comms and feedback', 'yellow'], stuck: ['Stuck', 'red'] };
  const KBI = {
    plus: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    dots: '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    lines: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h9"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>',
    star: on => `<svg class="ico" viewBox="0 0 24 24" fill="${on ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 3.8 2.4 5 5.4.7-4 3.7 1 5.3L12 15.9l-4.8 2.6 1-5.3-4-3.7 5.4-.7Z"/></svg>`,
  };
  let kbDrag = '', kbPhEl = null;
  const kbIso = d => d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';
  const kbIni = k => B[k] ? B[k].name.split(' ').map(w => w[0]).join('') : String(who(k) || '').split(' ').map(w => w[0]).join('').slice(0, 2);
  const kbOwn = k => { const i = L.BOARD.findIndex(b => b.id === k); return i < 0 ? 5 : i + 1; };
  const kbCur = () => cur === 'actions' ? st.actionboard : st.organizer;
  const kbOf = id => [st.organizer, st.actionboard].find(b => b.cards && b.cards[id]);
  const kbShown = () => cur === 'board' || (cur === 'actions' && st.actions.view === 'storyboard');
  function kbRender(opt) {
    const sc = $('.tb-lists'), x = sc ? sc.scrollLeft : 0, top = [...document.querySelectorAll('.kb-cards')].map(el=>el.scrollTop);
    render(Object.assign({ keepScroll: true }, opt || {}));
    const n = $('.tb-lists'); if (n) n.scrollLeft = x; document.querySelectorAll('.kb-cards').forEach((el,j)=>el.scrollTop=top[j]||0);
  }
  // Participation (e.g. Volunteer) is distinct from outreach. One board card per person.
  function kbInit() {
    const s = st.organizer, initial=!st.organizer.lists;
    if (!s.lists) s.lists=['New contacts','Reaching out','In touch','Close circle'].map((title,i)=>({id:'l'+(i+1),title,ids:[]}));
    const known = new Set();
    for(const l of s.lists) l.ids = l.ids.filter(id=>{
      if (!P[id] || known.has(id)) return false;
      known.add(id); return true;
    });
    for(const id in s.cards) if(!P[id]) delete s.cards[id];
    for(const p of L.people) {
      if(!known.has(p.id)) {
        const rank = {Contact:1,Attendee:2,Regular:3,Volunteer:4,Lead:4}[p.stage] || 1;
        const group = s.lists.find(l=>l.id===(p.initialLane || 'l'+rank)) || s.lists[0];
        if(!initial) group.ids.unshift(p.id);
        else group.ids.push(p.id);
        s.cards[p.id]||={id:p.id,pid:p.id,labels:[p.bring,p.intro?'intro':''].filter(Boolean),note:'',due:null,done:false};
      }
      Object.assign(s.cards[p.id]||={id:p.id,pid:p.id,labels:[],note:'',due:null,done:false},{title:p.name,owner:p.owner,ci:p.ci,stage:p.stage,sub:p.org || p.email});
    }
  }
  const lanes = () => { kbInit(); return st.organizer.lists.map(l=>[l.id,l.title]); };
  const laneFor = id => st.organizer.lists.find(l=>l.ids.includes(id));
  const personCard = c => {
    const p=P[c.pid], planned=personalActions(p.id), due=c.due ? fd(c.due) : '', count=related(c.pid).length;
    return `<article class="kb-card" tabindex="0" draggable="true" data-id="${p.id}" data-act="kbopen|${p.id}" aria-label="Open ${esc(p.name)}">
      ${personName(p)}<div class="tags">${c.labels.map(k=>KBL[k]?`<span class="kb-l kl-${KBL[k][1]}">${esc(KBL[k][0])}</span>`:'').join('')}</div>
      <div class="card-foot">${due?`<button class="kb-b kb-due ${c.done?'done':c.due<NOW?'late':''}" data-act="kbdone|${p.id}" aria-pressed="${c.done}">${icon(c.done?'actions':'calendar')}${due}</button>`:''}
      ${planned.length?`<button class="kb-b" data-open="person:${p.id}" title="${esc(planned[0].text)}">${icon('calendar')} ${fd(planned[0].due)}</button>`:''}${c.note?KBI.lines:''}<button class="map-jump"  title="View network" data-act="mapfocus|${p.id}">${icon('map')} ${count||'Map'}</button>
      <span class="card-owner">${esc(who(c.owner))}</span></div></article>`;
  };

  // Actions: a list can carry a status, so moving a card writes back to the same action the table shows.
  function kbSet(c, status) { c.status = status; c.done = status === 'Done'; c.labels = c.labels.filter(k => k !== 'stuck'); if (status === 'Stuck') c.labels.push('stuck'); }
  function kbPush(s, c) {
    if (s.kind === 'people' && c && P[c.pid]) {
      const p = P[c.pid];
      if(p.owner!==c.owner)(p.edits ||= []).unshift({date:NOW,note:'Owner · '+who(p.owner)+' → '+who(c.owner)});
      p.owner = c.owner;
      if (p.name !== c.title) { p.name = c.title; const [first,...last] = p.name.split(/\s+/); p.first = first; p.last = last.join(' '); }
    }
    if (s.kind !== 'actions' || !c || !c.aid) return;
    const a = L.actions.find(x => x.id === c.aid); if (!a) return;
    a.text = c.title; a.owners = [c.owner]; if (c.due) a.due = c.due;
    a.status = c.status; a.done = c.status === 'Done' ? (a.done || NOW) : null;
  }
  function kbMove(s, id, lid, before) {
    const to = s.lists.find(l => l.id === lid); if (!to) return null;
    const from = s.lists.find(l => l.ids.includes(id)), fi = from ? from.ids.indexOf(id) : -1, c = s.cards[id], prev = c && c.status, pl = c && c.labels.slice();
    if (from) from.ids.splice(fi, 1);
    let change;
    if(s.kind==='people' && P[id] && from && from!==to){
      change={date:NOW,note:'Outreach · '+from.title+' → '+to.title};
      (P[id].edits ||= []).unshift(change);
    }
    const at = before ? to.ids.indexOf(before) : -1;
    if (at >= 0) to.ids.splice(at, 0, id); else to.ids.push(id);
    if (c && to.status && to.status !== c.status) { kbSet(c, to.status); kbPush(s, c); }
    return () => {
      const t = s.lists.find(l => l.id === lid); if (t) { const i = t.ids.indexOf(id); if (i >= 0) t.ids.splice(i, 1); }
      if(change&&P[id])P[id].edits=P[id].edits.filter(x=>x!==change);
      if (from) from.ids.splice(Math.min(fi, from.ids.length), 0, id);
      if (c && prev && c.status !== prev) { kbSet(c, prev); c.labels = pl; kbPush(s, c); }
    };
  }
  // Completing an action moves it to the Done list (and back); the table sees the same status.
  function kbStatus(s, c, status) {
    const cl = s.lists.find(l => l.ids.includes(c.id)); kbSet(c, status); kbPush(s, c);
    if (cl && cl.status !== status) { const to = kbPick(s, c); if (to && to !== cl) { cl.ids.splice(cl.ids.indexOf(c.id), 1); to.ids.unshift(c.id); } }
  }
  const kbSoon = () => add(NOW, 7);
  const kbPick = (s, c) => s.lists.find(l => l.status === c.status && (c.status !== 'Open' || !!l.week === (c.due <= kbSoon()))) || s.lists.find(l => l.status === c.status);
  const kbRefName = r => isOrg(r)&&record(r)?record(r).name:P[r] ? P[r].name : PJ[r] ? PJ[r].name : E[r] ? E[r].name : ({ partners: 'Partners', feedback: 'Feedback', venues: 'Venues', comms: 'Communications', hours: 'Hours', inbox: 'Website inbox' }[r] || '');
  const kbKind = r => P[r] ? 'follow' : PJ[r] ? 'project' : E[r] ? 'event' : r === 'partners' || r === 'venues' ? 'pv' : r ? 'comms' : '';
  const kbMake = a => ({ id: 'x' + a.id, aid: a.id, title: a.text, sub: kbRefName(a.ref), labels: [kbKind(a.ref), a.status === 'Stuck' ? 'stuck' : ''].filter(Boolean), due: a.due, done: a.status === 'Done', status: a.status, ref: a.ref, note: `Raised ${a.source || 'Sunday, ' + fd(a.raised)}.`, owner: a.owners[0], ci: 0, stage: '', intros: 0, pid: '' });
  function kbInitActions() {
    const s = st.actionboard; if (s.lists) return;
    const soon = kbSoon(), open = L.actions.filter(a => a.status === 'Open').sort((a, b) => a.due - b.due);
    const part = [
      ['This week', 'Open', true, open.filter(a => a.due <= soon)],
      ['Later', 'Open', false, open.filter(a => a.due > soon)],
      ['Stuck', 'Stuck', false, L.actions.filter(a => a.status === 'Stuck').sort((a, b) => a.due - b.due)],
      ['Done', 'Done', false, L.actions.filter(a => a.status === 'Done').sort((a, b) => (b.done || b.due) - (a.done || a.due))],
    ];
    s.cards = {};
    s.lists = part.map(([title, status, week, as], i) => ({ id: 'al' + (i + 1), title, status, week, ids: as.map(a => { const c = kbMake(a); s.cards[c.id] = c; return c.id; }) }));
  }
  // The table can change an action too (Mark done, Add an action), so the board catches up each time it is drawn.
  function kbSyncActions() {
    const s = st.actionboard; if (!s.lists) return;
    const by = {}; L.actions.forEach(a => { by[a.id] = a; });
    Object.values(s.cards).forEach(c => {
      const a = by[c.aid], cl = s.lists.find(l => l.ids.includes(c.id));
      if (!a) { if (cl) cl.ids.splice(cl.ids.indexOf(c.id), 1); delete s.cards[c.id]; return; }
      if (a.status === 'Dropped' || !cl || a.status === c.status) return;
      kbSet(c, a.status); const to = kbPick(s, c);
      if (to && to !== cl) { cl.ids.splice(cl.ids.indexOf(c.id), 1); to.ids.unshift(c.id); }
    });
    L.actions.forEach(a => {
      if (a.status === 'Dropped' || s.cards['x' + a.id]) return;
      const c = kbMake(a); s.cards[c.id] = c; const to = kbPick(s, c); if (to) to.ids.unshift(c.id);
    });
  }
  function kbNew(s, l, t) {
    if (s.kind === 'actions') {
      const status = l.status || 'Open', a = { id: L.newId('a'), text: t, owners: ['rob'], raised: NOW, due: add(NOW, l.week ? 6 : status === 'Open' ? 14 : 7), status, ref: '', done: status === 'Done' ? NOW : null };
      L.actions.unshift(a); const c = kbMake(a); c.note = 'Raised on the board. Owner and date set to start; change them on the card.'; s.cards[c.id] = c; l.ids.push(c.id); return;
    }
    const id = L.newId('k'); s.cards[id] = { id, pid: '', title: t, sub: '', labels: [], due: null, done: false, note: '', owner: 'rob', ci: 0, stage: '', intros: 0 }; l.ids.push(id);
  }
  const kbCard = c => {
    const n = c.due ? diff(NOW, c.due) : 0;
    const tone = !c.due ? '' : c.done ? 'done' : n < 0 ? 'late' : n <= 2 ? 'soon' : '';
    const word = tone === 'done' ? 'Complete' : tone === 'late' ? 'Overdue' : tone === 'soon' ? 'Due soon' : '';
    const due = c.due ? `<button type="button" class="kb-b kb-due ${tone}" data-act="kbdone|${c.id}" aria-pressed="${c.done}" aria-label="Due ${esc(fd(c.due))}${word ? ', ' + word : ''}. Press to mark ${c.done ? 'not complete' : 'complete'}.">${icon(c.done ? 'actions' : 'shifts')}${esc(fd(c.due))}</button>` : '';
    const note = c.note ? `<span class="kb-b" title="Has notes">${KBI.lines}<span class="sr">Has notes</span></span>` : '';
    const chk = c.stage ? `<span class="kb-b kb-chk${c.ci >= 3 ? ' done' : ''}" title="Check-ins toward Regular">${icon('actions')}${Math.min(c.ci, 3)}/3<span class="sr"> check-ins toward Regular</span></span>` : '';
    const intro = c.intros ? `<span class="kb-b" title="Introductions">${icon('map')}${c.intros}<span class="sr"> ${c.intros === 1 ? 'introduction' : 'introductions'}</span></span>` : '';
    const lbl = c.labels.length ? `<div class="kb-ls">${c.labels.map(k => KBL[k] ? `<span class="kb-l kl-${KBL[k][1]}">${esc(KBL[k][0])}</span>` : '').join('')}</div>` : '';
    return `<article class="kb-card" draggable="true" tabindex="0" data-id="${c.id}" data-act="kbopen|${c.id}" aria-label="${esc(c.title)}. Open card.">${lbl}<span class="kb-ti">${esc(c.title)}</span>${c.sub ? `<span class="kb-su">${esc(c.sub)}</span>` : ''}<div class="kb-bs">${due}${note}${chk}${intro}<span class="kb-av a${kbOwn(c.owner)}" role="img" aria-label="Owner: ${esc(who(c.owner))}">${esc(kbIni(c.owner))}</span></div></article>`;
  };
  const kbSwitch = (v = 'people') => `<div class="pv"><div class="segs" role="group" aria-label="${v === 'actions' ? 'Actions' : 'People'} view"><button type="button" class="seg2" data-f="${v}|view|table" aria-pressed="${st[v].view !== 'storyboard'}">Table view</button><button type="button" class="seg2" data-f="${v}|view|storyboard" aria-pressed="${st[v].view === 'storyboard'}">Storyboard view</button></div></div>`;
  function kbBoard(s, o) {
    const q = s.q.trim().toLowerCase();
    const lists = s.lists.map(l => {
      const contacts = s.kind === 'people';
      const cards = l.ids.map(id => s.cards[id]).filter(c => c && (contacts ? personMatch(P[c.pid], l.id) : !q || (c.title + ' ' + c.sub).toLowerCase().includes(q)));
      const head = s.renaming === l.id
        ? `<form class="kb-rn" data-kbrename="${l.id}"><label class="sr" for="kb-rn">List name</label><input id="kb-rn" name="t" value="${esc(l.title)}" autocomplete="off"></form>`
        : `<h3 class="kb-lt">${esc(l.title)} <span class="board-count">${cards.length}</span></h3>`;
      const menu = s.menu === l.id ? `<div class="kb-menu" role="group" aria-label="List actions"><button type="button" data-act="kbrename|${l.id}">Rename list</button><button type="button" data-act="kbarchive|${l.id}">Archive this list</button></div>` : '';
      const comp = s.adding === l.id
        ? `<form class="kb-comp" data-kbadd="${l.id}"><label class="sr" for="kb-ta">Card name</label><textarea id="kb-ta" name="t" rows="3" placeholder="Enter a name for this card…"></textarea><div class="kb-cb"><button type="submit" class="btn sm ember">Add card</button><button type="button" class="btn sm" data-act="kbcancel">Cancel</button></div></form>`
        : `<button type="button" class="kb-add" data-act="kbadd|${l.id}">${KBI.plus}Add another card</button>`;
      return `<section class="kb-list" data-lid="${l.id}" aria-label="${esc(l.title)}"><div class="kb-lh">${head}<span class="kb-mw"><button type="button" class="kb-ib" data-act="kbmenu|${l.id}" aria-label="Actions for ${esc(l.title)}" aria-expanded="${s.menu === l.id}">${KBI.dots}</button>${menu}</span></div><div class="kb-cards">${cards.map(contacts ? personCard : kbCard).join('')}</div>${contacts ? '<button type="button" class="kb-add" data-act="new|person|' + l.id + '">' + KBI.plus + 'Add person</button>' : comp}</section>`;
    }).join('');
    const addList = s.addingList
      ? `<form class="kb-newl" data-kbaddlist><label class="sr" for="kb-nl">List name</label><input id="kb-nl" name="t" placeholder="Enter list name…" autocomplete="off"><div class="kb-cb"><button type="submit" class="btn sm ember">Add list</button><button type="button" class="btn sm" data-act="kbcancel">Cancel</button></div></form>`
      : `<button type="button" class="kb-addl" data-act="kbaddlist">${KBI.plus}Add another list</button>`;
    return `<div class="tb">
      <div class="tb-bar"${s.kind === 'people' ? ' hidden' : ''}>
        <h2>${esc(o.title)}</h2>
        <button type="button" class="kb-star" data-act="kbstar" aria-pressed="${s.star}" aria-label="Star this board">${KBI.star(s.star)}</button>
        <span class="kb-chip">Latinos in Tech Collective<b>LiTC</b></span>
        <span class="kb-chip">${icon('people')}Workspace visible</span>
        <span class="avs" role="img" aria-label="E-Board: Rob Cecil, Maria Chiang, Brian Madrigal and Arturo Natella"><span class="av a1">RC</span><span class="av a2">MC</span><span class="av a3">BM</span><span class="av a4">AN</span></span>
        <label class="kb-find"><span class="sr">Filter cards</span>${KBI.search}<input id="kb-q" type="search" placeholder="Filter cards" value="${esc(s.q)}" autocomplete="off"></label>
      </div>
      <div class="tb-lists" role="region" aria-label="${o.region}" tabindex="0">${lists}${addList}</div>
    </div>
    <p class="mut s kb-note">${o.note}</p>`;
  }
  function vStoryboard() { return kbBoard(st.organizer, {title:'Contact board',region:'Contacts by relationship stage',note:'Drag a card to move it, or open it to change the stage, owner, notes or follow-up date.'}); }
  function vActionBoard() { kbInitActions(); kbSyncActions(); return kbBoard(st.actionboard, { title: 'Sunday actions', region: 'Lists of actions', note: 'Drag a card to another list, or tick its date to finish it. Moving a card to Stuck or Done changes the action in Table view too. Dropped actions stay in Table view only.' }); }
  function kbCardBack(id) {
    const s = kbOf(id), c = s && s.cards[id]; if (!c) return '';
    const A = s.kind === 'actions', l = s.lists.find(x => x.ids.includes(id));
    const opt = (list, val) => list.map(([v, t]) => `<option value="${esc(v)}"${String(val) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('');
    const lbls = s.palette.map(k => `<button type="button" class="kb-l kl-${KBL[k][1]} kbd-l" data-act="kblabel|${id}|${k}" aria-pressed="${c.labels.includes(k)}">${esc(KBL[k][0])}</button>`).join('');
    const owners = L.BOARD.map(b => [b.id, b.first]).concat(A && !B[c.owner] ? [[c.owner, who(c.owner)]] : []);
    const lead = A ? `<p class="kick">Action card</p><h2>${esc(c.title)}</h2><p class="mut s">In list <b>${esc(l ? l.title : 'No list')}</b> · ${esc(c.status)}. ${esc(c.note)}</p>`
      : `<p class="kick">Contact card</p><h2>${esc(c.title)}</h2><p class="mut s">In list <b>${esc(l ? l.title : '')}</b>${c.stage ? ` · ${esc(c.stage)} in the People data · ${esc(plural(Math.min(c.ci, 3), 'check-in'))} of 3 toward Regular` : ''}</p>`;
    return lead + (c.pid ? `<div class="person-tools">${mapLink(c.pid)}<button class="btn sm" data-open="person:${c.pid}">Open profile</button><button class="btn sm" data-open="relate:${c.pid}">Log activity</button></div>${pendingHTML(P[c.pid])}` : '') + `
      <div class="kbd">
        <div class="fi"><label for="kbd-t">${A ? 'Action' : 'Name'}</label><input id="kbd-t" data-kbset="title|${id}" value="${esc(c.title)}" autocomplete="off"></div>
        <div class="fi"><label for="kbd-list">List</label><select id="kbd-list" data-kbset="list|${id}">${opt(s.lists.map(x => [x.id, x.title]), l ? l.id : '')}</select></div>
        <div><span class="kbd-lab" id="kbd-ll">Labels</span><div class="kbd-lbls" role="group" aria-labelledby="kbd-ll">${lbls}</div></div>
        <div class="kbd-row"><div class="fi"><label for="kbd-due">Due</label><input id="kbd-due" type="date" data-kbset="due|${id}" value="${kbIso(c.due)}"${A ? ' required' : ''}></div><label class="kbd-ck"><input type="checkbox" data-kbset="done|${id}"${c.done ? ' checked' : ''}>Mark complete</label></div>
        <div class="fi"><label for="kbd-o">Owner</label><select id="kbd-o" data-kbset="owner|${id}">${opt(owners, c.owner)}</select></div>
        ${A && c.ref ? `<div><span class="kbd-lab">For</span><p class="s">${refLabel(c.ref)}</p></div>` : ''}
        <div class="fi"><label for="kbd-n">Notes</label><textarea id="kbd-n" rows="4" data-kbset="note|${id}">${esc(c.note)}</textarea></div>
        <div class="kbd-act">${c.pid ? `<button type="button" class="btn sm" data-open="person:${c.pid}">Open full profile</button>` : ''}${A ? '<button type="button" class="btn sm" data-act="kbremove|' + c.id + '">Drop action</button>' : ''}</div>
      </div>`;
  }

  // Relationship map. All paths resolve to the same people, organizations and
  // introduction records used by the directory, board and introduction log.
  Object.assign(ICP, {
    playCloud:'<path d="M6 4l13 8-13 8z" fill="currentColor"/>',
    pauseCloud:'<path d="M8 5v14m8-14v14" stroke-width="3.2"/>',
    board:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m6-16v16"/>',
    directory:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5"/>',
    map:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M10 7.3 6 15m8-7.7 4 7.7M8 18h8"/>',
    org:'<path d="M2 21h20M5 21V4a1 1 0 0 1 1-1h10v18m0-13h4v13M9 7h3m-3 4h3m-3 4h3m-2 6v-3"/>',
    find:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
    expand:'<path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/>',
    shrink:'<path d="M4 9h5V4m11 5h-5V4M4 15h5v5m11-5h-5v5"/>',
    target:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m10 7h-3m-7 10v-3M2 12h3"/>',
    fork:'<circle cx="5" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="12" r="2.5"/><path d="M7.5 5C13 5 10 12 16.5 12M7.5 19c5.5 0 2.5-7 9-7"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>', back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
    cross:'<path d="M6 6l12 12M18 6 6 18"/>', minus:'<path d="M5 12h14"/>',
    log:'<path d="M3 12a9 9 0 1 1 3 6.7M3 5v7h6m3-5v5l3 2"/>'
  });
  const normalize=v=>String(v||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

  ICP.pin='<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>';
  const netRoles={board:'E-Board',person:'Contact',leader:'Group leader',decision:'Decision maker',org:'Organization'};

  const hub={id:'hub',name:'Latinos in Tech Collective'};
  // Organization names on profiles need not have a partner record.
  const affiliationNodes = new Map();
  // An organization known only from people's profiles has no record of its own until someone edits it, so its
  // id comes from its name and is the same in every browser.
  const affId = key => { let a = 5381, b = 52711; for (const c of key) { const n = c.codePointAt(0); a = Math.imul(a, 33) ^ n; b = Math.imul(b, 31) + n | 0; } return 'aff' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
  function affiliations() {
    const names = new Set(L.orgs.map(o=>normalize(o.name)));
    const extra=[];
    for (const p of L.people) {
      const key=normalize(p.org);
      if(!key || ['between roles','self-employed'].includes(key)||names.has(key))continue;
      names.add(key);
      if(!affiliationNodes.has(key)) affiliationNodes.set(key,{id:affId(key),key,name:p.org,type:'Listed on profiles'});
      extra.push(affiliationNodes.get(key));
    }
    for(const entry of companyLog){
      if(!entry.company||names.has(entry.company)||!affiliationNodes.has(entry.company))continue;
      names.add(entry.company);extra.push(affiliationNodes.get(entry.company));
    }
    return L.orgs.concat(extra);
  }
  const record=id=>id==='hub'?hub:B[id]||P[id]||O[id]||[...affiliationNodes.values()].find(o=>o.id===id);
  const isOrg=id=>!!O[id]||!!id?.startsWith('aff');
  const kind=id=>id==='hub'?'hub':isOrg(id)?'org':B[id]?'board':P[id]?.tier===3?'decision':P[id]?.tier===2?'leader':'person';
  const related=id=>L.intros.filter(i=>[i.to,i.from,i.via].includes(id));
  const connected=i=>i.stage==='Introduced'||i.stage==='Met';
  const openIntro=i=>['Asked','Offered'].includes(i.stage);
  const distinct=a=>[...new Set(a)];
  const paths=id=>distinct(L.intros.filter(i=>i.to===id && connected(i)).map(i=>i.via));
  const sharedIds=()=>distinct(L.intros.filter(connected).map(i=>i.to)).filter(id=>paths(id).length>1).sort((a,b)=>paths(b).length-paths(a).length);
  const orgMembers=o=>L.people.filter(p=>p.id===o.contact || normalize(p.org)===normalize(o.name)).sort((a,b)=>Number(b.id===o.contact)-Number(a.id===o.contact)||related(b.id).length-related(a.id).length);
  const orgsFor=p=>affiliations().filter(o=>p.id===o.contact || normalize(p.org)===normalize(o.name));
  const initials=id=>record(id).name.trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const avatar=id=>`<span class="net-av n-${kind(id)}" aria-hidden="true">${isOrg(id)?icon('org'):esc(initials(id))}</span>`;
  const mapLink=id=>`<button class="btn sm map-jump" data-act="mapfocus|${id}">${icon('map')}${cur==='map'&&net.focus===id?'Network map':'View on map'}</button>`;
  const netBtn=(key,ic,title,label='')=>`<button class="n-btn" data-net="${key}" title="${esc(title)}" aria-label="${esc(title)}">${icon(ic)}${label}</button>`;
  function crmHeader(title) {
    const mapping=cur==='map';
    return `<header class="crm-head"><h1>${esc(title)}</h1>
      <nav aria-label="People views">${[['people','directory','Directory'],['board','board','Board'],['map','map','Network map']].map(([v,ic,t])=>`<a href="#${v}"${cur===v?' aria-current="page"':''}>${icon(ic)}${t}</a>`).join('')}</nav>
      <button class="btn sm ember" data-act="new|${mapping?'intro':'person'}">${icon('plus')}${mapping?'Log introduction':'Add person'}</button></header>`;
  }

  const netItem=(id,sub)=>`<button class="net-item" data-nid="${id}">${avatar(id)}<span><b>${esc(record(id).name)}</b><small>${esc(sub||netRoles[kind(id)])}</small></span>${icon('arrow')}</button>`;

  // The trail is reversible. Only the active branch is spread out at full
  // detail so maps stay readable even for organizations with many contacts.

  // A person's path through a connector and their own activity with LiTC
  // are different facts. Derive the latter from the same records as History.
  function tieToCollective(id){
    const r=record(id),org=isOrg(id),facts=[];
    if(B[id])return {known:true,label:'E-Board · '+boardTitle(id),detail:'E-Board · '+boardTitle(id)};
    const hasDate=d=>d&&d<add(NOW,1);
    const key=org?normalize(r.name):'';
    const contacts=(org?companyLog.filter(t=>t.company===key):r.activity||[])
      .filter(t=>hasDate(t.date)).sort((a,b)=>b.date-a.date);
    const last=contacts[0];
    if(!org){
      const shifts=L.pastRoles.filter(t=>t.people.includes(id)&&!t.noShow.includes(id)&&hasDate(E[t.event]?.date));
      const n=(r.y2026||0)+(r.checkins||[]).filter(k=>hasDate(E[k]?.date)).length;
      if(r.lead)facts.push('Community lead');
      if(shifts.length||r.vol)facts.push('Volunteer');
      if(n)facts.push(plural(n,'check-in'));
      if(!last&&L.inbox.some(i=>i.pid===id&&hasDate(i.at)))facts.push('Website form');
      else if(!last&&r.formOnly&&hasDate(r.joined))facts.push('Intake form');
    }else{
      if(L.deals.some(d=>normalize(d.org)===key&&(hasDate(d.pledged)||hasDate(d.received))))facts.push('Sponsor');
      if(!last&&hasDate(r.askedOn))facts.push('Outreach · '+fd(r.askedOn));
      if(!last&&hasDate(r.consentOn))facts.push('Listing permission');
    }
    if(last)facts.push(last.type+' · '+fd(last.date));
    const known=facts.length>0;
    const label=known?facts.slice(0,facts[0]==='Volunteer'&&facts[1]?.includes('check-in')?2:1).join(' · '):'No direct activity logged';
    const detail=known?facts.join(' · '):'No direct activity logged with LiTC';
    return {known,label,detail};
  }
  function connectionKey(id){
    const name=record(id).name,label=isOrg(id)?name:name.split(' ')[0];
    return `<div class="connection-key" role="group" aria-label="Show connection lines">
      ${[['both','Both','Show both sets of connections'],['collective','LiTC','Show documented activity with LiTC'],['subject',label,'Show connections to '+name]].map(([v,t,tip])=>`<button type="button" title="${esc(tip)}" aria-label="${esc(tip)}" aria-pressed="${net.layer===v}" data-net="layer" data-value="${v}"><span>${esc(t)}</span></button>`).join('')}
    </div>`;
  }
  function tieLabel(n){
    if(!n.tie)return '';
    const {known,label}=n.tie;
    return `<span class="tie-fact ${known?'':'unknown'}">${known?'LiTC · '+esc(label):'No direct LiTC activity logged'}</span>`;
  }


  function branchHeader(id){
    const org=isOrg(id),person=!!P[id],r=record(id);
    const items=net.trail.map((item,k)=>`<button data-net="path" data-index="${k}">${esc(item.focus?record(item.focus)?.name||'LiTC':'LiTC')}</button>${icon('arrow')}`).join('');
    return `<div class="branch-line">
      ${netBtn('back','back','Collapse this branch','Back')}
      <div class="branch-path" aria-label="Open branches">${items}<strong>${esc(r.name)}</strong></div>
      ${connectionKey(id)}
      ${org||person?`<button class="btn sm" data-open="${org?'org':'person'}:${id}">${org?'Company record':'Profile'}</button><button class="btn sm ember" data-act="history|${id}">${icon('log')} History</button>`:`<button class="btn sm" data-act="new|intro|||${id}">Log introduction</button><button class="btn sm ember" data-act="history|${id}">${icon('log')} History</button>`}
    </div>`;
  }
  function branchRows(id){
    const r=record(id);
    if(isOrg(id))return orgMembers(r).filter(p=>!net.city||p.city===net.city).sort((a,b)=>Number(b.id===r.contact)-Number(a.id===r.contact)||byName(a,b)).map(p=>({
      pid:p.id,relation:p.id===r.contact?'Main contact':'Contact',detail:pro(p),meta:cityOf(p),kind:'member'
    }));
    const rows=new Map();
    const include=(pid,relation,kind,detail,meta,i)=>{
      if(!pid||pid===id||!record(pid))return;
      const old=rows.get(pid);
      if(old){
        if(i&&!old.ids.includes(i.id))old.ids.push(i.id);
        if(i&&connected(i))old.kind='confirmed';
        if(old.ids.length>1)old.relation=plural(old.ids.length,'introduction');
        return;
      }
      rows.set(pid,{pid,relation,kind,detail,meta,ids:i?[i.id]:[]});
    };
    for(const i of related(id).sort((a,b)=>Number(connected(b))-Number(connected(a))||stageDay(b,b.stage)-stageDay(a,a.stage))){
      if(i.stage==='Not a fit')continue;
      const confirmed=connected(i),kind=confirmed?'confirmed':'pending';
      if(id===i.via){
        include(i.to,i.stage+' · '+fd(stageDay(i,i.stage)),kind,'Asked by '+record(i.from).name,cityOf(P[i.to]),i);
      }else {
        const partner=i.from===id?i.to:i.from;
        const route=i.from===id?'To ':'For ';
        include(i.via,i.stage+' · '+fd(stageDay(i,i.stage)),kind,route+record(partner).name,B[i.via]?'E-Board · '+boardTitle(i.via):cityOf(P[i.via]),i);
      }
    }
    if(P[id]){
      for(const o of orgsFor(r))include(o.id,o.contact===id?'Main contact at':'Affiliation','member',o.type,plural(orgMembers(o).length,'contact'));
      for(const i of related(id))if(connected(i)&&i.via!==id){
        const pid=i.from===id?i.to:i.from;
        include(pid,i.stage+' · '+fd(stageDay(i,i.stage)),'confirmed','Via '+record(i.via).name,cityOf(P[pid]),i);
      }
      for(const activity of r.activity||[])for(const pid of activity.people||[])if(P[pid])include(pid,activity.type+' · '+fd(activity.date),'member','In the same conversation',cityOf(P[pid]));
      if(B[r.owner])include(r.owner,'CRM owner','owner','E-Board',boardTitle(r.owner));
    }
    return [...rows.values()];
  }


  // One relationship map, two visual treatments. Only recorded introductions
  // can draw a path through a connector. Affiliation and ownership stay separate.
  const net={layer:'both',focus:'',mode:'overview',group:'people',theme:'charcoal',city:'',page:0,wide:false,trail:[],paused:matchMedia('(prefers-reduced-motion: reduce)').matches};
  let stopMap=null, redrawNetwork=null;
  const netModes={overview:'By connector',name:'Name A–Z',orgName:'By company',shared:'Shared paths',open:'Open requests',all:'All introductions',decision:'Decision makers',leader:'Group leaders'};
  const companyModes={featured:'Featured',name:'Name A–Z',size:'Most contacts'};
  const netState=()=>({layer:net.layer,focus:net.focus,mode:net.mode,group:net.group,city:net.city,page:net.page});
  const netReset=group=>Object.assign(net,{group,layer:'both',focus:'',mode:group==='people'?'overview':'featured',city:'',page:0,trail:[]});
  const byName=(a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'});
  const boardTitle=id=>['rob','arturo'].includes(id)?'Operations':'Partnerships';
  const pro=p=>({'Student or career changer':'Student / career changer','Executive or people leader':'People leader'}[p.cats?.[0]]||p.cats?.[0]||p.stage||'Member');
  const cityOf=p=>p.city||'City not listed';
  const cityList=()=>distinct(L.people.map(p=>p.city).filter(Boolean)).sort((a,b)=>a.localeCompare(b));
  function netVisit(id,fromProfile=false) {
    if(!id || id==='hub'){netReset(net.group);}
    else {
      if(!record(id))return;
      if(id===net.focus&&!fromProfile){
        if(P[id]||isOrg(id))openDrawer(P[id]?'person':'org',id);
        else if(B[id])$('#net')?.focus();
        return;
      }
      if(cur!=='map')netReset(isOrg(id)?'company':'people');
      if(net.focus!==id)net.trail.push(netState());
      net.focus=id; net.page=0;net.layer='both';
      if(isOrg(id)!==(net.group==='company')){net.group=isOrg(id)?'company':'people';net.mode=isOrg(id)?'featured':'overview';}
    }
    closeDrawer();
    if(cur!=='map')go('map');else {render({keepScroll:true});$('#net')?.focus({preventScroll:true});}
  }
  const mapOptions=(obj,val)=>Object.entries(obj).map(([k,t])=>`<option value="${esc(k)}" ${k===val?'selected':''}>${esc(t)}</option>`).join('');
  function vMap(){
    if(net.focus&&!record(net.focus))netReset('people');
    const company=net.group==='company',mode=company?companyModes:netModes;
    const switcher=(key,label,items)=>`<div class="nm-switch" role="group" aria-label="${label}">${items.map(([value,t,ic])=>`<button data-net="${key}" data-value="${value}" aria-pressed="${net[key]===value}">${ic?icon(ic):''}${t}</button>`).join('')}</div>`;
    return crmHeader('People')+`<section id="net" data-layer="${net.focus?net.layer:'both'}" class="net ${net.theme}" aria-label="Network map" tabindex="-1">
    <div class="net-bar">
      ${switcher('group','Organize nodes by',[['people','People','person'],['company','Companies','org']])}
      <div class="net-find">${icon('find')}<input id="net-q" type="search" placeholder="Find a person or company" aria-label="Find a person or company" autocomplete="off" aria-controls="net-results"><div id="net-results" hidden></div></div>
      <select id="net-mode" aria-label="Sort or filter network">${net.focus?'<option disabled selected>In focus</option>':''}${mapOptions(mode,net.focus?'':net.mode)}</select>
      <select id="net-city" aria-label="Filter by city">${mapOptions(Object.fromEntries([['','All cities'],...cityList().map(c=>[c,c])]),net.city)}</select>
      ${switcher('theme','Map appearance',[['light','Light'],['charcoal','Charcoal']])}
      ${netBtn('wide',net.wide?'shrink':'expand',net.wide?'Exit full screen':'Full screen')}
    </div>
    ${net.focus?branchHeader(net.focus):''}
    <div class="net-main">
      <div class="net-field"><div class="net-space" aria-label="Relationships to Latinos in Tech Collective. Drag a node to move it. Select a name to explore connections."><div id="net-surface"></div></div></div>
    </div>
    <div class="nm-footer">
      <div id="net-caption" aria-live="polite"></div>
      ${dragTools('network')}
      <div class="nm-pager">${netBtn('prev','back','Previous group')}<span id="nm-page"></span>${netBtn('next','arrow','Next group')}</div>
      <div class="nm-controls">${netBtn('home','target','Return to overview','Overview')}${netBtn('motion','pauseCloud','Pause motion')}
      ${netBtn('out','minus','Zoom out')}<button class="n-btn" data-net="fit" title="Reset zoom" id="net-z">100%</button>${netBtn('in','plus','Zoom in')}</div>
    </div></section><p class="net-help">${net.focus?'Solid lines show direct LiTC activity. Dashed lines show connections to '+esc(record(net.focus).name)+'.':'Drag to move · Click to expand or collapse · Double-click for history.'}${L.sample?' Demo edits reset on reload.':''}</p>`;
  }

  function mapLayout(W,H){
    const company=net.group==='company',id=net.focus,mode=net.mode;
    const narrow=W<685,compact=W<959, short=H<420;
    const scale=Math.min(1.28,Math.max(.86,Math.min(W/1120,H/525)));
    const nodes=[],edges=[],placed=new Map();
    const fits=p=>!net.city||p.city===net.city;
    let caption='',pages=1;
    const page=(items,n)=>{
      pages=Math.max(1,Math.ceil(items.length/n));net.page=Math.min(net.page,pages-1);
      return items.slice(net.page*n,net.page*n+n);
    };
    const addNode=(id,x,y,w,cls='',hint='',sub='')=>{
      if(placed.has(id))return placed.get(id);
      const r=record(id),org=isOrg(id),board=!!B[id],center=id==='hub';
      const label=org?r.name:board?r.name:r.name;
      const desc=hint||(board?'E-Board · '+boardTitle(id):org?plural(orgMembers(r).filter(fits).length,'contact'):[pro(r),r.org].filter(Boolean).join(' · '));
      const extra=sub||(org&&r.contact&&!net.city?'Main · '+P[r.contact].name:!board&&!org&&!center?cityOf(r):'');
      const point={id,x:x*W,y:y*H,w:Math.round(w),cls,center,org,board,label,desc,extra};
      nodes.push(point);placed.set(id,point);return point;
    };
    const link=(a,b,cls='',tag='',ids='')=>edges.push({a,b,cls,tag,ids});
    const hubSize=narrow?Math.min(120,W*.37,H*.24):Math.min(165*scale,W*.142,H*.33);
    const core=addNode('hub',.5,.5,hubSize,'core');
    // Fewer spokes on small screens. Keep the center fixed in all layouts.
    const slots=narrow?[[.246,.145],[.754,.145],[.246,.855],[.754,.855]]:
      [[.177,.17],[.5,.127],[.823,.17],[.158,.50],[.842,.50],[.177,.83],[.50,.873],[.823,.83]];
    const spread=(items,fn)=>{
      const idx=narrow?[[0],[0,3],[0,1,3],[0,1,2,3]]:[[4],[3,4],[1,5,7],[0,2,5,7],[0,2,3,4,6],[0,1,2,5,6,7],[0,1,2,3,4,5,7],[0,1,2,3,4,5,6,7]];
      items.forEach((item,i)=>fn(item,...slots[idx[items.length-1][i]]));
    };
    const width=narrow?Math.min(W*.46,210):Math.min(W*.28,232*scale);
    const cityExtra=p=>cityOf(p)+(paths(p.id).length>1?' · '+paths(p.id).length+' paths':'');
    if(id){

      const r=record(id),org=isOrg(id),all=branchRows(id);
      const shortMap=H<467;
      const list=page(all,narrow?4:shortMap?4:6);
      core.x=W*.5;core.y=H*(narrow?.538:.58);
      core.w=Math.min(W*(narrow?.26:.157),H*.313,narrow?118:172);
      const subject=addNode(id,.5,narrow?.094:.167,narrow?Math.min(W*.78,315):Math.min(.32*W,316),'selected',
        org?plural(all.length,'contact'):B[id]?'E-Board · '+boardTitle(id):[pro(r),r.org].filter(Boolean).join(' · '),
        P[id]?cityOf(r):org?r.type:'');
      subject.tie=tieToCollective(id);
      if(subject.tie.known)link(core,subject,'main collective anchor');
      const positions=narrow?(W>475?[[.20,.337],[.80,.337],[.20,.795],[.80,.795]]:[[.248,.31],[.752,.31],[.248,.807],[.752,.807]]):
          list.length<=2?[[.18,.52],[.82,.52]]:list.length<=4?[[.173,.255],[.827,.255],[.173,.745],[.827,.745]]:
          [[.167,.169],[.833,.169],[.167,.5],[.833,.5],[.167,.831],[.833,.831]];
      for(const [i,a] of list.entries()){
        const [xp,yp]=positions[i];
        const size=narrow?(W>475?Math.min(W*.347,211):Math.min(W*.455,205)):Math.min(.26*W,266*scale);
        const n=addNode(a.pid,xp,yp,size,'twig',a.detail,a.meta);
        n.note=a.relation;n.state=a.kind;n.intros=a.ids||[];
        n.tie=tieToCollective(n.id);
        if(B[n.id]){n.extra='';if(a.kind==='owner')n.desc='Manages this record';}
        link(subject,n,'subject '+a.kind);
        if(n.tie.known)link(core,n,'collective');
      }
      const count=paths(id).length;
      caption=org?plural(all.length,'contact'):count?plural(count,'confirmed path')+' · '+plural(all.length,'connection'):all.length?plural(all.length,'connection'):'No connections recorded';


    }else if(company){
      const featured=['Brightwater Capital','Cardinal Angels','Fieldstone Bio','Granite Labs','Northbeam Analytics','Vantage Cloud'];
      const rank=r=>featured.includes(r.name)?featured.indexOf(r.name):100;
      const firms=affiliations().map(o=>({...o,n:orgMembers(o).filter(fits).length})).filter(o=>!net.city||o.n);
      firms.sort((a,b)=>(mode==='featured'?rank(a)-rank(b):mode==='size'?b.n-a.n:0)||byName(a,b));
      const list=page(firms,narrow?4:6);
      caption=plural(firms.length,'organization')+' · '+plural(sum(firms.map(o=>o.n)),'contact link');
      spread(list,(r,x,y)=>link(core,addNode(r.id,x,y,width,'firm','',''+(r.contact&&!net.city?'Main · '+P[r.contact].name:r.type)),'member'));
    }else if(mode==='overview'&&!net.city){
      const branches=[['brian','p378','p366'],['arturo','p70','p744'],['maria','p10','p5'],['rob','p182','p19']];
      const shared=['p262',...sharedIds()].find(p=>['brian','arturo'].every(k=>paths(p).includes(k)));
      const enough=!compact&&!short;
      const boardNodes=[];
      for(let j=0;j<4;j++){
        const [key,...preferred]=branches[j],right=j%2,down=j>1;
        const pt=addNode(key,narrow?(right?.745:.255):right?.675:.325,narrow?(down?.707:.293):down?.693:.307,narrow?W*.45:Math.min(W*.163,180*scale),'lead');
        boardNodes.push(pt);link(core,pt,'main');
        if(narrow&&H<412)continue;
        const candidates=distinct([...preferred,...L.intros.filter(i=>connected(i)&&i.via===key).map(i=>i.to)]).filter(pid=>pid!==shared&&paths(pid).includes(key)&&!placed.has(pid));
        candidates.slice(0,enough?2:1).forEach((pid,k)=>{
          const x=narrow?(right?.747:.253):right?.882:.118;
          const y=narrow?(down?.895:.105):!enough?(down?.77:.23):down?[.615,.87][k]:[.132,.385][k];
          const child=addNode(pid,x,y,narrow?W*.456:Math.min(W*.208,238*scale),'leaf '+(right?'east':'west'),'',cityExtra(P[pid]));
          link(pt,child,'child');
        });
      }
      if(shared&&!narrow){
        const common=addNode(shared,.5,.118,Math.min(.18*W,211*scale),'common','',cityExtra(P[shared]));
        link(boardNodes[0],common,'cross');link(boardNodes[1],common,'cross');
      }
      if(enough)for(const [k,pid,x] of [[2,'p477',.40],[3,'p118',.60]]){
        if(paths(pid).includes(branches[k][0])&&!placed.has(pid)){
          const end=addNode(pid,x,.9,Math.min(.18*W,198*scale),'low','',cityExtra(P[pid]));
          link(boardNodes[k],end,'child');
        }
      }
      caption='E-Board · '+plural(nodes.length-5,'contact')+' shown';
    }else{
      let contacts=L.people.filter(fits);
      if(mode==='shared')contacts=contacts.filter(p=>paths(p.id).length>1);
      if(mode==='open'||mode==='all')contacts=contacts.filter(p=>L.intros.some(i=>i.to===p.id&&(mode==='all'||openIntro(i))));
      if(mode==='leader'||mode==='decision')contacts=contacts.filter(p=>kind(p.id)===mode);
      contacts.sort((a,b)=>(mode==='orgName'?(a.org||'~').localeCompare(b.org||'~'):mode==='shared'?paths(b.id).length-paths(a.id).length:0)||byName(a,b));
      const list=page(contacts,slots.length);
      caption=plural(contacts.length,'person','people')+(mode==='open'?' with open requests':mode==='all'?' requested':'');
      spread(list,(p,x,y)=>link(core,addNode(p.id,x,y,width,'direct','',cityExtra(p)),'member'));
    }
    if(!id){
      // On the crowded connector overview reveal extra paths on demand.
      // In the sorted views never infer a relationship from a directory row.
      for(const n of nodes.slice(1)){
        const tie=tieToCollective(n.id);
        n.evidence=tie.detail;
        const toHub=edges.find(e=>e.a===core&&e.b===n);
        if(!tie.known&&toHub)edges.splice(edges.indexOf(toHub),1);
        if(tie.known&&!toHub)link(core,n,'extra');
      }
    }
    return {nodes,edges,caption,pages,scale,narrow};
  }



  // Curve around intervening cards when a user changes the original layout.
  // Try the short smooth connection first, then bends on either side.
  function cardWire(nodes,a,b,x,y,u,v,W,H){
    const boxes=nodes.filter(n=>n!==a&&n!==b).map(n=>({
      l:n.x-n.w/2-4,r:n.x+n.w/2+4,t:n.y-n.h/2-4,b:n.y+n.h/2+4
    }));
    const mx=(x+u)/2,my=(y+v)/2;
    let best=Infinity,path='';
    function test(cx,cy,dx,dy){
      let score=0;
      for(let k=1;k<24;k++){
        const t=k/24,f=1-t,X=f*f*f*x+3*f*f*t*cx+3*f*t*t*dx+t*t*t*u,
          Y=f*f*f*y+3*f*f*t*cy+3*f*t*t*dy+t*t*t*v;
        if(X<1||X>W-1||Y<1||Y>H-1)return;
        for(const r of boxes)if(X>r.l&&X<r.r&&Y>r.t&&Y<r.b)score++;
        if(score>=best)return;
      }
      if(score<best){
        best=score;
        path=`C ${cx} ${cy} ${dx} ${dy} ${u} ${v}`;
      }
    }
    test(mx,y,mx,v);
    if(best)test(x,my,u,my);
    if(best){
      const tall=Math.abs(v-y)>Math.abs(u-x);
      for(const d of [34,68,110,160,220,285,355]){
        if(!best)break;
        for(const k of [d,-d]){
          if(tall)test(mx+k,y,mx+k,v);
          else test(x,my+k,u,my+k);
        }
      }
    }
    return path||`L ${u} ${v}`;
  }


  // Keep visual placement separate from the CRM. One arrangement per visible
  // set of records, scoped to this demo tab, in proportions of the drawing area.
  const layouts=new Map(), dragModes={network:'spring',history:'spring'};
  ICP.moveNodes='<path d="M12 2v20M2 12h20M9 5l3-3 3 3M9 19l3 3 3-3M5 9l-3 3 3 3m14-6 3 3-3 3"/>';
  ICP.restoreNodes='<path d="M4 10a8.5 8.5 0 1 1 1.6 7.3M4 4v6h6"/>';
  function dragTools(type){
    return `<div class="drag-tools" role="group" aria-label="What happens after dragging">
      <span>${icon('moveNodes')} Drag</span>
      <div class="drop-choice">${[['spring','Spring back','Return the card when released'],['stay','Stay put','Keep the new position in this tab']].map(([mode,text,tip])=>`<button type="button" data-drop="${mode}" title="${tip}" aria-pressed="${dragModes[type]===mode}">${text}</button>`).join('')}</div>
      <button type="button" data-drop="restore" title="Restore original positions" aria-label="Restore original positions">${icon('restoreNodes')}</button>
    </div>`;
  }
  // Find the closest clear space. Rectangles only have to be tested at
  // their preferred centers, the four boundaries and the edges of neighbors.
  function arrangeCards(nodes,W,H,targets,priority){
    const all=nodes.map((n,i)=>i),gap=W<500?7:12;
    const clamp=(a,x,b)=>Math.max(a,Math.min(b,x));
    function place(order,g){
      const occupied=[],out=[];
      for(const i of order){
        const n=nodes[i],pos=targets[i],pad=n.center?8:5;
        const x0=n.w/2+pad,x1=W-x0,y0=n.h/2+pad,y1=H-y0;
        const x=clamp(x0,pos.x,x1),y=clamp(y0,pos.y,y1);
        const zones=occupied.map(k=>{
          const b=nodes[k],r=out[k],d=g+(n.center||b.center?3:0);
          const w=(n.w+b.w)/2+d,h=(n.h+b.h)/2+d;
          return [r.x-w,r.x+w,r.y-h,r.y+h];
        });
        const clear=(a,b)=>zones.every(([l,r,t,d])=>a<=l+.01||a>=r-.01||b<=t+.01||b>=d-.01);
        if(clear(x,y))out[i]={x,y};
        else{
          const xs=[x,...zones.flatMap(a=>[a[0],a[1]]),x0,x1];
          const ys=[y,...zones.flatMap(a=>[a[3],a[2]]),y0,y1];
          let best=Infinity;
          for(const u of xs)if(u>=x0&&u<=x1)for(const v of ys)if(v>=y0&&v<=y1){
            const score=(u-x)**2+(v-y)**2;
            if(score<best&&clear(u,v)){best=score;out[i]={x:u,y:v};}
          }
          if(!out[i])return null;
        }
        occupied.push(i);
      }
      return out;
    }
    const rest=all.filter(k=>k!==priority);
    const first=priority<0?[]:[priority];
    const bySize=rest.slice().sort((a,b)=>nodes[b].w*nodes[b].h-nodes[a].w*nodes[a].h);
    for(const g of [gap,4]){
      const result=place(first.concat(rest),g)||place(first.concat(bySize),g);
      if(result)return result;
    }
    return null;
  }

  // Both maps use the same pointer, touch and keyboard behavior. The camera
  // transform is factored out, so the grip stays under the pointer at any zoom.
  function movableMap({type,surface,tools,nodes,edges,key,repaint,scale=()=>1,onStart=()=>{}}){
    const W=surface.clientWidth,H=surface.clientHeight;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    const lifetime=new AbortController();
    const listen=(el,event,f,capture=false)=>el.addEventListener(event,f,{signal:lifetime.signal,capture});
    const home=nodes.map(n=>({x:n.x,y:n.y}));
    const saved=layouts.get(key);
    let rest=home,frame=0,grab=null,block=false;
    const label='Drag to move. Use arrow keys to reposition and Escape to cancel.';
    for(const n of nodes){
      n.h=n.el.offsetHeight;n.w=n.el.offsetWidth;
      if(!n.center){
        n.el.setAttribute('aria-description',label);
        if(!n.el.title.endsWith(label))n.el.title+=' · '+label;
      }
    }
    if(saved&&saved.length===nodes.length){
      const proposed=saved.map(([x,y])=>({x:x*W,y:y*H}));
      rest=arrangeCards(nodes,W,H,proposed,-1)||home;
    }
    function show(list){
      nodes.forEach((n,i)=>{n.x=list[i].x;n.y=list[i].y;});
      repaint();
    }
    function update(){
      tools.querySelectorAll('[aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.drop===dragModes[type]));
      $('[data-drop=restore]',tools).disabled=rest===home;
      surface.classList.toggle('arranged',rest!==home);
    }
    function spotlight(i){
      const active=nodes[i];
      const lit=new Set(active?[active]:[]);
      if(active){
        // Trace the actual relationships all the way to the Collective.
        for(let k=edges.length-1;k>=0;k--){
          const e=edges[k];
          if(lit.has(e.b))lit.add(e.a);
        }
        for(const e of edges)if(e.a===active)lit.add(e.b);
      }
      nodes.forEach(n=>{
        n.el.classList.toggle('lifted',n===active);
        n.el.classList.toggle('linked',lit.has(n));
      });
      edges.forEach(e=>e.line.classList.toggle('traced',lit.has(e.a)&&lit.has(e.b)));
      surface.classList.toggle('moving-card',!!active);
    }
    function glide(to,release){
      cancelAnimationFrame(frame);
      const t0=performance.now(),duration=release?460:135;
      const start=nodes.map(n=>({x:n.x,y:n.y}));
      const step=t=>{
        const f=reduced.matches?1:Math.min(1,Math.max(0,(t-t0)/duration));
        const k=f===1?1:release?1-Math.exp(-7*f)*(Math.cos(8*f)+.875*Math.sin(8*f)):1-(1-f)**3;
        show(to.map((p,i)=>({x:start[i].x+(p.x-start[i].x)*k,y:start[i].y+(p.y-start[i].y)*k})));
        if(f<1)frame=requestAnimationFrame(step);
        else if(release){spotlight(-1);repaint();}
      };
      step(release?t0:t0+9);
    }
    function move(x,y){
      const i=grab.i,n=nodes[i];
      if(!grab.moved){
        onStart();spotlight(i);grab.moved=true;
      }
      const pos={x:Math.max(n.w/2+6,Math.min(W-n.w/2-6,x)),y:Math.max(n.h/2+6,Math.min(H-n.h/2-6,y))};
      const next=rest.slice();
      next[0]=home[0];next[i]=pos;
      grab.pos=pos;
      grab.layout=arrangeCards(nodes,W,H,next,i);
      // In a very dense view, keep following the pointer and settle in
      // available space once released, never hide a second card permanently.
      n.x=pos.x;n.y=pos.y;
      glide(grab.layout||rest.map((r,k)=>i===k?pos:r),false);
    }
    function finish(cancel){
      const g=grab;if(!g)return;
      grab=null;
      if(g.ptr!==undefined&&g.el.hasPointerCapture(g.ptr))g.el.releasePointerCapture(g.ptr);
      if(!g.moved){show(rest);return;}
      if(g.ptr!==undefined)block=true;
      if(!cancel&&dragModes[type]==='stay'){
        const target=rest.slice();target[g.i]=g.pos;
        const layout=g.layout||arrangeCards(nodes,W,H,target,-1);
        if(layout){
          rest=layout;layouts.set(key,rest.map(p=>[p.x/W,p.y/H]));
        }
      }
      update();glide(rest,true);
    }
    function prepare(el){
      const i=nodes.findIndex(n=>n.el===el&&!n.center);
      if(i<0||grab)return false;
      cancelAnimationFrame(frame);spotlight(-1);
      const n=nodes[i];
      grab={el,i,x:n.x,y:n.y,pos:{x:n.x,y:n.y},moved:false};
      return true;
    }
    const hit=e=>e.target.closest('.point:not(.core),.hx-node');
    listen(surface,'pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      block=false;
      const el=hit(e);if(!el||!prepare(el))return;
      Object.assign(grab,{ptr:e.pointerId,cx:e.clientX,cy:e.clientY});
      el.setPointerCapture(e.pointerId);
    });
    listen(surface,'pointermove',e=>{
      if(!grab||grab.ptr!==e.pointerId)return;
      const x=e.clientX-grab.cx,y=e.clientY-grab.cy;
      if(!grab.moved&&Math.hypot(x,y)<(e.pointerType==='touch'?8:5))return;
      e.preventDefault();move(grab.x+x/scale(),grab.y+y/scale());
    });
    listen(surface,'pointerup',e=>{if(grab?.ptr===e.pointerId)finish(false);});
    for(const t of ['lostpointercapture','pointercancel'])listen(surface,t,e=>{if(grab?.ptr===e.pointerId)finish(true);});
    listen(window,'blur',()=>finish(true));
    for(const t of ['click','dblclick'])listen(surface,t,e=>{
      if(block&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    listen(window,'keydown',e=>{
      if(grab&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish(true);}
    },true);
    listen(surface,'keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||!hit(e)||!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return;
      if(!grab&&!prepare(hit(e)))return;
      if(grab.ptr!==undefined)return;
      e.preventDefault();
      const inc=e.shiftKey?42:12,{x,y}=grab.pos;
      move(x+(e.key==='ArrowRight'?inc:e.key==='ArrowLeft'?-inc:0),y+(e.key==='ArrowDown'?inc:e.key==='ArrowUp'?-inc:0));
    });
    listen(surface,'keyup',e=>{if(grab&&grab.ptr===undefined&&e.key.startsWith('Arrow'))finish(false);});
    listen(surface,'focusout',()=>{if(grab&&grab.ptr===undefined)finish(true);});
    listen(tools,'click',e=>{
      const mode=e.target.closest('[data-drop]')?.dataset.drop;
      if(!mode)return;
      onStart();
      if(mode==='restore'){
        layouts.delete(key);rest=home;glide(home,true);
      }else dragModes[type]=mode;
      update();
    });
    update();show(rest);
    return ()=>{cancelAnimationFrame(frame);lifetime.abort();spotlight(-1);surface.classList.remove('arranged');};
  }


  function netInit(){
    const el=$('#net'),space=$('.net-space'),surface=$('#net-surface'),q=$('#net-q'),results=$('#net-results');
    let detachMoves=null;
    let zoom=1,dx=0,dy=0,drag=null,raf=0,clock=0,prev=0,geo,locked=false,clickTimer=0,pendingId='';
    const trail=$('.branch-path',el);if(trail){trail.scrollLeft=trail.scrollWidth;const cut=()=>trail.classList.toggle('is-cut',trail.scrollLeft>1);cut();trail.addEventListener('scroll',cut,{passive:true});}
    const draw=()=>{
      const W=space.clientWidth,H=space.clientHeight;
      if(!W||!H)return;
      detachMoves?.();
      geo=mapLayout(W,H);geo.w=W;geo.h=H;$('[data-net=motion]').hidden=net.theme!=='charcoal'||!!net.focus||geo.narrow;
      const {nodes,edges,caption,pages,scale,narrow}=geo;
      el.classList.toggle('narrow-map',narrow);
      surface.style.setProperty('--unit',(narrow?.93:scale)+'em');
      surface.style.fontSize=(narrow?13:Math.max(12,14*scale))+'px';
      surface.innerHTML=`<svg class="nm-lines" width="100%" height="100%" aria-hidden="true">${edges.map(e=>`<path class="wire ${e.cls}" data-from="${e.a.id}" data-to="${e.b.id}"/>`).join('')}</svg>`+
        nodes.map(n=>{
          const {id,w,center,org,board,label,desc,extra,cls}=n;
          const selected=cls==='selected';
          const tip=center?'Return to overview':[label,desc,extra,n.note,'LiTC · '+(n.tie?.detail||n.evidence),selected?'Click to collapse':'Click to expand','Double-click for history'].filter(Boolean).join(' · ');
          return `<button type="button" class="point ${cls} ${org?'organization':board?'board-node':''}" data-nid="${id}" ${center?"":`aria-expanded="${selected}"`} title="${esc(tip)}" aria-label="${esc(tip)}" style="width:${w}px;${center?'height:'+w+'px;font-size:'+w*.115+'px;':''}">
            ${center?TILE+'<b>Latinos in Tech<br>Collective</b>':`<span class="nm-dot">${org?icon('org'):board||cls==='selected'?esc(initials(id)):''}</span>
            <span class="nm-copy">${n.note?`<span class="relation ${n.state}">${esc(n.note)}</span>`:''}<b>${esc(label)}</b><small>${esc(desc)}</small>${extra?`<small class="nm-loc">${org||board||selected&&org?'':icon('pin')}${esc(extra)}</small>`:''}${tieLabel(n)}</span>${cls==='twig'||selected||cls==='firm'?`<i class="branch-sign">${icon(selected?'minus':'plus')}</i>`:''}`}</button>`;
        }).join('')+edges.map((e,i)=>!e.tag?'':`<${e.ids?'button':'span'} class="nm-tag ${e.cls}" data-edge="${i}" ${e.ids?'data-int="'+e.ids+'"':''}>${esc(e.tag)}</${e.ids?'button':'span'}>`).join('');
      const pts=surface.querySelectorAll('.point');
      nodes.forEach((n,i)=>{
        n.el=pts[i];
        n.amp=net.theme==='charcoal'&&!n.center&&!net.focus&&!narrow?(n.board?2.2:3.6):0;
        const dot=$('.nm-dot',n.el);
        n.ax=dot&&dot.offsetWidth?dot.offsetLeft+dot.offsetWidth/2-n.el.offsetWidth/2:0;
        n.ay=dot&&dot.offsetWidth?dot.offsetTop+dot.offsetHeight/2-n.el.offsetHeight/2:0;
        if(!n.el.matches('.leaf,.lead,.common,.low,.direct')||net.theme==='light'||narrow){n.ax=n.ay=0;}
      });
      const lines=surface.querySelectorAll('path.wire');
      edges.forEach((e,i)=>{e.line=lines[i];e.badge=$('[data-edge="'+i+'"]',surface);});
      $('#net-caption').textContent=caption;
      $('.nm-pager').hidden=pages===1;
      $('#nm-page').textContent=(net.page+1)+' / '+pages;
      $('[data-net=prev]').disabled=net.page===0;
      $('[data-net=next]').disabled=net.page===pages-1;
      surface.classList.remove('spot');
      const key=JSON.stringify(['network',net.group,net.mode,net.city,net.focus,net.page,nodes.map(n=>n.id)]);
      detachMoves=movableMap({type:'network',surface,tools:$('.drag-tools',el),nodes,edges,key,repaint:paint,
        scale:()=>zoom,onStart:()=>{clearTimeout(clickTimer);pendingId='';}});
      transform();
    };
    function paint(){
      if(!geo)return;
      const arranged=surface.classList.contains('arranged')||surface.classList.contains('moving-card');
      geo.nodes.forEach((n,i)=>{
        const amp=arranged?0:n.amp;
        const x=n.x+amp*Math.sin(clock*.00054+1.3*i), y=n.y+amp*Math.sin(clock*.0007+i*2.1);
        n.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
        n.px=x+n.ax;n.py=y+n.ay;
      });
      for(const e of geo.edges){
        const {a,b}=e,x=a.px,y=a.py,u=b.px,v=b.py;
        const curve=e.cls==='cross'&&!net.focus;
        const mx=(x+u)/2,my=(y+v)/2;
        let d=`M${x} ${y} `;
        if(!arranged&&net.focus&&e.cls==='collective'){
          d+=`C ${x+(u-x)*.36} ${y} ${x+(u-x)*.65} ${v} ${u} ${v}`;
        }
        else if(arranged)d+=cardWire(geo.nodes,a,b,x,y,u,v,geo.w,geo.h);
        else if(net.focus&&a.cls==='selected'&&!geo.narrow){
          const bend=x+(u-x)*(v>geo.nodes[0].y?.385:.63);
          d+=`C ${bend} ${y} ${bend} ${v} ${u} ${v}`;
        }
        else if(net.focus&&geo.narrow&&a.cls==='selected'&&v>geo.nodes[0].y){
          const edge=u<x?4:space.clientWidth-4;
          d+=`C ${edge} ${y} ${edge} ${y} ${edge} ${(y+v)*.5} S ${edge} ${v} ${u} ${v}`;
        }
        else if(net.focus)d+=`L ${u} ${v}`;
        else if(net.theme==='charcoal'&&!geo.narrow&&e.cls==='main')d+=`Q ${(x+u)*.5} ${v} ${u} ${v}`;
        else if(net.theme==='charcoal'&&!geo.narrow&&e.cls==='child')d+=`Q ${u} ${y} ${u} ${v}`;
        else if(curve)d+=`Q ${x} ${v} ${u} ${v}`;
        else if(e.cls==='child'&&net.theme==='light'&&!geo.narrow)
          d+=`C ${mx} ${y} ${mx} ${v} ${u} ${v}`;
        else if(net.focus&&!geo.narrow&&Math.abs(y-v)>15)
          d+=`C ${mx} ${y} ${mx} ${v} ${u} ${v}`;
        else d+=`L ${u} ${v}`;
        e.line.setAttribute('d',d);
        if(e.badge){
          const side=Math.abs(y-v)<5;
          let ex=mx,ey=my;
          if(side&&Math.abs(u-x)-(a.w+b.w)/2<e.badge.offsetWidth+5)ey-=Math.max(a.el.offsetHeight,b.el.offsetHeight)*.5+17;
          if(!side&&!geo.narrow){const pos=e.line.getPointAtLength(e.line.getTotalLength()*.5);ex=pos.x;ey=pos.y;}
          if(geo.narrow){ex=mx;ey=my;}
          e.badge.style.transform=`translate(${ex}px,${ey}px) translate(-50%,-50%)`;
          if(side)e.line.setAttribute('d',`M${x} ${y} Q ${mx} ${2*ey-y} ${u} ${v}`);
        }
      }
    }
    function animate(t){
      if(!net.paused&&!locked&&!surface.matches('.moving-card,.arranged')&&!document.hidden&&net.theme==='charcoal'&&!net.focus&&!geo?.narrow&&t-prev>=40){
        clock+=Math.min(75,t-prev);prev=t;paint();
      }
      if(!net.paused&&net.theme==='charcoal'&&!net.focus)raf=requestAnimationFrame(animate);
    }
    function motion(){
      const b=$('[data-net=motion]');
      b.hidden=net.theme!=='charcoal'||!!net.focus||space.clientWidth<685;
      b.innerHTML=icon(net.paused?'playCloud':'pauseCloud');
      b.title=b.ariaLabel=net.paused?'Play motion':'Pause motion';
      cancelAnimationFrame(raf);
      el.classList.toggle('still',net.paused);
      if(!net.paused)raf=requestAnimationFrame(animate);
    }
    function transform(){
      const maxX=space.clientWidth*(zoom-1)/2,maxY=space.clientHeight*(zoom-1)/2;
      dx=Math.sign(dx)*Math.min(Math.abs(dx),Math.max(0,maxX));
      dy=Math.sign(dy)*Math.min(Math.abs(dy),Math.max(0,maxY));
      surface.style.transform=`translate(${dx}px,${dy}px) scale(${zoom})`;
      $('#net-z').textContent=Math.round(zoom*100)+'%';
      space.classList.toggle('zoomed',zoom>1);
      space.style.cursor=zoom>1?'grab':'default';
      $('[data-net=in]').disabled=zoom>=2.5;$('[data-net=out]').disabled=zoom<=.7;
    }
    space.addEventListener('pointerdown',e=>{
      if(zoom<=1||e.target.closest('button'))return;
      drag={x:e.clientX-dx,y:e.clientY-dy};space.setPointerCapture(e.pointerId);
    });
    space.onpointermove=e=>{if(drag){dx=e.clientX-drag.x;dy=e.clientY-drag.y;transform();}};
    space.onlostpointercapture=()=>{drag=null;};

    function trace(card){
      if(!geo)return;
      const n=geo.nodes.find(n=>n.el===card);
      const active=!!n&&!n.center&&n.cls!=='selected';
      surface.classList.toggle('spot',active);
      const lit=new Set(active?[n]:[]);
      if(active){
        for(let k=geo.edges.length-1;k>=0;k--){
          const {a,b}=geo.edges[k];
          if(lit.has(b))lit.add(a);
        }
        for(const e of geo.edges)if(e.a===n)lit.add(e.b);
      }
      for(const e of geo.edges)e.line.classList.toggle('trace',active&&lit.has(e.a)&&lit.has(e.b));
      for(const t of geo.nodes)t.el.classList.toggle('passive',active&&!lit.has(t));
    }
    space.onpointerover=e=>{locked=!!e.target.closest('button');if(e.pointerType!=='touch')trace(e.target.closest('.point'));};
    space.onpointerleave=()=>{locked=false;trace(null);};
    space.onfocusout=()=>trace(null);
    space.onfocusin=e=>{
      if(e.target.matches(':focus-visible'))trace(e.target);
      if(zoom<=1||!e.target.matches(':focus-visible'))return;
      const n=geo.nodes.find(n=>n.el===e.target);
      if(n){dx=(space.clientWidth/2-n.x)*zoom;dy=(space.clientHeight/2-n.y)*zoom;transform();}
    };
    function redraw(){render({keepScroll:true});$('#net')?.focus({preventScroll:true});}
    const back=()=>{if(net.trail.length)Object.assign(net,net.trail.pop());else netReset(net.group);redraw();};
    const branch=id=>{
      if(id==='hub')return netVisit('');
      if(id===net.focus)return back();
      const index=net.trail.findLastIndex(item=>item.focus===id);
      if(index>=0){Object.assign(net,net.trail[index]);net.trail.length=index;return redraw();}
      netVisit(id);
    };
    const showHistory=id=>{
      clearTimeout(clickTimer);pendingId='';
      if(P[id]||B[id]||isOrg(id))openDrawer(B[id]?'connector':isOrg(id)?'org':'person',id,'history');
    };
    const chooseNode=(id,ev)=>{
      if(id==='hub'||ev.detail===0){clearTimeout(clickTimer);pendingId='';return branch(id);}
      if(pendingId===id){showHistory(id);return;}
      clearTimeout(clickTimer);pendingId=id;
      clickTimer=setTimeout(()=>{pendingId='';branch(id);},310);
    };
    surface.ondblclick=ev=>{
      const id=ev.target.closest('.point')?.dataset.nid;
      if(!pendingId&&id&&(P[id]||B[id]||isOrg(id))&&!$('#drawer').classList.contains('open'))showHistory(id);
    };
    $('#net-mode').onchange=e=>{net.mode=e.target.value;net.focus='';net.trail=[];net.page=0;if(net.mode==='overview')net.city='';redraw();};
    $('#net-city').onchange=e=>{net.city=e.target.value;net.focus='';net.trail=[];net.page=0;if(net.mode==='overview'&&net.city)net.mode='name';redraw();};
    q.oninput=()=>{
      const val=normalize(q.value);results.hidden=!val;
      if(!val)return;
      const matches=[...L.BOARD,...affiliations(),...L.people].filter(r=>normalize([r.name,r.org,r.email,r.city].join(' ')).includes(val)).sort((a,b)=>Number(normalize(b.name).startsWith(val))-Number(normalize(a.name).startsWith(val))||byName(a,b));
      results.innerHTML=matches.slice(0,24).map(r=>netItem(r.id,[r.org||r.type||r.email,r.city].filter(Boolean).join(' · '))).join('')||'<p>No matching records.</p>';
    };
    q.onfocus=()=>{if(q.value.trim())results.hidden=false;};
    el.onfocusout=e=>{if(!e.relatedTarget?.closest('.net-find'))results.hidden=true;};
    el.onkeydown=e=>{
      const item=e.target.closest('.point');
      if(item&&e.key.toLowerCase()==='h'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();showHistory(item.dataset.nid);return;}
      if(e.target===q&&e.key==='Enter'&&!results.hidden){e.preventDefault();$('button',results)?.click();}
      if(e.target.closest('.net-find')&&['ArrowDown','ArrowUp'].includes(e.key)) {
        e.preventDefault();const opts=[q,...results.querySelectorAll('button')];
        opts[Math.min(opts.length-1,Math.max(0,opts.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)))].focus();
      }
    };
    const key=e=>{
      if(e.defaultPrevented||e.key!=='Escape'||$('#drawer').classList.contains('open')||!$('#qr').hidden||!$('#new-m').hidden)return;
      if(!results.hidden){q.focus();results.hidden=true;}
      else if(net.wide){net.wide=false;redraw();}
      else if(net.focus)back();
    };
    document.addEventListener('keydown',key);
    el.onclick=e=>{
      const t=e.target.closest('[data-net],[data-nid],[data-int]');
      if(!t)return;
      const {nid,net:cmd,value,int:ids}=t.dataset;
      if(nid){
        if(t.closest('#net-results')){net.city='';if(net.focus===nid){q.value='';results.hidden=true;}else netVisit(nid);}
        else chooseNode(nid,e);
        return;
      }
      clearTimeout(clickTimer);pendingId='';
      if(cmd==='layer'){
        net.layer=value;el.dataset.layer=value;
        el.querySelectorAll('[data-net=layer]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.value===value));
        trace(null);return;
      }
      if(cmd==='path'){
        const idx=Number(t.dataset.index);
        Object.assign(net,net.trail[idx]);net.trail.length=idx;redraw();return;
      }
      if(ids){
        if(!ids.includes(','))openDrawer('intro',ids);
        else {const hit=$('[data-route="'+ids.split(',')[0]+'"]');hit?.focus();}
        return;
      }
      if(cmd==='fit'||cmd==='in'||cmd==='out'){zoom=cmd==='fit'?1:Math.max(.7,Math.min(2.5,zoom*(cmd==='in'?1.23:1/1.23)));transform();return;}
      if(cmd==='motion'){net.paused=!net.paused;motion();return;}
      if(cmd==='group')netReset(value);
      if(cmd==='theme')net.theme=value;
      if(cmd==='back')return back();
      if(cmd==='home')netReset(net.group);
      if(cmd==='wide')net.wide=!net.wide;
      if(cmd==='prev'||cmd==='next')net.page+=cmd==='next'?1:-1;
      redraw();
    };
    redrawNetwork=draw;draw();motion();
    const ro=new ResizeObserver(draw);ro.observe(space);
    stopMap=()=>{detachMoves?.();clearTimeout(clickTimer);document.removeEventListener('keydown',key);cancelAnimationFrame(raf);ro.disconnect();stopMap=null;redrawNetwork=null;};
  }


  function introActivity(i){
    const open = i.stage!=='Not a fit';
    const stages=['Asked','Offered','Introduced','Met'];
    return `<div class="person-tools">${mapLink(i.to)}</div>
      <section class="dsec"><h3>Follow-up</h3>${(i.updates||[]).map(u=>`<p><b>${fd(u.date)} · ${esc(u.stage)}</b><br>${esc(u.text)}</p>`).join('')}
      <form data-follow="${i.id}"><label>Current stage<select name="stage">${(open?[...stages.slice(stages.indexOf(i.stage)),...(connected(i)?[]:['Not a fit'])]:['Not a fit']).map(t=>`<option>${t}</option>`).join('')}</select></label>
      <label>What happened?<textarea name="note" maxlength="1000" required></textarea></label><button class="btn sm ember">Save follow-up</button></form></section>`;
  }
  document.addEventListener('submit',ev=>{
    const f=ev.target, id=f.dataset.follow;
    if(!id||role!=='board')return;
    ev.preventDefault();
    const i=L.intros.find(x=>x.id===id), note=f.elements.note.value.trim(),stage=f.elements.stage.value;
    if(!i||!note)return;
    const before={...i,outcome:i.outcome||'',thanked:!!i.thanked,agreements:i.agreements||null,updates:[...(i.updates||[])]};
    captureRequest(i,f);
    i.stage=stage;
    if(stage==='Not a fit')i.closed ||=NOW;
    if(['Offered','Introduced','Met'].includes(stage))i.offered ||=NOW;
    if(connected(i))i.introduced ||=NOW;
    if(stage==='Met')i.met ||=NOW;
    i.updates=[...(i.updates||[]),{stage,date:NOW,text:note}];
    render({keepScroll:true});refreshDrawer();
    toast('Follow-up saved.',()=>Object.assign(i,before));
  });
  function introWarn() {
    const f=$('[data-newform="intro"]'), box=$('#intro-warn');if(!f||!box)return;
    const to=findPerson(f.elements.to.value),from=findPerson(f.elements.from.value);
    const matches=to?L.intros.filter(i=>i.to===to.id && i.stage!=='Not a fit'):[];
    box.innerHTML='';
    box.hidden=!matches.length;
    if(matches.length) box.innerHTML=`<b>${matches.some(i=>i.from===from?.id)?'This pair already has a request.':'Other paths to '+esc(to.name)}</b>${matches.map(i=>`<div>${esc(P[i.from].name)} via ${esc(record(i.via).name)} · ${i.stage} · ${fd(stageDay(i,i.stage))}</div>`).join('')}`;
    const noPermission=[from,to].filter(p=>p&&!p.intro);
    if(noPermission.length){
      box.hidden=false;
      box.innerHTML+=`<p>${esc(noPermission.map(p=>p.name).join(', '))} · No current introduction permission on file. Ask both people before sharing contact details. Logging here sends nothing.</p>`;
    }

  }



  const citySamples={p262:'Cambridge',p378:'Boston',p5:'Worcester',p70:'Cambridge',p744:'Lowell',p182:'Lawrence',p33:'Lowell',p19:'Worcester',p10:'Boston',p477:'Worcester',p118:'Worcester',p366:'Boston',p75:'Lowell',p377:'Lowell',p705:'Cambridge',p681:'Boston',p1:'Boston'};
  if(L.sample)L.people.forEach((p,i)=>{p.city=citySamples[p.id]||(p.profile?['Boston','Cambridge','Worcester','Boston','Lowell','Lawrence','Somerville'][i%7]:p.city||'');});


  const needList=['Funding','A cofounder or teammates','A job or new role','Customers or pilots','Mentorship','People to hire','Peers','Learning about tech','A way to give back'];
  const offerList=['Introductions','Mentoring','Jobs','Investment','Teaching a workshop','Venue or sponsorship','Feedback','Volunteer time'];
  const kinds=['Conversation','Email','Call','Meeting','Lunch or coffee','Event conversation','Volunteer contribution','Referral','Follow-up'];
  // Fictional examples extend the sample profiles without inferring relationship
  // strength or consent. The existing dataset and dates stay intact.
  const examples={
    p262:['Investment partner','Meet founders building software for local businesses.',['Peers'],['Feedback','Mentoring'],'A friend connected Iván with the Collective in January.','Call','Iván offered feedback on a pitch deck and asked for a short summary first.','Send the one-page workshop outline',2],
    p1:['Engineering manager','Help new builders find mentors and host Growth night.',['People to hire','Peers'],['Jobs','Volunteer time'],'Met through a friend at the first social.','Meeting','Reviewed the welcome table schedule for Growth night.','Confirm the two greeters',1],
    p5:['Community programs lead','Introduce biotech teams to local schools.',['A way to give back'],['Introductions','Teaching a workshop'],'Joined through a friend in November.','Volunteer contribution','Shared two options for a company tour.','Confirm available dates for the tour',-1],
    p7:['Product designer','Find an advisor for a first product launch.',['Mentorship','Customers or pilots'],['Feedback'],'Came through a referral.','Lunch or coffee','Asked for feedback on the pilot plan.','Check whether a mentor would be helpful',4],
    p10:['Software engineer','Run a practical workshop for new developers.',['A way to give back'],['Mentoring','Teaching a workshop'],'Met during a community event.','Email','Shared an outline for a beginner workshop.','Review the proposed workshop dates',7],
    p378:['Director of people','Meet candidates for the next hiring round.',['People to hire'],['Jobs','Feedback'],'Connected through a partner group.','Call','Asked about the next recruiting event.','Share the fall calendar',3]
  };
  if(L.sample)for(const [pid,[job,goal,needs,offers,origin,type,note,next,offset]] of Object.entries(examples)){
    const p=P[pid],date=add(NOW,-(Number(pid.slice(1))%6+3));if(pid==='p262')p.initialLane='l3';
    Object.assign(p,{job,goal,needs,offers,origin,reviewed:date,language:'English and Spanish',preference:'Small groups',activity:[{type,note,date,by:p.owner}]});
    const a={id:'follow'+pid,text:next,ref:pid,owners:[p.owner],status:'Open',done:null,source:'Person record',raised:date,due:add(NOW,offset)};
    L.actions.push(a);
  }
  let profileTab='overview';
  const personalActions=id=>L.actions.filter(a=>actionFor(a,id)&&['Open','Stuck'].includes(a.status)).sort((a,b)=>a.due-b.due);
  const latestActivity=p=>Math.max(p.lastSeen||0,p.joined||0,p.activity?.[0]?.date||0);
  function nextDue(p){
    const c=st.organizer.cards[p.id],d=personalActions(p.id)[0]?.due;
    return (c?.due&&!c.done&&(!d||c.due<d)?c.due:d)||null;
  }
  function followMatch(p,mode){
    const d=nextDue(p);
    return mode==='intro'?p.intro:mode==='none'?!d:mode==='open'?!!d:mode==='late'?d&&d<NOW:d&&d>=NOW&&d<=add(NOW,7);
  }
  const trackingBrief=p=>{
    const a=personalActions(p.id)[0];
    return a?`<div class="np-next"><b>Next · ${esc(who(a.owners[0]))} · ${fd(a.due)}</b><br>${esc(a.text)}</div>`:'';
  };
  function pendingHTML(p){
    const list=personalActions(p.id);
    return list.map(a=>`<div class="pd-action"><div><strong>${esc(a.text)}</strong><small class="${a.due<NOW?'pd-late':''}">${esc(names(a.owners))} · ${fd(a.due)} · ${esc(dueText(a.due))}${a.status==='Stuck'?' · Stuck':''}</small></div><button class="btn sm" data-act="pdone|${a.id}">Done</button></div>`).join('');
  }

  // Log a meeting once. Contacts share the same entry. The original company
  // stays attached if someone later changes employers.
  const historyState={id:'',mode:'list',category:'',participant:'',index:0,period:''};
  const companyLog=L.activity||[];
  const orgKey=p=>['between roles','self-employed'].includes(normalize(p.org))?'':normalize(p.org);
  const companyAtEntry=ids=>Object.fromEntries(ids.filter(id=>P[id]).map(id=>[id,orgKey(P[id])]));
  if(L.sample)L.intros.forEach(i=>i.atCompany=companyAtEntry([i.from,i.to,i.via]));
  if(L.sample)for(const p of L.people){
    for(const x of p.activity||[]){
      x.company=orgKey(p);x.people=[p.id];companyLog.push(x);
    }
  }
  if(L.sample)for(const a of L.actions)if(P[a.ref])a.company=orgKey(P[a.ref]);
  // Additional demo conversations for the company handoff example.
  function addConversation(company,people,type,by,date,note){
    const x={id:L.newId('log'),company:normalize(company),people,type,by,date,note};
    companyLog.unshift(x);
    for(const pid of people)P[pid].activity=[x,...(P[pid].activity||[])].sort((a,b)=>b.date-a.date);
    return x;
  }
  if(L.sample){
  addConversation('Brightwater Capital',['p705','p377'],'Meeting','brian',add(NOW,-13),'Bruno and Javier asked for a short description of the pitch round and the time commitment for judges.');
  addConversation('Brightwater Capital',['p681'],'Email','maria',add(NOW,-5),'Carlos shared the topics his team can cover at a founder workshop.');
  addConversation('Brightwater Capital',['p262','p681'],'Call','brian',add(NOW,-2),'Iván and Carlos reviewed the proposed session. They requested one example pitch to discuss with the group.');
  }
  const actionFor=(a,id)=>a.ref===id||a.people?.includes(id);
  const actionAtCompany=(a,o)=>('company' in a?a.company===normalize(o.name):a.ref===o.id||P[a.ref]&&orgKey(P[a.ref])===normalize(o.name));
  const historyKinds={contact:'Conversations',intro:'Introductions',task:'Follow-ups',event:'Participation',record:'Record updates',business:'Company activity'};
  const displayNames=ids=>ids.map(id=>record(id)?.name).filter(Boolean).join(', ');
  const companyOf=(p)=>orgsFor(p).find(o=>normalize(o.name)===orgKey(p));
  function historyEntries(r){
    const org=isOrg(r.id),key=org?normalize(r.name):'',rows=[];
    function put(d,kind,title,note,people=[],by='',source='',context=''){
      if(!d||d>=add(NOW,1))return;
      const names=distinct(people.filter(pid=>P[pid]));
      rows.push({d,kind,title,note,people:names,by,source,context});
    }
    if(org){
      for(const e of r.edits||[])put(e.date,'record','Organization updated',e.note);
      put(r.since,'business','Relationship started',r.name+' joined the organization directory.',[],r.owner);
      if(r.askedOn)put(r.askedOn,'business','Company outreach',[r.ask,r.answer].filter(Boolean).join(' · '),[],r.owner);
      if(r.consentOn)put(r.consentOn,'business','Listing permission','Written consent received.',[],r.owner);
      for(const d of L.deals.filter(d=>normalize(d.org)===key)){
        const summary=pkgName(d.pkg)+' · '+money(d.amount);
        put(d.askedOn,'business','Sponsorship request',summary,[],d.owner);
        put(d.pledged,'business','Sponsorship pledged',summary,[],d.owner);
        put(d.received,'business','Payment received',summary,[],d.owner);
      }
    }else if(!B[r.id]){
      put(r.joined,'record',r.formOnly?'Intake recorded':'Contact added',r.found);
      for(const x of r.edits||[])put(x.date,'record','Profile updated',x.note);
      for(const id of r.checkins)put(E[id].date,'event','Checked in',E[id].name,[],'','event:'+id);
      for(const v of L.pastRoles.filter(v=>v.people.includes(r.id)&&!v.noShow.includes(r.id)))put(E[v.event].date,'event','Volunteered',v.role+' · '+E[v.event].name,[],'','event:'+v.event);
      for(const x of L.inbox.filter(x=>x.pid===r.id))put(x.at,'record','Website form',FORM[x.form].name,[],x.owner);
    }
    for(const i of (org?L.intros:related(r.id))){
      const people=distinct([i.from,i.to,i.via].filter(pid=>P[pid]));
      if(org&&!people.some(pid=>i.atCompany?.[pid]===key))continue;
      const participants=org?people.filter(pid=>i.atCompany[pid]===key):people;
      const note=recordRequest(i)+' Connector · '+record(i.via).name;
      for(const [d,title] of [[i.met,'Met'],[i.introduced,'Introduced'],[i.offered,'Offered'],[i.closed,'Closed'],[i.asked,'Requested']]){
        if(d)put(d,'intro',title,note+(title==='Met'&&i.outcome?' · '+i.outcome:''),participants,i.via,'intro:'+i.id);
      }
      for(const u of i.updates||[])put(u.date,'intro','Introduction follow-up',u.text,participants,i.via,'intro:'+i.id);
    }
    for(const a of L.actions.filter(a=>org?actionAtCompany(a,r):actionFor(a,r.id))){
      const people=a.people||[a.ref];
      if(a.done)put(a.done,'task','Follow-up completed',a.text,people,a.owners[0]);
      put(a.raised,'task','Follow-up assigned',a.text+' · Due '+fdy(a.due),people,a.owners[0]);
    }
    const records=org?companyLog.filter(x=>x.company===key):B[r.id]?companyLog.filter(x=>x.by===r.id):r.activity||[];
    for(const x of records)put(x.date,'contact',x.type,x.note,x.people,x.by,'',x.company);
    const rank={contact:0,task:1,business:2,intro:3,event:4,record:5};
    return rows.sort((a,b)=>dayOnly(b.d)-dayOnly(a.d)||rank[a.kind]-rank[b.kind]);
  }
  function orgProfile(o){
    return organizationRecord(o);
  }


  let unmountActivities=null;
  function attachActivities(){
    unmountActivities?.();unmountActivities=null;
    const surface=$('#drawer .hx-map');
    if(!surface)return;
    const tools=$('#drawer .drag-tools'),core=$('.hx-core',surface);
    let release=null,lastSize='';
    const draw=()=>{
      const W=surface.clientWidth,H=surface.clientHeight;
      if(!W||!H||lastSize===W+'x'+H)return;
      lastSize=W+'x'+H;release?.();
      const cards=[...surface.querySelectorAll('.hx-node')];
      const nodes=[core,...cards].map((el,i)=>{
        el.style.transform='';
        const rect=el.getBoundingClientRect(),base=surface.getBoundingClientRect();
        const x=rect.left+rect.width/2-base.left,y=rect.top+rect.height/2-base.top;
        return {el,x,y,originX:x,originY:y,center:i===0};
      });
      const a=nodes[0],lines=surface.querySelectorAll('svg > path');
      const edges=nodes.slice(1).map((b,i)=>({a,b,line:lines[i]}));
      $('svg',surface).setAttribute('viewBox',`0 0 ${W} ${H}`);
      function repaint(){
        for(const n of nodes){
          n.el.style.transform=`translate(${n.x-n.originX}px,${n.y-n.originY}px) ${n.center?'translate(-50%,-50%)':'translateY(-50%)'}`;
        }
        for(const {b,line} of edges){
          const vertical=Math.abs(a.x-b.x)<b.w/2+5,up=a.y<b.y;
          const side=vertical?0:b.x<a.x?1:-1;
          b.el.classList.toggle('port-top',vertical&&up);
          b.el.classList.toggle('port-bottom',vertical&&!up);
          b.el.classList.toggle('port-inner',!vertical&&(b.el.classList.contains('left')?side<0:side>0));
          const x=b.x+side*b.w/2,y=b.y+(vertical?(up?-1:1)*b.h/2:0);
          line.setAttribute('d','M'+a.x+' '+a.y+' '+cardWire(nodes,a,b,a.x,a.y,x,y,W,H));
        }
      }
      release=movableMap({type:'history',surface,tools,nodes,edges,key:surface.dataset.layout,repaint});
    };
    draw();
    const observer=new ResizeObserver(draw);observer.observe(surface);
    unmountActivities=()=>{observer.disconnect();release?.();};
  }


  function historyPanel(r){
    const h=historyState,org=isOrg(r.id),all=historyEntries(r);
    if(h.id!==r.id)Object.assign(h,{id:r.id,mode:'list',category:'',participant:'',index:0,period:''});
    const people=org?distinct([...orgMembers(r).map(p=>p.id),...all.flatMap(x=>x.people)]).filter(id=>P[id]).map(id=>P[id]).sort(byName):[];
    const rows=all.filter(x=>(!h.category||x.kind===h.category)&&(!h.participant||x.people.includes(h.participant))&&(!h.period||diff(dayOnly(x.d),NOW)<Number(h.period)));
    h.index=Math.max(0,Math.min(rows.length-1,h.index));
    const isMap=h.mode==='map',size=isMap?6:15,start=Math.floor(h.index/size)*size,show=rows.slice(start,start+size);
    const column=x=>org?(x.people.length?displayNames(x.people):'Company'):x.kind==='intro'?record(x.by)?.name:x.by?record(x.by)?.name:x.kind==='event'?x.note:'Latinos in Tech';
    const eventTitle=x=>x.kind==='intro'&&['Requested','Offered'].includes(x.title)?'Intro '+x.title.toLowerCase():x.title;
    const tie=tieToCollective(r.id);
    const prior=r.y2026?' · Includes '+plural(r.y2026,'check-in')+' from 2026 without individual dates':'';
    const controls=`<p class="tie-summary"><b>LiTC connection</b> · ${esc(tie.detail)}${esc(prior)}</p><div class="hx-tools"><div class="nm-switch" role="group" aria-label="Contact history view">${[['list','Timeline','log'],['map','Map','map']].map(([k,t,ic])=>`<button data-hx="mode" data-value="${k}" aria-pressed="${h.mode===k}">${icon(ic)}${t}</button>`).join('')}</div>
      <select data-hfilter="category" aria-label="Filter activity type">${mapOptions({'':'All activity',...Object.fromEntries(Object.entries(historyKinds).filter(([key])=>all.some(x=>x.kind===key)))},h.category)}</select>
      <select data-hfilter="period" aria-label="Filter history by date">${mapOptions({'':'All dates','30':'Last 30 days','90':'Last 90 days','365':'Last 12 months'},h.period)}</select>
      ${org&&people.length?`<select data-hfilter="participant" aria-label="Filter company history by contact">${mapOptions({'':'All contacts',...Object.fromEntries(people.map(p=>[p.id,p.name]))},h.participant)}</select>`:''}</div>`;
    if(!show.length)return controls+`<div class="hx-empty"><b>${all.length?'No activity matches these filters.':'No contact history yet.'}</b>${all.length?'<button class="btn sm" data-hx="clear">Clear filters</button>':`<button class="btn sm" data-open="relate:${r.id}">Log the first activity</button>`}</div>`;
    const pager=`<div class="hx-page"><span>${start+1}–${start+show.length} of ${rows.length} · Newest first</span>${isMap?dragTools('history'):''}${rows.length>size?`<button class="n-btn" data-hx="index" data-value="${start-size}" ${start?'':'disabled'} aria-label="Newer entries">${icon('back')} Newer</button><button class="n-btn" data-hx="index" data-value="${start+size}" ${start+size<rows.length?'':'disabled'} aria-label="Older entries">Older ${icon('arrow')}</button>`:''}</div>`;
    const detail=(x,j,list)=>{
      const firm=!org&&x.context&&affiliations().find(o=>normalize(o.name)===x.context);
      const names=x.people.filter(id=>id!==r.id);
      return `<article class="hx-detail" data-row="${j}"><div class="hx-title"><div><small>${fdy(x.d)} · ${historyKinds[x.kind]}</small><b>${esc(eventTitle(x))}${x.by?' · '+esc(record(x.by)?.name||who(x.by)):''}</b></div>
        ${list?`<button class="n-btn" data-hx="locate" data-value="${j}" aria-label="Show ${esc(x.title)} on history map">${icon('map')}</button>`:''}</div>
        ${names.length&&x.kind!=='intro'?`<div class="hx-people">${names.map(id=>`<button class="lk" data-act="history|${id}">${esc(P[id].name)}</button>`).join('')}</div>`:''}
        <p>${esc(x.note)}</p>
        ${x.source?`<button class="lk s" data-open="${x.source}">Open ${x.kind==='intro'?'introduction':'event'} ${icon('arrow')}</button>`:''}
        ${!org&&firm?`<button class="lk s" data-act="history|${firm.id}">${esc(firm.name)} history ${icon('arrow')}</button>`:''}
      </article>`;
    };
    if(!isMap)return controls+pager+recordTimeline(r,show,start);
    const positions=[[],[[-1,50]],[[-1,50],[1,50]],[[-1,26],[1,50],[-1,74]],[[-1,26],[1,26],[-1,74],[1,74]],[[-1,17],[1,26],[-1,50],[1,74],[-1,83]],[[-1,17],[1,17],[-1,50],[1,50],[-1,83],[1,83]]][show.length];
    const viewKey=JSON.stringify(['history',r.id,h.category,h.period,h.participant,start,show.map(x=>[+x.d,x.title,x.by,x.source,x.people])]);
    const graph=`<div class="hx-map ${net.theme}" data-layout="${esc(viewKey)}"  role="group" aria-label="Select a dated activity to see its details">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${positions.map(([side,y],j)=>`<path class="${start+j===h.index?'chosen':''}" d="M50 50 C${50+side*11} 50 ${50+side*6} ${y} ${50+side*25} ${y}"/>`).join('')}</svg>
      <div class="hx-core">${TILE}<b>Latinos in Tech<br>Collective</b></div>
      ${show.map((x,j)=>`<button class="hx-node ${positions[j][0]>0?'right':'left'}" style="top:${positions[j][1]}%" data-hx="index" data-value="${start+j}" aria-pressed="${j+start===h.index}" title="${esc([fdy(x.d),eventTitle(x),column(x)].join(' · '))}"><small>${fdy(x.d)}</small><strong>${esc(eventTitle(x))}</strong><span>${esc(column(x))}</span></button>`).join('')}
    </div>`;
    return controls+pager+graph+`<div aria-live="polite">${detail(rows[h.index],h.index,false)}</div>`;
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-hx]');if(!b||role!=='board')return;
    const h=historyState,{hx,value}=b.dataset;
    if(hx==='clear')Object.assign(h,{participant:'',category:'',period:'',index:0});
    if(hx==='mode')h.mode=value;
    if(hx==='locate')h.mode='map';
    if(hx==='index'||hx==='locate')h.index=Number(value);
    refreshDrawer();
    const target=h.mode==='list'?$('.hx-list [data-row="'+h.index+'"]'):$('.hx-node[aria-pressed=true]')||$('.hx-page');
    if(target){
      if(target.matches('button'))target.focus({preventScroll:true});
      const rect=target.getBoundingClientRect();
      if(hx==='locate'||rect.top<52||rect.bottom>window.innerHeight-10)target.scrollIntoView({block:'center'});
    }
  });
  document.addEventListener('change',e=>{
    const key=e.target.dataset.hfilter;
    if(!key||role!=='board')return;
    historyState[key]=e.target.value;historyState.index=0;refreshDrawer();
    $('[data-hfilter="'+key+'"]')?.focus({preventScroll:true});
  });


  function contactProfile(p,participation){
    return personRecord(p,participation);
  }
  const netItemProfile=(o,p)=>`<button class="net-item" data-open="org:${o.id}">${avatar(o.id)}<span><b>${esc(o.name)}</b><small>${p.id===o.contact?'Main contact':'Affiliated'} · Open company</small></span>${icon('arrow')}</button>`;
  const pdField=(label,k,v='',type='text',req=false,extra='')=>`<label>${label}<input type="${type}" name="${k}" value="${esc(v)}" maxlength="130" ${req?'required':''} ${extra}></label>`;
  const pdSelect=(label,k,v,items,optional=true)=>`<label>${label}<select name="${k}" ${optional?'':'required'}>${optional?'<option value="">Not recorded</option>':''}${items.map(a=>{let [value,t]=Array.isArray(a)?a:[a,a];return `<option value="${esc(value)}" ${v===value?'selected':''}>${esc(t)}</option>`;}).join('')}</select></label>`;
  const pdText=(label,k,v='',req=false)=>`<label>${label}<textarea rows="3" name="${k}" maxlength="700" ${req?'required':''}>${esc(v)}</textarea></label>`;
  const pdEnd=(p,button)=>`<p hidden class="pd-err" role="alert"></p><div class="person-tools"><button type="submit" class="btn sm ember">${button}</button><button type="button" class="btn sm" data-open="${isOrg(p.id)?'org':'person'}:${p.id}">Cancel</button></div></form>`;
  function activityForm(p){
    const org=isOrg(p.id),people=org?orgMembers(p).sort(byName):[],owner=p.owner||'rob';
    const firms=org?[]:orgsFor(p);
    const context=org?(people.length?`<fieldset class="hx-person-opts"><legend>Who took part?</legend>${people.map(person=>`<label class="pd-check"><input type="checkbox" name="participant" value="${person.id}">${esc(person.name)}</label>`).join('')}</fieldset><p class="mut s">Choose everyone who attended. Leave unchecked for a company-only entry.</p>`:'<p class="mut s">This activity will be saved on the company record.</p>'):
      firms.length?pdSelect('Also show on company history','company',orgKey(p)||'_solo',[['_solo','Contact only'],...firms.map(o=>[normalize(o.name),o.name])],false):'';
    return `<p class="kick">Log activity</p><h2>${esc(p.name)}</h2><p class="mut s">Record what happened and what you promised.${L.sample?' Demo date · '+fdy(NOW):''}</p><form data-pd="activity" data-id="${p.id}" class="pd-form">
      <div class="pd-grid">${pdSelect('Activity','kind','Conversation',kinds,false)}${pdField('Date','date',iso(NOW),'date',true,'max="'+iso(NOW)+'"')}</div>
      ${context}${pdSelect('E-Board contact','by',owner,boardOpts(),false)}
      ${pdText('What happened?','note','',true)}
      <h3>Next step <small>Optional</small></h3>
      ${pdField('Action','next')}
      <div class="pd-grid">${pdSelect('Assigned to','owner',owner,boardOpts(),false)}${pdField('Due date','due','','date')}</div>
      <p class="mut s">A dated follow-up appears in Projects → Actions and on the linked records.</p>${pdEnd(p,'Save activity')}`;
  }
  function profileForm(p){
    return editPersonRecord(p);
  }


  document.addEventListener('submit',ev=>{
    const form=ev.target;if(!form.dataset.pd)return;ev.preventDefault();
    const p=record(form.dataset.id);if(role!=='board'||!p)return;
    const data=new FormData(form),v=k=>String(data.get(k)||'').trim();
    const err=message=>{const el=$('.pd-err',form);el.hidden=false;el.textContent=message;el.scrollIntoView({block:'nearest'});};
    kbInit();const c=st.organizer.cards[p.id];
    let undo,msg;
    if(form.dataset.pd==='edit'){
      return savePersonRecord(p,form,data,v,err);
    }else{
      if(!v('note'))return err('Summarize the conversation or activity.');
      if(!!v('next')!==!!v('due'))return err('Enter both an action and due date, or leave both blank.');
      if(v('due')&&v('due')<v('date'))return err('The due date must be on or after the activity.');
      const org=isOrg(p.id),participants=org?distinct(data.getAll('participant')).filter(id=>P[id]):[p.id];
      const company=org?p.name:v('company')==='_solo'?'':v('company');
      const activity=addConversation(company,participants,v('kind'),v('by'),toDate(v('date')),v('note'));
      let task;
      if(v('next')){
        task={id:L.newId('followup'),ref:p.id,company:activity.company,people:participants,text:v('next'),raised:NOW,source:org?'Company record':'Person record',due:toDate(v('due')),owners:[v('owner')],status:'Open',done:null};
        L.actions.unshift(task);
      }
      undo=()=>{
        for(const pid of participants)if(P[pid])P[pid].activity=P[pid].activity.filter(a=>a!==activity);
        if(companyLog.includes(activity))companyLog.splice(companyLog.indexOf(activity),1);
        if(task&&L.actions.includes(task))L.actions.splice(L.actions.indexOf(task),1);
      };
      msg=task?'Activity saved and follow-up assigned.':'Activity saved.';
    }
    kbInit();render({keepScroll:true});openDrawer(isOrg(p.id)?'org':'person',p.id,profileTab==='history'&&form.dataset.pd==='activity'?'history':'overview');
    toast(msg,undo);
  });


  // ---------- People ----------
  const personName = p => `<span class="contact-cell">${profileBadge(p)}<span><b>${esc(p.name)}</b><small>${esc([p.job,p.org||(cur==='board'?p.cats[0]||p.found:p.email),p.city].filter(Boolean).join(' · '))}</small></span></span>`;
  function profileControls(p) {
    kbInit();
    const c=st.organizer.cards[p.id];
    return `<div class="person-tools">${mapLink(p.id)}<button class="btn sm" data-act="kbopen|${p.id}">${icon('board')}${esc(laneFor(p.id).title)}</button>
      <button class="btn sm" data-act="new|intro|${p.id}">Log request</button></div>
      ${c.note||c.due ? `<p class="s">${c.due?`<b>${c.done?'Completed':'Follow up'} · ${fdy(c.due)}</b> `:''}${esc(c.note)}</p>`:''}`;
  }
  function personMatch(p,lane) {
    const s=st.people;
    return (!s.gap||missingField(p,s.gap))&&(!s.stage || p.stage===s.stage) && (!s.lane || lane===s.lane) && (!s.owner || p.owner===s.owner) &&
      (!s.city||s.city===p.city)&&(!s.need||p.needs?.includes(s.need))&&(!s.offer||p.offers?.includes(s.offer))&&
      (!s.follow||followMatch(p,s.follow))&&(!s.cat || p.cats.includes(s.cat)) && (!s.bring || p.bring===s.bring) && (!s.q || normalize([p.name,p.preferred,p.phone,p.industry,p.language,p.org,p.email,p.city,p.job,p.skills,...(p.needs||[]),...(p.offers||[])].join(' ')).includes(normalize(s.q)));
  }
  function vPeople() {
    const s=st.people, board=cur==='board', groups=lanes();
    const rows=L.people.filter(p=>personMatch(p,laneFor(p.id).id)).sort((a,b)=>(['open','late','due'].includes(s.follow)?nextDue(a)-nextDue(b):0)||latestActivity(b)-latestActivity(a) || a.name.localeCompare(b.name));
    const opt=(key,title,list)=>`<select aria-label="${title}" id="people-${key}" data-fi="people|${key}"><option value="">${title}</option>${list.map(([v,t])=>`<option value="${esc(v)}" ${s[key]===v?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
    const tools=crmHeader(board?'Contact board':'People') + `<div class="contact-filter">
      <label class="net-find">${icon('find')}<input id="people-q" aria-label="Search contacts" type="search" data-fi="people|q" value="${esc(s.q)}" placeholder="Name, company, role or skill"></label>
      ${opt('lane','Board stage',groups)}${opt('stage','Participation',L.STAGES.map(x=>[x,x]))}${opt('cat','Category',L.CATS.map(x=>[x,x]))}
      ${opt('bring','What they bring',L.BRING.map(b=>[b.id,b.name]))}${opt('owner','Owner',boardOpts())}
      ${opt('city','All cities',cityList().map(x=>[x,x]))}${opt('need','Needs',needList.map(x=>[x,x]))}${opt('offer','Offers',offerList.map(x=>[x,x]))}
      ${opt('follow','Follow-up',[['due','Due this week'],['late','Overdue'],['open','All open'],['none','None scheduled'],['intro','Open to introductions']])}
      ${opt('gap','Missing details',gapItems)}${['lane','stage','cat','owner','bring','q','city','need','offer','follow','gap'].some(k=>s[k])?'<button class="lk s" data-act="clearpeople">Clear</button>':''}
      <span class="mut s">${rows.length} of ${L.people.length}</span></div>`;
    if(board) return tools+vStoryboard();
    const size=30; s.page=Math.min(s.page,Math.max(0,Math.ceil(rows.length/size)-1));
    return tools + (!rows.length ? '<p>No matching contacts. Try a different filter.</p>' : tbl([
      {h:'Person',f:personName},
      {h:'Board stage',f:p=>{const lane=laneFor(p.id);return `<button class="stage-label ${lane.id}" data-act="kbopen|${p.id}">${esc(lane.title)}</button>`;}},
      {h:'Role',f:p=>esc(p.cats.join(', ') || '—')},
      {h:'Last contact',f:p=>`<button class="lk s" data-act="history|${p.id}" aria-label="Contact history for ${esc(p.name)}">${p.activity?.length?esc(fd(p.activity[0].date)):'History'}</button>`},
      {h:'Participation',f:p=>esc(p.stage)},
      {h:'Owner',f:p=>esc(who(p.owner))},
      {h:'Follow-up',f:p=>{const c=st.organizer.cards[p.id];const d=nextDue(p);return d?`<span class="${d<NOW?'pd-late':''}">${fd(d)}</span>`:c.done?'Complete':'—';}},
      {h:'Network',f:p=>`<button class="map-jump" data-act="mapfocus|${p.id}" aria-label="Show ${esc(p.name)} on map">${icon('map')} ${related(p.id).length||'View'}</button>`}
    ],rows.slice(size*s.page,size*(s.page+1)),p=>'person:'+p.id)+pager('people',rows.length,size)) + why('people');
  }

  function stageHist(p) {
    const dates = [];
    for (let k = 0; k < p.y2026; k++) dates.push(null);
    p.checkins.forEach(e => dates.push(E[e].date));
    const steps = [['Contact', p.joined]];
    if (p.ci >= 1) steps.push(['Attendee', dates[0]]);
    if (p.ci >= 3) steps.push(['Regular', dates[2]]);
    const pw = L.pathway.find(x => x.pid === p.id);
    if (pw) steps.push(['Volunteer', pw.offered]);
    if (pw && pw.step === 'Confirmed lead') steps.push(['Lead', pw.confirmedOn]);
    return `<ol class="steps">${steps.map(([s, d]) => `<li><b>${s}</b><span class="mut s">${d ? fdy(d) : 'In 2026'}</span></li>`).join('')}</ol>`;
  }
  const introLine = i => `<li>${pl(i.from)} asked to meet ${pl(i.to)}, through ${ownerLink(i.via)}. <span class="mut s">${esc(i.dir)} · ${esc(i.stage)}${i.outcome ? ' · ' + esc(i.outcome) : ''} · ${fd(i.asked)}</span></li>`;

  const stageDay = (i, g) => g === 'Met' ? i.met : g === 'Introduced' ? i.introduced : g === 'Offered' ? i.offered : g === 'Not a fit' ? i.closed : i.asked;
  const stageCls = g => g === 'Met' ? 'met' : g === 'Introduced' ? 'int' : g === 'Not a fit' ? 'nofit' : 'open';
  // ---------- Partners and groups ----------
  function vPartners() {
    const s = st.partners;
    const types = ['Community group', 'Student chapter', 'ERG', 'Company', 'Investor', 'Public agency', 'Media', 'Local business', 'Vendor'];
    const grp = L.orgs.filter(o => o.dir);
    const directory=affiliations(),query=normalize(s.q);
    types.push('Listed on profiles');
    const rows=directory.filter(o=>(!s.type||o.type===s.type)&&(!query||normalize([o.name,o.sector,o.about,o.region,o.email,P[o.contact]?.name].join(' ')).includes(query)||orgMembers(o).some(p=>normalize(p.name).includes(query))));
    return head('Organizations', `${L.orgs.length} organizations we work with and ${directory.length-L.orgs.length} more linked through people’s profiles.`) + why('partners') +
      figs([[String(grp.filter(o => o.listed).length), 'groups listed in the directory, each with written consent'], [String(grp.filter(o => o.dir === 'Asked for written consent').length), 'groups waiting on written consent'], [String(grp.filter(o => o.dir === 'Prefers not to be listed').length), 'group that prefers not to be listed'], [String(L.orgs.filter(o => o.nextOn && diff(NOW, o.nextOn) <= 14).length), 'next steps due in the next two weeks']]) +
      `<div class="org-search">${opsFind('partners|q',s.q||'','Search organizations or people')}<span>${rows.length} of ${directory.length}</span></div>`+
      chips('partners', 'type', [['', 'All']].concat(types.map(t => [t, t === 'ERG' ? 'Employee groups' : t])), 'Filter by type') +
      tbl([
        { h: 'Organization', f: o => `<b>${esc(o.name)}</b><small>${esc(o.sector||o.type)} · <button class="lk s" data-act="history|${o.id}">History</button></small>` },
        { h: 'Contact', f: o => o.contact ? esc(P[o.contact].name) : esc(plural(orgMembers(o).length,'linked contact')) },
        { h: 'Our owner', f: o => esc(who(o.owner)) },
        { h: 'Last ask and answer', f: o => !o.askedOn?'—':`${esc(o.ask)}<small>${esc(o.answer)}, ${fd(o.askedOn)}</small>` },
        { h: 'Next step', f: o => !o.nextOn?'—':`${esc(o.next)}<small>${esc(dueText(o.nextOn))}</small>` },
        { h: 'Directory', f: o => o.dir ? esc(o.dir) : '<span class="mut">Not a group</span>' },
      ], rows, o => 'org:' + o.id);
  }

  // ---------- Sponsors ----------
  function vSponsors() {
    const m = measures();
    const open = 100000 - m.rec - m.pled - m.asked;
    const evName = d => d.event ? E[d.event].name : 'The whole year';
    return head('Sponsors', 'Five packages add up to $100K. Every pledge, invoice and payment is tracked against them.') + why('sponsors') + `
      <div class="spon">${sbar([[m.rec / 1e5, ''], [m.pled / 1e5, 'l2'], [m.asked / 1e5, 'l3']], 'xl')}
      <div class="spon-l"><span><b>${k$(m.rec)}</b> received</span><span><b>${k$(m.pled)}</b> pledged, not yet paid</span><span><b>${k$(m.asked)}</b> asked, waiting on an answer</span><span><b>${k$(open)}</b> not yet asked</span></div></div>
      <h2>Packages</h2>` +
      tbl([
        { h: 'Package', f: k => `<b>${esc(k.name)}</b>` },
        { h: 'Each', n: true, f: k => money(k.amount) },
        { h: 'Slots', n: true, f: k => String(k.slots) },
        { h: 'Received', n: true, f: k => String(L.deals.filter(d => d.pkg === k.id && d.stage === 'Received').length) },
        { h: 'Pledged', n: true, f: k => String(L.deals.filter(d => d.pkg === k.id && d.stage === 'Pledged').length) },
        { h: 'Asked', n: true, f: k => String(L.deals.filter(d => d.pkg === k.id && d.stage === 'Asked').length) },
        { h: 'Total', n: true, f: k => money(k.amount * k.slots) },
      ], L.PACKAGES) + `<h2>Pipeline</h2>` +
      tbl([
        { h: 'Organization', f: d => `<b>${esc(d.org)}</b><small>${esc(pkgName(d.pkg))}</small>` },
        { h: 'For', f: d => esc(evName(d)) },
        { h: 'Stage', f: d => pill(d.stage, d.stage === 'Asked' ? 't-attention' : d.stage === 'Received' ? 't-complete' : 't-on_track') },
        { h: 'Amount', n: true, f: d => money(d.amount) },
        { h: 'Owner', f: d => esc(who(d.owner)) },
        { h: 'Where it stands', f: d => esc(d.stage === 'Received' ? `Paid ${fd(d.received)}` : d.stage === 'Pledged' ? (d.note || `Pledged ${fd(d.pledged)}`) : `Asked ${fd(d.askedOn)}. Answer due ${fd(d.answerBy)}`) },
      ], L.deals.slice().sort((a, b) => ['Asked', 'Pledged', 'Received'].indexOf(a.stage) - ['Asked', 'Pledged', 'Received'].indexOf(b.stage)), d => 'deal:' + d.id) +
      `<h2>Partner reports</h2><p class="mut">Each event’s sponsors get a report within a week: who came, photos, and what their money paid for.</p>` +
      tbl([
        { h: 'Event', f: r => esc(r[0].name) },
        { h: 'Sponsors', f: r => esc(L.deals.filter(d => d.event === r[0].id && d.stage === 'Received').map(d => d.org).join(', ')) },
        { h: 'Report sent', f: r => esc(fd(r[1])) },
        { h: 'Days after', n: true, f: r => String(diff(r[0].date, r[1])) },
        { h: 'Within a week', f: r => diff(r[0].date, r[1]) <= 7 ? 'Yes' : pill('Late', 't-attention') },
      ], Object.keys(L.REPORTS).map(id => [E[id], L.REPORTS[id]]));
  }

  // ---------- Venues ----------
  const hosted = v => L.EVENTS.filter(e => e.venue === v.id && e.date < NOW).sort((a, b) => b.date - a.date);
  const booked = v => L.EVENTS.filter(e => e.venue === v.id && e.date >= NOW);
  // ---------- Venues: where we have been, and the venue report (Dec 21) ----------
  // The map, the counts and the table all read the same filters. A pin is a town: its number is how many venues
  // there match the filters, and its colour is the furthest we have got with any of them there.
  const TOWN = {}; L.TOWNS.forEach(t => { TOWN[t.name] = t; });
  const VSTAT = [['been', 'Been there', 'We have held a night there'], ['booked', 'Booked', 'A night there is coming up'], ['scouted', 'Scouted', 'Priced or toured, not used yet']];
  const VSTAT_OF = Object.fromEntries(VSTAT.map(x => [x[0], x]));
  const vPast = v => hosted(v).map(e => ({ name: e.name, date: e.date, ev: e.id, guests: e.guests.length, with: '' })).concat((v.nights || []).filter(n => n.date < NOW)).sort((a, b) => b.date - a.date);
  const vSoon = v => booked(v).map(e => ({ name: e.name, date: e.date, ev: e.id, guests: 0, with: '' })).concat((v.nights || []).filter(n => n.date >= NOW)).sort((a, b) => a.date - b.date);
  const vStat = v => vPast(v).length ? 'been' : vSoon(v).length ? 'booked' : 'scouted';
  const SETN = { Coworking: ['coworking space', 'coworking spaces'], Corporate: ['corporate space', 'corporate spaces'], Library: ['library', 'libraries'], Outdoors: ['outdoor space', 'outdoor spaces'], Café: ['café', 'cafés'], 'Arts space': ['arts space', 'arts spaces'] };
  const setName = (t, n) => { const x = SETN[t] || [t.toLowerCase(), t.toLowerCase() + 's']; return `${n} ${n === 1 ? x[0] : x[1]}`; };
  const VCAP = [['60', '60 or more'], ['120', '120 or more'], ['200', '200 or more']];
  // skip: the filter left out, so a list of choices can count what each choice would show
  const vMatch = (v, skip) => { const s = st.venues; return (skip === 'town' || !s.town || v.town === s.town) && (skip === 'set' || !s.set || v.type === s.set) && (skip === 'status' || s.status === 'all' || vStat(v) === s.status) && (!s.kind || v.kind === s.kind) && (!s.step || v.step === 'Yes') && (!s.cap || v.cap >= Number(s.cap)); };
  const countBy = (rows, key) => { const m = new Map(); rows.forEach(v => { const k = key(v); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])); };
  function vSummary(rows) {
    const s = st.venues, n = rows.length, towns = new Set(rows.map(v => v.town).filter(Boolean)).size;
    const what = s.set ? setName(s.set, n) : plural(n, 'venue');
    const where = s.town ? `in ${s.town}` : `in ${plural(towns, 'town')}`;
    const nights = rows.reduce((a, v) => a + vPast(v).length, 0);
    const per = k => rows.filter(v => vStat(v) === k).length;
    if (!n) return 'No venue matches these filters.';
    if (s.status === 'been') { const last = rows.flatMap(v => vPast(v).map(x => [x, v])).sort((a, b) => b[0].date - a[0].date)[0]; return `We have been to ${what} ${where}, for ${plural(nights, 'night')}.${last ? ` The most recent was ${last[0].name} at ${last[1].name}, ${fdy(last[0].date)}.` : ''}`; }
    if (s.status === 'booked') return `${what.charAt(0).toUpperCase() + what.slice(1)} ${where} ${n === 1 ? 'has' : 'have'} a night booked.`;
    if (s.status === 'scouted') return `${what.charAt(0).toUpperCase() + what.slice(1)} ${where} ${n === 1 ? 'is' : 'are'} scouted: priced or toured, and not used yet.`;
    const bk = per('booked'), sc = per('scouted'), more = [bk ? `${bk} ${bk === 1 ? 'has a night' : 'have nights'} booked` : '', sc ? `${sc} ${sc === 1 ? 'is' : 'are'} scouted, not used yet` : ''].filter(Boolean);
    return `${what.charAt(0).toUpperCase() + what.slice(1)} ${where}. We have been to ${per('been') === n ? (n === 1 ? 'it' : `all ${n}`) : per('been') || 'none yet'}${nights ? `, for ${plural(nights, 'night')}` : ''}.${more.length ? ' ' + more.join(' and ').replace(/^./, x => x.toUpperCase()) + '.' : ''}`;
  }
  // Town labels are placed after the map is drawn, on its real size and the labels' real widths: right of the
  // pin, then left, below or above, and only where a label covers no pin, no other label, no title, and keeps
  // inside the Greater Boston circle (or out of it, for towns outside). A label that fits nowhere is left out;
  // its pin still says the town on hover and to screen readers.
  let vmRO = null;
  const VM_SIDES = ['is-r', 'is-l', 'is-b', 'is-t', 'is-br', 'is-bl', 'is-tr', 'is-tl'];
  function vmPlace(box) {
    const W = box.clientWidth, H = box.clientHeight, labs = [...box.querySelectorAll('.vm-lab')];
    labs.forEach(l => { l.classList.remove(...VM_SIDES); l.classList.add('is-off'); });
    if (!labs.length || W <= 520 || !H) return;
    const M = L.MAPS.ma, k = W / M.w, pad = 3;
    const ax = el => [parseFloat(el.style.left) / 100 * W, parseFloat(el.style.top) / 100 * H];
    const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
    const near = (r, cx, cy, cr) => Math.hypot(Math.max(r.x0, Math.min(cx, r.x1)) - cx, Math.max(r.y0, Math.min(cy, r.y1)) - cy) < cr;
    const inside = (r, cx, cy, cr) => [[r.x0, r.y0], [r.x1, r.y0], [r.x0, r.y1], [r.x1, r.y1]].every(([x, y]) => Math.hypot(x - cx, y - cy) <= cr);
    const C = { x: M.callout.x * k, y: M.callout.y * k, r: M.callout.r * k }, G = { x: M.ring.x * k, y: M.ring.y * k, r: M.ring.r * k };
    const dx = C.x - G.x, dy = C.y - G.y, d = Math.hypot(dx, dy), seg = [];
    for (let t = G.r; t <= d - C.r; t += 4) seg.push([G.x + dx / d * t, G.y + dy / d * t]);
    // A label may not cover a pin, must keep clear of other labels (more above and below, so two names never read as
    // one), and must sit nearer its own pin than any other, so no name is read as the wrong town's.
    const heads = [...box.querySelectorAll('.vm-pin')].map(p => { const [x, y] = ax(p); return { el: p, x, y: y - 18, x0: x - 13 - pad, x1: x + 13 + pad, y0: y - 31 - pad, y1: y + 1 + pad }; });
    const placed = [], gap = r => ({ x0: r.x0 - 4, x1: r.x1 + 4, y0: r.y0 - 7, y1: r.y1 + 7 });
    const dist = (r, px, py) => Math.hypot(Math.max(r.x0 - px, 0, px - r.x1), Math.max(r.y0 - py, 0, py - r.y1));
    const cl = box.querySelector('.vm-cl'); if (cl) { const b = box.getBoundingClientRect(), r = cl.getBoundingClientRect(); placed.push({ x0: r.left - b.left, x1: r.right - b.left, y0: r.top - b.top, y1: r.bottom - b.top }); }
    labs.sort((a, b) => b.dataset.n - a.dataset.n || a.textContent.localeCompare(b.textContent)).forEach(l => {
      const [x, y] = ax(l), w = l.offsetWidth + 2, h = l.offsetHeight + 2, core = !!l.dataset.core, own = l.previousElementSibling;
      const tries = [['r', x + 15, y - 25], ['l', x - 15 - w, y - 25], ['b', x - w / 2, y + 4], ['t', x - w / 2, y - 35 - h], ['br', x - 6, y + 4], ['bl', x + 6 - w, y + 4], ['tr', x - 6, y - 35 - h], ['tl', x + 6 - w, y - 35 - h]];
      for (const [side, x0, y0] of tries) {
        const r = { x0, x1: x0 + w, y0, y1: y0 + h };
        if (r.x0 < 2 || r.y0 < 2 || r.x1 > W - 2 || r.y1 > H - 2) continue;
        if (core ? !inside(r, C.x, C.y, C.r - 4) : near(r, C.x, C.y, C.r + 2) || near(r, G.x, G.y, G.r - 8) || seg.some(([px, py]) => px > r.x0 && px < r.x1 && py > r.y0 && py < r.y1)) continue;
        if (heads.some(hd => hd.el !== own && hit(hd, r)) || placed.some(b => hit(gap(b), r))) continue;
        const mine = dist(r, x, y - 18); if (heads.some(hd => hd.el !== own && dist(r, hd.x, hd.y) < mine + 8)) continue;
        placed.push(r); l.classList.remove('is-off'); l.classList.add('is-' + side); return;
      }
    });
  }
  function vmFit() {
    if (vmRO) { vmRO.disconnect(); vmRO = null; }
    const box = $('.vm-box'); if (!box) return;
    vmPlace(box);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (box.isConnected) vmPlace(box); });
    if (window.ResizeObserver) { let w = box.clientWidth; vmRO = new ResizeObserver(() => { if (Math.abs(box.clientWidth - w) > 1) { w = box.clientWidth; requestAnimationFrame(() => { if (box.isConnected) vmPlace(box); }); } }); vmRO.observe(box); }
  }
  // The map: Massachusetts with the inner core of Greater Boston drawn larger in a circle, or the United States.
  function venueMap(rows) {
    const s = st.venues, us = s.view === 'us', M = L.MAPS[us ? 'us' : 'ma'];
    const groups = {};
    rows.forEach(v => { const k = us ? 'Massachusetts' : v.town; if (k && (us || TOWN[k])) (groups[k] = groups[k] || []).push(v); });
    const at = k => { if (us) { const w = TOWN.Worcester.us; return [w[0], w[1], false]; } const t = TOWN[k]; return t.cl ? [t.cl[0], t.cl[1], true] : [t.ma[0], t.ma[1], false]; };
    const pct = (x, y) => `left:${(x / M.w * 100).toFixed(2)}%;top:${(y / M.h * 100).toFixed(2)}%`;
    const best = list => list.map(vStat).sort((a, b) => ['been', 'booked', 'scouted'].indexOf(a) - ['been', 'booked', 'scouted'].indexOf(b))[0];
    const pins = Object.entries(groups).sort((a, b) => at(a[0])[1] - at(b[0])[1]).map(([k, list]) => {
      const [x, y, core] = at(k), b = best(list), sel = !us && s.town === k, dim = !us && s.town && !sel;
      const parts = VSTAT.map(([id, lab]) => [lab, list.filter(v => vStat(v) === id).length]).filter(p => p[1]);
      const label = `${k}: ${plural(list.length, 'venue')}, ${parts.map(p => `${p[1]} ${lc(p[0])}`).join(', ')}`;
      const tip = `<span class="vm-tip" aria-hidden="true"><b>${esc(k)}</b>${list.slice().sort((a, b2) => ['been', 'booked', 'scouted'].indexOf(vStat(a)) - ['been', 'booked', 'scouted'].indexOf(vStat(b2))).slice(0, 5).map(v => `<span><i class="vm-dot is-${vStat(v)}"></i>${esc(v.name)}</span>`).join('')}${list.length > 5 ? `<span class="mut">and ${list.length - 5} more</span>` : ''}<span class="mut">${us ? 'Every venue so far is in Massachusetts' : sel ? 'Select again to see every town' : 'Select to see this town only'}</span></span>`;
      const tipSide = (x / M.w > 0.72 ? ' tip-r' : x / M.w < 0.22 ? ' tip-l' : '') + (y / M.h < 0.42 ? ' tip-d' : '');
      return `<button type="button" class="vm-pin is-${b}${sel ? ' is-sel' : ''}${dim ? ' is-dim' : ''}${core ? ' is-core' : ''}${tipSide}" style="${pct(x, y)}" ${us ? 'data-f="venues|view|ma"' : `data-f="venues|town|${esc(k)}"`} aria-pressed="${sel}" aria-label="${esc(label)}"><span class="vm-head"><span>${list.length}</span></span>${tip}</button>` +
        (us ? '' : `<span class="vm-lab is-off${dim ? ' is-dim' : ''}" style="${pct(x, y)}" data-n="${list.length}"${core ? ' data-core="1"' : ''} aria-hidden="true">${esc(k)}</span>`);
    }).join('');
    let base;
    if (us) base = `<path class="vm-land" d="${M.land}"/><path class="vm-line" d="${M.lines}"/><path class="vm-hi" d="${M.ma}"/>`;
    else {
      const c = M.callout, g = M.ring, dx = c.x - g.x, dy = c.y - g.y, d = Math.hypot(dx, dy);
      base = `<path class="vm-near" d="${M.near}"/><path class="vm-land" d="${M.land}"/><path class="vm-line" d="${M.lines}"/>` +
        `<circle class="vm-zoom" cx="${g.x}" cy="${g.y}" r="${g.r}"/><line class="vm-leader" x1="${g.x + dx / d * g.r}" y1="${g.y + dy / d * g.r}" x2="${c.x - dx / d * c.r}" y2="${c.y - dy / d * c.r}"/><circle class="vm-callout" cx="${c.x}" cy="${c.y}" r="${c.r}"/>`;
    }
    const cap = us ? 'Every venue so far is in Massachusetts. Other states show up here as we host there.' : 'The circle shows the towns within about 20 km of Boston, drawn larger and spaced out so every pin shows. Select a pin, or a town below, to see that town only.';
    const coreLab = us ? '' : `<span class="vm-cl" style="${pct(M.callout.x, M.callout.y - M.callout.r - 4)}" aria-hidden="true">Greater Boston</span>`;
    return `<figure class="vm" aria-labelledby="vm-cap"><div class="vm-box" style="aspect-ratio:${M.w} / ${M.h}"><svg viewBox="0 0 ${M.w} ${M.h}" aria-hidden="true" focusable="false">${base}</svg>${coreLab}${pins}</div><figcaption id="vm-cap" class="mut s">${esc(cap)}</figcaption></figure>`;
  }
  // A bar for each town or setting; choosing one filters the map, the counts and the table.
  const vBars = (key, title, list, label) => {
    const max = Math.max(1, ...list.map(x => x[1])), cur = st.venues[key];
    return `<section class="vb-g" aria-labelledby="vb-${key}"><h3 id="vb-${key}">${esc(title)}</h3>${list.length ? `<ul class="vb-l">${list.map(([k, n]) => `<li><button type="button" class="vb${cur === k ? ' is-sel' : ''}" data-f="venues|${key}|${esc(k)}" aria-pressed="${cur === k}"><span class="vb-k">${esc(label ? label(k) : k)}</span><span class="vb-t" aria-hidden="true"><i style="width:${Math.max(4, n / max * 100).toFixed(1)}%"></i></span><span class="vb-n">${n}</span></button></li>`).join('')}</ul>` : '<p class="mut s">None with these filters.</p>'}</section>`;
  };
  function vVenues() {
    const s = st.venues;
    const rows = L.VENUES.filter(v => vMatch(v)).sort((a, b) => ['been', 'booked', 'scouted'].indexOf(vStat(a)) - ['been', 'booked', 'scouted'].indexOf(vStat(b)) || ((vPast(b)[0] || {}).date || 0) - ((vPast(a)[0] || {}).date || 0) || a.name.localeCompare(b.name));
    const statN = k => L.VENUES.filter(v => vMatch(v, 'status') && (k === 'all' || vStat(v) === k)).length;
    const towns = countBy(L.VENUES.filter(v => vMatch(v, 'town')), v => v.town);
    const sets = countBy(L.VENUES.filter(v => vMatch(v, 'set')), v => v.type);
    const allTowns = countBy(L.VENUES, v => v.town).map(x => x[0]).sort(), allSets = countBy(L.VENUES, v => v.type).map(x => x[0]).sort();
    const sel = (key, label, first, opts) => `<label class="vr-fi"><span>${esc(label)}</span><select id="vr-${key}" data-fi="venues|${key}"><option value="">${esc(first)}</option>${opts.map(([v, t]) => `<option value="${esc(v)}"${String(s[key]) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    const any = s.town || s.set || s.kind || s.step || s.cap || s.status !== 'all';
    const been = L.VENUES.filter(v => vStat(v) === 'been');
    return head('Venues', `${L.VENUES.length} rooms we have used, booked or priced, with who to call, what it costs and when we were last there. We have been to ${been.length} of them, in ${plural(new Set(been.map(v => v.town)).size, 'town')}.`) + why('venues') +
      `<section class="vr" aria-labelledby="vr-h"><h2 id="vr-h">Where we’ve been</h2>
      <div class="vr-f" role="group" aria-label="Filter the map, the counts and the table">${sel('town', 'Town', 'Every town', allTowns.map(t => [t, t]))}${sel('set', 'Setting', 'Every setting', allSets.map(t => [t, t]))}${sel('kind', 'Cost', 'Any cost', [['Free', 'Free'], ['Sponsor-hosted', 'Sponsor-hosted'], ['Paid', 'Paid']])}${sel('cap', 'Size', 'Any size', VCAP)}
        <button type="button" class="chip vr-step" data-f="venues|step|1" aria-pressed="${s.step === '1'}">Step-free only</button>${any ? '<button type="button" class="lk s" data-act="venueclear">Clear filters</button>' : ''}</div>
      <div class="vr-row"><div class="chips vr-st" role="group" aria-label="Show venues we have">${[['all', 'All venues']].concat(VSTAT.map(x => [x[0], x[1]])).map(([k, t]) => `<button type="button" class="chip" data-f="venues|status|${k}" aria-pressed="${s.status === k}">${k === 'all' ? '' : `<i class="vm-dot is-${k}" aria-hidden="true"></i>`}${esc(t)} · ${statN(k)}</button>`).join('')}</div>
        <div class="segs vr-view" role="group" aria-label="Map"><button type="button" class="seg2" data-f="venues|view|ma" aria-pressed="${s.view !== 'us'}">Massachusetts</button><button type="button" class="seg2" data-f="venues|view|us" aria-pressed="${s.view === 'us'}">United States</button></div></div>
      <p class="vr-sum" aria-live="polite">${esc(vSummary(rows))}</p>
      <div class="vr-grid">${venueMap(L.VENUES.filter(v => vMatch(v, 'town')))}<div class="vr-bd">${vBars('town', 'By town', towns)}${vBars('set', 'By setting', sets)}</div></div>
      <div class="vr-tools"><h2>Venue report · ${plural(rows.length, 'venue')}</h2><button type="button" class="btn sm" data-act="venuecsv"${rows.length ? '' : ' disabled'}>Download CSV ↓</button></div>` +
      (rows.length ? tbl([
        { h: 'Venue', f: v => `<b>${esc(v.name)}</b><small>${esc([v.hood, v.town].filter(Boolean).join(', '))} · ${esc(v.type)}</small>` },
        { h: 'Status', f: v => { const k = vStat(v); return `<span class="vr-stat"><i class="vm-dot is-${k}" aria-hidden="true"></i>${esc(VSTAT_OF[k][1])}</span>`; } },
        { h: 'Nights', n: true, f: v => String(vPast(v).length) },
        { h: 'Last night or next', f: v => { const p = vPast(v)[0], n = vSoon(v)[0]; return p ? `${esc(p.name)}<small>${fdy(p.date)}${p.with ? ' · with ' + esc(p.with) : ''}</small>` : n ? `Booked: ${esc(n.name)}<small>${fdy(n.date)}${n.with ? ' · with ' + esc(n.with) : ''}</small>` : '<span class="mut">Not yet</span>'; } },
        { h: 'Capacity', n: true, f: v => String(v.cap) },
        { h: 'Step-free', f: v => v.step === 'Yes' ? 'Yes' : pill(v.step, 't-attention') },
        { h: 'Cost to host', f: v => esc(v.short) },
        { h: 'Primary contact', f: v => `${esc(v.contact)}<small>${esc(v.role)}</small>` },
        { h: 'Next step', f: v => v.next ? `${esc(v.next)}<small>${esc(dueText(v.nextOn))}</small>` : '<span class="mut">None</span>' },
      ], rows, v => 'venue:' + v.id) : '<p class="mut">No venue matches these filters.</p>') + `</section>`;
  }

  // ---------- Talent ----------
  const callFor = c => c.event ? E[c.event].name : c.project;
  function callCard(c, pub) {
    const d = c.deadline;
    return `<article class="call"><p>${pill(c.tag)}</p><h3>${esc(callFor(c))}</h3><p class="s">${c.event ? esc(fdw(E[c.event].date)) + ' · ' : ''}${esc(c.pay)}${c.budget ? ', ' + money(c.budget) : ''}</p><p class="s mut">${d ? `Apply by ${fd(d)}` : 'Open until filled'}${pub ? '' : ` · ${c.apps} applied · ${c.booked} of ${c.need} booked`}</p>${pub ? `<button type="button" class="btn sm" data-act="apply|${c.id}">Apply</button>` : `<button type="button" class="lk s" data-open="call:${c.id}">See applicants</button>`}</article>`;
  }
  function vTalent() {
    const s = st.talent;
    const calls = L.calls.filter(c => eventOpening(c) && (c.status === 'Open' || c.status === 'Reviewing') && (role === 'board' || c.event === 'e5'));
    const roster = L.talent.filter(t => !s.tag || t.tags.includes(s.tag));
    const spend = L.talent.filter(t => t.gigs.length);
    const rc = t => t.pid && P[t.pid] ? P[t.pid] : t;
    return head('Event talent', 'Find speakers, facilitators, performers and vendors for LiTC events. Each one has a full record, the same as a person’s.') + why('talent') +
      `<h2>Open calls</h2><div class="calls">${calls.map(c => callCard(c, false)).join('') || '<p class="mut">No open calls.</p>'}</div>` +
      (role === 'board' ? formFields('talent') + `<h2>Event roster</h2>
      ${figs([[String(L.talent.length), 'people and businesses tagged'], [String(L.talent.filter(t => t.latino === 'Yes').length), 'say they are Latino-owned or Latino-led'], [String(spend.length), 'have worked an LiTC event']])}
      ${chips('talent', 'tag', [['', 'All']].concat(L.TAGS.map(t => [t, t])), 'Filter by event role')}` +
      tbl([
        { h: 'Name', f: t => `<span class="contact-cell">${talentBadge(t)}<span><b>${esc(t.name)}</b><small>${esc([t.kind, rc(t).city].filter(Boolean).join(' · '))}</small></span></span>` },
        { h: 'Event role', f: t => esc(t.tags.join(', ')) },
        { h: 'Reach them', f: t => reachIcons(rc(t)) },
        { h: 'Rate', f: t => esc(t.rate) },
        { h: 'Latino-owned, self-reported', f: t => esc(t.latino) },
        { h: 'Past events', f: t => t.gigs.length ? esc(t.gigs.map(g => E[g]?.name).filter(Boolean).join(', ')) : '<span class="mut">None yet</span>' },
        { h: 'Debrief rating', n: true, f: t => t.rating ? `${t.rating} of 5` : '' },
      ], roster, t => 'talent:' + t.id) : '<p class="mut">The event roster holds people’s details, so it is open to the four E-Board members.</p>');
  }

  // ---------- Calendar ----------
  const evLi = (e, full) => `<li><button type="button" class="ev ${e.kind === 'Main' ? 'main' : ''} ${e.date < NOW ? 'past' : ''}" data-open="event:${e.id}"><span class="dt"><b>${e.date.getDate()}</b><span>${e.date.toLocaleDateString('en-US', { weekday: 'short' })}</span></span><span><b>${esc(e.name)}${full ? `, ${fdy(e.date)}` : ''}</b><span class="s mut">${esc(where(e))}</span><span class="s">${e.date < NOW ? `Held${e.guests.length ? ` · ${plural(e.guests.length, 'check-in')}` : ''}` : e.rsvp ? `${e.rsvp} RSVPs so far` : 'Upcoming'}${e.kind === 'Main' ? '' : ' · Community-run'}</span></span></button></li>`;
  function vCalendar() {
    const months = Array.from({ length: 12 }, (_, i) => i);
    const all = L.EVENTS.slice().sort((a, b) => a.date - b.date), ev = all.filter(e => e.date.getFullYear() === YEAR), other = all.filter(e => e.date.getFullYear() !== YEAR), nx = nextEvent();
    const main = mainEvents();
    return head('Calendar', `${YEAR}: six main events two months apart, plus the events our leads run.`) + why('calendar') +
      figs([[`${main.filter(e => e.date < NOW).length} of 6`, 'main events held'], [String(ev.filter(e => e.kind !== 'Main' && e.date < NOW).length), 'community-run events held'], [String(sum(ev.map(e => e.guests.length))), 'check-ins this year'], [nx ? fd(nx.date) : '—', nx ? `next ${nx.kind === 'Main' ? 'main ' : ''}event: ${nx.name}` : 'no upcoming event yet']]) +
      `<div class="months">${months.map(mo => { const list = ev.filter(e => e.date.getMonth() === mo); return `<section class="month"><h3>${new Date(YEAR, mo, 1).toLocaleDateString('en-US', { month: 'long' })}</h3>${list.length ? `<ul class="evs">${list.map(e => evLi(e)).join('')}</ul>` : '<p class="mut s">Nothing planned</p>'}</section>`; }).join('')}</div>`
      + (other.length ? `<h2>Other years</h2><ul class="evs">${other.map(e => evLi(e, true)).join('')}</ul>` : '');
  }

  // ---------- Projects ----------
  // The project page is Amaru Motion's: a header with the status, the one line that says what needs us and
  // why, a timeline of main tasks drawn as pills, a card under the open pill with its next step, Focus for one
  // step at a time, and every task below. The roadmap above the list puts every project on one year.
  const LU = {
    minus: '<path d="M5 12h14"/>',
    action: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    attention: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3Z"/><path d="M12 9v4M12 17h.01"/>',
    upcoming: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01"/>',
    complete: '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
    on_track: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m18 15-6-6-6 6"/>', check: '<path d="M20 6 9 17l-5-5"/>',
    focus: '<circle cx="12" cy="12" r="10"/><path d="M22 12h-4M6 12H2M12 6V2M12 22v-4"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>', plus: '<path d="M5 12h14M12 5v14"/>',
    pencil: '<path d="M21.2 6.8a2.8 2.8 0 0 0-4-4L3.8 16.2a2 2 0 0 0-.5.8l-1.3 4.4a.5.5 0 0 0 .6.6l4.4-1.3a2 2 0 0 0 .8-.5Z"/><path d="m15 5 4 4"/>',
    back: '<path d="m12 19-7-7 7-7M19 12H5"/>', right: '<path d="M5 12h14M12 5l7 7-7 7"/>', then: '<path d="m7 7 10 10M17 7v10H7"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', play: '<path d="m6 3 14 9-14 9V3Z"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    open: '<path d="M7 7h10v10M7 17 17 7"/>', chev: '<path d="m9 18 6-6-6-6"/>', task: '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  };
  const lu = k => `<svg class="lu" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LU[k]}</svg>`;
  const toneClass = t => `pp-tone-${t}`;
  const toneBadge = (t, label) => `<span class="pp-badge ${toneClass(t)}">${lu(t)}${esc(label || TONE_LABEL[t])}</span>`;
  const isRisky = t => t === 'action' || t === 'attention';
  // Up to a dozen tasks, a segment each; past that, one bar that fills. Finished tasks, never time passed.
  const segs = (done, total, cls = 'pp-segments') => total > 12
    ? `<span class="${cls} is-bar" aria-hidden="true"><i class="is-done" style="width:${(done / total * 100).toFixed(1)}%"></i></span>`
    : `<span class="${cls}" aria-hidden="true">${Array.from({ length: total }, (_, k) => `<i${k < done ? ' class="is-done"' : ''}></i>`).join('')}</span>`;
  // The chart runs from the earliest of today, the project's start and any phase's start, to the due date.
  function axisOf(pj) {
    const due = pj.end;
    const start = [NOW, pj.start, due, ...pj.phases.map(p => p.start)].filter(Boolean).reduce((a, b) => b < a ? b : a);
    const endC = due > NOW ? due : NOW, end = endC > start ? endC : add(start, 1), span = Math.max(1, diff(start, end));
    const pct = d => Math.max(0, Math.min(100, diff(start, d) / span * 100));
    return { start, end, due, span, pct, today: pct(NOW), duePct: pct(due) };
  }
  const axisTicks = (ax, n) => Array.from({ length: n }, (_, i) => { const d = add(ax.start, Math.round(ax.span * i / Math.max(1, n - 1))); return { d, label: fd(d), pct: ax.pct(d) }; });
  const CARD_W = 460, WIDE_W = 575, NARROW = 650;
  // A pill never shrinks below room for its count; narrower than its name needs, the name moves above it.
  function placePill(W, l, r, name) {
    const width = Math.min(W, Math.max(64, (r - l) / 100 * W)), left = Math.max(0, Math.min(l / 100 * W, W - width));
    return { left, width, compact: width < Math.max(152, 80 + name.length * 7.6) };
  }
  // The card under an open pill: kept 8px inside the chart, its connector on the pill's first 24px.
  function placeDetail(W, pill, maxW) {
    const width = Math.max(0, Math.min(maxW, W - 16)), left = Math.max(8, Math.min(pill.left, W - width - 8));
    return { left, width, connector: Math.max(12, Math.min(pill.left + Math.min(24, pill.width / 2) - left, width - 12)) };
  }
  let tlW = 0;
  function estW() {
    const m = $('#main'); if (!m) return 900;
    const cs = getComputedStyle(m);
    return Math.max(260, m.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2 - (innerWidth <= 650 ? 30 : 46));
  }
  // The open phase: the one holding the project's next step, until someone opens another or closes it.
  function selPhase(pj, v) { const o = st.projects.open; if (!(pj.id in o)) o[pj.id] = v.next ? v.next.phase : null; return o[pj.id]; }
  const nextOpenPhase = (v, ph) => v.phases.slice(ph.i + 1).find(p => p.tone !== 'complete') || v.phases.find(p => p.tone !== 'complete' && p.i !== ph.i) || null;
  // "Owner · About 20 min · Due Sep 17 · Waiting on …": what is known about the step, nothing made up.
  function stepFacts(s, risky, withEst = true) {
    const parts = [esc(who(s.owner))];
    if (withEst && s.estimate) parts.push(esc(s.estimate));
    if (s.due) parts.push(`<span${risky ? ' class="pp-due"' : ''}>${esc(s.due.label)}</span>`); else parts.push(esc(s.starts || 'No deadline set'));
    const w = s.waitingOn.concat(s.waitingFor ? [s.waitingFor] : []);
    if (w.length) parts.push(`Waiting on ${esc(listOf(w))}`);
    return `<span class="pp-task-sub">${parts.join(' · ')}</span>`;
  }
  const stepLine = (s, extra) => [extra, s.phaseTitle, s.due ? s.due.label : s.starts, who(s.owner), s.estimate].filter(Boolean).join(' · ');
  function whyItMatters(s, ph) {
    const parts = [];
    if (s.due) parts.push(s.due.days < 0 ? `It is ${s.due.label}.` : `${s.due.label}.`);
    if (s.unblocks.length) parts.push(`${listOf(s.unblocks)} ${s.unblocks.length === 1 ? 'is' : 'are'} waiting on it.`);
    const w = s.waitingOn.concat(s.waitingFor ? [s.waitingFor] : []);
    if (w.length) parts.push(`It is waiting on ${listOf(w)}.`);
    const left = ph.total - ph.done;
    parts.push(left === 1 ? `It is the last task left in ${ph.title}.` : `${left} tasks are left in ${ph.title}.`);
    return parts.join(' ');
  }
  function datesForm(pj, ph) {
    if (st.projects.editing !== `${pj.id}|${ph.i}`) return '';
    return `<form class="pp-dates" data-pdates="${pj.id}|${ph.i}" aria-label="Dates for ${esc(ph.title)}"><label>Starts<input type="date" name="s" value="${iso(ph.start)}" required></label><label>Ends<input type="date" name="e" value="${iso(ph.end)}" required></label><button type="submit" class="pp-btn">Save dates</button><button type="button" class="pp-btn is-quiet" data-act="pdates|${pj.id}|${ph.i}">Cancel</button></form>`;
  }
  // The card under an open pill: what the phase needs next, and how it stands.
  function phaseCard(pj, ph, v) {
    const s = ph.next, left = ph.total - ph.done, risky = isRisky(ph.tone), held = s && s.waitingOn.length;
    const np = nextOpenPhase(v, ph);
    let h = `<div class="pp-detail-head"><span>${esc(`${ph.title} · ${ph.label}`.toUpperCase())}</span><span>${ph.done} / ${ph.total} · ${esc(phaseClock(ph))}</span></div>`;
    if (ph.reason) h += `<p class="pp-reason">${lu(ph.tone)}${esc(ph.reason)}</p>`;
    if (s) h += `<div class="pp-task-row"><label class="pp-task"><input type="checkbox" data-act="ptask|${s.taskId}"${held ? ` disabled title="${esc('Waiting on ' + listOf(s.waitingOn))}"` : ''} aria-describedby="pp-step-${s.taskId}"><span><span class="pp-task-name">${esc(s.title)}</span><span id="pp-step-${s.taskId}">${stepFacts(s, risky)}</span>${left === 1 ? `<span class="pp-task-sub">The last task left in ${esc(ph.title)}</span>` : ''}</span></label><div class="pp-actions"><button type="button" class="pp-btn${risky ? ' is-primary' : ''}" data-act="pfocus|${pj.id}|${ph.i}">${lu('focus')}Focus on this</button></div></div>`;
    else h += `<div class="pp-task-row"><p class="pp-task-sub" style="margin:0">${ph.tone === 'complete' ? `All ${ph.total} ${ph.total === 1 ? 'task is' : 'tasks are'} done.` : 'Every open task here is waiting on another task.'}</p>${ph.tone === 'complete' && np ? `<button type="button" class="pp-btn" data-act="pphase|${pj.id}|${np.i}">Open ${esc(np.title)}${lu('right')}</button>` : ''}</div>`;
    if (ph.finished.length) h += `<p class="pp-finished">${lu('complete')}<span>${esc(listOf(ph.finished))} finished</span></p>`;
    h += `<div class="pp-detail-tools">${s ? `<button type="button" class="pp-btn is-quiet" data-open="task:${s.taskId}">${lu('task')}Step details</button>` : ''}<button type="button" class="pp-btn is-quiet" data-act="pdates|${pj.id}|${ph.i}" aria-expanded="${st.projects.editing === `${pj.id}|${ph.i}`}">${lu('pencil')}Edit dates</button>${ph.tone !== 'complete' ? `<button type="button" class="pp-btn is-quiet" data-act="new|task|${pj.id}|${ph.i}">${lu('plus')}Add a step</button>` : ''}</div>`;
    return h;
  }
  // A ten-minute focus timer for one step. Only we start it; running out finishes nothing.
  let ptimer = { taskId: '', remaining: 600, endAt: 0, running: false }, ptimerInt = null;
  const tLeft = () => ptimer.running ? Math.max(0, Math.ceil((ptimer.endAt - Date.now()) / 1000)) : ptimer.remaining;
  const clockText = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  function timerHTML(taskId) {
    const mine = ptimer.taskId === taskId, left = mine ? tLeft() : 600, running = mine && ptimer.running;
    return `<div class="pp-timer"><span><span class="pp-timer-t">${clockText(left)}</span><small>Optional focus timer</small></span><button type="button" class="pp-btn" data-act="ptimer|${taskId}">${lu(running ? 'pause' : 'play')}${running ? 'Pause' : left < 600 && left > 0 ? 'Resume' : 'Start'}</button></div>`;
  }
  // Focus: the open phase's step, large, with only what helps do it.
  function focusCard(pj, ph, v) {
    const s = ph.next, risky = isRisky(ph.tone), np = nextOpenPhase(v, ph);
    let h = `<div class="pp-detail-head"><span>${esc(`${ph.title} · ${ph.label}`.toUpperCase())}</span><span>${ph.done} / ${ph.total}</span></div>`;
    if (!s) {
      h += `<h3 class="pp-focus-title">${ph.tone === 'complete' ? `Every task in ${esc(ph.title)} is done.` : `Nothing in ${esc(ph.title)} can be done yet.`}</h3>${ph.finished.length ? `<p class="pp-focus-why">${esc(listOf(ph.finished))} finished.</p>` : ''}`;
      if (np) h += `<div class="pp-focus-tools"><span class="pp-done-note">${lu('complete')}${ph.done} of ${ph.total} finished</span><button type="button" class="pp-btn is-primary" data-act="pphase|${pj.id}|${np.i}">Open ${esc(np.title)}${lu('right')}</button></div>`;
      return h;
    }
    const held = s.waitingOn.length;
    h += `<h3 class="pp-focus-title">${esc(s.title)}</h3><p class="pp-focus-why">${esc(whyItMatters(s, ph))}</p>${s.notes ? `<p class="pp-notes" aria-label="Notes">${esc(s.notes)}</p>` : ''}`;
    h += `<div class="pp-meta pp-fmeta">${s.estimate ? `<span>${lu('clock')}${esc(s.estimate)} estimate</span>` : ''}${stepFacts(s, risky, false)}</div>`;
    h += `<div class="pp-focus-tools">${timerHTML(s.taskId)}<div class="pp-actions"><button type="button" class="pp-btn is-primary" data-act="ptask|${s.taskId}"${held ? ` disabled title="${esc('Waiting on ' + listOf(s.waitingOn))}"` : ''}>${lu('complete')}Mark done</button></div></div>`;
    if (ph.then) h += `<p class="pp-then">${lu('then')}Then: ${esc(ph.then.title)}${ph.then.phase !== ph.i ? ` (${esc(ph.then.phaseTitle)})` : ''}</p>`;
    return h;
  }
  function lane(pj, ph, v, ax, W, sel, focus) {
    const pill = placePill(W, ax.pct(ph.start), ax.pct(ph.end), ph.title), expanded = sel === ph.i;
    const atEnd = pill.left + pill.width / 2 > W * 0.65;
    const card = placeDetail(W, pill, focus ? W : (ph.current || ph.reason) ? WIDE_W : CARD_W);
    const hang = atEnd ? `right:${(W - pill.left - pill.width).toFixed(1)}px` : `left:${pill.left.toFixed(1)}px`;
    const labelMax = atEnd ? pill.left + pill.width : W - pill.left;
    const aria = `${ph.title}, ${ph.label}, ${ph.done} of ${ph.total} tasks complete, ${phaseClock(ph)}`;
    return `<div class="pp-lane ${toneClass(ph.tone)}${pill.compact ? ' is-compact' : ''}${expanded ? ' is-expanded' : ''}" data-lane="${ph.i}">` +
      (pill.compact ? `<span class="pp-phase-label" style="${hang};max-width:${labelMax.toFixed(1)}px" title="${esc(ph.title)}" aria-hidden="true">${esc(ph.title)}</span>` : '') +
      `<button type="button" class="pp-phase" data-act="pphase|${pj.id}|${ph.i}" data-ph="${ph.i}" style="left:${pill.left.toFixed(1)}px;width:${pill.width.toFixed(1)}px" aria-expanded="${expanded}"${expanded ? ` aria-controls="pp-card-${ph.i}"` : ''} aria-label="${esc(aria)}"><span class="pp-phase-name">${esc(ph.title)}</span><span class="pp-phase-count">${ph.done}/${ph.total}</span>${lu(ph.tone === 'complete' ? 'check' : expanded ? 'up' : 'down')}${segs(ph.done, ph.total)}</button>` +
      `<span class="pp-phase-caption" style="${hang}" aria-hidden="true">${esc(phaseClock(ph))}</span>` +
      (expanded ? `<div id="pp-card-${ph.i}" role="region" aria-label="${esc(ph.title + ' details')}" class="pp-detail${focus ? ' is-focus' : ''}" style="margin-left:${card.left.toFixed(1)}px;width:${card.width.toFixed(1)}px;--pp-connector:${card.connector.toFixed(1)}px">${focus ? focusCard(pj, ph, v) : phaseCard(pj, ph, v)}${datesForm(pj, ph)}</div>` : '') +
      `</div>`;
  }
  function addMainForm(pj) {
    if (!st.projects.adding) return `<div class="pp-add"><button type="button" class="pp-btn" data-act="paddmain">${lu('plus')}Add main task</button></div>`;
    return `<div class="pp-add"><form data-pmain="${pj.id}" aria-label="Add a main task"><label class="pp-lbl" for="pp-mt">Main task</label><input class="pp-input" id="pp-mt" name="t" required autocomplete="off" placeholder="For example: Food and drinks"><div class="pp-dates"><label>Starts<input type="date" name="s" value="${iso(NOW)}" required></label><label>Ends<input type="date" name="e" value="${iso(add(NOW, 14))}" required></label><label>Owner<select name="o">${taskOwners().map(([k, l]) => `<option value="${esc(k)}">${esc(l)}</option>`).join('')}</select></label></div><div class="pp-actions"><button type="submit" class="pp-btn is-primary">Add main task</button><button type="button" class="pp-btn is-quiet" data-act="paddmain">Cancel</button></div></form></div>`;
  }
  // TODAY and the due label share the axis's lower line. On a narrow chart they can meet: TODAY moves to the
  // left of its line first, then the due label drops its date (the last tick already shows it), then it hides.
  function axisLabels(ax, W) {
    const tX = ax.today / 100 * W, dX = ax.duePct / 100 * W, TW = 54, full = `${fd(ax.due).toUpperCase()} · DUE`;
    const wOf = t => t.length * 8.6, canFlip = tX >= TW;
    const clear = (t, flip) => (flip ? tX : tX + TW) + 10 <= dX - wOf(t) || (flip ? tX - TW : tX) >= dX + 10;
    if (ax.duePct <= 12) return { flip: ax.today > 80 && canFlip, due: '' };
    const tries = [[full, ax.today > 80 && canFlip], [full, canFlip], ['DUE', ax.today > 80 && canFlip], ['DUE', canFlip]];
    for (const [t, flip] of tries) if (clear(t, flip)) return { flip, due: t };
    return { flip: ax.today > 80 && canFlip, due: '' };
  }
  function timelinePanel(pj, v) {
    const s = st.projects, focus = s.focus, sel = selPhase(pj, v), ax = axisOf(pj), W = tlW || estW();
    const ticks = axisTicks(ax, W < NARROW ? 4 : 7), runL = Math.min(ax.today, ax.duePct), runR = Math.max(ax.today, ax.duePct), lab = axisLabels(ax, W);
    return `<section class="pp-panel pp-timeline${focus ? ' is-focus' : ''}" id="pp-tl" aria-label="Project timeline">
      <div class="pp-toolbar"><div><h2>Timeline<span class="pp-period">.</span></h2><p>Every completed task moves the bar forward.</p></div><div class="pp-total">${segs(v.done, v.total, 'pp-small-segments')}<span>${v.done}/${v.total} complete</span></div></div>
      <div class="pp-chart"><div class="pp-axis" aria-hidden="true">${ticks.map((t, k) => `<span class="pp-tick${k === ticks.length - 1 ? ' is-last' : ''}" style="left:${t.pct.toFixed(2)}%">${esc(t.label)}</span>`).join('')}<span class="pp-today-label" style="left:${ax.today.toFixed(2)}%${lab.flip ? ';transform:translateX(-100%)' : ''}">TODAY</span>${lab.due ? `<span class="pp-due-label" style="left:${ax.duePct.toFixed(2)}%">${esc(lab.due)}</span>` : ''}</div>
      <div class="pp-stage"><div class="pp-runway ${toneClass(v.tone)}" style="left:${runL.toFixed(2)}%;width:${(runR - runL).toFixed(2)}%"></div>${ticks.slice(1, -1).map(t => `<i class="pp-grid" style="left:${t.pct.toFixed(2)}%"></i>`).join('')}<div class="pp-today" style="left:${ax.today.toFixed(2)}%"></div><div class="pp-due-line" style="left:${ax.duePct.toFixed(2)}%"></div>${v.phases.map(ph => lane(pj, ph, v, ax, W, sel, focus)).join('')}</div></div>
      <div class="pp-legend" aria-label="Status colours">${['on_track', 'attention', 'action', 'upcoming'].map(t => `<span class="${toneClass(t)}"><i class="pp-dot" aria-hidden="true"></i>${TONE_LABEL[t]}</span>`).join('')}<span class="${toneClass('complete')}">${lu('check')}Done</span></div>
      ${v.closed ? '' : addMainForm(pj)}</section>`;
  }
  function rerenderTimeline() {
    const el = $('#pp-tl'), pj = PJ[st.projects.id]; if (!el || !pj) return;
    const a = document.activeElement, act = a && el.contains(a) && a.dataset ? a.dataset.act : null;
    el.outerHTML = timelinePanel(pj, plan(pj));
    if (act) { const b = document.querySelector(`#pp-tl [data-act="${act}"]`); if (b) b.focus({ preventScroll: true }); }
  }
  let tlRO = null;
  // Pills are placed in pixels, so the timeline is drawn again whenever its width changes.
  // On a phone the roadmap scrolls sideways: start it with today in view, not November 2026.
  function fitRoad() {
    const w = $('.road-w'), n = $('.road-ax .nowl'); if (!w || !n || w.scrollWidth <= w.clientWidth + 1) return;
    const wr = w.getBoundingClientRect(), r = n.getBoundingClientRect(), lab = ($('.road-ax > span') || {}).offsetWidth || 0;
    w.scrollLeft = Math.max(0, w.scrollLeft + r.left - wr.left - lab - (wr.width - lab) * 0.55);
  }
  function fitTimeline() {
    if (tlRO) { tlRO.disconnect(); tlRO = null; }
    fitRoad();
    const box = $('#pj-one'); if (!box) return;
    const check = () => { const sg = $('#pp-tl .pp-stage'); if (!sg) return; const w = sg.clientWidth; if (w > 0 && Math.abs(w - tlW) > 1) { tlW = w; rerenderTimeline(); } };
    check();
    tlRO = new ResizeObserver(() => requestAnimationFrame(check));
    tlRO.observe(box);
  }
  function pjHead(pj, v) {
    const s = st.projects, ev = pj.kind === 'Event' ? E[pj.event] : null, n = diff(NOW, pj.end);
    const eyebrow = s.focus ? 'FOCUS · ONE STEP AT A TIME' : v.closed ? 'PROJECT · COMPLETED' : ev ? 'EVENT PROJECT' : 'STANDING PROJECT';
    const desc = ev ? `${fdw(ev.date)}, ${ev.time}, at ${where(ev)}. ${runBy(ev)}.` : `Owners: ${names(pj.owners)}.`;
    const left = projectClock(n);
    return `<header class="pp-header">${role === 'board' ? `<button type="button" class="pp-back" data-act="plist">${lu('back')}All projects</button>` : ''}
      <div class="pp-head"><div><p class="pp-eyebrow">${eyebrow}</p><h1 class="pp-title" id="pp-title" tabindex="-1">${esc(pj.name)}<span class="pp-period">.</span></h1><p class="pp-desc">${esc(desc)}</p>
      <div class="pp-meta"><span class="ops-deadline">${v.total===v.done?'Complete':esc(left)} · ${esc(fdy(pj.end))}</span><span>${v.total ? `${v.done} of ${taskCount(v.total)} complete` : 'No tasks yet'}</span><span>${pj.start <= NOW ? 'Started' : 'Starts'} ${esc(fd(pj.start))}</span>${ev ? `<span>Event night ${esc(fd(ev.date))}</span>` : ''}</div></div>
      <div class="pp-actions">${toneBadge(v.tone, v.label)}${v.total && !v.closed ? `<button type="button" class="pp-btn" data-act="pfocus|${pj.id}">${lu(s.focus ? 'x' : 'focus')}${s.focus ? 'Exit focus' : 'Focus'}</button>` : ''}${v.closed ? '' : `<button type="button" class="pp-btn" data-act="new|task|${pj.id}|${st.projects.open[pj.id] != null ? st.projects.open[pj.id] : ''}">${lu('plus')}Add task</button>`}</div></div></header>`;
  }
  // The one line under the header that says what needs us and why, from the same status as everything else.
  function pjSignal(pj, v) {
    const more = v.moreIssues, risky = isRisky(v.tone);
    const reason = [v.reason, more ? `${more} more ${more === 1 ? 'item needs' : 'items need'} a look.` : null].filter(Boolean).join(' ');
    const btn = v.next ? `<button type="button" class="pp-btn${risky ? ' is-primary' : ''}" data-act="pnext|${pj.id}">${v.tone === 'upcoming' ? 'View the plan' : 'Open next step'}</button>` : '';
    return `<div class="pp-signal ${toneClass(v.tone)}" role="status"><div><p class="pp-signal-title">${lu(v.tone)}${esc(v.headline)}</p>${reason ? `<p>${esc(reason)}</p>` : ''}</div>${btn}</div>`;
  }
  const pjFeedback = () => { const f = st.projects.fb; return `<p class="pp-feedback" aria-live="polite">${f ? esc(f.text) : ''}${f && f.undo ? ' <button type="button" data-act="pundo">Undo</button>' : ''}</p>`; };
  function ptLi(t) {
    const d = t.status === 'done', n = diff(NOW, t.due), held = !d && waitOn(t).length;
    const w = d ? [] : waitOn(t).concat(t.waiting ? [t.waiting] : []);
    const facts = [esc(who(t.owner)), d ? `Done ${esc(fd(t.done || t.due))}` : `<span class="${n < 0 ? 'late' : n <= 1 ? 'soon' : ''}">${esc(dueLabel(n, t.due))}</span>`, d ? '' : esc(estimateLabel(t.est) || ''), w.length ? `Waiting on ${esc(listOf(w))}` : ''].filter(Boolean).join(' · ');
    return `<li class="${d ? 'done' : ''}"><button type="button" class="pt-chk" role="checkbox" aria-checked="${d}" aria-label="${d ? 'Reopen' : 'Mark done'}: ${esc(t.title)}" data-act="ptask|${t.id}"${held ? ` disabled title="${esc('Waiting on ' + listOf(waitOn(t)))}"` : ''}>${d ? lu('check') : ''}</button><div><button type="button" class="pt-title" data-open="task:${t.id}">${esc(t.title)}</button><span class="pt-sub">${facts}</span></div></li>`;
  }
  function taskList(pj, v) {
    return `<section class="pp-panel pt" aria-label="Every task"><div class="pp-toolbar"><div><h2>Every task<span class="pp-period">.</span></h2><p>Each main task and its steps, with who owns them. Open a step for its details.</p></div></div>` +
      v.phases.map(ph => `<div class="pt-ph"><div class="pt-h"><h3>${esc(ph.title)}</h3><span class="pt-m">${ph.done} of ${ph.total} done · ${esc(fd(ph.start))}${diff(ph.start, ph.end) ? ` to ${esc(fd(ph.end))}` : ''}</span>${toneBadge(ph.tone, ph.label)}</div><ul class="pt-list">${pj.phases[ph.i].tasks.map(id => ptLi(TK[id])).join('')}</ul></div>`).join('') + `</section>`;
  }
  function projRow({ pj, v }) {
    const pct = v.total ? Math.round(v.done / v.total * 100) : 0, ev = pj.kind === 'Event' ? E[pj.event] : null;
    const sub = [ev ? `Event ${fd(ev.date)}, ${where(ev)}` : `Standing · ${names(pj.owners)}`, v.closed ? `${v.total} of ${v.total} tasks complete` : v.next ? `Next: ${v.next.title}` : `${v.done} of ${v.total} tasks complete`].join(' · ');
    return `<button type="button" class="proj-row ${toneClass(v.tone)}" data-act="popenpj|${pj.id}" aria-label="Open ${esc(pj.name)}, ${esc(v.closed ? 'done' : v.label)}"><span class="proj-row-main"><span class="proj-row-top"><span class="proj-name">${esc(pj.name)}</span>${toneBadge(v.tone, v.closed ? 'Done' : v.label)}</span><span class="proj-sub">${esc(sub)}</span>${!v.closed && isRisky(v.tone) && v.reason ? `<span class="proj-why">${esc(v.reason)}</span>` : ''}</span><span class="proj-meta"><span class="proj-meta-top"><span>Due ${esc(fd(pj.end))}</span><span class="proj-pct">${pct}%</span></span><span class="proj-bar"><i style="width:${pct}%"></i></span></span>${lu('chev')}</button>`;
  }
  function roadmap(list) {
    const a = new Date(YEAR - 1, 10, 1), b = new Date(YEAR + 1, 0, 1), span = diff(a, b);
    const x = d => Math.max(0, Math.min(100, diff(a, d) / span * 100));
    const months = Array.from({ length: 14 }, (_, i) => new Date(YEAR - 1, 10 + i, 1));
    const grid = months.map(d => `<u${d.getMonth() === 0 ? ' class="y"' : ''} style="left:${x(d).toFixed(2)}%"></u>`).join('');
    const nx = x(NOW).toFixed(2);
    const rows = list.map(pj => {
      const v = plan(pj), pct = v.total ? Math.round(v.done / v.total * 100) : 0, l = x(pj.start), w = Math.max(x(pj.end) - l, 1.4);
      const ev = pj.kind === 'Event' ? E[pj.event] : null, n = Math.min(v.total, 12), dn = v.total ? Math.round(v.done / v.total * n) : 0;
      return `<button type="button" class="road-r" data-act="popenpj|${pj.id}" aria-label="${esc(`Open ${pj.name}: ${v.closed ? 'done' : v.label}, ${pct}% of tasks done`)}"><span class="road-l"><b>${esc(pj.name)}</b><small>${esc(ev ? `Event ${fd(ev.date)}` : 'Standing')} · ${v.done===v.total?"Complete":projectClock(diff(NOW,pj.end))}</small></span><span class="road-t">${grid}<span class="rb ${toneClass(v.tone)}" style="left:${l.toFixed(2)}%;width:${w.toFixed(2)}%">${Array.from({ length: n }, (_, k) => `<i${k < dn ? ' class="is-done"' : ''}></i>`).join('')}</span>${ev ? `<em style="left:${x(ev.date).toFixed(2)}%" title="Event night ${esc(fd(ev.date))}"></em>` : ''}<i class="now" style="left:${nx}%"></i></span><span class="road-s">${toneBadge(v.tone, v.closed ? 'Done' : v.label)}</span></button>`;
    }).join('');
    return `<section class="road pp-scope" aria-label="Roadmap of every project"><div class="road-h"><h2>Roadmap<span class="pp-period">.</span></h2><p>Every project from November ${YEAR - 1} to December ${YEAR}, in the same colours as its timeline. Pick one to open it.</p></div>
      <div class="road-w"><div class="road-in"><div class="road-ax" aria-hidden="true"><span>Project</span><span class="road-m">${months.map(d => `<span style="left:${x(d).toFixed(2)}%">${esc(d.toLocaleDateString('en-US', { month: 'short' }))}</span>`).join('')}${months.filter((d, i) => i === 0 || d.getMonth() === 0).map(d => `<span class="yr" style="left:${x(d).toFixed(2)}%">${d.getFullYear()}</span>`).join('')}<span class="nowl" style="left:${nx}%">TODAY</span></span><span class="road-hl">Status</span></div>${rows}</div></div>
      <div class="road-k">${['on_track', 'attention', 'action', 'upcoming', 'complete'].map(k => `<span class="${toneClass(k)}"><i class="pp-dot" aria-hidden="true"></i>${TONE_LABEL[k]}</span>`).join('')}<span><em></em>Event night</span><span><u></u>Today</span><span>Segments fill as tasks are done</span></div></section>`;
  }
  function vProjectsList() {
    const s = st.projects, rows = L.projects.map(pj => ({ pj, v: plan(pj) }));
    const q = s.q.trim().toLowerCase(), active = rows.filter(r => !r.v.closed);
    const shown = rows.filter(r => (s.filter === 'all' || (s.filter === 'active' ? !r.v.closed : r.v.closed)) && (!q || r.pj.name.toLowerCase().includes(q)))
      .sort((a, b) => TONE_ORDER[a.v.tone] - TONE_ORDER[b.v.tone] || a.pj.end - b.pj.end);
    return head('Projects', 'Every event and standing project, tracked the way Amaru Motion tracks work: status comes only from the work, so a warning stays until the task behind it is done.') + why('projects') +
      `<section class="proj-card pp-scope" aria-label="All projects"><div class="proj-tools"><div class="proj-filters" role="group" aria-label="Show projects">${[['active', 'Active'], ['done', 'Completed'], ['all', 'All']].map(([k, l]) => `<button type="button" data-f="projects|filter|${k}" aria-pressed="${s.filter === k}">${l}</button>`).join('')}</div><label class="proj-search">${lu('search')}<span class="sr">Find a project</span><input type="search" id="pj-q" data-fi="projects|q" value="${esc(s.q)}" placeholder="Find a project" autocomplete="off"></label></div>` +
      (shown.length ? `<div class="proj-list">${shown.map(projRow).join('')}</div>` : `<p class="proj-empty">No project matches “${esc(s.q.trim())}”.</p>`) +
      `<footer class="proj-foot">${shown.length} shown · ${active.length} active · most in need of us first</footer></section>` + roadmap(L.projects);
  }
  function vProjects() {
    const s = st.projects;
    if (role === 'lead') s.id = 'pj-e5';
    if (!s.id || !PJ[s.id]) return vProjectsList();
    const pj = PJ[s.id], v = plan(pj);
    return `<div class="pp-view pp-scope ${toneClass(v.tone)}" id="pj-one">${pjHead(pj, v)}${!s.focus && !v.closed ? pjSignal(pj, v) : ''}${pjFeedback()}${timelinePanel(pj, v)}${taskList(pj, v)}${why('projects')}</div>`;
  }
  // Home's projects: the ones that need us first, each a small copy of its timeline that opens where the work is.
  function miniTimeline(pj, v) {
    const ax = axisOf(pj), shown = v.phases.slice(0, 6), hidden = v.phases.length - shown.length;
    const label = `${pj.name}: ${v.label}, ${v.done} of ${v.total} tasks complete${v.next ? `, next ${v.next.title} in ${v.next.phaseTitle}` : ''}`;
    return `<div class="pp-mini ${toneClass(v.tone)}" role="img" aria-label="${esc(label)}">${ax.today > 0 && ax.today < 100 ? `<div class="pp-today" style="left:${ax.today.toFixed(2)}%"></div>` : ''}` +
      shown.map(ph => { const l = ax.pct(ph.start), w = Math.max(ax.pct(ph.end) - l, 9), n = Math.min(ph.total, 12), dn = Math.round(ph.done / Math.max(1, ph.total) * n); return `<div class="pp-mini-row"><span class="pp-mini-bar ${toneClass(ph.tone)}" style="left:${Math.min(l, 100 - w).toFixed(2)}%;width:${w.toFixed(2)}%">${Array.from({ length: n }, (_, k) => `<i${k < dn ? ' class="is-done"' : ''}></i>`).join('')}</span></div>`; }).join('') +
      (hidden > 0 ? `<p class="pp-mini-more">${hidden} more ${hidden === 1 ? 'phase' : 'phases'} in the project</p>` : '') + `</div>`;
  }
  function projPreview({ pj, v }) {
    const s = v.next, hd = isRisky(v.tone) ? 'NEEDS OUR ATTENTION' : v.tone === 'upcoming' ? 'COMING UP' : v.tone === 'complete' ? 'ALL DONE' : 'NEXT STEP';
    return `<article class="pp-card ${toneClass(v.tone)}"><div>${toneBadge(v.tone, v.label)}</div><h3>${esc(pj.name)}</h3><div class="pp-meta"><span>${v.done===v.total?"Complete":esc(dueLabel(diff(NOW,pj.end),pj.end))}</span><span>${v.total ? `${v.done}/${v.total} complete` : 'No tasks yet'}</span>${pj.kind === 'Event' ? `<span>Event night ${esc(fd(E[pj.event].date))}</span>` : ''}</div>${miniTimeline(pj, v)}<div class="pp-card-next"><small>${hd}</small>${esc(s ? s.title : v.headline)}${s ? `<p>${esc(stepLine(s))}</p>` : ''}</div><button type="button" class="pp-btn" data-act="popenpj|${pj.id}|${s ? s.phase : ''}" aria-label="Open project ${esc(pj.name)}">Open project${lu('open')}</button></article>`;
  }
  function homeProjects() {
    const entries = L.projects.filter(pj => !isClosed(pj)).map(pj => ({ pj, v: plan(pj) })).sort((a, b) => TONE_ORDER[a.v.tone] - TONE_ORDER[b.v.tone] || a.pj.end - b.pj.end);
    const lead = entries.find(e => e.v.next);
    let step = '';
    if (lead) {
      const { pj, v } = lead, s = v.next, risky = isRisky(v.tone);
      step = `<div class="home-project-step ${toneClass(v.tone)}"><div><span class="home-project-icon">${lu(v.tone)}</span><div><small>${risky ? `NEXT PROJECT STEP · ${esc(v.label.toUpperCase())}` : 'NEXT PROJECT STEP'}</small><strong>${esc(s.title)}</strong><p>${esc(stepLine(s, pj.name))}</p>${risky && v.reason ? `<p>${esc(v.reason)}</p>` : ''}</div></div><button type="button" class="pp-btn${risky ? ' is-primary' : ''}" data-act="pfocusgo|${pj.id}|${s.phase}">Take the next step</button></div>`;
    }
    return `<section class="home-projects pp-scope" aria-label="Our projects"><div class="home-projects-head"><div><h2>Our projects<span class="pp-period">.</span></h2><p>See what needs us, before opening a project. Read the same way as each project’s own page.</p></div><button type="button" class="lk s" data-act="plistgo">All ${entries.length} active projects</button></div>${step}<div class="home-project-grid">${entries.slice(0, 4).map(projPreview).join('')}</div></section>`;
  }
  // What a project screen does: open and close phases, Focus, mark steps done (with Undo), edit dates, add work.
  function setStep(id, toDone, quiet) {
    const t = TK[id]; if (!t) return;
    const pj = PJ[t.project], pi = pj.phases.findIndex(ph => ph.tasks.includes(id)), prev = { status: t.status, done: t.done };
    if (toDone) { t.status = 'done'; t.done = NOW; } else { t.status = diff(NOW, t.due) <= 7 ? 'in_progress' : 'scheduled'; t.done = null; }
    if (ptimer.taskId === id) { clearInterval(ptimerInt); ptimer = { taskId: '', remaining: 600, endAt: 0, running: false }; }
    const ph = plan(pj).phases[pi];
    if (!quiet) st.projects.fb = toDone ? { text: `“${t.title}” is done. ${ph.title}: ${ph.done} of ${ph.total} done.`, undo: () => { t.status = prev.status; t.done = prev.done; return `“${t.title}” is open again.`; } } : { text: `“${t.title}” is open again.` };
    render({ keepScroll: true }); refreshDrawer();
    if (toDone) { const el = $(`.pp-phase[data-ph="${pi}"]`); if (el && cur === 'projects') { el.classList.add('pp-just-done'); setTimeout(() => el.classList.remove('pp-just-done'), 700); } }
  }
  function reveal(sel, focusIt) {
    const el = $(sel); if (!el) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, r = el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 40) el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    if (focusIt) el.focus({ preventScroll: true });
  }
  function openProject(id, phase, focus) {
    const s = st.projects;
    if (s.id !== id) { s.fb = null; s.editing = ''; s.adding = false; }
    s.id = id; s.focus = !!focus;
    if (phase !== undefined && phase !== '') s.open[id] = Number(phase);
    if (cur !== 'projects') { go('projects'); return; }
    render(); window.scrollTo(0, 0);
    const t = $('#pp-title'); if (t) t.focus({ preventScroll: true });
  }

  // ---------- Actions ----------
  const refLabel = r => isOrg(r)&&record(r)?lk('org',r,record(r).name):P[r] ? pl(r) : PJ[r] ? `<button type="button" class="lk" data-go="projects" data-arg="${r}">${esc(PJ[r].name)}</button>` : E[r] ? lk('event', r, E[r].name) : esc({ partners: 'Partners', feedback: 'Feedback', venues: 'Venues', comms: 'Communications', hours: 'Hours', inbox: 'Website inbox' }[r] || '');
  function vActions() {
    const s = st.actions;
    if (s.view === 'storyboard') return head('Actions', 'Follow-ups from people, website forms and meetings, each with an owner and a due date.') + kbSwitch('actions') + vActionBoard();
    const match = a => !s.owner || (s.owner === 'leads' ? a.owners.some(o => !B[o]) : a.owners.includes(s.owner));
    const rows = L.actions.filter(a => match(a) && (s.status === 'All' || a.status === s.status)).sort((a, b) => a.due - b.due);
    const count = k => L.actions.filter(a => a.status === 'Open' && (k === 'leads' ? a.owners.some(o => !B[o]) : a.owners.includes(k)));
    const ownerOpts = [['', 'Everyone']].concat(L.BOARD.map(b => [b.id, b.first]), [['leads', 'Leads']]).map(([v, t]) => { if (!v) return [v, t]; const c = count(v), late = c.filter(a => a.due < NOW).length; return [v, `${t}: ${c.length} open${late ? `, ${late} late` : ''}`]; });
    return head('Actions', 'Follow-ups from people, website forms and meetings, each with an owner and a due date.') + kbSwitch('actions') + why('actions') +
      chips('actions', 'owner', ownerOpts, 'Filter by owner') +
      chips('actions', 'status', [['Open', 'Open'], ['Stuck', 'Stuck'], ['Done', 'Done'], ['Dropped', 'Dropped'], ['All', 'All']], 'Filter by status') +
      tbl([
        { h: 'Action', f: a => `<b>${esc(a.text)}</b>` },
        { h: 'Owner', f: a => esc(names(a.owners)) },
        { h: 'Due', f: a => ['Open','Stuck'].includes(a.status)&&a.due ? `<span class="${a.due<NOW?'pd-late':''}">${esc(projectClock(diff(NOW,a.due)))}</span><small>${fd(a.due)}</small>` : esc(a.status === 'Done' && a.done ? `Done ${fd(a.done)}` : fd(a.due)) },
        { h: 'For', f: a => refLabel(a.ref) },
        { h: 'Raised', f: a => esc(a.source || `Sunday, ${fd(a.raised)}`) },
        { h: 'Status', f: a => a.status === 'Open' ? `<button type="button" class="btn sm" data-act="act-done|${a.id}">Mark done</button>` : esc(a.status) },
      ], rows) + (rows.length ? '' : '<p class="mut">Nothing here.</p>');
  }

  // ---------- Shifts ----------
  const fillBy = e => add(e.date, -7);
  const shiftEvents = () => L.EVENTS.filter(e => e.date >= NOW && L.shifts.some(x => x.event === e.id)).sort((a, b) => a.date - b.date);
  function shiftState(e) {
    const g = shiftTotals(e.id);
    if (g.filled >= g.need) return ['Full', 't-complete'];
    if (e.shiftsOpen && e.shiftsOpen > NOW) return [`Sign-ups open ${fd(e.shiftsOpen)}`, 't-upcoming'];
    const n = diff(NOW, fillBy(e));
    return n < 0 ? ['Action needed', 't-action'] : n <= 10 ? ['Needs attention', 't-attention'] : ['On track', 't-on_track'];
  }
  function volunteers() {
    const m = new Map();
    const get = id => { if (!m.has(id)) m.set(id, { id, past: [], next: [] }); return m.get(id); };
    L.pastRoles.forEach(r => r.people.forEach(id => get(id).past.push(r)));
    L.shifts.filter(r => E[r.event]?.date >= NOW).forEach(r => r.people.forEach(id => get(id).next.push(r)));
    return [...m.values()].map(v => {
      v.next.sort((a, b) => E[a.event].date - E[b.event].date);
      v.showed = v.past.filter(r => !r.noShow.includes(v.id)).length;
      v.last = v.past.slice().sort((a, b) => E[b.event].date - E[a.event].date)[0] || null;
      return v;
    });
  }
  function vShifts() {
    const s = st.shifts;
    const evs = role === 'lead' ? shiftEvents().filter(e => e.id === 'e5') : shiftEvents();
    if (!evs.some(e => e.id === s.event)) s.event = evs[0].id;
    const e = E[s.event], g = shiftTotals(e.id), open = !(e.shiftsOpen && e.shiftsOpen > NOW);
    let out = head('Volunteer shifts', role === 'lead' ? 'As Growth night’s event lead, you staff your own event’s shifts.' : 'Every event has its own shifts. Pick an event to staff it, and use the roster to see each volunteer across events.') + why('shifts');
    if (role === 'board') {
      const tot = evs.map(ev => shiftTotals(ev.id)), vols = volunteers();
      const pf = sum(L.pastShifts.map(r => r.filled)), ps = sum(L.pastShifts.map(r => r.showed));
      out += figs([[`${sum(tot.map(t => t.filled))} of ${sum(tot.map(t => t.need))}`, `shifts filled across ${evs.length} upcoming events`], [String(vols.filter(v => v.next.length).length), 'volunteers signed up for an upcoming shift'], [String(vols.filter(v => v.past.length).length), 'people have worked a shift this year'], [pct(ps, pf) + '%', 'of sign-ups showed up']]);
    }
    out += `<h2>${role === 'lead' ? 'Your event' : 'Upcoming events'}</h2><div class="pjs" role="group" aria-label="Pick an event">${evs.map(ev => { const t = shiftTotals(ev.id), [lab, cls] = shiftState(ev); return `<button type="button" class="pjb" data-f="shifts|event|${ev.id}" aria-pressed="${ev.id === e.id}"><b>${esc(ev.name)}</b><span class="s mut">${esc(fdw(ev.date))} · ${ev.kind === 'Main' ? 'Main event' : 'Community-run'}</span>${bar(t.need ? t.filled / t.need : 0)}<span class="s">${t.filled} of ${t.need} shifts filled</span>${pill(lab, cls)}</button>`; }).join('')}</div>`;
    out += `<section class="evsh" aria-label="${esc(e.name)} shifts"><h2>${esc(e.name)} shifts</h2><p class="mut">${esc(fdw(e.date))}, ${esc(e.time)}, ${esc(where(e))}. ${esc(runBy(e))}.</p>` +
      figs([[`${g.filled} of ${g.need}`, 'shifts filled'], [plural(diff(NOW, e.date), 'day'), 'until the event'], [fd(open ? fillBy(e) : e.shiftsOpen), open ? 'every shift filled by' : 'sign-ups open']]) +
      tbl([
        { h: 'Shift', f: x => `<b>${esc(x.role)}</b><small>${esc(x.time)}</small>` },
        { h: 'Filled', f: x => `${sbar([[x.people.length / x.need, '']])}<small>${x.people.length} of ${x.need}</small>` },
        { h: 'Volunteers', f: x => x.people.length ? (role === 'board' ? x.people.map(pl).join(', ') : esc(x.people.map(id => P[id].first).join(', '))) : '<span class="mut">Nobody yet</span>' },
        { h: '', f: x => x.people.length >= x.need ? 'Full' : open ? `<button type="button" class="btn sm" data-act="signup|${x.id}">Add a volunteer</button>` : '<span class="mut">Not open yet</span>' },
      ], L.shifts.filter(x => x.event === e.id)) + '</section>';
    if (role !== 'board') return out + '<p class="mut">The volunteer roster and past events hold people’s details, so they are open to the four E-Board members.</p>';
    const vols = volunteers(), q = s.q.trim().toLowerCase();
    const first = v => v.next.length ? E[v.next[0].event].date.getTime() : Infinity;
    const rows = vols.filter(v => (!s.who || (s.who === 'none' ? !v.next.length : v.next.some(r => r.event === s.who))) && (!q || P[v.id].name.toLowerCase().includes(q)))
      .sort((a, b) => first(a) - first(b) || b.past.length - a.past.length || P[a.id].name.localeCompare(P[b.id].name));
    const size = 25, pages = Math.max(1, Math.ceil(rows.length / size));
    if (s.page > pages - 1) s.page = pages - 1;
    const opts = [['', 'Any event or none']].concat(evs.map(ev => [ev.id, `${ev.name}, ${fd(ev.date)}`]), [['none', 'No upcoming shift']]).map(([v, t]) => `<option value="${esc(v)}"${s.who === v ? ' selected' : ''}>${esc(t)}</option>`).join('');
    out += `<h2>Volunteers</h2><p class="mut">${vols.length} people have signed up for a shift. Each row shows their next shift and their record across events.</p>
      <div class="fbar"><div class="fi grow"><label for="shifts-q">Search</label><input id="shifts-q" type="search" data-fi="shifts|q" value="${esc(s.q)}" placeholder="Volunteer name" autocomplete="off"></div><div class="fi"><label for="shifts-who">Signed up for</label><select id="shifts-who" data-fi="shifts|who">${opts}</select></div></div>` +
      tbl([
        { h: 'Volunteer', f: v => `<b>${esc(P[v.id].name)}</b><small>${esc(P[v.id].stage)}</small>` },
        { h: 'Next shift', f: v => v.next.length ? `${esc(E[v.next[0].event].name)}<small>${esc(v.next[0].role)} · ${esc(fd(E[v.next[0].event].date))}${v.next.length > 1 ? ` · and ${v.next.length - 1} more` : ''}</small>` : '<span class="mut">None yet</span>' },
        { h: 'Shifts worked', n: true, f: v => String(v.past.length) },
        { h: 'Showed up', n: true, f: v => v.past.length ? `${v.showed} of ${v.past.length}` : '' },
        { h: 'Last worked', f: v => v.last ? `${esc(E[v.last.event].name)}<small>${esc(v.last.role)} · ${esc(fd(E[v.last.event].date))}</small>` : '<span class="mut">First shift coming up</span>' },
      ], rows.slice(s.page * size, (s.page + 1) * size), v => 'person:' + v.id) + pager('shifts', rows.length, size);
    out += `<h2>Past events</h2><p class="mut s">Coverage: dark is shifts where the volunteer showed up, grey is a sign-up who did not come.</p>` +
      tbl([
        { h: 'Event', f: r => `<b>${esc(E[r.event].name)}</b><small>${esc(fdy(E[r.event].date))} · ${E[r.event].kind === 'Main' ? 'Main event' : 'Community-run'}</small>` },
        { h: 'Shifts', n: true, f: r => String(r.need) },
        { h: 'Filled', n: true, f: r => String(r.filled) },
        { h: 'Showed up', n: true, f: r => String(r.showed) },
        { h: 'Coverage', f: r => sbar([[r.showed / r.need, ''], [(r.filled - r.showed) / r.need, 'l2']]) },
      ], L.pastShifts.slice().sort((a, b) => E[b.event].date - E[a.event].date), r => 'event:' + r.event);
    return out;
  }

  // ---------- Budgets ----------
  const budgetOf = id => L.budgets[id] || { planned: L.BUDGET_LINES.map(() => 0), actual: L.BUDGET_LINES.map(() => 0) };
  function vBudgets() {
    const s = st.budgets;
    const rows = mainEvents().map(e => { const b = budgetOf(e.id); return { e, pl: sum(b.planned), ac: sum(b.actual), sp: sum(L.deals.filter(d => d.event === e.id && d.stage !== 'Asked').map(d => d.amount)) }; });
    const sel = rows.find(r => r.e.id === s.event) || rows[L.sample ? 4 : 0];
    if (!sel) return head('Budgets', 'What each main event was planned to cost, what it cost, and the sponsor money tied to it.') + why('budgets') + '<p>Budgets belong to main events. Add a main event to start its budget. <button type="button" class="lk" data-act="new|event">Add an event</button></p>';
    const b = budgetOf(sel.e.id), heldN = rows.filter(r => r.e.date < NOW).length;
    const tp = sum(rows.map(r => r.pl)), ta = sum(rows.filter(r => r.e.date < NOW).map(r => r.ac));
    return head('Budgets', 'What each event was planned to cost, what it cost, and the sponsor money tied to it. Amaru holds the money for now.') + why('budgets') +
      figs([[money(tp), `planned across ${plural(rows.length, 'main event')}`], [money(ta), `spent on the ${heldN} held so far`], [money(sum(rows.filter(r => r.e.date < NOW).map(r => r.pl)) - ta), `under plan on those ${heldN}`]]) +
      tbl([
        { h: 'Event', f: r => `<b>${esc(r.e.name)}</b><small>${r.e.date < NOW ? 'Held ' + fd(r.e.date) : 'Upcoming ' + fd(r.e.date)}</small>` },
        { h: 'Planned', n: true, f: r => money(r.pl) },
        { h: 'Actual', n: true, f: r => money(r.ac) },
        { h: 'Spent of plan', f: r => `${bar(r.ac / r.pl)}<small>${r.e.date < NOW ? 'Spent' : 'Committed so far'}: ${pct(r.ac, r.pl)}%</small>` },
        { h: 'Event sponsors', n: true, f: r => money(r.sp) },
      ], rows, r => 'bud:' + r.e.id) +
      `<div class="sec-h"><h2>${esc(sel.e.name)}, line by line</h2><button type="button" class="btn sm" data-act="new|budget|${sel.e.id}">Edit this budget</button></div>` +
      tbl([
        { h: 'Line', f: i => esc(L.BUDGET_LINES[i]) },
        { h: 'Planned', n: true, f: i => money(b.planned[i]) },
        { h: sel.e.date < NOW ? 'Actual' : 'Committed', n: true, f: i => money(b.actual[i]) },
        { h: 'Difference', n: true, f: i => { const d = b.actual[i] - b.planned[i]; return sel.e.date < NOW ? (d > 0 ? `${money(d)} over` : d < 0 ? `${money(-d)} under` : 'On plan') : ''; } },
      ], L.BUDGET_LINES.map((_, i) => i));
  }

  // ---------- Leader pathway ----------
  // The five steps, in the order of the OFA manual, and the outcome a good first task leads to.
  const PW = [
    { step: 'Introductory one-on-one', n: 1, col: 'Introductory one-on-one', what: 'Invite within 3 days, then 30 minutes within two weeks. It ends with a hard ask for a first task.' },
    { step: 'First task', n: 2, col: 'First task', what: 'One small task at an event on the calendar, a huddle before doors open, and a debrief within a week.' },
    { step: 'Active volunteer', n: 0, col: 'Active volunteers', what: 'A good first task makes them an active volunteer, with no vote. They can stay as long as they like.' },
    { step: 'Role test', n: 3, col: 'Role test', what: 'They own one piece of a real event, and the event’s E-Board lead fills in the scorecard.' },
    { step: 'Confirmation one-on-one', n: 4, col: 'Confirmation one-on-one', what: 'The E-Board votes on Sunday. Then the point of contact makes the offer and goes through the role card.' },
    { step: 'Confirmed lead', n: 5, col: 'Coaching one-on-ones', what: 'Confirmed leads get 15 minutes after each event they lead: a debrief, one skill and the next goal.' },
  ];
  const PW_OF = {}; PW.forEach(x => { PW_OF[x.step] = x; });
  const RC_OF = {}; L.ROLE_CARDS.forEach(r => { RC_OF[r.role] = r; });
  const cardFor = aim => L.ROLE_CARDS[/chapter/i.test(aim) ? 5 : /segment/i.test(aim) ? 4 : /promotion|content/i.test(aim) ? 3 : /partner|sponsor/i.test(aim) ? 2 : /run|wellness/i.test(aim) ? 1 : 0];
  const RES = r => r === 'Shown' ? pill('Shown', 'ok') : r === 'Not yet' ? pill('Not yet', 't-attention') : pill('Haven’t seen', 'hs');
  const EVERY = [['Follow-through', 0, 'Did what they said, by when they said, without being chased'], ['Care for people', 1, 'Welcomed everyone, including people who could do nothing for them'], ['Serves and connects', 2, 'Introduced people to each other and let the relationship be theirs'], ['Time', 4, 'Gave the time the role needs without strain']];
  const whenD = d => d ? (d > NOW ? fdw(d) : fdy(d)) : '';
  const tfRows = list => `<ul class="tf-l">${list.map(x => `<li><span class="tf-c"><b>${esc(x.k)}</b>${x.look ? `<span class="s"><span class="tf-t">Shown looks like</span> ${esc(x.look)}</span>` : ''}${x.saw ? `<span class="s"><span class="tf-t">Seen</span> ${esc(x.saw)}</span>` : ''}</span>${RES(x.r)}</li>`).join('')}</ul>`;
  // full: the scorecard drawer, with the four character checks written out; otherwise the person record, with them on one line.
  function testFor(c, full) {
    const card = c.card ? RC_OF[c.card] : null, every = EVERY.map(([k, i, look]) => ({ k, look, r: c.score[i] }));
    const everyLine = `<p class="tf-e"><span class="tf-t">Every role</span> ${EVERY.map(([k, i]) => `<span class="tf-ei">${esc(k)} ${RES(c.score[i])}</span>`).join('')}</p>`;
    const focus = c.focus ? `<p class="tf-f"><span class="tf-t">${c.step === 'Confirmed lead' ? 'Coaching goal' : 'One thing to work on'}</span> ${esc(c.focus)}</p>` : '';
    let h = `<div class="tf"><h4>What we’re testing for</h4>`;
    if (!card) {
      const first = c.step === 'Introductory one-on-one' || c.step === 'First task';
      h += `<p class="s mut">The steps are the same for everyone. ${first ? 'The first task checks two things. Once they pick a role, the role checks for it set what the role test looks at.' : 'No role chosen yet. Active volunteers can stay as long as they like, and a role test starts only if they want a role.'}</p>` +
        (c.firstTask ? `<p class="s"><span class="tf-t">First task</span> ${esc(c.firstTask)} <span class="mut">${esc(whenD(c.firstOn))}</span></p>` : '') +
        (first ? tfRows(every.slice(0, 2)) : full ? tfRows(every) : everyLine) + focus;
      return h + '</div>';
    }
    const test = c.roleTest ? `<p class="s"><span class="tf-t">Their test</span> ${esc(c.roleTest)} <span class="mut">${esc(whenD(c.roleOn))}${c.testBy ? ` · scored by ${esc(who(c.testBy))}` : ''}${c.walkOn && c.walkOn > NOW ? ` · walkthrough ${esc(fdw(c.walkOn))}` : ''}</span></p>`
      : `<p class="s"><span class="tf-t">Planned test</span> ${esc(c.planned || card.test)} <span class="mut">not set yet</span></p>`;
    const weak = c.rc.filter(x => x.r === 'Not yet').map(x => `“${x.k}”`);
    const again = c.nextTest ? `<p class="s"><span class="tf-t">Next test</span> ${esc(c.nextTest.task)} <span class="mut">${esc(whenD(c.nextTest.on))} · scored by ${esc(who(c.nextTest.by))}${c.nextTest.walkOn ? ` · walkthrough ${esc(fdw(c.nextTest.walkOn))}` : ''}</span>${weak.length ? ` <span class="mut">The same checks, with ${weak.join(' and ')} first.</span>` : ''}</p>` : '';
    h += `<p class="s mut">The steps are the same for everyone. What we test for comes from the role checks for ${esc(card.role)}, and what “Shown” looks like is agreed for this test at the walkthrough.</p>` +
      `<p class="s"><span class="tf-t">Role checks</span> <b>${esc(card.role)}</b> <span class="mut">${plural(card.checks.length, 'check')}</span></p>` + test +
      tfRows(c.rc) + (full ? `<p class="tf-sub">Every role</p>` + tfRows(every) : everyLine) + focus + again;
    return h + '</div>';
  }
  const stepLabel = c => { const x = PW_OF[c.step]; if (!x) return c.step; if (!x.n) return 'Active volunteer, after step 2, no vote'; return `Step ${x.n} of 5: ${x.step === 'Confirmed lead' ? 'confirmed lead, coaching one-on-ones' : lc1(x.step)}`; };
  function vPathway() {
    const inPath = L.pathway.filter(c => c.step !== 'Confirmed lead');
    const waits = inPath.filter(c => c.welcomed).map(c => diff(c.offered, c.welcomed));
    const card = c => { const p = P[c.pid], late = c.step === 'Introductory one-on-one' && !c.welcomed, due = add(c.offered, 3); return `<button type="button" class="card" data-open="cand:${c.pid}"><b>${esc(p.name)}</b>${c.aim && c.step !== 'Confirmed lead' ? `<span class="s">Aiming for: ${esc(lc1(c.aim))}</span>` : ''}<span class="s">${esc(c.step === 'Confirmed lead' ? c.role : c.next)}</span><span class="s mut">${esc(c.step === 'Confirmed lead' ? 'Confirmed ' + fd(c.confirmedOn) : late ? 'Invite ' + dueLow(due) : c.nextOn ? dueText(c.nextOn) : '')} · ${esc(who(c.poc))}</span>${c.notYet ? pill('Not yet, next task set', 't-attention') : ''}${c.cameBack ? pill('Came back ready') : ''}${late ? pill('Waiting on our invite', diff(NOW, due) < 0 ? 't-action' : 't-attention') : ''}</button>`; };
    return head('Leader pathway', 'Five steps in the order of the OFA manual: an introductory one-on-one, a first task, a role test, a confirmation one-on-one, then coaching. This is how a volunteer becomes an event, segment or chapter lead.') + why('pathway') +
      figs([[String(inPath.length), 'people on the pathway now, not counting confirmed leads'], [plural(median(waits), 'day'), 'median from offer to the one-on-one invite, target 3'], [String(L.pathway.filter(c => ['Active volunteer', 'Role test', 'Confirmation one-on-one', 'Confirmed lead'].includes(c.step)).length), 'past their first task, from active volunteer to lead. Target 6'], [String(L.pathway.filter(c => c.step === 'Confirmed lead').length), 'leads confirmed by E-Board vote']]) +
      `<div class="kb pw">${PW.map(x => { const list = L.pathway.filter(c => c.step === x.step); return `<section${x.n ? '' : ' class="kb-out"'} aria-labelledby="kb-${x.n || 'out'}"><header class="kb-h"><p class="kb-n">${x.n ? `Step ${x.n}` : 'After step 2 · no vote'}</p><h3 id="kb-${x.n || 'out'}">${esc(x.col)}</h3><p class="kb-d">${esc(x.what)}</p><p class="kb-c">${x.step === 'Confirmed lead' ? plural(list.length, 'confirmed lead') : plural(list.length, 'person', 'people')}</p></header>${list.length ? list.map(card).join('') : '<p class="mut s kb-e">Nobody at this step right now.</p>'}</section>`; }).join('')}</div>
      <section class="rcards" aria-labelledby="rc-h"><h2 id="rc-h">Role checks: what each role test looks at</h2><p class="mut s">The five steps are the same for everyone. What a role test looks at comes from the role checks for the role someone is aiming for, and what “Shown” looks like is agreed at the walkthrough before their test. Every role also gets the four character checks: follow-through, care for people, serves and connects, and time.</p>
      <div class="tw"><table class="stack rc-t"><thead><tr><th>Role</th><th>Role test</th><th>Role checks</th><th>Aiming for it</th></tr></thead><tbody>${L.ROLE_CARDS.map(r => { const on = L.pathway.filter(c => c.card === r.role), led = on.filter(c => c.step === 'Confirmed lead').length; return `<tr><td data-l="Role"><b>${esc(r.role)}</b></td><td data-l="Role test">${esc(r.test)}</td><td data-l="Role checks"><ul class="rc-k">${r.checks.map(x => `<li>${esc(x[0])}</li>`).join('')}</ul></td><td data-l="Aiming for it">${on.length ? esc([on.length - led ? plural(on.length - led, 'person', 'people') + ' aiming' : '', led ? plural(led, 'confirmed lead') : ''].filter(Boolean).join(', ')) : '<span class="mut">Nobody yet</span>'}</td></tr>`; }).join('')}</tbody></table></div></section>
      <p class="mut s">A “not yet” always comes with one thing to work on, a next task and a date, and it leads to another role test, never out the door. An event or segment lead takes 3 of 4 E-Board votes; a chapter lead takes all four. The steps follow the OFA Organizing Manual: Part 3 for testing and confirming leaders, Part 4 for the one-on-ones.</p>` + formFields('volunteer');
  }

  // ---------- Feedback ----------
  function vFeedback() {
    const S = L.surveys;
    const sent = sum(S.map(s => s.sent)), resp = sum(S.map(s => s.responses));
    const avg = sum(S.map(s => s.avg * s.responses)) / resp;
    const acked = L.tellus.filter(f => f.ack), ansd = L.tellus.filter(f => f.ans);
    return head('Feedback', 'The survey in every thank-you email, and the Tell us form on our site, complaints'+(L.sample?' about the E-Board included.':' included.')) + why('feedback') +
      figs([[pct(resp, sent) + '%', 'of guests answered the survey'], [resp ? avg.toFixed(1) + ' of 5' : '—', `average rating across ${plural(S.length, 'event')}`], [pct(acked.filter(f => diff(f.on, f.ack) <= 3).length, acked.length) + '%', 'of Tell us notes acknowledged within 3 days'], [pct(ansd.filter(f => diff(f.on, f.ans) <= 14).length, ansd.length) + '%', 'answered within 2 weeks']]) +
      `<h2>Event surveys</h2>` +
      tbl([
        { h: 'Event', f: s => `<b>${esc(E[s.event].name)}</b><small>${fd(E[s.event].date)}</small>` },
        { h: 'Answered', f: s => `${s.responses} of ${s.sent}<small>${pct(s.responses, s.sent)}%</small>` },
        { h: 'Rating', f: s => `${s.avg.toFixed(1)} of 5${sbar(s.counts.slice().reverse().map((c, k) => [c / s.responses, k === 0 ? '' : k === 1 ? 'l2' : 'l4']))}` },
        { h: 'Named someone they met', n: true, f: s => Math.round(s.met * 100) + '%' },
        { h: 'What worked', f: s => esc(s.worked.map(([t, n]) => `${t} (${n})`).join('; ')) },
        { h: 'What to change', f: s => esc(s.change.map(([t, n]) => `${t} (${n})`).join('; ')) },
      ], S) +
      `<h2>Tell us</h2>` +
      tbl([
        { h: 'Received', f: f => esc(fd(f.on)) },
        { h: 'Kind', f: f => `<b>${esc(f.kind)}</b><small>About ${esc(lc(f.about))}</small>` },
        { h: 'What they said', f: f => f.text ? esc(f.text) : '<span class="mut">Visible to the other three only</span>' },
        { h: 'From', f: f => f.anon ? 'Anonymous' : esc(P[f.pid].name) },
        { h: 'Owner', f: f => esc(who(f.owner)) },
        { h: 'Status', f: f => f.status === 'New' ? pill('New', 't-attention') : esc(f.status) },
        { h: 'Acknowledged', f: f => f.ack ? `${fd(f.ack)}<small>${plural(diff(f.on, f.ack), 'day')}</small>` : `<span class="mut">${esc(dueText(add(f.on, 3)))}</span> <button type="button" class="btn sm" data-act="tellack|${f.id}">Mark acknowledged</button>` },
        { h: 'Answered', f: f => f.ans ? `${fd(f.ans)}<small>${plural(diff(f.on, f.ans), 'day')}</small>` : `<button type="button" class="btn sm" data-act="tellans|${f.id}">Mark answered</button>` },
      ], L.tellus.slice().sort((a, b) => b.on - a.on)) +
      (!L.yousaid.length ? '' : `<h2>You said, we did</h2><p class="mut">This list goes into the yearly report.</p><ul class="said">${L.yousaid.map(([a, b, c]) => `<li><span><b>${esc(a)}</b><span class="s mut">${esc(b)}</span></span><span>${esc(c)}</span></li>`).join('')}</ul>`);
  }

  // ---------- Website inbox ----------
  function vInbox() {
    const s = st.inbox;
    const rows = L.inbox.filter(x => !s.form || x.form === s.form);
    const rep = L.inbox.filter(x => x.replied), hrs = rep.map(x => (x.replied - x.at) / 36e5);
    return head('Website inbox', 'Every form on our public site lands here as a person and a follow-up with an owner.') + why('inbox') +
      figs([[String(L.inbox.length), L.sample ? 'submissions in the last three weeks' : 'submissions'], [plural(Math.round(median(hrs)), 'hour'), 'median to our first reply'], [pct(hrs.filter(h => h <= 72).length, hrs.length) + '%', 'answered within 3 days'], [String(L.inbox.filter(x => !x.replied).length), 'waiting on a first reply']]) +
      chips('inbox', 'form', [['', 'All forms']].concat(L.FORMS.map(f => [f.id, f.name])), 'Filter by form') +
      tbl([
        { h: 'Received', f: x => `${esc(fd(x.at))}<small>${esc(ftime(x.at))}</small>` },
        { h: 'Form', f: x => `<b>${esc(FORM[x.form].name)}</b>${x.group ? `<small>${esc(x.group)}</small>` : ''}` },
        { h: 'From', f: x => P[x.pid] ? pl(x.pid) : 'A visitor' },
        { h: 'Follow-up', f: x => `${esc(FORM[x.form].follow)}<small>${esc(who(x.owner))}</small>` },
        { h: 'Due', f: x => x.replied ? esc(fd(x.due)) : pill(dueText(x.due), x.due < NOW ? 't-action' : diff(NOW, x.due) <= 1 ? 't-attention' : '') },
        { h: 'First reply', f: x => x.replied ? `${Math.max(1, Math.round((x.replied - x.at) / 36e5))} hours<small>${esc(x.status)}</small>` : `<button type="button" class="btn sm" data-act="replied|${x.id}">Mark replied</button>` },
      ], rows);
  }

  // ---------- Decisions ----------
  function vDecisions() {
    return head('Decisions', 'What we decided, when, and by what vote.') + why('decisions') +
      `<ul class="rules"><li><b>3 of 4</b> carries an everyday decision.</li><li><b>All four</b> are needed for a major one.</li><li><b>2 to 2</b> means we talk and revote.</li></ul>` +
      tbl([
        { h: 'Date', f: d => esc(fd(d.on)) },
        { h: 'Decision', f: d => `<b>${esc(d.what)}</b>` },
        { h: 'Kind', f: d => esc(d.kind) },
        { h: 'Vote', f: d => d.yes === null ? '<span class="mut">Open</span>' : `${d.yes} yes, ${d.no} no` },
        { h: 'Result', f: d => d.result === 'Carried' ? 'Carried' : pill(d.result, 't-attention') },
        { h: 'Next', f: d => esc(d.next) },
      ], L.decisions.slice().reverse());
  }

  // ---------- Privacy and consent ----------
  function vPrivacy() {
    const pr = L.people.filter(p => p.profile);
    const c = (k, l) => row(l, bar(pr.filter(p => p[k]).length / pr.length), pct(pr.filter(p => p[k]).length, pr.length) + '%');
    const grp = L.orgs.filter(o => o.dir);
    return head('Privacy and consent', 'Who agreed to what, and every request to see, fix or delete someone’s information.') + why('privacy') +
      `<div class="two"><section><h2>Consent on file</h2><p class="mut s">Share of the ${pr.length} people with a profile.</p>${c('upd', 'Updates by email')}${c('intro', 'Introductions')}${c('photo', 'Photos')}${row('Groups in the directory', bar(grp.filter(o => o.listed).length / grp.length), `${grp.filter(o => o.listed).length} of ${grp.length}`)}</section>
      <section><h2>Rules the workspace enforces</h2><ul class="rules col"><li>Member information is open to the four E-Board members only.</li><li>Nothing in the workspace goes to sponsors or partners.</li><li>A group goes in the directory only after written consent.</li><li>Every request gets an owner and a due date.</li></ul></section></div>
      <h2>Requests</h2>` +
      tbl([
        { h: 'Received', f: r => esc(fd(r.on)) },
        { h: 'Request', f: r => `<b>${esc(r.kind)}</b>` },
        { h: 'Person', f: r => pl(r.pid) },
        { h: 'Owner', f: r => esc(who(r.owner)) },
        { h: 'Due', f: r => r.status === 'Done' ? esc(fd(r.due)) : pill(dueText(r.due), '') },
        { h: 'Status', f: r => r.status === 'Done' ? `Done ${fd(r.closed)}<small>${plural(diff(r.on, r.closed), 'day')}</small>` : pill('Open', 't-attention') + ` <button type="button" class="btn sm" data-act="privdone|${r.id}">Mark done</button>` },
      ], L.privacy);
  }

  // ---------- What we track and why ----------
  function vWhy() {
    const groups = [['People and community', ['people', 'map', 'pathway', 'shifts', 'inbox', 'partners']], ['Events and money', ['calendar', 'projects', 'actions', 'sponsors', 'budgets', 'venues', 'talent']], ['Trust', ['feedback', 'privacy', 'decisions', 'hours']]];
    return head('What we track and why', 'Seventeen things, each with a reason, a target where the plan sets one, where the data comes from and who owns it.') +
      groups.map(([g, ids]) => `<h2>${esc(g)}</h2>` + tbl([
        { h: 'What we track', f: id => `<b>${esc(WHY[id].what)}</b>${id !== 'hours' ? `<small><button type="button" class="lk" data-go="${id}">Open</button></small>` : ''}` },
        { h: 'Why', f: id => esc(WHY[id].why) },
        { h: 'Target', f: id => esc(WHY[id].target) },
        { h: 'Comes from', f: id => esc(WHY[id].from) },
        { h: 'Owner', f: id => esc(WHY[id].owner) },
      ], ids, null, 'stack why-t')).join('');
  }

  // ---------- Public site ----------
  const field = (id, label, input, full) => `<div class="field${full ? ' full' : ''}"><label for="${id}">${esc(label)}</label>${input}</div>`;
  const inp = (id, type = 'text', req = true, extra = '') => `<input id="${id}" type="${type}"${req ? ' required' : ''} ${extra}>`;
  const sel = (id, opts, req = true) => `<select id="${id}"${req ? ' required' : ''}>${req ? '<option value="">Choose one</option>' : ''}${opts.map(o => `<option>${esc(o)}</option>`).join('')}</select>`;
  function joinForm(k) {
    if (k === 'updates') return `<form class="form" data-pub="updates">${field('u-name', 'Name', inp('u-name', 'text', true, 'autocomplete="name"'))}${field('u-email', 'Email', inp('u-email', 'email', true, 'autocomplete="email"'))}${field('u-desc', 'What describes you best', sel('u-desc', L.CATS))}${field('u-org', 'Organization or school', inp('u-org', 'text', false))}${field('u-int', 'What interests you', sel('u-int', ['Attending sessions', 'Volunteering', 'Finding a group to join', 'All of it']), true)}<div class="full"><button type="submit" class="btn solid">Get updates</button></div></form>`;
    if (k === 'group') return `<form class="form" data-pub="group">${field('g-group', 'Group name', inp('g-group'))}${field('g-type', 'Kind of group', sel('g-type', ['Community group', 'Student chapter', 'Employee resource group']))}${field('g-size', 'About how many members', inp('g-size', 'number', false, 'min="1"'))}${field('g-name', 'Your name', inp('g-name', 'text', true, 'autocomplete="name"'))}${field('g-email', 'Your email', inp('g-email', 'email', true, 'autocomplete="email"'))}${field('g-role', 'Your role in the group', inp('g-role', 'text', false))}${field('g-needs', 'What would help your group most', '<textarea id="g-needs"></textarea>', true)}<div class="full"><button type="submit" class="btn solid">Bring us in</button></div></form>`;
    if (k === 'partner') return `<form class="form" data-pub="partner">${field('pa-name', 'Name', inp('pa-name', 'text', true, 'autocomplete="name"'))}${field('pa-org', 'Organization', inp('pa-org'))}${field('pa-email', 'Email', inp('pa-email', 'email', true, 'autocomplete="email"'))}${field('pa-type', 'How you want to partner', sel('pa-type', ['Sponsor', 'Venue', 'Speaker or talent', 'Media', 'Something else']))}${field('pa-details', 'Tell us more', '<textarea id="pa-details"></textarea>', true)}<div class="full"><button type="submit" class="btn solid">Start the conversation</button></div></form>`;
    return `<form class="form" data-pub="share">${field('sh-title', 'Title', inp('sh-title'))}${field('sh-kind', 'Kind', sel('sh-kind', ['Event', 'Job or internship', 'Resource']))}${field('sh-date', 'Date, if it is an event', inp('sh-date', 'date', false))}${field('sh-link', 'Link', inp('sh-link', 'url', false, 'placeholder="https://"'))}${field('sh-name', 'Your name', inp('sh-name', 'text', true, 'autocomplete="name"'))}${field('sh-email', 'Your email', inp('sh-email', 'email', true, 'autocomplete="email"'))}<div class="full"><button type="submit" class="btn solid">Share it</button></div></form>`;
  }
  function vSite() {
    const s = st.site;
    const up = L.EVENTS.filter(e => e.date >= NOW).sort((a, b) => a.date - b.date);
    const open = L.calls.filter(c => c.status === 'Open' || c.status === 'Reviewing');
    const tabs = [['updates', 'Get updates'], ['group', 'Bring your group in'], ['partner', 'Partner with us'], ['share', 'Share an event or resource']];
    const applyCall = open.find(c => c.id === s.apply);
    return head(navTitle('site'), L.sample ? 'What visitors see. Send any form and it lands in the workspace with an owner and a due date.' : 'Enter a form that came in another way, such as a row from the forms spreadsheet, and it gets an owner and a due date. The public site does not send here yet.') + `
      <div class="frame"><div class="frame-bar"><span class="url">latinosintechcollective.com</span></div><div class="pub">
        <header class="pub-h"><span class="brand">${TILE}<b>Latinos in Tech Collective</b></span><nav aria-label="Public site sections">${[['pub-sess', 'Sessions'], ['pub-talent', 'Calls for event talent'], ['pub-join', 'Join'], ['pub-tell', 'Tell us']].map(([id, t]) => `<button type="button" class="lk" data-act="scroll|${id}">${t}</button>`).join('')}</nav></header>
        <section class="pub-hero"><h2>We are the hub for Latinos in tech</h2><p>We connect all: professional groups, ERGs, founder networks, student chapters, investors, executives and public officials. Across and up. Starting in Boston.</p></section>
        <section id="pub-sess"><h3>Upcoming sessions</h3><ul class="sess">${up.map(e => `<li><b>${esc(e.name)}</b><span class="mut">${esc(fdw(e.date))}, ${esc(e.time)}</span><span>${esc(where(e))}</span><span class="s mut">RSVP on Luma</span></li>`).join('')}</ul></section>
        <section id="pub-talent"><h3>Calls for event talent</h3><p class="mut">Each event lists the role, compensation and date.</p><div class="calls">${open.filter(eventOpening).map(c => callCard(c, true)).join('')}</div>
        ${open.some(c=>!eventOpening(c))?`<h3>Project opportunities</h3><div class="calls">${open.filter(c=>!eventOpening(c)).map(c=>callCard(c,true)).join('')}</div>`:''}
          ${applyCall ? `<form class="form apply" data-pub="talent" data-call="${applyCall.id}"><h4 class="full">Apply: ${esc(applyCall.tag)} for ${esc(callFor(applyCall))}</h4>${field('ap-name', 'Name or business', inp('ap-name', 'text', true, 'autocomplete="name"'))}${field('ap-email', 'Email', inp('ap-email', 'email', true, 'autocomplete="email"'))}${field('ap-link', 'Link to your work', inp('ap-link', 'url', false, 'placeholder="https://"'))}${field('ap-rate', 'Your rate', inp('ap-rate', 'text', false))}<label class="check full"><input id="ap-latino" type="checkbox"> Latino-owned or Latino-led (optional, self-reported)</label><div class="full"><button type="submit" class="btn solid">Send application</button> <button type="button" class="lk" data-act="apply|">Cancel</button></div></form>` : ''}</section>
        <section id="pub-join"><h3>Join</h3><div class="tabs" role="group" aria-label="Choose a form">${tabs.map(([k, t]) => `<button type="button" class="chip" data-f="site|form|${k}" aria-pressed="${s.form === k}">${t}</button>`).join('')}</div>${joinForm(s.form)}</section>
        <section id="pub-tell"><h3>Tell us</h3><p class="mut">Feedback, ideas and complaints${L.sample ? ', including about the E-Board' : ''}. We acknowledge within 3 days and answer within 2 weeks.</p>
          <form class="form" data-pub="tellus">${field('t-kind', 'This is', sel('t-kind', ['Feedback', 'An idea', 'A complaint']))}${field('t-about', 'About', sel('t-about', ['An event', 'The website', 'An E-Board member', 'Something else']))}${field('t-msg', 'What happened, or what would you change', '<textarea id="t-msg" required></textarea>', true)}<label class="check full"><input id="t-anon" type="checkbox"> Send it anonymously</label>${field('t-name', 'Name, optional', inp('t-name', 'text', false, 'autocomplete="name"'))}${field('t-email', 'Email, optional', inp('t-email', 'email', false, 'autocomplete="email"'))}<div class="full"><button type="submit" class="btn solid">Send</button></div></form></section>
      </div></div>`;
  }
  function personFor(name, email, extra) {
    const e = (email || '').trim().toLowerCase();
    const hit = e && L.people.find(p => p.email === e);
    if (hit) return { p: hit, isNew: false };
    const parts = name.trim().split(/\s+/);
    const p = Object.assign({ id: L.newId('p'), first: parts[0] || 'New', last: parts.slice(1).join(' '), name: name.trim() || 'New contact', email: e || 'no email given', cats: [], bring: null, industry: null, org: null, owner: 'rob', found: 'Our website', profile: false, formOnly: true, checkins: [], y2026: 0, ci: 0, joined: NOW, lastSeen: null, stage: 'Contact', tier: null, upd: false, intro: false, photo: false }, extra || {});
    L.people.push(p); P[p.id] = p;
    return { p, isNew: true };
  }
  const BOARD_NOTE = 'All four E-Board members can read everything here, so a note about one of us would not be private. Share it with the other three directly.';
  function submitPublic(form) {
    const kind = form.dataset.pub;
    if (!L.sample && kind === 'tellus' && form.querySelector('#t-about').value === 'An E-Board member') { toast(BOARD_NOTE); return; }
    const v = id => { const el = form.querySelector('#' + id); return el ? (el.type === 'checkbox' ? el.checked : el.value.trim()) : ''; };
    const made = [];
    let p = null, isNew = false, owner, dueOn = add(NOW, 3), extraMsg = '', goTo = null;
    const at = L.sample ? new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate(), 10, 5) : new Date();
    if (kind === 'updates') { ({ p, isNew } = personFor(v('u-name'), v('u-email'), { cats: [v('u-desc')], org: v('u-org') || null, upd:true })); owner = 'arturo'; if (/Volunteering|All/.test(v('u-int'))) { const c = { pid: p.id, step: 'Introductory one-on-one', offered: NOW, welcomed: null, poc: 'arturo', score: ["Haven't seen", "Haven't seen", "Haven't seen", "Haven't seen", "Haven't seen"], next: 'Send the one-on-one invite', nextOn: add(NOW, 3), notYet: false, cameBack: false, wants: ['Something else'], when: '', note: '', firstTask: null, firstOn: null, aim: '', roleTest: null, roleOn: null, oneOnOne: null }; L.pathway.push(c); made.push([L.pathway, c]); extraMsg = ' They offered to volunteer, so they start the leader pathway with an introductory one-on-one.'; } }
    else if (kind === 'group') { ({ p, isNew } = personFor(v('g-name'), v('g-email'), { cats: ['Group leader'], org: v('g-group') })); owner = 'brian'; dueOn = add(NOW, ((7 - NOW.getDay()) % 7) || 7); const o = { id: L.newId('o'), name: v('g-group'), type: v('g-type') === 'Employee resource group' ? 'ERG' : v('g-type'), contact: p.id, owner: 'brian', ask: 'Join the directory', answer: 'Asked through the website', next: 'Intro call and written consent', nextOn: dueOn, askedOn: NOW, since: NOW, dir: 'Asked for written consent', listed: false }; L.orgs.push(o); O[o.id] = o; made.push([L.orgs, o]); extraMsg = ' The group is in Partners and groups, waiting on written consent before it goes in the directory.'; }
    else if (kind === 'partner') { ({ p, isNew } = personFor(v('pa-name'), v('pa-email'), { org: v('pa-org') })); owner = 'maria'; }
    else if (kind === 'share') { ({ p, isNew } = personFor(v('sh-name'), v('sh-email'))); owner = 'rob'; dueOn = add(NOW, ((7 - NOW.getDay()) % 7) || 7); }
    else if (kind === 'talent') {
      const c = L.calls.find(x => x.id === form.dataset.call), link = bare(v('ap-link'));
      owner = (c.event && E[c.event].pair?.[0]) || 'maria';
      ({ p, isNew } = personFor(v('ap-name'), v('ap-email'), { owner }));
      let t = L.talent.find(x => x.pid === p.id);
      if (t) { const prev = { tags: t.tags, samples: t.samples }; if (!t.tags.includes(c.tag)) t.tags = t.tags.concat(c.tag); if (link && !t.samples) t.samples = link; made.push(['fields', t, prev]); }
      else { t = { id: L.newId('tl'), pid: p.id, name: p.name, kind: 'Person', tags: [c.tag], rate: v('ap-rate') || 'Not given', latino: v('ap-latino') ? 'Yes' : 'Not answered', gigs: [], rating: null, owner, samples: link, via: 'From their application', on: NOW, w9: c.pay === 'Volunteer' ? 'Not needed' : 'Not yet', coi: ['DJ', 'Performer', 'Wellness instructor or run lead', 'Caterer or food vendor'].includes(c.tag) ? 'Not yet' : 'Not needed', notes: {} }; L.talent.push(t); made.push([L.talent, t]); }
      if (!c.applicants.includes(t.id)) { c.apps++; c.applicants.push(t.id); made.push(['apps', c, t.id]); }
      st.site.apply = ''; goTo = ['open:talent:' + t.id, 'Open their record'];
      extraMsg = ` The application is on the ${lc(c.tag)} call, and it is on their talent record.`;
    }
    else if (kind === 'tellus') {
      const anon = v('t-anon'), about = v('t-about'), kindT = v('t-kind').replace(/^(An|A) /, '');
      if (!anon && (v('t-name') || v('t-email'))) ({ p, isNew } = personFor(v('t-name') || 'New contact', v('t-email')));
      owner = about === 'An E-Board member' ? 'other3' : 'rob';
      const f = { id: L.newId('f'), on: NOW, kind: kindT[0].toUpperCase() + kindT.slice(1), about, text: about === 'An E-Board member' ? null : v('t-msg'), owner, status: 'New', ack: null, ans: null, anon: !p, pid: p ? p.id : null };
      L.tellus.push(f); made.push([L.tellus, f]);
      extraMsg = about === 'An E-Board member' ? ' It goes to the other three, and the person it names cannot see it.' : ' It is on the Feedback page.';
    }
    if (p && isNew) made.push([L.people, p]);
    const x = { id: L.newId('n'), form: kind, pid: p ? p.id : null, at, due: dueOn, owner: owner === 'other3' ? 'rob' : owner, replied: null, status: 'New', group: kind === 'group' ? v('g-group') : null };
    L.inbox.unshift(x); made.push([L.inbox, x]);
    const a = { id: L.newId('a'), text: `${FORM[kind].follow}${p ? ': ' + p.name : ''}`, owners: [owner === 'other3' ? 'maria' : owner], raised: NOW, due: dueOn, status: 'Open', ref: p && kind!=='tellus' ? p.id : 'inbox', source: 'Website form', done: null };
    L.actions.unshift(a); made.push([L.actions, a]);
    form.reset();
    const msg = `${p ? (isNew ? `${p.name} is in People as a Contact` : `Matched ${p.name} by email`) : 'Filed without a name'}, and ${owner === 'other3' ? 'the other three have' : who(owner) + ' has'} a follow-up ${dueLow(dueOn)}.${extraMsg}`;
    render({ keepScroll: true });
    toast(msg, () => undoMade(made), role === 'board' ? goTo || ['inbox', 'Open the inbox'] : null);
  }

  // ---------- Under the hood ----------
  const TABLES = [
    ['people', 'Contact ID, name, email, phone, website, LinkedIn, Instagram, title, organization, city, language, connection preferences, role, industry, goals, needs, offers, consent, owner and source'],
    ['activity', 'Person, date, activity type, E-Board contact, notes, profile changes and the next action'],

    ['organizations', 'Groups, employee groups, student chapters, companies, investors, agencies and vendors, with contact, owner, last ask and answer, next step and date, and written directory consent'],
    ['venues', 'Town, neighborhood, setting, map pin, capacity, step-free access, primary contact, cost to host, deposit, quoted on, how to book, fit notes, next step, and every night held there with its partner group'],
    ['events', 'Name, main or community-run, date, venue, E-Board pair, event lead, Luma link and RSVPs'],
    ['check_ins', 'One row per person per event, synced from Luma'],
    ['introductions', 'Who asked, who they want to meet, who connected them, up or across, stage dates, outcome and a thank-you check'],
    ['projects', 'Name, event or standing, owners, start and deadline'],
    ['tasks', 'Phase, title, owner, estimate, deadline, status and what it waits on, with subtasks and dependencies'],
    ['actions', 'One line starting with a verb, owner, due date, event or project, status and where it was raised'],
    ['pathway', 'Step (introductory one-on-one, first task, role test, confirmation one-on-one, active volunteer or confirmed lead), point of contact, what they want to help with, when they can help, anything they told us, the role they are aiming for and its role checks, offer and invite dates, the introductory one-on-one, first task, role test with who scores it and what “Shown” looks like, what was seen, the one thing to work on, confirmation, next step and date'],
    ['role_checks', 'One row per role: the role test and the checks it is scored on, from the leader pathway'],
    ['shifts', 'Event, role, time, how many we need, who signed up and who showed up'],
    ['talent_calls', 'Event role, event, paid or volunteer, budget, deadline and status'],
    ['talent', 'A person, whose contact details stay on their People row, or a business with its main contact, email, phone, website, LinkedIn and Instagram. Event roles, what they want to do in their own words, rate and what it includes, when they can do it, where they travel, work samples, W-9 and insurance, Latino-owned (self-reported), owner, past events, debrief notes and rating'],
    ['sponsorships', 'Organization, package, event, stage, amount, pledge and payment dates, owner and partner report date'],
    ['budget_lines', 'Event, line, planned and actual'],
    ['feedback', 'Survey answers and Tell us notes, with owner, status and the dates we acknowledged and answered'],
    ['form_submissions', 'Every website form as sent, with the person and follow-up it created'],
    ['decisions', 'Decision, date, everyday or major, the vote and the result'],
    ['privacy_requests', 'Person, kind of request, received, due, owner and closed on'],
    ['hours', 'E-Board member, month and hours'],
  ];
  function vData() {
    return head('Under the hood', 'How the workspace would be built: where information comes in, the tables behind it, and who sees what.') + `
      <figure class="flow"><svg viewBox="0 0 760 350" role="img" aria-label="Five inputs write to one database; the workspace reads and writes everything, an event lead reads one event, and the public site shows the calendar and calls">
        <defs><marker id="fah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="currentColor"/></marker></defs>
        <g class="bx">${[['Website forms', 'a person and a follow-up', 14], ['Calls for event talent', 'applications', 80], ['Tell us', 'feedback and complaints', 146], ['Luma', 'RSVPs and check-ins', 212], ['New button and CSV', 'typed in or imported', 278]].map(([t, s, y]) => `<rect x="16" y="${y}" width="200" height="52" rx="10"/><text x="30" y="${y + 22}" class="t1">${t}</text><text x="30" y="${y + 40}" class="t2">${s}</text><line x1="216" y1="${y + 26}" x2="288" y2="${y + 26}" marker-end="url(#fah)"/>`).join('')}</g>
        <text x="252" y="32" class="t3" text-anchor="middle">writes</text><text x="252" y="230" class="t3" text-anchor="middle">nightly</text><text x="252" y="296" class="t3" text-anchor="middle">by hand</text>
        <path d="M290,34 L290,308 A90,14 0 0,0 470,308 L470,34" class="cyl"/><ellipse cx="380" cy="34" rx="90" ry="14" class="cyl"/>
        <text x="380" y="160" text-anchor="middle" class="t1">Database</text><text x="380" y="182" text-anchor="middle" class="t2">21 tables, one for</text><text x="380" y="200" text-anchor="middle" class="t2">each thing we track</text>
        <g class="bx">${[['Workspace', 'the four of us, everything', 56, 'reads, writes', true], ['Event lead view', 'plan, shifts and talent', 142, 'one event', false], ['Public site', 'calendar and calls', 228, 'events only', false]].map(([t, s, y, l, both]) => `<rect x="544" y="${y}" width="200" height="64" rx="10"/><text x="558" y="${y + 28}" class="t1">${t}</text><text x="558" y="${y + 47}" class="t2">${s}</text><line x1="472" y1="${y + 32}" x2="542" y2="${y + 32}" marker-end="url(#fah)"${both ? ' marker-start="url(#fah)"' : ''}/><text x="507" y="${y + 24}" class="t3" text-anchor="middle">${l}</text>`).join('')}</g>
      </svg><figcaption>Everything comes in through five doors and lands in one database. The four of us see everything, an event lead sees one event, and the public sees the calendar and the calls.</figcaption></figure>
      <div class="two"><section><h2>Who sees what</h2>` +
      tbl([
        { h: 'Who', f: r => `<b>${esc(r[0])}</b>` },
        { h: 'Sees', f: r => esc(r[1]) },
        { h: 'Changes', f: r => esc(r[2]) },
      ], [['E-Board member', 'Everything, members included', 'Everything'], ['Event lead', 'Their event’s plan, shifts and talent calls', 'Their own tasks and shifts'], ['Public visitor', 'Upcoming events and open calls', 'Only what they send through a form']], null, '') +
      `</section><section><h2>Taken from Amaru Motion</h2><ul class="rules col"><li>Projects with phases, subtasks, estimates and planned dates</li><li>Task dependencies, so a task shows what it waits on</li><li>Plan health: Action needed, Needs attention, On track, Upcoming, Complete</li><li>The roadmap and the timeline, with a today line and dependency curves</li><li>The connection map’s intro stages, with a connector and up or across added</li></ul>
      <h2>Open before we build</h2><ul class="rules col"><li>Where the data lives, and who owns it</li><li>Where the code lives and who can deploy it</li><li>Sign-in for the four of us and for event leads</li><li>Luma Plus for automatic check-ins, or a CSV after each event</li></ul></section></div>
      <h2>The tables</h2>` + tbl([{ h: 'Table', f: r => `<code>${esc(r[0])}</code>` }, { h: 'What it holds', f: r => esc(r[1]) }], TABLES, null, '');
  }

  const vLock = () => `<div class="lock">${LOCK}<h1>E-Board only</h1><p>Member information is open to the four E-Board members. As Growth night’s event lead, ${esc(P[LUCIA].name)} sees that event’s plan, shifts and talent calls.</p><div class="note-a"><button type="button" class="btn solid" data-go="projects" data-arg="pj-e5">Open Growth night’s plan</button><button type="button" class="btn" data-act="as-board">Switch back to E-Board</button></div></div>`;

  // ---------- Adding information: entry forms ----------
  const TIER_OF = { 'Student or career changer': 0, 'Aspiring founder': 0, Supporter: 0, Builder: 1, Founder: 1, 'Group leader': 2, 'Executive or people leader': 3, Funder: 3 };
  const ORG_TYPES = ['Community group', 'Student chapter', 'ERG', 'Company', 'Investor', 'Public agency', 'Media', 'Local business', 'Vendor'];
  const findPerson = s => { const q = normalize(s); if (!q) return null; const hits=L.people.filter(p => normalize(p.name) === q || normalize(p.email) === q); return hits.length === 1 ? hits[0] : null; };
  const boardOpts = () => L.BOARD.map(b => [b.id, b.first]);
  const taskOwners = () => role === 'lead' ? [[LUCIA, P[LUCIA].name]].concat(E.e5.pair.map(k => [k, who(k)])) : boardOpts().concat([...new Set(mainEvents().filter(e => e.lead).map(e => e.lead))].map(id => [id, P[id].name]));
  const depOpts = pj => pj.phases.flatMap(ph => ph.tasks.map(id => TK[id])).map(t => [t.id, (t.status === 'done' ? 'Done: ' : '') + t.title]);
  const DL = {
    'dl-connectors': () => L.BOARD.concat(L.people).map(p=>'<option value="'+esc(p.name)+'"></option>').join(''),
    'dl-people': () => L.people.map(p => `<option value="${esc(p.name)}"></option>`).join(''),
    'dl-orgs': () => L.orgs.map(o => `<option value="${esc(o.name)}"></option>`).join(''),
    'dl-venues': () => L.VENUES.map(v => `<option value="${esc(v.name)}"></option>`).join(''),
  };
  let ADDED = [];
  function fieldHtml(f) {
    const id = 'nf-' + f.k, req = f.req ? ' required' : '', star = f.req ? ' <span class="req" aria-hidden="true">*</span>' : '';
    const hint = f.hint ? `<span class="hint" id="${id}-h">${esc(f.hint)}</span>` : '', desc = f.hint ? ` aria-describedby="${id}-h"` : '';
    const val = f.v == null ? '' : String(f.v);
    if (f.t === 'check') return `<label class="check full"><input id="${id}" name="${f.k}" type="checkbox"${f.v ? ' checked' : ''}> ${esc(f.l)}</label>`;
    const optH = o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${val === String(v) ? ' selected' : ''}>${esc(t)}</option>`; };
    let input;
    if (f.t === 'select') input = `<select id="${id}" name="${f.k}"${req}${desc}>${f.ph === false ? '' : `<option value="">${esc(f.ph || 'Choose one')}</option>`}${f.o.map(optH).join('')}</select>`;
    else if (f.t === 'groups') input = `<select id="${id}" name="${f.k}"${req}${desc}>${f.groups.map(([g, opts]) => `<optgroup label="${esc(g)}">${opts.map(optH).join('')}</optgroup>`).join('')}</select>`;
    else if (f.t === 'textarea') input = `<textarea id="${id}" name="${f.k}"${req}${desc}>${esc(val)}</textarea>`;
    else input = `<input id="${id}" name="${f.k}" type="${f.t || 'text'}"${req}${desc}${f.list ? ` list="${f.list}"` : ''}${f.min != null ? ` min="${f.min}"` : ''}${f.max != null ? ` max="${f.max}"` : ''} value="${esc(val)}" autocomplete="off">`;
    return `<div class="field${f.full ? ' full' : ''}"><label for="${id}">${esc(f.l)}${star}</label>${input}${hint}</div>`;
  }
  // One form per kind of record. Each save returns a message, an undo and where to look.
  const NEWF = {
    talent: {
      title: 'Add event talent', kick: 'Event talent',
      note: 'Most event talent comes in through the talent form on our website. This is for someone you booked or met another way. A person’s contact details go on their People record, so they live in one place.',
      fields: pid => { const p = P[pid] || {}; return [
        { k: 'kind', l: 'This is', t: 'select', o: ['A person', 'A business'], v: 'A person', ph: false },
        { k: 'name', l: 'Name', list: 'dl-people', req: true, v: p.name || '', hint: 'For a person, start typing a name from People. For a business, its name.' },
        { k: 'tag', l: 'Event role', t: 'select', o: L.TAGS, req: true },
        { k: 'contact', l: 'Main contact, for a business', list: 'dl-people' },
        { k: 'pitch', l: 'What they want to do with us, in their words', t: 'textarea', full: true },
        { k: 'email', l: 'Email', t: 'email', v: p.email && p.email.includes('@') ? p.email : '', hint: 'Someone new needs one: it is the match key.' },
        { k: 'phone', l: 'Phone', t: 'tel', v: p.phone || '' },
        { k: 'website', l: 'Website', v: bare(p.website) },
        { k: 'instagram', l: 'Instagram', v: p.instagram || '' },
        { k: 'linkedin', l: 'LinkedIn', v: bare(p.linkedin) },
        { k: 'city', l: 'Based in', v: p.city || '' },
        { k: 'prefer', l: 'Best way to reach them', t: 'select', o: PREFER, v: PREFER.includes(p.preference) ? p.preference : 'Email', ph: false },
        { k: 'langs', l: 'Languages', t: 'select', o: LANGS, v: LANGS.includes(p.language) ? p.language : '' },
        { k: 'samples', l: 'Link to their work', hint: 'A portfolio, a reel or a SoundCloud page.' },
        { k: 'rate', l: 'Rate', hint: 'For example, $300 a night, or Volunteer.' },
        { k: 'avail', l: 'When they can do it', t: 'select', o: WHEN_T },
        { k: 'latino', l: 'Latino-owned or Latino-led, self-reported', t: 'select', o: ['Yes', 'No', 'Not answered'], v: 'Not answered', ph: false },
        { k: 'owner', l: 'Owner', t: 'select', o: boardOpts(), req: true, v: p.owner || '' },
      ]; },
      save(v) {
        const made = [], rate = v.rate || 'Not given';
        const prof = { tags: [v.tag], rate, latino: v.latino, gigs: [], rating: null, owner: v.owner, pitch: v.pitch, via: 'Added by hand', on: NOW, samples: bare(v.samples), avail: v.avail, w9: /\$/.test(rate) ? 'Not yet' : 'Not needed', coi: ['DJ', 'Performer', 'Wellness instructor or run lead', 'Caterer or food vendor'].includes(v.tag) ? 'Not yet' : 'Not needed', notes: {} };
        const reach = { phone: v.phone, website: web(v.website), instagram: igh(v.instagram), linkedin: web(v.linkedin), city: v.city, preference: v.prefer, language: v.langs };
        if (v.kind === 'A business') {
          if (L.talent.some(t => t.kind === 'Business' && t.name.toLowerCase() === v.name.toLowerCase())) return { err: `${v.name} is already on the event roster.` };
          const cp = findPerson(v.contact), org = L.orgs.find(o => o.name.toLowerCase() === v.name.toLowerCase());
          const t = Object.assign({ id: L.newId('tl'), name: v.name, kind: 'Business', oid: org ? org.id : null, contact: v.contact ? [cp ? cp.name : v.contact, ''] : null, contactPid: cp ? cp.id : null, email: v.email.toLowerCase() }, prof, reach);
          L.talent.push(t); made.push([L.talent, t]);
          return { msg: `${t.name} is on the event roster as a business, with ${who(v.owner)} as owner.`, undo: () => undoMade(made), go: ['open:talent:' + t.id, 'Open the record'], what: `Event talent: ${t.name}` };
        }
        let p = findPerson(v.name) || findPerson(v.email), isNew = false;
        if (p && L.talent.some(t => t.pid === p.id)) return { err: `${p.name} is already on the event roster.` };
        if (!p) {
          if (!v.email) return { err: 'Add their email. Someone new needs one, so nobody goes in twice.' };
          ({ p, isNew } = personFor(v.name, v.email, Object.assign({ owner: v.owner, found: 'In person', formOnly: false }, reach)));
          made.push([L.people, p]);
        } else fillIn(p, reach, made);
        const t = Object.assign({ id: L.newId('tl'), pid: p.id, name: p.name, kind: 'Person' }, prof);
        L.talent.push(t); made.push([L.talent, t]);
        return { msg: `${p.name} is on the event roster${isNew ? ', and in People as a Contact' : ''}, with ${who(v.owner)} as owner.`, undo: () => undoMade(made), go: ['open:talent:' + t.id, 'Open the record'], what: `Event talent: ${p.name}` };
      },
    },
    person: {
      title: 'Add a person', kick: 'People',
      note: 'Most people arrive on their own, through a website form or a Luma check-in. This is for someone you met in person.',
      fields: lane => [
        { k: 'lane', l: 'Board stage', t:'select', o: lanes(), v:lane || lanes()[0][0], ph:false },
        { k: 'name', l: 'Full name', req: true },
        { k: 'email', l: 'Email', t: 'email', req: true, hint: 'Email is the match key, so nobody goes in twice.' },
        { k: 'phone', l: 'Phone', t: 'tel' },
        { k: 'city', l: 'Based in' },
        { k: 'linkedin', l: 'LinkedIn' },
        { k: 'instagram', l: 'Instagram' },
        { k: 'website', l: 'Website' },
        { k: 'prefer', l: 'Best way to reach them', t: 'select', o: PREFER, v: 'Email', ph: false },
        { k: 'langs', l: 'Languages', t: 'select', o: LANGS },
        { k: 'org', l: 'Organization or school' },
        { k: 'city', l: 'City or town' },
        { k: 'cat', l: 'Professional category', t: 'select', o: L.CATS },
        { k: 'bring', l: 'What they bring', t: 'select', o: L.BRING.map(b => [b.id, b.name]) },
        { k: 'found', l: 'How they found us', t: 'select', o: ['In person', 'A friend', 'Instagram', 'LinkedIn', 'A partner group', 'Luma', 'Our website', 'Tech Week'], v: 'In person', ph: false },
        { k: 'owner', l: 'Owner', t: 'select', o: boardOpts(), req: true },
        { k: 'upd', l: 'Agreed to updates by email', t: 'check' },
        { k: 'intro', l: 'Open to introduction requests', t: 'check' },
        { k: 'photo', l: 'Agreed to event photography', t: 'check' },
      ],
      save(v) {
        const hit = L.people.find(p => p.email === v.email.toLowerCase());
        if (hit) return { err: `${hit.name} is already in People with that email.` };
        const { p } = personFor(v.name, v.email, { city:v.city||'',cats: v.cat ? [v.cat] : [], bring: v.bring || null, org: v.org || null, owner: v.owner, found: v.found, profile: !!v.cat, formOnly: false, upd: v.upd, intro: v.intro, photo: v.photo, tier: v.cat ? TIER_OF[v.cat] : null, phone: v.phone, city: v.city, linkedin: web(v.linkedin), instagram: igh(v.instagram), website: web(v.website), preference: v.prefer, language: v.langs });
        p.initialLane = v.lane; kbInit(); Object.assign(st.people,{gap:'',city:'',need:'',offer:'',follow:'',q:'',stage:'',cat:'',owner:'',bring:'',lane:'',page:0});
        return { msg: `${p.name} is in People as a Contact, with ${who(v.owner)} as owner.`, undo: () => { const i = L.people.indexOf(p); if (i >= 0) L.people.splice(i, 1); delete P[p.id]; }, go: ['open:person:' + p.id, 'Open their profile'], what: `Person: ${p.name}` };
      },
    },
    volunteer: {
      title: 'Add a volunteer', kick: 'Leader pathway',
      note: 'Someone who offers to help starts with an introductory one-on-one. The invite goes out within 3 days.',
      fields: () => [
        { k: 'person', l: 'Person', list: 'dl-people', req: true, full: true, hint: 'Start typing a name from People. Add them as a person first if they are new.' },
        { k: 'poc', l: 'Point of contact', t: 'select', o: boardOpts(), req: true },
        { k: 'offered', l: 'Offered to help on', t: 'date', v: iso(NOW), req: true },
        { k: 'wants', l: 'What they want to help with', t: 'select', o: L.HELP },
        { k: 'when', l: 'When they can help', t: 'select', o: WHEN_V },
        { k: 'note', l: 'Anything they told us', t: 'textarea', full: true },
      ],
      save(v) {
        const p = findPerson(v.person); if (!p) return { err: 'Pick someone who is already in People.' };
        if (L.pathway.some(c => c.pid === p.id)) return { err: `${p.name} is already on the pathway.` };
        const on = toDate(v.offered) || NOW;
        const c = { pid: p.id, step: 'Introductory one-on-one', offered: on, welcomed: null, poc: v.poc, score: Array(5).fill("Haven't seen"), next: 'Send the one-on-one invite', nextOn: add(on, 3), notYet: false, cameBack: false, wants: v.wants ? [v.wants] : [], when: v.when || '', note: v.note || '', firstTask: null, firstOn: null, aim: '', roleTest: null, roleOn: null, oneOnOne: null };
        L.pathway.push(c);
        const prev = p.stage; if (p.stage !== 'Lead') p.stage = 'Volunteer';
        return { msg: `${p.name} starts the leader pathway with an introductory one-on-one. ${who(v.poc)}’s invite is ${dueLow(c.nextOn)}.`, undo: () => { L.pathway.splice(L.pathway.indexOf(c), 1); p.stage = prev; }, go: ['open:cand:' + p.id, 'Open the scorecard'], what: `Volunteer: ${p.name}` };
      },
    },
    intro: {
      title: 'Log an introduction', kick: 'Connections',
      note: 'Record a request or an introduction. Only Introduced and Met count toward confirmed paths.',
      fields: (pid,target,by) => [
        { k:'from', l:'Who asked',list:'dl-people',req:true,v:P[pid]?.name||'' },
        { k:'to', l:'Who they want to meet',list:'dl-people',req:true,v:P[target]?.name||'' },
        { k:'via', l:'Connector',list:'dl-connectors',req:true,hint:'E-Board member or contact',v:B[by]?.name||'' },
        { k:'dir', l:'Direction',t:'select',o:[['Up','Up to a decision maker'],['Across','Across to a peer']],req:true },
        { k:'stage',l:'Stage',t:'select',o:['Asked','Offered','Introduced','Met'],ph:false },
        { k:'date',l:'Date logged',t:'date',v:iso(NOW),max:iso(NOW),req:true },
        { k:'note',l:'Context and next steps',t:'textarea',full:true }
      ],
      save(v) {
        const a=findPerson(v.from), b=findPerson(v.to), via=L.BOARD.find(p=>normalize(p.name)===normalize(v.via))||findPerson(v.via);
        if(!a||!b||!via) return {err:'Choose each person from the workspace. Use email to distinguish contacts with the same name.'};
        if(new Set([a.id,b.id,via.id]).size!==3)return {err:'The requester, connector and person they want to meet must be different people.'};
        const dup=L.intros.find(i=>i.from===a.id && i.to===b.id && i.via===via.id && i.stage!=='Not a fit');
        if(dup)return {err:'This request already exists through '+via.name+'. Open it from the map to record a follow-up.'};
        const d=toDate(v.date),i={id:L.newId('i'),from:a.id,to:b.id,via:via.id,dir:v.dir,stage:v.stage,asked:d,
          offered:v.stage==='Offered'?d:null,introduced:['Met','Introduced'].includes(v.stage)?d:null,met:v.stage==='Met'?d:null,
          closed:null,outcome:'',thanked:false,note:(v.note||'Logged by hand').replace(/\.+$/,'')};
        i.atCompany=companyAtEntry([i.from,i.to,i.via]);L.intros.push(i);
        const previous=netState(),past=net.trail.slice();
        if(cur==='map') {net.group='people';net.mode='overview';net.page=0;net.focus=b.id;if(previous.focus!==b.id)net.trail.push(previous);}
        return {msg:'Logged '+a.name+'’s request to meet '+b.name+'.',undo:()=>{L.intros.splice(L.intros.indexOf(i),1);Object.assign(net,previous,{trail:past});},go:['open:intro:'+i.id,'Open record'],what:'Introduction · '+a.name+' and '+b.name};
      },
    },

    org: {
      title: 'Add an organization', kick: 'Partners and groups',
      note: 'A group goes in the public directory only after its written consent.',
      fields: () => [
        { k: 'name', l: 'Organization', req: true },
        { k: 'type', l: 'Type', t: 'select', o: ORG_TYPES.map(t => [t, t === 'ERG' ? 'Employee resource group' : t]), req: true },
        { k: 'contact', l: 'Main contact', list: 'dl-people', req: true, hint: 'Someone already in People.' },
        { k: 'owner', l: 'Our owner', t: 'select', o: boardOpts(), req: true },
        { k: 'ask', l: 'What we asked for', v: 'An intro call' },
        { k: 'next', l: 'Next step', req: true, v: 'Set up the intro call' },
        { k: 'nextOn', l: 'Next step by', t: 'date', v: iso(add(NOW, 7)), req: true },
      ],
      save(v) {
        if (ORGN[v.name]) return { err: `${v.name} is already in Partners and groups.` };
        const p = findPerson(v.contact); if (!p) return { err: 'Pick the main contact from People. Add them as a person first if they are new.' };
        const grp = ['Community group', 'Student chapter', 'ERG'].includes(v.type);
        const o = { id: L.newId('o'), name: v.name, type: v.type, contact: p.id, owner: v.owner, ask: v.ask || 'An intro call', answer: 'Waiting', askedOn: NOW, next: v.next, nextOn: toDate(v.nextOn) || add(NOW, 7), since: NOW, dir: grp ? 'Asked for written consent' : null, listed: false };
        L.orgs.push(o); O[o.id] = o; ORGN[o.name] = o;
        return { msg: `${o.name} is in Partners and groups${grp ? ', waiting on written consent before it goes in the directory' : ''}.`, undo: () => { L.orgs.splice(L.orgs.indexOf(o), 1); delete O[o.id]; delete ORGN[o.name]; }, go: ['open:org:' + o.id, 'Open it'], what: `Organization: ${o.name}` };
      },
    },
    deal: {
      title: 'Add a sponsorship', kick: 'Sponsors',
      note: 'Pledged is not received, so each sponsorship moves from Asked to Pledged to Received.',
      fields: () => [
        { k: 'org', l: 'Organization', list: 'dl-orgs', req: true },
        { k: 'pkg', l: 'Package', t: 'select', o: L.PACKAGES.map(k => [k.id, `${k.name}, ${money(k.amount)}`]), req: true },
        { k: 'event', l: 'For', t: 'select', o: [['', 'The whole year']].concat(mainEvents().filter(e => e.date >= NOW).map(e => [e.id, e.name])), ph: false },
        { k: 'stage', l: 'Stage', t: 'select', o: ['Asked', 'Pledged', 'Received'], v: 'Asked', ph: false },
        { k: 'answerBy', l: 'Answer due', t: 'date', v: iso(add(NOW, 21)), hint: 'For an ask that is still open.' },
        { k: 'owner', l: 'Owner', t: 'select', o: boardOpts(), req: true },
      ],
      save(v) {
        const k = L.PACKAGES.find(x => x.id === v.pkg), o = ORGN[v.org];
        const d = { id: L.newId('d'), org: v.org, oid: o ? o.id : null, pkg: v.pkg, event: v.event || null, stage: v.stage, amount: k.amount, owner: v.owner, askedOn: NOW, answerBy: v.stage === 'Asked' ? toDate(v.answerBy) || add(NOW, 21) : null, pledged: v.stage !== 'Asked' ? NOW : null, received: v.stage === 'Received' ? NOW : null, note: '' };
        L.deals.push(d);
        return { msg: `${v.org}: the ${lc(k.name)} package, ${money(k.amount)}, ${lc(v.stage)}.`, undo: () => { L.deals.splice(L.deals.indexOf(d), 1); }, go: ['open:deal:' + d.id, 'Open it'], what: `Sponsorship: ${v.org}` };
      },
    },
    venue: {
      title: 'Add a venue', kick: 'Venues',
      note: 'Who to call, what it costs and whether it is step-free, so the next booking does not start from zero.',
      fields: () => [
        { k: 'name', l: 'Venue', req: true },
        { k: 'town', l: 'Town or city', t: 'select', o: L.TOWNS.map(t => t.name).sort(), req: true, hint: 'The town puts it on the venue map.' },
        { k: 'area', l: 'Neighborhood or area', req: true },
        { k: 'type', l: 'Setting', t: 'select', o: ['Event loft', 'Event hall', 'Rooftop', 'Coworking', 'Makerspace', 'Corporate', 'Café', 'Bar', 'Library', 'Community center', 'Arts space', 'Outdoors'], req: true },
        { k: 'kind', l: 'Cost', t: 'select', o: ['Free', 'Sponsor-hosted', 'Paid'], req: true },
        { k: 'short', l: 'Cost to host', req: true, hint: 'For example, a $1,500 food and drink minimum.' },
        { k: 'cap', l: 'Capacity', t: 'number', min: 1, req: true },
        { k: 'step', l: 'Step-free access', t: 'select', o: ['Yes', 'Partly', 'No', 'Not checked yet'], req: true },
        { k: 'contact', l: 'Primary contact', req: true },
        { k: 'role', l: 'Their role' },
        { k: 'email', l: 'Contact email', t: 'email' },
        { k: 'phone', l: 'Contact phone', t: 'tel' },
        { k: 'book', l: 'How to book' },
      ],
      save(v) {
        const x = Object.assign({}, { id: L.newId('v'), name: v.name, area: v.area, town: v.town, hood: v.area === v.town ? '' : v.area, nights: [], type: v.type, kind: v.kind, cap: Number(v.cap) || 0, step: v.step, contact: v.contact, role: v.role || 'Contact', email: v.email || 'Not given yet', phone: v.phone || 'Not given yet', short: v.short, fee: v.short, deposit: 'Not given yet', included: 'Not given yet', quoted: NOW, book: v.book || 'Not given yet', latino: 'Not answered', fit: 'Added by hand. Add notes after the first visit.', next: v.step === 'Yes' ? 'Visit and confirm the details' : 'Check step-free access before we book', nextOn: add(NOW, 14) });
        L.VENUES.push(x); V[x.id] = x;
        return { msg: `${x.name} is in Venues, with ${x.contact} as the primary contact.`, undo: () => { L.VENUES.splice(L.VENUES.indexOf(x), 1); delete V[x.id]; }, go: ['open:venue:' + x.id, 'Open it'], what: `Venue: ${x.name}` };
      },
    },
    call: {
      title: 'Post a call for event talent', kick: 'Event talent',
      note: L.sample ? 'Open calls show on the public site, tagged by event role, until the deadline.' : 'This tracks the call and who applied. Post it on the public site yourself.',
      fields: () => [
        { k: 'tag', l: 'Event role', t: 'select', o: L.TAGS, req: true },
        { k: 'event', l: 'For', t: 'select', o: [['', 'Any LiTC event']].concat(L.EVENTS.filter(e => e.date >= NOW).sort((a, b) => a.date - b.date).map(e => [e.id, `${e.name}, ${fd(e.date)}`])), ph: false },
        { k: 'pay', l: 'Pay', t: 'select', o: ['Volunteer', 'Paid', 'Stipend'], req: true },
        { k: 'budget', l: 'Budget in dollars', t: 'number', min: 0, hint: 'Leave empty for a volunteer call.' },
        { k: 'need', l: 'How many we need', t: 'number', min: 1, v: '1', req: true },
        { k: 'deadline', l: 'Apply by', t: 'date', v: iso(add(NOW, 14)) },
      ],
      save(v) {
        const c = { id: L.newId('k'), tag: v.tag, event: v.event || null, project: 'Any LiTC event', pay: v.pay, budget: Number(v.budget) || 0, need: Math.max(1, Number(v.need) || 1), booked: 0, apps: 0, applicants: [], deadline: toDate(v.deadline), status: 'Open' };
        L.calls.push(c);
        return { msg: `The ${lc(v.tag)} call is ${L.sample ? 'live on the public site' : 'open'}${c.deadline ? `, open until ${fd(c.deadline)}` : ''}.`, undo: () => { L.calls.splice(L.calls.indexOf(c), 1); }, go: ['open:call:' + c.id, 'Open it'], what: `Call for event talent: ${v.tag}` };
      },
    },
    event: {
      title: 'Add an event', kick: 'Calendar',
      note: 'Past events are welcome too. After an event, import its Luma guest list to record who came.',
      fields: () => [
        { k: 'name', l: 'Event name', req: true },
        { k: 'kind', l: 'Kind', t: 'select', o: [['Main', 'Main event'], ['Community-run', 'Community-run']], v: 'Main', ph: false },
        { k: 'date', l: 'Date', t: 'date', v: iso(add(NOW, 21)), req: true },
        { k: 'time', l: 'Time', v: '6 to 8pm', req: true },
        { k: 'place', l: 'Place', list: 'dl-venues', req: true, hint: 'Pick a venue from the list or type a place.' },
        { k: 'b1', l: 'Board lead', t: 'select', o: boardOpts(), req: true, v: L.me?.id || 'rob' },
        { k: 'b2', l: 'Second board lead', t: 'select', o: boardOpts(), ph: 'None' },
        { k: 'lead', l: 'Event lead', t: 'select', o: L.people.filter(p => ['Lead', 'Volunteer'].includes(p.stage)).map(p => [p.id, p.name]), ph: 'None yet' },
        { k: 'about', l: 'What it is', t: 'textarea', full: true },
      ],
      save(v) {
        const d = toDate(v.date); if (!d) return { err: 'Pick a date.' };
        const ven = L.VENUES.find(x => x.name.toLowerCase() === v.place.toLowerCase());
        const e = Object.assign({}, { id: L.newId('c'), name: v.name, kind: v.kind || 'Community-run', ...(v.b1 ? { pair: distinct([v.b1, v.b2].filter(Boolean)) } : {}), date: d, time: v.time, venue: ven ? ven.id : null, place: ven ? '' : v.place, lead: v.lead || null, about: v.about || '', guests: [], returning: 0, rsvp: 0, ci: 0 });
        L.EVENTS.push(e); E[e.id] = e;
        return { msg: `${e.name} is on the calendar for ${fdy(d)}. ${runBy(e)}.`, undo: () => { L.EVENTS.splice(L.EVENTS.indexOf(e), 1); delete E[e.id]; }, go: ['open:event:' + e.id, 'Open it'], what: `Event: ${e.name}` };
      },
    },
    task: {
      title: 'Add a task', kick: 'Projects',
      note: () => role === 'lead' ? 'As Growth night’s event lead, you add tasks to its plan.' : 'A task sits in a phase, with one owner, a due date and what it waits on.',
      fields: (pjid, idx) => {
        const list = role === 'lead' ? [PJ['pj-e5']] : L.projects;
        const p0 = list.includes(PJ[pjid]) ? PJ[pjid] : list.includes(PJ[st.projects.id]) ? PJ[st.projects.id] : list[0];
        const open = st.projects.open[p0.id], nx = plan(p0).next;
        const i0 = PJ[pjid] === p0 && idx !== undefined && idx !== '' ? Number(idx) || 0 : open != null && p0.phases[open] ? open : nx ? nx.phase : Math.max(0, p0.phases.findIndex(ph => ph.tasks.some(id => TK[id].status !== 'done')));
        return [
          { k: 'title', l: 'Task', req: true, full: true, hint: 'Start with a verb.' },
          { k: 'where', l: 'Project and phase', t: 'groups', req: true, full: true, v: `${p0.id}|${i0}`, groups: list.map(pj => [pj.name, pj.phases.map((ph, i) => [`${pj.id}|${i}`, `${pj.name} · ${ph.name}`])]) },
          { k: 'owner', l: 'Owner', t: 'select', o: taskOwners(), req: true },
          { k: 'due', l: 'Due', t: 'date', v: iso(add(NOW, 7)), req: true },
          { k: 'est', l: 'Estimate', t: 'select', o: [['15', '15 minutes'], ['30', '30 minutes'], ['60', '1 hour'], ['120', '2 hours'], ['240', 'Half a day']], v: '30', ph: false },
          { k: 'after', l: 'Waits on', t: 'select', o: depOpts(p0), ph: 'Nothing' },
        ];
      },
      save(v) {
        const [pid, ix] = v.where.split('|'), pj = PJ[pid], ph = pj && pj.phases[Number(ix)];
        if (!ph) return { err: 'Pick a project and a phase.' };
        const due = toDate(v.due); if (!due) return { err: 'Pick a due date.' };
        const n = diff(NOW, due), i = Number(ix);
        const t = { id: L.newId('t'), project: pj.id, phase: ph.name, title: v.title, owner: v.owner, due, est: Number(v.est) || 30, status: n <= 7 ? 'in_progress' : n <= 21 ? 'scheduled' : 'pending', waiting: null, deps: v.after && TK[v.after] && TK[v.after].project === pj.id ? [v.after] : [], done: null, note: '' };
        L.tasks.push(t); TK[t.id] = t; ph.tasks.push(t.id);
        const prevEnd = ph.end; if (due > ph.end) ph.end = due;
        const wasOpen = st.projects.open[pj.id]; st.projects.open[pj.id] = i;
        st.projects.id = pj.id;
        return { msg: `Added to ${pj.name}, ${lc(ph.name)} · ${who(v.owner)} · ${dueLabel(diff(NOW,due),due)}.`, undo: () => { L.tasks.splice(L.tasks.indexOf(t), 1); delete TK[t.id]; ph.tasks.splice(ph.tasks.indexOf(t.id), 1); ph.end = prevEnd; st.projects.open[pj.id] = wasOpen; }, go: ['projects', 'Open the timeline', pj.id], what: `Task: ${t.title}` };
      },
    },
    action: {
      title: 'Add an action', kick: 'Actions',
      note: 'One line that starts with a verb, one owner and a date.',
      fields: () => [
        { k: 'text', l: 'Action', req: true, full: true, hint: 'Start with a verb.' },
        { k: 'owner', l: 'Owner', t: 'select', o: boardOpts(), req: true },
        { k: 'due', l: 'Due', t: 'date', min: iso(NOW), v: iso(add(NOW, 7)), req: true },
        { k: 'ref', l: 'For', t: 'select', o: [['', 'Nothing specific']].concat(L.projects.map(p => [p.id, p.name])), ph: false },
        { k: 'source', l: 'Raised at', t: 'select', o: ['The Sunday meeting', 'A debrief', 'A website form', 'Somewhere else'], v: 'The Sunday meeting', ph: false },
      ],
      save(v) {
        const due = toDate(v.due); if (!due) return { err: 'Pick a due date.' };
        const sunday = v.source === 'The Sunday meeting';
        const a = { id: L.newId('a'), text: v.text, owners: [v.owner], raised: sunday ? add(NOW, -NOW.getDay()) : NOW, due, status: 'Open', ref: v.ref || '', source: sunday ? null : v.source, done: null };
        L.actions.unshift(a);
        return { msg: `Added for ${who(v.owner)}, ${dueLow(due)}.`, undo: () => { L.actions.splice(L.actions.indexOf(a), 1); }, go: ['actions', 'Open Actions'], what: `Action: ${a.text}` };
      },
    },
    decision: {
      title: 'Record a decision', kick: 'Decisions',
      note: '3 of 4 carries an everyday decision, a major one needs all four, and 2 to 2 means we talk and revote.',
      fields: () => [
        { k: 'what', l: 'Decision', t: 'textarea', req: true, full: true },
        { k: 'on', l: 'Date', t: 'date', v: iso(NOW), req: true },
        { k: 'kind', l: 'Kind', t: 'select', o: ['Everyday', 'Major'], v: 'Everyday', ph: false },
        { k: 'yes', l: 'Yes votes', t: 'number', min: 0, max: 4, req: true },
        { k: 'no', l: 'No votes', t: 'number', min: 0, max: 4, req: true },
        { k: 'next', l: 'What happens next' },
      ],
      save(v) {
        const y = Number(v.yes), n = Number(v.no);
        if (y + n > 4) return { err: 'There are four of us, so yes and no add up to 4 at most.' };
        const result = y + n < 4 ? 'Vote open' : y === 2 ? 'Talk and revote' : (v.kind === 'Major' ? y === 4 : y >= 3) ? 'Carried' : 'Did not carry';
        const d = { id: L.newId('q'), on: toDate(v.on) || NOW, what: v.what, kind: v.kind, yes: y, no: n, result, next: v.next || (result === 'Talk and revote' ? 'Talk it through and revote on Sunday' : '') };
        L.decisions.push(d);
        return { msg: `Recorded: ${lc(result)}, ${y} yes and ${n} no.`, undo: () => { L.decisions.splice(L.decisions.indexOf(d), 1); }, go: ['decisions', 'Open Decisions'], what: `Decision: ${result}` };
      },
    },
    feedback: {
      title: 'Log feedback', kick: 'Feedback',
      note: 'For feedback that came by email or in person. Notes from the website arrive on their own through Tell us.',
      fields: () => [
        { k: 'kind', l: 'This is', t: 'select', o: ['Feedback', 'Idea', 'Complaint'], req: true },
        { k: 'about', l: 'About', t: 'select', o: ['An event', 'The website', 'An E-Board member', 'Something else'], req: true },
        { k: 'text', l: 'What they said', t: 'textarea', req: true, full: true },
        { k: 'from', l: 'From', list: 'dl-people', hint: 'Leave this empty if they asked to stay anonymous.' },
      ],
      save(v) {
        const p = v.from ? findPerson(v.from) : null;
        if (v.from && !p) return { err: 'Pick someone from People, or leave From empty.' };
        const board = v.about === 'An E-Board member';
        if (board && !L.sample) return { err: BOARD_NOTE };
        const f = { id: L.newId('f'), on: NOW, kind: v.kind, about: v.about, text: board ? null : v.text, owner: board ? 'other3' : 'rob', status: 'New', ack: null, ans: null, anon: !p, pid: p ? p.id : null };
        L.tellus.push(f);
        return { msg: board ? 'Logged. It goes to the other three, and the person it names cannot see it.' : 'Logged on the Feedback page. Acknowledge it within 3 days.', undo: () => { L.tellus.splice(L.tellus.indexOf(f), 1); }, go: ['feedback', 'Open Feedback'], what: `${v.kind}: about ${lc(v.about)}` };
      },
    },
  };
  NEWF.budget = {
    title: 'Edit a budget', kick: 'Budgets', note: id => `${E[id]?.name || ''}. Planned and actual cost for each line, in dollars.`,
    fields: id => { const b = budgetOf(id); return [{ k: 'event', l: 'Event', t: 'select', o: mainEvents().map(e => [e.id, e.name]), v: id, ph: false, full: true }]
      .concat(L.BUDGET_LINES.flatMap((l, i) => [{ k: 'p' + i, l: l + ', planned', t: 'number', min: 0, v: b.planned[i] }, { k: 'a' + i, l: l + ', actual', t: 'number', min: 0, v: b.actual[i] }])); },
    save(v) {
      const was = L.budgets[v.event], n = k => L.BUDGET_LINES.map((_, i) => Math.max(0, Number(v[k + i]) || 0));
      L.budgets[v.event] = { planned: n('p'), actual: n('a') }; st.budgets.event = v.event;
      return { msg: `Saved the budget for ${E[v.event].name}.`, undo: () => { if (was) L.budgets[v.event] = was; else delete L.budgets[v.event]; }, go: ['budgets', 'Open Budgets'], what: `Budget: ${E[v.event].name}` };
    },
  };
  NEWF.privacy = {
    title: 'Log a privacy request', kick: 'Privacy and consent', note: 'Someone asked to see, fix or delete their information.',
    fields: () => [{ k: 'person', l: 'Person', list: 'dl-people', req: true, full: true }, { k: 'kind', l: 'Request', t: 'select', o: ['See my data', 'Fix my data', 'Delete my data'], req: true }, { k: 'on', l: 'Received', t: 'date', v: iso(NOW), max: iso(NOW), req: true }, { k: 'owner', l: 'Owner', t: 'select', o: boardOpts(), req: true, v: L.me?.id || '' }],
    save(v) {
      const p = findPerson(v.person); if (!p) return { err: 'Pick someone from People.' };
      const on = toDate(v.on) || NOW, r = { id: L.newId('r'), on, kind: v.kind, owner: v.owner, status: 'Open', closed: null, due: add(on, 30), pid: p.id };
      L.privacy.push(r);
      return { msg: `Logged for ${who(v.owner)}, due ${fd(r.due)}.`, undo: () => { L.privacy.splice(L.privacy.indexOf(r), 1); }, go: ['privacy', 'Open Privacy'], what: `Privacy request: ${v.kind}` };
    },
  };
  HEAD_ACTS.privacy = [['new', 'privacy', 'Log a request']];
  function saveForm(form) {
    const F = NEWF[form.dataset.newform], err = $('#nf-err');
    const bad = [...form.elements].find(el => el.willValidate && !el.checkValidity());
    if (bad) { const lab = form.querySelector(`label[for="${bad.id}"]`); err.textContent = `${bad.validity.valueMissing ? 'Fill in' : 'Check'} “${lab ? lab.textContent.replace('*', '').trim() : 'this field'}”.`; err.hidden = false; bad.focus(); return; }
    const v = {}; [...form.elements].forEach(el => { if (el.name) v[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); });
    const r = F.save(v);
    if (r.err) { err.textContent = r.err; err.hidden = false; return; }
    const rec = { what: r.what, go: r.go };
    ADDED.unshift(rec);
    closeDrawer();
    render({ keepScroll: true });
    toast(r.msg, () => { r.undo(); const i = ADDED.indexOf(rec); if (i >= 0) ADDED.splice(i, 1); }, r.go);
  }
  function closeNewMenu() { const m = $('#new-m'); if (m && !m.hidden) { m.hidden = true; $('#new-b').setAttribute('aria-expanded', 'false'); } }

  // ---------- How information gets in ----------
  let syncAt = '2:00 AM', csvState = null;
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
  }
  function sampleCSV() {
    const g = E.c11.guests.slice(0, 9).map(id => P[id]);
    const fresh = [['Lucas Prado', 'lucas.prado.runs@example.com'], ['Andrea Solís', 'andrea.solis.runs@example.com'], ['Felipe Correa', 'felipe.correa.runs@example.com']];
    const rows = g.map((p, i) => [p.name, p.email, `Sep 4, 2027, 8:${String(i * 3 + 1).padStart(2, '0')} AM`]).concat(fresh.map(([n, e], i) => [n, e, `Sep 4, 2027, 8:${30 + i * 2} AM`]));
    return { name: 'running-club-sign-in-sep-4.csv', head: ['Name', 'Email', 'Checked in'], rows, sample: true };
  }
  function csvView() {
    const c = csvState; if (!c) return '';
    if (c.err) return `<p class="ferr">${esc(c.err)}</p>`;
    const H = c.head, ei = H.findIndex(h => /e-?mail/i.test(h));
    if (ei < 0) return `<p class="ferr">${esc(c.name)} has no email column. Email is how we match people, so add one and try again.</p>`;
    const ni = H.findIndex(h => /^\s*(full\s*)?name\s*$/i.test(h)), fi = H.findIndex(h => /first/i.test(h)), li = H.findIndex(h => /last/i.test(h));
    const nameOf = r => ni >= 0 ? r[ni] || '' : [fi >= 0 ? r[fi] : '', li >= 0 ? r[li] : ''].join(' ').trim();
    const res = c.rows.map(r => { const e = String(r[ei] || '').trim().toLowerCase(); const p = e ? L.people.find(x => x.email === e) : null; return { name: nameOf(r).trim() || e || 'No name', e: /^\S+@\S+\.\S+$/.test(e) ? e : '', p }; });
    const matched = res.filter(x => x.p).length, noEmail = res.filter(x => !x.e).length, fresh = res.length - matched - noEmail;
    const goes = h => /e-?mail/i.test(h) ? ['people.email', 'The match key'] : /first/i.test(h) ? ['people.first_name', ''] : /last/i.test(h) ? ['people.last_name', ''] : /name/i.test(h) ? ['people.name', ''] : /check|attend|time/i.test(h) ? ['check_ins.checked_in_at', 'One check-in per row'] : /org|company|school|employer/i.test(h) ? ['people.organization', ''] : /status|rsvp|ticket/i.test(h) ? ['check_ins.status', ''] : ['', 'Not mapped, so it is skipped'];
    return `<div class="csvr"><p class="kick"><span class="kdot" aria-hidden="true"></span>${esc(c.name)}${c.sample ? ' · sample file' : ''}</p>
      ${figs([[String(res.length), 'rows in the file'], [String(matched), 'match people already in the workspace, by email'], [String(fresh), 'would be new contacts'], [String(noEmail), 'have no email, so they are skipped']])}
      <h3>Columns</h3>${tbl([{ h: 'Column in the file', f: r => `<b>${esc(r[0])}</b>` }, { h: 'Example', f: r => esc((c.rows[0] || [])[r[1]] || '') }, { h: 'Goes to', f: r => { const [k, note] = goes(r[0]); return `${k ? `<code>${esc(k)}</code>` : ''}${note ? `<small>${esc(note)}</small>` : ''}`; } }], H.map((h, i) => [h, i]))}
      <h3>First rows</h3>${tbl([{ h: 'Name', f: x => `<b>${esc(x.name)}</b>` }, { h: 'Email', f: x => esc(x.e || 'None') }, { h: 'What happens', f: x => x.p ? `Matches ${esc(x.p.name)}<small>${esc(x.p.stage)} · ${plural(x.p.ci, 'check-in')} so far</small>` : x.e ? pill('New contact', 't-upcoming') : pill('Skipped: no email', 't-attention') }], res.slice(0, 8))}
      ${res.length > 8 ? `<p class="mut s">And ${plural(res.length - 8, 'more row')}.</p>` : ''}
      ${`<div class="form"><div class="field full"><label for="csv-event">Which event is this list for?</label><select id="csv-event"><option value="">None, only add the people</option>${L.EVENTS.slice().sort((a, b) => b.date - a.date).map(e => `<option value="${esc(e.id)}">${esc(e.name)}, ${fdy(e.date)}</option>`).join('')}</select><span class="hint">For a past event, a “checked in” column decides who came. Without one, everyone on the list counts as checked in. For an upcoming event, the list sets the RSVP count. New contacts start with no permission to email them recorded.</span></div></div>`}
      <div class="nform-a"><button type="button" class="btn ember" data-act="csvimport">Import ${plural(res.length, 'row')}</button><button type="button" class="btn" data-act="csvclear">Clear</button></div></div>`;
  }
  // Adds the file's people, matched by email, and records who came if an event is chosen.
  function importCSV() {
    const c = csvState; if (!c || !c.rows) return;
    const col = re => c.head.findIndex(h => re.test(h));
    const ei = col(/e-?mail/i), ni = col(/^\s*(full[\s_]*)?name\s*$/i), fi = col(/first/i), li = col(/last/i), oi = col(/^(org|company|school|employer)/i), phone = col(/phone/i);
    const ci = col(/check/i), ap = col(/approval|status/i), ev = E[$('#csv-event')?.value] || null;
    const cell = (r, i) => i >= 0 ? String(r[i] || '').trim() : '';
    const made = [], touched = new Map(), seen = new Set(), before = ev && { guests: ev.guests.slice(), returning: ev.returning, rsvp: ev.rsvp, ci: ev.ci };
    let rsvps = 0, came = 0, skipped = 0;
    for (const r of c.rows) {
      const email = cell(r, ei).toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) { skipped++; continue; }
      if (seen.has(email)) continue;
      seen.add(email);
      const name = cell(r, ni) || [cell(r, fi), cell(r, li)].filter(Boolean).join(' ') || email.split('@')[0];
      const { p, isNew } = personFor(name, email, { org: cell(r, oi) || null, phone: cell(r, phone), found: ev ? ev.name : 'Imported list', formOnly: false, owner: L.me?.id || 'rob', joined: ev && ev.date < NOW ? ev.date : NOW });
      if (isNew) made.push(p); else if (!touched.has(p)) touched.set(p, { checkins: p.checkins.slice(), ci: p.ci, stage: p.stage, lastSeen: p.lastSeen });
      if (!ev || /declin|reject|cancel|invited|not[ _]going/i.test(cell(r, ap))) continue;
      rsvps++;
      const here = ev.date <= NOW && (ci < 0 || !/^(|no|false|0|n\/a)$/i.test(cell(r, ci)));
      if (!here || p.checkins.includes(ev.id)) continue;
      came++;
      if (p.ci > 0) ev.returning++;
      p.checkins = p.checkins.concat(ev.id); p.ci++; ev.guests.push(p.id);
      if (!p.lastSeen || p.lastSeen < ev.date) p.lastSeen = ev.date;
      if (['Contact', 'Attendee', 'Regular'].includes(p.stage)) p.stage = p.ci >= 3 ? 'Regular' : 'Attendee';
    }
    if (ev) ev.rsvp = Math.max(ev.rsvp || 0, rsvps);
    csvState = null; kbInit(); render({ keepScroll: true });
    toast(`Added ${plural(made.length, 'person', 'people')} and matched ${touched.size}.${ev ? ` ${ev.date <= NOW ? `${plural(came, 'check-in')} recorded` : `${plural(rsvps, 'RSVP')} counted`} for ${ev.name}.` : ''}${skipped ? ` Skipped ${plural(skipped, 'row')} without a working email.` : ''}`, () => {
      for (const p of made) { const i = L.people.indexOf(p); if (i >= 0) L.people.splice(i, 1); delete P[p.id]; }
      for (const [p, was] of touched) Object.assign(p, was);
      if (ev) Object.assign(ev, before);
    }, ['people', 'Open People']);
  }
  function showCSV() { const o = $('#csv-out'); if (o) o.innerHTML = csvView(); }
  function readCSV(file) {
    if (!file) return;
    if (file.size > 5e6) { csvState = { name: file.name, err: `${file.name} is larger than 5 MB. Split it into smaller files and try again.` }; showCSV(); return; }
    const r = new FileReader();
    r.onload = () => { const rows = parseCSV(String(r.result || '')); csvState = rows.length < 2 ? { name: file.name, err: `${file.name} has no rows under its header.` } : { name: file.name, head: rows[0].map(h => h.trim()), rows: rows.slice(1) }; showCSV(); };
    r.onerror = () => { csvState = { name: file.name, err: `This browser could not read ${file.name}.` }; showCSV(); };
    r.readAsText(file);
  }
  function vAdd() {
    const ib = L.inbox.slice().sort((a, b) => b.at - a.at);
    const today = ib.filter(x => diff(dayOnly(x.at), NOW) === 0).length;
    const openCalls = L.calls.filter(c => eventOpening(c)&&c.status === 'Open').length, newTell = L.tellus.filter(f => f.status === 'New').length;
    const src = (ic, t, p, meta, btn) => `<article class="src"><div class="src-h">${icon(ic)}<h3>${esc(t)}</h3></div><p>${esc(p)}</p><p class="src-m">${esc(meta)}</p>${btn}</article>`;
    const mine = ADDED.slice(0, 8).map(a => ({ ic: 'plus', c: 'e', text: a.what, meta: 'Added by hand on this page', when: 'Just now', attr: goAttr(a.go) }));
    const web = ib.slice(0, Math.max(0, 8 - mine.length)).map(x => ({ ic: 'form', c: 'b', text: `${FORM[x.form].name}: ${P[x.pid] ? P[x.pid].name : 'a visitor'}`, meta: `Website form · ${who(x.owner)} follows up`, when: whenTxt(x.at), attr: P[x.pid] ? `data-open="person:${x.pid}"` : 'data-go="inbox"' }));
    return head('Add and import', L.sample ? 'Most information arrives on its own, from our website forms and Luma. The rest goes in by hand with New, or from a spreadsheet.' : 'Add people and records by hand, log a website form, or import a spreadsheet such as a Luma guest list.') +
      `<h2>Where it comes from</h2>${L.sample ? '' : '<p class="mut">The website forms still go to their own spreadsheet. Until they are connected, log each one here.</p>'}<div class="srcs">
        ${src('form', 'Website forms', 'Every form on our public site. Each one finds or creates the person by email and makes a follow-up with an owner and a due date.', `${ib.length}${L.sample ? ' in the last three weeks' : ' so far'}, ${today} today`, `<button type="button" class="btn sm" data-go="site">${L.sample ? 'Send a test form' : 'Log a form'}</button>`)}
        ${!L.sample ? '' : src('sync', 'Luma', 'RSVPs and check-ins sync every night. Each check-in goes on the person’s record and counts toward their stage.', `Last sync: ${syncAt}`, `<button type="button" class="btn sm" data-act="luma">${icon('sync')}Sync now</button>`)}
        ${src('talent', 'Talent form', 'Applications to a call and sign-ups for the event roster. Each one fills in a full record: how to reach them, what they do and what they want to do with us.', `${plural(openCalls, 'open call')} · ${L.talent.length} on the roster`, '<button type="button" class="btn sm" data-go="talent">See what it sends us</button>')}
        ${src('pathway', 'Volunteer form', 'What people want to help with, and when. Each sign-up starts the leader pathway with an introductory one-on-one, and the invite goes out within 3 days.', `${plural(L.pathway.filter(c => c.step === 'Introductory one-on-one').length, 'person', 'people')} waiting on a one-on-one`, '<button type="button" class="btn sm" data-go="pathway">See what it sends us</button>')}
        ${src('feedback', 'Tell us', 'Feedback, ideas and complaints from the website. A complaint about one of the four goes to the other three.', `${newTell} new`, '<button type="button" class="btn sm" data-go="feedback">Open Feedback</button>')}
      </div>
      <h2>Add by hand</h2><p class="mut">The same forms open from New at the top of every page, and from the button on each page.</p>
      <div class="qa">${NEW_ITEMS.map(([k, t, s]) => `<button type="button" data-act="new|${k}">${icon(NEW_ICON[k])}<b>${esc(t)}</b><span>${esc(s)}</span></button>`).join('')}</div>
      <h2>Import a spreadsheet</h2><p class="mut">For a sign-in sheet, an old contact list or an export from another tool. People are matched by email, so nobody goes in twice, and you see every match before anything is saved.</p>
      <div class="drop" id="drop">${icon('upload')}<p><b>Drop a CSV file here, or choose one</b></p><p class="s mut">${L.sample ? 'The file stays in your browser and is forgotten when you reload.' : 'You see every match before anything is saved. A Luma guest list export works as it is.'}</p><div class="drop-a"><label class="btn fpick">Choose a CSV file<input type="file" id="csv-in" accept=".csv,text/csv"></label>${L.sample ? '<button type="button" class="btn" data-act="csvsample">Try a sample sign-in sheet</button>' : ''}</div></div>
      <div id="csv-out" aria-live="polite">${csvView()}</div>
      <h2>Recently added</h2><ul class="feed">${mine.concat(web).map(feedLi).join('')}</ul>
      <p class="more"><button type="button" class="lk" data-go="data">See the tables all of this writes to</button></p>`;
  }

  // ---------- Event talent on the person record (Dec 21) ----------
  // A person we book has one record: their person record, with an Event talent box on it. A business we book
  // gets the same layout, with its main contact. Handles and sites show as text, never as links.
  const nameInitials = s => String(s || '').split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join('') || '?';
  const lc1 = s => String(s).charAt(0).toLowerCase() + String(s).slice(1);
  const REACH = [['email', 'Email', 'mail'], ['phone', 'Phone', 'phone'], ['website', 'Website', 'site'], ['linkedin', 'LinkedIn', 'linkedin'], ['instagram', 'Instagram', 'instagram']];
  // Which ways to reach someone are on file, as small icons for a list.
  const reachIcons = c => { const on = REACH.filter(([k]) => c && c[k]); return `<span class="reach" role="img" aria-label="${esc(on.length ? andList(on.map(([, l]) => l)) + ' on file' : 'Nothing on file yet')}">${on.map(([, , ic]) => icon(ic)).join('')}</span>`; };
  // A paid night with them, from their rate: a flat fee, or so much a guest times the guests who came.
  const gigFee = (t, g) => { const m = /\$([\d,]+)/.exec(t.rate || ''); if (!m) return t.rate || 'Not given'; const n = Number(m[1].replace(/,/g, '')), guests = E[g].guests.length || E[g].rsvp || 0; return /guest/.test(t.rate) && guests ? `${money(n * guests)} for ${guests} guests` : money(n); };
  const appStatus = (t, c) => c.status === 'Filled' ? (c.event && t.gigs.includes(c.event) ? 'Booked' : 'Not this time') : c.status === 'Reviewing' ? (c.applicants.indexOf(t.id) < c.booked ? 'Booked' : 'In review') : 'Applied';
  // Sites and handles are kept bare, the way they show on a record: no https://, no www., and an @ on Instagram.
  const bare = s => String(s || '').trim().replace(/^https?:\/\//i, '').replace(/^www\./i, '').replace(/\/+$/, '');
  const igh = s => { s = bare(s).replace(/^instagram\.com\//i, ''); return s ? (s.startsWith('@') ? s : '@' + s) : ''; };
  // A form that matches someone already in People fills in only what their record is missing, and Undo puts it back.
  function fillIn(rec, vals, made) {
    const prev = {}; let n = 0;
    Object.entries(vals).forEach(([k, x]) => { if (x && !rec[k]) { prev[k] = rec[k]; rec[k] = x; n++; } });
    if (n) made.push(['fields', rec, prev]);
    return n;
  }
  // Takes back everything one save made, newest first.
  function undoMade(made) {
    made.slice().reverse().forEach(m => {
      if (m[0] === 'apps') { m[1].apps--; m[1].applicants = m[1].applicants.filter(id => id !== m[2]); }
      else if (m[0] === 'fields') Object.assign(m[1], m[2]);
      else { const i = m[0].indexOf(m[1]); if (i >= 0) m[0].splice(i, 1); }
    });
  }
  const PREFER = ['Email', 'Text', 'Instagram message', 'LinkedIn message'];
  const LANGS = ['English', 'English and Spanish', 'English and Portuguese', 'English, Spanish and Portuguese', 'Spanish'];
  const WHEN_T = ['Weeknights', 'Weekends', 'Weeknights and weekends', 'By request, two weeks ahead'];
  const WHEN_V = ['Weeknights', 'Weekends', 'Weeknights and weekends', 'About once a month', 'Main events only'];
  // What our two online forms send us, and where each answer lands on the record, so nobody types it twice.
  // A field is its label; a pair adds the choices it offers. A star marks the ones the form requires.
  const FORM_FIELDS = {
    talent: {
      title: 'What the talent form sends us',
      intro: 'The talent form on our website takes applications to a call and sign-ups for the talent list. Every answer lands on their record.',
      groups: [
        ['Who they are', 'At the top of their record', ['Name *', 'Business name, if they book as a business', 'Based in']],
        ['How to reach them', 'On their record, under How to reach them', ['Email *', 'Phone', 'Website', 'Instagram', 'LinkedIn', ['Best way to reach them', PREFER], 'Languages']],
        ['What they want to do', 'In their talent profile', [['What they do *', L.TAGS], 'What they want to do with us, in their words', 'Link to their work', 'Rate, and what it includes', 'When they can do it, and where they travel', 'Latino-owned or Latino-led, optional', 'Keep me on the talent list', 'The call they are applying to, if any']],
        ['What we add', 'Not on the form', ['Owner', 'W-9 and insurance', 'Each booking and its fee', 'Debrief notes and rating']],
      ],
      foot: 'Email is the match key: someone already in People gets the missing details filled in, not a second record. A business gets its own record, with the person who filled in the form as its main contact.',
    },
    volunteer: {
      title: 'What the volunteer form sends us',
      intro: 'The volunteer form on our website asks what people want to help with and when. Every answer lands on their record, and each sign-up starts the leader pathway with an introductory one-on-one.',
      groups: [
        ['Who they are', 'At the top of their record', ['Name *', 'Based in']],
        ['How to reach them', 'On their record, under How to reach them', ['Email *', 'Phone', 'Instagram', 'LinkedIn', ['Best way to reach them', PREFER], 'Languages']],
        ['How they want to help', 'In their leader pathway', [['What they want to help with *', L.HELP], ['When they can help', WHEN_V], 'A shift at the next event, optional', 'Anything we should know']],
        ['What we add', 'Not on the form', ['Point of contact', 'Their one-on-ones, first task, role checks and role test', 'Scorecard', 'Shifts they showed up for']],
      ],
      foot: 'Email is the match key, as on every form. The one-on-one invite goes out within 3 days, and the point of contact takes it from there.',
    },
  };
  const formFields = k => {
    const F = FORM_FIELDS[k];
    const li = x => { const [label, opts] = Array.isArray(x) ? x : [x], req = / \*$/.test(label); return `<li>${esc(label.replace(/ \*$/, ''))}${req ? '<span class="req" aria-hidden="true"> *</span><span class="sr"> (required)</span>' : ''}${opts ? `<span class="ff-o">${esc(opts.join(' · '))}</span>` : ''}</li>`; };
    return `<section class="ff" aria-labelledby="ff-${k}"><h2 id="ff-${k}">${esc(F.title)}</h2><p class="mut">${esc(F.intro)}</p><div class="ff-g">${F.groups.map(([h, to, list]) => `<div class="ff-c${to === 'Not on the form' ? ' ff-we' : ''}"><h3>${esc(h)}</h3><p class="ff-to">${esc(to)}</p><ul>${list.map(li).join('')}</ul></div>`).join('')}</div><p class="s mut"><span class="req" aria-hidden="true">*</span> Required. ${esc(F.foot)}</p></section>`;
  };

  // A site or profile is kept with https:// on a record, the way the edit form asks for it, and shown without it.
  const web = s => { const b = bare(s); return b ? 'https://' + b : ''; };
  const cpBtn = (label, val) => val ? `<button type="button" class="rec-cp" data-act="copy|${esc(val)}" aria-label="Copy ${esc(label)}: ${esc(val)}" title="Copy">${icon('copy')}</button>` : '';
  const withCp = (label, html, raw) => html ? `<span class="rc-val"><span>${html}</span>${cpBtn(label, raw)}</span>` : '';
  const talentBadge = t => t.pid && P[t.pid] ? profileBadge(P[t.pid]) : t.oid && O[t.oid] ? avatar(t.oid) : `<span class="net-av n-org" aria-hidden="true">${esc(nameInitials(t.name))}</span>`;
  // What they do and want to do, what it costs and what we hold for them.
  function talentBox(t) {
    const quote = t.pitch ? `<blockquote class="rec-q"><p>“${esc(t.pitch)}”</p><footer>${esc(t.via || 'In their words')}${t.on ? ', ' + esc(fdy(t.on)) : ''}</footer></blockquote>` : '';
    return rcBox('Event talent', quote + infoRows([
      ['Event roles', t.tags.map(x => pill(x)).join(' ')],
      ['Rate', esc(t.rate)],
      ['What’s included', esc(t.includes || '')],
      ['Available', esc(t.avail || '')],
      ['Travels to', esc(t.travel || '')],
      ['Work samples', withCp('work samples', esc(bare(t.samples)), bare(t.samples))],
      ['Paperwork', `W-9 ${esc(lc1(t.w9 || 'Not yet'))} · insurance ${esc(lc1(t.coi || 'Not yet'))}`],
      ['Latino-owned or Latino-led', `${esc(t.latino)} <span class="mut s">self-reported</span>`],
      ['Talent list', t.keep === false ? 'Only for this call' : 'Yes, for future calls'],
      ['Owner', esc(who(t.owner || 'maria'))],
    ]), `<button class="lk rc-edit" data-go="talent">Event roster ${icon('arrow')}</button>`);
  }
  // Each night with them, what it cost and how it went, then their applications to our calls.
  function bookingsBox(t) {
    const apps = L.calls.filter(c => c.applicants.includes(t.id)).sort((a, b) => (b.deadline || NOW) - (a.deadline || NOW));
    const gigs = t.gigs.slice().sort((a, b) => E[b].date - E[a].date);
    return rcBox('Booked with us · ' + gigs.length, (gigs.length ? `<ul class="list">${gigs.map(g => `<li>${lk('event', g, E[g].name)} <span class="mut s">${esc(fdy(E[g].date))} · ${esc(gigFee(t, g))}${t.rating ? ` · debrief ${t.rating} of 5` : ''}</span>${t.notes && t.notes[g] ? `<span class="rec-note">“${esc(t.notes[g])}”</span>` : ''}</li>`).join('')}</ul>` : '<p class="rc-muted">Not booked yet.</p>') +
      (apps.length ? `<h4 class="rc-sub">Applications</h4><ul class="list">${apps.map(c => { const s = appStatus(t, c); return `<li>${lk('call', c.id, `${c.tag}, ${callFor(c)}`)} ${pill(s, s === 'Booked' ? 'ok' : '')} <span class="mut s">${c.deadline ? `${c.status === 'Filled' ? 'Closed' : 'Apply by'} ${esc(fd(c.deadline))}` : 'Open until filled'}</span></li>`; }).join('')}</ul>` : ''));
  }
  // A business we book: the same record layout as a person, with its main contact.
  function talentBiz(t) {
    const org = t.oid && O[t.oid], cp = t.contactPid && P[t.contactPid];
    const main = t.contact ? (cp ? pl(cp.id) : esc(t.contact[0])) + (t.contact[1] ? ` <span class="mut s">${esc(t.contact[1])}</span>` : '') : '';
    const cover = `<div class="rc-cover">${teamArt()}<div class="pd-head"><span class="rc-monogram">${esc(nameInitials(t.name))}</span><div><div class="rc-kicker">Business · Event talent</div>
      <h2>${esc(t.name)}</h2><p>${[esc(t.tags.join(', ')), esc(t.city || '')].filter(Boolean).join(' <span>·</span> ')}</p></div></div>
      <div class="person-tools">${cp ? `<button class="btn sm" data-open="person:${cp.id}">Open the main contact</button>` : ''}${org ? `<button class="btn sm" data-open="org:${org.id}">Open the organization</button>` : ''}</div></div>`;
    const reach = rcBox('Contact details', infoRows([
      ['Main contact', main],
      ['Email', withCp('email', esc(t.email || ''), t.email)],
      ['Phone', withCp('phone', esc(t.phone || ''), t.phone)],
      ['Website', withCp('website', esc(bare(t.website)), bare(t.website))],
      ['Instagram', withCp('Instagram', esc(t.instagram || ''), t.instagram)],
      ['LinkedIn', withCp('LinkedIn', esc(bare(t.linkedin)), bare(t.linkedin))],
      ['Language', esc(t.language || '')],
      ['Preference', esc(t.preference || '')],
    ]));
    const rel = rcBox('With LiTC', infoRows([['Owner', esc(who(t.owner || 'maria'))], ['On the talent list since', t.on ? esc(fdy(t.on)) : ''], ['How they came in', esc(t.via || '')], ['Organization', org ? lk('org', org.id, org.name) : '']]));
    return cover + `<div class="rc-layout"><div>${talentBox(t)}${bookingsBox(t)}</div><div>${reach}${rel}</div></div><p class="rc-source">Sample record · ${esc(t.via || 'Team entry')} · Demo changes reset on reload</p>`;
  }
  // Where someone is on the leader pathway, and what their role test checks.
  function pathwayBox(c) {
    return rcBox('Leader pathway', infoRows([
      ['Step', esc(stepLabel(c))],
      c.aim && c.step !== 'Confirmed lead' ? ['Aiming for', esc(c.aim)] : c.role ? ['Role', esc(c.role)] : null,
      c.wants && c.wants.length ? ['Wants to help with', c.wants.map(x => pill(x)).join(' ')] : null,
      c.when ? ['Can help', esc(c.when)] : null,
      c.note ? ['They told us', esc(c.note)] : null,
      ['Offered to help', esc(fdy(c.offered))],
      ['Point of contact', esc(who(c.poc))],
      ['Next', esc(c.next || '') + (c.nextOn ? ` <span class="mut s">${esc(dueText(c.nextOn))}</span>` : '')],
    ]) + testFor(c) + `<p class="rc-more-b"><button type="button" class="btn sm" data-open="cand:${c.pid}">Open the scorecard</button></p>`, `<button class="lk rc-edit" data-go="pathway">Pathway board ${icon('arrow')}</button>`);
  }

  // ---------- Drawers ----------
  const kv = list => `<dl class="kv">${list.filter(Boolean).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const yesNo = b => b ? 'Yes' : 'No';
  const stepSelect = (label, key, opts, val) => `<p><label>${esc(label)}<select data-status="${key}">${opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select></label></p>`;
  const DR = {
    person(id) {
      const p = P[id]; if (!p) return '';
      if (role !== 'board') return `<h2>${esc(p.first)}</h2><p>Member information is open to the four E-Board members.</p>`;
  
      const pw = L.pathway.find(x => x.pid === id);
      const ib = L.inbox.filter(x => x.pid === id);
      const acts = L.actions.filter(a => a.owners.includes(id) && a.status !== 'Done');
      const tl = L.talent.find(t => t.pid === id);
      const vp = L.pastRoles.filter(r => r.people.includes(id)), vn = L.shifts.filter(r => r.people.includes(id) && E[r.event]?.date >= NOW);
      const participation=
        `<section class="dsec"><h3>Stage history · draft stages</h3>${stageHist(p)}</section>` +
        `<section class="dsec"><h3>Check-ins</h3>${p.y2026 ? `<p class="s">${plural(p.y2026, 'event')} in 2026, from the old sheet.</p>` : ''}${p.checkins.length ? `<ul class="list">${p.checkins.map(e => `<li>${lk('event', e, E[e].name)} <span class="mut s">${fdy(E[e].date)}</span></li>`).join('')}</ul>` : '<p class="mut">No check-ins yet.</p>'}</section>` +
        (pw ? `<section class="dsec"><h3>Leader pathway</h3>${kv([['Step', esc(stepLabel(pw))], pw.aim && pw.step !== 'Confirmed lead' ? ['Aiming for', esc(pw.aim)] : pw.role ? ['Role', esc(pw.role)] : null, ['Point of contact', esc(who(pw.poc))], ['Next', esc(pw.next || '') + (pw.nextOn ? ` <span class="mut s">${esc(dueText(pw.nextOn))}</span>` : '')]])}<button type="button" class="lk" data-open="cand:${id}">Open the scorecard</button></section>` : '') +
        (vp.length || vn.length ? `<section class="dsec"><h3>Volunteer shifts</h3><ul class="list">${vn.map(r => `<li>${lk('event', r.event, E[r.event].name)}, ${esc(lc(r.role))} <span class="mut s">${fdy(E[r.event].date)} · Signed up</span></li>`).join('')}${vp.slice().sort((a, b) => E[b.event].date - E[a.event].date).map(r => `<li>${lk('event', r.event, E[r.event].name)}, ${esc(lc(r.role))} <span class="mut s">${fdy(E[r.event].date)} · ${r.noShow.includes(id) ? 'Did not come' : 'Showed up'}</span></li>`).join('')}</ul></section>` : '') +
        (ib.length || acts.length ? `<section class="dsec"><h3>Follow-ups</h3><ul class="list">${ib.map(x => `<li>${esc(FORM[x.form].name)} form, ${fd(x.at)}. ${esc(FORM[x.form].follow)} <span class="mut s">${esc(who(x.owner))} · ${x.replied ? 'Replied' : esc(dueText(x.due))}</span></li>`).join('')}${acts.map(a => `<li>${esc(a.text)} <span class="mut s">${esc(dueText(a.due))}</span></li>`).join('')}</ul></section>` : '') +
        (tl ? `<section class="dsec"><h3>Event talent</h3><p>${esc(tl.tags.join(', '))} · ${esc(tl.rate)} · ${plural(tl.gigs.length, 'booking')}</p></section>` : '');
      return contactProfile(p,participation);
    },
    org(id) {
      if(role!=='board')return '<h2>E-Board only</h2>';
      const o=record(id);return o&&isOrg(id)?orgProfile(o):'';
    },
    venue(id) {
      const v = V[id]; if (!v) return '';
      const h = hosted(v), b = booked(v);
      const vp = vPast(v), vs = vSoon(v), nightLi = x => `<li>${x.ev ? lk('event', x.ev, x.name) : esc(x.name)} <span class="mut s">${fdy(x.date)}${x.with ? ' · with ' + esc(x.with) : ''}${x.date >= NOW ? ' · booked' : x.guests ? ` · ${plural(x.guests, x.ev ? 'check-in' : 'guest')}` : ''}</span></li>`;
      return `<p class="mut s">${esc(v.type)} · ${esc([v.hood, v.town].filter(Boolean).join(', ') || v.area)}</p><h2>${esc(v.name)}</h2>` + kv([['Town', esc(v.town || 'Not given')], ['Status', `<span class="vr-stat"><i class="vm-dot is-${vStat(v)}" aria-hidden="true"></i>${esc(VSTAT_OF[vStat(v)][1])}</span>`], ['Primary contact', `${esc(v.contact)}, ${esc(lc(v.role))}`], ['Email', esc(v.email)], ['Phone', esc(v.phone)], ['Capacity', String(v.cap)], ['Step-free access', esc(v.step)], ['Cost to host', esc(v.fee)], ['Deposit', esc(v.deposit)], ['Included', esc(v.included)], ['Quoted on', esc(fdy(v.quoted))], ['How to book', esc(v.book)], ['Latino-owned, self-reported', esc(v.latino)], ['Fit notes', esc(v.fit)], ['Next step', v.next ? `${esc(v.next)} <span class="mut s">${esc(dueText(v.nextOn))}</span>` : 'None']]) +
        `<section class="dsec"><h3>Our nights here · ${vp.length}</h3>${vp.length || vs.length ? `<ul class="list">${vs.concat(vp).map(nightLi).join('')}</ul>` : '<p class="mut">We have not held a night here yet.</p>'}${role === 'board' ? `<p><button type="button" class="lk s" data-act="venuetown|${esc(v.town || '')}">See ${esc(v.town || 'it')} on the venue map</button></p>` : ''}</section>`;
    },
    event(id) {
      const e = E[id]; if (!e) return '';
      const sv = L.surveys.find(s => s.event === id), ds = L.deals.filter(d => d.event === id), bd = L.budgets[id];
      const calls = L.calls.filter(c => c.event === id);
      const sh = L.shifts.filter(x => x.event === id), psr = L.pastShifts.find(x => x.event === id);
      const past = e.date < NOW;
      return `<p class="mut s">${esc(e.kind)} event</p><h2>${esc(e.name)}</h2>${e.about ? `<p>${esc(e.about)}</p>` : ''}` +
        kv([['When', esc(`${fdw(e.date)}, ${e.time}`)], ['Where', e.venue && role === 'board' ? lk('venue', e.venue, V[e.venue].name) : esc(where(e))], ['Run by', esc(runBy(e).replace('Run by ', ''))], e.rsvp ? ['RSVPs', String(e.rsvp)] : null, past ? ['Check-ins', `${e.guests.length}, ${pct(e.returning, e.guests.length)}% had been before`] : null, sv ? ['Survey', `${sv.avg.toFixed(1)} of 5 from ${sv.responses} answers`] : null, ds.length ? ['Sponsors', esc(ds.map(d => `${d.org} (${lc(d.stage)})`).join(', '))] : null, bd ? ['Budget', `${money(sum(bd.actual))} ${past ? 'spent' : 'committed'} of ${money(sum(bd.planned))}`] : null, calls.length ? ['Event talent calls', esc(calls.map(c => `${c.tag} (${lc(c.status)})`).join(', '))] : null, sh.length ? ['Volunteer shifts', `${sum(sh.map(x => x.people.length))} of ${sum(sh.map(x => x.need))} filled`] : psr ? ['Volunteer shifts', `${psr.showed} of ${psr.need} covered on the night`] : null]) +
        (sh.length && (role === 'board' || id === 'e5') ? `<p><button type="button" class="btn" data-go="shifts" data-arg="${id}">Open its shifts</button></p>` : '') +
        (PJ['pj-' + id] && (role === 'board' || id === 'e5') ? `<p><button type="button" class="btn" data-go="projects" data-arg="pj-${id}">Open the plan</button></p>` : '') +
        (past && role === 'board' ? `<section class="dsec"><h3>Who came</h3><p>${e.guests.slice(0, 14).map(pl).join(', ')}${e.guests.length > 14 ? `, and ${e.guests.length - 14} more` : ''}</p></section>` : '');
    },
    task(id) {
      const t = TK[id]; if (!t) return '';
      const pj = PJ[t.project];
      if (role === 'lead' && pj.id !== 'pj-e5') return '<p>This task belongs to another project.</p>';
      const d = t.status === 'done';
      return `<p class="mut s">Task · ${esc(pj.name)} · ${esc(t.phase)}</p><h2>${esc(t.title)}</h2><p>${tone(taskTone(t))}</p>` +
        kv([['Owner', ownerLink(t.owner)], ['Status', esc(STATUS[t.status])], ['Due', esc(fdy(t.due)) + (d ? '' : ` <span class="mut s">${esc(projectClock(diff(NOW,t.due)))}</span>`)], d ? ['Done', esc(fdy(t.done))] : null, ['Estimate', esc(estLabel(t.est))], t.waiting && !d ? ['Waiting on', esc(t.waiting)] : null, t.deps.length ? ['After', t.deps.map(x => `${esc(TK[x].title)} <span class="mut s">${esc(STATUS[TK[x].status])}</span>`).join('<br>')] : null, t.note ? ['Note', esc(t.note)] : null]) +
        `<button type="button" class="btn solid" data-act="task|${id}">${d ? 'Reopen' : 'Mark done'}</button>`;
    },
    intro(id) {
      const i=L.intros.find(x=>x.id===id);
      return i&&role==='board'?introductionRecord(i):'';
    },
    cand(pid) {
      const c = L.pathway.find(x => x.pid === pid); if (!c) return '';
      const p = P[pid], due = add(c.offered, 3);
      const on = d => d ? ` <span class="mut s">${esc(d > NOW ? fdw(d) + ', coming up' : fdy(d))}</span>` : '';
      const btn = c.step === 'Introductory one-on-one' ? (c.welcomed ? 'Log the one-on-one and the first task' : 'Send the one-on-one invite') : c.step === 'First task' ? 'Log the debrief: active volunteer' : c.step === 'Active volunteer' ? 'Set a role test' : c.step === 'Role test' ? 'Log the role test: every check Shown' : c.step === 'Confirmation one-on-one' ? 'Record the E-Board vote' : '';
      return `<p class="mut s">Leader pathway · ${esc(stepLabel(c))}</p><h2>${esc(p.name)}</h2>` +
        kv([['Person', pl(pid)], c.aim && c.step !== 'Confirmed lead' ? ['Aiming for', esc(c.aim)] : null, c.wants && c.wants.length ? ['Wants to help with', c.wants.map(x => pill(x)).join(' ')] : null, c.when ? ['Can help', esc(c.when)] : null, c.note ? ['They told us', esc(c.note)] : null, ['Point of contact', esc(who(c.poc))], ['Offered to help', esc(fdy(c.offered))],
          ['One-on-one invite', c.welcomed ? `${esc(fdy(c.welcomed))} <span class="mut s">${plural(diff(c.offered, c.welcomed), 'day')} after the offer</span>` : pill('Invite ' + dueLow(due), diff(NOW, due) < 0 ? 't-action' : 't-attention')],
          c.oneOnOne ? ['1. Introductory one-on-one', (c.oneOnOne > NOW ? 'Booked' : 'Held') + on(c.oneOnOne)] : null,
          c.firstTask ? ['2. First task', esc(c.firstTask) + on(c.firstOn)] : null,
          c.roleTest ? ['3. Role test', esc(c.roleTest) + on(c.roleOn)] : null,
          c.confirmedOn ? ['4. Confirmed by E-Board vote', esc(fdy(c.confirmedOn))] : null, c.role ? ['Role', esc(c.role)] : null,
          ['Next', `${esc(c.next || '')}${c.nextOn ? ` <span class="mut s">${esc(dueText(c.nextOn))}</span>` : ''}`]]) +
        `<section class="dsec"><h3>Scorecard</h3><p class="mut s">Filled in after the first task and each role test. No numbers and no ranking: each check is Shown, Not yet or Haven’t seen, with one line on what was seen.</p>${testFor(c, true)}</section>` +
        (btn ? `<p><button type="button" class="btn solid" data-act="move-step|${pid}">${esc(btn)}</button></p>` : '');
    },
    talent(id) {
      const t = L.talent.find(x => x.id === id); if (!t) return '';
      if (t.pid && P[t.pid]) return DR.person(t.pid);
      if (role !== 'board') return `<h2>${esc(t.name)}</h2><p>The event roster holds people’s details, so it is open to the four E-Board members.</p>`;
      return talentBiz(t);
    },
    call(id) {
      const c = L.calls.find(x => x.id === id); if (!c) return '';
      return `<p class="mut s">${eventOpening(c)?'Call for event talent':'Project opportunity'} · ${esc(c.status)}</p><h2>${esc(c.tag)}</h2>` + kv([['For', esc(callFor(c))], ['Pay', esc(c.pay + (c.budget ? ', ' + money(c.budget) : ''))], ['Deadline', c.deadline ? esc(fdy(c.deadline)) : 'Open until filled'], ['Booked', `${c.booked} of ${c.need}`]]) + stepSelect('Status', 'call|' + c.id, ['Open', 'Reviewing', 'Filled', 'Closed'], c.status) + stepSelect('Booked so far', 'booked|' + c.id, Array.from({ length: c.need + 1 }, (_, i) => i), c.booked) +
        `<section class="dsec"><h3>${plural(c.applicants.length, 'applicant')}</h3><ul class="list">${c.applicants.map(tid => { const t = L.talent.find(x => x.id === tid); return `<li>${role === 'board' ? lk('talent', t.id, t.name) : esc(t.name)} <span class="mut s">${esc(t.rate)}${t.latino === 'Yes' ? ' · Latino-owned' : ''}</span></li>`; }).join('')}</ul></section>`;
    },
    deal(id) {
      const d = L.deals.find(x => x.id === id); if (!d) return '';
      return `<p class="mut s">Sponsorship · ${esc(pkgName(d.pkg))}</p><h2>${esc(d.org)}</h2>` + kv([['Organization', d.oid ? lk('org', d.oid, d.org) : esc(d.org)], ['Amount', money(d.amount)], ['For', esc(d.event ? E[d.event].name : 'The whole year')], ['Stage', esc(d.stage)], d.askedOn ? ['Asked', esc(fdy(d.askedOn))] : null, d.answerBy ? ['Answer due', esc(fdy(d.answerBy))] : null, d.pledged ? ['Pledged', esc(fdy(d.pledged))] : null, d.received ? ['Paid', esc(fdy(d.received))] : null, d.note ? ['Note', esc(d.note)] : null, ['Owner', esc(who(d.owner))]]) + stepSelect('Move it to', 'deal|' + d.id, ['Asked', 'Pledged', 'Received'], d.stage);
    },
    form(key) {
      const [type, ...args] = key.split('~'), F = NEWF[type]; if (!F) return '';
      if (role === 'lead' && type !== 'task') return '<h2>E-Board only</h2><p>As an event lead you add tasks to Growth night’s plan. Everything else goes in through the four of us.</p>';
      const fs = F.fields(...args), lists = [...new Set(fs.filter(f => f.list).map(f => f.list))];
      const note = typeof F.note === 'function' ? F.note(...args) : F.note;
      return `<p class="kick"><span class="kdot" aria-hidden="true"></span>${esc(F.kick)}${/^Edit/.test(F.title) ? '' : ' · New'}</p><h2>${esc(F.title)}</h2>${note ? `<p class="mut">${esc(note)}</p>` : ''}<form class="nform" data-newform="${type}" novalidate><div class="form">${fs.map(fieldHtml).join('')}</div>${lists.map(id => `<datalist id="${id}">${DL[id]()}</datalist>`).join('')}<div id="intro-warn" role="status" hidden></div><p class="ferr" id="nf-err" role="alert" hidden></p><div class="nform-a"><button type="submit" class="btn ember">Save</button><button type="button" class="btn" data-act="drawer-close">Cancel</button></div><p class="hint">${L.sample ? 'This demo keeps what you add on this page until you reload, and Undo takes it back.' : 'Saved for all four of you. Undo takes it back.'}</p></form>`;
    },
    bud(id) { st.budgets.event = id; render({ keepScroll: true }); return ''; },
  };
  let lastFocus = null, drawerType = '', drawerId = '';
  DR.guide=()=>`<p class="kick">Team demo · September 15, 2027</p><h2>One person, one record</h2>
      <p class="guide-note">Use sample information only. This file runs in your browser. Everyone has their own copy and reloading clears edits.</p>
      ${role==='board'?`<section class="pd-section"><h3>1. Explore the network</h3><p>Choose Iván’s connections below and find Natalia Flores. On smaller screens, use the next group arrow. Her solid line shows her own LiTC participation. Her dashed line shows that she met Iván through Brian. Choose LiTC, Iván or Both to compare.</p><p>Drag Natalia toward the center and release. Choose Stay put to leave her there. The circular arrow restores the layout.</p><p>Click a card to expand or collapse a branch. Double-click for history, or tap once and choose History.</p><div class="person-tools"><button class="btn sm" data-act="mapfocus|p262">See Iván’s connections</button><button class="btn sm" data-act="mapfocus|o34">See Brightwater</button></div></section>
      <section class="pd-section"><h3>2. Compare contact histories</h3><p>Scan the timeline by month or switch to Map to move dated cards. Use the contact filter to follow one person. The call with Iván and Carlos appears once for Brightwater and on both profiles.</p><p>Try Emma Costa for a contact with no direct LiTC activity at the start of the demo. Log a sample call, return to the map and look for the new solid line. Undo the call to remove it.</p><div class="person-tools"><button class="btn sm" data-act="history|o34">Company history</button><button class="btn sm" data-act="history|p262">Iván’s history</button><button class="btn sm" data-act="mapfocus|p107">See Emma’s connections</button></div></section>
      <section class="pd-section"><h3>3. Try a handoff</h3><p>Open Iván’s profile. Log a call, assign a next step and choose a due date. Find the follow-up in Projects → Actions and mark it done. His contact history keeps the outcome.</p><div class="person-tools"><button class="btn sm ember" data-open="person:p262">Open profile</button><button class="btn sm" data-go="actions">Actions</button></div></section>
      <section class="pd-section"><h3>4. Find someone to help</h3><p>In Directory, filter Offers by Mentoring. Check permissions and prior introductions. Use the board to see who is already in touch.</p><div class="person-tools"><button class="btn sm" data-act="mentors">Show mentors</button></div></section>
      <section class="pd-section"><h3>Questions for the E-Board</h3><p>Which conversations merit a log? Who owns the next step when another member takes over? What should we confirm with each person before making an introduction?</p></section>`:'<p>Switch to the E-Board view to try the People workflow.</p>'}`;
  DR.connector=id=>B[id]&&role==='board'?`<div class="pd-head">${avatar(id)}<div><h2>${esc(B[id].name)}</h2><p>E-Board · ${boardTitle(id)}</p></div></div><div class="person-tools"><button class="btn sm" data-act="new|intro|||${id}">Log introduction</button></div><h3 class="connector-label">Contact history</h3>${historyPanel(B[id])}`:'';
  DR.kbcard = kbCardBack;
  DR.relate = id=>role==='board'&&record(id)&&(P[id]||isOrg(id))?activityForm(record(id)):'';
  DR.personedit=id=>role==='board'&&record(id)?isOrg(id)?organizationForm(record(id)):profileForm(P[id]):'';

  // Detail pages share the workspace. Switching pages preserves the exact
  // map, filter set and scroll position that brought the user here.
  const pageTrail=[];
  let sourceY=0;
  function openDrawer(type,id,section,restoring=false){
    const f=DR[type];if(!f)return;
    if(['person','org','relate','personedit','intro','kbcard','connector'].includes(type)&&role!=='board')return;
    const d=$('#drawer'),wasOpen=d.classList.contains('open');
    const old={type:drawerType,id:drawerId,tab:profileTab,history:{...historyState},y:window.scrollY};
    if(['person','org','connector'].includes(type)){
      profileTab=section||'overview';
      if(!restoring&&(drawerId!==id||drawerType!==type))historyState.id='';
    }
    const html=f(id);if(!html)return;
    if(!wasOpen){
      pageTrail.length=0;lastFocus=document.activeElement;sourceY=window.scrollY;
    }else if(!restoring&&!(type===old.type&&id===old.id)){
      const returning=['relate','personedit'].includes(old.type)&&old.id===id&&['person','org'].includes(type);
      if(returning&&pageTrail.at(-1)?.id===id&&pageTrail.at(-1)?.type===type)pageTrail.pop();
      else if(!returning&&!['relate','personedit','form'].includes(old.type))pageTrail.push(old);
    }
    drawerType=type;drawerId=id;
    d.classList.toggle('personal',['person','personedit','relate','org','connector'].includes(type));
    d.dataset.record=type;
    const prior=pageTrail.at(-1);
    const menuLabel=cur==='board'?'contact board':cur==='map'?'network map':navTitle(cur)||'workspace';
    const dest=prior?record(prior.id)?.name||({guide:'people guide',intro:'introduction',event:'event',kbcard:'board card'}[prior.type]||'previous page'):menuLabel;
    $('#drawer-x').innerHTML=icon('back')+' Back to '+esc(dest);
    $('#drawer-b').innerHTML=html;introWarn();
    closeNewMenu();$('#qr').hidden=true;
    if($('#side').classList.contains('open'))ACT.menu();
    $('#scrim').hidden=true;
    $('#workspace-page').hidden=true;
    document.body.classList.remove('expanded-map');
    d.hidden=false;d.classList.add('open');d.setAttribute('aria-hidden','false');
    attachActivities();
    window.scrollTo(0,0);$('#drawer-x').focus({preventScroll:true});
  }
  function backPage(){
    const prior=pageTrail.pop();
    if(!prior){closeDrawer();return;}
    Object.assign(historyState,prior.history);
    openDrawer(prior.type,prior.id,prior.tab,true);
    window.scrollTo(0,prior.y);
  }
  function closeDrawer(){
    const d=$('#drawer');if(!d.classList.contains('open'))return;
    d.classList.remove('open');d.hidden=true;d.setAttribute('aria-hidden','true');
    unmountActivities?.();unmountActivities=null;
    $('#drawer-b').replaceChildren();
    $('#workspace-page').hidden=false;
    drawerType='';drawerId='';pageTrail.length=0;
    document.body.classList.toggle('expanded-map',net.wide&&cur==='map'&&role==='board');
    if(redrawNetwork)redrawNetwork();
    if(lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});
    window.scrollTo(0,sourceY);
  }
  const refreshDrawer=()=>{
    if(drawerType&&drawerType!=='form'&&$('#drawer').classList.contains('open')){
      const html=DR[drawerType](drawerId);
      if(html){$('#drawer-b').innerHTML=html;attachActivities();}else closeDrawer();
    }
  };


  // ---------- Toast and undo ----------
  let toastTimer = 0;
  function toast(msg, undo, goTo) {
    const el = $('#toast');
    el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button" class="btn sm" id="toast-undo">Undo</button>' : ''}${goTo ? `<button type="button" class="btn sm" ${goAttr(goTo)}>${esc(goTo[1])}</button>` : ''}`;
    el.hidden = false;
    if (undo) $('#toast-undo').addEventListener('click', () => { undo(); el.hidden = true; render({ keepScroll: true }); refreshDrawer(); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 9000);
  }

  // ---------- Actions on the page ----------
  const ACT = {
    'try-person'() { const p = L.people.find(x => x.stage === 'Regular' && x.profile && L.intros.some(i => i.from === x.id)) || L.people[10]; openDrawer('person', p.id); },
    'as-lead'() { setRole('lead'); },
    'as-board'() { setRole('board'); },
    'hide-intro'() { st.intro = false; render({ keepScroll: true }); },
    kbopen(id) { openDrawer('kbcard', id); },
    kbdone(id) {
      const s = kbOf(id), c = s && s.cards[id]; if (!c) return;
      if (s.kind === 'actions') {
        const snap = { l: s.lists.map(l => [l.id, l.ids.slice()]), st: c.status, lb: c.labels.slice() }, next = c.done ? 'Open' : 'Done';
        kbStatus(s, c, next); kbRender(); refreshDrawer();
        toast(next === 'Done' ? `Done: ${c.title}.` : `Reopened: ${c.title}.`, () => { snap.l.forEach(([lid, ids]) => { const l = s.lists.find(x => x.id === lid); if (l) l.ids = ids; }); kbSet(c, snap.st); c.labels = snap.lb; kbPush(s, c); });
        return;
      }
      c.done = !c.done; kbRender(); refreshDrawer();
    },
    kbstar() { const s = kbCur(); s.star = !s.star; kbRender(); },
    kbadd(id) { Object.assign(kbCur(), { adding: id, addingList: false, menu: '', renaming: '' }); kbRender({ id: 'kb-ta' }); },
    kbaddlist() { Object.assign(kbCur(), { addingList: true, adding: '', menu: '', renaming: '' }); kbRender({ id: 'kb-nl' }); },
    kbcancel() { Object.assign(kbCur(), { adding: '', addingList: false, renaming: '', menu: '' }); kbRender(); },
    kbmenu(id) { const s = kbCur(); s.menu = s.menu === id ? '' : id; kbRender(); },
    kbrename(id) { Object.assign(kbCur(), { renaming: id, menu: '', adding: '', addingList: false }); kbRender({ id: 'kb-rn' }); const i = $('#kb-rn'); if (i) i.select(); },
    kbarchive(id) {
      const s = kbCur(), i = s.lists.findIndex(l => l.id === id); if (i < 0) return;
      if (s.kind === 'people' && (s.lists[i].ids.length || s.lists.length === 1)) { s.menu = ''; kbRender(); toast('Keep at least one list and move contacts out before archiving a list.'); return; }
      const l = s.lists.splice(i, 1)[0]; s.menu = ''; kbRender();
      toast(`Archived “${l.title}” and ${plural(l.ids.length, 'card')}.`, () => { s.lists.splice(Math.min(i, s.lists.length), 0, l); });
    },
    kblabel(id, key) {
      if(P[id]&&key!=='follow'){openDrawer('personedit',id);return;}
      const s = kbOf(id), c = s && s.cards[id]; if (!c) return; const i = c.labels.indexOf(key); if (i >= 0) c.labels.splice(i, 1); else c.labels.push(key); kbRender(); refreshDrawer(); },
    kbremove(id) {
      const s = kbOf(id), c = s && s.cards[id], l = s && s.lists.find(x => x.ids.includes(id)); if (!c || !l) return;
      const i = l.ids.indexOf(id), was = c.status, A = s.kind === 'actions'; l.ids.splice(i, 1);
      if (A) { c.status = 'Dropped'; kbPush(s, c); }
      closeDrawer(); kbRender();
      toast(A ? `Dropped “${c.title}”.` : `Removed “${c.title}”.`, () => { l.ids.splice(Math.min(i, l.ids.length), 0, id); if (A) { c.status = was; kbPush(s, c); } });
    },
    'drawer-close'() { backPage(); },
    copy(...parts) {
      const val = parts.join('|'), back = document.activeElement;
      const viaArea = () => { const ta = document.createElement('textarea'); ta.value = val; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { /* the toast still shows the value */ } ta.remove(); };
      const done = () => { toast(`Copied: ${val}`); if (back && document.contains(back)) back.focus({ preventScroll: true }); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(val).then(done, () => { viaArea(); done(); });
      else { viaArea(); done(); }
    },
    mapfocus(id) { if (role === 'board') netVisit(id, true); },
    mentors(){if(role!=='board')return;Object.assign(st.people,{gap:'',q:'',owner:'',cat:'',lane:'',bring:'',stage:'',city:'',need:'',offer:'Mentoring',follow:'',page:0});go('people');},
    history(id){if(role==='board'&&record(id))openDrawer(B[id]?'connector':isOrg(id)?'org':'person',id,'history');},
    ptab(id,tab) {profileTab=tab;refreshDrawer();window.scrollTo(0,0);},
    pdone(id){const a=L.actions.find(x=>x.id===id);if(!a||role!=='board')return;
      const before=[a.status,a.done];a.status='Done';a.done=NOW;render({keepScroll:true});refreshDrawer();
      toast('Follow-up completed.',()=>{[a.status,a.done]=before;});},
    clearpeople() { Object.assign(st.people,{gap:'',city:'',need:'',offer:'',follow:'',q:'',stage:'',owner:'',cat:'',bring:'',lane:'',page:0}); render(); },
    new(type, ...args) {
      if (type === 'task' && !L.projects.length) type = 'project'; // a task needs a project to sit in
      const fromMenu = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('#new-m'));
      closeNewMenu();
      openDrawer('form', [type].concat(args).join('~'));
      if (fromMenu) lastFocus = $('#new-b');
      const f = $('#drawer-b .nform input, #drawer-b .nform select, #drawer-b .nform textarea'); if (f) f.focus();
    },
    newmenu() {
      const m = $('#new-m'); if (!m.hidden) { closeNewMenu(); return; }
      const items = role === 'lead' ? [['task', 'Task', 'On Growth night’s plan']] : NEW_ITEMS;
      m.innerHTML = `<p class="kick">Add to the workspace</p>${items.map(([k, t, s]) => `<button type="button" data-act="new|${k}">${icon(NEW_ICON[k])}<span><b>${esc(t)}</b><span class="s">${esc(s)}</span></span></button>`).join('')}${role === 'board' ? `<hr><button type="button" data-go="add">${icon('upload')}<span><b>${L.sample ? 'Import a CSV or sync Luma' : 'Import a spreadsheet'}</b><span class="s">How information gets in</span></span></button>` : ''}`;
      m.hidden = false; $('#new-b').setAttribute('aria-expanded', 'true');
      const b = m.querySelector('button'); if (b) b.focus();
    },
    luma() { syncAt = 'just now'; render({ keepScroll: true }); toast(`Synced with Luma: ${E.e5.rsvp} RSVPs for Growth night, and the latest check-ins are on each person’s record. The real workspace runs this every night.`); },
    csvsample() { csvState = sampleCSV(); showCSV(); },
    csvclear() { csvState = null; const i = $('#csv-in'); if (i) i.value = ''; showCSV(); },
    csvimport() { importCSV(); },
    menu() { const s = $('#side'), open = !s.classList.contains('open'); s.classList.toggle('open', open); $('#menu').setAttribute('aria-expanded', String(open)); $('#scrim').hidden = !open; },
    page(view, d) { st[view].page = Math.max(0, st[view].page + Number(d)); render(); const m = $('#main'); if (m) m.scrollIntoView({ block: 'start' }); },
    task(id) {
      const t = TK[id], prev = { status: t.status, done: t.done };
      if (t.status === 'done') { t.status = diff(NOW, t.due) <= 7 ? 'in_progress' : 'scheduled'; t.done = null; } else { t.status = 'done'; t.done = NOW; }
      render({ keepScroll: true }); refreshDrawer();
      toast(t.status === 'done' ? `Marked done: ${t.title}.` : `Reopened: ${t.title}.`, () => { t.status = prev.status; t.done = prev.done; });
    },
    'act-done'(id) { const a = L.actions.find(x => x.id === id); a.status = 'Done'; a.done = NOW; render({ keepScroll: true }); toast(`Done: ${a.text}.`, () => { a.status = 'Open'; a.done = null; }); },
    replied(id) { const x = L.inbox.find(y => y.id === id); x.replied = L.sample ? new Date(2027, 8, 15, 10, 30) : new Date(); x.status = 'Replied'; render({ keepScroll: true }); toast(`First reply logged for ${P[x.pid] ? P[x.pid].name : 'this visitor'}.`, () => { x.replied = null; x.status = 'New'; }); },
    'move-step'(pid) {
      const c = L.pathway.find(x => x.pid === pid), prev = Object.assign({}, c, { score: c.score.slice(), rc: (c.rc || []).map(x => Object.assign({}, x)) }), name = P[pid].name, S = 'Shown';
      let msg;
      const ne = nextEvent();
      if (!ne && ((c.step === 'Introductory one-on-one' && c.welcomed) || c.step === 'Active volunteer')) { toast('Add an upcoming event first. The next step happens at one.', null, ['open:form:event', 'Add an event']); return; }
      if (c.step === 'Introductory one-on-one' && !c.welcomed) { Object.assign(c, { welcomed: NOW, oneOnOne: add(NOW, 7), next: 'Introductory one-on-one, 30 minutes' }); c.nextOn = c.oneOnOne; msg = `Logged the one-on-one invite to ${name}, for ${fdw(c.oneOnOne)}. Nothing is sent from here.`; }
      else if (c.step === 'Introductory one-on-one') { Object.assign(c, { step: 'First task', oneOnOne: c.oneOnOne && c.oneOnOne < NOW ? c.oneOnOne : NOW, firstTask: `Check-in table at ${ne.name}`, firstOn: ne.date, next: 'Huddle before doors open, then a debrief within a week', nextOn: ne.date }); msg = `${name} said yes to a first task: check-in table at ${ne.name}.`; }
      else if (c.step === 'First task') { Object.assign(c, { step: 'Active volunteer', notYet: false, next: 'Help again, or set a role test if they want a role', nextOn: add(NOW, 14) }); c.score[0] = S; c.score[1] = S; msg = `${name} is an active volunteer. No vote is needed.`; }
      else if (c.step === 'Active volunteer') {
        const aim = c.aim || 'Event co-lead', card = c.card ? RC_OF[c.card] : cardFor(aim);
        const t = !L.sample ? [card.test, ne.date, c.poc] : card.role === 'Wellness Club or Run club session lead' ? ['Run the Oct 2 running club session alongside Brian', E.c12.date, 'brian'] : card.role === 'Promotion and content' ? ['Run promotion for the Story and design workshop II', E.c13.date, 'rob'] : card.role === 'Segment lead' ? ['Host a table for their segment at Growth night', E.e5.date, 'brian'] : card.role === 'Partnerships and sponsors' ? ['Join the Kestrel Health sponsor ask with Brian and send the follow-up', E.e5.date, 'brian'] : ['Co-lead the Story and design workshop II with Rob, and open it with a 30-second story', E.c13.date, 'rob'];
        const look = c.rc && c.rc.length === card.checks.length ? c.rc.map(x => x.look) : card.checks.map(x => x[1]);
        Object.assign(c, { step: 'Role test', aim, card: card.role, roleTest: t[0], roleOn: t[1], testBy: t[2], walkOn: add(t[1], -5), planned: '', rc: card.checks.map(([k], i) => ({ k, look: look[i], r: "Haven't seen", saw: '' })), next: 'Walkthrough before the role test', nextOn: add(t[1], -5) });
        msg = `${name}’s role test is set: ${lc1(t[0])}, ${fdw(t[1])}. ${who(t[2])} scores it on the ${plural(card.checks.length, 'check')} from the role checks for ${card.role}.`;
      }
      else if (c.step === 'Role test') { Object.assign(c, { step: 'Confirmation one-on-one', notYet: false, score: [S, S, S, S, S], rc: (c.rc || []).map(x => Object.assign({}, x, { r: S, saw: x.r === S && x.saw ? x.saw : 'Shown at the role test' })), focus: '', nextTest: null, next: 'E-Board vote on Sunday, then the offer and the role card', nextOn: add(NOW, ((7 - NOW.getDay()) % 7) || 7) }); msg = `${name}’s role test is logged, every check Shown. The E-Board votes on ${fdw(c.nextOn)}.`; }
      else { toast('The confirmation one-on-one comes after the E-Board vote: 3 of 4 for an event or segment lead, all four for a chapter lead. Record the vote on the Decisions page first.', null, ['decisions', 'Open Decisions']); return; }
      render({ keepScroll: true }); refreshDrawer();
      toast(msg, () => { Object.assign(c, prev); });
    },
    signup(sid) {
      const s = L.shifts.find(x => x.id === sid);
      const taken = new Set(L.shifts.filter(x => x.event === s.event).flatMap(x => x.people));
      const p = L.people.find(x => (x.vol || x.stage === 'Regular') && !taken.has(x.id));
      s.people.push(p.id);
      render({ keepScroll: true });
      toast(`${role === 'board' ? p.name : p.first} is on ${lc(s.role)} for ${E[s.event].name}.`, () => { s.people = s.people.filter(id => id !== p.id); });
    },
    plist() { Object.assign(st.projects, { id: '', focus: false, fb: null }); render(); window.scrollTo(0, 0); const h = $('#main h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } },
    plistgo() { Object.assign(st.projects, { id: '', focus: false, fb: null }); go('projects'); },
    popenpj(id, phase) { openProject(id, phase); },
    pfocusgo(id, phase) { st.projects.reveal = true; openProject(id, phase, true); if (cur === 'projects' && st.projects.reveal) { st.projects.reveal = false; reveal('.pp-lane.is-expanded .pp-phase', true); } },
    pphase(id, i) { const o = st.projects.open; i = Number(i); o[id] = o[id] === i ? null : i; st.projects.editing = ''; render({ keepScroll: true }); const b = $(`.pp-phase[data-ph="${i}"]`); if (b) b.focus({ preventScroll: true }); if (o[id] === i) reveal(`#pp-card-${i}`); },
    pnext(id) { const v = plan(PJ[id]); if (!v.next) return; st.projects.open[id] = v.next.phase; st.projects.editing = ''; render({ keepScroll: true }); reveal(`.pp-phase[data-ph="${v.next.phase}"]`, true); },
    pfocus(id, i) {
      const s = st.projects, v = plan(PJ[id]);
      if (i !== undefined) { s.open[id] = Number(i); s.focus = true; }
      else { if (!s.focus && s.open[id] == null) { const p = v.next ? v.next.phase : (v.phases.find(x => x.tone !== 'complete') || {}).i; s.open[id] = p == null ? null : p; } s.focus = !s.focus; }
      s.editing = ''; render({ keepScroll: true });
      if (s.focus) reveal('.pp-lane.is-expanded .pp-phase', i !== undefined); else { const b = $(`[data-act="pfocus|${id}"]`); if (b) b.focus({ preventScroll: true }); }
    },
    ptask(id) { const t = TK[id]; if (t) setStep(id, t.status !== 'done'); },
    pundo() { const f = st.projects.fb; if (!f || !f.undo) return; st.projects.fb = { text: f.undo() }; render({ keepScroll: true }); refreshDrawer(); },
    pdates(id, i) { const k = `${id}|${i}`; st.projects.editing = st.projects.editing === k ? '' : k; render({ keepScroll: true }); const f = $('.pp-dates input'); if (f && st.projects.editing) f.focus({ preventScroll: true }); else { const b = $(`[data-act="pdates|${id}|${i}"]`); if (b) b.focus({ preventScroll: true }); } },
    paddmain() { st.projects.adding = !st.projects.adding; render({ keepScroll: true }); const f = $('#pp-mt'); if (f) f.focus(); else { const b = $('[data-act="paddmain"]'); if (b) b.focus({ preventScroll: true }); } },
    ptimer(taskId) {
      clearInterval(ptimerInt);
      if (ptimer.taskId !== taskId) ptimer = { taskId, remaining: 600, endAt: 0, running: false };
      if (ptimer.running) { ptimer.remaining = tLeft(); ptimer.running = false; st.projects.fb = { text: 'Focus timer paused.' }; }
      else {
        const r = ptimer.remaining > 0 ? ptimer.remaining : 600;
        ptimer = { taskId, remaining: r, endAt: Date.now() + r * 1000, running: true };
        st.projects.fb = { text: 'Focus timer started. Pause whenever you need.' };
        ptimerInt = setInterval(() => {
          const n = tLeft(), el = $('.pp-timer-t'); if (el) el.textContent = clockText(n);
          if (n === 0) { clearInterval(ptimerInt); ptimer = { taskId, remaining: 0, endAt: 0, running: false }; st.projects.fb = { text: 'Ten minutes are up. Keep going, take a break, or mark the step done.' }; if (cur === 'projects') render({ keepScroll: true }); }
        }, 500);
      }
      render({ keepScroll: true });
      const b = $(`[data-act="ptimer|${taskId}"]`); if (b) b.focus({ preventScroll: true });
    },
    apply(id) { st.site.apply = id; render({ keepScroll: true }); const f = $('.apply'); if (f) { f.scrollIntoView({ block: 'center' }); const i = $('#ap-name'); if (i) i.focus({ preventScroll: true }); } },
    scroll(id) { const el = document.getElementById(id); if (el) el.scrollIntoView({ block: 'start' }); },
  };
  function setRole(r) {
    if (!L.sample) return; // event leads have no accounts yet
    if($('#side').classList.contains('open')) ACT.menu();
    closeNewMenu();
    role = r;
    $('#as-board').setAttribute('aria-pressed', String(r === 'board'));
    $('#as-lead').setAttribute('aria-pressed', String(r === 'lead'));
    closeDrawer();
    if (r === 'lead') { st.projects.id = 'pj-e5'; toast(`Viewing as ${P[LUCIA].name}, Growth night’s event lead. Member information is hidden.`); if (location.hash !== '#projects') location.hash = 'projects'; else render(); }
    else { toast('Back to the E-Board view.'); render(); }
  }
  function setFilter(view, key, val) {
    if (!st[view]) return;
    const k = view + '|' + key;
    st[view][key] = !NO_TOGGLE.has(k) && String(st[view][key]) === String(val) ? '' : val;
    if ('page' in st[view]) st[view].page = 0;
    render({ keepScroll: true });
    if (k === 'projects|id') { const el = $('#pj-one'); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }
  }
  function go(view, arg) {
    if (view === 'projects' && arg) { if (st.projects.id !== arg) Object.assign(st.projects, { fb: null, focus: false, editing: '', adding: false }); st.projects.id = arg; }
    if (view === 'shifts' && arg) { st.shifts.event = arg; st.shifts.tab = 'staff'; st.shifts.onlyOpen = false; }
    closeDrawer(); closeNewMenu();
    $('#toast').hidden = true;
    if (location.hash === '#' + view) render(); else location.hash = view;
  }

  // ---------- Search ----------
  function search(q) {
    q = q.trim().toLowerCase();
    if (q.length < 2) return [];
    const out = [];
    if (role === 'board') {
      L.people.filter(p => normalize(p.name + ' ' + (p.org || '') + ' ' + p.email).includes(normalize(q))).slice(0, 6).forEach(p => out.push(['person', p.id, p.name, `${p.stage}${p.org ? ' · ' + p.org : ''}`]));
      affiliations().filter(o => normalize(o.name).includes(normalize(q))).slice(0, 3).forEach(o => out.push(['org', o.id, o.name, o.type]));
      L.VENUES.filter(v => (v.name + ' ' + v.area + ' ' + (v.town || '') + ' ' + v.type).toLowerCase().includes(q)).slice(0, 3).forEach(v => out.push(['venue', v.id, v.name, 'Venue · ' + [v.hood || v.area, v.town].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')]));
    }
    L.EVENTS.filter(e => e.name.toLowerCase().includes(q)).slice(0, 4).forEach(e => out.push(['event', e.id, e.name, fdy(e.date)]));
    return out.slice(0, 12);
  }
  function showSearch(q) {
    const box = $('#qr'), res = search(q);
    if (!q.trim() || q.trim().length < 2) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = res.length ? res.map(([t, id, l, s]) => `<button type="button" role="option" data-open="${t}:${id}"><b>${esc(l)}</b><span class="mut s">${esc(s)}</span></button>`).join('') : `<p class="mut s">Nothing matches “${esc(q.trim())}”${role === 'lead' ? ' in what an event lead can see' : ''}.</p>`;
    box.hidden = false;
  }

  function savePhaseDates(f) {
    const [id, i] = f.dataset.pdates.split('|'), ph = PJ[id].phases[Number(i)], el = f.elements;
    const s = toDate(el.s.value), e = toDate(el.e.value);
    if (!s || !e || e < s) { st.projects.fb = { text: 'Pick an end date on or after the start date.' }; render({ keepScroll: true }); return; }
    const prev = { start: ph.start, end: ph.end };
    ph.start = s; ph.end = e; st.projects.editing = '';
    st.projects.fb = { text: `${ph.name} now runs ${fd(s)} to ${fd(e)}.`, undo: () => { ph.start = prev.start; ph.end = prev.end; return `${ph.name} is back to ${fd(prev.start)} to ${fd(prev.end)}.`; } };
    render({ keepScroll: true });
    const b = $(`.pp-phase[data-ph="${i}"]`); if (b) b.focus({ preventScroll: true });
  }
  function addMain(f) {
    const pj = PJ[f.dataset.pmain], el = f.elements, title = el.t.value.trim(), s = toDate(el.s.value), e = toDate(el.e.value), owner = el.o.value;
    if (!title || !s || !e || e < s) { st.projects.fb = { text: 'A main task needs a name, and an end date on or after its start.' }; render({ keepScroll: true }); return; }
    const n = diff(NOW, e), ph = { name: title, start: s, end: e, tasks: [] };
    const t = { id: L.newId('t'), project: pj.id, phase: title, title, owner, due: e, est: 30, status: n <= 7 ? 'in_progress' : n <= 21 ? 'scheduled' : 'pending', waiting: null, deps: [], done: null, note: '' };
    L.tasks.push(t); TK[t.id] = t; ph.tasks.push(t.id); pj.phases.push(ph);
    const at = pj.phases.length - 1;
    Object.assign(st.projects, { adding: false });
    st.projects.open[pj.id] = at;
    st.projects.fb = { text: `“${title}” is on the timeline, ${fd(s)} to ${fd(e)}, owned by ${who(owner)}. Add its steps from its card.`, undo: () => { pj.phases.splice(pj.phases.indexOf(ph), 1); L.tasks.splice(L.tasks.indexOf(t), 1); delete TK[t.id]; st.projects.open[pj.id] = null; return `“${title}” is off the timeline.`; } };
    render({ keepScroll: true });
    reveal(`.pp-phase[data-ph="${at}"]`, true);
  }

  // ---------- Navigation and rendering ----------
  const NAV = [
    ['Workspace', [['overview','Overview'], ['home','Briefing'], ['review','Build priorities']]],
    ['Relationships', [['people','People'], ['board','Contact board'], ['map','Network map'], ['introductions','Introductions'], ['partners','Organizations'], ['add','Add and import']]],
    ['Planning', [['projects','Projects'], ['actions','Actions'], ['shifts','Volunteers'], ['events','Event overview'], ['calendar','Calendar'], ['budgets','Budgets']]],
    ['Community', [['pathway','Leader pathway'], ['talent','Event talent'], ['sponsors','Sponsors'], ['venues','Venues'], ['inbox','Website inbox'], ['feedback','Feedback']]],
    ['Board and reporting', [['decisions','Decisions'], ['privacy','Privacy and consent'], ['reports','Reports'], ['why','What we track and why'], ['site','Public site'], ['data','Under the hood']]],
  ];
  const LEAD_OK = new Set(['calendar', 'projects', 'shifts', 'talent', 'why', 'site', 'data']);
  const VIEWS = { overview:vOverview, events:vEvents, introductions:vLog, reports:vReports, review:vReview, home: vHome, add: vAdd, people: vPeople, board: vPeople, map: vMap, partners: vPartners, sponsors: vSponsors, venues: vVenues, talent: vTalent, calendar: vCalendar, projects: vProjects, actions: vActions, shifts: vShifts, budgets: vBudgets, pathway: vPathway, feedback: vFeedback, inbox: vInbox, decisions: vDecisions, privacy: vPrivacy, why: vWhy, site: vSite, data: vData };
  function badge(id) {
    if (role !== 'board') return 0;
    if (id === 'inbox') return L.inbox.filter(x => !x.replied).length;
    if (id === 'actions') return L.actions.filter(a => a.status === 'Open' && a.due < NOW).length;
    if (id === 'pathway') return L.pathway.filter(c => c.step === 'Introductory one-on-one' && !c.welcomed).length;
    if (id === 'feedback') return L.tellus.filter(f => f.status === 'New').length;
    return 0;
  }
  function navRender() {
    $('#nav').innerHTML = NAV.map(([g, items]) => `<div class="navg"><p>${esc(g)}</p>${items.filter(([id])=>id!=='actions').map(([id, t]) => { const locked = role === 'lead' && !LEAD_OK.has(id) && id !== 'home'; const n = id==='projects'?(role==='board'?badge('actions'):0):badge(id); return `<a href="#${id}"${(cur === id || cur==='actions'&&id==='projects'&&role==='board') ? ' aria-current="page"' : ''}${locked ? ' class="lockd"' : ''}>${icon(id)}<span>${esc(t)}</span>${locked ? LOCK : n ? `<span class="ct" title="${id==='projects'?n+' overdue actions':n+' waiting'}" aria-label="${id==='projects'?n+' overdue actions':n+' waiting'}" >${n}</span>` : ''}</a>`; }).join('')}</div>`).join('');
    $('#as-who').textContent = L.me ? `Signed in as ${L.me.name}` : role === 'lead' ? `Viewing as ${P[LUCIA].name}, event lead for Growth night` : 'E-Board view: Rob, Maria, Brian and Arturo';
    const di = $('#datain'), board = role === 'board';
    di.hidden = !board;
    if (board) {
      const today = L.inbox.filter(x => diff(dayOnly(x.at), NOW) === 0).length, calls = L.calls.filter(c => eventOpening(c)&&c.status === 'Open').length;
      di.innerHTML = `<p class="kick">Data in</p>${L.sample ? `<div class="dl"><i></i>Luma synced ${esc(syncAt)}</div>` : ''}<div class="dl"><i></i>${plural(today, 'website form')} today</div><div class="dl"><i class="w"></i>${plural(calls, 'open call')} for talent</div><p class="di-a"><button type="button" class="lk s" data-go="add">How information gets in</button></p>`;
    }
    const wait = L.inbox.filter(x => !x.replied).length, bn = $('#bell-n'), bell = $('#bell');
    bell.hidden = !board; bn.textContent = String(wait); bn.hidden = !wait;
    bell.setAttribute('aria-label', `Website inbox, ${plural(wait, 'submission')} waiting on a first reply`);
    const ne = nextEvent();
    $('#status').innerHTML = `<span class="live">${ne ? `Next · <b>${esc(ne.name)}</b> in ${plural(diff(NOW, ne.date), 'day')}` : 'No upcoming event'}</span>` + (L.sample ? '<span>Dummy data. Changes reset when you reload. Shown as of Sep 15, 2027</span>' : '');
  }
  function render(opt) {
    opt = opt || {};
    let v = location.hash.slice(1);
    if (!Object.hasOwn(VIEWS,v)) v = 'overview';
    if (v !== 'map' || role !== 'board') net.wide = false;
    document.body.classList.toggle('expanded-map', net.wide&&!drawerType);
    document.body.dataset.view = v;
    if (role === 'lead' && v === 'home') v = 'projects';
    const changed = v !== cur;
    if(changed)$('#toast').hidden=true;
    cur = v;
    const y = window.scrollY;
    if(stopMap) stopMap();
    if (tlRO && v !== 'projects') { tlRO.disconnect(); tlRO = null; }
    closeNewMenu();
    const leadBar = role === 'lead' ? `<div class="leadbar" role="note"><p><b>Event lead view.</b> This is what ${esc(P[LUCIA].name)}, Growth night’s event lead, would see with a login: that event’s plan, shifts and talent calls, plus the calendar. People, partners, money and feedback stay with the four of us.</p><button type="button" class="btn sm" data-act="as-board">Back to the E-Board view</button></div>` : '';
    $('#workspace-page').innerHTML = leadBar + (role === 'lead' && !LEAD_OK.has(v) ? vLock() : VIEWS[v]());
    navRender(); walkRender();
    if (v === 'map' && $('#net')) netInit();
    if (v === 'projects') fitTimeline();
    if (v === 'venues') vmFit(); else if (vmRO) { vmRO.disconnect(); vmRO = null; }
    if (changed && !opt.keepScroll) window.scrollTo(0, 0);
    else if (opt.keepScroll || opt.id) window.scrollTo(0, y);
    if (opt.id) { const el = document.getElementById(opt.id); if (el) { el.focus({ preventScroll: true }); if (opt.pos != null && el.setSelectionRange) { try { el.setSelectionRange(opt.pos, opt.pos); } catch (e) { /* not a text field */ } } } }
    if (v === 'projects' && st.projects.reveal) { st.projects.reveal = false; reveal('.pp-lane.is-expanded .pp-phase', true); }
    const t = v==='actions'?['actions','Projects · Actions']:VIEWS[v] && NAV.flatMap(n => n[1]).find(n => n[0] === v);
    document.title = `${(t ? t[1] : v === 'board' ? 'Contact board' : 'Introductions') + ' · '}LiTC workspace${L.sample ? ' demo' : ''}`;
  }

  // ---------- Storyboard view events ----------
  const kbPh = () => { if (!kbPhEl) { kbPhEl = document.createElement('div'); kbPhEl.className = 'kb-ph'; } return kbPhEl; };
  const kbEndDrag = () => { kbDrag = ''; if (kbPhEl && kbPhEl.parentNode) kbPhEl.parentNode.removeChild(kbPhEl); document.querySelectorAll('.kb-card.drag').forEach(e => e.classList.remove('drag')); };
  const kbBefore = (col, y) => { for (const c of col.querySelectorAll('.kb-card:not(.drag)')) { const r = c.getBoundingClientRect(); if (y < r.top + r.height / 2) return c; } return null; };
  const kbListEl = ev => ev.target.closest && ev.target.closest('.kb-list[data-lid]');
  document.addEventListener('dragstart', ev => {
    const c = ev.target.closest && ev.target.closest('.kb-card'); if (!c) return;
    kbDrag = c.dataset.id; ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', kbDrag);
    kbPh().style.height = c.offsetHeight + 'px';
    setTimeout(() => c.classList.add('drag'), 0);
  });
  document.addEventListener('dragover', ev => {
    if (!kbDrag) return; const list = kbListEl(ev); if (!list) return;
    ev.preventDefault(); ev.dataTransfer.dropEffect = 'move';
    const col = list.querySelector('.kb-cards'), ph = kbPh(), at = kbBefore(col, ev.clientY);
    if (at) { if (ph.nextSibling !== at) col.insertBefore(ph, at); } else if (ph.parentNode !== col || ph.nextSibling) col.appendChild(ph);
  });
  document.addEventListener('drop', ev => {
    if (!kbDrag) return; const list = kbListEl(ev); if (!list) return;
    ev.preventDefault();
    const at = kbBefore(list.querySelector('.kb-cards'), ev.clientY), id = kbDrag, s = kbOf(id); if (!s) { kbEndDrag(); return; }
    const was = s.lists.find(l => l.ids.includes(id)), to = s.lists.find(l => l.id === list.dataset.lid);
    kbEndDrag();
    const undo = kbMove(s, id, list.dataset.lid, at ? at.dataset.id : null);
    kbRender();
    if (undo && was && to && was !== to) toast(`Moved “${s.cards[id].title}” to ${to.title}.`, undo);
  });
  document.addEventListener('dragend', kbEndDrag);
  document.addEventListener('click', ev => {
    const s = kbCur();
    if (s.menu && !(ev.target.closest && ev.target.closest('.kb-mw'))) { s.menu = ''; if (kbShown()) kbRender(); }
  });
  document.addEventListener('keydown', ev => {
    const t = ev.target; if (!t || !t.classList) return;
    if (t.classList.contains('kb-card') && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); openDrawer('kbcard', t.dataset.id); return; }
    if (t.tagName === 'TEXTAREA' && t.closest('.kb-comp') && ev.key === 'Enter' && !ev.shiftKey) { ev.preventDefault(); t.form.requestSubmit(); return; }
    if (ev.key === 'Escape' && t.closest('.kb-comp,.kb-rn,.kb-newl')) ACT.kbcancel();
  });
  document.addEventListener('focusout', ev => {
    const t = ev.target, s = kbCur();
    if (t && t.id === 'kb-rn' && s.renaming) { const l = s.lists.find(x => x.id === s.renaming), v = t.value.trim(); if (l && v) l.title = v; s.renaming = ''; kbRender(); }
  });
  document.addEventListener('input', ev => {
    const t = ev.target; if (t.id !== 'kb-q') return;
    kbCur().q = t.value; kbRender({ id: 'kb-q', pos: t.selectionStart });
  });
  document.addEventListener('submit', ev => {
    const f = ev.target, s = kbCur(); if (!f.dataset) return;
    if (f.dataset.kbadd) {
      ev.preventDefault(); const t = f.elements.t.value.trim(), l = s.lists.find(x => x.id === f.dataset.kbadd); if (!t || !l) return;
      kbNew(s, l, t); kbRender({ id: 'kb-ta' });
    } else if ('kbaddlist' in f.dataset) {
      ev.preventDefault(); const t = f.elements.t.value.trim(); if (!t) return;
      s.lists.push({ id: L.newId('l'), title: t, ids: [] }); kbRender({ id: 'kb-nl' });
    } else if (f.dataset.kbrename) {
      ev.preventDefault(); const l = s.lists.find(x => x.id === f.dataset.kbrename), v = f.elements.t.value.trim(); if (l && v) l.title = v; s.renaming = ''; kbRender();
    }
  });
  document.addEventListener('change', ev => {
    const t = ev.target, k = t.dataset && t.dataset.kbset; if (!k) return;
    const [key, id] = k.split('|'), s = kbOf(id), c = s && s.cards[id]; if (!c) return;
    const v = t.type === 'checkbox' ? t.checked : t.value;
    if (key === 'title') c.title = String(v).trim() || c.title;
    else if (key === 'list') kbMove(s, id, v, null);
    else if (key === 'due') c.due = v ? toDate(v) : (s.kind === 'actions' ? c.due : null);
    else if (key === 'done') { if (s.kind === 'actions') kbStatus(s, c, v ? 'Done' : 'Open'); else c.done = v; }
    else if (key === 'note') c.note = v;
    else if (key === 'owner') c.owner = v;
    kbPush(s, c); kbRender(); refreshDrawer();
    const again = t.id && document.getElementById(t.id); if (again) again.focus({ preventScroll: true });
  });

  // ---------- Events ----------
  document.addEventListener('click', ev => {
    if (!(ev.target.closest && ev.target.closest('.newwrap'))) closeNewMenu();
    if(drawerType&&ev.target.closest('#nav a'))closeDrawer();
    const navP = ev.target.closest && ev.target.closest('#nav a[href="#projects"]');
    if (navP && role === 'board') { Object.assign(st.projects, { id: '', focus: false, fb: null }); if (location.hash === '#projects') { ev.preventDefault(); render(); window.scrollTo(0, 0); } }
    const t = ev.target.closest('[data-open],[data-go],[data-f],[data-act]');
    if (!t) {
      if (!ev.target.closest('.search')) $('#qr').hidden = true;
      if (ev.target.closest('#nav a') && $('#side').classList.contains('open')) ACT.menu();
      if (ev.target.id === 'scrim') { const s = $('#side'); if (s.classList.contains('open')) ACT.menu(); }
      return;
    }
    if (t.closest('.search')) { $('#qr').hidden = true; $('#q').value = ''; }
    if (t.hasAttribute('data-open')) { const [type, id] = t.dataset.open.split(':'); openDrawer(type, id); return; }
    if (t.hasAttribute('data-go')) { go(t.dataset.go, t.dataset.arg); return; }
    if (t.hasAttribute('data-f')) { const [view, key, val] = t.dataset.f.split('|'); setFilter(view, key, val); return; }
    if (t.hasAttribute('data-act')) { const [name, ...args] = t.dataset.act.split('|'); if (ACT[name]) ACT[name](...args); }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && !$('#new-m').hidden) { closeNewMenu(); $('#new-b').focus(); return; }
    if ((ev.key === 'ArrowDown' || ev.key === 'ArrowUp') && ev.target.closest && ev.target.closest('#new-m')) { ev.preventDefault(); const bs = [...$('#new-m').querySelectorAll('button')], i = bs.indexOf(ev.target), n = bs[(i + (ev.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length]; if (n) n.focus(); return; }
    if (ev.key === 'Escape' && ev.target.closest && ev.target.closest('.pp-lane.is-expanded') && !$('#drawer').classList.contains('open')) { const i = Number(ev.target.closest('.pp-lane').dataset.lane); st.projects.open[st.projects.id] = null; st.projects.editing = ''; render({ keepScroll: true }); const b = $(`.pp-phase[data-ph="${i}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if (ev.key === 'Escape') { if ($('#drawer').classList.contains('open')) { ev.preventDefault(); backPage(); } else if (!$('#qr').hidden) $('#qr').hidden = true; else if ($('#side').classList.contains('open')) ACT.menu(); return; }
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('tr[data-open]')) { ev.preventDefault(); const [type, id] = ev.target.dataset.open.split(':'); openDrawer(type, id); }
    
    if (ev.key === 'ArrowDown' && ev.target.id === 'q') { const b = $('#qr button'); if (b) { ev.preventDefault(); b.focus(); } }
  });
  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.closest('[data-newform="intro"]')) introWarn();
    if (t.id === 'q') { showSearch(t.value); return; }
    const k = t.dataset && t.dataset.fi; if (!k) return;
    const [view, key] = k.split('|');
    st[view][key] = t.value;
    if ('page' in st[view]) st[view].page = 0;
    render({ id: t.id, pos: t.selectionStart, keepScroll: true });
  });
  document.addEventListener('submit', ev => {
    const f = ev.target;
    if (f.dataset.newform) { ev.preventDefault(); saveForm(f); }
    else if (f.dataset.pub) { ev.preventDefault(); submitPublic(f); }
    else if (f.dataset.pdates) { ev.preventDefault(); savePhaseDates(f); }
    else if (f.dataset.pmain) { ev.preventDefault(); addMain(f); }
  });
  document.addEventListener('change', ev => {
    const t = ev.target;
    if (t.id === 'csv-in' && t.files && t.files[0]) readCSV(t.files[0]);
    if (t.id === 'nf-where') { const pj = PJ[t.value.split('|')[0]], a = $('#nf-after'); if (pj && a) a.innerHTML = '<option value="">Nothing</option>' + depOpts(pj).map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join(''); }
  });
  const hasFiles = ev => !!(ev.dataTransfer && [...(ev.dataTransfer.types || [])].includes('Files'));
  document.addEventListener('dragover', ev => { if (!hasFiles(ev)) return; ev.preventDefault(); const d = ev.target.closest && ev.target.closest('#drop'); if (d) d.classList.add('over'); });
  document.addEventListener('dragleave', ev => { const d = ev.target.closest && ev.target.closest('#drop'); if (d && !d.contains(ev.relatedTarget)) d.classList.remove('over'); });
  document.addEventListener('drop', ev => { if (!hasFiles(ev)) return; ev.preventDefault(); const d = ev.target.closest && ev.target.closest('#drop'); if (!d) return; d.classList.remove('over'); readCSV(ev.dataTransfer.files[0]); });
  window.addEventListener('hashchange', () => { const s = $('#side'); if (s.classList.contains('open')) ACT.menu(); closeDrawer(); render(); });
  // Full workspace. Navigation and review state stay separate from the CRM records.
  Object.assign(ICP, {
    overview:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    events:ICP.event, introductions:ICP.fork,
    review:'<path d="M5 21V3m0 1c5-4 10 4 15 0v10c-5 4-10-4-15 0"/>',
    reports:'<path d="M3 3v18h18M8 16v-4m5 4V5m5 11V9"/>'
  });
  HEAD_ACTS.introductions=[['go','map','Network map'],['new','intro','Log an introduction']];
  HEAD_ACTS.events=[['go','calendar','Calendar'],['new','event','Add an event']];
  HEAD_ACTS.reports=[['go','home','Open briefing']];
  if (!L.sample) {
    // Demo-only screens: the build-priorities poll and the notes on how the workspace would be built.
    for (const g of NAV) g[1] = g[1].filter(([id]) => !['review', 'data'].includes(id));
    NAV.flatMap(g => g[1]).find(x => x[0] === 'site')[1] = 'Log a form';
    delete VIEWS.review; delete VIEWS.data;
  }
  ACT.signout = () => window.LITC_SYNC.signOut();
  ACT.backup = () => window.LITC_SYNC.backup().catch(() => toast('The backup did not download. Check your connection and try again.'));
  const teamSections=NAV.slice(1), teamStops=['home',...teamSections.flatMap(g=>g[1].map(x=>x[0]))];
  const teamTips={
    home:'Check the targets and pick a follow-up that needs attention.',
    people:'Find Natalia Flores. Open her record and compare the timeline and history map.',
    board:'Move a contact to another stage and open the card to review their history.',
    map:'Find Iván Cruz. Expand a connection and trace its path back to LiTC.',
    introductions:'Filter by connector, then open a request to see who met.',
    partners:'Open an organization and follow its history back to a person.',
    add:'Compare a single entry with the CSV import and sample sync.',
    events:'Choose Growth night. Check staffing, funding and the next task.',
    calendar:'Open a past event to see who came and how it went.',
    projects:'Open a task and change its deadline to see the countdown update.',
    actions:'In Projects → Actions, move a follow-up between board lists.',
    shifts:'Assign someone to a shift, then check the roster and attendance.',
    budgets:'Choose a main event and compare actual costs with the plan.',
    pathway:'Find a volunteer who is ready for a next step.',
    talent:'Review the speakers, performers and vendors needed at upcoming events.',
    sponsors:'Compare received payments, pledges and outstanding asks.',
    venues:'Compare capacity and cost, then open a venue record.',
    inbox:'Open a form submission and see who owns the first reply.',
    feedback:'Compare survey responses and feedback that needs a reply.',
    decisions:'Try a split vote and see when a decision needs a revote.',
    privacy:'Check what a member has agreed to share.',
    reports:'Compare attendance, introductions and the board’s workload.',
    why:'Review why each piece of information is collected.',
    site:'Try a public form with sample details and see where it goes.',
    data:'Follow a form into the workspace, then compare access by role.'
  };
  let walking=false, teamEvent=nextEvent()?.id||'';
  function walkRender(){
    const box=$('#team-tour'), step=teamStops.indexOf(cur);
    const side=$('#side'),active=$('#nav a[aria-current]');
    if(active){
      const y=active.getBoundingClientRect().top,margin=42;
      if(cur==='overview')side.scrollTop=0;
      else if(y<margin+60||y+active.offsetHeight>side.clientHeight-margin)
        side.scrollTop+=y-side.clientHeight/2;
    }
    if(cur!=='introductions'||role!=='board')stopReplay();
    if(role!=='board'||step<0) walking=false;
    document.body.classList.toggle('team-walking',walking);
    box.hidden=!walking;
    box.innerHTML=walking?`<div class="team-step" aria-live="polite"><b>${step+1} / ${teamStops.length} &nbsp; · &nbsp; ${esc(navTitle(cur))}</b><span>${esc(teamTips[cur])}</span></div>
      <label class="tour-rank">Build ${reviewSelect(cur)}</label>
      <button class="btn sm" data-act="teamwalk|prev" aria-label="Previous stop">${icon('back')}</button>
      <button class="btn sm ember" data-act="teamwalk|next">${step===teamStops.length-1?'Priorities':'Next'} ${icon('arrow')}</button>
      <button class="iconb" data-act="teamwalk|exit" aria-label="End walkthrough" title="End walkthrough">${icon('cross')}</button>`:'';
  }
  function teamVisit(id){
    if(id==='projects')Object.assign(st.projects,{id:'',focus:false,fb:null});
    go(id);
  }
  ACT.teamvisit=teamVisit;
  ACT.teamhome=()=>{
    if($('#side').classList.contains('open'))ACT.menu();
    go(role==='board'?'overview':'projects');
    window.scrollTo(0,0);
  };
  ACT.teamwalk=direction=>{
    const ix=teamStops.indexOf(cur);
    if(direction==='exit'){walking=false;walkRender();return;}
    walking=true;
    teamVisit(direction==='start'?'home':direction==='prev'?(teamStops[ix-1]||'overview'):(teamStops[ix+1]||'review'));
  };
  function teamArt(){
    // A decorative wire mesh, distinct from the interactive member maps.
    const pts=[],edges=[],dots=[];
    for(let row=0;row<8;row++){
      pts[row]=[];
      for(let col=0;col<14;col++){
        const x=col*39+9*Math.sin(col+row*2), y=63+row*14+Math.sin(col*.65+row*.22)*34+Math.cos(col*.9-row*.27)*16;
        const p=[x.toFixed(1),y.toFixed(1)];pts[row].push(p);
        for(const q of [pts[row][col-1],pts[row-1]?.[col],pts[row-1]?.[col+1]])if(q)edges.push('M'+p+'L'+q);
        dots.push(`<circle cx="${p[0]}" cy="${p[1]}" r="${(col*3+row)%7===0?3:1.6}"/>`);
      }
    }
    return `<svg viewBox="0 0 500 220" class="team-wave" aria-hidden="true"><path stroke="currentColor" stroke-opacity=".29" fill="none" stroke-width=".85" d="${edges.join('')}"/>${dots.join('')}</svg>`;
  }
  function vOverview(){
    const counts={people:L.people.length,board:lanes().length+' stages',map:'2 views',introductions:L.intros.length,partners:affiliations().length,
      events:L.EVENTS.length,calendar:String(YEAR),projects:L.projects.length,actions:badge('actions')+' late',
      shifts:sum(shiftEvents().map(e=>{const s=shiftTotals(e.id);return s.need-s.filled;}))+' unfilled',budgets:mainEvents().length+' plans',
      pathway:L.pathway.length,talent:L.calls.filter(c=>eventOpening(c)&&c.status==='Open').length+' open',sponsors:L.deals.length+' deals',venues:L.VENUES.length,
      inbox:badge('inbox')+' waiting',feedback:badge('feedback')+' new',decisions:L.decisions.length,reports:L.sample?'8 charts':''};
    const event=nextEvent(),s=event&&shiftTotals(event.id);
    return `<div class="team-overview"><section class="team-hero">
      ${teamArt()}<div class="team-copy"><span class="team-eyebrow">${L.sample?'Team demo':'E-Board workspace'} &nbsp; / &nbsp; ${fdy(NOW)}</span>
      <h1>Latinos in Tech Collective</h1>
      <div class="team-line">${L.sample?`<button class="btn" data-act="teamwalk|start">${icon('playCloud')} Start walkthrough</button>
      <button class="btn" data-go="review">${icon('review')} Build priorities</button>`:`<button class="btn" data-go="home">${icon('home')} Board briefing</button><button class="btn" data-go="add">${icon('upload')} Add and import</button>`}</div></div></section>
      <div class="team-heading"><h2>Explore the workspace</h2><button class="btn sm" data-go="home">${icon('home')} Board briefing ${icon('arrow')}</button></div>
      <div class="team-groups">${teamSections.map(([group,items])=>`<section><h3>${esc(group)}</h3>${items.filter(([id])=>id!=='actions').map(([id,name])=>`<button data-act="teamvisit|${id}" ${L.sample?`title="${esc(teamTips[id])}"`:''}>${icon(id)}<span>${esc(name)}</span><small>${esc(counts[id]??'↗')}</small></button>`).join('')}</section>`).join('')}</div>
      ${!event?'':`<button class="team-upcoming" data-act="teamgrowth"><span>${icon('events')} <b>${esc(event.name)}</b> ${fdw(event.date)}</span><span>${event.rsvp||0} RSVPs &nbsp; · &nbsp; ${s.filled} of ${s.need} shifts filled</span><strong>Open event ${icon('arrow')}</strong></button>`}
      ${L.sample?'<p class="team-note">Sample data only. Changes reset on reload. Download your build priorities before closing the demo.</p>':''}</div>`;
  }
  ACT.teamgrowth=()=>{teamEvent=nextEvent()?.id||'';go('events');};
  ACT.teambudget=id=>{st.budgets.event=id;go('budgets');};

  // The introduction register and the maps read the same relationship records.
  const logDefaults=()=>({q:'',stage:'',by:'',dir:'',asof:'',page:0});
  st.introductions=logDefaults();
  ACT.clearlog=()=>{stopReplay();st.introductions=logDefaults();render();};
  const firstDay=new Date(NOW.getFullYear(),0,1),totalDays=diff(firstDay,NOW);
  let replay=0;
  function stopReplay(){
    clearInterval(replay);replay=0;
    const btn=$('#team-play');
    if(btn)btn.innerHTML=icon('playCloud')+' Replay';
  }
  function showLogDay(n){
    const f=st.introductions;
    f.page=0;f.asof=n===totalDays?'':iso(add(firstDay,n));
    $('#log-asof').value=f.asof;
    $('#log-day').value=String(n);
    $('#log-day').setAttribute('aria-valuetext',fdy(add(firstDay,n)));
    $('#log-results').innerHTML=logResults();
  }
  ACT.replaylog=()=>{
    if(replay){stopReplay();return;}
    const btn=$('#team-play');
    btn.innerHTML=icon('pauseCloud')+' Pause';
    let n=Number($('#log-day').value);
    if(n>=totalDays){n=0;showLogDay(n);}
    replay=setInterval(()=>{
      if(!btn.isConnected||drawerType||cur!=='introductions'){stopReplay();return;}
      n=Math.min(totalDays,n+7);showLogDay(n);
      if(n===totalDays)stopReplay();
    },300);
  };
  document.addEventListener('input',ev=>{
    if(ev.target.id==='log-day'){stopReplay();showLogDay(+ev.target.value);}
  });
  const teamOption=(v,t,sel)=>`<option value="${esc(v)}" ${v===sel?'selected':''}>${esc(t)}</option>`;
  function logResults(){
    const f=st.introductions,at=toDate(f.asof),needle=normalize(f.q);
    const logStage=i=>!at?i.stage:i.closed&&i.closed<=at?'Not a fit':i.met&&i.met<=at?'Met':i.introduced&&i.introduced<=at?'Introduced':i.offered&&i.offered<=at?'Offered':'Asked';
    const logRows=L.intros.filter(i=>(!at||i.asked<=at)&&(!f.stage||(f.stage==='Open'?['Asked','Offered'].includes(logStage(i)):logStage(i)===f.stage))&&(!f.by||(B[i.via]?'E-Board':'Member')===f.by)&&(!f.dir||i.dir===f.dir)&&
      (!needle||normalize([i.from,i.to,i.via].flatMap(k=>[record(k)?.name,record(k)?.org]).join(' ')).includes(needle))).sort((a,b)=>b.asked-a.asked);
    const person=k=>`<b>${esc(record(k).name)}</b><small>${esc(B[k]?'E-Board':P[k]?.org||'')}</small>`;
    const size=12;
    f.page=Math.min(f.page,Math.max(0,Math.ceil(logRows.length/size)-1));
    return `<p class="team-note"><b>${fdy(at||NOW)}</b> &nbsp; · &nbsp; ${plural(logRows.length,'request')} &nbsp; · &nbsp; ${logRows.filter(i=>logStage(i)==='Met').length} led to a meeting.</p>`+
      (logRows.length?tbl([
        {h:'Requested',f:i=>fd(i.asked)},{h:'Requester',f:i=>person(i.from)},{h:'Requested contact',f:i=>`<div class="intro-to">${icon('arrow')}<div>${person(i.to)}</div></div>`},
        {h:'Connector',f:i=>person(i.via)},{h:'Type',f:i=>esc(i.dir)},
        {h:'Stage',f:i=>`<span class="route-state ${stageCls(logStage(i))}">${esc(logStage(i))}</span>`},
        {h:'Outcome',f:i=>esc((['Met','Not a fit'].includes(logStage(i))&&i.outcome)||'—')}
      ],logRows.slice(size*f.page,size*(f.page+1)),i=>'intro:'+i.id)+pager('introductions',logRows.length,size):
      `<p>No introductions match. <button class="lk" data-act="clearlog">Clear filters</button></p>`);
  }
  function vLog(){
    stopReplay();
    const f=st.introductions,at=toDate(f.asof)||NOW;
    const filter=(k,label,opts)=>`<label>${label}<select id="log-${k}" data-fi="introductions|${k}">${['',...opts].map(v=>teamOption(v,v||'All',f[k])).join('')}</select></label>`;
    return head('Introductions','Follow each request from the person who asked to the person they want to meet. Select a request to see who can connect them.')+
      `<div class="team-tools"><label class="team-flex">Search<input type="search" id="log-q" data-fi="introductions|q" placeholder="Person or company" value="${esc(f.q)}"></label>
      ${filter('stage','Stage',['Open','Asked','Offered','Introduced','Met','Not a fit'])}${filter('by','Connector',['E-Board','Member'])}${filter('dir','Direction',['Up','Across'])}
      <label>As of<input id="log-asof" data-fi="introductions|asof" type="date" max="${iso(NOW)}" value="${esc(f.asof)}"></label>
      <button class="btn sm" data-act="clearlog">Reset</button></div>
      <div class="team-time"><button id="team-play" class="btn sm" data-act="replaylog">${icon('playCloud')} Replay</button>
      <span>${fd(firstDay)}</span><input type="range" aria-label="View introductions as of date" aria-valuetext="${fdy(at)}" id="log-day" min="0" max="${totalDays}" value="${diff(firstDay,at)}"><span>${fd(NOW)}</span></div>
      <div id="log-results">${logResults()}</div>`;
  }
  function vEvents(){
    const e=E[teamEvent]||nextEvent()||L.EVENTS.slice().sort((a,b)=>b.date-a.date)[0];
    if(!e)return head('Event overview','Follow one event from planning through attendance and feedback.')+'<p>No events yet. <button class="lk" data-act="new|event">Add the first one</button></p>';
    const id=e.id,past=e.date<NOW,budget=L.budgets[id],plan=PJ['pj-'+id];
    const shifts=past?L.pastShifts.find(x=>x.event===id):shiftTotals(id);
    const calls=L.calls.filter(c=>c.event===id),deals=L.deals.filter(d=>d.event===id),sv=L.surveys.find(s=>s.event===id);
    const tasks=plan?L.tasks.filter(t=>t.project===plan.id).sort((a,b)=>a.due-b.due):[],open=tasks.filter(isOpenT);
    const list=L.EVENTS.slice().sort((a,b)=>a.date-b.date);
    const groups=[['Upcoming',list.filter(x=>x.date>=NOW)],['Past events',list.filter(x=>x.date<NOW).reverse()]];
    const rows=(items,none)=>items.length?`<ul class="team-rows">${items.map(([left,right])=>`<li><span>${left}</span><span>${right}</span></li>`).join('')}</ul>`:`<p class="team-note">${none}</p>`;
    const tile=(title,body,link)=>`<section><h3>${title}</h3>${body}${link||''}</section>`;
    return head('Event overview','Follow one event from planning through attendance and feedback.')+
      `<div class="team-tools"><label>Choose an event<select id="team-event">${groups.map(([label,evs])=>`<optgroup label="${label}">${evs.map(x=>teamOption(x.id,fd(x.date)+' · '+x.name,id)).join('')}</optgroup>`).join('')}</select></label></div>
      <section class="team-event">
      <div><p class="team-eyebrow">${esc(e.kind)} &nbsp; / &nbsp; ${fdw(e.date)} &nbsp; · &nbsp; ${esc(e.time)}</p>
      <h2>${esc(e.name)}</h2><p>${esc(e.about||where(e))}</p></div>
      <button class="btn" data-open="event:${id}">Event record ${icon('arrow')}</button></section>`+
      figs([[past?e.guests.length:e.rsvp??'—',past?'checked in':'RSVPs'],[shifts?.need?(past?shifts.showed:shifts.filled)+' of '+shifts.need:'—',past?'shifts covered':'shifts filled'],[budget?money(sum(budget.planned)):'—','planned cost'],[past?(sv?sv.avg.toFixed(1)+' / 5':'—'):plural(diff(NOW,e.date),'day'),past?'survey rating':'until the event']])+
      `<div class="team-pairs">${tile('People and place',rows([
        ...(e.pair?[['Board leads',esc(names(e.pair))]]:[]),...(e.lead?[['Event lead',ownerLink(e.lead)]]:[]),['Venue',e.venue?lk('venue',e.venue,where(e)):esc(where(e))],
        ...(past&&sv?[['Survey replies',String(sv.responses)]]:[]) ]),past?'<button class="lk" data-go="feedback">Review feedback →</button>':shifts?.need?`<button class="lk" data-go="shifts" data-arg="${id}">Staff this event →</button>`:'')}
      ${tile('Project plan'+(tasks.length?' · '+(tasks.length-open.length)+' of '+tasks.length+' done':''),rows(open.slice(0,3).map(t=>[lk('task',t.id,t.title),esc(who(t.owner))+' · '+dueLabel(diff(NOW,t.due),t.due)]),plan?'No remaining tasks.':'No project plan linked to this event.'),plan?`<button class="lk" data-go="projects" data-arg="${plan.id}">Open project →</button>`:'')}
      ${tile('Budget and sponsors',rows([...(budget?[[past?'Spent':'Committed',money(sum(budget.actual))+' of '+money(sum(budget.planned))]]:[]),...deals.map(d=>[lk('deal',d.id,d.org),money(d.amount)+' · '+esc(d.stage)])],'No budget or sponsorships linked.'),budget?`<button class="lk" data-act="teambudget|${id}">Review budget →</button>`:'<button class="lk" data-go="sponsors">All sponsorships →</button>')}
      ${tile('Event talent',rows(calls.map(c=>[lk('call',c.id,c.tag),c.booked+' of '+c.need+' booked · '+esc(c.status)]),'No calls linked to this event.'),'<button class="lk" data-go="talent">Browse event talent →</button>')}</div>`+
      (past&&e.guests.length?`<h2>Attendance · ${e.guests.length}</h2>`+tbl([{h:'Guest',f:p=>`<b>${esc(p.name)}</b>`},{h:'Organization',f:p=>esc(p.org||'—')},{h:'Participation',f:p=>esc(p.stage)}],e.guests.map(k=>P[k]).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name)),p=>'person:'+p.id):'');
  }
  function vReports(){
    const m=measures();
    const beenV=L.VENUES.filter(v=>vStat(v)==='been');
    const stats=[['introductions',m.met+' of '+m.intros,'requests led to meetings'],['venues',String(beenV.length),'venues we have been to, in '+new Set(beenV.map(v=>v.town)).size+' towns'],['actions',badge('actions'),'overdue actions'],['inbox',badge('inbox'),'awaiting a first reply'],['sponsors',money(m.rec+m.pled),'received or pledged']];
    return head('Reports','Open a number to see the records behind it.')+
      `<div class="team-stats">${stats.map(([id,n,l])=>`<button data-go="${id}"><b>${esc(n)}</b>${l} ↗</button>`).join('')}</div>
      <div class="grid">${panels()}</div>`;
  }

  // Simulate a tally without overwriting the decision history or assigning a vote to a person.
  const ballots={},reviewRanks=['Undecided','First','Next','Later'];
  const voteBox=(d)=>{
    const votes=ballots[d.id]||(ballots[d.id]=['','','','']);
    const y=votes.filter(v=>v==='Yes').length,n=votes.filter(v=>v==='No').length;
    const outcome=y+n<4?'Vote open':y===2?'Talk and revote':y>=(d.kind==='Major'?4:3)?'Carried':'Did not carry';
    return `<article><p class="team-eyebrow">${esc(d.kind)} &nbsp; · &nbsp; ${d.result==='Vote open'?'Open vote':'Revote'}</p>
      <h3>${esc(d.what)}</h3><div class="team-tools">${votes.map((v,i)=>`<label>Seat ${i+1}<select id="vote-${d.id}-${i}" data-ballot="${d.id}|${i}">${['','Yes','No'].map(x=>teamOption(x,x||'—',v)).join('')}</select></label>`).join('')}</div>
      <div class="team-line"><strong aria-live="polite">${outcome} · ${y} yes, ${n} no</strong><button class="lk" data-act="teamclear|${d.id}">Reset</button>${y+n<4?'':`<button class="btn sm ember" data-act="votesave|${d.id}">Record this vote</button>`}</div></article>`;
  };
  VIEWS.decisions=()=>{
    const html=vDecisions(),pending=L.decisions.filter(d=>['Vote open','Talk and revote'].includes(d.result)).reverse();
    if(!pending.length)return html;
    return html.replace('</ul><div class="tw">',()=>`</ul><h2>Open votes</h2><p class="team-note">Enter all four votes, then record the result.</p><div class="team-pairs">${pending.map(voteBox).join('')}</div><h2>Decision log</h2><div class="tw">`);
  };
  ACT.teamclear=id=>{delete ballots[id];render({keepScroll:true});};
  const teamReview=Object.fromEntries(teamStops.map(k=>[k,{rank:'Undecided',note:''}]));
  let reviewFilter='All';
  function reviewSelect(id){
    return `<select id="rank-${id}" data-rank="${id}" aria-label="Priority for ${esc(navTitle(id))}">${reviewRanks.map(r=>teamOption(r,r,teamReview[id].rank)).join('')}</select>`;
  }
  const priorityCount=rank=>teamStops.filter(id=>rank==='All'||teamReview[id].rank===rank).length;
  function vReview(){
    const groups=[['Workspace',[['home','Briefing']]],...teamSections];
    return head('Build priorities','Mark what the team wants first, next or later. Add a note about what the first version should do.')+
      `<div class="team-heading team-sort"><div class="chips" role="group" aria-label="Show priorities">${['All','First','Next','Later','Undecided'].map(r=>`<button class="chip" aria-pressed="${reviewFilter===r}" data-act="teamfilter|${r}">${r} · ${priorityCount(r)}</button>`).join('')}</div>
      <button class="btn sm ember" data-act="teamdownload">Download priorities ↓</button></div>
      <p class="team-note">Your choices stay in this tab until reload. The text file includes every section and note. Nothing is sent.</p>
      ${groups.map(([label,items])=>{
        const visible=items.filter(([id])=>reviewFilter==='All'||teamReview[id].rank===reviewFilter);
        return visible.length?`<section class="team-review"><h2>${esc(label)}</h2>${visible.map(([id,name])=>`<div><button class="lk" data-act="teamvisit|${id}">${icon(id)} ${esc(name)} ↗</button>${reviewSelect(id)}<textarea rows="1" data-review="${id}" aria-label="Note for ${esc(name)}" placeholder="Add a note">${esc(teamReview[id].note)}</textarea></div>`).join('')}</section>`:'';
      }).join('')}${priorityCount(reviewFilter)?'':'<p>No sections in this group yet.</p>'}`;
  }
  ACT.teamfilter=r=>{reviewFilter=r;render({keepScroll:true});};
  ACT.teamdownload=()=>{
    const lines=['Latinos in Tech Collective','Build priorities · Team discussion',''];
    for(const r of ['First','Next','Later','Undecided']){
      lines.push(r.toUpperCase()+' ('+priorityCount(r)+')');
      for(const id of teamStops){
        const choice=teamReview[id];
        if(choice.rank===r)lines.push('• '+navTitle(id)+(choice.note.trim()?'\n  '+choice.note.trim().replace(/\n/g,'\n  '):''));
      }
      lines.push('');
    }
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='LiTC build priorities.txt';
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  document.addEventListener('input',ev=>{
    const t=ev.target;
    if(t.dataset.review)teamReview[t.dataset.review].note=t.value;
  });
  document.addEventListener('change',ev=>{
    const t=ev.target;
    if(t.id==='team-event'){teamEvent=t.value;render({keepScroll:true,id:t.id});}
    if(t.dataset.rank){
      teamReview[t.dataset.rank].rank=t.value;
      if(cur==='review')render({keepScroll:true,id:t.id});
    }
    if(t.dataset.ballot){
      const [id,n]=t.dataset.ballot.split('|');ballots[id][n]=t.value;
      render({keepScroll:true,id:t.id});
    }
  });

  // Project and volunteer overviews use the workspace's project, task and shift records.
  Object.assign(st.projects,{tab:'list',owner:'',taskQ:'',due:'open'});
  Object.assign(st.shifts,{tab:'staff',onlyOpen:false});
  const opsHead=(title,sub,buttons)=>`<header class="ops-head"><div><h1>${title}</h1><p>${esc(sub)}</p></div><div class="ops-buttons">${buttons}</div></header>`;
  const opsButton=(label,action,strong=false)=>`<button class="btn sm${strong?' ember':''}" data-act="${action}">${icon('plus')}${label}</button>`;
  const opsTabs=(module,options,active)=>`<div class="ops-tabs" role="group" aria-label="${esc(navTitle(module))} views">${options.map(([id,label])=>`<button data-act="opstab|${module}|${id}" aria-pressed="${id===active}">${label}</button>`).join('')}</div>`;
  const opsFind=(key,value,text)=>`<label class="ops-find">${icon('find')}<input id="find-${key.replace('|','-')}" aria-label="${text}" type="search" placeholder="${text}" data-fi="${key}" value="${esc(value)}"></label>`;
  const opsPick=(key,value,opts,label)=>`<select id="pick-${key.replace('|','-')}" aria-label="${label}" data-fi="${key}">${opts.map(([k,t])=>teamOption(k,t,value)).join('')}</select>`;
  const opsFace=name=>`<span aria-hidden="true" class="ops-face">${esc(name.trim().split(/\s+/).filter((_,i,a)=>i===0||i===a.length-1).map(w=>w.slice(0,1)).join('').toUpperCase())}</span>`;
  const opsOwner=id=>id?`<span class="ops-owner">${opsFace(record(id)?.name||who(id))}${esc(who(id))}</span>`:'—';
  const opsStatus=(text,style)=>`<span class="ops-state op-${style}">${esc(text)}</span>`;
  const opsRing=(filled,total,label=pct(filled,total)+'%')=>`<span class="ops-ring"><svg viewBox="0 0 54 54" aria-hidden="true"><circle r="24" cx="27" cy="27"/><circle r="24" cx="27" cy="27" pathLength="100" stroke-dasharray="${pct(filled,total)} 100" transform="rotate(-90 27 27)"/></svg><b>${label}</b></span>`;
  const opsEmpty=t=>`<p class="ops-empty">${esc(t)}</p>`;
  ACT.opstab=(key,value)=>{
    st[key].tab=value;
    if(key==='shifts')st.shifts.page=0;
    render();
    window.scrollTo(0,0);
  };
  NEW_ICON.project='projects';
  NEW_ICON.shift='shifts';
  NEW_ITEMS.splice(8,0,['project','Project','Start a project with an owner and a task'],['shift','Volunteer shift','Add a role to an upcoming event']);
  NEWF.project={
    title:'New project',kick:'Projects',note:'Start with one task. You can add more tasks and phases on the timeline.',
    fields:()=>[
      {k:'name',l:'Project name',req:true,full:true},
      {k:'owner',l:'Owner',t:'select',o:taskOwners(),req:true},
      {k:'event',l:'For an event',t:'select',o:upcoming().filter(e=>!PJ['pj-'+e.id]).map(e=>[e.id,e.name+', '+fd(e.date)]),ph:'No, a standing project'},
      {k:'end',l:'Project deadline',t:'date',min:iso(NOW),v:iso(add(NOW,30)),req:true},
      {k:'task',l:'First task',req:true,full:true},
      {k:'phase',l:'Phase',v:'Planning',req:true},
      {k:'first',l:'First task due',t:'date',min:iso(NOW),v:iso(add(NOW,7)),req:true}
    ],
    save(v){
      if(!v.name||!v.task||!v.phase)return {err:'Enter a project, a phase and the first task.'};
      if(L.projects.some(p=>normalize(p.name)===normalize(v.name)))return {err:'A project already has that name.'};
      const due=toDate(v.first),end=toDate(v.end);
      if(!end||!due||due>end||due<NOW)return {err:'Choose a first task date between today and the project deadline.'};
      const id=v.event?'pj-'+v.event:L.newId('pj-new'),tid=L.newId('work');
      const t={id:tid,title:v.task,project:id,phase:v.phase,owner:v.owner,due,status:diff(NOW,due)<=7?'in_progress':'scheduled',waiting:null,deps:[],est:30,done:null,note:''};
      const p={id,name:v.name,...(v.event?{kind:'Event',event:v.event}:{kind:'Standing'}),owners:[v.owner],start:NOW,end,phases:[{name:v.phase,start:NOW,end:due,tasks:[tid]}]};
      L.projects.push(p);PJ[id]=p;L.tasks.push(t);TK[tid]=t;
      Object.assign(st.projects,{tab:'list',filter:'active',q:'',focus:false,fb:null,id});
      return {msg:'Created '+p.name+'.',what:'Project · '+p.name,go:['projects','Open project',id],undo:()=>{
        L.projects.splice(L.projects.indexOf(p),1);delete PJ[id];
        L.tasks.splice(L.tasks.indexOf(t),1);delete TK[tid];
        if(st.projects.id===id)st.projects.id='';
      }};
    }
  };
  function opsProjects(){
    const s=st.projects,summary=L.projects.map(p=>({p,v:plan(p)}));
    const active=summary.filter(x=>!x.v.closed),late=L.tasks.filter(t=>isOpenT(t)&&t.due<NOW).length;
    const top=opsHead('Projects',fdy(NOW)+' · '+active.length+' active projects · '+late+' overdue '+(late===1?'task':'tasks'),opsButton('Add task','new|task')+opsButton('New project','new|project',true));
    const tabs=projectTabs(s.tab);
    if(s.tab==='road')return top+tabs+roadmap(L.projects)+why('projects');
    if(s.tab==='tasks')return top+tabs+opsTasks()+why('projects');
    const set=summary.filter(({p,v})=>(s.filter==='all'||(s.filter==='active'?!v.closed:v.closed))&&normalize(p.name).includes(normalize(s.q)))
      .sort((a,b)=>TONE_ORDER[a.v.tone]-TONE_ORDER[b.v.tone]||a.p.end-b.p.end);
    return top+`<div class="ops-bar">${tabs}<div>${opsFind('projects|q',s.q,'Find a project')}${opsPick('projects|filter',s.filter,[['active','Active'],['done','Completed'],['all','All projects']],'Project status')}</div></div>
      <div class="ops-sheet"><div class="ops-project ops-label"><span>Project</span><span>Next task</span><span>Task owner</span><span>Status</span><span></span></div>${set.map(({p,v})=>{
        const next=v.next, phase=next?.phase;
        return `<div class="ops-project ops-line">
          <button class="ops-name" data-act="popenpj|${p.id}${phase==null?'':'|'+phase}">${opsRing(v.done,v.total)}<span><b>${esc(p.name)}</b><small>${v.done===v.total?taskCount(v.total)+' complete':dueLabel(diff(NOW,p.end),p.end)}</small></span></button>
          ${next?`<button class="ops-next" data-open="task:${next.taskId}"><span>${esc(next.title)}</span><small class="${next.due.days<0?'ops-late':next.due.days<=1?'ops-soon':''}">${esc(next.due.label)}</small></button>`:'<span class="ops-muted">All tasks complete</span>'}
          ${opsOwner(next?.owner||p.owners[0])}${opsStatus(v.closed?'Complete':v.label,v.tone)}
          <button class="ops-arrow" data-act="popenpj|${p.id}${phase==null?'':'|'+phase}" aria-label="Open ${esc(p.name)}">${icon('arrow')}</button></div>`;
      }).join('')||opsEmpty(L.projects.length?'No matching projects. Try another name or status.':'No projects yet. Start one with New project.')}</div>`+why('projects');
  }
  function opsTasks(){
    const s=st.projects, owners=Array.from(new Set(L.tasks.map(t=>t.owner))).sort((a,b)=>who(a).localeCompare(who(b)));
    const list=L.tasks.filter(t=>(!s.owner||s.owner===t.owner)&&normalize(t.title+' '+PJ[t.project].name).includes(normalize(s.taskQ))&&
      (s.due==='done'?!isOpenT(t):isOpenT(t)&&(s.due==='open'||(s.due==='late'?t.due<NOW:s.due==='blocked'?t.waiting||waitOn(t).length:t.due>=NOW&&diff(NOW,t.due)<=7)))).sort((a,b)=>s.due==='done'?b.due-a.due:a.due-b.due);
    return `<div class="ops-bar"><b>${taskCount(list.length)}</b><div>${opsFind('projects|taskQ',s.taskQ,'Task or project')}${opsPick('projects|owner',s.owner,[['','All owners'],...owners.map(key=>[key,who(key)])],'Task owner')}${opsPick('projects|due',s.due,[['open','Open'],['late','Overdue'],['soon','Next 7 days'],['blocked','Waiting'],['done','Completed']],'Task filter')}</div></div>
      <div class="ops-sheet">${list.map(t=>{
        const done=!isOpenT(t),blocked=waitOn(t).length||t.waiting;
        return `<div class="ops-task ops-line"><button class="ops-check" data-act="task|${t.id}" aria-label="${done?'Reopen':'Complete'} ${esc(t.title)}" aria-pressed="${done}">${done?'✓':''}</button>
          <button class="ops-next" data-open="task:${t.id}"><b>${esc(t.title)}</b><small>${esc(PJ[t.project].name)} · ${esc(t.phase)}${blocked&&!done?' · Waiting':''}</small></button>
          ${opsOwner(t.owner)}${opsStatus(done?'Done':dueLabel(diff(NOW,t.due),t.due),taskTone(t))}
          <button class="ops-arrow" data-act="popenpj|${t.project}" aria-label="Open project ${esc(PJ[t.project].name)}">${icon('arrow')}</button></div>`;
      }).join('')||opsEmpty(L.tasks.length?'No tasks match these filters.':'No tasks yet.')}</div>`;
  }
  VIEWS.projects=()=>{
    const s=st.projects;
    if(role==='lead')return vProjects();
    if(!s.id||!PJ[s.id])return opsProjects();
    const p=PJ[s.id],html=vProjects();
    if(!p.event||s.focus)return html+projectOpenings(p);
    return html.replace('</button>',()=>`</button><div class="ops-cross"><button class="lk" data-act="openevent|${p.event}">Event overview</button>${shiftEvents().some(e=>e.id===p.event)?`<button class="lk" data-go="shifts" data-arg="${p.event}">Volunteer shifts</button>`:''}</div>`);
  };
  ACT.openevent=id=>{teamEvent=id;go('events');};

  const workEventOptions=()=>L.EVENTS.filter(e=>e.date>=NOW).sort((a,b)=>a.date-b.date).map(e=>[e.id,fd(e.date)+' · '+e.name]);
  NEWF.shift={
    title:'New shift',kick:'Volunteers',note:()=>upcoming().length?'Choose a role, when it happens and how many people you need.':'There is no upcoming event yet. Add one first, then come back.',
    fields:()=>[{k:'event',l:'Event',t:'select',o:workEventOptions(),v:E[st.shifts.event]?.date>=NOW?st.shifts.event:upcoming()[0]?.id,req:true,full:true},
      {k:'role',l:'Role',req:true,full:true},{k:'time',l:'Time',req:true,hint:'For example, 5 to 6 pm'},{k:'need',l:'People needed',t:'number',min:1,v:1,req:true}],
    save(v){
      if(!v.role||!v.time||!Number.isInteger(+v.need)||+v.need<1)return {err:'Enter a role, a time and a whole number of people.'};
      if(L.shifts.some(r=>r.event===v.event&&normalize(r.role)===normalize(v.role)&&normalize(r.time)===normalize(v.time)))return {err:'This shift is already on the schedule.'};
      const s={id:L.newId('staff'),event:v.event,role:v.role,time:v.time,need:+v.need,people:[]};
      L.shifts.push(s);Object.assign(st.shifts,{event:s.event,tab:'staff',onlyOpen:false});
      return {msg:'Added '+s.role+' to '+E[s.event].name+'.',what:'Shift · '+s.role,go:['shifts','Open shifts',s.event],undo:()=>{L.shifts.splice(L.shifts.indexOf(s),1);}};
    }
  };
  const opsShift=id=>L.shifts.find(r=>r.id===id&&(role==='board'||r.event==='e5'));
  const opsAvailable=(r,id)=>!!r&&P[id]&&E[r.event].lead!==id&&!(E[r.event].shiftsOpen>NOW)&&r.people.length<r.need&&!L.shifts.some(x=>x.event===r.event&&x.people.includes(id));
  const opsPerson=id=>role==='board'?P[id].name:P[id].first;
  function staffingList(r,query){
    const vol=new Map(volunteers().map(v=>[v.id,v]));
    const candidates=L.people.filter(p=>(role==='board'||p.vol||p.stage==='Volunteer'||vol.has(p.id))&&opsAvailable(r,p.id)&&
      normalize(opsPerson(p.id)+(role==='board'?' '+(p.org||''):'')).includes(normalize(query)))
      .sort((a,b)=>Number(b.vol||b.stage==='Volunteer')-Number(a.vol||a.stage==='Volunteer')||
        (vol.get(b.id)?.showed||0)-(vol.get(a.id)?.showed||0)||a.name.localeCompare(b.name));
    return candidates.slice(0,20).map(p=>`<button class="ops-choose" data-act="opsassign|${r.id}|${p.id}">${opsFace(opsPerson(p.id))}
      <span><b>${esc(opsPerson(p.id))}</b>${role==='board'?`<small>${esc([p.org,p.stage].filter(Boolean).join(' · '))}${vol.get(p.id)?.showed?' · '+vol.get(p.id).showed+' shifts worked':''}</small>`:''}</span><span>Assign ${icon('plus')}</span></button>`).join('')||opsEmpty('No available matches. Try a different name.');
  }
  DR.assign=id=>{
    const r=opsShift(id);if(!r||r.people.length>=r.need||E[r.event].shiftsOpen>NOW)return '';
    return `<p class="team-eyebrow">${esc(E[r.event].name)} · ${fd(E[r.event].date)}</p>
      <h2>${esc(r.role)}</h2><p>${esc(r.time)} · ${plural(r.need-r.people.length,'open spot')}</p>
      <p class="team-note">Confirm availability before assigning. People already scheduled for this event are excluded.</p>
      <label class="ops-find">${icon('find')}<input aria-label="Find a volunteer" id="ops-volunteer" placeholder="Find a volunteer" type="search" autocomplete="off"></label>
      <div id="ops-candidates">${staffingList(r,'')}</div>`;
  };
  document.addEventListener('input',e=>{
    if(e.target.id==='ops-volunteer'&&drawerType==='assign')$('#ops-candidates').innerHTML=staffingList(opsShift(drawerId),e.target.value);
  });
  ACT.opsassign=(sid,id)=>{
    const r=opsShift(sid);if(!opsAvailable(r,id))return;
    closeDrawer();r.people.push(id);render({keepScroll:true});
    toast(opsPerson(id)+' assigned to '+r.role+'.',()=>{r.people=r.people.filter(k=>k!==id);});
  };
  ACT.opsremove=(sid,id)=>{
    const r=opsShift(sid),ix=r?.people.indexOf(id);
    if(!r||ix<0)return;
    r.people.splice(ix,1);render({keepScroll:true});
    toast(opsPerson(id)+' removed from '+r.role+'.',()=>{if(opsAvailable(r,id))r.people.splice(ix,0,id);});
  };
  ACT.opsopen=()=>{st.shifts.onlyOpen=!st.shifts.onlyOpen;render({keepScroll:true});};
  function workStaff(e,events){
    const s=st.shifts,g=shiftTotals(e.id),available=g.need-g.filled,closed=e.shiftsOpen>NOW;
    const rows=L.shifts.filter(r=>r.event===e.id&&(!s.onlyOpen||r.people.length<r.need));
    const position=events.findIndex(x=>x.id===e.id);
    const jump=(d,ic,label)=>`<button class="ops-arrow" aria-label="${label}" ${events[position+d]?'data-act="staffevent|'+events[position+d].id+'"':'disabled'}>${icon(ic)}</button>`;
    return `<div class="ops-sheet ops-staff">
      <section class="ops-banner"><div class="ops-day"><span>${esc(e.date.toLocaleDateString('en-US',{month:'short'}))}</span><b>${e.date.getDate()}</b></div>
      <div class="ops-occasion"><h2>${esc(e.name)} shifts</h2><p>${esc(e.time)} · ${esc(where(e))}</p>
      ${role==='board'?`<div><button class="lk" data-act="openevent|${e.id}">Event overview</button>${PJ['pj-'+e.id]?`<button class="lk" data-go="projects" data-arg="pj-${e.id}">Project plan</button>`:''}</div>`:''}</div>
      <div class="ops-capacity">${opsRing(g.filled,g.need)}<span><b>${g.filled} of ${g.need} filled</b><small>${closed?'Sign-ups open '+fd(e.shiftsOpen):available?plural(available,'spot')+' to fill by '+fd(fillBy(e)):'Fully staffed'}</small></span></div></section>
      <div class="ops-shiftbar">${events.length>1?`<div>${jump(-1,'back','Previous event')}${opsPick('shifts|event',s.event,events.map(x=>[x.id,fd(x.date)+' · '+x.name]),'Event')}${jump(1,'arrow','Next event')}</div>`:'<b>Staffing</b>'}
      <button class="ops-toggle" data-act="opsopen" aria-pressed="${s.onlyOpen}"><span></span>Open shifts only</button></div>
      ${rows.map(r=>`<div class="ops-shift ops-line"><div><b>${esc(r.role)}</b><small>${esc(r.time)}</small></div>
        <div class="ops-people">${r.people.map(id=>`<span>${role==='board'?lk('person',id,opsPerson(id)):esc(opsPerson(id))}<button aria-label="Remove ${esc(opsPerson(id))} from ${esc(r.role)}" title="Remove from this shift" data-act="opsremove|${r.id}|${id}">${icon('cross')}</button></span>`).join('')||'<small>Unassigned</small>'}</div>
        <div class="ops-fill">${Array.from({length:r.need>8?0:r.need},(_,i)=>`<i class="${i<r.people.length?'filled':''}"></i>`).join('')}<span>${r.people.length} / ${r.need}</span></div>
        ${r.people.length>=r.need?opsStatus('Full','complete'):closed?'<small>Opens '+fd(e.shiftsOpen)+'</small>':`<button class="btn sm" data-open="assign:${r.id}" aria-label="Assign volunteer for ${esc(r.role)}">${icon('plus')} Assign</button>`}</div>`).join('')||opsEmpty('Every shift is covered. Turn off the filter to see all assignments.')}
      </div><p class="team-note">${esc(runBy(e))}.</p>`;
  }
  ACT.staffevent=id=>{Object.assign(st.shifts,{event:id,onlyOpen:false});render({keepScroll:true});};
  const opsRoster=()=>{
    const map=new Map(volunteers().map(v=>[v.id,v]));
    L.people.filter(p=>p.vol||p.stage==='Volunteer'||L.pathway.some(v=>v.pid===p.id)).forEach(p=>{
      if(!map.has(p.id))map.set(p.id,{id:p.id,past:[],next:[],last:null,showed:0});
    });
    return Array.from(map.values());
  };
  function rosterSheet(events){
    const s=st.shifts,vol=opsRoster();
    const list=vol.filter(v=>(!s.who||(s.who==='none'?!v.next.length:v.next.some(r=>r.event===s.who)))&&normalize(P[v.id].name).includes(normalize(s.q)))
      .sort((a,b)=>(E[a.next[0]?.event]?.date||Infinity)-(E[b.next[0]?.event]?.date||Infinity)||P[a.id].name.localeCompare(P[b.id].name));
    s.page=Math.min(s.page,Math.max(0,Math.ceil(list.length/20)-1));
    return `<div class="ops-bar"><b>${plural(list.length,'volunteer')}</b><div>${opsFind('shifts|q',s.q,'Search volunteers')}${opsPick('shifts|who',s.who,[['','All volunteers'],['none','No upcoming shift'],...events.map(x=>[x.id,fd(x.date)+' · '+x.name])],'Volunteer assignment')}</div></div>`+
      (list.length?tbl([
        {h:'Volunteer',f:v=>`<b>${esc(P[v.id].name)}</b><small>${esc(P[v.id].stage)}</small>`},
        {h:'Next shift',f:v=>v.next.length?v.next.map(x=>`${esc(E[x.event].name)}<small>${fd(E[x.event].date)} · ${esc(x.role)}</small>`).join(''):'No upcoming shift'},
        {h:'Attended',f:v=>v.past.length?v.showed+' of '+v.past.length:'—'},
        {h:'Last worked',f:v=>{const r=v.past.filter(x=>!x.noShow.includes(v.id)).sort((a,b)=>E[b.event].date-E[a.event].date)[0];return r?`${esc(E[r.event].name)}<small>${esc(r.role)} · ${fd(E[r.event].date)}</small>`:'—';}},
        {h:'Leader pathway',f:v=>esc(L.pathway.find(c=>c.pid===v.id)?.step||'—')}
      ],list.slice(s.page*20,s.page*20+20),v=>'person:'+v.id)+pager('shifts',list.length,20):opsEmpty('No volunteers match. Try another event or name.'));
  }
  function attendanceSheet(){
    const signed=sum(L.pastShifts.map(x=>x.filled)),came=sum(L.pastShifts.map(x=>x.showed));
    return `<div class="ops-bar"><b>${pct(came,signed)}% attendance</b><span>${came} of ${signed} sign-ups attended</span></div>`+
      tbl([{h:'Past event',f:r=>`<b>${esc(E[r.event].name)}</b><small>${fdw(E[r.event].date)} · ${esc(E[r.event].kind)}</small>`},
        {h:'Needed',f:r=>String(r.need)},{h:'Signed up',f:r=>String(r.filled)},{h:'Attended',f:r=>String(r.showed)},
        {h:'Coverage',f:r=>`${sbar([[r.showed/r.need,''],[(r.filled-r.showed)/r.need,'l2']])}<small>${pct(r.showed,r.need)}%</small>`}
      ],L.pastShifts.slice().sort((a,b)=>E[b.event].date-E[a.event].date),r=>'event:'+r.event);
  }
  VIEWS.shifts=()=>{
    const s=st.shifts,board=role==='board',events=shiftEvents().filter(e=>board||e.id==='e5');
    if(!events.some(e=>e.id===s.event))s.event=events[0]?.id||'';
    const tab=board?s.tab:'staff',totals=events.map(e=>shiftTotals(e.id));
    const sub=board?sum(totals.map(x=>x.filled))+' of '+sum(totals.map(x=>x.need))+' spots filled across '+plural(events.length,'upcoming event'):'Manage shifts for Growth night.';
    return opsHead('Volunteers',sub,board?opsButton('New shift','new|shift')+opsButton('Add volunteer','new|volunteer',true):'')+
      (board?`<div class="ops-bar">${opsTabs('shifts',[['staff','Shifts'],['roster','Roster'],['attendance','Attendance']],tab)}<button class="lk" data-go="pathway">Leader pathway →</button></div>`:'')+
      (tab==='staff'?events.length?workStaff(E[s.event],events):opsEmpty(upcoming().length?'No volunteer shifts yet. Add the first one with New shift.':'Add an upcoming event first, then give it volunteer shifts.'):tab==='roster'?rosterSheet(events):attendanceSheet())+why('shifts');
  };

  // Let reviewers move a deadline and see the same clock in the project and task views.
  const originalTaskDetails=DR.task;
  DR.task=id=>{
    const t=TK[id],html=originalTaskDetails(id);
    if(role!=='board'||!t||!isOpenT(t))return html;
    const opts=taskOwners();
    if(!opts.some(([key])=>key===t.owner))opts.push([t.owner,who(t.owner)]);
    return html+`<details class="ops-edit"><summary>Change deadline or owner</summary>
      <form data-deadline="${id}"><div class="team-tools">
        <label>Due date<input type="date" required name="date" value="${iso(t.due)}"></label>
        <label>Owner<select name="owner">${opts.map(([key,name])=>teamOption(key,name,t.owner)).join('')}</select></label>
        <button type="submit" class="btn sm ember">Save changes</button></div>
        <output class="ops-preview">${dueLabel(diff(NOW,t.due),t.due)}</output></form></details>`;
  };
  function dateHint(t,date){
    if(!date)return 'Choose a deadline.';
    const pj=PJ[t.project],phase=pj.phases.find(x=>x.tasks.includes(t.id));
    const warn=date>pj.end?'After the project deadline of '+fd(pj.end)+'.':date<phase.start?'Before this phase starts on '+fd(phase.start)+'.':date>phase.end?'This phase will extend to '+fd(date)+'.':'';
    return dueLabel(diff(NOW,date),date)+(warn?' · '+warn:'');
  }
  document.addEventListener('input',ev=>{
    const t=ev.target,form=t.closest('[data-deadline]');
    if(form&&t.name==='date')form.querySelector('output').textContent=dateHint(TK[form.dataset.deadline],toDate(t.value));
  });
  document.addEventListener('submit',ev=>{
    const f=ev.target;
    if(!f.dataset.deadline)return;
    ev.preventDefault();
    const t=TK[f.dataset.deadline],due=toDate(f.elements.date.value);
    if(role!=='board'||!t||!due||!isOpenT(t))return;
    const phase=PJ[t.project].phases.find(x=>x.tasks.includes(t.id)),prev={due:t.due,owner:t.owner,start:phase.start,end:phase.end};
    t.due=due;t.owner=f.elements.owner.value;
    if(due>phase.end)phase.end=due;
    if(due<phase.start)phase.start=due;
    render({keepScroll:true});refreshDrawer();
    toast(who(t.owner)+' · '+dueLabel(diff(NOW,due),due),()=>{
      t.due=prev.due;t.owner=prev.owner;phase.start=prev.start;phase.end=prev.end;
    });
  });

  // Contact records for the standalone demo.
  const eventOpening=c=>!!c.event||c.project==='Any LiTC event';
  function projectOpenings(p){
    if(role!=='board')return '';
    const calls=L.calls.filter(c=>!eventOpening(c)&&c.project===p.name);
    return calls.length?`<section><h2>Project opportunities</h2><div class="calls">${calls.map(c=>callCard(c,false)).join('')}</div></section>`:'';
  }
  function projectTabs(tab){
    const late=badge('actions');
    const items=[['list','Projects'],['tasks','Tasks'],['actions','Actions'+(late?` <span class="rc-late" title="${late} overdue actions" aria-label="${late} overdue actions">${late}</span>`:'')],['road','Roadmap']];
    return opsTabs('projects',items,tab);
  }
  const switchOps=ACT.opstab;
  ACT.opstab=(module,id)=>{
    if(module==='projects'&&role==='board'){
      if(id==='actions'){go('actions');return;}
      if(cur==='actions'){Object.assign(st.projects,{id:'',tab:id,focus:false,fb:null});go('projects');return;}
    }
    switchOps(module,id);
  };
  VIEWS.actions=()=>{
    const original=vActions();
    return opsHead('Projects','Follow-ups from conversations, forms and meetings.',opsButton('Add action','new|action',true))+
      projectTabs('actions')+`<div class="action-work">${original.slice(original.indexOf('</header>')+9)}</div>`;
  };

  // Synthetic profiles. Reserved domains are display examples. No lookup or live enrichment.
  const orgStories=[
    ['Product community','Brings product managers, researchers and designers together for peer critiques and monthly product talks.','Early-career product teams and founders'],
    ['Data community','Hosts analytics study groups and pairs members for portfolio reviews.','Data practitioners'],
    ['Founder network','Runs peer groups for founders testing their first products.','Early-stage founders'],
    ['Design community','Organizes design critiques and public portfolio reviews.','Designers and researchers'],
    ['Engineering community','Hosts technical talks and peer mentoring circles.','Women in engineering'],
    ['Career transition','Runs career panels and small-group workshops.','People moving into technology'],
    ['Peer support','Organizes family-friendly meetups and return-to-work conversations.','Parents working in tech'],
    ['Mentorship','Pairs experienced practitioners with early-career professionals.','Mentors and mentees'],
    ['Climate technology','Connects climate founders with engineers and operators.','Climate teams'],
    ['Student programs','Hosts career panels, company visits and project nights for students.','Riverside students and alumni'],
    ['Student programs','Organizes mentoring and interview practice with alumni.','Northgate students'],
    ...['Kestrel Health','Northbeam Analytics','Copperleaf Software','Harborline Bank','Riverway Health'].map(name=>['Employee network','Organizes employee-led mentoring and community events at '+name+'.','Employees and community partners']),
    ['Banking','Provides banking services and financial education for small businesses.','Business owners'],
    ['Data and analytics','Builds reporting tools for operations teams.','Business analysts'],
    ['Health care','Develops software for coordinating care across clinics.','Clinicians and care coordinators'],
    ['Software','Builds workflow tools for teams managing customer support.','Service teams'],
    ['Robotics','Designs robotic equipment for light manufacturing.','Manufacturers'],
    ['Design','Creates product identities and digital experiences.','Growing businesses'],
    ['Coworking','Offers shared offices, meeting rooms and community events.','Independent teams'],
    ['Payroll','Manages payroll and benefits administration for small employers.','Small businesses'],
    ['Cloud infrastructure','Helps engineering teams manage cloud deployments.','Developers'],
    ['Clean energy','Plans distributed energy projects for local businesses.','Commercial property owners'],
    ['Technology','Prototypes hardware and software for industrial teams.','Product developers'],
    ['Biotechnology','Makes research tools for laboratory teams.','Research organizations'],
    ['Health technology','Builds digital tools that help clinics coordinate patient intake and follow-up.','Clinics and patient services teams'],
    ['Applied AI','Develops software to organize large document collections.','Operations teams'],
    ['Education','Builds online learning tools for instructors and students.','Schools and training providers'],
    ['Insurance','Offers coverage and risk planning for small companies.','Business owners'],
    ...['Invests in early-stage software companies.','Backs founders building software for local businesses and hosts pitch feedback sessions.','Connects founders with individual angel investors.','Provides seed funding and operating support.'].map(t=>['Early-stage investment',t,'Founders raising capital']),
    ['Business services','Helps entrepreneurs find permits, workshops and local assistance.','Local business owners'],
    ['Economic development','Connects businesses with state funding and growth programs.','Employers and startups'],
    ['Media','Produces interviews and local business stories.','Regional audiences'],
    ['Printing','Prints event signage, programs and flyers.','Event organizers'],
    ['Food and beverage','Roasts coffee and supplies refreshments for community events.','Local businesses'],
    ['Personal services','Runs a neighborhood barbershop and community pop-ups.','Neighborhood residents'],
    ['Floral design','Creates floral arrangements for events.','Event hosts'],
    ['Wellness','Runs group classes and movement workshops.','Community members'],
    ['Catering','Provides baked goods and coffee for meetings.','Event organizers'],
    ['Catering','Provides prepared meals and staffed catering for events.','Event organizers'],
    ['Live sound','Provides DJs, sound equipment and production support.','Event organizers'],
    ['Photography','Photographs gatherings and creates event recap videos.','Community organizations'],
    ['Wellness','Facilitates movement and wellness sessions.','Event organizers']
  ];
  const affiliateStories={
    'Chispa Studio':['Product design','Designs websites and mobile products with early-stage founders.','Startups'],
    'Tinta Labs':['Software','Prototypes internal tools that automate routine office work.','Small teams'],
    'Cuadra Finance':['Financial technology','Builds cash flow planning software for business owners.','Small businesses'],
    'Northgate University':['Higher education','Offers undergraduate and graduate degrees in engineering and computing.','Students'],
    'Bay Community College':['Education','Offers associate degrees and technology certificates.','Students and career changers'],
    'Raya Robotics':['Robotics','Builds robots for inventory and materials handling.','Warehouse teams'],
    'Cielo Pay':['Payments','Helps merchants accept digital payments and reconcile invoices.','Merchants'],
    'Brisa Health':['Digital health','Helps clinics follow up with patients after a visit.','Community health centers'],
    'Riverside University':['Higher education','Runs degree programs and student-led research labs.','Students and researchers'],
    'Marea Bio':['Biotechnology','Schedules equipment and manages shared laboratory calendars.','Research labs'],
    'Arepa Apps':['Mobile software','Develops mobile ordering tools for independent restaurants.','Restaurants'],
    'Pueblo Learn':['Education','Offers bilingual courses in practical digital skills.','Adult learners'],
    'Luz Energy':['Clean energy','Plans community solar installations and tracks energy use.','Neighborhood associations']
  };
  const demoSlug=s=>normalize(s).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  const organizationSeeds=new Set(L.sample?affiliations().map(o=>o.id):[]);
  if(L.sample)for(const o of affiliations()){
    const story=orgStories[Number(o.id.slice(1))-1],domain=demoSlug(o.name)+'.example';
    const [sector,about,audience]=story||affiliateStories[o.name]||['','',''];
    const size=({'Company':'201–500 employees','Community group':'50–100 members','Student chapter':'25–50 members','Investor':'11–25 employees','ERG':'25–50 members'})[o.type];
    Object.assign(o,{sector,about,audience,region:'Greater Boston',size:size||'',website:'https://'+domain,email:'hello@'+domain,infoSource:'Sample organization profile'});
  }
  const rolesForDemo={'Aspiring founder':'Product manager','Founder':'Founder & CEO','Builder':'Software engineer','Funder':'Investment associate','Executive or people leader':'Director of operations','Student or career changer':'Student','Group leader':'Community organizer','Supporter':'Partnerships coordinator'};
  const samplePeople=new Set(L.sample?L.people.map(p=>p.id):[]);
  if(L.sample)for(const p of L.people){
    if(p.profile){
      p.job=p.job||(p.org==='Between roles'?'':p.org==='Self-employed'?'Independent consultant':rolesForDemo[p.cats[0]]||'');
      p.linkedin='https://linkedin.example/in/'+demoSlug(p.name);
    }
    p.permissionNotes={};
    if(p.profile){
      const defaults={
        'Aspiring founder':['Customer interviews, Prototyping','Talk to founders who have run a first customer pilot.','Mentorship','Feedback'],
        'Founder':['Business development, Product strategy','Meet potential pilot customers for the next release.','Customers or pilots','Feedback'],
        'Funder':['Early-stage investing, Pitch reviews','Meet founders preparing for a first round of funding.','Peers','Feedback'],
        'Builder':['Software development, Product testing','Find collaborators for a technical side project.','A cofounder or teammates','Feedback'],
        'Executive or people leader':['Team development, Coaching','Share management experience with new team leads.','A way to give back','Mentoring'],
        'Student or career changer':['Research, Project coordination','Compare entry-level roles and prepare a portfolio.','Mentorship','Volunteer time'],
        'Group leader':['Community programs, Event planning','Find a partner for the next community workshop.','Peers','Introductions'],
        'Supporter':['Community outreach','Help with an upcoming LiTC event.','A way to give back','Volunteer time']
      }[p.cats[0]];
      if(defaults){
        const [skills,goal,need,offer]=defaults;
        p.skills=skills;
        if(!p.goal&&Number(p.id.slice(1))%3!==0)Object.assign(p,{goal,needs:[need],offers:[offer]});
      }
      if(Number(p.id.slice(1))%4===1)p.preference=p.preference||'Email';
    }
    p.infoSource=p.formOnly?'Intake form':p.found;
  }
  if(L.sample){
  Object.assign(P.p270,{job:'Product manager',industry:'Health care',language:'English and Spanish',preference:'Email first',phone:'(617) 555-0142',
    about:'Emma manages patient intake tools at Riverway Health. She’s exploring a scheduling product for independent clinics.',
    goal:'Test a scheduling prototype with two clinic teams before building a pilot.',needs:['Mentorship','Customers or pilots'],offers:['Feedback'],
    skills:'Product discovery, User research, Prototyping',origin:'A partner group shared the LiTC intake form. Emma is looking for other first-time founders.',reviewed:NOW,infoSource:'Intake form'});
  Object.assign(P.p373,{job:'Community director',about:'Camila organizes product talks and recruits mentors for Puente Product Circle.',skills:'Event production, Community programs',preference:'Email'});
  Object.assign(P.p436,{job:'Founder & CEO',about:'Beatriz leads Brisa Health and is exploring her first board role.',goal:'Understand how to prepare for a nonprofit board seat.',needs:['Mentorship']});
  Object.assign(P.p290,{job:'Employee network chair',about:'Miguel organizes the Raíz employee group at Riverway Health and mentors new community leaders.'});
  Object.assign(P.p450,{job:'Employee network co-lead',skills:'Workshop facilitation, Mentoring'});
  Object.assign(O.o1,{partnership:'Puente shares LiTC events with members and helps recruit product mentors.'});
  addConversation(O.o1.name,['p373'],'Meeting','brian',add(NOW,-11),'Camila offered to share Growth night with Puente’s members. She asked for the registration link and a short description.');
  addConversation(O.o1.name,['p373'],'Email','brian',add(NOW,-4),'Camila included Growth night in the member newsletter. She would like an attendance update after the event.');
  addConversation('',['p270'],'Call','maria',NOW,'Emma would like feedback from a founder who has run a clinic pilot. She prefers a short email before a call.');
  L.actions.push({id:'followp270',ref:'p270',company:'',text:'Send Emma two pilot examples and ask which founders she’d like to meet',owners:['maria'],status:'Open',done:null,source:'Person record',raised:NOW,due:add(NOW,3)});
  }
  const gapItems=[['job','Job title'],['org','Organization'],['linkedin','LinkedIn'],['language','Language'],['goal','Current goal'],['preference','Contact preference'],['intro','Intro permission'],['review','Profile review'],['phone','Phone'],['skills','Expertise'],['upd','Email permissions'],['photo','Event photo permissions']];
  const missingField=(p,k)=>['intro','upd','photo'].includes(k)?permissionOf(p,k)==='unknown':k==='review'?!p.reviewed||diff(p.reviewed,NOW)>180:!p[k];
  const permissionLabels={intro:'Introduction requests',upd:'Email updates',photo:'Event photography'};
  const permissionOptions=[['unknown','Not recorded'],['yes','Yes'],['no','No']];
  const permissionOf=(p,k)=>p[k]?'yes':p.permissionNotes?.[k]?.state==='no'?'no':'unknown';
  const profileBadge=p=>p.portrait?`<img class="net-av rc-image" src="${esc(p.portrait)}" alt="">`:avatar(p.id);
  const profileURL=x=>{try{const u=new URL(x);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u:null;}catch{return null;}};
  function contactURL(value){
    const u=profileURL(value);if(!u)return esc(value);
    const label=esc(u.hostname+u.pathname.replace(/\/$/,''));
    return u.hostname.endsWith('.example')?`<span title="Example address">${label}</span>`:`<a class="rc-url" href="${esc(u.href)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
  }
  const mailText=v=>!v||v==='no email given'?'':/@(?:example\.com|[^@]+\.example)$/i.test(v)?esc(v):`<a href="mailto:${encodeURIComponent(v)}">${esc(v)}</a>`;
  const roleText=p=>[p.job,p.org].filter(Boolean).join(' · ')||pro(p);
  const linkById=id=>record(id)?lk(isOrg(id)?'org':B[id]?'connector':'person',id,record(id).name):'';
  const recordRequest=i=>P[i.from].name+' asked to meet '+P[i.to].name+'.';
  const infoRows=rows=>`<dl class="rc-facts">${rows.filter(x=>x&&x[1]).map(([term,val])=>`<div><dt>${esc(term)}</dt><dd>${val}</dd></div>`).join('')}</dl>`;
  const rcBox=(title,content,extra='')=>`<section class="rc-box"><div class="rc-caption"><h3>${esc(title)}</h3>${extra}</div>${content}</section>`;
  const rcEdit=(r,txt='Edit profile',field='')=>`<button class="lk rc-edit" data-act="rcedit|${r.id}|${field}">${esc(txt)}</button>`;
  ACT.rcedit=(id,field)=>{
    if(role!=='board'||!record(id))return;
    openDrawer('personedit',id);
    const target=$('.rc-form')?.elements.namedItem(field);
    if(!target)return;
    target.scrollIntoView({block:'center'});
    target.focus({preventScroll:true});
  };
  const rcTab=(id,key,txt)=>`<button class="lk rc-edit" data-act="ptab|${id}|${key}">${esc(txt)} ${icon('arrow')}</button>`;
  const rcTags=list=>`<div class="rc-tags">${list.filter(Boolean).map(t=>`<span>${esc(t)}</span>`).join('')}</div>`;
  function recordHeader(r,pages){
    const id=r.id,org=isOrg(id),firm=!org&&companyOf(r);
    const sub=org?[r.type,r.sector,r.region].filter(Boolean).map(esc):[esc(r.job||pro(r)),firm?linkById(firm.id):esc(r.org),esc(r.city)].filter(Boolean);
    const badge=org?`<span class="rc-monogram">${esc(initials(id))}</span>`:profileBadge(r);
    return `<div class="rc-cover">${teamArt()}<div class="pd-head">${badge}<div><div class="rc-kicker">${org?'Organization':'Person'} · ${org?plural(orgMembers(r).length,'linked contact'):esc(r.stage)}${!org&&L.talent.some(t=>t.pid===id)?' · Event talent':''}${!org&&!['Volunteer','Lead'].includes(r.stage)&&L.pathway.some(x=>x.pid===id)?' · Leader pathway':''}</div>
      <h2>${esc(r.name)}</h2><p>${sub.join(' <span>·</span> ')}</p></div></div>
      <div class="person-tools"><button class="btn sm ember" data-open="relate:${id}">${icon('plus')} Log activity</button><button class="btn sm" data-open="personedit:${id}">Edit profile</button>${mapLink(id)}</div></div>
      <div class="pd-tabs rc-tabs" role="group" aria-label="${org?'Company':'Profile'} sections">${pages.map(([k,v])=>`<button aria-pressed="${profileTab===k}" data-act="ptab|${id}|${k}">${esc(v)}</button>`).join('')}</div>`;
  }
  function rcLast(r){
    const x=historyEntries(r).find(x=>x.kind==='contact'||x.kind==='business'&&x.title==='Company outreach');
    return x?`<div class="rc-recent"><strong>${esc(x.title)}</strong><span>${esc([fd(x.d),who(x.by)].filter(Boolean).join(' · '))}</span><p>${esc(x.note)}</p></div>`:'';
  }
  function rcFollow(r,c){
    const org=isOrg(r.id),id=r.id;
    const steps=org?L.actions.filter(a=>actionAtCompany(a,r)&&['Open','Stuck'].includes(a.status)).sort((a,b)=>a.due-b.due):personalActions(id);
    const row=(label,owner,date,btn='')=>`<div class="rc-promise"><div><b>${esc(label)}</b><small class="${date&&date<NOW?'pd-late':''}">${esc([owner,fdy(date),date&&projectClock(diff(NOW,date))].filter(Boolean).join(' · '))}</small></div>${btn}</div>`;
    const body=(org&&r.next?row(r.next,who(r.owner),r.nextOn):'')+steps.map(a=>row(a.text,names(a.owners),a.due,`<button class="btn sm" data-act="pdone|${a.id}">Done</button>`)).join('')+
      (c&&!c.done&&(c.note||c.due)?row(c.note||'Board follow-up',who(r.owner),c.due,`<button class="lk" data-act="kbopen|${id}">Board</button>`):'');
    return rcBox('Next steps',body||`<p class="rc-muted">No open follow-ups.</p>`,`<button class="lk rc-edit" data-open="relate:${id}">Log a follow-up</button>`);
  }
  function rcReach(r){
    const org=isOrg(r.id),fields=org?[['Website',contactURL(r.website)],['General email',mailText(r.email)],['Phone',esc(r.phone)],['LinkedIn',contactURL(r.linkedin)]]:
      [['Email',withCp('email',mailText(r.email),r.email)],['Phone',withCp('phone',esc(r.phone),r.phone)],['LinkedIn',withCp('LinkedIn',contactURL(r.linkedin),bare(r.linkedin))],['Instagram',withCp('Instagram',esc(r.instagram),r.instagram)],['Website',withCp('website',contactURL(r.website),bare(r.website))],['Language',esc(r.language)],['Preference',esc(r.preference)]];
    const missing=fields.filter(([name,v])=>!v&&!['Phone','Website','Instagram'].includes(name)&&!(org&&name==='LinkedIn')).map(([name])=>name.toLowerCase());
    return rcBox('Contact details',infoRows(fields)+(missing.length?`<div class="rc-gap">${rcEdit(r,'Add '+missing.join(', '),({website:'website','general email':'email',linkedin:'linkedin',language:'language',preference:'preference'})[missing[0]]||'email')}</div>`:''),rcEdit(r,'Edit',org?'website':'email'));
  }
  function rcSource(r){
    return `<p class="rc-source">${(samplePeople.has(r.id)||organizationSeeds.has(r.id))?'Sample record · ':''}${esc(r.infoSource||r.found||'Team entry')}${r.reviewed?' · Reviewed '+fdy(r.reviewed):''}${L.sample?' · Demo changes reset on reload':''}</p>`;
  }

  function personRecord(p,participation){
    const id=p.id;kbInit();
    const c=st.organizer.cards[id],connections=related(id),firm=companyOf(p);
    const tl=L.talent.find(t=>t.pid===id),pwc=L.pathway.find(x=>x.pid===id),biz=L.talent.filter(t=>t.contactPid===id);
    const head=recordHeader(p,[['overview','Overview'],['history','Contact history'],['links','Connections'],['events','Participation']]);
    if(profileTab==='history')return head+historyPanel(p);
    if(profileTab==='events')return head+`<div class="rc-participation">${participation}</div>`;
    const introAction=`<button class="lk rc-edit" data-act="new|intro|${id}">Log request</button>`;
    if(profileTab==='links'){
      const aff=orgsFor(p),list=connections.sort((a,b)=>stageDay(b,b.stage)-stageDay(a,a.stage));
      return head+rcBox('Affiliations',aff.map(o=>netItemProfile(o,p)).join('')||rcEdit(p,'Add a company or school','org'))+
        rcBox('Introductions · '+list.length,`<p class="rc-muted">${p.intro?'Open to requests. Confirm both people agree to each introduction.':'Ask before sharing contact details.'}</p>`+
        list.map(i=>`<button class="rc-intro-row" data-open="intro:${i.id}"><span>${esc(recordRequest(i))}<small>Via ${esc(record(i.via).name)} · ${fd(stageDay(i,i.stage))}${i.outcome?' · '+esc(i.outcome):''}</small></span><span class="route-state ${stageCls(i.stage)}">${esc(i.stage)}</span>${icon('arrow')}</button>`).join(''),introAction);
    }
    const tags=distinct([...p.cats,p.industry].filter(Boolean)),skills=(p.skills||'').split(',').map(x=>x.trim()).filter(Boolean);
    const summary=rcBox('About '+(p.preferred||p.first),(!p.about&&!p.org&&!p.job?`<p class="rc-lede">${esc(p.name)} joined ${fdy(p.joined)}. Ask about their work, organization and interests at the next check-in.</p>`:'')+(p.about?`<p class="rc-lede">${esc(p.about)}</p>`:'')+
      infoRows([['Title',esc(p.job)],['Organization',firm?linkById(firm.id):esc(p.org)],['Known as',esc(p.preferred)],['Expertise',esc(skills.join(' · '))]])+rcTags(tags)+
      (!p.job||!p.org||!p.about?`<div class="rc-gap">${rcEdit(p,p.job&&p.org?'Add a bio':'Add professional details',!p.job?'job':!p.org?'org':'about')}</div>`:''));
    const goals=rcBox('Goals and offers',(p.goal?`<p class="rc-lede">${esc(p.goal)}</p>`:`<p class="rc-muted">What would make the next six months a success?</p>${rcEdit(p,'Add a goal','goal')}`)+
      infoRows([['Looking for',p.needs?.length?rcTags(p.needs):''],['Can offer',p.offers?.length?rcTags(p.offers):''],['Brings',esc(BR[p.bring]?.name)]]),introAction);
    const last=rcLast(p);
    const rel=rcBox('With LiTC',infoRows([['Owner',opsOwner(p.owner)],['Outreach',`<button class="lk" data-act="kbopen|${id}">${esc(laneFor(id).title)} ${icon('arrow')}</button>`],['Source',esc(p.found)],['Joined',fdy(p.joined)],['Referred by',p.referrer?linkById(p.referrer):'']])+
      (p.origin?`<p>${esc(p.origin)}</p>`:'')+`<div class="rc-jumps">${rcTab(id,'events',plural(p.ci,'check-in'))}${rcTab(id,'links',plural(connections.length,'introduction'))}</div>`,rcTab(id,'history','History'));
    const perm=rcBox('Permissions',`<div class="rc-perm">${Object.entries(permissionLabels).map(([key,label])=>{
      const state=permissionOf(p,key),note=p.permissionNotes?.[key];
      return `<div><span>${label}${note?`<small>${esc(note.source)} · ${fdy(note.date)}</small>`:''}</span><b class="perm-${state}">${esc(permissionOptions.find(o=>o[0]===state)[1])}</b></div>`;
    }).join('')}</div>`,rcEdit(p,'Update','intro'));
    const booksAs=biz.length?rcBox('Books us as',`<ul class="list">${biz.map(t=>`<li>${lk('talent',t.id,t.name)} <span class="mut s">${esc(t.tags.join(', '))}</span></li>`).join('')}</ul>`):'';
    return head+`<div class="rc-layout"><div>${summary}${tl?talentBox(tl)+bookingsBox(tl):''}${booksAs}${pwc?pathwayBox(pwc):''}${goals}${rcFollow(p,c)}${last?rcBox('Last conversation',last,rcTab(id,'history','Timeline')):''}</div><div>${rcReach(p)}${rel}${perm}</div></div>`+rcSource(p);
  }
  function organizationRecord(o){
    const id=o.id,people=orgMembers(o).sort((a,b)=>Number(b.id===o.contact)-Number(a.id===o.contact)||byName(a,b));
    const head=recordHeader(o,[['overview','Overview'],['history','Contact history'],['roster','People · '+people.length]]);
    if(profileTab==='history')return head+historyPanel(o);
    const roster=people.map(p=>`<div class="rc-member"><button data-open="person:${p.id}">${profileBadge(p)}<span><b>${esc(p.name)}</b><small>${esc([o.contact===p.id?'Main contact':'',p.job||pro(p),p.city].filter(Boolean).join(' · '))}</small></span></button><button class="lk rc-edit" data-act="history|${p.id}">History ${icon('arrow')}</button></div>`);
    const none=`<p class="rc-muted">No people linked yet. ${rcEdit(o,'Choose a main contact','contact')}</p>`;
    if(profileTab==='roster')return head+rcBox('People at '+o.name,roster.join('')||none);
    const main=P[o.contact],ds=L.deals.filter(d=>normalize(d.org)===normalize(o.name));
    const summary=rcBox('What they do',(o.about?`<p class="rc-lede">${esc(o.about)}</p>`:rcEdit(o,'Add a description'))+
      infoRows([['Focus',esc(o.sector)],['Serves',esc(o.audience)],['Size',esc(o.size)],['Location',esc(o.region)],['Working with us',esc(o.partnership)]]));
    const rel=rcBox('With LiTC',(infoRows([['Owner',o.owner?opsOwner(o.owner):''],['Since',fdy(o.since)],['Main contact',main?pl(main.id):''],['Last ask',o.ask?esc(o.ask)+' · '+fd(o.askedOn):''],['Response',esc(o.answer)],['Directory',o.dir?esc(o.dir)+(o.consentOn?' · Written consent '+fdy(o.consentOn):''):'']])||
      `<p>Linked through a contact’s profile.</p>`)+(o.dir?stepSelect('Directory','dir|'+id,['Asked for written consent','Listed','Prefers not to be listed'],o.dir):''),rcTab(id,'history','History'));
    const funding=ds.length?rcBox('Sponsorship',ds.map(d=>`<p>${lk('deal',d.id,pkgName(d.pkg))} · ${money(d.amount)} · ${esc(d.stage)}</p>`).join('')):'';
    const members=rcBox('People · '+people.length,roster.slice(0,3).join('')||none,rcTab(id,'roster','View all'));
    const last=rcLast(o);
    return head+`<div class="rc-layout"><div>${summary}${members}${rcFollow(o)}${funding}</div><div>${rcReach(o)}${rel}${last?rcBox('Recent contact',last,rcTab(id,'history','Timeline')):''}</div></div>`+rcSource(o);
  }
  Object.assign(ICP,{
    mailActivity:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    callActivity:'<path d="M6 3h3l1.5 5L8 10.5c1.4 2.6 3.1 4.3 5.6 5.5l2.4-2.4 5 1.5V18a3 3 0 0 1-3.5 3C10.3 20 4 13.7 3 6.5A3 3 0 0 1 6 3Z"/>',
    noteActivity:'<path d="M5 3h10l4 4v14H5zM9 11h6m-6 4h4"/>'
  });
  function recordTimeline(r,rows,start){
    let month='',date='';
    const markers={contact:'log',task:'actions',event:'calendar',intro:'fork',record:'noteActivity',business:'org',Call:'callActivity',Email:'mailActivity',Meeting:'people',Conversation:'people',Referral:'fork'};
    const build=rows.map((x,n)=>{
      const m=x.d.toLocaleDateString('en-US',{month:'long',year:'numeric'}),day=iso(x.d);
      const newMonth=m!==month,first=date!==day;month=m;date=day;
      const req=x.kind==='intro'&&L.intros.find(i=>'intro:'+i.id===x.source);
      const firm=!isOrg(r.id)&&x.context&&affiliations().find(o=>normalize(o.name)===x.context);
      const names=x.people.filter(id=>id!==r.id);
      const titles={Requested:'Introduction requested',Offered:'Introduction offered',Introduced:'Introduction made',Met:'Meeting held',Closed:'Request closed'};
      const by=record(x.by)?.name||who(x.by);
      const sentence=req?x.title==='Closed'?recordRequest(req)+' '+(req.outcome||'The request was closed.') :x.title==='Introduced'?by+' introduced '+P[req.from].name+' to '+P[req.to].name+'.':
        x.title==='Met'?P[req.from].name+' met '+P[req.to].name+'. '+(req.outcome||''):
        x.title==='Offered'?by+' offered to introduce '+P[req.from].name+' to '+P[req.to].name+'.':
        x.title==='Introduction follow-up'?x.note:recordRequest(req):x.note;
      return `${newMonth?`<h3 class="rc-month">${m}</h3>`:''}<article class="rc-moment" data-row="${start+n}">
        <time datetime="${day}" aria-label="${fdy(x.d)}">${first?`<b>${fd(x.d)}</b><small>${x.d.toLocaleDateString('en-US',{weekday:'short'})}</small>`:''}</time>
        <div class="rc-axis"><span>${icon(markers[x.title]||markers[x.kind])}</span></div>
        <div class="rc-entry"><div class="rc-event-head"><strong>${esc(req?titles[x.title]||x.title:x.title)}</strong>
        <button class="n-btn" data-hx="locate" data-value="${start+n}" title="Show on history map" aria-label="Show ${esc(x.title)} on history map">${icon('map')}</button></div>
        <p>${esc(sentence)}</p>
        <div class="rc-foot">${by?`<span>${req?'Connector · ':''}${esc(by)}</span>`:''}
          ${!req?names.map(pid=>linkById(pid)).join(''):''}
          ${x.source?`<button class="lk" data-open="${x.source}">Open ${req?'introduction':'event'} ${icon('arrow')}</button>`:''}
          ${firm?`<button class="lk" data-act="history|${firm.id}">${esc(firm.name)} history ${icon('arrow')}</button>`:''}</div></div></article>`;
    }).join('');
    return `<div class="hx-list rc-timeline" role="region" aria-label="Contact timeline">${build}</div>`;
  }
  function introductionRecord(i){
    const from=P[i.from],to=P[i.to],via=record(i.via);
    const roleCard=(r,title)=>`<div class="rc-role">${profileBadge(r)}<div><small>${title}</small>${linkById(r.id)}<span>${esc(B[r.id]?'LiTC · '+boardTitle(r.id):roleText(r))}</span></div></div>`;
    const steps=[['Asked',i.asked],...(!i.offered&&(i.introduced||i.closed)?[]:[['Offered',i.offered]]),...(i.closed?[['Not a fit',i.closed]]:[['Introduced',i.introduced],['Met',i.met]])];
    const confirm=(k,p)=>pdSelect(p.name,k,i.agreements?.[k]||'pending',[['pending','Not recorded'],['yes','Agreed'],['no','Declined']],false);
    const intent=i.id==='i42'?from.first+' wants advice on preparing for a board seat.':i.note;
    const form=introActivity(i).split('<section class="dsec">')[1];
    return `<div class="rc-request"><div class="rc-kicker">Introduction request · ${fdy(i.asked)}</div>
      <h2>${esc(from.name)} <span>asked to meet</span> ${esc(to.name)}</h2>
      <p>${esc(intent)}</p>
      <div class="rc-flow">${roleCard(from,'Requester')}${icon('arrow')}${roleCard(via,'Connector')}${icon('arrow')}${roleCard(to,'Requested contact')}</div>
      <div class="rc-progress">${steps.map(([label,date])=>`<div class="${date?'rc-reached':''}"><b>${esc(label)}</b><small>${date?fd(date):'—'}</small></div>`).join('')}</div>
      <div class="rc-intro-meta"><span>${i.dir==='Up'?'Up · To a decision maker':'Across · To a peer'}${i.outcome?' · '+esc(i.outcome):''}${i.thanked?' · Thanked':''}</span>${mapLink(i.to)}</div></div>
      <section class="dsec rc-follow">${form.replace('<label>What happened?',()=>`<details class="rc-confirm"><summary>Agreement for this introduction · ${['from','to'].filter(k=>i.agreements?.[k]==='yes').length} of 2</summary>
        <p>Confirm each person agrees before sharing contact details. Logging the request sends nothing.</p><div class="pd-grid">${confirm('from',from)}${confirm('to',to)}</div>
        ${pdField('Outcome','outcome',i.outcome||'')}<label class="pd-check"><input name="thanked" type="checkbox" ${i.thanked?'checked':''}> Connector thanked</label></details><label>What happened?`)}`;
  }
  function captureRequest(i,f){
    const v=new FormData(f);
    i.agreements={from:v.get('from'),to:v.get('to'),date:NOW};
    i.outcome=String(v.get('outcome')||'').trim();i.thanked=v.has('thanked');
  }

  // Keep the editable profile separate from time-stamped interactions.
  const reviewFields=r=>`<div class="pd-grid">${pdField('Source of these details','infoSource',r.infoSource||'')}<label class="pd-check"><input type="checkbox" name="review"> I reviewed this profile today</label></div>`;
  const profileGroup=(title,content)=>`<section><h3>${title}</h3>${content}</section>`;
  const suggestions=(id,values)=>`<datalist id="${id}">${values.map(([v,t])=>`<option value="${esc(v)}">${esc(t)}</option>`).join('')}</datalist>`;
  const contactSuggestions=()=>suggestions('rc-contacts',L.people.slice().sort(byName).map(p=>[p.email,p.name]));
  function editPersonRecord(p){
    const choices=(items,key,title)=>`<fieldset><legend>${title}</legend>${distinct([...items,...(p[key]||[])]).map(v=>`<label class="pd-check"><input type="checkbox" name="${key}" value="${esc(v)}" ${p[key]?.includes(v)?'checked':''}>${esc(v)}</label>`).join('')}</fieldset>`;
    const cats=distinct([...p.cats,...L.CATS]);
    const identity=`<div class="pd-grid">${pdField('Full name','name',p.name,'text',true)}${pdField('Preferred name','preferred',p.preferred)}
      ${pdField('Job title','job',p.job)}${pdField('Company or school','org',p.org,'text',false,'list="rc-orgs"')}
      ${pdField('City or town','city',p.city)}${pdSelect('Industry','industry',p.industry,distinct([p.industry,...L.INDUSTRY].filter(Boolean)))}
      ${pdSelect('Primary role','cat',p.cats[0],cats)}${pdSelect('Second role','cat2',p.cats[1],cats)}</div>
      ${suggestions('rc-orgs',affiliations().sort(byName).map(o=>[o.name,o.type]))}
      ${pdText('About this person','about',p.about)}${pdField('Skills and expertise, separated by commas','skills',p.skills)}
      <div class="rc-upload">${profileBadge(p)}<label>Profile photo<input name="portrait" type="file" accept="image/jpeg,image/png,image/webp"></label>
      ${p.portrait?'<label class="pd-check"><input type="checkbox" name="remove"> Remove</label>':''}</div>`;
    const contact=`<div class="pd-grid">${pdField('Email','email',p.email,'email',true)}${pdField('Phone','phone',p.phone,'tel')}
      ${pdField('LinkedIn URL','linkedin',p.linkedin,'url')}${pdField('Instagram','instagram',p.instagram,'text',false,'placeholder="@handle"')}${pdField('Website','website',p.website,'url')}
      ${pdField('Preferred language','language',p.language)}${pdField('Preferred way to connect','preference',p.preference)}</div>`;
    const community=`<div class="pd-grid">${pdSelect('Relationship owner','owner',p.owner,boardOpts(),false)}${pdField('Referred by','referrer',P[p.referrer]?.email||'','text',false,'list="rc-contacts" placeholder="Name or email in People"')}</div>${contactSuggestions()}
      ${pdText('How the relationship began','origin',p.origin)}${pdText('What are they working toward?','goal',p.goal)}
      ${choices(needList,'needs','Next six months · choose up to three')}${choices(offerList,'offers','What they can offer')}
      ${pdSelect('What they bring','bring',p.bring,L.BRING.map(x=>[x.id,x.name]))}`;
    const permissions=`<p>Use “No” for an explicit decline. “Not recorded” means we still need to ask. Confirm each match with both people.</p>
      <div class="pd-grid">${Object.entries(permissionLabels).map(([k,t])=>pdSelect(t,k,permissionOf(p,k),permissionOptions,false)).join('')}
      ${pdField('Source of changed permissions','confirmedBy','','text',false,'placeholder="e.g. Email from contact"')}</div>`;
    return `<p class="kick">Edit person</p><h2>${esc(p.name)}</h2><form class="pd-form rc-form" data-id="${p.id}" data-pd="edit">
      ${profileGroup('Professional profile',identity)}${profileGroup('Contact details',contact)}${profileGroup('With LiTC',community)}
      ${profileGroup('Permissions',permissions)}${profileGroup('Profile review',reviewFields(p))}${pdEnd(p,'Save profile')}`;
  }
  function applyProfile(r,updated,changes,undoExtra){
    if(changes.length)updated.edits=[{date:NOW,note:changes.join(' · ')},...(r.edits||[])];
    const before=Object.fromEntries(Object.keys(updated).map(k=>[k,r[k]]));
    Object.assign(r,updated);
    if(L.affiliations&&affiliationNodes.get(r.key)===r&&!L.affiliations.includes(r))L.affiliations.push(r);
    kbInit();
    render({keepScroll:true});
    openDrawer(isOrg(r.id)?'org':'person',r.id,'overview');
    toast('Profile updated.',()=>{Object.assign(r,before);undoExtra?.();kbInit();});
  }
  function savePersonRecord(p,form,data,v,err){
    const needs=data.getAll('needs'),offers=data.getAll('offers');
    if(needs.length>3)return err('Choose up to three priorities.');
    if(!v('name')||!v('email'))return err('Name and email are required.');
    if(L.people.some(q=>q!==p&&q.email.toLowerCase()===v('email').toLowerCase()))return err('That email already belongs to another profile.');
    if(['website','linkedin'].some(k=>v(k)&&!profileURL(v(k))))return err('Use a full https:// or http:// address.');
    const ref=findPerson(v('referrer'));
    if(v('referrer')&&(!ref||ref.id===p.id))return err('Choose someone else from People as the referrer. Use email for duplicate names.');
    const cats=distinct([v('cat'),v('cat2')].filter(Boolean));
    const fields=['job','org','city','language','industry','bring','linkedin','instagram','owner','origin','goal','preference','preferred','about','skills','phone','website','infoSource'];
    const updated=Object.fromEntries(fields.map(k=>[k,v(k)]));
    const [first,...rest]=v('name').split(/\s+/);
    const company=affiliations().find(o=>normalize(o.name)===normalize(updated.org));
    if(company)updated.org=company.name;
    Object.assign(updated,{name:v('name'),first,last:rest.join(' '),email:v('email').toLowerCase(),cats,tier:TIER_OF[cats[0]]??null,profile:p.profile||!!cats.length,needs,offers,referrer:ref?.id||'',permissionNotes:{...p.permissionNotes}});
    const changes=[];
    const file=data.get('portrait');
    if(file?.size){
      if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)return err('Choose a PNG, JPG or WebP up to 5 MB.');
      updated.portrait=URL.createObjectURL(file);
      changes.push('Profile photo added');
    }else if(data.has('remove')){updated.portrait='';changes.push('Profile photo removed');}
    for(const [k,label] of Object.entries(permissionLabels)){
      updated[k]=v(k)==='yes';
      if(v(k)===permissionOf(p,k))continue;
      updated.permissionNotes[k]={state:v(k),date:NOW,source:v('confirmedBy')||'Team entry'};
      changes.push(label+' · '+permissionOptions.find(o=>o[0]===v(k))[1]);
    }
    const compare=(obj,k)=>JSON.stringify(['needs','offers'].includes(k)?[...(obj[k]||[])].sort():obj[k]||'');
    const changed=k=>compare(p,k)!==compare(updated,k);
    for(const [k,title] of [['org','Organization'],['job','Job'],['owner','Owner']]){
      const show=x=>k==='owner'?who(x):x||'Not recorded';
      if(changed(k))changes.push(title+' · '+show(p[k])+' → '+show(updated[k]));
    }
    if(['name','preferred','city','email','phone','website','language','preference','linkedin','instagram'].some(changed))changes.push('Contact details updated');
    if(['about','skills','industry','cats','referrer','origin','infoSource'].some(changed))changes.push('Background updated');
    if(['goal','needs','offers','bring'].some(changed))changes.push('Goals and offers updated');
    if(data.has('review')){updated.reviewed=NOW;changes.push('Profile reviewed');}
    const c=st.organizer.cards[p.id],labels=c.labels.slice();
    c.labels=distinct([...labels.filter(k=>!L.BRING.some(b=>b.id===k)&&k!=='intro'),updated.bring,updated.intro?'intro':''].filter(Boolean));
    const shown=updated.portrait;
    applyProfile(p,updated,changes,()=>{c.labels=labels;if(shown)URL.revokeObjectURL(shown);});
    // Keep a small square copy on the record itself, so the photo saves with it.
    if(shown?.startsWith('blob:')){
      const img=new Image();
      img.onload=()=>{
        if(p.portrait!==shown)return;
        const side=Math.min(img.naturalWidth,img.naturalHeight),cv=document.createElement('canvas');cv.width=cv.height=Math.min(256,side);
        const cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
        cx.drawImage(img,(img.naturalWidth-side)/2,(img.naturalHeight-side)/2,side,side,0,0,cv.width,cv.height);
        p.portrait=cv.toDataURL('image/jpeg',.85);window.LITC_SYNC.soon();
      };
      img.onerror=()=>{if(p.portrait===shown){p.portrait='';render({keepScroll:true});refreshDrawer();toast('That photo could not be read. Try another file.');}};
      img.src=shown;
    }
  }
  function organizationForm(o){
    return `<p class="kick">Edit organization · ${esc(o.type)}</p><h2>${esc(o.name)}</h2><form class="pd-form rc-form" data-org-edit="${o.id}">
      ${profileGroup('Organization profile',pdText('What they do','about',o.about)+`<div class="pd-grid">${pdField('Focus or industry','sector',o.sector)}
        ${pdField('Who they serve','audience',o.audience)}${pdField('Team or community size','size',o.size)}${pdField('Location or service area','region',o.region)}</div>`)}
      ${profileGroup('Contact details',`<div class="pd-grid">${pdField('Website','website',o.website,'url')}${pdField('General email','email',o.email,'email')}
        ${pdField('Phone','phone',o.phone,'tel')}${pdField('LinkedIn URL','linkedin',o.linkedin,'url')}</div>`)}
      ${profileGroup('With LiTC',`<div class="pd-grid">${pdSelect('Relationship owner','owner',o.owner,boardOpts(),!o.owner)}
        ${pdField('Main contact','contact',P[o.contact]?.email||'','text',!!o.contact,'list="rc-contacts" placeholder="Name or email in People"')}</div>${contactSuggestions()}${pdText('How we work together','partnership',o.partnership)}`)}
      ${!O[o.id]?'':profileGroup('Where it stands',`<div class="pd-grid">${pdField('Last ask','ask',o.ask)}${pdField('Their answer','answer',o.answer)}${pdField('Next step','next',o.next)}${pdField('Next step by','nextOn',o.nextOn?iso(o.nextOn):'','date')}</div>`)}
      ${profileGroup('Profile review',reviewFields(o))}${pdEnd(o,'Save profile')}`;
  }
  document.addEventListener('submit',ev=>{
    const form=ev.target;if(!form.dataset.orgEdit)return;
    ev.preventDefault();
    const o=record(form.dataset.orgEdit);if(!o||role!=='board')return;
    const data=new FormData(form),v=k=>String(data.get(k)||'').trim();
    const error=t=>{const e=$('.pd-err',form);e.hidden=false;e.textContent=t;e.scrollIntoView({block:'nearest'});};
    if(['website','linkedin'].some(k=>v(k)&&!profileURL(v(k))))return error('Use a full https:// or http:// address.');
    const contact=findPerson(v('contact'));
    if(v('contact')&&!contact)return error('Choose a name or email already in People.');
    const fields=['about','sector','audience','size','region','website','linkedin','phone','email','owner','partnership','infoSource'];
    const updated=Object.fromEntries(fields.map(k=>[k,v(k)]));updated.contact=contact?.id||'';
    if(data.has('next')){Object.assign(updated,{ask:v('ask'),answer:v('answer'),next:v('next'),nextOn:toDate(v('nextOn'))});if((o.ask||'')!==updated.ask)updated.askedOn=NOW;}
    const changed=k=>String(o[k]||'')!==String(updated[k]||'');
    const changes=[];
    const fieldsChanged=Object.entries({about:'description',sector:'focus',audience:'audience',size:'size',region:'location',partnership:'LiTC partnership',infoSource:'source'}).filter(([k])=>changed(k)).map(([,label])=>label);
    if(fieldsChanged.length)changes.push('Updated '+fieldsChanged.join(', '));
    if(data.has('next')&&['ask','answer','next','nextOn'].some(changed))changes.push('Next step · '+(updated.next||'none'));
    if(['website','linkedin','phone','email'].some(changed))changes.push('Contact details updated');
    if(changed('owner'))changes.push('Owner · '+who(updated.owner));
    if(changed('contact'))changes.push('Main contact · '+contact?.name);
    if(data.has('review')){updated.reviewed=NOW;changes.push('Profile reviewed');}
    applyProfile(o,updated,changes);
  });

  for(const [kind,extra] of Object.entries({
    person:[['job','Job title'],['phone','Phone','tel'],['linkedin','LinkedIn URL','url'],['language','Preferred language'],['preference','Preferred way to connect'],['goal','Current goal']],
    org:[['about','What they do'],['sector','Focus or industry'],['website','Website','url'],['email','General email','email'],['region','Location or service area']]
  })){
    const f=NEWF[kind],fields=f.fields,save=f.save;
    f.fields=(...params)=>{
      const entries=fields(...params);
      entries.splice(kind==='person'?4:2,0,...extra.map(([k,l,t])=>({k,l,t:t||'text'})));
      return entries;
    };
    f.save=v=>{
      if(extra.some(([k,l,t])=>t==='url'&&v[k]&&!profileURL(v[k])))return {err:'Use a full https:// or http:// address.'};
      if(kind==='org'&&L.orgs.some(o=>normalize(o.name)===normalize(v.name)))return {err:'This organization is already listed.'};
      const prior=kind==='org'?affiliationNodes.get(normalize(v.name)):null;
      const result=save(v);
      if(!result.err){
        const r=kind==='person'?findPerson(v.email):L.orgs[L.orgs.length-1];
        if(prior){
          for(const key of ['size','partnership','linkedin','phone','audience','reviewed','edits'])if(prior[key])r[key]=prior[key];
          for(const a of L.actions)if(a.ref===prior.id)a.ref=r.id;
          const undo=result.undo;result.undo=()=>{for(const a of L.actions)if(a.ref===r.id)a.ref=prior.id;undo();};
        }
        Object.assign(r,Object.fromEntries(extra.map(([k])=>[k,v[k]||prior?.[k]||''])),{infoSource:'Team entry'});
        if(kind==='person')r.permissionNotes=Object.fromEntries(Object.keys(permissionLabels).filter(k=>r[k]).map(k=>[k,{state:'yes',source:'Team entry',date:NOW}]));
      }
      return result;
    };
  }

  const previousGuide=DR.guide;
  DR.guide=()=>{
    const body=L.sample?previousGuide():'<p class="kick">People guide</p><h2>One person, one record</h2>';
    if(role!=='board')return body;
    const paths=`<section class="rc-box rc-guide"><div class="rc-caption"><h3>What to track</h3></div>
      <p><b>At intake</b> · Check email for duplicates. Add their name, current role, organization, source and LiTC owner. Fill gaps over time using People → Missing details.</p>
      <p><b>In conversation</b> · Ask what they want to do next and what they can offer. Record their preferred language, contact method and permissions. Use Edit profile to confirm the source and review date.</p>
      <p><b>After contact</b> · Log the conversation once. For a company meeting, select everyone involved. For an individual conversation, choose Contact only if it is unrelated to work. Give any follow-up an owner and date in Projects → Actions.</p>
      <p><b>For an introduction</b> · Record who asked, whom they want to meet, the reason and the connector. Confirm both people agree, then track the meeting and outcome.</p>
      ${L.sample?'<div class="person-tools"><button class="btn sm" data-open="person:p270">Emma Haddad</button><button class="btn sm" data-open="org:o1">Puente Product Circle</button><button class="btn sm" data-open="intro:i42">Beatriz’s request</button></div>':''}</section>`;
    if(!L.sample)return body+paths;
    return body.replace('<section class="pd-section">',paths+'<section class="pd-section">');
  };

  ACT.venueclear = () => { Object.assign(st.venues, { town: '', set: '', kind: '', step: '', cap: '', status: 'all' }); render({ keepScroll: true }); const b = $('#vr-town'); if (b) b.focus({ preventScroll: true }); };
  // The report as a spreadsheet: the rows on screen, with the filters in the file name.
  ACT.venuecsv = () => {
    const s = st.venues, rows = L.VENUES.filter(v => vMatch(v));
    const q = x => { const t = String(x == null ? '' : x); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const head = ['Venue', 'Town', 'Neighborhood', 'Setting', 'Status', 'Nights held', 'Last night', 'Last night date', 'Next night', 'Next night date', 'Capacity', 'Step-free', 'Cost', 'Cost to host', 'Primary contact', 'Role', 'Email', 'Phone'];
    const lines = [head.map(q).join(',')].concat(rows.map(v => { const p = vPast(v)[0], n = vSoon(v)[0]; return [v.name, v.town, v.hood, v.type, VSTAT_OF[vStat(v)][1], vPast(v).length, p ? p.name : '', p ? iso(p.date) : '', n ? n.name : '', n ? iso(n.date) : '', v.cap, v.step, v.kind, v.short, v.contact, v.role, v.email, v.phone].map(q).join(','); }));
    const tag = [s.town, s.set, s.status !== 'all' ? VSTAT_OF[s.status][1] : '', s.kind, s.step ? 'step-free' : '', s.cap ? s.cap + ' or more' : ''].filter(Boolean).join(', ');
    const url = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `LiTC venues${tag ? ' (' + tag + ')' : ''}.csv`;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    toast(`Downloaded ${plural(rows.length, 'venue')} as a CSV file.`);
  };
  ACT.venuetown = town => { closeDrawer(); Object.assign(st.venues, { town, view: 'ma' }); go('venues'); };

  if (!L.sample) {
    document.querySelectorAll('.viewas, .mobile-role').forEach(el => el.remove());
    // The account menu takes the place of the four initials in the top bar.
    const acct = document.createElement('details');
    acct.className = 'acct';
    acct.innerHTML = `<summary aria-label="Your account, ${esc(L.me.name)}"><span id="save-state" role="status">${esc(window.LITC_SYNC.state())}</span><span class="av" aria-hidden="true">${esc(L.me.name.split(' ').map(w => w[0]).join(''))}</span></summary><div class="acct-m"><p>Signed in as <b>${esc(L.me.name)}</b></p><button type="button" data-act="backup">Download a backup</button><a href="login.html#password">Change password</a><button type="button" data-act="signout">Sign out</button></div>`;
    $('.top .avs').replaceWith(acct);
    document.addEventListener('click', ev => { if (acct.open && !ev.target.closest('.acct summary')) acct.open = false; });
    document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && acct.open) { acct.open = false; acct.querySelector('summary').focus(); } });
    Object.assign(st.organizer, L.boards.organizer);
    Object.assign(st.actionboard, L.boards.actionboard);
    // What people did together is stored once per conversation and shown on each person in it.
    const linkActivity = () => {
      L.people.forEach(p => { p.activity = []; });
      companyLog.sort((a, b) => b.date - a.date);
      companyLog.forEach(x => x.people.forEach(id => { if (P[id]) P[id].activity.push(x); }));
      (L.affiliations || []).forEach(o => affiliationNodes.set(o.key, o));
    };
    // Once an event is over and its guest list is in, its shifts become the attendance record.
    const closeShifts = () => {
      const over = L.shifts.filter(r => E[r.event]?.date < NOW && E[r.event].guests.length);
      L.pastRoles = over.map(r => ({ ...r, noShow: r.people.filter(id => !E[r.event].guests.includes(id)) }));
      L.pastShifts = distinct(over.map(r => r.event)).map(event => { const rs = L.pastRoles.filter(r => r.event === event), filled = sum(rs.map(r => r.people.length)); return { event, need: sum(rs.map(r => r.need)), filled, showed: filled - sum(rs.map(r => r.noShow.length)) }; });
    };
    closeShifts();
    const importFirst = importCSV; importCSV = () => { importFirst(); closeShifts(); };
    linkActivity();
    const EDITING = ['form', 'personedit', 'relate', 'assign'];
    window.LITC_SYNC.start({
      boards: { organizer: st.organizer, actionboard: st.actionboard },
      who: id => id === L.me.id ? 'You, in another tab,' : B[id]?.first,
      index() { indexRecords(); linkActivity(); closeShifts(); },
      refresh() { if (!EDITING.includes(drawerType)) { render({ keepScroll: true }); refreshDrawer(); } },
      busy: () => EDITING.includes(drawerType) || !!kbDrag || !!document.activeElement?.closest('#main :is(input:not([type=search]), textarea, select)'),
      notify(msg, action) {
        toast(msg); clearTimeout(toastTimer);
        const el = $('#toast');
        if (action === 'signin') { const a = document.createElement('a'); a.className = 'btn sm'; a.href = 'login.html'; a.target = '_blank'; a.textContent = 'Sign in'; el.append(a); }
        else el.insertAdjacentHTML('beforeend', '<button type="button" class="btn sm" data-act="hidetoast">OK</button>');
      },
    });
  }
  const restore = (r, was) => { for (const k of Object.keys(r)) if (!(k in was)) delete r[k]; Object.assign(r, was); };
  // Status changes on an existing record: data-status="kind|id" on a select.
  const STEPS = {
    deal: { find: id => L.deals.find(x => x.id === id), set(d, v) { d.stage = v; if (v !== 'Asked') d.pledged ||= NOW; else d.pledged = null; d.received = v === 'Received' ? d.received || NOW : null; if (v === 'Asked') d.answerBy ||= add(NOW, 21); return `${d.org} is now ${lc(v)}.`; } },
    call: { find: id => L.calls.find(x => x.id === id), set(c, v) { c.status = v; return `The ${lc(c.tag)} call is now ${lc(v)}.`; } },
    booked: { find: id => L.calls.find(x => x.id === id), set(c, v) { c.booked = Number(v); return `${c.booked} of ${c.need} booked.`; } },
    dir: { find: id => O[id], set(o, v) { o.dir = v; o.listed = v === 'Listed'; o.consentOn = o.listed ? NOW : null; return `${o.name}: ${lc(v)}.`; } },
  };
  document.addEventListener('change', ev => {
    const [kind, id] = (ev.target.dataset?.status || '').split('|'), step = STEPS[kind], r = step && step.find(id); if (!r) return;
    const was = { ...r }, msg = step.set(r, ev.target.value);
    render({ keepScroll: true }); refreshDrawer(); toast(msg, () => restore(r, was));
  });
  const change = (fn, msg, r) => { const was = { ...r }; fn(r); render({ keepScroll: true }); refreshDrawer(); toast(msg, () => restore(r, was)); };
  ACT.tellack = id => { const f = L.tellus.find(x => x.id === id); if (f) change(x => { x.ack = NOW; x.status = 'Acknowledged'; }, 'Marked acknowledged.', f); };
  ACT.tellans = id => { const f = L.tellus.find(x => x.id === id); if (f) change(x => { x.ack ||= NOW; x.ans = NOW; x.status = 'Answered'; }, 'Marked answered.', f); };
  ACT.privdone = id => { const r = L.privacy.find(x => x.id === id); if (r) change(x => { x.status = 'Done'; x.closed = NOW; }, 'Request closed.', r); };
  ACT.votesave = id => {
    const d = L.decisions.find(x => x.id === id), v = ballots[id] || [], yes = v.filter(x => x === 'Yes').length, no = v.filter(x => x === 'No').length; if (!d || yes + no < 4) return;
    change(x => { x.yes = yes; x.no = no; x.on = NOW; x.result = yes === 2 ? 'Talk and revote' : yes >= (x.kind === 'Major' ? 4 : 3) ? 'Carried' : 'Did not carry'; }, 'Vote recorded.', d); delete ballots[id];
  };
  ACT.hidetoast = () => { $('#toast').hidden = true; };
  render();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cur === 'projects') fitTimeline(); });
}
