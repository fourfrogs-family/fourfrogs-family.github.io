// Account & Archives (Council remap, 14 Dec 2026): one identity, the person's own grants shown side by side,
// each archive's tools only where the database already grants them. No new authority: every read and write
// goes through existing rules (0029 keeper desk, archive RLS). Preview stage: /keeper/ stays until the founder switches.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
const safeImg = u => /^img\/[\w.\-]+\.jpg$/.test(u || '') ? '/keeper/' + u : '';
const fmt = t => { try { return new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
const ROLE = { owner: 'Keeper', editor: 'Editor', contributor: 'Contributor', viewer: 'Viewer', member: 'Member' };
const SITE = { HLA: '/harris-ledford-archive/' }; // archive code -> its family pages on this site
const KEEPS = new Set(['owner', 'editor']); // same rule as 0029 private.is_keeper
let NEWF = {}; // archive id -> batches from family not yet opened (Frog Pond)
let sb = FFF.sb, USER = null, AAL = null, FACTORS = [], ARCS = [], SETS = [], PICKS = {}, NOTES = {}, busy = false, lastList = null;

// ---------- data ----------
async function load() {
  const [{ data: arcs }, { data: mem }, picksFile, lv, fl] = await Promise.all([
    sb.from('archive').select('id, code, name'),
    sb.from('archive_membership').select('archive_id, role, status, expires_at, ended_at').eq('user_id', USER.id),
    fetch('/keeper/picks.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ sets: [] })),
    sb.auth.mfa.getAuthenticatorAssuranceLevel(), sb.auth.mfa.listFactors()]);
  AAL = lv.data; FACTORS = (fl.data?.totp || []).filter(f => f.status === 'verified');
  const live = m => m.status === 'active' && !m.ended_at && (!m.expires_at || new Date(m.expires_at) > new Date());
  ARCS = (arcs || []).map(a => { const m = (mem || []).find(x => x.archive_id === a.id && live(x)); return m ? { ...a, role: m.role, keeper: KEEPS.has(m.role) } : null; }).filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
  SETS = (picksFile.sets || []);
  PICKS = {}; NOTES = {};
  await Promise.all(ARCS.filter(a => a.keeper).map(async a => {
    const [p, n] = await Promise.all([
      sb.from('keeper_pick').select('set_id, slot, choice, note, status, created_at').eq('archive_id', a.id).order('created_at', { ascending: false }),
      sb.from('keeper_note').select('body, created_at').eq('archive_id', a.id).order('created_at', { ascending: false })]);
    PICKS[a.id] = p.data || []; NOTES[a.id] = n.data || [];
  }));
  NEWF = {}; if (window.FFPond) await Promise.all(ARCS.filter(a => a.keeper).map(async a => { try { NEWF[a.id] = await FFPond.newCount(a); } catch { NEWF[a.id] = 0; } }));
  if (AAL && AAL.currentLevel === 'aal2') { const { data } = await sb.from('desk_office').select('id').limit(1); $('adminLink').hidden = !(data && data.length); }
}
const setOf = a => SETS.find(s => s.archive === a.code);
const latest = (a, slot) => (PICKS[a.id] || []).find(r => r.set_id === setOf(a)?.set && r.slot === slot);
function reviews(a) { const s = setOf(a); if (!s || !a.keeper) return [];
  return s.slots.map(sl => ({ sl, p: latest(a, sl.id) })); }
const waiting = a => reviews(a).filter(r => !r.p).length;
const choiceText = (sl, p) => { if (!p) return ''; if (p.choice === 'none' || p.choice === 'drop') return 'None of these';
  const c = p.choice === 'keep' ? sl.cands[0] : sl.cands.find(c => c.id === p.choice); return c ? c.title : p.choice; };
function chip(p) {
  if (!p) return '<span class="s att">Waiting for you</span>';
  if (p.status === 'picked') return '<span class="s hi">With the team</span>';
  return '<span class="s ok">Saved</span>';
}

// ---------- shell ----------
let cur = 'home', ARC = null;
const navLink = (h, label, n) => `<a href="#${h}"${('#' + h) === '#' + curHash() ? ' aria-current="page"' : ''}><span>${esc(label)}</span>${n ? `<span class="n" aria-label="${n} waiting">${n}</span>` : ''}</a>`;
function curHash() { const h = decodeURIComponent(location.hash.slice(1) || 'home'); const m = h.match(/^a\/([A-Z0-9]+)\/(reviews|pond|family)/); return m ? `a/${m[1]}/${m[2]}` : h; }
function rail() {
  const a = ARC;
  const open = $('rail').classList.contains('open'), here = $('rail').dataset.here || 'Home';
  $('rail').innerHTML = `<button type="button" class="q" id="menuBtn" aria-expanded="${open}" aria-controls="rail"><span>Menu · ${esc(here)}</span><span aria-hidden="true">${open ? '▴' : '▾'}</span></button><h3>Your account</h3>` + navLink('home', 'Home') + navLink('archives', 'My archives') + navLink('profile', 'Profile & security') + navLink('help', 'Help & privacy')
    + (a ? `<h3>${esc(a.name)}</h3>` + (a.keeper ? navLink(`a/${a.code}/pond`, 'New from family', NEWF[a.id]) + navLink(`a/${a.code}/reviews`, 'Reviews & approvals', waiting(a)) + navLink(`a/${a.code}/family`, 'Family who can add') : '')
      + (SITE[a.code] ? `<a href="${SITE[a.code]}"><span>Open the family archive</span></a>` : '') : '');
}
function scope() {
  $('scope').innerHTML = `<option value="">Your account</option>` + ARCS.map(a => `<option value="${esc(a.code)}"${ARC && ARC.code === a.code ? ' selected' : ''}>${esc(a.name)} · ${esc(ROLE[a.role] || a.role)}</option>`).join('');
}
$('scope').addEventListener('change', e => { location.hash = e.target.value ? `a/${e.target.value}/reviews` : 'home'; });
let leaving = false;
$('signOut').addEventListener('click', async () => { leaving = true; await FFF.signOut(); location.replace('/sign-in/'); });

// ---------- views ----------
const M = () => $('main');
function view(title, body, back) { M().innerHTML = (back ? `<p class="back"><a href="#${back[0]}">← ${esc(back[1])}</a></p>` : '') + `<div class="head"><h1>${esc(title)}</h1></div>` + body; }
function home() {
  const items = ARCS.filter(a => a.keeper && NEWF[a.id]).map(a => ({ h: `a/${a.code}/pond`, t: `${NEWF[a.id]} new from family`, m: a.name }))
    .concat(ARCS.filter(a => a.keeper && waiting(a)).map(a => ({ h: `a/${a.code}/reviews`, t: `${waiting(a)} picture${waiting(a) === 1 ? '' : 's'} waiting for your choice`, m: a.name })));
  if (!FACTORS.length && ARCS.some(a => a.keeper)) items.push({ h: 'profile', t: 'Turn on 2-step sign-in', m: 'Recommended for keepers' });
  const top = items.slice(0, 3);
  if (!ARCS.length) { view('How to get started', `<section class="box">${started()}</section>`); return; }
  view('Home', `<div class="grid">
   <section class="box"><h2>Waiting for you</h2>${top.length ? `<ul class="lst">${top.map(i => `<li><a class="it" href="#${i.h}"><b>${esc(i.t)}</b><span class="mut">${esc(i.m)}</span></a></li>`).join('')}</ul>${items.length > 3 ? '<p><a href="#archives">View all</a></p>' : ''}` : '<p class="mut">Nothing is waiting for you. Thank you!</p>'}</section>
   <section class="box"><h2>Your archives</h2>${archList(true)}</section>
   <section class="box"><h2>Signed in as</h2><p>${esc(USER.email)}</p><p class="mut">2-step sign-in: ${FACTORS.length ? 'on' : 'off'}. <a href="#profile">Profile & security</a></p></section></div>`);
}
// How to get started (C1 Christmas brief, state 2): a verified account with no family archive yet. The demo is
// fictional and kept apart from family records; nothing here links the account to a family by itself.
function started() {
  return `<p>This account isn’t part of a family archive yet.</p><p><a class="go" href="/mustermann-vandersample/wheel.html">Explore the demo</a></p>
   <ul class="lst"><li><a class="it" href="/#cw-word"><b>Enter a family code</b><span class="mut">The word on your family’s card or note</span></a></li>
   <li><a class="it" href="/your-family/#waitlist"><b>Start my own Wheel</b><span class="mut">Join the waitlist</span></a></li></ul>
   <p class="mut">The demo is a made-up family, for trying things out.</p>`;
}
function archList(short) {
  if (!ARCS.length) return started();
  return `<ul class="lst">${ARCS.map(a => `<li><a class="it" href="#a/${esc(a.code)}/reviews"><b>${esc(a.name)}</b><span class="mut">${esc(ROLE[a.role] || a.role)}${a.keeper && waiting(a) ? ` · ${waiting(a)} waiting` : ''}</span></a></li>`).join('')}</ul>`;
}
function archives() { view('My archives', `<section class="box">${archList()}<p class="mut">Each archive lists only what your place in it allows. Your place in one archive never opens another.</p></section>`); }
function archHome(a) {
  if (!a.keeper) { view(a.name, `<section class="box"><p>You’re a ${esc((ROLE[a.role] || a.role).toLowerCase())} of this archive.</p>${SITE[a.code] ? `<p><a href="${SITE[a.code]}">Open the family archive</a></p>` : ''}</section>`); return; }
  reviewList(a);
}
function reviewList(a) {
  const rs = reviews(a);
  const row = r => `<li><a class="it" id="r-${esc(r.sl.id)}" href="#a/${esc(a.code)}/reviews/${esc(r.sl.id)}"><b>${esc(r.sl.label)}</b><span class="mut">${r.sl.kind === 'pre' ? 'Check our pick' : 'Choose a picture'}${r.p ? ' · ' + esc(choiceText(r.sl, r.p)) : ''}</span>${chip(r.p)}</a></li>`;
  const w = rs.filter(r => !r.p), d = rs.filter(r => r.p);
  view('Reviews & approvals', `<p class="mut">Pictures for the stories on your archive. Nothing changes on your archive until the Four Frogs Family team has checked your choice.</p>
   ${rs.length ? `<section class="box"><h2>Waiting for you (${w.length})</h2>${w.length ? `<ul class="lst">${w.map(row).join('')}</ul>` : '<p class="mut">Nothing waiting. Thank you!</p>'}</section>
   <section class="box"><h2>Your choices (${d.length})</h2>${d.length ? `<ul class="lst">${d.map(row).join('')}</ul>` : '<p class="mut">None yet.</p>'}</section>` : '<section class="box"><p class="mut">Nothing to review right now.</p></section>'}`);
  if (lastList) { const el = document.getElementById(lastList); if (el) el.focus(); lastList = null; }
}
function credit(c) { const s = safeUrl(c.source); return `<span class="mut">${c.credit ? esc(c.credit) + ' · ' : ''}${esc(c.licence)}${s ? ` · <a href="${esc(s)}" target="_blank" rel="noopener noreferrer">original source ↗</a>` : ''}</span>`; }
const safeStory = u => /^\/harris-ledford-archive\/[\w.\-]+\.html(\?[\w=&]*)?$/.test(u || '') ? u : '';
function story(sl) { const st = sl.story; if (!st) return ''; const u = safeStory(st.url);
  return `<section class="box"><h2>What this picture is for</h2><p>The story ${u ? `<a href="${esc(u)}">${esc(st.title)}</a>` : `<b>${esc(st.title)}</b>`}${st.where ? ' on the ' + esc(st.where) : ''}${st.when || st.place ? ` (${esc([st.place, st.when].filter(Boolean).join(', '))})` : ''}.</p>${st.excerpt ? `<p class="mut">${esc(st.excerpt)}</p>` : ''}</section>`; }
function zoom(a, sl, c) { const d = $('zoomDlg'); $('zImg').src = safeImg(c.full || c.img); $('zImg').alt = c.title; $('zT').textContent = c.title; $('zC').innerHTML = credit(c); d.showModal(); $('zX').focus(); }
function reviewItem(a, slot) {
  const r = reviews(a).find(x => x.sl.id === slot); if (!r) { reviewList(a); return; }
  const { sl, p } = r, pre = sl.kind === 'pre', dis = busy ? ' disabled' : '';
  const picked = id => p && (p.choice === id || (pre && id === 'c1' && p.choice === 'keep'));
  const none = p && (p.choice === 'none' || p.choice === 'drop');
  const next = reviews(a).find(x => !x.p && x.sl.id !== slot);
  view(sl.label, `<p class="mut">${esc(sl.context || (pre ? 'We think this picture fits. Choose it, or say none of these and we’ll look again.' : ''))}</p>
   ${p ? `<p class="saved" role="status">${chip(p)} Your choice: <b>${esc(choiceText(sl, p))}</b>, ${esc(fmt(p.created_at))}. ${p.status === 'picked' ? 'The team has it now.' : 'The team checks it next.'} You can change it; your newest choice counts.</p>` : ''}
   ${story(sl)}
   <div class="cands">${sl.cands.map(c => `<div class="cand${picked(c.id) ? ' on' : ''}">${pre ? '<span class="tag">Our pick</span>' : ''}<button type="button" class="zoom" data-zoom="${esc(c.id)}" aria-label="Enlarge: ${esc(c.title)}"><img src="${esc(safeImg(c.img))}" alt="" loading="lazy"></button><b>${esc(c.title)}</b>${c.note ? `<span class="mut">${esc(c.note)}</span>` : ''}${credit(c)}
     <button type="button" data-a="${esc(a.code)}" data-s="${esc(sl.id)}" data-c="${pre ? 'keep' : esc(c.id)}" aria-pressed="${!!picked(c.id)}"${dis}>${picked(c.id) ? '✓ Chosen' : 'Choose this'}</button></div>`).join('')}</div>
   <div class="none row"><button type="button" class="q" data-a="${esc(a.code)}" data-s="${esc(sl.id)}" data-c="${pre ? 'drop' : 'none'}" aria-pressed="${!!none}"${dis}>${none ? '✓ None of these' : 'None of these'}</button></div>
   <section class="box"><label for="note">Note for the team about this picture (optional)</label><textarea id="note" maxlength="2000"></textarea><div class="row"><button type="button" class="q" id="saveNote" data-a="${esc(a.code)}" data-slot="${esc(sl.id)}">Save note</button><span class="mut" id="noteS" role="status"></span></div><p class="mut">Sent with your choice, or on its own with Save note. Please keep private details about living relatives out of notes.</p></section>
   <div id="say" role="status"></div>
   ${next ? `<p><a href="#a/${esc(a.code)}/reviews/${esc(next.sl.id)}">Next waiting: ${esc(next.sl.label)} →</a></p>` : ''}`, [`a/${a.code}/reviews`, 'All reviews']);
}
document.addEventListener('click', e => { if (e.target.closest('#menuBtn')) { $('rail').classList.toggle('open'); rail(); $('menuBtn').focus(); } });
document.addEventListener('click', e => {
  const z = e.target.closest('button[data-zoom]'); if (!z || !ARC) return;
  const sl = setOf(ARC)?.slots.find(x => location.hash.endsWith('/' + x.id)), c = sl && sl.cands.find(x => x.id === z.dataset.zoom); if (c) { $('zoomDlg').dataset.from = c.id; zoom(ARC, sl, c); }
});
$('zX').addEventListener('click', () => $('zoomDlg').close());
$('zoomDlg').addEventListener('click', e => { if (e.target === $('zoomDlg')) $('zoomDlg').close(); });
$('zoomDlg').addEventListener('close', () => { const b = document.querySelector(`button[data-zoom="${CSS.escape($('zoomDlg').dataset.from || '')}"]`); b && b.focus(); });
document.addEventListener('click', async e => {
  const n = e.target.closest('#saveNote'); if (!n || busy) return;
  const a = ARCS.find(x => x.code === n.dataset.a); if (!a || !a.keeper) return;
  const slot = n.dataset.slot, t = ($('note').value || '').trim().slice(0, 2000), p = latest(a, slot), sl = setOf(a).slots.find(x => x.id === slot);
  if (!t) { $('noteS').textContent = 'Type a note first.'; return; }
  busy = true; n.disabled = true;
  // with a choice already made, the note rides on that same choice again (newest counts); otherwise it goes to notes, labelled
  const { error } = p ? await sb.from('keeper_pick').insert({ archive_id: a.id, set_id: setOf(a).set, slot, choice: p.choice, note: t })
                      : await sb.from('keeper_note').insert({ archive_id: a.id, body: ('About “' + sl.label + '”: ' + t).slice(0, 4000) });
  busy = false; n.disabled = false;
  if (error) { $('noteS').textContent = 'That didn’t save. Please try again.'; return; }
  $('note').value = ''; $('noteS').textContent = 'Note saved. Thank you!'; await load(); rail();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-s]'); if (!b || busy) return;
  const a = ARCS.find(x => x.code === b.dataset.a); if (!a || !a.keeper) return;
  const slot = b.dataset.s, choice = b.dataset.c, note = ($('note')?.value || '').trim().slice(0, 2000) || null;
  busy = true; b.disabled = true; $('say').textContent = 'Saving…';
  const { error } = await sb.from('keeper_pick').insert({ archive_id: a.id, set_id: setOf(a).set, slot, choice, note });
  busy = false;
  if (error) { $('say').textContent = 'That didn’t save. Please try again in a moment.'; b.disabled = false; return; }
  await load(); rail(); reviewItem(a, slot);
  const f = document.querySelector(`button[data-s="${CSS.escape(slot)}"][data-c="${CSS.escape(choice)}"]`); f && f.focus();
});
function profile() {
  view('Profile & security', `<div class="grid">
   <section class="box"><h2>You</h2><dl class="kvl"><dt>Email</dt><dd>${esc(USER.email)}</dd></dl><p class="mut">To change your email, write to <b>ribbit@fourfrogs.family</b>.</p></section>
   <section class="box"><h2>Password</h2><form id="pwF" novalidate><label for="p1">New password (10 or more characters)</label><input id="p1" type="password" autocomplete="new-password"><label for="p2">Type it again</label><input id="p2" type="password" autocomplete="new-password"><div class="row"><button type="submit">Change password</button></div></form><p id="pwS" role="status" class="mut"></p></section>
   <section class="box"><h2>2-step sign-in</h2>${FACTORS.length ? `<p><span class="s ok">On</span> Your authenticator app gives a code each time you sign in.</p><p class="mut">To turn it off or move it to a new phone, write to <b>ribbit@fourfrogs.family</b>.</p>`
     : `<p><span class="s unk">Off</span> A code from an authenticator app, as well as your password. Team pages need it.</p><div class="row"><button type="button" id="enrol">Turn on 2-step</button></div><div id="enBox" hidden><img id="qr" alt="Code to scan with your authenticator app" width="200" height="200"><p class="mut">Or type this key into the app: <code id="secret"></code></p><form id="enF" novalidate><label for="ec">6-digit code from the app</label><input id="ec" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><div class="row"><button type="submit">Turn on</button></div></form></div><p id="enS" role="status" class="mut"></p>`}</section>
   <section class="box"><h2>Devices</h2><p class="mut">Signed in somewhere you shouldn’t be?</p><div class="row"><button type="button" class="q" id="outAll">Sign out on every device</button></div></section>
   <section class="box"><h2>Your data</h2><p class="mut">Your picture choices and notes, as a spreadsheet file.</p><div class="row"><button type="button" class="q" id="dl">Download my choices and notes</button></div></section></div>`);
  $('pwF').addEventListener('submit', async e => { e.preventDefault(); const a = $('p1').value, b = $('p2').value;
    if (a.length < 10) { $('pwS').textContent = 'Please use at least 10 characters.'; return; } if (a !== b) { $('pwS').textContent = 'The two passwords don’t match.'; return; }
    const { error } = await sb.auth.updateUser({ password: a }); $('p1').value = $('p2').value = '';
    $('pwS').textContent = error ? 'That didn’t save. Please try a different password.' : 'Password changed.'; });
  $('outAll').addEventListener('click', async () => { await FFF.signOut('global'); location.replace('/sign-in/'); });
  $('dl').addEventListener('click', download);
  const en = $('enrol'); if (en) en.addEventListener('click', enrol);
}
let ENROL = null;
async function enrol() {
  $('enS').textContent = 'Getting your code…';
  const { data: fl } = await sb.auth.mfa.listFactors();
  for (const f of (fl?.all || []).filter(x => x.factor_type === 'totp' && x.status !== 'verified')) { try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch {} }
  const { data, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Four Frogs Family ' + new Date().toISOString().slice(0, 10) });
  if (error || !data) { $('enS').textContent = 'That didn’t start. Please reload and try again.'; return; }
  ENROL = data.id; const qr = String(data.totp?.qr_code || ''); $('qr').src = /^data:image\/svg\+xml/.test(qr) ? qr : '';
  $('secret').textContent = data.totp?.secret || ''; $('enBox').hidden = false; $('enS').textContent = ''; $('ec').focus();
  $('enF').addEventListener('submit', async e => { e.preventDefault(); const code = $('ec').value.replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) { $('enS').textContent = 'Please type the 6 digits.'; return; }
    const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: ENROL, code }); $('ec').value = '';
    if (error) { $('enS').textContent = 'That code didn’t work. Wait for a new one and try again.'; return; }
    await load(); render(); });
}
function download() {
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const rows = [['archive', 'kind', 'when', 'picture', 'choice', 'text']];
  for (const a of ARCS.filter(x => x.keeper)) { (PICKS[a.id] || []).forEach(r => rows.push([a.name, 'picture choice', r.created_at, r.slot, r.choice, r.note || ''])); (NOTES[a.id] || []).forEach(n => rows.push([a.name, 'note', n.created_at, '', '', n.body])); }
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' });
  const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'my-four-frogs-account.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
}
function help() {
  view('Help & privacy', `<div class="grid">
   <section class="box"><h2>Who sees what</h2><p>Your picture choices and notes are seen by you and by the Four Frogs Family staff who prepare your archive. Other members of your family don’t see them. Nothing changes on your family archive until the team has checked it.</p></section>
   <section class="box"><h2>Ask for something</h2><p>A correction, a copy of everything, or closing this account: write to <b>ribbit@fourfrogs.family</b>. A person handles it, and nothing is closed or deleted by accident.</p></section>
   <section class="box"><h2>Something wrong?</h2><p>Can’t sign in, lost your phone with the 2-step app, or see something that isn’t yours: write to <b>ribbit@fourfrogs.family</b>. We never ask for your password.</p></section></div>`);
}

// ---------- routing ----------
function render() {
  const h = decodeURIComponent(location.hash.slice(1) || 'home');
  const m = h.match(/^a\/([A-Z0-9]{1,12})(?:\/(reviews|pond|family)(?:\/([a-z0-9-]{1,40}))?)?$/);
  ARC = m ? ARCS.find(a => a.code === m[1]) || null : ARC;
  if (m && !ARC) { location.replace('#home'); return; }
  scope(); rail();
  if (m) { const [, , sec, sub] = m;
    if (sec === 'pond' && ARC.keeper) { if (sub) FFPond.batch(ARC, sub); else FFPond.list(ARC); }
    else if (sec === 'family' && ARC.keeper) FFPond.family(ARC);
    else if (sec === 'reviews' && sub && ARC.keeper) reviewItem(ARC, sub); else archHome(ARC); }
  else if (h === 'archives') archives(); else if (h === 'profile') profile(); else if (h === 'help') help(); else home();
  const t = M().querySelector('h1')?.textContent || 'Account'; document.title = t + ' | Four Frogs Family';
  $('rail').dataset.here = t; $('rail').classList.remove('open'); rail();
}
window.addEventListener('hashchange', e => {
  if (!USER || $('shell').hidden) return;
  const old = decodeURIComponent((e.oldURL.split('#')[1]) || ''); const om = old.match(/^a\/[A-Z0-9]+\/reviews\/([a-z0-9-]+)$/);
  if (om) lastList = 'r-' + om[1];
  const back = !!lastList; if (!back) window.scrollTo(0, 0); render(); if (!back) M().focus({ preventScroll: true }); });

(async () => {
  const w = await FFF.where();
  if (w === 'signin' || w === 'newpw' || w === 'mfa') { location.replace('/sign-in/?next=' + encodeURIComponent('/account/' + location.hash)); return; }
  sb = FFF.sb; USER = (await sb.auth.getUser()).data.user;
  if (!USER) { location.replace('/sign-in/'); return; }
  if (window.FFPond) FFPond.init({ sb, esc, fmt, view, aal2: () => !!(AAL && AAL.currentLevel === 'aal2'), arc: () => ARC, rerender: async () => { await load(); rail(); } });
  await load(); $('gate').remove(); $('top').hidden = false; $('shell').hidden = false; render();
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && !leaving) location.replace('/sign-in/'); });
})();
}
