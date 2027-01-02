// Account & Archives (Council remap, 14 Dec 2026): one identity, the person's own grants shown side by side,
// each archive's tools only where the database already grants them. No new authority: every read and write
// goes through existing rules (0029 keeper desk, archive RLS). Preview stage: /keeper/ stays until the founder switches.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '';
// a choice is a file beside the picker (img/…) or a picture already on one of this site's archives
const safeImg = u => /^img\/[\w.\-]+\.jpg$/.test(u || '') ? '/keeper/' + u : /^\/(georgeson-hiam|harris-ledford-archive)\/(?!.*\.\.)[\w\-.\/]+\.(jpg|png)$/.test(u || '') ? u : '';
const fmt = t => { try { return new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
// sitemap v1.0 role names (keeper, co-keeper, member, viewer, researcher); contributor = may add, is not a member
const ROLE = { owner: 'Keeper', editor: 'Co-keeper', contributor: 'Contributor', viewer: 'Viewer', member: 'Family member', researcher: 'Researcher' };
const SITE = { GH: '/georgeson-hiam/', HLA: '/harris-ledford-archive/', MV: '/mustermann-vandersample/' }; // archive code -> its pages on this site
const WHEEL = c => SITE[c] ? SITE[c] + 'wheel.html' : '';
const HELP = 'ribbit@fourfrogs.family';
document.documentElement.classList.toggle('ff-big', curPrefs().big); // Bigger text chosen on this device: from the first moment, before the account answers
// where the person came from (account menu "My account", 15 Dec 2026): a path on this site only, kept for this tab
const FROM = (() => { const ok = n => n && n.length < 400 && /^\/(?![\/\\])[\w\-.\/%?=&#~]*$/.test(n) && !/^\/(account|sign-in)\//.test(n);
  const n = new URLSearchParams(location.search).get('from'); if (location.search) history.replaceState(null, '', location.pathname + location.hash);
  try { if (ok(n)) sessionStorage.setItem('ff-acct-from', n); const v = sessionStorage.getItem('ff-acct-from'); return ok(v) ? v : ''; } catch { return ok(n) ? n : ''; } })();
let INV = [], SAIDNO = [], CANNO = false, ACC = {}, REQS = [], ASKS = [], DECL = [], JOINQ = {}, REQERR = false, MEMERR = false, CLOSING = null, STAFF = false, BIGNOW = false, TERMS;   // TERMS: the version still to agree to, '' when none, undefined until checked
// public family pages name their own Wheel; a request never learns a family's name from the database (0037)
const NAMES = { GH: 'the Georgeson–Hiam family', HLA: 'the Harris–Ledford family', MV: 'the example family' };
const askName = c => NAMES[c] || 'this family';
// "Reed family archive" shows as "Reed family" in lists and "Reed" before Wheel; any other name is kept whole
const famName = a => a.name.replace(/\s+archive$/i, '') || a.name, famShort = a => famName(a).replace(/\s+family$/i, '') || a.name;
const KEEPS = new Set(['owner', 'editor']); // same rule as 0029 private.is_keeper
let NEWF = {}; // archive id -> batches from family not yet opened (Frog Pond)
let sb = FFF.sb, USER = null, AAL = null, FACTORS = [], ARCS = [], SETS = [], PICKS = {}, NOTES = {}, busy = false, lastList = null;

// ---------- data ----------
async function readJoinQueue(a) {
  try {
    const { data, error } = await sb.rpc('join_request_list', { p_archive: a.id });
    return !error && Array.isArray(data) ? data : null;
  } catch { return null; }
}
async function readPondCount(a) {
  try { return await window.FFPond.newCount(a); }
  catch { return null; }
}
const keeperQueuesAvailable = () => AAL?.currentLevel === 'aal2';
const queueRetries = new Set();
async function retryKeeperQueue(button) {
  const a = ARC, kind = button.dataset.queueRetry;
  if (!a?.keeper || !keeperQueuesAvailable() || !['join', 'pond'].includes(kind)) return;
  const key = a.id + ':' + kind;
  if (queueRetries.has(key)) return;
  const route = location.hash;
  const results = kind === 'join' ? JOINQ : NEWF;
  const read = kind === 'join' ? readJoinQueue : readPondCount;
  queueRetries.add(key);
  button.disabled = true;
  try { results[a.id] = await read(a); }
  finally { queueRetries.delete(key); }
  if (results !== (kind === 'join' ? JOINQ : NEWF)) return;
  if (location.hash !== route || ARC?.id !== a.id || !ARC.keeper || !keeperQueuesAvailable()) return;
  render();
  const focus = document.querySelector(`[data-queue-retry="${kind}"]`) || $(`queue-${kind}-title`);
  focus?.focus();
}
async function load() {
  const [{ data: arcs, error: arcErr }, { data: mem, error: memErr }, picksFile, lv, fl] = await Promise.all([
    sb.from('archive').select('id, code, name'),
    sb.from('archive_membership').select('archive_id, role, status, expires_at, ended_at').eq('user_id', USER.id),
    fetch('/keeper/picks.json', { cache: 'no-store' }).then(r => r.json()).catch(() => ({ sets: [] })),
    sb.auth.mfa.getAuthenticatorAssuranceLevel(), sb.auth.mfa.listFactors()]);
  MEMERR = !!(arcErr || memErr); AAL = lv.data; FACTORS = (fl.data?.totp || []).filter(f => f.status === 'verified');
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
  const joinQueues = {}, pondCounts = {};
  if (keeperQueuesAvailable()) await Promise.all(ARCS.filter(a => a.keeper).map(async a => {
    [joinQueues[a.id], pondCounts[a.id]] = await Promise.all([readJoinQueue(a), readPondCount(a)]);
  }));
  JOINQ = joinQueues; NEWF = pondCounts;
  if (AAL && AAL.currentLevel === 'aal2') { const { data } = await sb.from('desk_office').select('id').limit(1); STAFF = !!(data && data.length); } else STAFF = false;
  // invitations waiting for this person, contributor places (can add, not a member), own account row, own requests
  // an invited person may not read the archive's name until they accept (0007 archive_read: active members only)
  INV = (mem || []).filter(x => x.status === 'invited' && !x.ended_at && (!x.expires_at || new Date(x.expires_at) > new Date()))
    .map(m => { const a = (arcs || []).find(x => x.id === m.archive_id); return { id: m.archive_id, code: a ? a.code : '', name: a ? a.name : 'a family Wheel', role: m.role }; });
  const [acc, rq, tg, jr, cl, dn] = await Promise.all([
    sb.from('account').select('display_name, preferences, adult_attested_at').eq('user_id', USER.id).maybeSingle(),
    sb.from('privacy_request').select('id, kind, status, created_at, due_at, resolution_note').eq('requester_user', USER.id).order('created_at', { ascending: false }),
    FFF.fn('contribute', { op: 'targets' }, { timeout: 8000 }), sb.rpc('join_request_mine'), sb.rpc('account_closure_mine'), sb.rpc('invitation_declined_mine')]);
  ACC = acc.data || {};
  CLOSING = (!cl.error && cl.data && cl.data.erase_after) ? cl.data : null;   // D3: closing, 30 days to keep it
  // a failed read is never shown as "nothing waiting" (Council 20 Dec, critical): say we couldn't check, offer Try again
  REQERR = !!(rq.error || jr.error); REQS = rq.data || []; ASKS = (jr.data || []).filter(r => r.status === 'pending');
  // a keeper said no: shown privately to the person for 30 days, then dropped from view (the row stays for the log)
  DECL = (jr.data || []).filter(r => r.status === 'declined' && r.decided_at && Date.now() - new Date(r.decided_at) < 30 * 864e5 && !(jr.data || []).some(x => x.archive_code === r.archive_code && x.status !== 'declined' && x.status !== 'withdrawn' && new Date(x.created_at) > new Date(r.created_at)));
  // an approved request is now an invitation: name it from the request (the person can't read the archive yet)
  const yes = (jr.data || []).filter(r => r.status === 'approved'), blank = INV.filter(i => !i.code);
  blank.forEach(i => { const r = yes.find(x => x.archive_id && x.archive_id === i.id) || (yes.length === 1 && blank.length === 1 ? yes[0] : null); if (r) { i.code = r.archive_code; i.name = 'Joining ' + askName(r.archive_code); i.fromAsk = true; } });
  // invitations they privately said no to are put away; the family isn't told (0057). If this can't be checked, all are shown.
  CANNO = !dn.error; const no = new Set((dn.data || []).map(x => x.archive_id));
  SAIDNO = INV.filter(a => no.has(a.id)); INV = INV.filter(a => !no.has(a.id));
  ((tg.ok && tg.data.archives) || []).forEach(t => { const a = (arcs || []).find(x => x.id === t.id) || t;
    if (a.code && !ARCS.some(x => x.code === a.code)) ARCS.push({ id: a.id, code: a.code, name: a.name, role: 'contributor', keeper: false }); });
  ARCS.sort((a, b) => a.name.localeCompare(b.name));
  DECL = DECL.filter(r => !INV.some(i => i.code === r.archive_code) && !ARCS.some(a => a.code === r.archive_code));
  if (TERMS === undefined && !CLOSING) TERMS = FFF.terms ? await FFF.terms() : '';
  const ff = ACC.preferences && ACC.preferences.ff; if (ff && !BIGNOW) applyPrefs(ff);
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
  if (p.status === 'picked') return '<span class="s ok">With the team</span>';
  return '<span class="s ok">Saved</span>';
}

// ---------- shell ----------
let ARC = null;
// Six places (Council 31 Dec 2026, Halley's pick 1 Jan 2027). Every older address still opens, on its own part of the page it moved to.
const PART = { wheels: ['home', ''], archives: ['home', ''], start: ['home', ''], prefs: ['profile', 'prH'], notify: ['profile', 'ntH'], download: ['privacy', 'dlH'], help: ['privacy', ''], close: ['privacy', ''] };
function curHash() { const h = decodeURIComponent(location.hash.slice(1) || 'home'); const m = h.match(/^a\/([A-Z0-9]+)(?:\/(reviews|pond|family|manage))?/); return m ? `a/${m[1]}/${m[2] || 'manage'}` : h; }
const known = h => /^a\//.test(h) ? !!(ARC && ARC.keeper) : h in PART || ['invitations', 'profile', 'security', 'privacy', 'support'].includes(h);
const navLink = (h, label) => { const at = known(curHash()) ? curHash() : 'home'; return `<a href="#${h}"${at === h ? ' aria-current="page"' : (PART[at] || [])[0] === h ? ' aria-current="true"' : ''}><span>${esc(label)}</span></a>`; };
function rail() {
  const a = /^a\//.test(curHash()) && ARC && ARC.keeper ? ARC : null;
  $('rail').innerHTML = (myName() ? `<p class="me">${esc(myName())}</p>` : '')
    + navLink('home', ARCS.length || MEMERR ? 'My families' : 'Find my family') + navLink('invitations', 'Invitations and requests') + navLink('profile', 'My details and settings')
    + navLink('security', 'Sign-in and security') + navLink('privacy', 'Privacy and copies') + navLink('support', 'Membership')
    + (a ? `<h3>${esc(famName(a))}</h3>` + navLink(`a/${a.code}/manage`, 'Manage') + navLink(`a/${a.code}/pond`, 'New from family') + navLink(`a/${a.code}/reviews`, 'Choose pictures') + navLink(`a/${a.code}/family`, 'Invitations and who can add') : '')
    + (STAFF ? '<a class="staff" href="/admin/"><span>Team admin</span></a>' : '');
}
// On a phone the same list opens from Account in the top bar, over the page, and closes again on Escape, a tap outside or a choice.
function menu(on) {
  const r = $('rail'), b = $('acctBtn'); if (b.hidden) on = false;
  if (on) { const h = $('ffh'); document.documentElement.style.setProperty('--hdr', h.offsetHeight * (document.documentElement.classList.contains('ff-big') ? .8 : 1) + 'px'); }
  r.classList.toggle('open', on); b.setAttribute('aria-expanded', String(on));
}
const menuOpen = () => $('rail').classList.contains('open');
$('acctBtn').addEventListener('click', () => menu(!menuOpen()));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen()) { menu(false); $('acctBtn').focus(); } });
document.addEventListener('click', e => { if (menuOpen() && !e.target.closest('#acctBtn') && (!e.target.closest('#rail') || e.target.closest('#rail a'))) menu(false); });
$('rail').addEventListener('focusout', e => { if (menuOpen() && e.relatedTarget && !e.target.closest('#acctBtn') && !$('rail').contains(e.relatedTarget) && e.relatedTarget !== $('acctBtn')) menu(false); });
// The way back to the place the person left, by name. A family is named only if they belong to it; its address is never shown.
const FAMAT = Object.entries(SITE).map(([c, p]) => [p, c]);
const PLACE = { 'wheel.html': 'Wheel', 'calendar.html': 'Calendar', 'storymap.html': 'map', 'places.html': 'map', 'across.html': 'map' };
const famPath = p => FAMAT.find(x => p.startsWith(x[0]));
function origin() {
  let f = ''; try { f = sessionStorage.getItem('ff-from') || ''; } catch {}
  const at = famPath(FROM) ? FROM : famPath(f) ? f : FROM; if (!at) return null;
  const fam = famPath(at); if (!fam) return { at, text: /^\/faq\//.test(at) ? 'Help' : '' };
  const a = ARCS.find(x => x.code === fam[1]), pl = PLACE[at.slice(fam[0].length).replace(/[?#].*$/, '')];
  return { at, fam, text: a ? (pl ? famShort(a) + ' ' + pl : famName(a)) : fam[1] === 'MV' ? 'the example family' : 'the family site' };
}
function wayBack() {
  const o = origin(); if (!o || CLOSING || TERMS) return '';
  return `<a class="ret" id="backLink" href="${esc(o.at)}"${o.text ? ` aria-label="Back to ${esc(o.text)}"` : ''}><span><span aria-hidden="true">← </span>${o.text ? `<span class="lg">Back to </span>${esc(o.text)}` : 'Back'}</span></a>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#backLink'); if (!b || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  const o = origin(), n = window.navigation; if (!o || !o.fam || !n) return;
  // the same family page as it was left (an open card, a place on the map), however many account pages ago
  try { const l = n.entries(), p = o.at.replace(/[?#].*$/, ''); for (let i = n.currentEntry.index - 1; i >= 0; i--) if (l[i].url && new URL(l[i].url).pathname === p) { e.preventDefault(); n.traverseTo(l[i].key); return; } } catch {}
});
// Bigger text in the top bar is the same choice as in My details and settings, so it is kept on the account too
document.querySelector('[data-ffh=big]').addEventListener('click', async () => {
  BIGNOW = true; await new Promise(r => setTimeout(r));   // after the top bar has made the change
  const v = { big: document.documentElement.classList.contains('ff-big'), calm: curPrefs().calm }; applyPrefs(v);
  const box = document.querySelector(`input[name=big][value="${v.big ? 1 : 0}"]`); if (box) box.checked = true;
  if (!USER || $('shell').hidden) return;
  const { error } = await savePrefsKey('ff', v), st = $('prS'); if (!error) { if (st) st.textContent = 'Saved.'; return; }
  const t = 'Saved on this device. Your account didn’t save it: please try again.'; if (st) { st.textContent = t; return; }
  const p = document.createElement('p'); p.className = 'mut'; p.setAttribute('role', 'status'); M().querySelector('.head').after(p); p.textContent = t;
});
let leaving = false;
// "Back to the family site" (assets/site-header): this page sends no referrer, so a link followed here leaves the next page's name for it
document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.origin !== location.origin) return;
  try { if (sessionStorage.getItem('ff-from')) sessionStorage.setItem('ff-from-go', a.pathname); } catch {} });
const forgetFamily = () => { try { sessionStorage.removeItem('ff-from'); sessionStorage.removeItem('ff-from-go'); } catch {} };
// Sign out: back where the person came from (signed out), or the home page; never left on a page that needs a sign-in
$('signOut').addEventListener('click', async () => { leaving = true; await FFF.signOut(); forgetFamily(); try { sessionStorage.removeItem('ff-acct-from'); } catch {} location.replace(FROM || '/'); });

// ---------- views ----------
const M = () => $('main');
const exactTime = t => new Date(t).toLocaleString([], { year: 'numeric', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
const longDate = t => new Date(t).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
// While an account is closing (D3), every view starts with the way back: Keep my account.
const closingBox = () => CLOSING ? `<section class="box" aria-labelledby="clgH"><h2 id="clgH">Your account is closing</h2><p>You can change your mind until <b>${esc(exactTime(CLOSING.erase_after))}</b>. Your place in each family comes back, unless something about it changed in the meantime. After that your sign-in is erased for good.</p><div class="row"><button type="button" id="keepAcct">Keep my account</button></div><p id="kpS" class="mut" role="status"></p></section>` : '';
function view(title, body, back) {
  const a = /^a\//.test(curHash()) && ARC && ARC.keeper ? ARC : null;   // a family's own pages lead back to that family's Wheel
  M().innerHTML = (back ? `<p class="back"><a href="#${back[0]}">← ${esc(back[1])}</a></p>` : '') + `<div class="head"><h1>${esc(title)}</h1><span class="sp"></span>${a ? (WHEEL(a.code) ? `<a class="ret own" href="${WHEEL(a.code)}"><span>Open <span class="lg">${esc(famShort(a))} </span>Wheel</span></a>` : '') : wayBack()}</div>` + closingBox() + body;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('#keepAcct'); if (!b) return; b.disabled = true; $('kpS').textContent = 'Keeping your account…';
  const { error } = await sb.rpc('account_keep');
  if (error) { b.disabled = false; $('kpS').textContent = `That didn’t work, so nothing changed yet. Try again, or write to ${HELP}.`; return; }
  await load(); rail(); render(); const h = M().querySelector('h1'); if (h) { h.tabIndex = -1; h.focus(); }
  const s = document.createElement('p'); s.className = 'mut'; s.setAttribute('role', 'status'); s.textContent = 'Your account is kept.'; M().querySelector('.head')?.after(s);
});
// Terms of Use (Counsel's words, 1 Jan 2027): asked once per version before anything about a family. Details, security, copies,
// help and closing stay open without agreeing.
function agree() {
  view('Terms of Use', `<section class="box"><p>Please read the <a href="/terms/" target="_blank" rel="noopener" aria-label="Terms of Use, opens in a new tab">Terms of Use</a> and agree before you continue into your family archive.</p><div class="row"><button type="button" id="tgGo">Agree and continue</button></div><p id="tgS" class="mut" role="status"></p><p class="mut">You can still <a href="/faq/">get help</a>, <a href="#download">request a copy you’re allowed to receive</a>, or <a href="#close">close your account</a>.</p></section>`);
  $('tgGo').addEventListener('click', async () => {
    $('tgGo').disabled = true; $('tgS').textContent = 'Saving…';
    let error; try { ({ error } = await sb.rpc('terms_agree', { p_version: TERMS, p_page: '/account/' })); } catch { error = {}; }
    if (error) { $('tgGo').disabled = false; $('tgS').textContent = 'That didn’t save. Please reload the page and try again.'; return; }
    TERMS = '';
    if (location.hash === '#agree') { if (FROM) { location.replace(FROM); return; } history.replaceState(null, '', '#home'); }
    render(); M().focus({ preventScroll: true });
  });
}
function home() {
  if (MEMERR && !ARCS.length) { view('My families', `<section class="box">${famErr()}</section>`); return; }
  if (!ARCS.length) { start(); return; }
  // Your turn = only what this person can do. What they sent and someone else must answer has its own list (Council, 31 Dec).
  const keep = ARCS.filter(a => a.keeper), items = [];
  if (INV.length) items.push({ h: 'invitations', t: INV.length > 1 ? 'See your invitations' : 'See your invitation', m: INV.every(i => i.fromAsk) ? 'A keeper said yes to your request' : 'You’ve been invited to a family’s Wheel' });
  keep.forEach(a => { const q = JOINQ[a.id]; if (q === null) items.push({ h: `a/${a.code}/manage`, t: 'We couldn’t check who is asking to join', m: famName(a) }); else if ((q || []).length) items.push({ h: `a/${a.code}/manage`, t: 'See who wants to join', m: famName(a) }); });
  keep.forEach(a => { if (NEWF[a.id] === null) items.push({ h: `a/${a.code}/manage`, t: 'We couldn’t check what’s new from family', m: famName(a) }); else if (NEWF[a.id]) items.push({ h: `a/${a.code}/pond`, t: `${NEWF[a.id]} new from family`, m: famName(a) }); });
  keep.forEach(a => { const n = waiting(a); if (n) items.push({ h: `a/${a.code}/reviews`, t: `${n} picture${n === 1 ? '' : 's'} waiting for your choice`, m: famName(a) }); });
  if (!FACTORS.length && keep.length) items.push({ h: 'security', t: 'Turn on 2-step sign-in', m: 'Recommended for keepers' });
  view('My families', `<div class="one">
   <section class="fams" aria-label="My families"><ul>${ARCS.map(famRow).join('')}</ul><details class="can"><summary>What I can do</summary><p>${roleWords()}</p></details></section>
   ${items.length ? `<section class="box"><h2>Your turn</h2><ul class="lst">${items.map(i => `<li><a class="it" href="#${i.h}"><b>${esc(i.t)}</b><span class="mut">${esc(i.m)}</span></a></li>`).join('')}</ul></section>` : ''}
   ${sentOpen() ? `<section class="box"><h2 id="rqH" tabindex="-1">Requests I sent</h2>${pendingList(true)}</section>` : ''}
   <section class="box"><h2>My account</h2><p><a href="#profile">My details and settings</a></p></section></div>`);
}
const PIC = '<svg class="whl" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true" focusable="false"><circle cx="22" cy="22" r="21" fill="#64466a"/><circle cx="22" cy="22" r="14.5" fill="#688243" stroke="#f8f5ee" stroke-width="1.5"/><path d="M22 1v42M1 22h42M7.2 7.2l29.6 29.6M36.8 7.2 7.2 36.8" stroke="#f8f5ee" stroke-width="1.5"/><circle cx="22" cy="22" r="7.5" fill="#cad942" stroke="#f8f5ee" stroke-width="1.5"/></svg>';
function famRow(a) {
  const n = `<span class="nm"><b>${esc(famName(a))}</b><span class="mut">${esc(ROLE[a.role] || a.role)}</span></span>`, w = WHEEL(a.code);
  return `<li id="f-${esc(a.code)}" tabindex="-1">${w ? `<a class="open" href="${w}" aria-label="${esc(famName(a))}, ${esc(ROLE[a.role] || a.role)}. Open Wheel">${PIC}${n}<span class="go" aria-hidden="true">Open Wheel</span></a>` : `<div class="open">${PIC}${n}<span class="mut">No Wheel to open yet</span></div>`}${a.keeper ? `<a class="man" href="#a/${esc(a.code)}/manage" aria-label="Manage ${esc(famShort(a))} Wheel">Manage</a>` : ''}</li>`;
}
const openReq = r => !/done|refused/.test(r.status), sentOpen = () => ASKS.length || REQERR || REQS.some(openReq);
const myName = () => ACC.display_name || USER.user_metadata?.display_name || USER.user_metadata?.name || '';
// an account with no Wheel yet: never an empty page (directive §6; the Christmas postcard thread shares these words)
function start() {
  view('Find my family', `<div class="grid">
   ${INV.length ? `<section class="box"><h2>Your turn</h2><ul class="lst"><li><a class="it" href="#invitations"><b>${INV.length > 1 ? 'See your invitations' : 'See your invitation'}</b><span class="mut">You’ve been invited to a family’s Wheel</span></a></li></ul></section>` : ''}
   ${MEMERR ? `<section class="box">${famErr()}</section>` : ''}
   ${REQS.length || ASKS.length || DECL.length || REQERR ? `<section class="box"><h2 id="rqH" tabindex="-1">Requests I sent</h2>${pendingList()}</section>` : ''}
   <section class="box"><h2>Have an invitation code?</h2><p class="mut">A keeper gives this to you, to join their family.</p><form id="codeF" novalidate><label for="fc">Invitation code</label><input id="fc" type="text" autocomplete="off" autocapitalize="characters" maxlength="40">
     ${ACC.adult_attested_at ? '' : '<label class="chk"><input type="checkbox" id="fcAdult"> I’m 18 or older</label>'}<div class="row"><button type="submit">Open my family’s Wheel</button></div></form><p id="fcS" class="mut" role="status"></p><h2>Have a codeword from a family card?</h2><p class="mut">It’s printed on a card from your family.</p><p><a class="btn q" href="/#cw-word">Enter your family codeword</a></p></section>
   <section class="box"><h2>Ask to join a family’s Wheel</h2>${hint() ? `<p>The keeper of ${esc(askName(hint()))}’s Wheel decides who joins.</p><div class="row"><a class="btn q" href="#ask/${hint()}">Ask to join ${esc(askName(hint()).replace(/^the /, 'the '))}</a></div>` : `<p>Open your family’s Wheel from the link or card they gave you, then choose <b>Ask to join this Wheel</b> in the account menu. Or tell us whose family it is and we’ll pass it on.</p><div class="row"><a class="btn q" href="mailto:${HELP}?subject=${encodeURIComponent('Please let me join a family Wheel')}&body=${encodeURIComponent('Family name or keeper:\nHow I am related:\n')}">Ask us to pass it on</a></div>`}</section>
   <section class="box ff-money"><h2>Start your own family’s Wheel</h2><p>You can’t start one yet: online payments are paused. Join the waitlist, or see the options.</p><div class="row"><a class="btn q" href="/your-family/">Join the waitlist</a><a class="btn q" href="/pricing/">View prices</a></div></section>
   <section class="box"><h2>Explore an example family</h2><p>Walk around a made-up family’s Wheel, maps and stories to see how it works.</p><div class="row"><a class="btn q" href="/mustermann-vandersample/wheel.html">Explore the example family</a></div></section></div>`);
  $('codeF').addEventListener('submit', useCode);
}
async function useCode(e) {
  e.preventDefault(); const code = $('fc').value.trim(), ad = $('fcAdult');
  if (code.replace(/[^A-Za-z0-9]/g, '').length < 6) { $('fcS').textContent = 'Please type the whole code.'; $('fc').focus(); return; }
  if (ad && !ad.checked) { $('fcS').textContent = 'Please tick “I’m 18 or older”. Younger family members join with a grown-up’s help.'; ad.focus(); return; }
  $('fcS').textContent = 'Checking…';
  if (ad) { const { error } = await sb.rpc('attest_adult'); if (error) { $('fcS').textContent = 'That didn’t work. Please try again in a moment.'; return; } }
  const { data, error } = await sb.rpc('use_code', { p_code: code });
  $('fc').value = '';
  // one answer for every code that doesn't open anything, so the page never says whether a code or archive exists (RC03)
  if (error || !data || data.result !== 'open') { $('fcS').textContent = 'That code didn’t open a Wheel for this account. Check it with the person who gave it to you.'; return; }
  await load(); const a = ARCS.find(x => x.id === data.archive_id);
  if (a && WHEEL(a.code)) { $('fcS').textContent = `Opening ${a.name}…`; location.assign(WHEEL(a.code)); } else { location.hash = a ? `a/${a.code}` : 'home'; render(); }
}
// a failed read is never shown as "no Wheels" or "no invitations"
const famErr = () => '<p>We couldn’t check your families just now. Nothing has changed.</p><div class="row"><button type="button" class="q" data-req-retry>Try again</button></div><p class="mut rqS" role="status"></p>';
const roleWords = () => 'A keeper looks after the Wheel and decides who joins. Co-keepers help them. Family members explore and suggest. Contributors add pictures and stories for the keeper to check. Your place in one Wheel never opens another, and paying never changes who can see or edit.';
const KIND = { access: 'A copy of my information', correction: 'A correction', close_account: 'Close my account (sign-in)', deletion: 'Remove my information', withdraw_consent: 'Withdraw my permission', other: 'Something else' };
const STAT = { received: 'Received', verifying: 'Being checked', in_progress: 'In progress', done: 'Done', refused: 'Not done' };
// the family card the person came from (Christmas postcards, sessionStorage ff-entry:/<repo>/): a hint only, never access
function hint() { try { for (const k of Object.keys(sessionStorage)) { const m = k.match(/^ff-entry:\/([a-z0-9-]+)\/$/); const c = m && { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA' }[m[1]]; if (c && !ARCS.some(a => a.code === c) && !ASKS.some(r => r.archive_code === c)) return c; } } catch {} return ''; }
function pendingList(open) {   // open: only what is still waiting for someone
  return `<ul class="lst">${ASKS.map(r => `<li class="it2"><b>You asked to join ${esc(askName(r.archive_code))}</b> <span class="mut">Waiting for the keeper · ${esc(fmt(r.created_at))}</span><div class="row"><button type="button" class="q" data-wd="${esc(r.id)}">Withdraw</button></div></li>`).join('')}${(open ? [] : DECL).map(r => `<li class="it2"><b>Not added to ${esc(askName(r.archive_code))} this time</b> <span class="mut">The keeper decided · ${esc(fmt(r.decided_at))}</span><p class="mut">Nothing else changes for your account. If you think this was a mix-up, ask the person who shared the family with you.</p></li>`).join('')}${(open ? REQS.filter(openReq) : REQS).map(r => `<li class="it2"><b>${esc(KIND[r.kind] || r.kind)}</b> <span class="mut">${esc(STAT[r.status] || r.status)} · sent ${esc(fmt(r.created_at))}${/done|refused/.test(r.status) || !r.due_at ? '' : ` · we’ll answer by ${esc(new Date(r.due_at).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' }))}`}</span>${/done|refused/.test(r.status) && r.resolution_note ? `<p>${esc(r.resolution_note)}</p>` : ''}</li>`).join('')}${REQERR ? `<li class="it2"><b>We couldn’t check your requests just now.</b> <span class="mut">Anything you sent is still saved.</span><div class="row"><button type="button" class="q" data-req-retry>Try again</button></div><p class="mut rqS" role="status"></p></li>` : ''}</ul>`;
}
function invitations() {
  view('Invitations and requests', `<div class="grid">
   <section class="box"><h2>Invitations</h2>${INV.length ? `${ACC.adult_attested_at ? '' : '<label class="chk"><input type="checkbox" id="invAdult" aria-describedby="invS"> I’m 18 or older</label>'}<ul class="lst">${INV.map(a => `<li class="it2"><b>${esc(a.name)}</b> <span class="mut">${a.fromAsk ? 'The keeper approved your request. ' : ''}Your role will be ${esc(ROLE[a.role] || a.role)}.</span><div class="row"><button type="button" data-acc="${esc(a.id)}">Accept</button>${CANNO ? `<button type="button" class="q" data-no="${esc(a.id)}">No thanks</button>` : ''}</div></li>`).join('')}</ul>` : MEMERR ? famErr() : '<p class="mut">None waiting.</p>'}
     ${INV.length ? `<p class="mut">You join only if you press Accept.${CANNO ? ' If you press No thanks, we don’t tell the family.' : ''} Not sure who it’s from? Check with the family member who told you about it, or write to ${HELP}.</p>` : ''}${SAIDNO.length ? `<details class="hist"><summary>Invitations you said no to</summary><ul class="lst">${SAIDNO.map(a => `<li class="it2"><b>${esc(a.name)}</b><div class="row"><button type="button" class="q" data-unno="${esc(a.id)}">Change my mind</button></div></li>`).join('')}</ul></details>` : ''}<p><a href="#start">Have a code? Type it here</a></p><p id="invS" class="mut" role="status"></p></section>
   <section class="box"><h2 id="rqH" tabindex="-1">Requests I sent</h2>${REQS.length || ASKS.length || DECL.length || REQERR ? pendingList() : '<p class="mut">None.</p>'}</section></div>`);
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-no], button[data-unno]'); if (!b) return;
  const id = b.dataset.no || b.dataset.unno, no = !!b.dataset.no; b.disabled = true;
  const { error } = await sb.rpc(no ? 'invitation_decline' : 'invitation_decline_undo', { p_archive: id });
  if (error) { b.disabled = false; $('invS').textContent = `That didn’t save, so nothing changed. Try again, or write to ${HELP}.`; return; }
  if (no) { SAIDNO = SAIDNO.concat(INV.filter(a => a.id === id)); INV = INV.filter(a => a.id !== id); }
  else { INV = INV.concat(SAIDNO.filter(a => a.id === id)); SAIDNO = SAIDNO.filter(a => a.id !== id); }
  rail(); render();
  const st = $('invS'); st.textContent = no ? 'Put away. We don’t tell the family.' : 'The invitation is waiting for you again.'; st.tabIndex = -1; st.focus();
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-acc]'); if (!b) return;
  // the 18+ confirmation is only ever saved from a tick the person made themselves, never from pressing Accept
  if (!ACC.adult_attested_at) {
    const ad = $('invAdult');
    if (!ad || !ad.checked) { $('invS').textContent = 'Please tick “I’m 18 or older”. Younger family members join with a grown-up’s help.'; if (ad) ad.focus(); return; }
    b.disabled = true;
    const { error } = await sb.rpc('attest_adult');
    if (error) { b.disabled = false; $('invS').textContent = 'That didn’t work. Please try again in a moment.'; return; }
    ACC.adult_attested_at = 1;
  }
  b.disabled = true;
  const { error } = await sb.rpc('accept_invitation', { p_archive: b.dataset.acc });
  if (error) { b.disabled = false; $('invS').textContent = 'That didn’t open. Keepers and co-keepers need 2-step sign-in first (Sign-in and security). Otherwise ask the keeper for a new invitation.'; return; }
  await load(); const a = ARCS.find(x => x.id === b.dataset.acc);
  if (a && WHEEL(a.code)) { location.assign(WHEEL(a.code)); return; } location.hash = 'home'; render();
});
function privacy() {
  view('Privacy and copies', `<div class="grid">
   <section class="box"><h2>Who sees what</h2><p>Some family archives can be opened by anyone who has the link, without signing in, and a link can be forwarded. Others need an invitation from that family. Your picture choices and notes are seen by you, by that family’s other keepers, and by the Four Frogs Family staff who prepare the archive. Nothing changes on a family’s Wheel until the keeper or the team has checked it.</p><p><a href="#home">See your place in each family</a></p></section>
   ${copyBox()}
   <section class="box"><h2>Ask us</h2><form id="pvF" novalidate><label for="pvK">What would you like?</label><select id="pvK"><option value="correction">Correct something about me</option><option value="withdraw_consent">Withdraw a permission I gave</option><option value="deletion">Remove information about me</option><option value="other">Something else about my privacy</option></select><label for="pvD">Details (optional)</label><textarea id="pvD" maxlength="2000"></textarea><div class="row"><button type="submit">Send to a person</button></div></form><p id="pvS" class="mut" role="status"></p></section>
   <section class="box"><h2>Close my account</h2><p>You have 30 days to change your mind.</p><p><a href="#close">Close my account</a></p></section></div>`);
  copyOn();
  $('pvF').addEventListener('submit', e => { e.preventDefault(); ask($('pvK').value, $('pvD').value, 'pvS'); });
}
let RM_SENT = false;   // 06 L-cl-c: a retry after "sign in again" must not send the removal request twice
async function closeNow() {
  const rm = $('clRm').checked, t = $('clD').value, btn = $('clGo'), stop = on => { btn.disabled = $('clNo').disabled = on; }; stop(true);   // no Cancel while it is on its way
  // already sent before signing in again? (the retry path reloads the page; 06 L-cl-c)
  if (rm && !RM_SENT && REQS.some(r => r.kind === 'deletion' && !/done|refused/.test(r.status))) RM_SENT = true;
  if (rm && !RM_SENT) RM_SENT = await ask('deletion', 'Asked when closing my account. ' + t, 'clS');
  if (rm && !RM_SENT) { stop(false); $('clS').textContent = `The request to remove things didn’t send, so nothing was closed. Please try again or write to ${HELP}.`; return; }
  $('clS').textContent = 'Closing…';
  const { data, error } = await sb.rpc('account_close_self');
  if (error) { stop(false); const m = error.message || '', sent = rm ? ' Your request to remove things was sent and stays open.' : '';
    if (/sign in again/i.test(m)) { $('clS').innerHTML = `For your safety, please sign in again first, then come back here.${sent} <button type="button" class="q" id="clRe">Sign in again</button>`; $('clRe').addEventListener('click', async () => { await sb.auth.signOut({ scope: 'local' }); location.assign('/sign-in/?next=' + encodeURIComponent('/account/#close')); }); $('clRe').focus(); return; }
    if (/only keeper of/i.test(m)) { const fams = m.replace(/^.*only keeper of\s*/i, '').replace(/:.*$/, '').split(/,\s*/).filter(Boolean).map(askName);   // 06 L-cl-d: names, not codes
      $('clS').textContent = `You’re the only keeper of ${fams.join(' and ') || 'a family'}. Ask another keeper to take it on first, or write to ${HELP}.${sent}`; return; }
    $('clS').textContent = `That didn’t work, so nothing was closed. Please try again or write to ${HELP}.${sent}`; return; }
  const when = exactTime(data.erase_after); $('signOut').hidden = $('acctBtn').hidden = $('acctHere').hidden = $('rail').hidden = true;
  CLOSING = null; M().innerHTML = `<div class="head"><h1 tabindex="-1">Your account is closing</h1></div><section class="box"><p>You’re signed out everywhere and out of every family’s Wheel.</p><p>Changed your mind? Sign in before <b>${esc(when)}</b> and press <b>Keep my account</b>. Your place in each family comes back, unless something about it changed in the meantime. After that your sign-in is erased for good.</p><p class="mut">We don’t send an email about this, so please note the date.</p>${rm ? '<p class="mut">Your request to remove what you added is with a person, who will check with you exactly what it covers.</p>' : ''}<div class="row"><a class="btn q" href="/">Go to the home page</a></div></section>`;
  M().querySelector('h1').focus();
  leaving = true; window.__ffGuardDone?.();   // the closed message stays on screen; nothing private is left on it
  try { await sb.auth.signOut({ scope: 'local' }); } catch {}
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-req-retry]'); if (!b) return; b.disabled = true;
  await load(); rail(); render(); const n = document.querySelector('button[data-req-retry]');
  if (n) { n.focus(); const s = n.closest('section').querySelector('.rqS'); if (s) s.textContent = 'Still couldn’t check. Please try again in a moment.'; }
  else { const h = document.getElementById('rqH') || M().querySelector('h1'); if (h) { h.tabIndex = -1; h.focus(); } }   // 06 L-cu-c: it worked, so focus goes to the list
});
async function ask(kind, details, out) {
  $(out).textContent = 'Sending…';
  const { error } = await sb.from('privacy_request').insert({ requester_user: USER.id, kind, details: String(details || '').trim().slice(0, 2000) || null });
  if (error) { $(out).textContent = `That didn’t send. Please write to ${HELP} instead.`; return false; }
  await load(); rail(); $(out).textContent = 'Sent. A person will reply by email. You can follow it under Invitations and requests.'; return true;
}
function support() {
  view('Membership', `<div class="grid">
   <section class="box"><h2>Your membership</h2><p>Family &amp; Friends preview. Nothing to pay.</p><p class="mut">Supporting Four Frogs Family, or sponsoring a family’s Wheel, never changes who can see or edit it. Keepers decide that.</p></section>
   <section class="box ff-money"><h2>Support or sponsor</h2><p>Online payments are paused. You can still read about the options.</p><div class="row"><a class="btn q" href="/pricing/">View prices</a></div></section>
   <section class="box w" aria-labelledby="payH"><h2 id="payH">Your payments</h2><div id="payB"><p class="mut">Checking…</p></div></section></div>`);
  payments();
}
// "What happened to my money?" (0049). Only payments the team has linked to this account; card details stay with Stripe.
// A family is named only if you belong to it. Paying never changes who can see or edit a Wheel.
const OFFERW = { chip_in: 'Chip in', founding_family: 'Founding family Wheel', gift_card: 'Gift card', support: 'Support for Four Frogs Family' };
const money = (c, cur) => { try { return new Intl.NumberFormat([], { style: 'currency', currency: (cur || 'usd').toUpperCase() }).format((Number(c) || 0) / 100); } catch { return ((Number(c) || 0) / 100).toFixed(2); } };
const dday = d => new Date(d + 'T12:00:00').toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
function payWhat(p) {
  if (p.status === 'refunded' || (p.refunded_cents || 0) >= p.amount_cents) return 'Refunded.';
  if (p.status === 'disputed') return 'Your bank is looking at this payment. We’ll follow what they decide.';
  if (p.offer === 'support') return 'Thank you. This supports Four Frogs Family. It doesn’t buy anything.';
  if (p.offer === 'chip_in') return p.credited ? `Added ${esc(p.credited.label)} to ${p.family ? 'the whole ' + esc(p.family) + ' archive' : 'the family’s whole archive'}.` + (p.credited.waiting ? ' The time starts after the free preview.' : p.credited.new_end ? ` It is paid through ${esc(dday(p.credited.new_end))}.` : '') : p.step === 'resolve' ? 'We couldn’t tell which family this was for. We’ll write to you.' : `We’re adding this to ${p.family ? 'the ' + esc(p.family) + ' archive' : 'the family’s archive'}.`;
  if (p.offer === 'founding_family') return p.credited ? `Your Wheel is ready, with ${esc(p.years)} year${p.years === 1 ? '' : 's'}.` + (p.credited.waiting ? ' The time starts after the free preview.' : p.credited.new_end ? ` It is paid through ${esc(dday(p.credited.new_end))}.` : '') : p.step === 'build' ? 'You used your code. We’re building your Wheel.' : p.code_sent ? `We emailed your code (ending ${esc(p.code_last4)}). <a href="/gift/">Use your code</a>.` : 'We’ll email your code within 2 business days.';
  if (p.offer === 'gift_card') return p.code_sent ? `We emailed the code (ending ${esc(p.code_last4)}). ${esc(money(p.balance_cents, p.currency))} left to spend.` : 'We’ll email the code within 2 business days.';
  return '';
}
async function payments() {
  const b = $('payB'); if (!b) return;
  const { data, error } = await sb.rpc('account_money_mine');
  if (!$('payB')) return;
  // a failed read is never shown as "no payments"
  if (error) { b.innerHTML = '<p>We couldn’t check your payments just now.</p><div class="row"><button type="button" class="q" id="payRetry">Try again</button></div>'; $('payRetry').addEventListener('click', () => { b.innerHTML = '<p class="mut">Checking…</p>'; payments().then(() => { const h = $('payH'); if (h) { h.tabIndex = -1; h.focus(); } }); }); return; }
  const list = data || [];
  b.innerHTML = list.length ? `<ul class="lst">${list.map(p => `<li><b>${esc(OFFERW[p.offer] || p.offer)}</b> · ${esc(money(p.amount_cents, p.currency))} · ${esc(new Date(p.paid_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' }))}${p.refunded_cents && p.status !== 'refunded' ? ` <span class="mut">(${esc(money(p.refunded_cents, p.currency))} refunded)</span>` : ''}<br>${payWhat(p)}</li>`).join('')}</ul><p class="mut">Questions about a payment? Write to ${esc(HELP)}.</p>`
    : `<p class="mut">No payments linked to your account. If you paid and don’t see it here, it may take a couple of days, or write to ${esc(HELP)}.</p>`;
}
// two different things: a file made now, and a full copy a person prepares
const copyBox = () => `<section class="box"><h2 id="dlH" tabindex="-1">Get a copy</h2><p class="mut">Your picture choices and notes, as a spreadsheet file.</p><div class="row"><button type="button" class="q" id="dl">Download my choices and notes</button></div><p class="mut">A full copy of what we hold about your account, prepared by a person and sent to your email.</p><div class="row"><button type="button" class="q" id="askAll">Ask for a full copy</button></div><p id="daS" class="mut" role="status"></p></section>`;
function copyOn() { $('dl').addEventListener('click', download_); $('askAll').addEventListener('click', () => ask('access', 'Full copy of my account information', 'daS')); }
function download() { view('Download my information', copyBox()); copyOn(); }   // only while an account is closing; otherwise it is part of Privacy and copies
// while an account is closing, signing in shows the way back and a copy of your information, and no family details
function closingView() { view('My account', '<section class="box"><h2>Want a copy first?</h2><p><a href="#download">Download my information</a></p></section><section class="box"><h2>Want something removed?</h2><p>Email <a href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a>.</p></section>'); }
let closeFrom = 'privacy', clBack = false;   // Cancel goes back to the page the person came from
function closeAcct() {
  view('Close my account', `<section class="box"><p>Closing your account signs you out everywhere and takes you out of every family’s Wheel straight away.</p>
   <p><b>You have 30 days to change your mind.</b> Sign in and press Keep my account, and your place in each family comes back, unless something about it changed in the meantime. After 30 days your sign-in is erased for good.</p>
   <p class="mut">What you added stays with the family unless you also ask for it to come out. Paying or not paying never closes an account on its own. Want a copy first? <a href="#download">Download my information</a></p>
   <p class="mut">If you look after a family as its only keeper, ask another keeper to take it on first.</p>
   <form id="clF" novalidate><label class="chk"><input type="checkbox" id="clOk"> I want to close my account</label><label class="chk"><input type="checkbox" id="clRm" aria-controls="clN"> Also ask to remove what I added and what you hold about me</label><div id="clN" hidden><label for="clD">Anything we should know? (optional)</label><textarea id="clD" maxlength="2000"></textarea></div><div class="row"><button type="button" class="q" id="clNo">Cancel</button><button type="submit" id="clGo">Close my account</button></div></form><p id="clS" class="mut" role="status"></p></section>`);
  $('clNo').addEventListener('click', () => { clBack = true; location.hash = closeFrom; });   // sends nothing; the form is drawn afresh next time
  $('clOk').addEventListener('change', () => { $('clS').textContent = ''; });
  $('clRm').addEventListener('change', () => { $('clN').hidden = !$('clRm').checked; });
  $('clF').addEventListener('submit', e => { e.preventDefault(); if (!$('clOk').checked) { $('clS').textContent = 'Please tick the box first.'; $('clOk').focus(); return; } closeNow(); });
}
// ---------- notifications (Halley, 19 Dec 2026): Email / Text / Both / Off for each kind, kept on the account
// (public.account.preferences.notify, own row only). Nothing sends yet; texts wait for the provider (see sms-sign-in
// scoping: the number is asked for and checked with a code only when texts start, so none is stored now).
const NOTE_KINDS = [
  ['calendar', 'Calendar reminders', 'Birthdays, anniversaries and dates in your family'],
  ['mysteries', 'New family mysteries', 'A new question you might be able to help with'],
  ['shared', 'New things shared', 'Photos, stories and finds added to your family’s Wheel'],
  ['replies', 'Answers to what you added', 'When something you shared or suggested is accepted or needs a word'],
  ['keeper', 'Waiting for you as keeper', 'People asking to join, and new things from family to review', a => a.some(x => x.keeper)],
  ['features', 'New Four Frogs features', 'A short note when something new is ready. Never ads.']];
const NOTE_WAYS = [['email', 'Email'], ['text', 'Text'], ['both', 'Both'], ['off', 'Off']];
function curNotify() { const n = (ACC.preferences && ACC.preferences.notify) || {}, o = {};
  NOTE_KINDS.forEach(([k]) => { o[k] = NOTE_WAYS.some(w => w[0] === n[k]) ? n[k] : 'off'; }); return o; }
async function savePrefsKey(key, val) {   // read the row again first, so another tab's choices are kept
  const { data } = await sb.from('account').select('preferences').eq('user_id', USER.id).maybeSingle();
  ACC.preferences = Object.assign({}, (data && data.preferences) || ACC.preferences || {}, { [key]: val });
  return sb.from('account').update({ preferences: ACC.preferences }).eq('user_id', USER.id);
}
// one page for the person's own things (they were Personal information, Preferences and Notifications)
function details() {
  const p = curPrefs(), n = curNotify(), kinds = NOTE_KINDS.filter(k => !k[3] || k[3](ARCS));
  const seg = (n, l, on) => `<fieldset><legend>${l[0]}</legend><label class="chk"><input type="radio" name="${n}" value="0"${on ? '' : ' checked'}> ${l[1]}</label><label class="chk"><input type="radio" name="${n}" value="1"${on ? ' checked' : ''}> ${l[2]}</label></fieldset>`;
  view('My details and settings', `<div class="grid">
   <section class="box"><h2>Name and email</h2><form id="nmF" novalidate><label for="nm">Your name, as your family sees it</label><input id="nm" type="text" autocomplete="name" maxlength="120" value="${esc(myName())}"><div class="row"><button type="submit">Save name</button></div></form><p id="nmS" class="mut" role="status"></p>
   <dl class="kvl"><dt>Email</dt><dd>${esc(USER.email)}</dd></dl><p class="mut">To change your email, write to <b>${HELP}</b>.</p></section>
   <section class="box"><h2 id="prH" tabindex="-1">How the site looks</h2><form id="prF">${seg('big', ['Text size', 'Normal', 'Bigger'], p.big)}${seg('calm', ['Motion', 'Normal', 'Less motion'], p.calm)}<fieldset><legend>Language</legend><label class="chk"><input type="radio" name="lang" checked> English</label></fieldset></form>
   <p class="mut">Saved on this device and on your account, so they follow you when you sign in on another phone or computer.</p><p id="prS" class="mut" role="status"></p></section>
   <section class="box w"><h2 id="ntH" tabindex="-1">Messages</h2><p class="mut">Choose how we tell you about each thing. We don’t send these yet: your choices are saved and used as each one starts. Texts come a little later. When they do, we’ll ask for your mobile number and check it with a code.</p>
   <form id="ntF" class="ntf">${kinds.map(([k, t, h]) => `<fieldset><legend>${esc(t)} <span class="mut">${esc(h)}</span></legend><div class="seg">${NOTE_WAYS.map(([v, l]) => `<label class="chk"><input type="radio" name="nt-${k}" value="${v}"${n[k] === v ? ' checked' : ''}> ${l}</label>`).join('')}</div></fieldset>`).join('')}</form>
   <p class="mut">Email goes to ${esc(USER.email)}. Links to confirm your email or reset your password always come by email.</p><p id="ntS" class="mut" role="status"></p></section></div>`);
  $('nmF').addEventListener('submit', async e => { e.preventDefault(); const v = $('nm').value.trim().slice(0, 120);
    if (!v) { $('nmS').textContent = 'Please type your name.'; return; }
    const { error } = await sb.from('account').update({ display_name: v }).eq('user_id', USER.id);
    $('nmS').textContent = error ? 'That didn’t save. Please try again.' : 'Name saved.'; if (!error) { ACC.display_name = v; rail(); } });
  $('prF').addEventListener('change', async () => { const v = { big: document.querySelector('input[name=big]:checked').value === '1', calm: document.querySelector('input[name=calm]:checked').value === '1' };
    applyPrefs(v);
    const { error } = await savePrefsKey('ff', v); $('prS').textContent = error ? 'Saved on this device. Your account didn’t save it: please try again.' : 'Saved.'; });
  $('ntF').addEventListener('change', async () => { const v = { v: 1 };
    kinds.forEach(([k]) => { const r = document.querySelector(`input[name="nt-${k}"]:checked`); v[k] = r ? r.value : 'off'; });
    Object.keys(n).forEach(k => { if (!(k in v)) v[k] = n[k]; });   // a kind not shown here (e.g. keeper) keeps its value
    const { error } = await savePrefsKey('notify', v);
    $('ntS').textContent = error ? 'That didn’t save. Please try again.' : 'Saved.' + (Object.values(v).some(x => x === 'text' || x === 'both') ? ' Texts start a little later.' : ''); });
}
function curPrefs() { try { return { big: localStorage.getItem('ff-bigger-text') === '1', calm: localStorage.getItem('ff-less-motion') === '1' }; } catch { return { big: false, calm: false }; } }
function applyPrefs(v) { try { localStorage.setItem('ff-bigger-text', v.big ? '1' : '0'); localStorage.setItem('ff-less-motion', v.calm ? '1' : '0'); } catch {}
  document.documentElement.classList.toggle('ff-big', !!v.big); document.documentElement.classList.toggle('ff-calm', !!v.calm); }
function askView(code) {
  if (ARCS.some(a => a.code === code)) { location.replace('#home'); return; }
  const done = ASKS.some(r => r.archive_code === code);
  view(`Ask to join ${askName(code)}`, done ? `<section class="box"><p>Your request is waiting for the family keeper. If they approve, open Invitations and requests and choose Accept. We don’t email you about this yet, so please check back here.</p><p><a href="#invitations">See or withdraw your request</a></p></section>`
   : `<section class="box"><p>The keeper of this Wheel decides who joins. They see your name, how you’re related, your note and your email.</p>
   <form id="askF" novalidate><label for="akN">Your name</label><input id="akN" type="text" autocomplete="name" maxlength="120" value="${esc(myName())}">
   <label for="akR">How you’re related (optional)</label><input id="akR" type="text" maxlength="120" placeholder="For example: Peggy’s granddaughter">
   <label for="akT">A note for the keeper (optional)</label><textarea id="akT" maxlength="1000"></textarea>
   ${ACC.adult_attested_at ? '' : '<label class="chk"><input type="checkbox" id="akA"> I’m 18 or older</label>'}
   <div class="row"><button type="submit">Ask to join</button></div></form><p id="akS" class="mut" role="status"></p>
   <p class="mut">Joining lets you explore and suggest. It doesn’t say which person in the family you are, and it doesn’t let you edit.</p></section>`);
  if (done) return;
  $('askF').addEventListener('submit', async e => { e.preventDefault(); const ad = $('akA');
    if (!$('akN').value.trim()) { $('akS').textContent = 'Please type your name.'; $('akN').focus(); return; }
    if (ad && !ad.checked) { $('akS').textContent = 'Please tick “I’m 18 or older”. Younger family members join with a grown-up’s help.'; ad.focus(); return; }
    $('akS').textContent = 'Sending…';
    if (ad) { const { error } = await sb.rpc('attest_adult'); if (error) { $('akS').textContent = 'That didn’t send. Please try again.'; return; } ACC.adult_attested_at = 1; }
    const { error } = await sb.rpc('join_request_send', { p_archive_code: code, p_name: $('akN').value, p_relation: $('akR').value, p_note: $('akT').value });
    if (error) { $('akS').textContent = 'That didn’t send. Please try again in a moment.'; return; }
    await load(); rail(); view('Request sent', `<section class="box"><p>We’ve sent your request to the family keeper.</p><p>When they approve, open <a href="#invitations">Invitations and requests</a> and choose <b>Accept</b>. You’ll then find the Wheel in My families.</p><div class="row">${FROM ? `<a class="btn q" href="${esc(FROM)}">Back to where you were</a>` : ''}<a class="btn q" href="/mustermann-vandersample/wheel.html">Explore the example family</a><a class="btn q" href="/#cw-word">Enter a family codeword</a></div></section>`); });
}
document.addEventListener('click', async e => {
  const retry = e.target.closest('button[data-queue-retry]');
  if (retry) { await retryKeeperQueue(retry); return; }
  const w = e.target.closest('button[data-wd]'); if (w) { w.disabled = true; await sb.rpc('join_request_withdraw', { p_request: w.dataset.wd }); await load(); render(); return; }
  const d = e.target.closest('button[data-jr]'); if (!d) return; d.disabled = true;
  const { error } = await sb.rpc('join_request_decide', { p_request: d.dataset.jr, p_decision: d.dataset.do });
  await load(); render(); const st = document.getElementById('jrS'); if (st) st.textContent = error ? 'That didn’t save. Please try again.' : d.dataset.do === 'approve' ? 'Done. They’ll see your invitation under My account and accept it to open the Wheel.' : 'Done. They won’t be added.';
  { const nx = document.querySelector('button[data-jr]'); (nx || st) && (nx || st).focus(); }
});
// keeper home for one Wheel: every keeper task in one place (directive §7). Members and role changes: Wheel Edit thread.
// Successor keeper (0051): who the keeper wants to look after this family if they can't. Naming someone gives them
// nothing now: no role, no access, no notice. Keepership still moves only when they accept an invitation.
let SUCCK = {}, succMsg = '', succFoc = null;
async function loadSuccK(a) {
  SUCCK[a.id] = 'loading';
  const route = location.hash, { data, error } = await sb.rpc('keeper_successor_get', { p_archive: a.id });
  SUCCK[a.id] = error || !data ? 'err' : data;
  if (location.hash === route && ARC?.id === a.id) { render(); if (succFoc) { $(succFoc)?.focus(); succFoc = null; } }
}
function succSection(a) {
  const h = '<h2 id="succ-title" tabindex="-1">If you can’t look after this family</h2>';
  if (!keeperQueuesAvailable()) return `<section class="box">${h}<p class="mut">To name a successor keeper, sign in with 2-step first. <a href="#security">Sign-in and security</a></p></section>`;
  const d = SUCCK[a.id];
  if (d === undefined) { loadSuccK(a); return `<section class="box">${h}<p class="mut">Checking…</p></section>`; }
  if (d === 'loading') return `<section class="box">${h}<p class="mut">Checking…</p></section>`;
  if (d === 'err') return `<section class="box">${h}<p class="mut">We couldn’t check this.</p><button type="button" class="q" id="succRetry">Try again</button></section>`;
  const opts = d.can_name || [];
  const now = d.successor ? `<p>Your successor keeper: <b>${esc(d.successor.name)}</b>, named ${esc(fmt(d.successor.named_at))}.</p>`
    : d.stale ? '<p>The person you named is no longer an adult member of this family. Please name someone else.</p>' : '<p>No one named yet.</p>';
  const pick = opts.length ? `<label for="succSel">Successor keeper</label><select id="succSel"><option value="">Choose someone…</option>${opts.map(o => `<option value="${esc(o.user)}"${d.successor && d.successor.user === o.user ? ' selected' : ''}>${esc(o.name)}</option>`).join('')}</select>
     <div class="row"><button type="button" id="succSave">Save</button>${d.successor ? '<button type="button" class="q" id="succClear">Remove</button>' : ''}</div>`
    : '<p class="mut">Only an adult who is already a member of this family can be named. Invite them first, from Invitations and who can add.</p>';
  return `<section class="box">${h}<p class="mut">Choose who we should talk to first if you die or we can’t reach you. Naming them gives them nothing now, and we don’t tell them. If it’s ever needed, we check what happened first, and they become keeper only by accepting an invitation.</p>${now}${pick}<p id="succS" role="status">${esc(succMsg)}</p></section>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('#succSave,#succClear,#succRetry'); if (!b || !ARC?.keeper) return;
  const a = ARC;
  if (b.id === 'succRetry') { delete SUCCK[a.id]; succMsg = ''; succFoc = 'succ-title'; render(); $('succ-title')?.focus(); return; }
  const user = b.id === 'succClear' ? null : $('succSel').value;
  if (b.id === 'succSave' && !user) { $('succS').textContent = 'Choose someone first.'; $('succSel').focus(); return; }
  b.disabled = true; $('succS').textContent = 'Saving…';
  const { error } = await sb.rpc('keeper_successor_set', { p_archive: a.id, p_user: user });
  if (error) { b.disabled = false; $('succS').textContent = /adult member/.test(error.message || '') ? 'Choose an adult member of this family.' : 'That didn’t save. Please try again.'; return; }
  succMsg = user ? 'Saved.' : 'Removed. No one is named now.'; delete SUCCK[a.id]; await loadSuccK(a);
  const t = $('succSel') || $('succ-title'); t?.focus(); succMsg = '';
});
function manage(a) {
  view(`Manage ${famShort(a)} Wheel`, `<div class="grid">
   <section class="box"><h2 id="queue-join-title" tabindex="-1">Asking to join</h2>${!keeperQueuesAvailable() ? `<p class="mut">To see who is asking and let them in, sign in with 2-step first. <a href="#security">Sign-in and security</a></p>` : JOINQ[a.id] === null ? '<p class="mut">We couldn’t check who is asking to join.</p><button type="button" class="q" data-queue-retry="join">Try again</button>' : (JOINQ[a.id] || []).length ? `<ul class="lst">${JOINQ[a.id].map(r => `<li class="it2"><b>${esc(r.name || r.email)}</b> <span class="mut">${esc([r.relation, r.email, fmt(r.created_at)].filter(Boolean).join(' · '))}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}<div class="row"><button type="button" data-jr="${esc(r.id)}" data-do="approve">Let them join</button><button type="button" class="q" data-jr="${esc(r.id)}" data-do="decline">Decline</button></div></li>`).join('')}</ul><p class="mut">Joining lets them explore and suggest as a family member. Which person they are in the family, and editing, are separate choices.</p>` : '<p class="mut">Nobody is waiting.</p>'}<p id="jrS" class="mut" role="status" tabindex="-1"></p></section>
   <section class="box"><h2 id="queue-pond-title" tabindex="-1">From family</h2>
    ${NEWF[a.id] === null ? '<p class="mut">We couldn’t check for new contributions.</p><button type="button" class="q" data-queue-retry="pond">Try again</button>' : ''}<ul class="lst"><li><a class="it" href="#a/${esc(a.code)}/pond"><b>New from family</b><span class="mut">${NEWF[a.id] ? NEWF[a.id] + ' new · ' : ''}Pictures, stories and corrections</span></a></li>
     <li><a class="it" href="#a/${esc(a.code)}/reviews"><b>Choose pictures</b><span class="mut">${waiting(a) ? waiting(a) + ' waiting' : 'Nothing waiting'}</span></a></li></ul></section>
   <section class="box"><h2>People</h2><ul class="lst"><li><a class="it" href="#a/${esc(a.code)}/family"><b>Invitations and who can add</b><span class="mut">Invite someone, stop an invite, make a new sign-in link</span></a></li>${SITE[a.code] ? `<li><a class="it" href="${SITE[a.code]}share-branches.html?share=off"><b>Share part of this Wheel</b><span class="mut">A link to one half or one quarter</span></a></li>` : ''}</ul><p class="mut">You are the ${esc((ROLE[a.role] || a.role).toLowerCase())} of this Wheel.</p></section>
   ${succSection(a)}
   <section class="box ff-money"><h2>Sponsorship</h2><p class="mut">Sponsoring or supporting this Wheel never changes who can see or edit it.</p><p>Online payments are paused. <a href="/pricing/">View prices</a></p></section></div>`);
}
function archHome(a) {
  if (a.keeper) { manage(a); return; }
  home(); document.getElementById('f-' + a.code)?.focus();   // someone who doesn't look after the family: its row in the list
}
function reviewList(a) {
  const rs = reviews(a);
  const row = r => `<li><a class="it" id="r-${esc(r.sl.id)}" href="#a/${esc(a.code)}/reviews/${esc(r.sl.id)}"><b>${esc(r.sl.label)}</b><span class="mut">${r.sl.kind === 'pre' ? 'Check our pick' : 'Choose a picture'}${r.p ? ' · ' + esc(choiceText(r.sl, r.p)) : ''}</span>${chip(r.p)}</a></li>`;
  const w = rs.filter(r => !r.p), d = rs.filter(r => r.p);
  view('Choose pictures', `<p class="mut">Pictures for the stories on your archive. Nothing changes on your archive until the Four Frogs Family team has checked your choice.</p>
   ${rs.length ? `<section class="box"><h2>Waiting for you (${w.length})</h2>${w.length ? `<ul class="lst">${w.map(row).join('')}</ul>` : '<p class="mut">Nothing waiting. Thank you!</p>'}</section>
   <section class="box"><h2>Your choices (${d.length})</h2>${d.length ? `<ul class="lst">${d.map(row).join('')}</ul>` : '<p class="mut">None yet.</p>'}</section>` : '<section class="box"><p class="mut">Nothing to review right now.</p></section>'}`);
  if (lastList) { const el = document.getElementById(lastList); if (el) el.focus(); lastList = null; }
}
function credit(c) { const s = safeUrl(c.source); return `<span class="mut">${esc([c.credit, c.licence].filter(Boolean).join(' · '))}${s ? ` · <a href="${esc(s)}" target="_blank" rel="noopener noreferrer">original source ↗</a>` : ''}</span>`; }
const safeStory = u => /^\/(?:georgeson-hiam|harris-ledford-archive)\/[\w.\-]+\.html(\?[\w=&]*)?$/.test(u || '') ? u : '';
// Clippings kept in the Georgeson–Hiam private store open through the archive's own 10-minute links, never as files here.
const CLIPS = 'https://nxxbizvubhudwqahkgbg.supabase.co/functions/v1/gh-clipping-links';
let clipFor = {};
async function loadClips(cands) {
  clipFor = {};
  const names = [...new Set(cands.map(c => c.clip).filter(n => /^img-[a-z0-9]{10}\.jpg$/.test(n || '')))]; if (!names.length) return;
  const got = await fetch(CLIPS + '?n=' + names.join(','), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
  names.forEach(n => { const u = got[n];
    if (typeof u === 'string' && u.startsWith('https://nxxbizvubhudwqahkgbg.supabase.co/')) clipFor[n] = u;
    document.querySelectorAll(`img[data-clip="${n}"]`).forEach(i => { if (clipFor[n]) i.src = clipFor[n]; else i.closest('button').outerHTML = '<p class="mut">The clipping didn’t load. Reload the page to try again.</p>'; }); });
}
const candImg = c => c.clip ? `<img class="whole" data-clip="${esc(c.clip)}" alt="">` : `<img${c.whole ? ' class="whole"' : ''} src="${esc(safeImg(c.img))}" alt="" loading="lazy">`;
function story(sl) { const st = sl.story; if (!st) return ''; const u = safeStory(st.url);
  return `<section class="box"><h2>What this picture is for</h2><p>The story ${u ? `<a href="${esc(u)}">${esc(st.title)}</a>` : `<b>${esc(st.title)}</b>`}${st.where ? ' on the ' + esc(st.where) : ''}${st.when || st.place ? ` (${esc([st.place, st.when].filter(Boolean).join(', '))})` : ''}.</p>${st.excerpt ? `<p class="mut">${esc(st.excerpt)}</p>` : ''}</section>`; }
function zoom(a, sl, c) { const d = $('zoomDlg'); $('zImg').src = c.clip ? clipFor[c.clip] || '' : safeImg(c.full || c.img); $('zImg').alt = c.title; $('zT').textContent = c.title; $('zC').innerHTML = credit(c); d.showModal(); $('zX').focus(); }
function reviewItem(a, slot) {
  const r = reviews(a).find(x => x.sl.id === slot); if (!r) { reviewList(a); return; }
  const { sl, p } = r, pre = sl.kind === 'pre', dis = busy ? ' disabled' : '';
  const picked = id => p && (p.choice === id || (pre && id === 'c1' && p.choice === 'keep'));
  const none = p && (p.choice === 'none' || p.choice === 'drop');
  const all = reviews(a), at = all.indexOf(all.find(x => x.sl.id === slot)), next = [...all.slice(at + 1), ...all.slice(0, at)].find(x => !x.p);
  view(sl.label, `<p class="mut">${esc(sl.context || (pre ? 'We think this picture fits. Choose it, or say none of these and we’ll look again.' : ''))}</p>
   ${p ? `<p class="saved" role="status">${chip(p)} Your choice: <b>${esc(choiceText(sl, p))}</b>, ${esc(fmt(p.created_at))}. ${p.status === 'picked' ? 'The team has it now.' : 'The team checks it next.'} You can change it; your newest choice counts.</p>` : ''}
   ${story(sl)}
   <div class="cands">${sl.cands.map(c => `<div class="cand${picked(c.id) ? ' on' : ''}">${pre ? '<span class="tag">Our pick</span>' : ''}<button type="button" class="zoom" data-zoom="${esc(c.id)}" aria-label="Enlarge: ${esc(c.title)}">${candImg(c)}</button>${c.tag ? `<span class="tag">${esc(c.tag)}</span>` : ''}<b>${esc(c.title)}</b>${c.note ? `<span class="mut">${esc(c.note)}</span>` : ''}${credit(c)}
     <button type="button" data-a="${esc(a.code)}" data-s="${esc(sl.id)}" data-c="${pre ? 'keep' : esc(c.id)}" aria-pressed="${!!picked(c.id)}"${dis}>${picked(c.id) ? '✓ Chosen' : 'Choose this'}</button></div>`).join('')}</div>
   <div class="none row"><button type="button" class="q" data-a="${esc(a.code)}" data-s="${esc(sl.id)}" data-c="${pre ? 'drop' : 'none'}" aria-pressed="${!!none}"${dis}>${none ? '✓ None of these' : 'None of these'}</button>${next ? `<a class="nextpick" href="#a/${esc(a.code)}/reviews/${esc(next.sl.id)}">Next: ${esc(next.sl.label)} →</a>` : ''}</div>
   <section class="box"><label for="note">Note for the team about this picture (optional)</label><textarea id="note" maxlength="2000"></textarea><div class="row"><button type="button" class="q" id="saveNote" data-a="${esc(a.code)}" data-slot="${esc(sl.id)}">Save note</button><span class="mut" id="noteS" role="status"></span></div><p class="mut">Sent with your choice, or on its own with Save note. Please keep private details about living relatives out of notes.</p></section>
   <div id="say" role="status"></div>`, [`a/${a.code}/reviews`, 'All pictures']);
  loadClips(sl.cands);
}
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
function security() {
  view('Sign-in and security', `<div class="grid">
   <section class="box"><h2>Password</h2><form id="pwF" novalidate><label for="p1">New password (at least 10 characters, with letters and numbers)</label><input id="p1" type="password" autocomplete="new-password"><label for="p2">Type it again</label><input id="p2" type="password" autocomplete="new-password"><div class="row"><button type="submit">Change password</button></div></form><p id="pwS" role="status" class="mut"></p></section>
   <section class="box"><h2>2-step sign-in <span class="s ${FACTORS.length ? 'ok">On' : 'unk">Off'}</span></h2>${FACTORS.length ? `<p>Your authenticator app gives a code each time you sign in.</p><p class="mut">To turn it off or move it to a new phone, write to <b>ribbit@fourfrogs.family</b>.</p>`
     : `<p>A code from an authenticator app, as well as your password. Team pages need it.</p><div class="row"><button type="button" id="enrol">Turn on 2-step</button></div><div id="enBox" hidden><img id="qr" alt="Code to scan with your authenticator app" width="200" height="200"><p class="mut">Or type this key into the app: <code id="secret"></code></p><form id="enF" novalidate><label for="ec">6-digit code from the app</label><input id="ec" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6"><div class="row"><button type="submit">Turn on</button></div></form></div><p id="enS" role="status" class="mut"></p>`}</section>
   <section class="box"><h2>Devices</h2><p class="mut">Signed in somewhere you shouldn’t be?</p><div class="row"><button type="button" class="q" id="outAll">Sign out on every device</button></div></section>
</div>`);
  $('pwF').addEventListener('submit', async e => { e.preventDefault(); const a = $('p1').value, b = $('p2').value;
    if (a.length < 10 || !/[A-Za-z]/.test(a) || !/\d/.test(a)) { $('pwS').textContent = 'Please use at least 10 characters, with letters and numbers.'; $('p1').focus(); return; } if (a !== b) { $('pwS').textContent = 'The two passwords don’t match.'; return; }
    const { error } = await sb.auth.updateUser({ password: a }); $('p1').value = $('p2').value = '';
    $('pwS').textContent = error ? 'That didn’t save. Please try a different password.' : 'Password changed.'; });
  $('outAll').addEventListener('click', async () => { await FFF.signOut('global'); forgetFamily(); location.replace('/sign-in/'); });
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
function download_() {
  const q = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; };
  const rows = [['archive', 'kind', 'when', 'picture', 'choice', 'text']];
  for (const a of ARCS.filter(x => x.keeper)) { (PICKS[a.id] || []).forEach(r => rows.push([a.name, 'picture choice', r.created_at, r.slot, r.choice, r.note || ''])); (NOTES[a.id] || []).forEach(n => rows.push([a.name, 'note', n.created_at, '', '', n.body])); }
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\r\n')], { type: 'text/csv' });
  const l = document.createElement('a'); l.href = URL.createObjectURL(blob); l.download = 'my-four-frogs-account.csv'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000);
}
// ---------- routing ----------
function render() {
  window.FFPond?.invalidate();
  const h = decodeURIComponent(location.hash.slice(1) || 'home');
  const m = h.match(/^a\/([A-Z0-9]{1,12})(?:\/(reviews|pond|family|manage)(?:\/([a-z0-9-]{1,40}))?)?$/);
  ARC = m ? ARCS.find(a => a.code === m[1]) || null : ARC;
  if (m && !ARC) { location.replace('#home'); return; }
  menu(false); rail();
  $('rail').hidden = $('acctBtn').hidden = !!CLOSING;
  if (CLOSING && h !== 'download') closingView();
  else if (TERMS && !/^(profile|prefs|notify|security|privacy|help|download|support|close)$/.test(h)) agree();
  else if (m) { const [, , sec, sub] = m;
    if (sec === 'pond' && ARC.keeper) { if (sub) FFPond.batch(ARC, sub); else FFPond.list(ARC); }
    else if (sec === 'family' && ARC.keeper) FFPond.family(ARC);
    else if (sec === 'reviews' && ARC.keeper) { if (sub) reviewItem(ARC, sub); else reviewList(ARC); } else archHome(ARC); }
  else if (/^ask\/[A-Z]{2,6}$/.test(h)) askView(h.slice(4));
  else { const V = { profile: details, prefs: details, notify: details, security, invitations, privacy, help: privacy, download: CLOSING ? download : privacy, support, close: closeAcct, start };
    (V[h] || home)(); }
  const t = M().querySelector('h1')?.textContent || 'My account'; document.title = t + ' | Four Frogs Family';
}
// an older address lands on its own part of the page it moved to
function toPart() { const p = PART[curHash()], h = p && p[1] && $(p[1]); if (!h) return false; h.scrollIntoView(); h.focus({ preventScroll: true }); return true; }
window.addEventListener('hashchange', e => {
  if (!USER || $('shell').hidden) return;
  const old = decodeURIComponent((e.oldURL.split('#')[1]) || ''); const om = old.match(/^a\/[A-Z0-9]+\/reviews\/([a-z0-9-]+)$/);
  lastList = om && /\/reviews$/.test(location.hash) ? 'r-' + om[1] : null; // only a return to the list keeps the place; the next story opens at its top
  const now = location.hash.slice(1); if (now === 'close' && old !== 'close' && old !== 'download') closeFrom = old || 'home';
  const back = !!lastList; if (!back) window.scrollTo(0, 0); render(); if (!back) { const l = clBack && [...document.querySelectorAll('a[href="#close"]')].find(x => x.getClientRects().length); clBack = false; if (l) l.focus(); else if (!toPart() && document.activeElement?.parentElement?.parentElement?.className !== 'fams') M().focus({ preventScroll: true }); } });

(async () => {
  const w = await FFF.where();
  if (w === 'signin' || w === 'newpw' || w === 'mfa') { location.replace('/sign-in/?next=' + encodeURIComponent('/account/' + location.hash)); return; }
  sb = FFF.sb; USER = (await sb.auth.getUser()).data.user;
  if (!USER) { location.replace('/sign-in/'); return; }
// Local review candidate. Preserve in-progress controls across a valid return.
function watchAccess(sb, identity, check, invalidate, resume) {
  let generation = 0, stopped = false, checking = false;
  // An intentional sign-out that leaves only a non-private message on screen (account closed, D3) stops this guard.
  window.__ffGuardDone = () => { stopped = true; clearTimeout(renewal); clearTimeout(expiry); screen?.remove(); screen = null; };
  const body = document.body;
  const display=body.style.getPropertyValue('display'), priority=body.style.getPropertyPriority('display');
  function reveal(){
    if(display)body.style.setProperty('display',display,priority);else body.style.removeProperty('display');
    body.inert=false;body.hidden=false;
  }
  let screen, renewal, expiry;
  // Bound the lifetime of the currently rendered private view. Never run when hidden.
  function arm(){
    clearTimeout(renewal); clearTimeout(expiry);
    if(stopped || document.hidden || screen || body.hidden)return;
    renewal=setTimeout(()=>verify(true),25000);
    expiry=setTimeout(()=>{if(!stopped)pause()},30000);
  }
  function pause(){
    if(stopped)return;
    hold(); checking=false;
    screen=document.createElement('main');
    const retry=document.createElement('button');
    retry.textContent='Check access again';retry.id='recheckAccess';
    retry.onclick=verify;
    screen.append('Please check your access before continuing. ',retry);
    document.documentElement.append(screen);
  }
  function hold(){
    clearTimeout(renewal);clearTimeout(expiry);screen?.remove();screen=null;
    generation++;checking=false;
    body.style.setProperty('display','none','important');
    body.hidden = true;
    body.inert = true;
  }
  function lock(){
    if(stopped) return;
    stopped=true; hold(); invalidate();
    const box=document.createElement('main'), msg=document.createElement('p'), retry=document.createElement('button');
    msg.textContent='Please check your access before continuing.';
    retry.textContent='Reload page';
    retry.onclick=()=>location.reload();
    box.append(msg,retry); body.replaceChildren(box);
    document.title='Check access | Four Frogs Family';
    reveal();
  }
  async function verify(quiet=false){
    if(stopped || document.hidden) return;
    quiet=quiet===true;
    if(!quiet)hold();
    checking=true;
    const stamp=generation;
    const timer=setTimeout(()=>{if(stamp===generation)pause()},15000);
    try{
      const u=await sb.auth.getUser();
      const m=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      const valid=!u.error && u.data?.user?.id===identity && !m.error && m.data &&
        (m.data.nextLevel!=='aal2'||m.data.currentLevel==='aal2') && await check(m.data.currentLevel);
      if(stopped||stamp!==generation||document.hidden)return;
      if(!valid)return pause();
      if(!quiet&&resume)resume();
      reveal();arm();
    }catch { if(stamp===generation)pause(); }
    finally{clearTimeout(timer); if(stamp===generation)checking=false;}
  }
  window.addEventListener('pagehide',hold);
  window.addEventListener('pageshow',e=>{if(e.persisted)verify()});
  document.addEventListener('visibilitychange',()=>{if(!stopped){if(document.hidden)hold();else verify();}});
  sb.auth.onAuthStateChange((event,s)=>{
    if(stopped)return;
    if(event==='SIGNED_OUT'||s?.user?.id!==identity){lock();return;}
    if(event!=='INITIAL_SESSION'){
      hold();const epoch=generation;setTimeout(()=>{if(epoch===generation)verify()},0);
    }
  });
  window.addEventListener('focus',()=>{if(!stopped && !document.hidden && !checking && !screen)verify()});
  arm();
  return {lock,active:()=>!stopped,epoch:()=>generation};
}

  const access=watchAccess(sb,USER.id,async level=>{
    if(level!==AAL?.currentLevel)return false;
    const m=await sb.from('archive_membership').select('archive_id, role, status, expires_at, ended_at').eq('user_id', USER.id);
    const contributors=ARCS.filter(a=>a.role==='contributor');
    if(contributors.length){
      const t=await FFF.fn('contribute',{op:'targets'},{expectedUser:USER.id,timeout:12000});
      if(!t.ok || !contributors.every(a=>t.data.archives?.some(x=>x.id===a.id&&x.code===a.code)))return false;
    }
    return !m.error && ARCS.filter(a=>a.role!=='contributor').every(a=>m.data?.some(r=>r.archive_id===a.id &&
      r.role===a.role && r.status==='active' && r.ended_at===null && (r.expires_at===null||Date.parse(r.expires_at)>Date.now())));
  },()=>{window.FFPond?.invalidate(); ARC=null; ARCS=[]; AAL=null;},()=>{
    if(!document.querySelector('.famp,.part') && /^#a\/[^/]+\/(pond|family)(\/|$)/.test(location.hash))render();
  });
  if (window.FFPond) FFPond.init({ access, sb, esc, fmt, view, aal2: () => !!(AAL && AAL.currentLevel === 'aal2'), arc: () => ARC, rerender: async () => { await load(); rail(); } });
  await load(); if(!access.active())return; $('gate').remove(); $('signOut').hidden = $('shell').hidden = false; render(); toPart();
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && !leaving) { forgetFamily(); location.replace('/sign-in/'); } });
})();
}
