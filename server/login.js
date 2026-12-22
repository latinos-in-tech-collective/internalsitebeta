'use strict';
const $ = id => document.getElementById(id);
let first = false, min = 12;
const showError = t => { $('err').textContent = t; $('err').hidden = !t; };

fetch('/api/members').then(r => r.json()).then(d => {
  min = d.min;
  for (const m of d.members) $('user').add(new Option(m.name, m.id));
  try { const last = localStorage.getItem('litc-user'); if (last) $('user').value = last; } catch { /* storage can be off */ }
  $('alt').hidden = !d.setup;
}).catch(() => showError('The workspace is not answering. Try again in a minute.'));

$('alt').addEventListener('click', () => {
  first = !first; showError('');
  $('title').textContent = first ? 'Set your password' : 'Sign in';
  $('intro').textContent = first ? `Use the setup code from whoever runs the workspace, and choose a password of at least ${min} characters.` : 'The Latinos in Tech Collective workspace is for the E-Board.';
  $('code-l').hidden = !first; $('code').required = first;
  $('password').autocomplete = first ? 'new-password' : 'current-password';
  $('go').textContent = first ? 'Set password and sign in' : 'Sign in';
  $('alt').textContent = first ? 'I already have a password' : 'First time here? Set your password';
});

$('form').addEventListener('submit', async ev => {
  ev.preventDefault(); showError(''); $('go').disabled = true;
  try {
    const r = await fetch(first ? '/api/setup' : '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: $('user').value, password: $('password').value, code: $('code').value }) });
    if (!r.ok) return showError((await r.json()).error);
    try { localStorage.setItem('litc-user', $('user').value); } catch { /* storage can be off */ }
    location.replace('/');
  } catch { showError('The workspace is not answering. Check your connection and try again.'); } finally { $('go').disabled = false; }
});
