// Add something (First Family Contributions, Halley's directive 14 Dec 2026; brief §2, API contract v1).
// Capture now, organize later. A signed-in relative photographs things (camera, gallery, files, drag-drop), groups
// pictures into "things" (front/back/pages/sides), optionally says what it is, answers two privacy questions, and sends.
// Files go straight from this browser into the archive's private storage through the `contribute` function; this page
// never holds anything that isn't the visitor's own. The receipt counts only what the archive verified as stored.
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
// The six everyday starters (Council's Set A, Halley's pick 31 Dec 2026): reminders of what a family has, never a required
// choice. [the kind the archive stores, name, examples, drawing]. A date or event is stored as a memory with its date.
const STARTERS = [
  ['photograph', 'A photo', 'A school picture, a slide, one from your phone',
    '<rect x="17" y="6" width="25" height="25" rx="2" fill="#c9b0cc" transform="rotate(8 29 18)"/><rect x="6" y="13" width="28" height="29" rx="2" fill="#fff"/><rect x="10" y="17" width="20" height="17" fill="#f1e7cf"/><ellipse cx="20" cy="24" rx="4.5" ry="5.5" fill="#cad942"/>'],
  ['date', 'A date or event', 'A birthday, a move, a first job',
    '<rect x="6" y="8" width="29" height="29" rx="3" fill="#fff"/><path d="M6 11a3 3 0 0 1 3-3h23a3 3 0 0 1 3 3v6H6z" fill="#cad942"/><path d="M14 5v6M27 5v6M12 23h5M22 23h5M12 30h5"/><rect x="22" y="28" width="21" height="14" rx="2" fill="#e2a45c"/><path d="M29 28v-3h7v3"/>'],
  ['memory', 'Something someone said', 'A nickname, a joke, the way they laughed',
    '<path d="M7 9h32a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H21l-9 8v-8H7a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3z" fill="#c9b0cc"/><path d="M12 18h20M12 24h12"/><path d="M30 40l12-12 3 3-12 12-4 1z" fill="#cad942"/>'],
  ['document', 'A paper worth keeping', 'A report card, a letter, a page in a family Bible',
    '<rect x="11" y="6" width="26" height="24" fill="#fff"/><path d="M16 12h16M16 17h16M16 22h9"/><path d="M5 20l19 13 19-13v21H5z" fill="#f1e7cf"/><path d="M5 41l14-11M43 41L29 30"/>'],
  ['recipe', 'From the kitchen', 'A recipe card, the change nobody wrote down',
    '<rect x="5" y="10" width="30" height="24" rx="2" fill="#fff"/><path d="M5 17h30" stroke="#e2a45c"/><path d="M10 23h17M10 28h11"/><circle cx="29" cy="29" r="3.4" fill="#e2a45c" stroke="none" opacity=".7"/><ellipse cx="34" cy="37" rx="7" ry="5" fill="#cad942"/><path d="M39 33l6-9"/>'],
  ['treasure', 'Something they kept', 'A tool, a framed medal, a box of photos',
    '<path d="M6 26h36v16H6z" fill="#e2a45c"/><path d="M6 32h36M20 32v4h8v-4"/><path d="M8 20l22-9a6 6 0 1 1 8 5l-4-4-3 3 1 3-22 8a3 3 0 0 1-2-6z" fill="#c9b0cc"/>'],
];
const drawing = b => `<svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" fill="none" stroke="#351f38" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${b}</svg>`;
const NAMES = { photograph: 'A photo', document: 'A paper', recipe: 'A recipe', treasure: 'Something they kept', memory: 'A memory', collection: 'A collection', date: 'A date or event', other: 'Something else' };
const HINT = { photograph: 'Writing on the back? Take the front, then the back.', recipe: 'Writing on the back? Take the front, then the back.', document: 'Several pages? Take each page in order.', memory: 'No picture needed. Write it below.', treasure: 'Several things together? Start with one photo of everything.', collection: 'Take one photo of everything together. You can point out the pieces later.' };
const ROLES = [['front', 'Front'], ['back', 'Back'], ['angle', 'Another side'], ['page', 'Page'], ['related', 'Goes with it'], ['whole_collection', 'Everything together']];
const OK_TYPE = /^(image\/(jpeg|png|heic|heif|webp|tiff)|application\/pdf)$/;
const EXT_TYPE = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', tif: 'image/tiff', tiff: 'image/tiff', pdf: 'application/pdf' };
const MAX = 50 * 1024 * 1024, GUEST_MAX = 15 * 1024 * 1024, GUEST_HOUR = 20;  // guests: 15 MB a file, 20 files an hour (0040)
const YN = [['yes', 'Yes'], ['no', 'No'], ['not_sure', 'Not sure']];

let sb = null, TARGETS = [], D = null, PREFS = {}, CUR = null, sending = false, urls = new Map();

// ---------- Bigger text (same key as every other page) ----------
function bigText(on) { document.documentElement.classList.toggle('ff-big', on); $('big').setAttribute('aria-pressed', String(on)); $('big').textContent = on ? 'Normal text' : 'Bigger text'; }
try { bigText(localStorage.getItem('ff-bigger-text') === '1'); } catch { bigText(false); }
$('big').addEventListener('click', () => { const on = !document.documentElement.classList.contains('ff-big'); try { localStorage.setItem('ff-bigger-text', on ? '1' : '0'); } catch {} bigText(on); if (D && !$('form').hidden) tiles(); });

// ---------- draft ----------
const newItem = kind => ({ cid: uuid(), kind: kind || '', title: '', date_text: '', place_text: '', people_text: '', people_unsure: false, memory_text: '', difference_note: '', files: [] });
const newDraft = () => ({ owner, id: uuid(), archive_id: (D && D.archive_id) || PREFS.archive_id || null, status: 'editing', items: [], gone: [], cur: newItem(''), batch_id: null, receipt_code: null, receipt: null, created: Date.now() });
let owner = '', ended = false;
// Guest (no account; Halley 19 Dec, backend 0039): someone who reached a family's site by its link, card or code word
// may send to that family's Frog Pond with a guest key from `contribute`. The key lives on this device only, is good
// for that one archive, and reads back nothing but this device's own reference numbers.
let GUEST = null;
const GSTORE = c => 'ff-guest:' + c;
const guestOk = (c, g) => g && /^ffg_[A-Za-z0-9_-]{43}$/.test(g.key) ? { code: c, key: g.key, name: String(g.name || '').slice(0, 120), relation: String(g.relation || '').slice(0, 80), t: +g.t || Date.now(), dead: !!g.dead } : null;
// A phone is often shared (Council, 31 Dec 2026). GSTORE keeps the person who used it last, GMORE everyone before them.
// Being remembered here opens nothing by itself: only this visit (GME, this tab, gone after half an hour unused) or
// typing the same name again opens someone's draft. Nobody else's name, pictures or words are shown.
const GMORE = c => 'ff-guest-more:' + c, GME = c => 'ff-guest-me:' + c, GIDLE = 30 * 60 * 1000;
const guestId = g => g.key.slice(4, 16);
function guestList(c) {
  const read = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, more = read(GMORE(c));
  return [read(GSTORE(c)), ...(Array.isArray(more) ? more : [])].map(g => guestOk(c, g)).filter(Boolean);
}
const guestAll = c => guestList(c).filter(g => !g.dead);   // dead = the archive no longer takes this key; its draft waits for the same name (guestStart)
const guestHas = g => guestAll(g.code).some(x => x.key === g.key);
function guestKeep(c, list) {   // an empty list keeps which family, and no key
  const [a, ...more] = list.map(g => ({ key: g.key, name: g.name, relation: g.relation, t: g.t, ...(g.dead ? { dead: 1 } : {}) }));
  try { localStorage.setItem(GSTORE(c), JSON.stringify(a || { key: null })); if (more.length) localStorage.setItem(GMORE(c), JSON.stringify(more)); else localStorage.removeItem(GMORE(c)); } catch {}
}
const guestDrop = g => { guestKeep(g.code, guestList(g.code).filter(x => x.key !== g.key)); try { if ((sessionStorage.getItem(GME(g.code)) || '').includes(guestId(g))) sessionStorage.removeItem(GME(g.code)); } catch {} };   // this visit's mark goes only if it is theirs
const guestRefused = g => guestKeep(g.code, guestList(g.code).map(x => x.key === g.key ? { ...x, dead: true } : x));
const guestStamp = () => { if (GUEST && !ended) try { sessionStorage.setItem(GME(GUEST.code), JSON.stringify({ id: guestId(GUEST), t: Date.now() })); } catch {} };
function guestMe(c) { try { const m = JSON.parse(sessionStorage.getItem(GME(c)) || 'null'); return m && Date.now() - m.t < GIDLE && guestAll(c).find(g => guestId(g) === m.id) || null; } catch { return null; } }
const sameName = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const guestNamed = (c, name, list = guestAll(c)) => sameName(name) && list.find(g => sameName(g.name) === sameName(name)) || null;
const guestLost = (c, name) => guestNamed(c, name, guestList(c).filter(g => g.dead));
function guestUse(g) {   // this person, in this tab, from now on
  guestKeep(g.code, [{ ...g, t: Date.now() }, ...guestList(g.code).filter(x => x.key !== g.key)]);
  GUEST = guestAll(g.code).find(x => x.key === g.key) || null; if (!GUEST) return false;
  owner = 'guest:' + g.code + ':' + guestId(g); guestStamp(); return true;
}
// Nothing waits here for ever (Security, 31 Dec 2026): 30 days unused, or more than ten people for one family, and the
// one unused longest goes with their draft and pictures. The key goes only once the pictures have.
const GDAYS = 30 * 24 * 60 * 60 * 1000, GMOST = 10, guestDraft = g => 'contribution:v2:guest:' + g.code + ':' + guestId(g);
async function guestSweep(c) {
  const all = guestList(c); if (!all.length) return;
  guestKeep(c, all);   // an entry from before this rule starts its thirty days now
  const keep = new Set(all.filter(g => Date.now() - g.t < GDAYS).sort((a, b) => b.t - a.t).slice(0, GMOST).map(g => g.key));
  for (const g of all) if (!keep.has(g.key)) try { await FFQ.wipe(guestDraft(g)); guestDrop(g); } catch {}
}
// The same person with a new key: their draft and pictures move to it. What the old key had begun to send starts again.
async function guestCarry(from, to) {
  await FFQ.move(guestDraft(from), guestDraft(to), d => {
    const again = f => ({ ...f, state: 'new', why: null, code: null, tried: false }), it = x => ({ ...x, files: x.files.map(again) });
    return { ...d, owner: 'guest:' + to.code + ':' + guestId(to), id: uuid(), blob_id: d.blob_id || d.id, status: 'editing', batch_id: null, items: d.items.map(it), cur: it(d.cur) };
  });
  guestDrop(from);
}
async function cfn(body, opts) {
  if (!GUEST) return FFF.fn('contribute', body, { expectedUser: owner, ...(opts || {}) });
  if (!guestHas(GUEST)) return { ok: false, status: 401, data: { error: 'not_signed_in' } };
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), (opts && opts.timeout) || 30000);
  try {
    const r = await fetch(FFF.url + '/functions/v1/contribute', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: FFF.key, 'X-FF-Guest': GUEST.key }, body: JSON.stringify(body || {}), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    let data = null; try { data = await r.json(); } catch {}
    if (r.status === 401 && data?.error === 'not_signed_in') guestRefused(GUEST);   // a clear no, not a passing fault
    return { ok: r.ok, status: r.status, data: data || {} };
  } catch { return { ok: false, status: 0, data: { error: 'network' } }; } finally { clearTimeout(t); }
}
// Guest upload (backend 0041, Security M-1): no signed upload URL; the file goes to the function, which reads at most
// 15 MB and stores it only when size, SHA-256 and kind match what was declared.
async function guestPut(f, blob) {
  await sameSession();
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 120000);
  let r;
  try {
    r = await fetch(FFF.url + '/functions/v1/contribute?op=put&batch_id=' + encodeURIComponent(D.batch_id) + '&client_file_id=' + encodeURIComponent(f.fid),
      { method: 'POST', headers: { 'Content-Type': f.mime, apikey: FFF.key, 'X-FF-Guest': GUEST.key }, body: blob, signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
  } catch { throw Object.assign(new Error('network'), { code: 'network' }); } finally { clearTimeout(t); }
  await sameSession();
  if (r.ok) return;
  let code = 'server'; try { code = (await r.json()).error || code; } catch {}
  if (r.status === 401 && code === 'not_signed_in') guestRefused(GUEST);
  throw Object.assign(new Error(code), { code: code === 'not_stored' ? 'network' : code });  // not_stored: ask again and resend
}
const draftKey = () => 'contribution:v2:' + owner;
const blobKey = id => draftKey() + ':' + (D.blob_id || D.id) + ':' + id;   // blob_id: a draft carrying on with pictures an earlier one couldn't send
const save = () => (guestStamp(), !owner || ended || D?.owner !== owner || D.status === 'sent' ? Promise.resolve() :
  FFQ.set(draftKey(), D).catch(() => say('Keep this page open. The browser could not save your draft.', true)));
function stopSession() {
  if (ended) return;
  ended = true; document.body.hidden = true;
  urls.forEach(u => URL.revokeObjectURL(u)); urls.clear();
  location.reload();
}
async function sameSession() {
  if (GUEST) { if (ended || !guestHas(GUEST)) { stopSession(); throw Object.assign(new Error('Session changed'), {code:'not_signed_in'}); } return; }
  const session = (await sb.auth.getSession()).data.session;
  if (ended || !owner || session?.user?.id !== owner) {
    stopSession(); throw Object.assign(new Error('Session changed'), {code:'not_signed_in'});
  }
}
let releaseQueue;
window.addEventListener('pagehide', () => {
  document.body.hidden = true; ended = true; releaseQueue?.();
});
async function singleWriter() {
  if (!navigator.locks) { FFQ.memoryOnly(); return true; }
  return new Promise(resolve => {
    navigator.locks.request(draftKey(), {ifAvailable:true}, lock => {
      if (!lock || ended) { resolve(false); return; }
      return new Promise(done => { releaseQueue = done; resolve(true); });
    }).catch(()=>resolve(false));
  });
}
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
const hasContent = it => it.files.length || ['title', 'date_text', 'place_text', 'people_text', 'memory_text', 'difference_note'].some(k => (it[k] || '').trim());
const allItems = () => D.items.concat(hasContent(D.cur) ? [D.cur] : []);
// ---------- taken out, not lost: a removed picture or thing can go back to its own place until the draft is sent ----------
const goneN = () => (D.gone || []).length + (D.cur.gone || []).length;
const keptN = () => allItems().length || goneN();   // what a family switch or a new visit must never drop
// back to its place: just before the nearest neighbour that used to come after it, or else after the one before it
function putAt(list, x, order, id) {
  const at = order.indexOf(id(x)), find = k => list.findIndex(y => id(y) === order[k]);
  for (let i = at + 1; i < order.length; i++) { const j = find(i); if (j >= 0) { list.splice(j, 0, x); return; } }
  for (let i = at - 1; i >= 0; i--) { const j = find(i); if (j >= 0) { list.splice(j + 1, 0, x); return; } }
  list.unshift(x);
}
// the current thing is being replaced: pictures taken out of it move to the list of things taken out
function stash(it, all) {
  if (!(it.gone || []).length || (!all && hasContent(it))) return;
  (D.gone ||= []).push(...it.gone.map(g => ({ it: { ...newItem(''), files: [g.f] }, order: D.items.map(x => x.cid) }))); it.gone = [];
}
function goneList(id, after, rows) {
  let ul = $(id); if (!ul) { ul = document.createElement('ul'); ul.id = id; ul.className = 'gone'; ul.setAttribute('aria-label', 'Taken out'); $(after).after(ul); }
  ul.hidden = !rows.length;
  ul.innerHTML = rows.map((n, i) => `<li><span class="w">Taken out: <b>${esc(n)}</b></span><button type="button" class="q sm" data-back="${i}" aria-label="Put back ${esc(n)}">Put back</button><button type="button" class="t sm" data-bin="${i}" aria-label="Delete ${esc(n)} from this device">Delete</button></li>`).join('');
}
const thingName = it => it.title || it.files[0]?.name || (it.memory_text || '').trim().slice(0, 40) || kindName(it.kind);
function gone() { goneList('goneP', 'thumbs', (D.cur.gone || []).map(g => g.f.name)); goneList('goneT', 'doneW', (D.gone || []).map(g => thingName(g.it))); }
const kindName = k => NAMES[k] || 'Thing';
const plural = (n, a, b) => `${n} ${n === 1 ? a : (b || a + 's')}`;

// ---------- page states ----------
function show(id) { for (const s of ['gate', 'out', 'held', 'form', 'before', 'sending', 'receipt']) $(s).hidden = s !== id; if (CLEARS.includes(id)) $(id).append(clearBox()); barOn(); }
// Next thing / Send, Back / Send now and Send the rest / Try again share two fixed places at the foot of the screen (Halley: buttons never move)
function barOn() { document.documentElement.classList.toggle('ff-bar-on', !$('form').hidden && !$('bar').hidden || !$('before').hidden || !$('sending').hidden && !$('failRow').hidden); }
// a field reached with Tab is never left behind the bar
document.addEventListener('focusin', e => { if ($('main').contains(e.target) && !e.target.closest('.bar')) requestAnimationFrame(() => e.target.scrollIntoView({ block: 'nearest' })); });
for (const [l, x] of [['back', 'go'], ['without', 'retry']]) { const row = $(x).parentElement; row.classList.add('bar'); row.prepend($(l)); }

// No archive to add to (19 Dec): keepers and members made before the 18+ question have never answered it, and
// adding needs it (contribute_role). Ask once, then look again. Otherwise point to Ask to join for the family card
// this visit came from (a hint only, never access; no family list, RC03), or to the link their family shared.
const ASK_NAMES = { GH: 'the Georgeson–Hiam family', HLA: 'the Harris–Ledford family' };
// A share link shows part of an archive under those families' names ("The Rosenow family"). branch-share.js keeps the
// choice in this tab, so this page goes by the same name (Halley 23 Dec 2026). Words only: it never decides who receives anything.
const HOMES = { GH: '/georgeson-hiam/', HLA: '/harris-ledford-archive/' };
const SHARE_NAMES = { GH: { georgeson: 'Georgeson', rosenow: 'Rosenow', hiam: 'Hiam', berg: 'Berg' }, HLA: { harris: 'Harris', lunsford: 'Lunsford', ledford: 'Ledford', gibson: 'Gibson' } };
function shareName(code) {
  const all = SHARE_NAMES[code]; if (!all) return '';
  let keys = []; try { keys = (sessionStorage.getItem('ff-share:' + HOMES[code]) || '').split(',').filter(k => Object.hasOwn(all, k)); } catch {}
  if (!keys.length || keys.length >= Object.keys(all).length) return '';
  const n = keys.map(k => all[k]);
  return (n.length > 1 ? n.slice(0, -1).join(', ') + ' & ' + n[n.length - 1] : n[0]) + ' family';
}
const famOf = code => shareName(code) ? 'the ' + shareName(code) : ASK_NAMES[code];
// Back to the archive page this visit came from, when that is certain
function backLink() {
  const { codes, sure } = guestCodes(), code = codes[0]; if (!sure || !ASK_NAMES[code]) return;
  let to = HOMES[code];
  // Never back to an Add page (30 Dec 2026): add-date.html forwards here, so it is the page we "came from" and the link went in a circle.
  // A Calendar day says so in the address (from=calendar-day, month, day); anything else goes to the family's home.
  // A share link's visitor goes back to the same part of the family (QA F-ab-a, 31 Dec 2026).
  const share = sep => { if (!shareName(code)) return ''; try { const k = sessionStorage.getItem('ff-share:' + HOMES[code]).split(',').filter(x => Object.hasOwn(SHARE_NAMES[code], x)); return sep + 'share=' + k.join(','); } catch { return ''; } };
  const q = new URLSearchParams(location.search), m = +q.get('month'), d = +q.get('day');
  if (q.get('from') === 'calendar-day' && m >= 1 && m <= 12 && Number.isInteger(m) && d >= 1 && d <= 31 && Number.isInteger(d)) to += `calendar.html?d=${m}-${d}${share('&')}#calendar-add-date`;
  else try { let r = new URL(document.referrer);
    // the older share page forwards here too, and keeps the page before it for us (31 Dec 2026)
    if (r.origin === location.origin && /\/share(\.html)?$/.test(r.pathname)) r = new URL(sessionStorage.getItem('ff-add-from') || to, location.origin);
    if (r.origin === location.origin && r.pathname.startsWith(to) && !/\/(add(-date)?|share)(\.html)?$/.test(r.pathname)) to = r.pathname + r.search; else to += share('?'); } catch { to += share('?'); }
  const mk = cls => { const a = document.createElement('a'); a.className = cls; a.href = to; a.textContent = `Back to ${famOf(code)}`; return a; };
  $('h1').after(mk('backfam')); $('again').after(mk('btn q'));
}
function askHint() {
  // G3 site review 20 Dec (FQC-025/053): a hint only counts when this visit came by exactly one real family card or share link.
  // Two family cards in one tab = not sure (the person chooses).
  const seen = new Set();
  try { for (const k of Object.keys(sessionStorage)) { const m = k.match(/^ff-(?:entry|share):\/([a-z0-9-]+)\/$/);
    const c = m && { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA' }[m[1]]; if (c) seen.add(c); } } catch {}
  // A share link alone isn't enough once this browser has opened another family's archive: ask (06 L-sl-b, 23 Dec)
  try { if (![...seen].some(c => sessionStorage.getItem('ff-entry:' + HOMES[c])) && Object.keys(localStorage).some(k => Object.keys(HOMES).some(c => !seen.has(c) && k.includes(HOMES[c])))) return ''; } catch {}
  return seen.size === 1 ? [...seen][0] : '';
}
async function nothingYet() {
  const out = $('out'), h2 = out.querySelector('h2'), p = out.querySelector('p'), row = out.querySelector('.row'), mut = out.querySelector('p.mut');
  mut.hidden = true;
  const { data: acc } = await sb.from('account').select('adult_attested_at').eq('user_id', owner).maybeSingle();
  await sameSession();
  if (acc && !acc.adult_attested_at) {
    h2.textContent = 'One question first';
    p.textContent = 'Adding to a family archive is for grown-ups. Younger family members add things with a grown-up’s help.';
    row.hidden = false;
    row.innerHTML = '<label class="chk"><input type="checkbox" id="adultOk"> I’m 18 or older</label><button type="button" id="adultGo">Start adding</button><p id="adultS" class="mut" role="status"></p>';
    show('out');
    $('adultGo').addEventListener('click', async () => {
      if (!$('adultOk').checked) { $('adultS').textContent = 'Please tick “I’m 18 or older”.'; $('adultOk').focus(); return; }
      $('adultGo').disabled = true; $('adultS').textContent = 'One moment…';
      const { error } = await sb.rpc('attest_adult');
      if (error) { $('adultGo').disabled = false; $('adultS').textContent = 'That didn’t work. Please try again in a moment.'; return; }
      location.reload();
    });
    return;
  }
  h2.textContent = 'Nothing to add to yet';
  const g = guestCodes(), code = g.sure && ASK_NAMES[g.codes[0]] ? g.codes[0] : '';
  if (code) {
    p.textContent = `This account can’t add to ${ASK_NAMES[code]}’s archive yet. Ask its keeper, and once they say yes you can add here.`;
    row.hidden = false; row.innerHTML = '';
    const a = document.createElement('a'); a.className = 'btn'; a.href = '/account/?from=' + encodeURIComponent('/add/') + '#ask/' + code;
    a.textContent = `Ask to join ${ASK_NAMES[code]}’s Wheel`; row.append(a);
  } else {
    p.textContent = 'This account can’t add to a family archive yet. Open the link or card your family shared and choose “Ask to join this Wheel”, or ask your keeper for an invite link.';
    row.hidden = true;
  }
  show('out');
}
function focusH(id) { const h = $(id); if (h) { h.focus({ preventScroll: false }); } }

// ---------- the current thing ----------
let kindOpen = false;
// the picture buttons come first and stay put; the starters wait under them, for when there is nothing in hand yet
$('drop').after($('kindNow'), $('kindsF'), $('kindHint'));
$('kindsF').querySelector('legend').innerHTML = 'A place to start <span class="mut">(optional)</span>';
function tiles() {
  // a chosen starter folds to one line, and so do the starters once this thing has pictures
  const fold = (D.profile || D.cur.kind || D.cur.files.length > 0) && !kindOpen, k = D.cur.kind;
  $('kindNow').hidden = !fold; $('kindsF').hidden = !!fold;
  $('kindNowT').innerHTML = k ? `<b>${esc(kindName(k))}</b>` : '<span class="mut">A place to start (optional)</span>';
  $('kindChange').textContent = k ? 'Change' : 'Choose'; $('kindChange').setAttribute('aria-label', k ? 'Change what this is' : 'Choose a place to start');
  $('kinds').innerHTML = STARTERS.filter(x => x[0] !== 'date' || !D.profile).map(([k, label, eg, pic]) => `<button type="button" class="tile cue" data-kind="${k}" aria-pressed="${D.cur.kind === k}">${drawing(pic)}<span><b>${esc(label)}</b> ${esc(eg)}</span></button>`).join('') +
    `<button type="button" class="tile else" data-kind="other" aria-pressed="${D.cur.kind === 'other'}">Something else</button>`;
  const h = HINT[D.cur.kind]; $('kindHint').textContent = h || '';
  layout();
}
// which parts of the form show: an event and the check of front and back pairs each take the picture buttons' place
function layout() {
  const it = D.cur, ev = it.kind === 'date', pair = !!it.pairs;
  eventPane(ev && !pair); pairPane(); limits(ev || pair);
  for (const id of ['drop', 'addNote']) { const el = $(id); if (el) el.classList.toggle('off', ev || pair); }
  document.querySelector('#item .pick').hidden = ev || pair;
  if (pair) { $('kindNow').hidden = true; $('kindsF').hidden = true; }
  $('kindHint').hidden = pair || !HINT[it.kind];
  $('thumbs').hidden = pair || ev && !it.files.length; $('more').hidden = pair;
  // an event has its own what, who and when above
  for (const id of ['fTitle', 'fWhen', 'fWho', 'fDiff']) { $(id).hidden = ev; document.querySelector(`label[for=${id}]`).hidden = ev; }
  $('fWhoUnsure').parentElement.classList.toggle('off', ev);
  const n = it.files.length, ask = !!it.ask && n > 1 && !pair;
  $('split').hidden = !ask;
  if (ask) { $('splitQ').querySelector('b').textContent = `You picked ${n} pictures. Are they one thing, or is each picture its own thing?`; $('pairThings').hidden = n < 3; }
  barOn();
}
$('kindChange').addEventListener('click', () => { kindOpen = true; tiles(); $('kinds').querySelector('[aria-pressed=true]')?.focus(); });
$('kinds').addEventListener('click', e => {
  const b = e.target.closest('.tile'); if (!b) return;
  D.cur.kind = D.cur.kind === b.dataset.kind ? '' : b.dataset.kind;
  D.cur.files.forEach((f, i) => { if (!f.roleSet) f.role = defRole(D.cur.kind, i); });
  const k = D.cur.kind; kindOpen = !k; if (k === 'date') seedEvent();
  tiles(); renumber(); thumbs(); save();
  if (k === 'memory') { $('more').open = true; $('fMem').focus(); }
  else if (k === 'date') $('datePane').querySelector('button').focus();
  else (k ? $('kindChange') : $('kinds').querySelector(`[data-kind="${b.dataset.kind}"]`)).focus();
});
// ---------- A date or event (Halley 31 Dec 2026: the short form) ----------
// Sends with everything else, so an event has the same receipt and history. A birthday with no year and a season with no
// name are both enough. The archive's own words for it are made here: a title, the date as far as it is known, and who.
const EVENTS = ['Birthday', 'Birth', 'Wedding', 'Move', 'First job', 'Death', 'Another event'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EV = { evOther: 'other', evName: 'name', evM: 'm', evD: 'd', evY: 'y', evSay: 'say' };
const evWhen = v => v.m ? MONTHS[v.m - 1] + (v.d ? ' ' + v.d : '') + (v.y ? (v.d ? ', ' : ' ') + v.y : '') : v.d ? `Day ${v.d}${v.y ? ', ' + v.y : ''}` : v.y;
const evWhat = v => (v.type === 'Another event' ? v.other : v.type) || '';
const evOK = v => !!((v.name || v.say || v.other || v.m || v.d || v.y) && (v.type || v.name || v.say));
function evTrim(v) { const o = { type: v.type || '' }; for (const k of Object.values(EV)) o[k] = String(v[k] || '').trim(); if (o.type !== 'Another event') o.other = ''; return o; }
function setEvent(it) {
  const v = evTrim(it.ev || {}), ok = evOK(v), when = evWhen(v), part = [v.m ? '' : 'month', v.d ? '' : 'day', v.y ? '' : 'year'].filter(Boolean);
  const left = when && part.length ? ` (${part.join(' and ')} not given)` : '';
  it.title = ok ? (evWhat(v) || 'An event') + (v.name ? ': ' + v.name : '') : '';
  it.date_text = ok ? (when ? when + left + (v.say ? `; “${v.say}”` : '') : v.say) : '';
  it.people_text = ok ? v.name : '';
}
// words already written on this thing carry over, so choosing "A date or event" late loses nothing
function seedEvent() {
  const it = D.cur, was = ['title', 'date_text', 'people_text'].map(k => it[k]);
  if (it.ev) { setEvent(it); if (was.every((t, i) => t === [it.title, it.date_text, it.people_text][i])) return; [it.title, it.date_text, it.people_text] = was; }   // written over since: those words win
  it.ev = { type: it.title ? 'Another event' : '', other: it.title.slice(0, 100), name: it.people_text.slice(0, 160), m: '', d: '', y: '', say: it.date_text };
  setEvent(it);
}
function evNote(v) {
  if (!evOK(v)) return ['', ''];
  const when = evWhen(v), days = v.m ? [31, v.y && (v.y % 4 || !(v.y % 100) && v.y % 400) ? 28 : 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][v.m - 1] : 31;
  const gaps = [v.m ? '' : 'month', v.d ? '' : 'day', v.y ? '' : 'year'].filter(Boolean);
  const odd = v.d && !(/^\d+$/.test(v.d) && +v.d >= 1 && +v.d <= days) || v.y && (!/^\d{3,4}$/.test(v.y) || +v.y > new Date().getFullYear() + 1);
  return [[evWhat(v) || 'An event', v.name, when, v.say ? `“${v.say}”` : ''].filter(Boolean).join(', '),
    odd ? 'That day or year looks unusual. It goes to the keeper just as you typed it.' : !when ? 'Goes to the keeper in your words. It stays off the Calendar until there is a date.' : gaps.length ? `The ${gaps.join(' and ')} ${gaps.length > 1 ? 'stay' : 'stays'} blank.` : 'Goes to the keeper first.'];
}
function eventPane(on) {
  let pane = $('datePane');
  if (!pane && on) {
    pane = document.createElement('div'); pane.id = 'datePane'; pane.className = 'evp';
    pane.innerHTML = `<div class="chips" role="group" aria-label="What happened">${EVENTS.map(x => `<button type="button" class="chip" data-ev="${x}">${x}</button>`).join('')}</div>
      <div id="evOtherW"><label for="evOther">What happened</label><input id="evOther" type="text" maxlength="100" autocomplete="off" placeholder="A graduation, a baptism, a long trip"></div>
      <label for="evName">Name or family nickname <span class="mut">(optional)</span></label><input id="evName" type="text" maxlength="160" autocomplete="off">
      <fieldset><legend>When <span class="mut">(just the parts you know)</span></legend><div class="ymd"><select id="evM" aria-label="Month"><option value="">Month</option>${MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select><input id="evD" type="text" inputmode="numeric" maxlength="2" autocomplete="off" aria-label="Day" placeholder="Day"><input id="evY" type="text" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="Year" placeholder="Year"></div></fieldset>
      <label for="evSay">Or say it your way</label><input id="evSay" type="text" maxlength="120" autocomplete="off" placeholder="The summer after the flood">
      <p class="sum" id="evSum"><b></b><span></span></p>`;
    $('kindHint').after(pane);
    const put = () => { setEvent(D.cur); save(); eventPane(true); counts(); };
    pane.addEventListener('click', e => { const b = e.target.closest('[data-ev]'); if (!b) return; D.cur.ev.type = D.cur.ev.type === b.dataset.ev ? '' : b.dataset.ev; put(); if (D.cur.ev.type === 'Another event') $('evOther').focus(); });
    for (const [id, k] of Object.entries(EV)) $(id).addEventListener('input', e => { D.cur.ev[k] = e.target.value; put(); });
  }
  if (!pane) return; pane.hidden = !on; if (!on) return;
  if (!D.cur.ev) seedEvent();
  const v = D.cur.ev; for (const b of pane.querySelectorAll('[data-ev]')) b.setAttribute('aria-pressed', String(v.type === b.dataset.ev));
  $('evOtherW').hidden = v.type !== 'Another event';
  for (const [id, k] of Object.entries(EV)) if ($(id).value !== (v[k] || '')) $(id).value = v[k] || '';
  const [a, b] = evNote(evTrim(v)), p = $('evSum'); p.hidden = !a; p.children[0].textContent = a; p.children[1].textContent = b;
}
// ---------- a stack of two-sided cards (Halley 31 Dec 2026: pair a stack, then check it) ----------
// Nothing is paired until "Keep these pairs". The pairs come from the file names' order, the way the stack was scanned,
// the pictures marked as having no back, and the pairs turned round, so every change can be taken back.
const PAIR_BY = [['names', 'By their file names'], ['fb', 'Front, back, front, back'], ['ff', 'All the fronts, then all the backs'], ['rev', 'All the fronts, then the backs in reverse']];
const stem = f => f.name.replace(/\.[^.]*$/, ''), BACK = /[\s_.-]*(?:back|verso|rear|[_-]b)$/i, FRONT = /[\s_.-]*(?:front|recto)$/i;
const inOrder = fs => fs.map((f, i) => [f, i]).sort((a, b) => stem(a[0]).localeCompare(stem(b[0]), 'en', { numeric: true, sensitivity: 'base' }) || a[1] - b[1]).map(x => x[0]);
function byName(fs) {
  const by = new Map(); fs.forEach(f => { const s = stem(f).toLowerCase(), back = BACK.test(s), k = s.replace(back ? BACK : FRONT, ''); if (!k) return; const o = by.get(k) || {}; if (o[back ? 'b' : 'f']) o.twice = true; else o[back ? 'b' : 'f'] = f; by.set(k, o); });
  return [...by.values()].filter(o => o.f && o.b && !o.twice).map(o => [o.f, o.b]);
}
// Epson's photo scanner keeps its brightened copy beside the original, with _a on the end of the name
const copies = fs => fs.filter(f => /_a$/i.test(stem(f)) && fs.some(g => stem(g).toLowerCase() === stem(f).toLowerCase().slice(0, -2)));
function pairsOf(it) {
  const { by, alone, turned } = it.pairs, fs = inOrder(it.files), solo = f => alone.includes(f.fid); let out = [];
  if (by === 'names') { const two = byName(fs).filter(p => !solo(p[0])), back = new Set(two.map(p => p[1])); out = fs.filter(f => !back.has(f)).map(f => two.find(p => p[0] === f) || [f]); }
  else if (by === 'fb') for (let i = 0; i < fs.length; i++) out.push(solo(fs[i]) || i + 1 === fs.length ? [fs[i]] : [fs[i], fs[++i]]);
  else {
    let n = Math.ceil(fs.length / 2); while (n < fs.length && n - fs.slice(0, n).filter(solo).length < fs.length - n) n++;
    const backs = fs.slice(n); if (by === 'rev') backs.reverse();
    out = fs.slice(0, n).map(f => solo(f) || !backs.length ? [f] : [f, backs.shift()]);
  }
  return out.map(p => p[1] && turned.includes(p[0].fid) ? [p[1], p[0]] : p);
}
function pairPane() {
  const it = D.cur, on = !!it.pairs; let box = $('pairs');
  if (!box && on) {
    box = document.createElement('div'); box.id = 'pairs'; box.setAttribute('role', 'group'); box.setAttribute('aria-labelledby', 'pairsH'); $('split').after(box);
    box.innerHTML = '<h3 id="pairsH" tabindex="-1"></h3><p>Look down the list, then keep these pairs.</p><div id="pairsN" class="sum"><p></p><button type="button" class="q sm" id="pairsX">Leave them out</button></div><b id="pairsB">How they were scanned</b><div class="chips" id="pairBy" role="group" aria-labelledby="pairsB"></div><ul class="pairs" id="pairL"></ul><div class="row"><button type="button" id="pairOK">Keep these pairs</button><button type="button" class="q" id="pairNo">Go back to single pictures</button></div>';
    $('pairBy').addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (!b) return; D.cur.pairs = { by: b.dataset.by, alone: [], turned: [] }; save(); pairPane(); $('pairBy').querySelector(`[data-by=${b.dataset.by}]`).focus(); });
    $('pairL').addEventListener('click', e => {
      const b = e.target.closest('[data-p]'); if (!b) return; const id = b.dataset.f, P = D.cur.pairs, flip = l => { const i = l.indexOf(id); i < 0 ? l.push(id) : l.splice(i, 1); };
      flip(b.dataset.p === 'swap' ? P.turned : P.alone); save(); pairPane();
      ($('pairL').querySelector(`[data-f="${id}"][data-p=${b.dataset.p}]`) || $('pairsH')).focus();
      say(b.dataset.p === 'swap' ? 'Front and back swapped.' : P.alone.includes(id) ? 'Split. The pictures after it moved up.' : 'Paired again.');
    });
    $('pairsX').addEventListener('click', () => { const it = D.cur, order = it.files.map(f => f.fid), out = copies(it.files); it.files = it.files.filter(f => !out.includes(f)); (it.gone ||= []).push(...out.map(f => ({ f, order }))); save(); gone(); pairPane(); $('pairsH').focus(); say(`${plural(out.length, 'picture')} taken out.`); });
    $('pairNo').addEventListener('click', async () => { delete D.cur.pairs; D.cur.ask = true; await save(); tiles(); thumbs(); $('split').scrollIntoView({ block: 'center' }); $('eachThing').focus({ preventScroll: true }); });
    $('pairOK').addEventListener('click', keepPairs);
  }
  if (!box) return; box.hidden = !on; if (!on) return;
  const L = pairsOf(it), n = L.filter(p => p[1]).length, names = byName(it.files).length, extra = copies(it.files).length;
  $('pairsH').textContent = `${plural(it.files.length, 'file')}: ${plural(n, 'pair')}${L.length - n ? `, ${L.length - n} on ${L.length - n === 1 ? 'its' : 'their'} own` : ''}`;
  $('pairsN').hidden = !extra; $('pairsN').firstChild.textContent = `${plural(extra, 'file')} ending in _a ${extra === 1 ? 'looks' : 'look'} like a scanner’s second copy of the same picture.`; $('pairsX').textContent = extra === 1 ? 'Leave it out' : 'Leave them out';
  $('pairBy').innerHTML = PAIR_BY.filter(x => x[0] !== 'names' || names).map(([k, l]) => `<button type="button" class="chip" data-by="${k}" aria-pressed="${it.pairs.by === k}">${l}</button>`).join('');
  const pic = f => f.tn ? `<img src="${esc(f.tn)}" alt="">` : `<span class="doc" aria-hidden="true">${f.mime === 'application/pdf' ? 'PDF' : '🖼️'}</span>`;
  $('pairL').innerHTML = L.map((p, i) => { const id = p[0].fid, key = p[1] && it.pairs.turned.includes(p[1].fid) ? p[1].fid : id, w = `, ${i + 1}: ${esc(p[0].name)}`;
    return `<li><b class="n">${i + 1}</b>${p.map(pic).join('')}<span class="w"><b>${p[1] ? 'Front and back' : 'One picture'}</b><small>${p.map(f => esc(f.name)).join('<br>')}</small></span><span class="x">${p[1] ? `<button type="button" class="q sm" data-p="swap" data-f="${key}" aria-label="Swap${w}">Swap</button><button type="button" class="q sm" data-p="split" data-f="${key}" aria-label="Split${w}">Split</button>` : it.pairs.alone.includes(id) ? `<button type="button" class="q sm" data-p="split" data-f="${id}" aria-label="Pair again${w}">Pair again</button>` : ''}</span></li>`; }).join('');
}
const WORDS = ['title', 'date_text', 'place_text', 'people_text', 'memory_text', 'difference_note'];
async function keepPairs() {
  const base = D.cur, L = pairsOf(base), made = L.map((p, i) => { const it = newItem(base.kind); if (!i) WORDS.forEach(k => { it[k] = base[k]; }); p.forEach((f, j) => { f.role = j ? 'back' : 'front'; f.roleSet = true; }); it.files = p; renumber(it); return it; });
  D.items.push(...made); D.redo = { ids: made.map(x => x.cid), pairs: base.pairs }; stash(base, true); D.cur = newItem(nextKind()); await save(); $('doneW').open = true; $('doneW').dataset.user = '1'; render();
  say(`${plural(L.filter(p => p[1]).length, 'pair')} kept. ${plural(D.items.length, 'thing')} ready to send.`); $('cam').previousElementSibling.focus();
}
// the pairs just kept can be opened again, until any of them is changed or something else is started
const redoable = () => { const r = D.redo, L = r && r.ids.map(id => D.items.find(x => x.cid === id)); return L && !hasContent(D.cur) && L.every((x, i) => x && !(x.gone || []).length && (!i || WORDS.every(k => !x[k].trim()))) ? L : null; };
function redoBtn() {
  let b = $('redo'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'redo'; b.className = 't'; b.textContent = 'Check those pairs again'; $('done').after(b);
    b.addEventListener('click', async () => { const L = redoable(); if (!L) return; const it = newItem(L[0].kind); WORDS.forEach(k => { it[k] = L[0][k]; }); it.files = L.flatMap(x => x.files); it.pairs = D.redo.pairs; D.items = D.items.filter(x => !L.includes(x)); stash(D.cur, true); D.cur = it; D.redo = null; await save(); render(); $('pairsH').focus(); }); }
  b.hidden = !redoable();
}
// a picked stack is never sent, or set aside, before the person has said what it is
function undecided() {
  if (D.cur.pairs) { say('First keep these pairs, or go back to single pictures.', true); $('pairOK').focus(); return true; }
  if (D.cur.ask && D.cur.files.length > 1) { say('First say if they are one thing.', true); $('split').scrollIntoView({ block: 'center' }); $('oneThing').focus({ preventScroll: true }); return true; }
  return false;
}
// what can be added, said before anything is chosen
function limits(off) {
  let p = $('limits'); if (!p) { p = document.createElement('p'); p.id = 'limits'; p.className = 'mut'; document.querySelector('#item .pick').before(p); }
  p.hidden = !!off;
  p.textContent = (GUEST ? `Pictures and PDFs, up to 15 MB each and ${GUEST_HOUR} files an hour.` : 'Pictures and PDFs, up to 50 MB each.') + ' Sound and video can’t be added here yet.';
}
// what couldn't be added stays beside the buttons until the next try, so the bar at the foot never grows
function addNote(t) {
  let p = $('addNote'); if (!p) { p = document.createElement('p'); p.id = 'addNote'; p.className = 'err'; p.setAttribute('role', 'alert'); document.querySelector('#item .pick').after(p); }
  p.textContent = t; p.hidden = !t;
}
function defRole(kind, i) {
  if (kind === 'document') return 'page';
  if (kind === 'collection') return i === 0 ? 'whole_collection' : 'related';
  if (kind === 'memory') return 'related';
  return i === 0 ? 'front' : i === 1 ? 'back' : 'angle';
}
function renumber(it) { it = it || D.cur; let n = 0; it.files.forEach(f => { f.page_no = f.role === 'page' ? ++n : null; }); }
function roleLabel(f) { return f.role === 'page' ? `Page ${f.page_no}` : (ROLES.find(r => r[0] === f.role) || [, 'Picture'])[1]; }
async function blobUrl(f) {
  if (urls.has(f.fid)) return urls.get(f.fid);
  if (!/^image\/(jpeg|png|webp)$/.test(f.mime) && !(f.mime === 'image/heic' && f.shows)) return '';
  const b = await FFQ.getBlob(blobKey(f.fid)); if (!b) return '';
  const u = URL.createObjectURL(b); urls.set(f.fid, u); return u;
}
async function thumbs() {
  const it = D.cur, ul = $('thumbs'); gone();
  const opt = f => ROLES.filter(r => r[0] !== 'whole_collection' || ['collection', 'treasure', 'other'].includes(it.kind) || f.role === 'whole_collection')
    .map(([v, l]) => `<option value="${v}"${f.role === v ? ' selected' : ''}>${v === 'page' && f.role === 'page' ? 'Page ' + f.page_no : l}</option>`).join('');
  ul.innerHTML = it.files.map((f, i) => `<li class="th" data-fid="${f.fid}">
    <span class="frame" data-pic="${f.fid}"><span class="doc" aria-hidden="true">${f.mime === 'application/pdf' ? 'PDF' : '🖼️'}</span></span>
    <label class="sr" for="r-${f.fid}">Picture ${i + 1} is the</label>
    <select id="r-${f.fid}" data-role="${f.fid}">${opt(f)}</select>
    <button type="button" class="t rm" data-rm="${f.fid}" aria-label="Remove picture ${i + 1} (${esc(roleLabel(f))})">Remove</button></li>`).join('');
  for (const f of it.files) {
    const u = await blobUrl(f), el = ul.querySelector(`[data-pic="${f.fid}"]`);
    if (u && el) el.innerHTML = `<img src="${u}" alt="Picture ${it.files.indexOf(f) + 1}: ${esc(roleLabel(f))}">`;
    else if (el) el.insertAdjacentHTML('beforeend', `<span class="fn">${esc(f.name.slice(0, 28))}</span>`);
  }
  counts();
}
$('thumbs').addEventListener('change', e => {
  const s = e.target.closest('select[data-role]'); if (!s) return;
  const f = D.cur.files.find(x => x.fid === s.dataset.role); if (!f) return;
  f.role = s.value; f.roleSet = true; renumber(); save(); thumbs().then(() => { const n = $('r-' + f.fid); n && n.focus(); });
});
$('thumbs').addEventListener('click', async e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  const i = D.cur.files.findIndex(x => x.fid === b.dataset.rm); if (i < 0) return;
  const order = D.cur.files.map(x => x.fid), [f] = D.cur.files.splice(i, 1); (D.cur.gone ||= []).push({ f, order });
  D.cur.files.forEach((x, j) => { if (!x.roleSet) x.role = defRole(D.cur.kind, j); }); renumber(); save(); await thumbs();
  gone(); $('goneP').lastElementChild.querySelector('[data-back]').focus();
  say(`Picture taken out.`);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('#goneP [data-back],#goneT [data-back],#goneP [data-bin],#goneT [data-bin]'); if (!b || D.status !== 'editing') return;
  const pic = !!b.closest('#goneP'), back = b.dataset.back != null, [g] = (pic ? D.cur.gone : D.gone).splice(+(back ? b.dataset.back : b.dataset.bin), 1); if (!g) return;
  if (!back) for (const f of pic ? [g.f] : [...g.it.files, ...(g.it.gone || []).map(x => x.f)]) { FFQ.delBlob(blobKey(f.fid)); if (urls.has(f.fid)) { URL.revokeObjectURL(urls.get(f.fid)); urls.delete(f.fid); } }
  else if (pic) { putAt(D.cur.files, g.f, g.order, x => x.fid); D.cur.files.forEach((x, j) => { if (!x.roleSet) x.role = defRole(D.cur.kind, j); }); renumber(); }
  else putAt(D.items, g.it, g.order, x => x.cid);
  await save(); if (pic) { tiles(); await thumbs(); } else render();
  const at = back && (pic ? $('thumbs').querySelector(`[data-rm="${g.f.fid}"]`) : $('done').querySelector(`[data-edit="${D.items.indexOf(g.it)}"]`)); (at || $('cam').previousElementSibling).focus();
  say(back ? 'Put back in its place.' : 'Deleted from this device.');
});
const FIELDS = { fTitle: 'title', fWhen: 'date_text', fWhere: 'place_text', fWho: 'people_text', fMem: 'memory_text', fDiff: 'difference_note' };
for (const [id, k] of Object.entries(FIELDS)) $(id).addEventListener('input', e => { D.cur[k] = e.target.value; save(); counts(); });
$('fWhoUnsure').addEventListener('change', e => { D.cur.people_unsure = e.target.checked; save(); });
function fields() { for (const [id, k] of Object.entries(FIELDS)) $(id).value = D.cur[k] || ''; $('fWhoUnsure').checked = !!D.cur.people_unsure;
  $('more').open = ['title', 'date_text', 'place_text', 'people_text', 'memory_text', 'difference_note'].some(k => D.cur[k]) || D.cur.kind === 'memory'; if (D.cur.kind === 'date' && !D.cur.place_text && !D.cur.memory_text) $('more').open = false; }

// ---------- adding files ----------
async function sha256(buf) { const h = await crypto.subtle.digest('SHA-256', buf); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
// 64-bit difference hash (9×8 grey): close numbers = probably the same picture taken again. Only ever a suggestion.
async function dhash(blob, f) {
  try {
    const bm = await createImageBitmap(blob);
    if (f) try {   // a small picture for the list, so 100 rows never load 100 full-size scans
      const k = 96 / Math.min(bm.width, bm.height), t = document.createElement('canvas'); t.width = t.height = 96;
      const w = bm.width * k, h = bm.height * k; t.getContext('2d').drawImage(bm, (96 - w) / 2, (96 - h) / 2, w, h); f.tn = t.toDataURL('image/jpeg', .7);
    } catch {} const c = document.createElement('canvas'); c.width = 9; c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0, 9, 8); bm.close && bm.close();
    const p = x.getImageData(0, 0, 9, 8).data, g = i => p[i * 4] * 0.299 + p[i * 4 + 1] * 0.587 + p[i * 4 + 2] * 0.114;
    let bits = ''; for (let y = 0; y < 8; y++) for (let k = 0; k < 8; k++) bits += g(y * 9 + k) > g(y * 9 + k + 1) ? '1' : '0';
    let hex = ''; for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16); return hex;
  } catch { return null; }
}
function mimeOf(file) { const t = (file.type || '').toLowerCase(); if (OK_TYPE.test(t)) return t === 'image/jpg' ? 'image/jpeg' : t; const e = (file.name.split('.').pop() || '').toLowerCase(); return EXT_TYPE[e] || t; }
// Share from Photos (31 Dec 2026): pictures shared to the app from the phone wait in a cache the service worker
// filled (sw.js). They join this draft like any chosen picture, then the waiting copies are deleted.
// Only pictures shared by this person: the share opened this page in this tab, moments ago. Copies someone else left
// waiting are never given to the next person; the service worker deletes them after a day.
const GSHARE = 'ff-shared-from', shareT = k => +(new URL(k.url).searchParams.get('t') || 0);
const sharedHere = (async () => {
  if (!('caches' in window) || !new URLSearchParams(location.search).has('shared')) return;
  try {
    const t = Math.max(0, ...(await (await caches.open('ff-shared-v1')).keys()).map(shareT)), had = +sessionStorage.getItem(GSHARE) || 0;
    if (Date.now() - t < 5 * 60 * 1000 && !(had && Date.now() - had < GIDLE)) sessionStorage.setItem(GSHARE, String(t - 5000));   // one share's pictures can differ by a moment
  } catch {}
})();
async function takeShared() {
  if (!('caches' in window) || D.cur.pairs || D.profile) return;   // the copies wait (a day at most) for a form that can take them
  try {
    await sharedHere;
    const mine = +sessionStorage.getItem(GSHARE) || 0; if (!mine || Date.now() - mine > GIDLE) return;
    const c = await caches.open('ff-shared-v1'), keys = (await c.keys()).filter(k => shareT(k) >= mine); if (!keys.length) return;
    const files = [];
    for (const k of keys) { const r = await c.match(k); if (!r) continue; const b = await r.blob();
      let name = 'photo.jpg'; try { name = decodeURIComponent(r.headers.get('X-Name') || name); } catch {}
      files.push(new File([b], name, { type: r.headers.get('Content-Type') || b.type, lastModified: 0 })); }   // a shared copy does not carry the day it was taken, so none is recorded
    const before = D.cur.files.length, q = new URLSearchParams(location.search), more = parseInt(q.get('more'), 10);
    await addFiles(files, 'share');
    if (D.cur.files.length === before && files.length) return;   // nothing was taken in: keep the copies
    await Promise.all(keys.map(k => c.delete(k))); sessionStorage.removeItem(GSHARE);
    if (more > 0) say(`Only the first 50 pictures were added. Share the other ${more} again.`, true);
    if (q.has('shared')) history.replaceState(null, '', location.pathname + location.hash);
  } catch {}
}
async function addFiles(list, from) {
  const files = [...list]; if (!files.length || D.cur.pairs) return;
  const bad = [], start = D.cur.files.length; addNote('');
  say(`Adding ${plural(files.length, 'picture')}…`);
  for (const file of files) {
    const mime = mimeOf(file);
    if (!OK_TYPE.test(mime)) { bad.push(`${file.name}: this kind of file can’t be added (photos and PDFs only)`); continue; }
    if (file.size > (GUEST ? GUEST_MAX : MAX)) { bad.push(`${file.name}: too big (over ${GUEST ? 15 : 50} MB)`); continue; }
    if (!file.size) { bad.push(`${file.name}: the file is empty`); continue; }
    const buf = await file.arrayBuffer(), fid = uuid(), blob = new Blob([buf], { type: mime });
    const f = { fid, name: file.name || 'photo.jpg', mime, bytes: file.size, sha256: await sha256(buf), dhash: null, captured_at: file.lastModified ? new Date(file.lastModified).toISOString() : null, role: defRole(D.cur.kind, D.cur.files.length), roleSet: false, state: 'new' };
    if (mime !== 'application/pdf') f.dhash = await dhash(blob, f);
    f.shows = !!f.dhash;
    if (ended || D.status !== 'editing') return;
    D.cur.files.push(f);
    try { await FFQ.savePhoto(draftKey(), D, blobKey(fid), blob); }
    catch {
      D.cur.files = D.cur.files.filter(x=>x.fid!==fid);
      bad.push(file.name + ': could not save this picture. Please check device storage.');
    }
  }
  renumber(); await save(); kindOpen = false; tiles(); await thumbs();
  const added = D.cur.files.length - start;
  say(`${plural(added, 'picture')} added. ${plural(D.cur.files.length, 'picture')} in this thing.`);
  const all = allItems().reduce((n, it) => n + it.files.length, 0);
  addNote([bad.length ? bad.join('. ') + '.' : '', GUEST && all > GUEST_HOUR ? `You have ${all} files. ${GUEST_HOUR} can go in an hour, and the rest can go after that. They stay on this device until then.` : ''].filter(Boolean).join(' '));
  // several picked at once into an empty thing: ask whether they belong together (20 recipe cards from the gallery)
  if (from === 'pick' && start === 0 && added > 1) {
    D.cur.ask = true; save(); layout(); $('split').scrollIntoView({ block: 'center' }); $('oneThing').focus({ preventScroll: true });
  } else { const last = $('thumbs').lastElementChild; if (last) last.scrollIntoView({ block: 'nearest' }); }
}
$('cam').addEventListener('change', e => { addFiles(e.target.files, 'cam').then(() => { e.target.value = ''; }); });
$('pickF').addEventListener('change', e => { addFiles(e.target.files, 'pick').then(() => { e.target.value = ''; }); });
// the visible <label>s are the buttons: Enter and Space open the picker like a button would
for (const l of document.querySelectorAll('label.btn[for]')) { l.tabIndex = 0; l.setAttribute('role', 'button'); l.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $(l.htmlFor).click(); } }); }
const dz = $('item');
// anywhere on the page: a picture dropped beside the box would otherwise open in the browser and leave this page
const dropOK = () => !!D && !$('form').hidden && D.cur.kind !== 'date' && !D.cur.pairs;
document.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); dz.classList.toggle('over', dropOK()); } });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) dz.classList.remove('over'); });
document.addEventListener('drop', e => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); dz.classList.remove('over'); if (dropOK()) addFiles(e.dataTransfer.files, 'pick'); });
{ const b = document.createElement('button'); b.type = 'button'; b.className = 'q'; b.id = 'pairThings'; b.textContent = 'Front and back pairs'; $('eachThing').after(b);
  b.addEventListener('click', async () => { D.cur.ask = false; D.cur.pairs = { by: byName(D.cur.files).length ? 'names' : 'fb', alone: [], turned: [] }; await save(); tiles(); scrollTo(0, 0); $('pairsH').focus(); }); }
$('oneThing').addEventListener('click', () => { D.cur.ask = false; save(); layout(); say(`One thing with ${plural(D.cur.files.length, 'picture')}. Mark each one under its picture.`); $('thumbs').querySelector('select')?.focus(); });
$('eachThing').addEventListener('click', async () => {
  const kind = D.cur.kind, base = D.cur, meta = WORDS;
  base.files.forEach((f, i) => { const it = newItem(kind); if (i === 0) meta.forEach(k => { it[k] = base[k]; }); f.role = defRole(kind, 0); f.roleSet = false; it.files = [f]; renumber(it); D.items.push(it); });
  stash(base, true); D.cur = newItem(nextKind()); await save(); $('doneW').open = true; $('doneW').dataset.user = '1'; render(); say(`${plural(D.items.length, 'thing')} ready to send.`); $('cam').previousElementSibling.focus();
});

// ---------- earlier things in this batch ----------
function doneList() {
  $('done').innerHTML = D.items.map((it, i) => { const f = it.files[0], file = f ? f.name : '', name = it.title || file || kindName(it.kind);
    const more = [it.files.length ? plural(it.files.length, 'picture') : '', it.title ? file : '', it.date_text, it.place_text, it.kind === 'date' ? '' : it.people_text, it.memory_text ? 'memory' : ''].filter(Boolean).join(', ');
    return `<li><span class="n">${i + 1}</span>${f && f.tn ? `<img class="tn" src="${esc(f.tn)}" width="44" height="44" alt="">` : `<span class="tn" aria-hidden="true">${f ? (f.mime === 'application/pdf' ? 'PDF' : '🖼️') : '💬'}</span>`}<span class="w"><b>${esc(name)}</b><span class="mut">${esc(more)}</span></span>
    <button type="button" class="q sm" data-edit="${i}" aria-label="Change ${esc(name)}">Change</button><button type="button" class="t sm" data-del="${i}" aria-label="Take out ${esc(name)}">Take out</button></li>`; }).join('');
  sameForAll(); redoBtn();
  $('doneW').hidden = !D.items.length; $('doneS').textContent = `${plural(D.items.length, 'thing')} ready to send`;
  if (D.items.length <= 3 && !$('doneW').dataset.user) $('doneW').open = true; else if (!$('doneW').dataset.user) $('doneW').open = false;
}
// A date, a place or people for the whole batch: fills only what is still blank, so nothing already written changes
const ALL = [['aWhen', 'date_text', 'About when', 100, '1950s, or Christmas 1972'], ['aWhere', 'place_text', 'Where', 200, ''], ['aWho', 'people_text', 'Who is in them, or whose they were', 300, '']];
function sameForAll() {
  let box = $('allW');
  if (!box) {
    box = document.createElement('details'); box.id = 'allW'; box.className = 'more allw';
    box.innerHTML = '<summary>Same for all of them <span class="mut">(optional)</span></summary>' + ALL.map(([id, , l, max, ph]) => `<label for="${id}">${l}</label><input id="${id}" type="text" maxlength="${max}" autocomplete="off" placeholder="${ph}">`).join('') + '<div class="row"><button type="button" id="allGo">Add to all</button></div>';
    $('done').before(box);
    $('allGo').addEventListener('click', async () => {
      const want = ALL.map(([id, k]) => [k, $(id).value.trim()]).filter(x => x[1]); if (!want.length) { $('aWhen').focus(); return; }
      const things = allItems(); let n = 0;
      things.forEach(it => { let hit = false; want.forEach(([k, v]) => { if (!(it[k] || '').trim()) { it[k] = v; if (it.kind === 'date' && it.ev && k !== 'place_text') { it.ev[k === 'date_text' ? 'say' : 'name'] = v; setEvent(it); } hit = true; } }); if (hit) n++; });
      ALL.forEach(([id]) => { $(id).value = ''; }); await save(); tiles(); fields(); doneList();
      say(n === things.length ? `Added to all ${n}.` : `Added to ${plural(n, 'thing')}. What was already filled in stayed the same.`); $('allGo').focus();
    });
  }
  box.hidden = D.items.length < 2;
}
// a new thing starts blank: a recipe card never makes the next photo a recipe (a card opened from a person stays about that person)
const nextKind = () => D.profile ? 'memory' : '';
// a thing opened with Change goes back to its own place in the list
function putBack() { const it = D.cur, at = it.at; delete it.at; D.items.splice(at == null ? D.items.length : Math.min(at, D.items.length), 0, it); }
$('done').addEventListener('click', async e => {
  const ed = e.target.closest('[data-edit]'), del = e.target.closest('[data-del]');
  if (ed && undecided()) return;
  if (ed) { const it = D.items[+ed.dataset.edit]; if (hasContent(D.cur)) putBack(); else stash(D.cur); const i = D.items.indexOf(it); D.items.splice(i, 1); it.at = i; D.cur = it; await save(); render(); $('more').open = true; focusH('itemH'); }
  if (del) { const i = +del.dataset.del, order = D.items.map(x => x.cid), [it] = D.items.splice(i, 1); (D.gone ||= []).push({ it, order }); await save(); render(); say(`Thing ${i + 1} taken out.`); $('goneT').lastElementChild.querySelector('[data-back]').focus(); }
});
function counts() {
  const items = allItems(), files = items.reduce((n, it) => n + it.files.length, 0);
  $('count').textContent = items.length ? plural(items.length, 'thing') + (files ? ', ' + plural(files, 'picture') : '') : '';
  $('send').disabled = !items.length; $('next').disabled = !hasContent(D.cur);
}
$('doneS').addEventListener('click', () => { $('doneW').dataset.user = '1'; });
function render() { $('itemH').textContent = `Thing ${(D.cur.at ?? D.items.length) + 1}`; tiles(); fields(); doneList(); thumbs(); }
$('next').addEventListener('click', async () => {
  if (!hasContent(D.cur)) { say('Take or choose a picture first.'); return; }
  if (undecided()) return;
  const n = (D.cur.at ?? D.items.length) + 1; putBack(); D.cur = newItem(nextKind()); kindOpen = false; await save(); render();
  say(`Thing ${n} kept. Now thing ${D.items.length + 1}.`); $('cam').previousElementSibling.focus();
});
let sayT = null;
function say(t, warn) { $('count').textContent = t; $('count').classList.toggle('warn', !!warn); clearTimeout(sayT); sayT = setTimeout(counts, warn ? 12000 : 5000); }

// ---------- before sending ----------
function yn(id, key) {
  const v = (PREFS.privacy || {})[key] || '';
  $(id).innerHTML = YN.map(([k, l]) => `<label class="pill"><input type="radio" name="${key}" value="${k}"${v === k ? ' checked' : ''}> ${l}</label>`).join('');
}
// Someone tells it, a niece types it (Council 31 Dec 2026, Halley "Yes, all four"; no voice recording). The labels are Counsel's,
// word for word (1 Jan 2027, section 3). Drawn here, not in the page, so each family's own add.html has it too. Country and
// permission come first: until both are yes there is no name box, and nothing can be sent for them. Permission to send, a check of
// the words and the credit are three separate answers; one left alone goes to the keeper as "Not confirmed". They go beside the
// sender's name, never inside the words (06 F-ts-a).
const HOW = [['in_person', 'In person'], ['phone', 'By phone'], ['letter', 'In a letter']], SIGN = [['name', 'Use their name'], ['family', 'Say “a family member”'], ['ask', 'Ask them first']];
const pills = (key, list) => list.map(([k, l]) => `<label class="pill"><input type="radio" name="${key}" value="${k}"> ${l}</label>`).join('');
const words = () => allItems().some(it => it.memory_text.trim());
const ticked = n => document.querySelector(`input[name=${n}]:checked`)?.value || '';
const LEAVE_OUT = 'Please leave out their name and story for now. You can <a href="mailto:ribbit@fourfrogs.family">ask us</a> how to proceed without sending either.';
function teller() {
  $('forOther').parentElement.lastChild.textContent = ' I’m sending this story for someone else.';
  $('forBox').innerHTML = `<fieldset class="yn"><legend>Does the person who told the story live in the United States?</legend><div class="row">${pills('forUS', [['yes', 'Yes'], ['no', 'No'], ['unsure', 'I’m not sure']])}</div></fieldset>
    <p id="forNo" role="status"></p>
    <div id="forOkL" hidden><label class="chk"><input type="checkbox" id="forOk"> They gave me permission to send this story to the archive keepers for review.</label></div>
    <div id="forTold" hidden><label for="forName">Their name</label><input id="forName" type="text" maxlength="120" autocomplete="off" aria-describedby="forNameH"><p class="mut" id="forNameH">For the keeper, who checks with them before showing it.</p>
    <fieldset class="yn"><legend>They told me</legend><div class="row">${pills('told', HOW)}</div></fieldset>` + (words() ? `<b id="forSaidL">Their words</b><div id="forSaid" role="group" aria-labelledby="forSaidL" tabindex="0"></div><label class="chk"><input type="checkbox" id="forRead"> They checked these words and said they were right.</label><fieldset class="yn"><legend>How did they ask to be credited if the story is added?</legend><div class="row">${pills('sign', SIGN)}</div></fieldset>` : '') + '</div>';
  const s = $('forSaid'); if (!s) return;   // the words themselves, so they can be read out from here (as text, never as markup)
  s.textContent = allItems().map(it => it.memory_text.trim()).filter(Boolean).join('\n\n');
  Object.assign(s.style, { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: '40vh', overflow: 'auto', borderLeft: '3px solid', padding: '2px 0 2px 12px', margin: '6px 0 4px' });
}
// each answer opens the next. Taking one back forgets everything that came after it.
$('forBox').addEventListener('change', e => {
  if (e.target.name !== 'forUS' && e.target.id !== 'forOk') return;
  const us = ticked('forUS'), okL = $('forOkL'), told = $('forTold');
  $('forNo').innerHTML = us && us !== 'yes' ? LEAVE_OUT : ''; $('bErr').hidden = true;
  okL.hidden = us !== 'yes'; if (okL.hidden) $('forOk').checked = false;
  told.hidden = !$('forOk').checked;
  if (told.hidden) told.querySelectorAll('input').forEach(i => { if (i.type === 'text') i.value = ''; else i.checked = false; });
});
// an older page kept a sending for someone else without these answers: it goes back to the form, where they are asked
const unasked = () => !!D.on_behalf_of && !D.batch_id && !(D.on_behalf_of.permission === true && D.on_behalf_of.lives_in_us === true);
$('send').addEventListener('click', () => {
  if (!allItems().length || undecided()) return;
  if (D.profile && allItems().some(it => !it.memory_text.trim() && !it.files.length)) {
    say('Write a few words or attach a file for each item.',true); $('more').open = true; $('fMem').focus(); return;
  }
  yn('qLiving', 'living'); yn('qKids', 'children');
  $('forOther').checked = false; $('forBox').hidden = true; teller();
  $('bErr').hidden = true; show('before'); shownAt = Date.now(); focusH('beforeH');
});
$('forOther').addEventListener('change', e => { if (!e.target.checked) teller(); $('forBox').hidden = !e.target.checked; $('bErr').hidden = true; if (e.target.checked) document.querySelector('input[name=forUS]').focus(); });
$('back').addEventListener('click', () => { show('form'); $('send').focus(); });
let shownAt = 0;   // Send now sits where Send was: a double tap must not answer for the person
$('go').addEventListener('click', async () => {
  if (Date.now() - shownAt < 700) return;
  const living = document.querySelector('input[name=living]:checked')?.value, children = document.querySelector('input[name=children]:checked')?.value;
  const err = (t, el) => { $('bErr').textContent = t; $('bErr').hidden = false; (el || $('bErr')).focus(); };
  if (!living) return err('Please say whether any of it shows someone who is still living. “Not sure” is fine.', document.querySelector('input[name=living]'));
  if (!children) return err('Please say whether any of it shows a child. “Not sure” is fine.', document.querySelector('input[name=children]'));
  const forOther = $('forOther').checked, us = ticked('forUS'), forName = $('forName').value.trim();
  if (forOther && !us) return err('Please say whether the person who told the story lives in the United States.', document.querySelector('input[name=forUS]'));
  if (forOther && us !== 'yes') return err('This can’t be sent for them yet. Nothing has left this device.', document.querySelector('input[name=forUS]:checked'));
  if (forOther && !$('forOk').checked) return err('Please tick that they gave you permission. Without it, please don’t send their story.', $('forOk'));
  if (forOther && !forName) return err('Please type the name of the person who told the story.', $('forName'));
  PREFS = {};
  if (hasContent(D.cur)) { putBack(); D.cur = newItem(nextKind()); }
  D.privacy = { living, children }; D.on_behalf_of = forOther ? { name: forName, permission: true, lives_in_us: true, how: ticked('told') || 'other', ...($('forRead')?.checked ? { read_back: true } : {}), ...(ticked('sign') ? { credit: ticked('sign') } : {}) } : null; D.status = 'sending'; await save();
  run();
});

// ---------- sending: start → file/upload/confirm per picture → finish ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
const online = () => navigator.onLine ? Promise.resolve() : new Promise(r => window.addEventListener('online', r, { once: true }));
const PERM = new Set(['country_needed', 'country_held', 'not_allowed', 'bad_type', 'too_big', 'batch_closed', 'bad_request']);
async function call(op, body) {
  for (let i = 0; ; i++) {
    await online();
    await sameSession();
    if (!D || D.owner !== owner || !TARGETS.some(a=>a.id===D.archive_id)) throw Object.assign(new Error('Archive unavailable'), {code:'not_allowed'});
    const r = await cfn({ op, ...body }, { timeout: op === 'confirm' ? 90000 : 30000 });
    await sameSession();
    if (r.ok) return r.data;
    const code = r.data.error || 'server';
    if (code === 'not_signed_in' && i < 2 && !GUEST) { await sb.auth.refreshSession().catch(() => {}); continue; }
    if (GUEST && code === 'rate_limited' || PERM.has(code) || code === 'not_stored' || code === 'not_signed_in' || i >= 3) { const e = new Error(code); e.code = code; throw e; }
    await wait([1500, 4000, 10000][i] * (code === 'rate_limited' ? 3 : 1));
  }
}
let wake = null;
async function keepAwake(on) { try { if (on && 'wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); } if (!on && wake) { await wake.release(); wake = null; } } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && D && D.status === 'sending') { keepAwake(true); if (!sending) run(); } });
function files() { return D.items.flatMap(it => it.files.map(f => ({ it, f }))); }
function progress() {
  const fs = files(), done = fs.filter(x => x.f.state === 'stored').length, bad = fs.filter(x => x.f.state === 'failed').length;
  $('prog').textContent = `${done} of ${plural(fs.length, 'picture')} arrived${bad ? `, ${bad} didn’t` : ''}.`;
  $('meter').style.width = (fs.length ? Math.round(done / fs.length * 100) : 100) + '%';
  $('plist').innerHTML = fs.filter(x => x.f.state === 'failed').map(x => `<li>${esc(x.f.name)}: ${esc(x.f.why || 'didn’t arrive')}</li>`).join('');
}
const WHY_GUEST = { too_big: 'too big (over 15 MB)', rate_limited: 'waiting for the next hour' };
const WHY = { bad_type: 'this kind of file can’t be added', too_big: 'too big (over 50 MB)', not_stored: 'it didn’t arrive whole', network: 'no connection', not_allowed: 'this account can’t add to this archive', not_signed_in: 'you were signed out', rate_limited: 'too many at once', server: 'the archive didn’t answer' };
async function sendFile(it, f) {
  for (let t = 0; t < 3 && f.state !== 'stored'; t++) {
    try {
      // the last try may have arrived and only its answer got lost: ask before sending it again
      if (f.tried && !GUEST) { f.tried = false; try { await call('confirm', { batch_id: D.batch_id, client_file_id: f.fid }); f.state = 'stored'; f.why = null; break; } catch (e) { if (e.code !== 'not_stored') { f.tried = true; throw e; } } }
      const r = await call('file', { batch_id: D.batch_id, client_file_id: f.fid, client_artifact_id: it.cid, part_role: f.role, page_no: f.page_no || undefined, sha256: f.sha256, dhash: f.dhash || undefined, bytes: f.bytes, mime: f.mime, original_name: f.name, captured_at: f.captured_at || undefined });
      if (r.status !== 'stored') {
        const blob = await FFQ.getBlob(blobKey(f.fid)); if (!blob) { f.state = 'failed'; f.why = 'the picture is no longer on this device'; f.code = 'lost'; await save(); progress(); return; }
        await online();
        await sameSession();
        if (GUEST) await guestPut(f, blob);  // guests: the bytes go through the function, which checks and stores them
        else {
          f.tried = true; await save();
          const up = await sb.storage.from('quarantine').uploadToSignedUrl(r.upload.path, r.upload.token, blob, { contentType: f.mime });
          if (up.error) throw Object.assign(new Error('upload'), { code: 'network' });
          await call('confirm', { batch_id: D.batch_id, client_file_id: f.fid });
        }
      }
      f.state = 'stored'; f.why = null;
    } catch (e) {
      f.why = (GUEST && WHY_GUEST[e.code]) || WHY[e.code] || WHY.server; f.code = e.code;
      if (PERM.has(e.code) || e.code === 'not_signed_in' || GUEST && e.code === 'rate_limited') { f.state = 'failed'; break; }
      await wait([2000, 6000, 15000][t]);
    }
  }
  if (f.state !== 'stored') f.state = 'failed';
  await save(); progress();
}
async function run() {
  if (sending) return; sending = true; show('sending'); $('failRow').hidden = true; focusH('sendH'); keepAwake(true);
  try {
    if (!D.batch_id) {
      const me = GUEST ? null : (await sb.auth.getUser()).data.user, nm = GUEST ? GUEST.name : me?.user_metadata?.name || me?.user_metadata?.full_name || '';
      const r = await call('start', { archive_id: D.archive_id, client_submission_id: D.id, contributor: nm ? { name: nm, ...(GUEST && GUEST.relation ? { relation: GUEST.relation } : {}) } : undefined, on_behalf_of: D.on_behalf_of || undefined, privacy: D.privacy });
      D.batch_id = r.batch_id; D.receipt_code = r.receipt_code; await save();
    }
    files().forEach(({ f }) => { if (f.state === 'failed') { f.state = 'new'; f.code = null; } }); progress();
    const q = files().filter(x => x.f.state !== 'stored');
    const worker = async () => { while (q.length) { const { it, f } = q.shift(); await sendFile(it, f); } };
    await Promise.all([worker(), worker()]);
    // access withdrawn after sending began: the same path as a refused start (held, never moved)
    if (files().some(x => x.f.state === 'failed' && x.f.code === 'not_allowed')) throw Object.assign(new Error('not_allowed'), { code: 'not_allowed' });
    if (files().some(x => x.f.state === 'failed')) {
      sending = false; keepAwake(false);
      const slow = files().some(x => x.f.code === 'rate_limited' && x.f.state === 'failed'), net = files().some(x => x.f.state === 'failed' && !REFUSED.has(x.f.code));
      $('prog').textContent += slow ? ` ${GUEST_HOUR} files can go in an hour, up to 300 MB in a day. The rest are safe on this device. Try again later.` : net ? ' Check your connection, then try again.' : '';
      withoutBtn(net); $('failRow').hidden = false; barOn(); $('retry').focus(); return;
    }
    await finish();
  } catch (e) {
    sending = false; keepAwake(false);
    if (e.code === 'country_needed' || e.code === 'country_held') {   // reload: the page asks, then this carries on. Once only, so it can never go round in circles
      let again = true; try { again = !!sessionStorage.getItem('ff-country-reload'); sessionStorage.setItem('ff-country-reload', '1'); } catch {}
      if (!again) { await save(); location.reload(); return; }
    }
    if (e.code === 'not_allowed') { const t = await cfn({ op: 'targets' }); if (t.ok) { TARGETS = (t.data.archives || []); if (!TARGETS.some(a => a.id === D.archive_id)) { D.status = 'editing'; await save(); held(); return; } } }
    $('prog').textContent = e.code === 'not_allowed' ? 'This account can’t add to this family archive. Please ask your keeper.' : e.code === 'rate_limited' ? 'That’s all that can go for now. Everything is still on this device. Try again in an hour.' : e.code === 'not_signed_in' ? 'You were signed out. Sign in again and this carries on where it stopped.' : 'Couldn’t reach the archive. Check your connection, then try again.';
    $('failRow').hidden = false; $('without').hidden = true; barOn(); $('retry').focus(); return;
  }
}
// a draft for an archive this account can no longer add to: it stays on this device, bound to that archive
function held() {
  const n = keptN(), was = D.archive_name || 'family';
  $('heldMsg').textContent = `This account can no longer add to the ${arcLabel(was)}. Your ${plural(n, 'thing')} ${n === 1 ? 'was' : 'were'} not sent and ${n === 1 ? 'is' : 'are'} still on this device. Ask that archive's keeper, then open this page again.`;
  show('held'); focusH('heldH');
}
// refused for good (or no longer here): trying again can't help. Anything else that failed keeps its whole thing waiting.
const REFUSED = new Set(['bad_type', 'too_big', 'lost']);
const whole = it => it.files.every(f => f.state === 'stored' || f.state === 'failed' && REFUSED.has(f.code));
const ready = it => whole(it) && (it.files.some(f => f.state === 'stored') || (D.profile ? !!it.memory_text.trim() : !!(it.memory_text.trim() || it.title.trim())));
// offered only when at least one whole thing can go: never an empty sending, never half a card
function withoutBtn(net) { const n = D.items.filter(ready).length; $('without').hidden = !n; $('without').textContent = net ? `Send the ${n} that ${n === 1 ? 'is' : 'are'} ready` : 'Send without them'; }
async function finish() {
  const arts = D.items.map(it => {
    const fs = it.files.filter(f => f.state === 'stored');
    // half a card: its words wait with it on this device, and go once, with the whole thing
    if (!whole(it)) return { client_artifact_id: it.cid, kind: it.kind === 'date' ? 'memory' : it.kind || 'other', title: it.title.trim() || undefined, files: fs.map(f => f.fid), half: true };
    return { client_artifact_id: it.cid, kind: it.kind === 'date' ? 'memory' : it.kind || (fs.length ? 'other' : 'memory'), title: D.profile ? ((D.profile.photo ? 'About a picture · ' + D.profile.photo : D.profile.parent ? 'Possible ' + D.profile.parent + ' of ' + D.profile.pid : (D.profile.kind === 'fix' ? 'Correction' : 'Memory') + ' · ' + D.profile.pid) + (it.title.trim() ? ' · ' + it.title.trim() : '')).slice(0,200) : it.title.trim() || undefined, date_text: it.date_text.trim() || undefined, place_text: it.place_text.trim() || undefined,
      people_text: ((D.profile && D.profile.pid ? D.profile.pid + ' ' : '') + it.people_text.trim() + (it.people_unsure ? (it.people_text.trim() ? '; ' : '') + 'some people not known' : '')) || undefined, memory_text: it.memory_text.trim() || undefined, difference_note: it.difference_note.trim() || undefined, files: fs.map(f => f.fid) };
  }).filter(a => a.files.length || !a.half && (a.memory_text || (!D.profile && a.title))).map(({ half, ...a }) => a);
  if (D.profile && !arts.length) {
    sending = false; keepAwake(false);
    $('prog').textContent = 'Nothing arrived yet. Please retry the upload.';
    $('failRow').hidden = false; $('without').hidden = true; barOn(); $('retry').focus(); return;
  }
  const r = await call('finish', { batch_id: D.batch_id, artifacts: arts, privacy: D.privacy });
  D.status = 'sent'; sending = false; keepAwake(false);
  try { sessionStorage.removeItem('ff-country-reload'); } catch {}
  const keys = D.items.flatMap(it => it.files.filter(f => f.state === 'stored' && whole(it)))
    .concat([...(D.gone || []).flatMap(g => [...g.it.files, ...(g.it.gone || []).map(x => x.f)]), ...D.items.concat(D.cur).flatMap(it => (it.gone || []).map(g => g.f))]).map(f => blobKey(f.fid));
  // Pictures that didn't arrive stay on this device in a new draft: a photo taken from this page may have no other copy.
  const old = D, left = D.items.map(it => whole(it)
    ? { ...it, cid: uuid(), gone: [], memory_text: '', difference_note: '', files: it.files.filter(f => f.state !== 'stored' && f.code !== 'lost') }
    : { ...it, cid: uuid(), gone: [] }).filter(it => it.files.length)
    .map(it => ({ ...it, files: it.files.map(f => ({ ...f, state: 'new', why: null, code: null, tried: false })) }));
  let clean = true;
  try {
    if (left.length) { D = { ...newDraft(), archive_name: old.archive_name, blob_id: old.blob_id || old.id, items: left, ...(old.profile ? { profile: old.profile } : {}) }; await FFQ.set(draftKey(), D); }
    await FFQ.complete(draftKey(), old.id, keys);
  } catch { clean = false; }
  urls.forEach(u => URL.revokeObjectURL(u)); urls.clear();
  if (ended) return;
  if (!left.length) { D.items = []; D.gone = []; D.cur = newItem(''); D.on_behalf_of = null; }
  // the count at the top is of whole things: a card still missing a side waits here and is not called arrived
  const halves = new Set(arts.filter(x => old.items.some(it => it.cid === x.client_artifact_id && !whole(it))).map(x => x.client_artifact_id));
  receipt(r, halves.size, old.items.filter(it => halves.has(it.cid)).reduce((n, it) => n + it.files.filter(f => f.state === 'stored').length, 0));
  if (left.length) $('recSum').textContent += ' What didn’t arrive is still on this device, with the rest of its thing. Press Add more to try again.';
  if (!clean) $('recSum').textContent += ' Your browser could not clear the local copy. Keep this device private.';
}
$('retry').addEventListener('click', () => run());
$('without').addEventListener('click', async () => { $('failRow').hidden = true; barOn(); sending = true; try {
    for (const { f } of files()) if (f.state === 'failed' && f.tried && !GUEST) try { await call('confirm', { batch_id: D.batch_id, client_file_id: f.fid }); f.state = 'stored'; f.why = null; } catch (e) { if (e.code === 'not_allowed' || e.code === 'not_signed_in') throw e; }
    await finish(); } catch (e) { sending = false; if (e.code === 'not_allowed') { D.status = 'sending'; return run(); } $('prog').textContent = 'Couldn’t reach the archive. Check your connection, then try again.'; $('failRow').hidden = false; barOn(); } });

// ---------- receipt ----------
function receipt(r, half = 0, halfFiles = 0) {
  show('receipt');
  const miss = r.files_missing || 0;
  $('recSum').textContent = `${[plural(r.items.length - half, 'thing'), r.files_arrived - halfFiles ? plural(r.files_arrived - halfFiles, 'picture') : ''].filter(Boolean).join(' and ')} arrived safely in the ${arcLabel(r.archive_name)}. The keepers of that archive have them now.${miss ? ` ${plural(miss, 'picture')} didn’t arrive.` : ''}`;
  $('recList').innerHTML = r.items.map((it, i) => `<li class="it"><b>${i + 1}. ${esc(it.title || kindName(it.kind))}</b><span class="mut">${it.files_arrived || it.files_missing ? plural(it.files_arrived, 'picture') + ' arrived' : 'Arrived'}${it.files_missing ? `, ${it.files_missing} missing` : ''}</span></li>`).join('');
  $('recCode').textContent = `Receipt ${r.receipt_code}${r.sent_at ? ', ' + new Date(r.sent_at).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : ''}. Nothing is shown to anyone else until your keeper has looked at it.`;
  focusH('recH');
}
$('again').addEventListener('click', async () => { if (D.profile) { location.replace(document.body.dataset.archive ? 'add.html' : '/add/'); return; } if (D.status !== 'editing' || !allItems().length) D = newDraft(); await save(); arcs(); show('form'); render(); focusH('itemH'); });

// ---------- someone else's phone (31 Dec 2026): leave nothing of yours on this device ----------
const CLEARS = ['form', 'sending', 'receipt'];
function clearBox() {
  let d = $('clearW');
  if (!d) {
    d = document.createElement('details'); d.id = 'clearW'; d.className = 'donew clearw';
    d.innerHTML = '<summary>Using someone else’s phone or computer?</summary><div><p id="clearP"></p><button type="button" class="q" id="clearGo"></button><p id="clearS" class="err" role="alert" hidden></p></div>';
    d.lastChild.style.padding = '0 12px 12px'; d.querySelector('#clearP').style.margin = '0 0 8px';
    d.addEventListener('toggle', clearWords); d.querySelector('#clearGo').addEventListener('click', clearMine);
  }
  d.open = false; return d;
}
function clearWords() {
  const n = D && D.status !== 'sent' ? allItems().length : 0;
  const it = n === 1 ? 'it' : 'them';
  $('clearP').textContent = (n ? `${plural(n, 'thing')} here ${n === 1 ? 'hasn’t' : 'haven’t'} been sent. ` + (GUEST ? `Deleting removes ${it} and your name for good. Until then, anyone here who types your name can open ${it}.` : `Deleting removes ${it} for good and signs you out.`)
    : 'Nothing here is waiting to be sent. ' + (GUEST ? 'Deleting removes your name from this device.' : 'This signs you out.')) + ' Anything you already sent is safe with the keeper.';
  $('clearGo').textContent = GUEST ? 'Delete my things from this device' : 'Delete my things and sign out';
}
async function clearMine() {
  const key = draftKey(), g = GUEST; $('clearGo').disabled = true;
  ended = true;   // nothing may write the draft again while it is being deleted
  try {
    await FFQ.wipe(key);
    if ('caches' in window) { const from = +sessionStorage.getItem(GSHARE) || 0, c = await caches.open('ff-shared-v1'); if (from) await Promise.all((await c.keys()).filter(k => shareT(k) >= from).map(k => c.delete(k))); }
    sessionStorage.removeItem(GSHARE);
    if (g) { guestDrop(g); if (guestHas(g)) throw new Error('kept'); } else await FFF.signOut();
  } catch { ended = false; $('clearGo').disabled = false; $('clearS').hidden = false; $('clearS').textContent = 'This browser couldn’t delete everything. Please try again.'; return; }
  try { sessionStorage.setItem('ff-add-cleared', g ? 'guest' : 'account'); } catch {}
  location.replace(document.body.dataset.archive ? 'add.html' : '/add/');   // a new page, so nothing is left in this one either
}
function cleared() {   // once, straight after clearMine
  let was = ''; try { was = sessionStorage.getItem('ff-add-cleared') || ''; sessionStorage.removeItem('ff-add-cleared'); } catch {}
  if (!was) return false;
  const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row'); h2.textContent = 'Your things are gone from this device'; h2.tabIndex = -1;
  out.querySelector('p').textContent = `${was === 'guest' ? 'Your name, your unfinished things and their pictures were deleted.' : 'Your unfinished things and their pictures were deleted, and you are signed out.'} Photos you took may still be in this device’s own photo album, and the pages you opened are still in the browser’s history.`;
  out.querySelector('p.mut').hidden = true; row.hidden = false; row.innerHTML = `<a class="btn" href="${document.body.dataset.archive ? 'index.html' : '/'}">Done</a>`;
  show('out'); h2.focus(); return true;
}

// ---------- what you've sent: the server's own receipts, read again (never from this device's memory) ----------
// accepted is a keeper's decision only; "added to the archive" is said only when the server says it was applied
const ST = { awaiting_review: 'Waiting for a keeper to look at it.', needs_clarification: 'A keeper has a question for you.', accepted: 'A keeper accepted it. It isn’t in the archive yet.',
  deferred: 'A keeper will come back to it later.', declined: 'A keeper looked at it and didn’t add it.' };
// an archive's name may already end in "archive" ("Georgeson–Hiam family archive"): never say it twice (06 L-gl-a)
const shownName = n => { const a = TARGETS.find(x => x.name === n); return a && shareName(a.code) || n; };
const arcLabel = n => { n = String(shownName(n) || 'family').trim(); return /\barchive$/i.test(n) ? n : n + ' archive'; };
const stText = it => it.applied_at ? 'Added to the archive.' : (ST[it.status] || 'Arrived safely. Waiting for a keeper to look at it.');
async function sentList() {
  const box = $('sent'); box.textContent = 'Looking…';
  const r = await cfn({ op: 'my_batches' });
  if (!r.ok) { box.innerHTML = '<p class="err">Couldn’t check just now. Please try again later.</p>'; return; }
  const bs = (r.data.batches || []).filter(b => b.sent_at);
  if (!bs.length) { box.innerHTML = `<p class="mut">Nothing sent from this ${GUEST ? 'phone or computer' : 'account'} yet.</p>`; return; }
  box.innerHTML = `<ul class="lst">${bs.slice(0, 20).map(b => `<li class="it2"><span><b>${esc(new Date(b.sent_at).toLocaleDateString([], { month: 'short', day: 'numeric' }))}</b> · ${plural(b.items, 'thing')} to the ${esc(arcLabel(b.archive_name))} <span class="mut">${esc(b.receipt_code || '')}</span></span><button type="button" class="q sm" data-chk="${esc(b.batch_id)}">Check</button><div class="st" id="st-${esc(b.batch_id)}"></div></li>`).join('')}</ul>`;
}
$('sentW').addEventListener('toggle', () => { if ($('sentW').open) sentList(); });
$('sent').addEventListener('click', async e => {
  const btn = e.target.closest('[data-chk]'); if (!btn) return; const out = $('st-' + btn.dataset.chk); out.textContent = 'Checking…'; btn.disabled = true;
  const r = await cfn({ op: 'receipt', batch_id: btn.dataset.chk }); btn.disabled = false;
  if (!r.ok) { out.textContent = 'Couldn’t check just now. Please try again later.'; return; }
  out.innerHTML = `<ul class="sts">${(r.data.items || []).map((it, i) => `<li><b>${i + 1}. ${esc(it.title || kindName(it.kind))}</b>: ${esc(stText(it))}${it.status === 'needs_clarification' && it.status_note ? `<br><span class="q2">The keeper asks: ${esc(it.status_note)}</span>` : ''}${it.files_missing ? ` <span class="mut">${plural(it.files_missing, 'picture')} didn’t arrive.</span>` : ''}</li>`).join('')}</ul>`;
});

// ---------- archive choice ----------
const arcName = id => (TARGETS.find(x => x.id === id) || {}).name || (id === D.archive_id && D.archive_name) || 'family';
function arcs() {
  const sel = $('arc');
  if (TARGETS.length > 1 && !document.body.dataset.archive) { /* a family's own add.html adds to that family only */ sel.hidden = false; sel.innerHTML = TARGETS.map(a => `<option value="${esc(a.id)}"${a.id === D.archive_id ? ' selected' : ''}>${esc(shownName(a.name))}</option>`).join(''); }
  // once sending has started, the batch belongs to that archive: no switching
  sel.disabled = !!D.batch_id;
  const a = TARGETS.find(x => x.id === D.archive_id); if (a) D.archive_name = a.name;
  $('to').textContent = a && (TARGETS.length === 1 || document.body.dataset.archive) ? `for the ${arcLabel(a.name)}` : '';
  // who gets it and how it is looked at, said where the person decides to send
  $('bTo').textContent = `This goes to the keepers of the ${arcLabel(arcName(D.archive_id))}. They look at everything first: nothing is shown to anyone else, and nothing in the archive changes, until a keeper adds it.`;
}
// switching archive with things already in the draft: ask, never move them silently
let arcWant = null;
$('arc').addEventListener('change', async e => {
  const to = e.target.value;
  if (ended || D.profile || D.status !== 'editing' || D.batch_id || !TARGETS.some(a => a.id === to) || to === D.archive_id) { arcs(); return; }
  if (keptN()) {
    arcWant = to; e.target.value = D.archive_id;
    $('arcAskQ').textContent = `Send your ${plural(keptN(), 'thing')} to the ${arcLabel(arcName(to))} instead of the ${arcLabel(arcName(D.archive_id))}?`;
    $('arcYes').textContent = `Yes, the ${arcLabel(arcName(to))}`; $('arcNo').textContent = `Keep the ${arcLabel(arcName(D.archive_id))}`;
    $('arcAsk').hidden = false; $('arcYes').focus(); return;
  }
  await setArc(to);
});
async function setArc(to) { D.archive_id = to; D.archive_name = arcName(to); PREFS = {}; await save(); arcs(); }
$('arcYes').addEventListener('click', async () => { $('arcAsk').hidden = true; if (arcWant && D.status === 'editing' && !D.batch_id && TARGETS.some(a => a.id === arcWant)) { await setArc(arcWant); say(`Now going to the ${arcLabel(arcName(D.archive_id))}.`); } arcWant = null; $('arc').focus(); });
$('arcNo').addEventListener('click', () => { $('arcAsk').hidden = true; arcWant = null; $('arc').focus(); });

// Profile links carry only an archive code, an opaque profile id and intent.
function profileIntent(search) {
  const q = new URLSearchParams(search);
  const code = q.get('archive'), pid = q.get('person'), kind = q.get('kind'), photo = q.get('photo');
  // a picture in the viewer (26 Dec): "Share some information about this photo" carries only the picture's opaque file id
  if (['GH','HLA'].includes(code) && kind === 'photo' && /^img-[a-z0-9]{6,16}\.(jpg|jpeg|png|webp)$/.test(photo || '')) return { code, photo, kind };
  if (!['GH','HLA'].includes(code) || !/^P[0-9]{3,6}$/.test(pid) || !['memory','fix'].includes(kind)) return null;
  const parent = q.get('parent');
  if (kind === 'fix' && (parent === 'father' || parent === 'mother')) return { code, pid, kind, parent };
  return { code, pid, kind };
}
const intent = profileIntent(location.search);
// Signing in comes back to the same family this visit pointed at, card or not (25 Dec)
function returnTo() {
  if (document.body.dataset.archive) return location.pathname + location.search;   // stay on the family's own page, card link or not
  if (intent) return '/add/?' + new URLSearchParams({archive:intent.code,person:intent.pid,kind:intent.kind,...(intent.parent ? {parent:intent.parent} : {})});
  const g = guestCodes(); return '/add/' + (g.sure ? '?archive=' + g.codes[0] : '');
}
if (intent || document.body.dataset.archive) $('out').querySelector('a').href = '/sign-in/?next=' + encodeURIComponent(returnTo());
// On a family archive's own add.html, the way out after sending goes back into that archive, not to the company pages
if (document.body.dataset.archive) { const a = $('receipt').querySelector('a.btn[href="/account/"]'); if (a) { a.href = 'index.html'; a.textContent = 'Back to the family home'; } }
function profileForm(ctx) {
  const fix = ctx.kind === 'fix';
  if (ctx.photo) { photoForm(ctx); return; }
  $('h1').textContent = ctx.parent ? 'Who was their ' + ctx.parent + '?' : fix ? 'Suggest a correction' : 'Share a memory or photo';
  document.title = $('h1').textContent + ' · Four Frogs Family';
  const prompt = document.querySelector('label[for=fMem]');
  prompt.textContent = ctx.parent ? 'What do you know about their ' + ctx.parent + '? How did you find out?' : fix ? 'What should change, and how do you know?' : 'What do you remember?';
  const note = document.createElement('p');
  note.textContent = 'For profile ' + ctx.pid + ' · ' + shownName(TARGETS.find(a => a.id === D.archive_id).name) + '. A keeper will review this. Photos are optional.';
  $('h1').after(note);
  $('more').open = true;
  $('more').prepend(prompt,$('fMem'));
  $('limits').before($('more'));
  $('arc').disabled = true;
}
// "Share some information about this photo" from a picture viewer (26 Dec): the picture shows at the top of the form
function photoForm(ctx) {
  $('h1').textContent = 'Share some information about this photo';
  document.title = $('h1').textContent + ' · Four Frogs Family';
  const prompt = document.querySelector('label[for=fMem]');
  prompt.textContent = 'What do you know about it? Who is in it, where and when it was taken, what was happening.';
  const note = document.createElement('div'); note.className = 'about-pic';
  if (document.body.dataset.archive) { const im = document.createElement('img'); im.src = 'images/' + ctx.photo; im.alt = ''; im.onerror = () => { im.src = ctx.photo; im.onerror = () => im.remove(); }; note.append(im); }
  const p = document.createElement('p'); p.textContent = 'A keeper will read this before anything changes. You can add photos or papers too.'; note.append(p);
  $('h1').after(note);
  $('more').open = true;
  $('more').prepend(prompt,$('fMem'));
  $('limits').before($('more'));
  $('arc').disabled = true;
}
// ---------- the country they live in (platform 0061/0062) ----------
// The person's own answer decides, never where they connect from. This page doesn't know which countries are open: the
// archive says so, and keeps no answer from one that isn't. Codes = ISO 3166-1, the same 249 the archive has.
const COUNTRY_CODES = 'ADAEAFAGAIALAMAOAQARASATAUAWAXAZBABBBDBEBFBGBHBIBJBLBMBNBOBQBRBSBTBVBWBYBZCACCCDCFCGCHCICKCLCMCNCOCRCUCVCWCXCYCZDEDJDKDMDODZECEEEGEHERESETFIFJFKFMFOFRGAGBGDGEGFGGGHGIGLGMGNGPGQGRGSGTGUGWGYHKHMHNHRHTHUIDIEILIMINIOIQIRISITJEJMJOJPKEKGKHKIKMKNKPKRKWKYKZLALBLCLILKLRLSLTLULVLYMAMCMDMEMFMGMHMKMLMMMNMOMPMQMRMSMTMUMVMWMXMYMZNANCNENFNGNINLNONPNRNUNZOMPAPEPFPGPHPKPLPMPNPRPSPTPWPYQARERORSRURWSASBSCSDSESGSHSISJSKSLSMSNSOSRSSSTSVSXSYSZTCTDTFTGTHTJTKTLTMTNTOTRTTTVTWTZUAUGUMUSUYUZVAVCVEVGVIVNVUWFWSYEYTZAZMZW'.match(/../g);
function countryField(id) {
  let nm = c => c; try { const n = new Intl.DisplayNames(['en'], { type: 'region' }); nm = c => n.of(c) || c; } catch {}
  const o = c => `<option value="${c}">${esc(nm(c))}</option>`, rest = COUNTRY_CODES.filter(c => c !== 'US').sort((a, b) => nm(a).localeCompare(nm(b), 'en'));
  return `<label for="${id}">Where do you live?</label><select id="${id}" autocomplete="country" aria-describedby="${id}H"><option value="">Choose a place</option>${o('US')}${rest.map(o).join('')}</select><p id="${id}H" class="mut">We ask because we can currently accept contributions only from approved places.</p>`;
}
// Not from there yet: said before anything is sent, with a way back for a wrong choice. Words: Counsel, 1 Jan 2027.
const thePlace = n => /( Islands|Republic|Territor(y|ies))$|^(Philippines|Netherlands|Bahamas|Gambia|Maldives|Seychelles|Comoros|United |Isle )/.test(n) ? 'the ' + n : n;
function countryHeld(name, kept, back) {
  const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row');
  h2.textContent = `We can’t accept contributions from ${thePlace(name)} yet`; h2.tabIndex = -1;
  out.querySelector('p').textContent = `We did not accept your contribution.${kept ? ' What you started is still on this device.' : ''} If you have a family link, you can still open the pages you’re allowed to see.`;
  out.querySelector('p.mut').hidden = true; row.hidden = false; row.className = 'row'; row.innerHTML = '<button type="button" class="q" id="cBack">Choose a different place</button>';
  show('out'); h2.focus({ preventScroll: true }); $('cBack').addEventListener('click', back);
}
const picked = s => s.options[s.selectedIndex].textContent;
// Someone who can already add here but hasn't said where they live. Resolves once the archive has a country it can take things from.
function askCountry() {
  return new Promise(resolve => {
    const ask = async () => {
      const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row');
      const d = await FFQ.get(draftKey()).catch(() => null), kept = !!d && d.owner === owner && d.status !== 'sent' && (d.items?.length || hasContent(d.cur));
      h2.textContent = 'One thing first'; h2.tabIndex = -1;
      out.querySelector('p').textContent = 'We ask everyone this once.' + (kept ? ' What you started is still on this device.' : '');
      out.querySelector('p.mut').hidden = true; row.hidden = false; row.className = 'row gform';
      row.innerHTML = countryField('cWhere') + '<button type="button" id="cGo">Continue</button><p id="cS" class="mut" role="status"></p>';
      show('out'); h2.focus({ preventScroll: true });
      $('cGo').addEventListener('click', async () => {
        const s = $('cWhere'), name = picked(s);
        if (!s.value) { $('cS').textContent = 'Please choose where you live.'; s.focus(); return; }
        $('cGo').disabled = true; $('cS').textContent = 'One moment…';
        const r = await cfn({ op: 'country', country: s.value }); await sameSession();
        if (r.ok) { $('gate').textContent = 'Opening…'; show('gate'); resolve(); return; }
        if (r.data.error === 'country_held') { countryHeld(name, kept, ask); return; }
        $('cGo').disabled = false; $('cS').textContent = 'That didn’t work. Check your connection and try again.';
      });
    };
    ask();
  });
}

// ---------- the Terms of Use (platform 0064) ----------
const TERMS = '2027-01-01';   // the page's effective date; the archive says which version it wants from someone it already knows
const TERMS_LINK = '<a href="/terms/" target="_blank" rel="noopener" aria-label="Terms of Use, opens in a new tab">Terms of Use</a>';
const termsBoxes = (a, b) => `<label class="chk"><input type="checkbox" id="${a}"> <span>I agree to the Four Frogs Family ${TERMS_LINK}.</span></label>` +
  `<label class="chk"><input type="checkbox" id="${b}"> <span>I have the right to share this material and to let Four Frogs Family use it as described in the ${TERMS_LINK}.</span></label>`;
function termsMissing(a, b, s) {   // both are needed, and each is its own answer
  if (!$(a).checked) { $(s).textContent = 'Please tick that you agree to the Terms of Use.'; $(a).focus(); return true; }
  if (!$(b).checked) { $(s).textContent = 'Please tick that you have the right to share this.'; $(b).focus(); return true; }
  return false;
}
// Someone who can already add here but hasn't agreed to this version. Resolves once the archive has kept their answer.
async function askTerms(version) {
  const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row');
  const d = await FFQ.get(draftKey()).catch(() => null), kept = !!d && d.owner === owner && d.status !== 'sent' && (d.items?.length || hasContent(d.cur));
  h2.textContent = 'Terms of Use'; h2.tabIndex = -1;
  out.querySelector('p').textContent = 'Please read the Terms of Use and agree before you add something.' + (kept ? ' What you started is still on this device.' : '');
  out.querySelector('p.mut').hidden = true; row.hidden = false; row.className = 'row gform';
  row.innerHTML = termsBoxes('tAgree', 'tMine') + '<button type="button" id="tGo">Agree and continue</button><p id="tS" class="mut" role="status"></p>';
  show('out'); h2.focus({ preventScroll: true });
  return new Promise(resolve => $('tGo').addEventListener('click', async () => {
    if (termsMissing('tAgree', 'tMine', 'tS')) return;
    $('tGo').disabled = true; $('tS').textContent = 'One moment…';
    const r = await cfn({ op: 'agree', version }); await sameSession();
    if (r.ok) { $('gate').textContent = 'Opening…'; show('gate'); resolve(); return; }
    $('tGo').disabled = false; $('tS').textContent = 'That didn’t work. Check your connection and try again.';
  }));
}

// ---------- no account: which family, then a guest key ----------
const CODE_OF = { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA' };
// Which family? Only from where this visit came from: a Wheel card link (?archive=GH), the page that sent them here
// (same-site referrer path) or the family card they arrived by (ff-entry). Otherwise they choose; never a silent default.
// A family this device has already opened or sent something to. Signed-out visitors are never shown any other family (31 Dec 2026).
const GUEST_FAMILIES = ['GH', 'HLA'];
const openedHere = c => { try { return !!localStorage.getItem(GSTORE(c)) || localStorage.getItem('ff-app-family') === HOMES[c] || [localStorage, sessionStorage].some(s => Object.keys(s).some(k => k.includes(':' + HOMES[c]))); } catch { return false; } };
const PRACTICE = { 'mustermann-vandersample': '/mustermann-vandersample/share.html' };
function guestCodes() {
  // a family archive's own add.html (26 Dec 2026) says which family it is: that settles it
  const home = document.body.dataset.archive;
  if (home && CODE_OF[home]) return { codes: [CODE_OF[home]], sure: true };
  if (home && PRACTICE[home]) return { codes: [], sure: false, practice: home };
  const q = new URLSearchParams(location.search), asked = (q.get('archive') || q.get('a') || '').toUpperCase();
  if (/^[A-Z]{2,6}$/.test(asked)) return { codes: [asked], sure: true };
  try { const r = new URL(document.referrer); const m = r.origin === location.origin && r.pathname.match(/^\/([a-z0-9-]+)\//); const c = m && CODE_OF[m[1]]; if (c) return { codes: [c], sure: true };
    // Came from the example family: it is practice only, so never fall back to a real family remembered from earlier (FQC-025/053).
    if (m && PRACTICE[m[1]]) return { codes: [], sure: false, practice: m[1] }; } catch {}
  // No referrer (typed or bookmarked /add/) and this browser has opened the example family: don't guess a real family
  // from an earlier card, let the person choose (06 L-g3-a, 20 Dec).
  let sawPractice = false; try { sawPractice = Object.keys(localStorage).some(k => Object.keys(PRACTICE).some(d => k.includes('/' + d + '/'))); } catch {}
  const hint = sawPractice ? '' : askHint(); if (hint) return { codes: [hint], sure: true };
  return { codes: GUEST_FAMILIES.filter(openedHere), sure: false };
}
function practiceStop(practice) {  // stop before any personal question; send them to the example's own practice form
    const out = $('out'); out.querySelector('h2').textContent = 'This is the example family';
    out.querySelector('p').textContent = 'The Mustermann–Vandersample family is made up, so nothing is sent from it. You can try adding something on its practice page.';
    const row = out.querySelector('.row'); row.hidden = false; row.innerHTML = '';
    const a = document.createElement('a'); a.className = 'btn'; a.href = PRACTICE[practice]; a.textContent = 'Try the practice page'; row.append(a);
    if (document.body.dataset.addDate) { const b = document.createElement('a'); b.className = 'btn q'; b.href = document.body.dataset.addDate.replace(/[?&]embed=1/, ''); b.textContent = 'Try adding a date'; row.append(b); }   // the example family's own practice Add a date
    out.querySelector('p.mut').hidden = true; show('out'); return false;
}
// Signed in: a visit that points at one family never opens another family's form by itself (Pair B, 25 Dec 2026).
// code = the family pointed at that this account can't add to; empty = nothing pointed at one, and there are several.
// The other families are links that name themselves, so changing family is always the person's own choice.
function chooseFamily(code) {
  const out = $('out'), h2 = out.querySelector('h2'), p = out.querySelector('p'), row = out.querySelector('.row'), mut = out.querySelector('p.mut');
  mut.hidden = true; row.hidden = false; row.innerHTML = '';
  const fam = code && (ASK_NAMES[code] ? famOf(code) : 'that family');
  const btn = (href, text, cls) => { const a = document.createElement('a'); a.className = cls; a.href = href; a.textContent = text; row.append(a); };
  if (code) {
    h2.textContent = `You can’t add to ${fam}’s archive yet`;
    p.textContent = 'Nothing has been sent. Ask its keeper for access. Once they say yes, you can add here.';
    if (ASK_NAMES[code]) btn('/account/?from=' + encodeURIComponent(returnTo()) + '#ask/' + code, `Ask to join ${ASK_NAMES[code]}’s Wheel`, 'btn');
  } else { h2.textContent = 'Which family is this for?'; p.textContent = 'Choose where your photos and memories should go.'; }
  TARGETS.forEach(a => btn('/add/?archive=' + encodeURIComponent(a.code), code ? `Add to the ${arcLabel(a.name)} instead` : `The ${arcLabel(a.name)}`, code ? 'btn q' : 'btn'));
  h2.tabIndex = -1; show('out'); h2.focus({ preventScroll: true });
}
// Nothing says which family: ask for the family's own link, card or codeword. No family is named or counted here.
function askCodeword() {
  const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row');
  h2.textContent = 'Which family is this for?';
  out.querySelector('p').textContent = 'Open the link your family shared or scan their card. Or type your family codeword here. You don’t need an account.';
  out.querySelector('p.mut').hidden = true; row.hidden = false; row.className = 'row gform';
  row.innerHTML = '<form class="cw" id="cw-form" autocomplete="off" novalidate><label for="cw-word">Family codeword</label>' +
    '<div class="cw-row"><input id="cw-word" name="cw" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="cw-msg"><button id="cw-go" type="submit">Find our family</button></div>' +
    '<p class="cw-msg" id="cw-msg" role="status" aria-live="polite"></p></form>' +
    '<a class="btn q" href="/sign-in/?next=%2Fadd%2F">I have an account: sign in</a><a class="btn q" href="' + PRACTICE['mustermann-vandersample'] + '">Try it with the example family</a>';
  show('out');
  // an archive's front door goes to its Add something page; a card address passes it on (assets/entry/ff-entry.js)
  window.FF_CODEWORD_GO = path => { const [base, at] = path.split('#'); return Object.values(HOMES).includes(base) ? base + 'add.html' : base + '?to=add' + (at ? '#' + at : ''); };
  for (const src of CODEWORD_JS) { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); }
}
const CODEWORD_JS = ['/assets/codeword/codewords.js?v=994486a5', '/assets/codeword/ff-codeword.js?v=a534c2f2'];
// Someone added things from this device before, perhaps someone else. Say so, name nobody, and let them say who they are.
function whoIsHere(code) {
  const out = $('out'), h2 = out.querySelector('h2'), row = out.querySelector('.row');
  h2.textContent = ASK_NAMES[code] ? `Add something for ${famOf(code)}` : 'Add something'; h2.tabIndex = -1;
  out.querySelector('p').textContent = 'Someone has added things from this device before. If it was you, type your name the same way to carry on. If not, type yours to start your own.';
  out.querySelector('p.mut').hidden = true; row.hidden = false; row.className = 'row gform';
  row.innerHTML = '<label for="wName">Your name</label><input id="wName" autocomplete="off" maxlength="120" aria-describedby="wS"><p id="wS" class="mut" role="alert"></p><button type="button" id="wGo">Continue</button><a class="btn q" href="/sign-in/?next=' + encodeURIComponent(returnTo()) + '">I have an account: sign in</a>';
  show('out'); h2.focus({ preventScroll: true });
  return new Promise(resolve => {
    const go = () => { const name = $('wName').value.trim(); if (!name) { $('wS').textContent = 'Please type your name.'; $('wName').focus(); return; }
      $('gate').textContent = 'Opening…'; const g = guestNamed(code, name); if (g) show('gate'); resolve(g || { name }); };
    $('wGo').addEventListener('click', go); $('wName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  });
}
async function guestBoot() {
  const { codes, sure, practice } = guestCodes();
  if (practice) return practiceStop(practice);
  if (!codes.length) { askCodeword(); return false; }
  // a returning guest carries on with the family they chose before, but only when this visit points at it too
  let typed = '';
  for (const c of codes) await guestSweep(c);
  if (sure) {
    const me = guestMe(codes[0]); if (me) return guestUse(me);
    if (guestList(codes[0]).length) { const g = await whoIsHere(codes[0]); if (g.key) return guestUse(g); typed = g.name; }
  }
  const out = $('out'), h2 = out.querySelector('h2'), p = out.querySelector('p'), row = out.querySelector('.row'), mut = out.querySelector('p.mut');
  row.classList.add('gform');
  const famName = c => ASK_NAMES[c] ? famOf(c).replace(/^the /, 'The ') : c;
  h2.textContent = sure && ASK_NAMES[codes[0]] ? `Add something for ${famOf(codes[0])}` : 'Add something, no account needed';
  p.textContent = 'Share a photo, a document or a memory with the family keeper. You’ll get a reference number when it arrives.';
  mut.hidden = true; row.hidden = false;
  row.innerHTML = (!sure ? '<fieldset class="gfam"><legend>Which family is this for?</legend>' + codes.map(c => `<label class="chk"><input type="radio" name="gfam" value="${esc(c)}"> ${esc(famName(c))}</label>`).join('') + '<button type="button" class="q" id="gOther">Another family</button></fieldset>' : '') +
    '<label for="gName">Your name</label><input id="gName" autocomplete="name" maxlength="120" required aria-describedby="gNameH"><p id="gNameH" class="mut">So the keeper knows who sent it.</p>' +
    '<label for="gRel">How are you related? <span class="mut">(optional)</span></label><input id="gRel" maxlength="80" autocomplete="off" placeholder="For example, a cousin">' + countryField('gWhere') +
    termsBoxes('gTerms', 'gMine') +
    '<label class="chk"><input type="checkbox" id="gAdult"> I’m 18 or older</label>' +
    '<button type="button" id="gGo">Start adding</button><a class="btn q" href="/sign-in/?next=' + encodeURIComponent(returnTo()) + '">I have an account: sign in</a><p id="gS" class="mut" role="status"></p>';
  show('out');
  if (typed) { $('gName').value = typed; $('gNameH').textContent = guestLost(codes[0], typed) ? 'What you started is still here. Please fill this in once more to carry on.' : 'Nothing is waiting under this name on this device. If you started something here before, try your name the way you typed it then.'; h2.tabIndex = -1; h2.focus({ preventScroll: true }); }
  $('gOther')?.addEventListener('click', () => { askCodeword(); $('cw-word').focus(); });
  return new Promise(resolve => {
    $('gGo').addEventListener('click', async () => {
      const code = sure ? codes[0] : document.querySelector('input[name=gfam]:checked')?.value;
      if (!code) { $('gS').textContent = 'Please choose which family this is for.'; document.querySelector('input[name=gfam]').focus(); return; }
      const prev = guestNamed(code, $('gName').value);  // the same name has sent from this device: carry on, no new key
      if (prev) { guestUse(prev); $('gate').textContent = 'Opening…'; show('gate'); resolve(true); return; }
      if (!$('gName').value.trim()) { $('gS').textContent = 'Please type your name, so the keeper knows who sent it.'; $('gName').focus(); return; }
      const at = $('gWhere');
      if (!at.value) { $('gS').textContent = 'Please choose where you live.'; at.focus(); return; }
      if (termsMissing('gTerms', 'gMine', 'gS')) return;
      if (!$('gAdult').checked) { $('gS').textContent = 'Please tick “I’m 18 or older”. Younger family members add things with a grown-up’s help.'; $('gAdult').focus(); return; }
      $('gGo').disabled = true; $('gS').textContent = 'One moment…';
      let r = null;
      try { r = await fetch(FFF.url + '/functions/v1/contribute', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: FFF.key }, body: JSON.stringify({ op: 'guest_start', archive_code: code, adult: true, mine_to_share: true, country: at.value, terms: TERMS }), credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch {}
      const d = r ? await r.json().catch(() => ({})) : {};
      if (d.error === 'country_held') { countryHeld(picked(at), false, () => { row.className = 'row'; guestBoot().then(resolve); }); return; }
      if (!r || !r.ok || !d.guest_key) {
        $('gGo').disabled = false;
        $('gS').textContent = r && r.status === 429 ? 'Lots of people are adding right now. Please try again in a few minutes.' :
          r && r.status === 403 ? 'This family isn’t taking things without an account. Please sign in, or ask your keeper.' : 'Couldn’t reach the family archive. Check your connection and try again.';
        return;
      }
      guestUse({ code, key: d.guest_key, name: $('gName').value.trim().slice(0, 120), relation: $('gRel').value.trim().slice(0, 80) });
      const lost = GUEST && guestLost(code, GUEST.name); if (lost) try { await guestCarry(lost, GUEST); } catch {}   // not moved: it waits under the same name
      if (!GUEST) { $('gGo').disabled = false; $('gS').textContent = 'This browser won’t keep your place. Please allow site storage, or sign in.'; return; }
      $('gate').textContent = 'Opening…'; show('gate');
      resolve(true);
    });
  });
}
// ---------- start ----------
(async () => {
  backLink();
  if (cleared()) return;
  const w = await FFF.where();
  sb = FFF.sb;
  if (w === 'signin') { if (!await guestBoot()) return; }
  else {
  if (w === 'newpw' || w === 'mfa') { location.replace('/sign-in/?next=' + encodeURIComponent(returnTo())); return; }
  const verified = await sb.auth.getUser();
  owner = verified.data?.user?.id;
  if (!owner || verified.error) { $('gate').textContent = 'Please sign in again before adding anything.'; return; }
  sb.auth.onAuthStateChange((event,session) => {
    if (event === 'SIGNED_OUT' || session?.user?.id !== owner) stopSession();
  });
  }
  await sameSession();
  const t = await cfn({ op: 'targets' });
  await sameSession();
  if (!t.ok && GUEST && t.data.error === 'not_signed_in') { location.reload(); return; }
  if (!t.ok) { $('gate').textContent = t.data.error === 'not_signed_in' ? 'Please sign in again.' : 'Couldn’t reach the family archive. Check your connection and reload this page.'; return; }
  TARGETS = t.data.archives || [];
  if (!await singleWriter()) {
    $('gate').textContent = 'Add something is already open. Close the other tab and reload this page.'; return;
  }
  // Never adopt an ownerless legacy queue. Do not erase someone else's work.
  try { D = await FFQ.get(draftKey()); }
  catch { $('gate').textContent = 'Your draft could not be opened. Please try again.'; return; }
  await sameSession();
  // the draft's archive is no longer open to this account: keep the draft here, say so (never move it silently)
  if (D && D.owner === owner && D.status !== 'sent' && !TARGETS.some(a=>a.id===D.archive_id) && keptN()) { held(); return; }
  if (!TARGETS.length) { await nothingYet(); return; }
  if (t.data.country && t.data.country !== 'ok') { await askCountry(); await sameSession(); }   // an older archive function doesn't say: carry on
  if (t.data.terms && t.data.terms.state === 'needed') { await askTerms(t.data.terms.version); await sameSession(); }   // the same: no answer means nobody is asked
  // the family this visit points at (card link, the page it came from, or the family card it arrived by)
  const from = GUEST ? { codes: [], sure: false } : guestCodes(), want = from.sure ? from.codes[0] : from.practice && TARGETS.some(a => a.code === 'MV') ? 'MV' : '';
  const wanted = want && TARGETS.find(a => a.code === want), sending = !!D && D.status === 'sending', kept = !!D && D.status === 'editing' && keptN() > 0;
  if (!sending && from.practice && !want) { practiceStop(from.practice); return; }
  if (!sending && want && !wanted) { chooseFamily(want); return; }
  if (!sending && !want && !kept && TARGETS.length > 1 && !GUEST) { chooseFamily(''); return; }
  if (D && (D.owner !== owner || !TARGETS.some(a=>a.id===D.archive_id))) {
    $('gate').textContent = 'This draft is unavailable. Please check your family access before continuing.'; return;
  }
  if (intent) {
    const dest = TARGETS.find(a => a.code === intent.code);
    if (!dest) { chooseFamily(intent.code); return; }
    if ((D && D.status !== 'sent' && (D.status === 'sending' || keptN()) &&
      (D.archive_id !== dest.id || D.profile?.pid !== intent.pid || D.profile?.kind !== intent.kind || D.profile?.parent !== intent.parent || D.profile?.photo !== intent.photo))) {
      $('gate').textContent = `What you started for the ${arcLabel(arcName(D.archive_id))} is still here. Finish it first, then come back to this card.`;
      const link = document.createElement('a'), had = TARGETS.find(a => a.id === D.archive_id); link.href = '/add/' + (had ? '?archive=' + encodeURIComponent(had.code) : ''); link.textContent = 'Open what you started';
      $('gate').append(' ',link); return;
    }
    if (!D || D.status === 'sent' || (D.status === 'editing' && !keptN())) {
      D = newDraft(); D.archive_id = dest.id; D.cur.kind = 'memory'; D.profile = intent;
    }
  }
  if (!D || D.status === 'sent' || (!intent && D.profile && wanted && !sending && !kept)) D = newDraft();
  if (wanted && !sending && !kept && !D.batch_id && D.archive_id !== wanted.id) { D.archive_id = wanted.id; PREFS = {}; }
  if (D.profile && !TARGETS.some(a => a.id === D.archive_id && a.code === D.profile.code)) {
    $('gate').textContent = 'Please sign in with the account that started this draft.'; return;
  }
  if (!D.archive_id && D.status === 'editing') D.archive_id = TARGETS[0].id;   // only one family to choose from: more than one asks first
  arcs();
  const again = D.status === 'sending' && unasked(); if (again) { D.status = 'editing'; D.on_behalf_of = null; await save(); }
  if (D.status === 'sending') { $('prog').textContent = 'Picking up where it stopped…'; run(); return; }
  if (new URLSearchParams(location.search).get('what') === 'date' && !D.profile && !hasContent(D.cur)) {
    D.cur.kind = 'date'; seedEvent(); const q = new URLSearchParams(location.search), m = +q.get('month'), d = +q.get('day');
    if (m >= 1 && m <= 12 && Number.isInteger(m)) { D.cur.ev.m = String(m); if (d >= 1 && d <= 31 && Number.isInteger(d)) D.cur.ev.d = String(d); setEvent(D.cur); } }   // old Add a date links
  show('form'); render();
  takeShared();
  if (D.profile) profileForm(D.profile);
  // things kept from before belong to another family than the one this visit came from: ask, never move them
  if (wanted && kept && !D.profile && !D.batch_id && D.archive_id !== wanted.id) { const s = $('arc'); s.value = wanted.id; s.dispatchEvent(new Event('change')); }
  if (again) say('Nothing was sent yet. Please press Send: there is a new question about the person who told the story.', true);
  else if (allItems().length) say(`Your ${plural(allItems().length, 'thing')} from before ${allItems().length === 1 ? 'is' : 'are'} still here.`);
  if (!(await FFQ.persistent())) say('This browser won’t keep pictures if the page closes. Send before you leave.', true);
})().catch(e => { if (e?.code !== 'not_signed_in') throw e; });  // a changed session or key reloads the page (06 L-gs-a)
}
