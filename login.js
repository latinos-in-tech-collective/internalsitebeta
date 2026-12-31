'use strict';
// Sign in, or change your password at login.html#password.
(async () => {
  const $ = id => document.getElementById(id), { url, key } = window.LITC_CONFIG.supabase;
  const showError = t => { $('err').textContent = t; $('err').hidden = !t; };
  if (!url || !key) { $('form').hidden = true; $('back').hidden = false; $('intro').textContent = 'The workspace is running on dummy data, so there is nothing to sign in to yet.'; return; }
  const sb = window.supabase.createClient(url, key);
  const why = e => e.code === 'invalid_credentials' ? 'That email and password do not match.'
    : e.status === 429 ? 'Too many tries. Wait a few minutes, then try again.'
    : e.code === 'weak_password' || e.code === 'same_password' ? e.message
    : e.code === 'email_not_confirmed' ? 'This account is not confirmed yet. Confirm it in Supabase, under Authentication, Users.'
    : e.code === 'email_provider_disabled' ? 'Email sign-in is turned off in Supabase. Turn the Email provider back on, under Authentication.'
    : e.code || (e.status >= 400 && e.status < 500) ? `Supabase refused the sign-in: ${e.message}`
    : 'Sign-in is not answering. Check your connection and try again.';

  const change = location.hash === '#password'; 
  if (change) {
    const { data } = await sb.auth.getSession();
    if (!data.session) { location.replace('login.html'); return; }
    $('title').textContent = 'Change your password'; $('intro').textContent = 'Use at least 12 characters. A few unrelated words work well.';
    $('email').value = data.session.user.email; $('email').readOnly = true; $('pw-t').textContent = 'Current password';
    $('new-l').hidden = false; $('new').required = true; $('go').textContent = 'Change password'; $('back').hidden = false;
  }
  $('form').addEventListener('submit', async ev => {
    ev.preventDefault(); showError(''); $('go').disabled = true;
    try {
      const { error } = await sb.auth.signInWithPassword({ email: $('email').value.trim(), password: $('password').value });
      if (error) return showError(why(error));
      if (change) {
        const r = await sb.auth.updateUser({ password: $('new').value, current_password: $('password').value });
        if (r.error) return showError(why(r.error));
        $('form').hidden = true; $('intro').textContent = 'Your password is changed.'; return;
      }
      location.replace('./');
    } catch { showError(why({})); } finally { $('go').disabled = false; }
  });
})();
