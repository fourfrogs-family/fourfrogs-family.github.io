#!/usr/bin/env node
/* Design mistakes check (Halley, 27 Dec 2026). Design Bible 04 §10 "Design mistakes we don't make".

   Opens every served page of the company site and the three archives from local checkouts (no live site, no network),
   on a computer (1280x900) and a phone (390x844), and measures what a machine can measure:
     G  gradient       a colour that fades into another colour (hard-edged stripes and flat fills are fine)
     C  boxes          a box inside a box; three or more one-line boxes stacked where a list would do
     R  corners        a pill inside a pill; an inner corner rounder than the outer corner allows (outer radius - gap)
     B  buttons        two or more filled buttons side by side in one group
     W  weights        more than two text weights drawn in Inter on one page (the font files map 100-500 and 600-900)
     T  centred text   a centred paragraph of three or more lines
     L  line breaks    a heading or button whose last line is one short word
     H  heading gap    a heading as close to what is above it as to what it names
     P  padding        a button less than 8 px under the field above it (Halley, 28 Dec 2026: they were touching)
   It can't judge focal point or point of view. Those two need eyes: use --shots.

   Findings are listed, never "scored". G, R, T and pill-in-pill must be zero (exit 1); the rest are for a person to read.

     node tools/design_mistakes_check.js [--only brand,gh,hl,mv,account,admin] [--filter regex] [--out dir] [--shots] [--conc 4]
     FF_ARCHIVES / FF_PLATFORM point at the sibling checkouts (default ../).
   Account pages use the signed-in stand-in in tools/add/harness.js; admin uses the practice fixtures in platform/tests/admin. */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const ROOT = path.resolve(__dirname, '..'), SIB = process.env.FF_ARCHIVES || path.join(ROOT, '..');
const PLAT = process.env.FF_PLATFORM || path.join(SIB, 'platform');
const ONLY = String(opt('only', 'brand,gh,hl,mv,account,admin')).split(','), FILTER = opt('filter', ''), SHOTS = !!opt('shots', false);
const OUT = opt('out', '/tmp/design-mistakes'), CONC = +opt('conc', 4);
const REPO = { gh: 'georgeson-hiam', hl: 'harris-ledford-archive', mv: 'mustermann-vandersample' };
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', json: 'application/json' };
const SKIP_DIRS = ['tools', 'assets', 'fonts', 'node_modules', 'halley', 'how-i-built-this', 'tour', '_site', 'admin', 'account'];

function fileFor(p) {
  p = decodeURIComponent(p); if (p.endsWith('/')) p += 'index.html';
  const seg = p.split('/')[1], arch = Object.values(REPO).includes(seg);
  const f = arch ? path.join(SIB, seg, p.slice(seg.length + 2)) : path.join(ROOT, p);
  return fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
}
function pages() {
  const L = [];
  if (ONLY.includes('brand')) (function walk(d) {
    for (const f of fs.readdirSync(d, { withFileTypes: true })) {
      if (f.name.startsWith('.') || SKIP_DIRS.includes(f.name)) continue;
      if (f.isDirectory()) walk(path.join(d, f.name));
      else if (f.name === 'index.html') { const r = path.relative(ROOT, d); L.push({ site: 'brand', url: '/' + (r ? r + '/' : '') }); }
    }
  })(ROOT);
  for (const k of Object.keys(REPO)) if (ONLY.includes(k)) {
    for (const f of fs.readdirSync(path.join(SIB, REPO[k])).filter(f => f.endsWith('.html') && f !== '404.html' && !/trial/.test(f)).sort()) L.push({ site: k, url: `/${REPO[k]}/${f}` });
    for (const v of ['stories', 'timeline', 'papers', 'numbers', 'records', 'album']) L.push({ site: k, url: `/${REPO[k]}/discoveries.html?view=${v}` });
    L.push({ site: k, url: `/${REPO[k]}/storymap.html?view=places` });
  }
  if (ONLY.includes('account')) for (const h of ['', '#profile', '#security', '#prefs', '#notify', '#wheels', '#invitations', '#privacy', '#support', '#download', '#close', '#start', '#ask/MV', '#a/ZZA/manage', '#a/ZZA/pond', '#a/ZZA/reviews', '#a/ZZA/family']) L.push({ site: 'account', url: '/account/' + h });
  if (ONLY.includes('admin')) for (const [fx, hs] of [
    ['customers', ['home', 'decisions', 'deliverables', 'held', 'updates', 'ask', 'accounts', 'accounts/a0000000-0000-4000-8000-000000000002', 'requests', 'waitlist', 'content', 'health', 'platform', 'team', 'staff', 'audit', 'account']],
    ['archives', ['archives', 'archives/GH']], ['money', ['money']], ['cases', ['cases']]]) for (const h of hs) L.push({ site: 'admin', url: '/admin/#' + h, fixtures: fx });
  return L.filter(p => !FILTER || new RegExp(FILTER).test(p.url));
}

// ---------- measured in the page ----------
function measure() {
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; return e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && r.right > 0 && r.left < innerWidth && r.bottom + scrollY > 0; };
  const name = e => { let s = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : ''); return s; };
  const say = e => (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50);
  const F = [], add = (k, e, d) => F.push({ k, el: name(e), d: d || '', t: say(e) });
  const all = [...document.querySelectorAll('body *')].filter(e => !e.closest('svg,canvas,.leaflet-container,[hidden]') && vis(e));
  const cs = new Map(all.map(e => [e, getComputedStyle(e)]));
  const clear = c => c === 'transparent' || /rgba\([^)]*, 0\)/.test(c);
  // gradients: split stops at top level; a fade is two different colours at different positions
  function fades(bg) {
    const out = [];
    for (const m of bg.matchAll(/(?:repeating-)?(?:linear|radial|conic)-gradient\(/g)) {
      let i = m.index + m[0].length, d = 1, s = i; while (d && i < bg.length) { if (bg[i] === '(') d++; if (bg[i] === ')') d--; i++; }
      const parts = bg.slice(s, i - 1).split(/,(?![^(]*\))/).map(x => x.trim()).filter(x => /rgb|#|transparent|color\(/.test(x));
      const st = []; for (const p of parts) { const c = p.match(/^(rgba?\([^)]*\)|color\([^)]*\)|transparent)/); if (!c) continue; const pos = p.slice(c[0].length).trim().split(/\s+/).filter(Boolean); st.push(...(pos.length ? pos : [null]).map(q => [c[0], q])); }
      for (let j = 1; j < st.length; j++) if (st[j][0] !== st[j - 1][0]) { const a = parseFloat(st[j - 1][1]), b = parseFloat(st[j][1]); if (!(Math.abs(b - a) <= 1.01) && !(b < a)) { out.push(m[0].slice(0, -1)); break; } }
    }
    return out;
  }
  for (const e of all) for (const ps of [null, '::before', '::after']) { const s = ps ? getComputedStyle(e, ps) : cs.get(e); if (ps && s.content === 'none') continue; if (s.backgroundImage.includes('gradient')) { const f = fades(s.backgroundImage); if (f.length) add('G', e, (ps || '') + ' ' + f.join(' ')); } }
  // drawn boxes
  const bw = s => ['Top', 'Right', 'Bottom', 'Left'].filter(k => parseFloat(s['border' + k + 'Width']) > 0 && s['border' + k + 'Style'] !== 'none' && !clear(s['border' + k + 'Color'])).length;
  const bgOf = e => { for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p).backgroundColor; if (!clear(c)) return c; } return 'rgb(255, 255, 255)'; };
  const drawn = e => { const s = cs.get(e); if (!s) return false; if (bw(s) >= 3 || s.boxShadow !== 'none') return true; return !clear(s.backgroundColor) && e.parentElement && s.backgroundColor !== bgOf(e.parentElement); };
  const rad = e => { const s = cs.get(e), r = e.getBoundingClientRect(); const v = parseFloat(s.borderTopLeftRadius) || 0; const px = /%/.test(s.borderTopLeftRadius) ? v / 100 * r.width : v; return Math.min(px, r.height / 2, r.width / 2); };
  const CTRL = 'button,input,select,textarea,a,summary,label,img,td,th,tr,thead,tbody,header,footer,nav,main,body,span,b,i,em,strong,dialog';
  const shell = e => e.closest('header,footer,.ff-footer,#ff-footer,.top,nav.rail,.fmc-sheet,[role=dialog]');
  // things drawn to look like the real object (trading-card binder, book spines, album cover, a pasted clipping) and the
  // caption bar flush with its own map are pictures, not layout
  const picture = e => e.closest('.binder,.bookcase,.fa-cover,.np-clip,.j-under,.clip') || (e.closest('#view-papers,.pd-page') && e.matches('b'));
  const boxes = all.filter(e => !e.matches(CTRL) && !shell(e) && !picture(e) && drawn(e) && e.getBoundingClientRect().width >= 140 && e.getBoundingClientRect().height >= 30 && say(e)), bs = new Set(boxes);
  for (const e of boxes) { let p = e.parentElement; while (p && !bs.has(p)) p = p.parentElement; if (p) { const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(); if (b.width < innerWidth - 4 && a.height < b.height) add('C', e, 'box in ' + name(p)); } }
  const groups = new Map(); for (const e of all) if (!shell(e) && !e.matches('input,select,textarea,img,td,th,span') && drawn(e)) { const r = e.getBoundingClientRect(); if (r.height >= 28 && r.height <= 76 && r.width >= 240) { const g = groups.get(e.parentElement) || []; g.push(e); groups.set(e.parentElement, g); } }
  for (const [p, g] of groups) if (g.length >= 3) { const x = g.map(e => e.getBoundingClientRect()); if (x.every(r => Math.abs(r.left - x[0].left) < 3)) add('C', g[0], g.length + ' one-line boxes stacked in ' + name(p)); }
  // corners
  const pill = e => { const r = e.getBoundingClientRect(); return r.height >= 24 && r.height <= 90 && r.width > r.height * 1.25 && rad(e) >= r.height / 2 - 1; };
  const D = all.filter(e => !e.matches('img') && drawn(e)), ds = new Set(D);
  for (const e of D) { let p = e.parentElement; while (p && !ds.has(p)) p = p.parentElement; if (!p) continue; const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(), R = rad(p), r = rad(e);
    if (R < 1 || r < 1) continue; const gap = Math.min(a.left - b.left, a.top - b.top);
    if (pill(e) && pill(p)) add('R', e, 'pill in pill ' + name(p));
    else if (gap >= 0 && a.left - b.left < R && a.top - b.top < R && !pill(e) && r > Math.max(R - gap, 0) + 2 && a.width > 40 && a.width > a.height) add('R', e, `inner ${Math.round(r)} outer ${Math.round(R)} gap ${Math.round(gap)} ${name(p)}`); }
  // two filled buttons in one group
  const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return (Math.max(m[0], m[1], m[2]) - Math.min(m[0], m[1], m[2]) > 70) || (0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2] < 110); };
  const filled = all.filter(e => !shell(e) && !picture(e) && e.matches('button,a,[role=button],input[type=submit]') && !e.matches('[aria-pressed],[aria-selected],[aria-current],[role=tab],[role=radio]') && !clear(cs.get(e).backgroundColor) && lum(cs.get(e).backgroundColor) && e.getBoundingClientRect().height >= 30 && e.getBoundingClientRect().width > 60 && say(e));
  const gb = new Map(); for (const e of filled) { const p = e.parentElement; gb.set(p, (gb.get(p) || []).concat(e)); } for (const [p, g] of gb) if (g.length > 1) add('B', g[0], g.length + ' filled in ' + name(p) + ': ' + g.slice(0, 4).map(say).join(' | '));
  const firstView = filled.filter(e => e.getBoundingClientRect().top < innerHeight).length;
  // text
  const texts = all.filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)), W = {}, R2 = {};
  for (const e of texts) { const s = cs.get(e); if (/Inter/.test(s.fontFamily.split(',')[0])) { const w = +s.fontWeight >= 600 ? 600 : 400; W[w] = (W[w] || 0) + 1; }; }
  if (Object.keys(W).length > 2) F.push({ k: 'W', el: 'page', d: JSON.stringify(W), t: '' });
  for (const e of D) { const r = Math.round(rad(e)); if (r > 0 && !pill(e) && e.getBoundingClientRect().height > 28) R2[r] = (R2[r] || 0) + 1; }
  const lines = e => { const g = document.createRange(); g.selectNodeContents(e); const y = []; for (const r of g.getClientRects()) { if (r.width < 1) continue; const l = y.find(q => Math.abs(q.b - r.bottom) < 8); if (l) { l.l = Math.min(l.l, r.left); l.r = Math.max(l.r, r.right); } else y.push({ b: r.bottom, l: r.left, r: r.right }); } return y.sort((a, b) => a.b - b.b); };
  for (const e of texts) { const s = cs.get(e); if (e.getBoundingClientRect().height < 30 || e.matches('button,select')) continue; const block = s.display !== 'inline'; if (!block) continue;
    const ln = lines(e); if (s.textAlign === 'center' && ln.length >= 3 && say(e).length > 40 && !picture(e) && !e.matches('a,button')) add('T', e, ln.length + ' lines');
    if (ln.length >= 2 && ln.length <= 4 && (e.matches('h1,h2,h3,h4') || parseFloat(s.fontWeight) >= 600 && parseFloat(s.fontSize) >= 18)) { const last = ln[ln.length - 1], max = Math.max(...ln.map(q => q.r - q.l)); if (last.r - last.l < max * 0.3) add('L', e, Math.round((last.r - last.l) / max * 100) + '% last line'); } }
  // heading closer to what it names than to what came before
  for (const h of all.filter(e => e.matches('h2,h3,h4') && !shell(e))) { const r = h.getBoundingClientRect(); if (r.height < 12) continue;
    const sib = (e, d) => { let x = e; while (x && x !== document.body) { let s = x[d]; while (s && !(vis(s) && s.getBoundingClientRect().height > 4 && !['absolute', 'fixed'].includes(getComputedStyle(s).position))) s = s[d]; if (s) return s; if (ds.has(x.parentElement)) return null; x = x.parentElement; } };
    const a = sib(h, 'previousElementSibling'), b = sib(h, 'nextElementSibling'); if (!a || !b) continue; const up = r.top - a.getBoundingClientRect().bottom, dn = b.getBoundingClientRect().top - r.bottom; if (up < -1 || dn < -1) continue; if (up <= dn + 1 && dn > 2) add('H', h, `${Math.round(up)} above, ${Math.round(dn)} below`); }
  // a button that touches the field above it
  const fields = all.filter(e => e.matches('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea') && !shell(e));
  for (const e of all.filter(e => e.matches('button,a.btn,input[type=submit]') && !shell(e) && !e.closest('[class^=fffb]'))) { const q = e.getBoundingClientRect(); for (const f of fields) { const r = f.getBoundingClientRect(), g = q.top - r.bottom; if (f !== e && r.right > q.left && r.left < q.right && g > -3 && g < 8) { add('P', e, Math.round(g) + ' px under ' + name(f)); break; } } }
  return { F, boxes: boxes.length, filled: firstView, W, R: R2, sideways: document.documentElement.scrollWidth > innerWidth + 1 };
}

function adminBody(fx) {
  const src = fs.readFileSync(path.join(PLAT, 'tests/admin', fx + '.js'), 'utf8').split('(async () =>')[0].replace(/const \{ chromium \}[^\n]*?require\('path'\);/, '');
  return fs.readFileSync(path.join(PLAT, 'tests/admin/stub-supabase.js'), 'utf8') + new Function('require', '__dirname', 'process', src + ';return OVR;')(require, path.join(PLAT, 'tests/admin'), process);
}
async function prep(ctx, pg) {
  if (pg.site === 'admin') { const body = adminBody(pg.fixtures); await ctx.route('**/supabase*.js', r => r.fulfill({ contentType: 'text/javascript', body })); }
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, s) => { const f = fileFor(q.url.split('?')[0]); if (!f) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': TYPES[path.extname(f).slice(1)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port;
  const b = await chromium.launch(), list = pages(), jobs = []; for (const pg of list) for (const w of [1280, 390]) jobs.push([pg, w]);
  const H = ONLY.includes('account') ? require('./add/harness.js') : null; const out = [];
  await Promise.all(Array.from({ length: CONC }, async () => { let j; while ((j = jobs.shift())) { const [pg, w] = j, vp = { width: w, height: w > 600 ? 900 : 844 }; let ctx, p;
    try {
      if (pg.site === 'account') { ({ ctx, page: p } = await H.open(b, { target: 'mock', persona: 'keeper', viewport: vp })); p.removeAllListeners('console'); p.removeAllListeners('pageerror'); await p.goto('https://fourfrogs.family' + pg.url, { waitUntil: 'load' }); }
      else { ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', reducedMotion: 'reduce' }); await ctx.route('**/*', r => r.request().url().startsWith(base) || r.request().url().startsWith('data:') || r.request().url().startsWith('blob:') ? r.continue() : r.abort()); await prep(ctx, pg); p = await ctx.newPage(); await p.goto(base + pg.url, { waitUntil: 'load', timeout: 45000 }); }
      await p.waitForTimeout(900); const m = await p.evaluate(measure); out.push({ site: pg.site, url: pg.url, w, ...m });
      if (SHOTS) await p.screenshot({ path: path.join(OUT, (pg.site + pg.url).replace(/[^a-z0-9]+/gi, '_') + '_' + w + '.jpg'), type: 'jpeg', quality: 70 });
    } catch (e) { out.push({ site: pg.site, url: pg.url, w, F: [], error: e.message.slice(0, 160) }); }
    if (ctx) await ctx.close(); } }));
  await b.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(out));
  const NAMES = { G: 'Gradients', C: 'Boxes', R: 'Corners', B: 'Filled buttons together', W: 'Weights', T: 'Centred paragraphs', L: 'Short last lines', H: 'Heading gaps', P: 'Buttons touching a field' }; let bad = 0;
  for (const [k, n] of Object.entries(NAMES)) { const by = {}; for (const o of out) for (const f of o.F.filter(f => f.k === k)) { const key = f.el + '  ' + f.d.replace(/\d+% last line/, 'short last line'); (by[key] = by[key] || { n: new Set(), t: f.t }).n.add(o.site + o.url); }
    const pgs = new Set(out.filter(o => o.F.some(f => f.k === k)).map(o => o.site + o.url)); console.log(`\n${n}: ${pgs.size} of ${list.length} pages`); if ('GRT'.includes(k)) bad += pgs.size;
    Object.entries(by).sort((a, b) => b[1].n.size - a[1].n.size).slice(0, +opt('top', 25)).forEach(([e, v]) => console.log(`  ${String(v.n.size).padStart(4)}  ${e}  "${v.t}"  e.g. ${[...v.n][0]}`)); }
  const er = out.filter(o => o.error); if (er.length) { console.log('\nDid not load:'); er.forEach(o => console.log('  ' + o.url + ' ' + o.error)); bad++; }
  process.exit(bad ? 1 : 0);
})();
