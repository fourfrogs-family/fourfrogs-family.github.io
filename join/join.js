// Join (First Family Contributions, 15 Dec 2026; brief §1a-DECIDED "Invite, then they set a password"; API contract v1 §1).
// A relative opens https://fourfrogs.family/join/#CODE from their keeper's message, types name, the invited email and a
// password, and is signed in. The code is read from the address and removed from it at once (never sent as a URL, never
// in Referer or history). One answer for every code problem, so the page never reveals whether a code or email exists.
{
const $ = id => document.getElementById(id);
// ?reset=1: the one-time "new sign-in link" a keeper made (contract v1 recovery_link) lands here with the session in
// the fragment; the page takes it, removes it from the address, and asks for a new password.
const RAW = location.hash.slice(1) || '', RESET = /[?&]reset=1/.test(location.search) && /access_token=/.test(RAW);
const HP = RESET ? new URLSearchParams(RAW) : null;
const CODE = RESET ? '' : RAW.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
if (location.hash || location.search) history.replaceState(null, '', location.pathname);
function bigText(on) { document.documentElement.classList.toggle('ff-big', on); $('big').setAttribute('aria-pressed', String(on)); $('big').textContent = on ? 'Normal text' : 'Bigger text'; }
try { bigText(localStorage.getItem('ff-bigger-text') === '1'); } catch { bigText(false); }
$('big').addEventListener('click', () => { const on = !document.documentElement.classList.contains('ff-big'); try { localStorage.setItem('ff-bigger-text', on ? '1' : '0'); } catch {} bigText(on); });
$('showPw').addEventListener('click', () => { const on = $('pw').type === 'password'; $('pw').type = on ? 'text' : 'password'; $('showPw').setAttribute('aria-pressed', String(on)); $('showPw').textContent = on ? 'Hide' : 'Show'; });
const MSG = {
  not_usable: 'That invite didn’t work with this email. Check it’s the email your keeper used. If it still doesn’t work, the link may have been used or stopped: ask your keeper for a new one.',
  weak_password: 'Please choose a different password: at least 10 characters, with letters and numbers, and not a common one.',
  adult_required: 'Please tick “I’m 18 or older”. Younger family members join with a grown-up’s help.',
  rate_limited: 'Too many tries just now. Please wait a few minutes and try again.',
};
const FOCUS = { not_usable: 'email', weak_password: 'pw', adult_required: 'adult' };
function err(t, id) { $('err').textContent = t; $('err').hidden = false; (id ? $(id) : $('err')).focus(); }
$('f').addEventListener('submit', async e => {
  e.preventDefault(); $('err').hidden = true;
  const name = $('name').value.trim(), email = $('email').value.trim().toLowerCase(), password = $('pw').value;
  if (!name) return err('Please type your name.', 'name');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err('Please type your email address, like name@example.com.', 'email');
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return err('Your password needs at least 10 characters, with letters and numbers.', 'pw');
  if (!$('adult').checked) return err(MSG.adult_required, 'adult');
  $('go').disabled = true; $('busy').textContent = 'Joining…';
  const r = await FFF.fn('invite-signup', { code: CODE, email, password, name, adult: true });
  $('go').disabled = false; $('busy').textContent = '';
  if (!r.ok || !r.data.access_token) { const c = r.data.error; return err(MSG[c] || 'Couldn’t reach the archive. Check your connection and try again.', FOCUS[c]); }
  const sb = FFF.setStay($('stay').checked);
  const { error } = await sb.auth.setSession({ access_token: r.data.access_token, refresh_token: r.data.refresh_token });
  if (error) return err('You joined, but signing in didn’t finish. Go to Sign in and use your email and new password.');
  $('pw').value = ''; $('busy').textContent = `Welcome! Opening ${r.data.archive?.name ? 'the ' + r.data.archive.name + ' archive' : 'your archive'}…`;
  location.replace('/add/');
});
async function reset() {
  document.querySelector('h1').textContent = 'Choose a new password';
  for (const id of ['name', 'email', 'adult']) { const el = $(id); (el.closest('label.chk') || el).hidden = true; const l = document.querySelector(`label[for=${id}]`); if (l) l.hidden = true; }
  $('go').textContent = 'Save and start adding';
  const sb = FFF.setStay(true);
  const { error } = await sb.auth.setSession({ access_token: HP.get('access_token'), refresh_token: HP.get('refresh_token') || '' });
  if (error) { $('nolink').hidden = false; $('nolink').querySelector('h2').textContent = 'This sign-in link has stopped working'; $('nolink').querySelector('p').textContent = 'Each link works once and not for long. Ask your keeper to make a new one.'; return; }
  $('f').hidden = false; $('pw').focus();
  $('f').addEventListener('submit', async e => {
    e.preventDefault(); e.stopImmediatePropagation(); $('err').hidden = true; const password = $('pw').value;
    if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) return err('Your password needs at least 10 characters, with letters and numbers.', 'pw');
    const { error } = await FFF.sb.auth.updateUser({ password });
    if (error) return err(MSG.weak_password, 'pw');
    $('pw').value = ''; $('busy').textContent = 'Saved. Opening Add something…'; location.replace('/add/');
  }, { capture: true });
}
(async () => {
  if (RESET) { reset(); return; }
  const w = await FFF.where();
  if (w !== 'signin') { $('already').hidden = false; return; }
  if (CODE.length < 6) { $('nolink').hidden = false; return; }
  $('f').hidden = false; $('name').focus();
})();
}
