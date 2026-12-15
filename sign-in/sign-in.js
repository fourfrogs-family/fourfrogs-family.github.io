{
const $ = id => document.getElementById(id);
const say = (el, t, k) => { const m = $(el); m.textContent = t; m.className = 'msg ' + (k || 'good'); m.hidden = !t; };
const show = id => ['signin', 'newpw', 'mfa'].forEach(s => $(s).hidden = s !== id);
// back where the visitor started: the account page, or a card route (/hiam/, /georgeson/, /clint/ + starting view), never anywhere else
const next = (() => { const n = new URLSearchParams(location.search).get('next') || ''; return /^\/account\/(#[\w\-\/%]*)?$/.test(n) || /^\/(hiam|georgeson|clint)\/(#[a-z]+)?$/.test(n) ? n : '/account/'; })();
$('stay').checked = FFF.stay();
$('showPw').addEventListener('click', () => { const i = $('pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('showPw').textContent = on ? 'Hide' : 'Show'; $('showPw').setAttribute('aria-pressed', on); });
$('pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('email').value.trim().toLowerCase(), password = $('pw').value;
  if (!email || !password) { say('msg', 'Please type your email and password.', 'bad'); return; }
  const sb = FFF.setStay($('stay').checked); say('msg', 'Checking…');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  $('pw').value = '';
  if (error) { say('msg', 'That email and password didn’t match.', 'bad'); return; }
  say('msg', ''); route();
});
$('npForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('np1').value, b = $('np2').value;
  if (a.length < 10) { say('npMsg', 'Please use at least 10 characters.', 'bad'); return; }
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
$('mfaOut').addEventListener('click', async () => { await FFF.signOut(); location.replace('/sign-in/'); });
FFF.sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') FFF.signOut().then(() => location.replace('/sign-in/')); });
async function route() {
  const w = await FFF.where();
  if (w === 'admin') { $('busy').hidden = false; location.replace('/admin/'); return; }
  if (w === 'account') { $('busy').hidden = false; location.replace(next); return; }
  show(w); const f = { signin: 'email', newpw: 'np1', mfa: 'code' }[w]; if (f && w !== 'signin') $(f).focus();
}
route();
}
