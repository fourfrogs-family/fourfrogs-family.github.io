// Create an account (Founder directive "Account menu and account management", 15 Dec 2026).
// OPEN = false keeps public sign-ups off (founder pick 14 Dec 2026: invite, then the relative sets a password). The page
// then shows the real ways in: an invite link, a family word, asking a keeper, the example family, starting a Wheel.
// OPEN = true needs the founder's go AND the real database's Auth settings (sign-ups on, email confirmation on, a real
// mail sender): Supabase then emails a confirmation link. The new account opens nothing: archive access only ever comes
// from a keeper (membership) or an invitation (use_code / invite-signup).
{
const OPEN = true;   // founder pick 15 Dec 2026, 12:23 pm PT: "Yes, open sign-ups with email check"
const $ = id => document.getElementById(id);
const ok = n => n && n.length < 400 && /^\/(?![\/\\])[\w\-.\/%?=&#~]*$/.test(n) && !/^\/(sign-in|create-account)\//.test(n);
const NEXT = (() => { const n = new URLSearchParams(location.search).get('next'); return ok(n) ? n : ''; })();
if (location.search) history.replaceState(null, '', location.pathname);
if (NEXT) { $('backLink').href = NEXT; $('backLink').hidden = false; for (const id of ['signIn', 'signIn2']) $(id).href = '/sign-in/?next=' + encodeURIComponent(NEXT); }
$('askJoin').href = 'mailto:ribbit@fourfrogs.family?subject=' + encodeURIComponent('Please let me join a family Wheel') + '&body=' + encodeURIComponent('Family name or keeper:\nHow I am related:\n');
(async () => {
  const w = await FFF.where();
  if (w !== 'signin') { location.replace(NEXT || '/account/'); return; }
  if (!OPEN) return;
  $('invite').hidden = true; $('f').hidden = false;
  $('showPw').addEventListener('click', () => { const on = $('pw').type === 'password'; $('pw').type = on ? 'text' : 'password'; $('showPw').setAttribute('aria-pressed', String(on)); $('showPw').textContent = on ? 'Hide' : 'Show'; });
  const err = (t, id) => { $('err').textContent = t; $('err').hidden = false; (id ? $(id) : $('err')).focus(); };
  $('f').addEventListener('submit', async e => {
    e.preventDefault(); $('err').hidden = true;
    const name = $('name').value.trim(), email = $('email').value.trim().toLowerCase(), password = $('pw').value;
    if (!name) return err('Please type your name.', 'name');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('Please type your email address, like name@example.com.', 'email');
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return err('Your password needs at least 10 characters, with letters and numbers.', 'pw');
    if (!$('adult').checked) return err('Please tick “I’m 18 or older”. Younger family members join with a grown-up’s help.', 'adult');
    $('go').disabled = true;
    const { error } = await FFF.sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: location.origin + '/sign-in/?confirmed=1' + (NEXT ? '&next=' + encodeURIComponent(NEXT) : '') } });
    $('go').disabled = false; $('pw').value = '';
    // the same answer whether or not the email already has an account (no enumeration)
    // sign-ups still switched off in the database's Auth settings: show the other ways in instead of a dead end
    if (error && (error.code === 'signup_disabled' || /signups? not allowed/i.test(error.message || ''))) { $('f').hidden = true; $('invite').hidden = false; return; }
    if (error && !/registered|exists/i.test(error.message || '')) return err('That didn’t work just now. Please try again in a few minutes.');
    $('f').hidden = true; $('sentTo').textContent = email; $('sent').hidden = false;
  });
})();
}
