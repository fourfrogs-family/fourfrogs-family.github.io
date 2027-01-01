{
const $ = id => document.getElementById(id);
const say = (el, t, k) => { const m = $(el); m.textContent = t; m.className = 'msg ' + (k || 'good'); m.hidden = !t; };
const show = id => ['signin', 'newpw', 'mfa'].forEach(s => $(s).hidden = s !== id);
// where to go after signing in: back to the page the person came from (15 Dec 2026, account menu directive). Only a path on
// this site: one leading slash, never two, no scheme, no backslash, plain characters only; anything else goes to /account/.
const next = (() => { const n = new URLSearchParams(location.search).get('next') || ''; return n.length < 400 && /^\/(?![\/\\])[\w\-.\/%?=&#~]*$/.test(n) && !/^\/sign-in\//.test(n) ? n : '/account/'; })();
{ const n = encodeURIComponent(next); const c = document.getElementById('create'); if (c) c.href = '/create-account/?next=' + n; }
// The admin page someone opened before signing in (Council fix 7, 31 Dec 2026). The admin keeps it in this tab only, so no record
// number goes into a web address. Read once, 30 minutes at most, plain page or record only, always under /admin/; the admin
// checks the person again before it shows anything.
const adminPage = () => { let h = ''; try { const v = JSON.parse(sessionStorage.getItem('fff-admin-next') || 'null'); const age = v ? Date.now() - v.t : -1;
  if (v && age >= 0 && age < 18e5 && typeof v.h === 'string' && /^[a-z]+(\/[\w-]{1,60}){0,2}$/i.test(v.h)) h = '#' + v.h; } catch {} dropAdminPage(); return '/admin/' + h; };
const dropAdminPage = () => { try { sessionStorage.removeItem('fff-admin-next'); } catch {} };
// back from the "confirm your email" link (create-account): the address may carry one-time tokens; remove them at once
// (never kept in history or Referer). The person then signs in with their email and password.
const CONFIRMED = /[?&]confirmed=1/.test(location.search);
if (location.hash || CONFIRMED) history.replaceState(null, '', location.pathname + (next !== '/account/' ? '?next=' + encodeURIComponent(next) : ''));
if (CONFIRMED) { const m = document.getElementById('msg'); m.textContent = 'Your email is confirmed. Please sign in.'; m.className = 'msg good'; m.hidden = false; }
$('stay').checked = FFF.stay();
$('showPw').addEventListener('click', () => { const i = $('pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('showPw').textContent = on ? 'Hide' : 'Show'; $('showPw').setAttribute('aria-pressed', on); });
$('pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('email').value.trim().toLowerCase(), password = $('pw').value;
  if (!email || !password) { say('msg', 'Please type your email and password.', 'bad'); return; }
  const sb = FFF.setStay($('stay').checked); say('msg', 'Checking…');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  $('pw').value = '';
  if (error) {
    // one answer for every reason, so the page never says whether an account exists or is waiting to be confirmed
    if (error.status === 429) { say('msg', 'Too many tries just now. Please wait a few minutes and try again.', 'bad'); return; }
    if (!error.status || error.status >= 500) { say('msg', 'We couldn’t reach the sign-in service. Check your connection and try again.', 'bad'); return; }
    say('msg', 'We couldn’t sign you in. Check your email and password. If you just made your account, open the link in the confirmation email first.', 'bad');
    $('againS').textContent = ''; $('again').hidden = false; return;
  }
  say('msg', ''); $('again').hidden = true; route();
});
$('againGo').addEventListener('click', async () => {
  const email = $('email').value.trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('againS').textContent = 'Please type your email address above first.'; $('email').focus(); return; }
  $('againGo').disabled = true; $('againS').textContent = 'Asking for a new link…';
  let error; try { ({ error } = await FFF.sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin + '/sign-in/?confirmed=1' + (next !== '/account/' ? '&next=' + encodeURIComponent(next) : '') } })); } catch { error = {}; }
  $('againGo').disabled = false;
  $('againS').textContent = error && error.status === 429 ? 'Please wait a few minutes before asking for another link.'
    : error && (!error.status || error.status >= 500) ? 'We couldn’t ask for a new link. Check your connection and try again.'
    : 'If that email has an account waiting to be confirmed, a new link is on its way. Check your inbox and spam folder, and use the newest one.';
});
$('npForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('np1').value, b = $('np2').value;
  if (a.length < 10 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) { say('npMsg', 'Please use at least 10 characters, with letters and numbers.', 'bad'); return; }
  if (a !== b) { say('npMsg', 'The two passwords don’t match.', 'bad'); return; }
  const { error } = await FFF.sb.auth.updateUser({ password: a, data: { temp_password: false } });
  $('np1').value = $('np2').value = '';
  if (error) { say('npMsg', 'That didn’t save. Please try a different password.', 'bad'); return; }
  route();
});
$('mfaForm').addEventListener('submit', async e => {
  e.preventDefault();
  const code = $('code').value.replace(/\D/g, '').slice(0, 6);
  if (code.length !== 6) { say('mfaMsg', 'Please type the 6 digits.', 'bad'); return; }
  const { data } = await FFF.sb.auth.mfa.listFactors();
  const f = (data?.totp || []).find(x => x.status === 'verified');
  const tryIt = () => f ? FFF.sb.auth.mfa.challengeAndVerify({ factorId: f.id, code }) : Promise.resolve({ error: 1 });
  let { error } = await tryIt();
  // a network switch (Wi-Fi to mobile) between the challenge and the check: ask again once with the same code
  if (error && error.code === 'mfa_ip_address_mismatch') ({ error } = await tryIt());
  $('code').value = '';
  if (error && error.code === 'mfa_ip_address_mismatch') { say('mfaMsg', 'Your connection changed. Please type a fresh code.', 'bad'); $('code').focus(); return; }
  if (error) { say('mfaMsg', 'That code didn’t work. Wait for a new one and try again.', 'bad'); $('code').focus(); return; }
  route();
});
$('mfaOut').addEventListener('click', async () => { dropAdminPage(); await FFF.signOut(); location.replace('/sign-in/'); });
FFF.sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') FFF.signOut().then(() => location.replace('/sign-in/')); });
async function route() {
  const w = await FFF.where();
  if (w === 'admin') { $('busy').hidden = false; location.replace(adminPage()); return; }
  if (w === 'account') { $('busy').hidden = false; dropAdminPage();
    // Terms of Use still to agree to: My account asks, then sends the person on to where they were going
    const ask = !/^\/account\//.test(next) && FFF.terms && await FFF.terms();
    location.replace(ask ? '/account/?from=' + encodeURIComponent(next) + '#agree' : next); return; }
  show(w); const f = { signin: 'email', newpw: 'np1', mfa: 'code' }[w]; if (f && w !== 'signin') $(f).focus();
}
route();
}
{
  const get = id => document.getElementById(id);
  const form = get('recoverForm'), input = get('recoverEmail'), send = get('recoverSend');
  get('recoverBox').addEventListener('toggle', () => {
    if (!get('recoverBox').open) return;
    if (!input.value) input.value = get('email').value.trim();
    input.focus();
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (send.disabled) return;
    const email = input.value.trim().toLowerCase(), status = get('recoverStatus');
    if (!email || !input.validity.valid) {
      status.textContent = 'Enter the email you use to sign in.';
      input.focus();
      return;
    }
    send.disabled = true;
    status.textContent = 'Requesting your link…';
    try {
      const { error } = await FFF.sb.auth.resetPasswordForEmail(email, {
        redirectTo: location.origin + '/join/?reset=1'
      });
      if (error && (error.status === 429 || error.code === 'over_email_send_rate_limit')) {
        status.textContent = 'Please wait a few minutes before requesting another link.';
      } else if (error && (!error.status || error.status >= 500)) {
        status.textContent = 'We couldn’t send the link. Please try again or email ribbit@fourfrogs.family.';
      } else {
        status.textContent = 'If there’s an account for that email, we’ll send a link. Check your inbox and spam folder. Use the newest link.';
      }
    } catch {
      status.textContent = 'Check your connection and try again.';
    } finally {
      send.disabled = false;
    }
  });
}
