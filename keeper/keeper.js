{
const SB_URL = 'https://nxxbizvubhudwqahkgbg.supabase.co';
const SB_KEY = 'sb_publishable__l5J_qsoTzeSNX6CfrCviA_U_4ZDwq8'; // publishable: public by design; database rules decide access (0029, tests 020)
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
const safeImg = u => /^img\/[\w.\-]+\.jpg$/.test(u || '') ? '/keeper/' + u : '';
const safeStore = st => { try { st.setItem('_t','1'); st.removeItem('_t'); return st; } catch { return undefined; } };
const KEY = 'fff-signin'; // one sign-in for every real-database page on fourfrogs.family (keeper desk, admin)
const ADMIN = '/admin/';
let STAY = false; try { STAY = localStorage.getItem('fff-signin-stay') === '1'; } catch {}
$('stay').checked = STAY;
const makeClient = stay => { const storage = safeStore(stay ? localStorage : sessionStorage);
  return supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: !!storage, storage, autoRefreshToken: true, storageKey: KEY, detectSessionInUrl: false } }); };
let sb = makeClient(STAY);
let ARCH = null, SET = null, PICKS = {}, NOTES = [], ALLPICKS = [], busy = false;
const show = id => ['signin','newpw','mfa','enrol','nodesk','desk'].forEach(s => $(s).hidden = s !== id);
const say = (el, t, k) => { const m = $(el); m.textContent = t; m.className = 'msg ' + (k || 'good'); m.hidden = !t; };
const fmt = t => { try { return new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };

$('showPw').addEventListener('click', () => { const i = $('pw'), on = i.type === 'password'; i.type = on ? 'text' : 'password'; $('showPw').textContent = on ? 'Hide' : 'Show'; $('showPw').setAttribute('aria-pressed', on); });
$('pwForm').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('email').value.trim().toLowerCase(), password = $('pw').value;
  if (!email || !password) { say('msg', 'Please type your email and password.', 'bad'); return; }
  STAY = $('stay').checked; try { localStorage.setItem('fff-signin-stay', STAY ? '1' : '0'); } catch {}
  sb = makeClient(STAY); say('msg', 'Checking…');
  const { error } = await sb.auth.signInWithPassword({ email, password });
  $('pw').value = '';
  if (error) { say('msg', 'That email and password didn’t match.', 'bad'); return; }
  say('msg', ''); await route();
});
$('npForm').addEventListener('submit', async e => {
  e.preventDefault();
  const a = $('np1').value, b = $('np2').value;
  if (a.length < 10) { say('npMsg', 'Please use at least 10 characters.', 'bad'); return; }
  if (a !== b) { say('npMsg', 'The two passwords don’t match.', 'bad'); return; }
  const { error } = await sb.auth.updateUser({ password: a, data: { temp_password: false } });
  $('np1').value = $('np2').value = '';
  if (error) { say('npMsg', 'That didn’t save. Please try a different password, or ask Halley.', 'bad'); return; }
  await route();
});
$('signout').addEventListener('click', async () => {
  try { await sb.auth.signOut({ scope: 'local' }); } catch {}
  try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch {}
  location.replace('/keeper/'); // reload: nothing from the desk stays on the page
});
sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') sb.auth.signOut({ scope: 'local' }).then(() => location.replace('/keeper/')); });

const codeOf = id => $(id).value.replace(/\D/g, '').slice(0, 6);
$('mfaForm').addEventListener('submit', async e => {
  e.preventDefault();
  const code = codeOf('code'); if (code.length !== 6) { say('mfaMsg', 'Please type the 6 digits.', 'bad'); return; }
  const { data } = await sb.auth.mfa.listFactors();
  const f = (data?.totp || []).find(x => x.status === 'verified');
  if (!f) { show('enrol'); return; }
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: f.id, code });
  $('code').value = '';
  if (error) { say('mfaMsg', 'That code didn’t work. Wait for a new one and try again.', 'bad'); return; }
  say('mfaMsg', ''); await route();
});
let ENROL = null;
async function startEnrol() {
  show('enrol'); say('enMsg', 'Getting your code…');
  const { data: fl } = await sb.auth.mfa.listFactors();
  for (const f of (fl?.all || []).filter(x => x.factor_type === 'totp' && x.status !== 'verified')) { try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch {} }
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Four Frogs Family ' + new Date().toISOString().slice(0, 10) });
  if (error || !data) { say('enMsg', 'That didn’t start. Please reload and try again, or ask Halley.', 'bad'); return; }
  ENROL = data.id;
  const qr = String(data.totp?.qr_code || ''); $('qr').src = /^data:image\/svg\+xml/.test(qr) ? qr : '';
  $('secret').textContent = data.totp?.secret || ''; say('enMsg', ''); $('ecode').focus();
}
$('enrolBtn').addEventListener('click', startEnrol);
$('enForm').addEventListener('submit', async e => {
  e.preventDefault();
  const code = codeOf('ecode'); if (!ENROL || code.length !== 6) { say('enMsg', 'Please type the 6 digits.', 'bad'); return; }
  const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: ENROL, code });
  $('ecode').value = '';
  if (error) { say('enMsg', 'That code didn’t work. Wait for a new one and try again.', 'bad'); return; }
  ENROL = null; $('qr').removeAttribute('src'); $('secret').textContent = ''; await route();
});

async function route() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) { $('who').textContent = ''; $('signout').hidden = true; show('signin'); return; }
  $('who').textContent = 'Signed in as ' + session.user.email; $('signout').hidden = false;
  if (session.user.user_metadata?.temp_password === true) { show('newpw'); $('np1').focus(); return; }
  // 2-step: anyone who has turned it on must give a code before any page opens
  const { data: lv } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
  if (lv && lv.nextLevel === 'aal2' && lv.currentLevel !== 'aal2') { show('mfa'); $('code').focus(); return; }
  // team: the database only shows Desk offices to the founder at aal2 (0021 is_founder_desk); the page just follows it
  if (lv && lv.currentLevel === 'aal2') {
    const { data: offs } = await sb.from('desk_office').select('id').limit(1);
    if (offs && offs.length) { location.replace(ADMIN); return; }
  }
  const { data: arcs, error } = await sb.from('archive').select('id, code, name');
  if (error) { show('desk'); say('dmsg', 'Your desk didn’t load. Please reload the page.', 'bad'); return; }
  let picks = { sets: [] };
  try { picks = await (await fetch('/keeper/picks.json', { cache: 'no-store' })).json(); } catch {}
  // keeper = own active owner/editor membership (the database enforces the same rule: 0029 is_keeper)
  const { data: mem } = await sb.from('archive_membership').select('archive_id, role, status, expires_at, ended_at').eq('user_id', session.user.id);
  const keep = new Set((mem || []).filter(m => m.status === 'active' && !m.ended_at && ['owner', 'editor'].includes(m.role) && (!m.expires_at || new Date(m.expires_at) > new Date())).map(m => m.archive_id));
  for (const a of (arcs || []).filter(a => keep.has(a.id))) {
    const s = (picks.sets || []).find(x => x.archive === a.code);
    if (!s) continue;
    ARCH = a; SET = s; break;
  }
  if (!ARCH) { show('nodesk'); return; }
  $('deskTitle').textContent = ARCH.name;
  await load(); show('desk');
}
async function load() {
  const [p, n] = await Promise.all([
    sb.from('keeper_pick').select('set_id, slot, choice, note, created_at').eq('archive_id', ARCH.id).order('created_at', { ascending: false }),
    sb.from('keeper_note').select('body, created_at').eq('archive_id', ARCH.id).order('created_at', { ascending: false })]);
  if (p.error || n.error) { say('dmsg', 'Your saved choices didn’t load. Please reload the page.', 'bad'); }
  ALLPICKS = p.data || []; PICKS = {};
  for (const r of ALLPICKS) if (r.set_id === SET.set && !PICKS[r.slot]) PICKS[r.slot] = r;
  NOTES = n.data || [];
  render();
}
function credit(c) { const s = safeUrl(c.source); return `<small>${c.credit ? esc(c.credit) + ' · ' : ''}${esc(c.licence)}${s ? ` · <a href="${esc(s)}" target="_blank" rel="noopener noreferrer">source</a>` : ''}</small>`; }
function noteBox(sl) { return `<details><summary>Add a note about this picture</summary><label for="n-${esc(sl.id)}">Note</label><textarea id="n-${esc(sl.id)}" data-note="${esc(sl.id)}" rows="2" maxlength="2000"></textarea></details>`; }
function render() {
  const dis = busy ? ' disabled' : '';
  $('ask').innerHTML = SET.slots.filter(s => s.kind === 'ask').map(sl => { const p = PICKS[sl.id];
    const st = p ? (p.choice === 'none' ? 'You said none of these' : 'You picked: ' + ((sl.cands.find(c => c.id === p.choice) || {}).title || '')) + ' · ' + fmt(p.created_at) : '';
    return `<article class="card" id="s-${esc(sl.id)}"><h3>${esc(sl.label)}</h3><p class="meta">${esc(sl.context)}</p><div class="cands">${sl.cands.map(c => { const on = p && p.choice === c.id;
      return `<div class="cand${on ? ' on' : ''}"><img src="${esc(safeImg(c.img))}" alt="${esc(c.title)}" loading="lazy"><b>${esc(c.title)}</b><small>${esc(c.note)}</small>${credit(c)}<button type="button" data-s="${esc(sl.id)}" data-c="${esc(c.id)}" aria-pressed="${on}"${dis}>${on ? '✓ Chosen' : 'Use this'}</button></div>`; }).join('')}</div>
      <div class="row"><button type="button" class="ghost" data-s="${esc(sl.id)}" data-c="none" aria-pressed="${!!p && p.choice === 'none'}"${dis}>None of these</button><span class="ok" role="status">${esc(st)}</span></div>${noteBox(sl)}</article>`; }).join('');
  $('pre').innerHTML = SET.slots.filter(s => s.kind === 'pre').map(sl => { const c = sl.cands[0], p = PICKS[sl.id];
    const st = p ? (p.choice === 'keep' ? 'Kept' : 'You said no; we’ll look again') : '';
    return `<article class="card pre" id="s-${esc(sl.id)}"><img src="${esc(safeImg(c.img))}" alt="${esc(c.title)}" loading="lazy"><div><h3>${esc(sl.label)}</h3><div class="meta">${esc(c.title)}</div>${credit(c)}
      <div class="row"><button type="button" data-s="${esc(sl.id)}" data-c="keep" aria-pressed="${!!p && p.choice === 'keep'}"${dis}>${p && p.choice === 'keep' ? '✓ Kept' : 'Keep'}</button><button type="button" class="ghost" data-s="${esc(sl.id)}" data-c="drop" aria-pressed="${!!p && p.choice === 'drop'}"${dis}>${p && p.choice === 'drop' ? '✓ Not this one' : 'Not this one'}</button><span class="ok" role="status">${esc(st)}</span></div>${noteBox(sl)}</div></article>`; }).join('');
  $('notes').innerHTML = NOTES.map(n => `<li><span class="meta">${esc(fmt(n.created_at))}</span> ${esc(n.body)}</li>`).join('');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-s]'); if (!b || busy || !ARCH) return;
  const slot = b.dataset.s, choice = b.dataset.c;
  const ta = document.querySelector(`textarea[data-note="${CSS.escape(slot)}"]`);
  const note = ta && ta.value.trim() ? ta.value.trim().slice(0, 2000) : null;
  busy = true; render();
  const { error } = await sb.from('keeper_pick').insert({ archive_id: ARCH.id, set_id: SET.set, slot, choice, note });
  busy = false;
  if (error) { say('dmsg', 'That didn’t save. Please try again in a moment.', 'bad'); render(); return; }
  say('dmsg', ''); await load();
  const f = document.querySelector(`#s-${CSS.escape(slot)} button[data-c="${CSS.escape(choice)}"]`); f && f.focus();
});
$('send').addEventListener('click', async () => {
  const t = $('nt').value.trim(); if (!t || !ARCH) return;
  $('send').disabled = true;
  const { error } = await sb.from('keeper_note').insert({ archive_id: ARCH.id, body: t.slice(0, 4000) });
  $('send').disabled = false;
  if (error) { $('ns').textContent = 'That didn’t send. Please try again.'; return; }
  $('nt').value = ''; $('ns').textContent = 'Sent. Thank you!'; await load();
});
$('dl').addEventListener('click', () => {
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }; // no spreadsheet formulas
  const rows = [['kind', 'when', 'picture', 'choice', 'text']].concat(
    ALLPICKS.map(r => ['picture choice', r.created_at, r.slot, r.choice, r.note || '']),
    NOTES.map(n => ['note', n.created_at, '', '', n.body]));
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-keeper-desk.csv'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
route();
}
