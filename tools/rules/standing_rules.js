#!/usr/bin/env node
/* Standing rules check (Halley, 30 Dec 2026: "it feels like all the rules we built are not being paid attention to upon
   new changes"). Runs on every pull request (.github/workflows/standing-rules.yml), and by hand:

     node tools/rules/standing_rules.js --site gh --base DIR --head DIR [--brand DIR] [--quick]     an archive change
     node tools/rules/standing_rules.js --site brand --base DIR --head DIR --archives gh=DIR,hl=DIR,mv=DIR
     node tools/rules/standing_rules.js --site gh --head DIR                                       everything wrong today

   It opens the same pages from both checkouts (no live site, no network), steps through them the way a visitor does, and
   fails on a break that the change brings in. A break already on the live site is listed, and does not fail the change
   unless the change touches it: then it has to end up right.
     STAGE    the Wheel, map or picture keeps its size and place while you step through (13 Dec "fixed" rule; 30 Dec)
     BUTTONS  a control that stays on screen while you step through never moves or resizes (30 Dec "I HATE MOVING BUTTONS")
     ROW      buttons side by side in one group share one height, corner, text size and kind of edge (30 Dec)
     REPEAT   no words beside a control that repeat what the control already shows (30 Dec)
     TAP      a control is at least 44 px tall and nothing lies on top of it (06; Bible 09)
     TEXT     no text drawn under 15 px (26 Dec)
     HEAD     no visible page heading over 20 px; the main content does not start lower than it does today (13, 14 Dec)
     ASK      no question outside Family Mysteries, the hide and seek game and Help (25 Dec)
     SAYS     the pull request does not say "nothing" moves when something does (30 Dec)
     ID       no internal record numbers or process notes in what visitors read (12 Dec)
   It also lists what moves or looks different between the two, in plain words, for the pull request and the publish card.
   Output names controls and places, never page text, because the logs are public. Exit 0 clean, 1 new break, 2 could not run.
   Adding a rule: write it in LOOK or a walk below, then prove it in tools/rules/README.md on the version that broke it.
   --body FILE = the pull request's text (see pr.js). */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes('--' + k);
const REPO = { gh: 'georgeson-hiam', hl: 'harris-ledford-archive', mv: 'mustermann-vandersample' };
const SITE = arg('site', 'gh'), HEAD = arg('head'), BASE = arg('base'), BRAND = arg('brand', path.resolve(__dirname, '../..'));
const ONLY = arg('only', ''), OUT = arg('json', ''), CONC = +arg('conc', Math.max(2, os.cpus().length));
if (!HEAD || !(SITE === 'brand' || REPO[SITE])) { console.error('usage: see the top of this file'); process.exit(2); }
for (const d of [HEAD, BASE, BRAND]) if (d && !fs.existsSync(path.join(d, 'index.html'))) { console.error('could not be checked: no website in ' + d); process.exit(2); }   // a missing copy must never look like a pass

// [name, width, height, bigger text]
const SIZES = [['computer', 1400, 760, 0], ['small computer', 1024, 768, 0], ['phone', 390, 844, 0], ['computer, Bigger text', 1400, 760, 1], ['small phone, Bigger text', 320, 640, 1]];
const NOFONTS = ['computer, before the fonts arrive', 1400, 760, 0, 1];   // the Wheel only: wider letters must not push it (06)

// A walk: open a page, then press `next` up to `steps` times. `stage` must not change size or place; no control may move.
// `open` = pressed first if it is on screen. `ignore` = things that are the content itself. `end` = shown after the last one. `on` = the archives that have these buttons (the others are looked at standing still). `min` = steps that must really happen, so a renamed button can't pass quietly.
const CARD = '#ff-prev,#ff-next';
const WALKS = [
  { id: 'Wheel, patterns', page: 'wheel.html', open: '#wh-toggle', next: '#lens-next', steps: 9, min: 4, stage: ['#chart-container', '#fan-svg > g'], bar: '#wh-bar' },
  { id: 'Wheel, choices in a pattern', page: 'wheel.html', open: '#wh-toggle', pre: ['#lens-next'], next: '#wh-lens-row .ffp-arr:last-of-type', steps: 4, stage: ['#chart-container', '#fan-svg > g'], bar: '#wh-bar' },
  { id: 'Wheel, depth', page: 'wheel.html', open: '#wh-toggle', next: '#gen-select ~ .arr, .whb-box ~ .arr', steps: 4, stage: ['#chart-container'], bar: '#wh-bar' },
  { id: 'Map, Show menu', page: 'storymap.html', on: /georgeson|harris/, next: '.mxp-next', steps: 7, min: 3, not: /small phone/, stage: ['#map'], slow: 1, ignore: '.leaflet-pane *, #ov-panel *, [id^="ov-"]' },
  { id: 'Discoveries, fun facts', page: 'discoveries.html', next: '#ff-next', steps: 8, min: 5, stage: ['#fr-sur'], ignore: '.ff-ln' },
  { id: 'Mysteries, one at a time', page: 'mysteries.html', next: '[aria-label="Next question"]', end: '#dk-end', steps: 7, min: 3, stage: ['.stg-card'], ignore: '.ff-ln, .my *, .stg-ph' },
  { id: 'Photographs, viewer', page: 'discoveries.html?view=album', pre: ['.al-pic'], next: '#v-next', steps: 8, min: 4, stage: ['#viewer .vbox', '#viewer .viewer-frame'], within: '#viewer', ignore: '.ff-ln, .pc *' },
  { id: 'Across the ocean, journeys', page: 'across.html', on: /georgeson|harris|mustermann/, next: '#a-next', steps: 5, min: 2, stage: ['.j-mapbox'], ignore: '#a-stops *, .jm *, #a-hist *, #a-kin *' },
  { id: 'Timeline, decades', page: 'storymap.html?view=timeline', on: /georgeson|harris/, next: '#tld-next', steps: 6, min: 3, stage: [], ignore: '#timeline-content *, #share-tl-btn, #ffcf-bar' },   // on a phone those two come after the last entry, like a footer
  { id: 'Calendar, months', page: 'calendar.html', next: '#next, #cdf-next', steps: 5, min: 4, stage: [], ignore: '.day, #day-list *, .adddate *' },
];
// pages looked at once, standing still (walk pages are looked at too)
const PAGES = ['index.html', 'cards.html', 'graveyards.html', 'places.html', 'discoveries.html?view=stories', 'discoveries.html?view=records', 'discoveries.html?view=papers', 'discoveries.html?view=numbers', 'discoveries.html?view=all', 'add.html'];
const ASKING = /mysteries|solve|hide-and-seek|faq|contact|silly-gilly|clint\/|\?view=papers/;   // Newspapers quote the paper itself

// ---------- runs in the page ----------
function LOOK(o) {
  const zoom = e => { let z = 1; for (let x = e; x; x = x.parentElement) z *= parseFloat(getComputedStyle(x).zoom) || 1; return z; };
  const vis = e => { if (!e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return false; const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
  const R = e => { const r = e.getBoundingClientRect(); return [r.left + scrollX, r.top + scrollY, r.width, r.height].map(v => Math.round(v * 10) / 10); };
  const cls = e => String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || '').split(/\s+/).filter(c => c && !/^(on|off|active|sel|selected|open|is-|has-|disabled|busy)/.test(c));
  const key = e => { if (e.id) return '#' + e.id; const c = cls(e).slice(0, 2).join('.'), s = e.tagName.toLowerCase() + (c ? '.' + c : ''); let p = e.parentElement; while (p && !p.id) p = p.parentElement;
    const lab = e.getAttribute('aria-label') || ''; const all = [...(p || document).querySelectorAll(e.tagName)].filter(x => cls(x).slice(0, 2).join('.') === c); return (p ? '#' + p.id + ' ' : '') + s + (all.length > 1 ? '(' + (all.indexOf(e) + 1) + ')' : ''); };
  const root = o.within ? document.querySelector(o.within) || document.body : document.body;
  // inside a list that scrolls by itself, position is the list's business
  const scrolls = e => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/auto|scroll/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 2) return true; } return false; };
  const W = window.__rules = window.__rules || { n: 0, m: new WeakMap() }, uid = e => { if (!W.m.has(e)) W.m.set(e, ++W.n); return W.m.get(e); };
  const boxed = s => (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' && !/, 0\)$|transparent/.test(s.borderTopColor)) || !/, 0\)$|transparent/.test(s.backgroundColor);
  const out = { stage: {}, ctl: {}, bad: [], y: Math.round(scrollY) };
  for (const s of o.stage || []) { const e = document.querySelector(s); if (e && vis(e)) out.stage[s] = R(e); }
  const ctl = [...root.querySelectorAll('button,select,input:not([type=hidden]),a[href],[role=button],[role=tab]')].filter(e => vis(e) && !(o.ignore && e.matches(o.ignore)) && !e.closest('.leaflet-pane,svg,[inert],footer,.ffcf,.fffb:not(.dock)') && !scrolls(e));
  const st = new Map();
  for (const e of ctl) {
    const s = getComputedStyle(e); st.set(e, s);
    if (e.tagName === 'A' && !boxed(s) && s.display === 'inline') continue;   // a link in a sentence is text, not a control
    const fixed = (() => { for (let x = e; x; x = x.parentElement) if (getComputedStyle(x).position === 'fixed') return true; return false; })();
    const r = R(e); if (fixed) { r[0] -= scrollX; r[1] -= scrollY; }
    const k = key(e); out.ctl[k] = { r, u: /\(\d+\)$/.test(k) ? 'n' + uid(e) : k, look: [Math.round(parseFloat(s.fontSize) * 10) / 10, s.fontWeight, s.borderTopLeftRadius, boxed(s) ? 'box' : 'plain'].join(' ') };
  }
  if (!o.full) return out;
  // the same kind of thing counts once; words are told apart by a short code, never printed
  const code = t => { let h = 0; for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0; return h.toString(36).slice(-5); };
  const add = (rule, e, d, t) => out.bad.push({ rule, el: (typeof e === 'string' ? e : key(e)).replace(/\(\d+\)$/, '') + (t ? ' ~' + code(t) : ''), d });
  // ROW: groups of buttons side by side
  const groups = new Map(); for (const e of ctl) { if (!/^(BUTTON|A)$/.test(e.tagName) || st.get(e).display === 'inline') continue; const p = e.parentElement; if (!groups.has(p)) groups.set(p, []); groups.get(p).push(e); }
  for (const [p, g] of groups) {
    if (g.length < 2 || g.length > 8 || p.closest('.leaflet-container,footer,.ffcf,.spn-row,.shelfrow')) continue;   // book spines differ in size on purpose (Halley, 30 Dec)
    const words = g.filter(e => (e.innerText || '').trim().length > 2 && !e.querySelector('img')), row = words.filter(e => { const a = e.getBoundingClientRect(), b = words[0].getBoundingClientRect(); return a.top < b.bottom && b.top < a.bottom; });
    if (row.length < 2 || !row.some(e => boxed(st.get(e)))) continue;
    const on = e => /true|page/.test(['aria-pressed', 'aria-selected', 'aria-current', 'aria-checked'].map(a => e.getAttribute(a)).join()) || e.classList.contains('on') || e.classList.contains('active');
    if (row.some(on)) continue;   // a switch: the chosen one is meant to look different
    const f = { height: e => Math.round(e.getBoundingClientRect().height), corner: e => st.get(e).borderTopLeftRadius, 'text size': e => st.get(e).fontSize, edge: e => boxed(st.get(e)) ? 'box' : 'plain' };
    for (const k in f) { const v = row.map(f[k]); if (k === 'height' ? Math.max(...v) - Math.min(...v) > 1.5 : new Set(v).size > 1) { if (row.every((e, i) => !i || Math.abs(e.getBoundingClientRect().left - row[i - 1].getBoundingClientRect().right) < 2)) continue; add('ROW', p.id || cls(p).length ? key(p) : row[0], 'different ' + k + ': ' + [...new Set(v)].join(' / ')); break; } }
  }
    // scrolled out of its own strip (the number chips behind the strip's arrow): it is reached by scrolling, not covered
    const away = (e, x, y) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const o = getComputedStyle(p); if (!/auto|scroll/.test(o.overflowX + o.overflowY)) continue; const r = p.getBoundingClientRect(); if (x > r.right || x < r.left || y > r.bottom || y < r.top) return true; } return false; };
    const floats = e => { for (let x = e; x; x = x.parentElement) if (/fixed|sticky/.test(getComputedStyle(x).position)) return true; return false; };   // a bar that stays while the page scrolls under it
  // TAP: big enough to press, and nothing lying on top of it
  for (const e of ctl) { if (st.get(e).display === 'inline' && e.tagName === 'A') continue; const b = e.getBoundingClientRect(); if (/checkbox|radio/.test(e.type || '')) continue;
    if (b.height < 43.5 && !e.closest('.ff-linked,p,li p')) add('TAP', e, Math.round(b.height) + ' px tall, under 44');
    const x = b.left + b.width / 2, y = b.top + b.height / 2; if (x > 0 && y > 0 && x < document.documentElement.clientWidth && y < innerHeight) { const t = document.elementFromPoint(x, y); if (t && !away(e, x, y) && !e.contains(t) && !t.contains(e) && !floats(t) && !(t.closest('label') && t.closest('label').contains(e)) && !e.closest('label')) { let q = t; while (q && q !== document.body && !q.id && !cls(q).length) q = q.parentElement; add('TAP', e, 'covered by ' + (q && q !== document.body ? (q.id ? '#' + q.id : '.' + cls(q)[0]) + ' ' : '') + t.tagName.toLowerCase()); } } }
  // text
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const seen = new Set();
  const bar = o.bar && document.querySelector(o.bar), shown = [];
  if (bar) { bar.querySelectorAll('select').forEach(s => vis(s) && s.selectedOptions[0] && shown.push([s, s.selectedOptions[0].textContent])); }
  const clean = t => t.replace(/\(\s*[\d,]+\s*\)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  while (tw.nextNode()) {
    const n = tw.currentNode, t = n.nodeValue.replace(/\s+/g, ' ').trim(), e = n.parentElement; if (!t || !/[\p{L}\p{N}]/u.test(t) || e.closest('script,style,noscript,option,svg,.leaflet-pane')) continue;
    if (!vis(e)) continue; const rg = document.createRange(); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); if (b.width < 3 || b.height < 3) continue;
    let clip = false; for (let x = e; x && x !== document.body; x = x.parentElement) { const r = x.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2 || /inset\(50%|rect\(0/.test(getComputedStyle(x).clipPath + getComputedStyle(x).clip)) { clip = true; break; } } if (clip) continue;
    const k = key(e), px = parseFloat(getComputedStyle(e).fontSize) * zoom(e);
    if (px > 0 && px < 14.9 && !seen.has('T' + k)) { seen.add('T' + k); add('TEXT', e, Math.round(px * 10) / 10 + ' px'); }
    if (bar && bar.contains(e) && !e.closest('button,select,label,a')) for (const [s, v] of shown) { const w = clean(v); if (w.length > 2 && clean(e.parentElement.closest(o.bar + ' *') ? e.parentElement.innerText : t).includes(w) && !seen.has('R' + s.id)) { seen.add('R' + s.id); add('REPEAT', key(e), 'says again what ' + key(s) + ' shows'); } }
    if (/(\bP\d{3,4}\b|\bTree Errors?\b|\bFQC-\d|\b(TE|QC) [A-Z]?\d{1,4}\b)/.test(t) && !e.closest('.pt-tx,blockquote')) add('ID', e, 'an internal record number', t);
  }
  if (!o.asking) for (const e of root.querySelectorAll('p,h1,h2,h3,h4,li,button,a,label,figcaption,summary,span,div,legend')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && /\?/.test(n.nodeValue)) || !vis(e) || e.closest('blockquote,q,svg,[role=search],.leaflet-pane,.pt-tx') || e.getBoundingClientRect().width < 3) continue;
    const t = e.innerText.replace(/[“"][^”"]*[”"]/g, '').replace(/\[\?\]|\(\?\)|\d\?/g, '');
    if (/\p{L}[’')]?\?(\s|$)/u.test(t)) add('ASK', e, 'a question outside Family Mysteries', t);
  }
  const h = [...root.querySelectorAll('h1')].find(e => vis(e) && e.getBoundingClientRect().width > 3 && e.innerText.trim()); if (h && !o.homeHead) { const px = parseFloat(getComputedStyle(h).fontSize) * zoom(h) / (document.documentElement.classList.contains('ff-big') ? 1.25 : 1); if (px > 20.5) add('HEAD', h, 'heading ' + Math.round(px) + ' px, over 20'); }
  const m = document.querySelector('main') || document.querySelector('#chart-container,#map'); if (m) out.top = (o.stage && Object.values(out.stage)[0] || R(m))[1];
  return out;
}

// ---------- driver ----------
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
// tree = { brand: dir, archives: { 'georgeson-hiam': dir } }
async function context(browser, tree, [, w, h, big, nofonts]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 500 });
  await ctx.route(/.*/, r => {
    const u = new URL(r.request().url()); if (u.hostname !== 'fourfrogs.family') return r.fulfill({ status: 404, body: '' });
    const p = decodeURIComponent(u.pathname), seg = p.split('/')[1]; const top = tree.archives[seg] || tree.brand; let f = path.normalize(path.join(top, tree.archives[seg] ? p.slice(seg.length + 2) : p));
    if (!f.startsWith(path.normalize(top))) return r.fulfill({ status: 404, body: '' });
    if (nofonts && p.endsWith('.woff2')) return r.abort();
    if (p.endsWith('/')) f = path.join(f, 'index.html');
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
  });
  // the same "random" order every time, so both versions show the same things
  await ctx.addInitScript(() => { let x = 20261231; Math.random = () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; });
  await ctx.addInitScript(b => { try { if (b) localStorage.setItem('ff-bigger-text', '1'); } catch (e) {} }, big);
  return ctx;
}
// every letter shape the page may use, loaded before anything is measured: a font that arrives between two presses moves things by itself
const fontsIn = pg => pg.evaluate(() => Promise.race([Promise.all([...document.fonts].map(f => f.status === 'loaded' || f.status === 'error' ? 0 : f.load().catch(() => 0))), new Promise(ok => setTimeout(ok, 8000))]).then(() => 0));
// things that never sit still: watched for half a second, frame by frame, with nobody touching the page
const restless = pg => pg.evaluate(() => new Promise(done => { const all = [...document.querySelectorAll('button,select,a[href],h1,h2')].filter(e => e.checkVisibility({ visibilityProperty: true }) && !e.closest('.leaflet-pane,svg,footer')), now = e => { const r = e.getBoundingClientRect(); return [r.top, r.height, r.width].map(Math.round).join(); }, was = all.map(now), n = all.map(() => 0), t0 = performance.now();
  (function tick() { all.forEach((e, i) => { const v = now(e); if (v !== was[i]) { was[i] = v; n[i]++; } }); if (performance.now() - t0 < 500) requestAnimationFrame(tick); else { const id = new Set(); all.forEach((e, i) => { if (n[i] < 4) return; const own = e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''); id.add(own); }); done([...id]); } })(); }));
async function settle(pg, o, min) {   // wait until nothing moves: three equal looks in a row
  await pg.waitForTimeout(min); await fontsIn(pg); let last = '', same = 0, m;
  for (let i = 0; i < 25; i++) { m = await pg.evaluate(LOOK, { ...o, full: 0 }); const s = JSON.stringify([m.stage, m.ctl, m.y]); same = s === last && await pg.evaluate(() => document.fonts.status === 'loaded') ? same + 1 : 0; last = s; if (same >= 2) break; await pg.waitForTimeout(110); }
  return m;
}
const off = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const say = (a, b) => { const o = [], p = v => Math.round(Math.abs(v)); const d = b.map((v, i) => v - a[i]); if (p(d[2]) > 0) o.push(p(d[2]) + ' px ' + (d[2] > 0 ? 'wider' : 'narrower')); if (p(d[3]) > 0) o.push(p(d[3]) + ' px ' + (d[3] > 0 ? 'taller' : 'shorter')); if (p(d[1]) > 0) o.push(p(d[1]) + ' px ' + (d[1] > 0 ? 'lower' : 'higher')); if (p(d[0]) > 0) o.push(p(d[0]) + ' px to the ' + (d[0] > 0 ? 'right' : 'left')); return o.join(', '); };

async function visit(browser, tree, prefix, job, size) {
  const { walk, page } = job, o = { stage: walk ? walk.stage : [], ignore: walk && walk.ignore, within: walk && walk.within, bar: walk && walk.bar, asking: ASKING.test(page), homeHead: prefix === '/' && /^index\.html$|^$/.test(page), full: 1 };
  const res = { bad: new Map(), first: null, steps: 0 }; const put = (rule, el, d, n) => { const k = rule + '|' + el, was = res.bad.get(k); if (!was || (n || 0) > was.n) res.bad.set(k, { d, n: n || 0 }); };
  const ctx = await context(browser, tree, size), pg = await ctx.newPage();
  try {
    await pg.goto('https://fourfrogs.family' + prefix + page, { waitUntil: 'load', timeout: 30000 }); await pg.evaluate(() => document.fonts.ready);
    const press = sel => pg.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(x => x.checkVisibility({ visibilityProperty: true })).pop(); if (!e || e.disabled || e.getAttribute('aria-disabled') === 'true') return false; e.click(); return true; }, sel);
    if (walk && walk.open) { await pg.waitForTimeout(700); await press(walk.open); }   // phones fold the controls away: open them, so they are checked too
    if (walk && walk.pre) { await settle(pg, { ...o, within: '' }, 700); for (const s of walk.pre) { if (!(await pg.evaluate(q => { const e = document.querySelector(q); if (!e) return false; e.click(); return true; }, s))) return { ...res, absent: 1 }; await pg.waitForTimeout(300); } }
    let was = await settle(pg, o, walk && walk.slow ? 1600 : 700); const full = async i => { const m = await pg.evaluate(LOOK, o); const lid = b => b.rule === 'TAP' && /^covered/.test(b.d);
      if (m.bad.some(b => lid(b) && !res.bad.has('TAP|' + b.el))) { await pg.waitForTimeout(900); const still = new Set((await pg.evaluate(LOOK, o)).bad.filter(lid).map(b => b.el)); m.bad = m.bad.filter(b => !lid(b) || still.has(b.el)); }   // something gliding past is not in the way
      m.bad.forEach(b => put(b.rule, b.el, b.d)); if (!i) res.first = m; };
    await full(0);
    const jitter = await restless(pg); res.jitter = jitter; for (const k of jitter) put('BUTTONS', k, 'keeps changing size by itself', 1); const jumpy = k => jitter.some(x => k.endsWith(x) || k.includes(x + '('));
    if (!walk) return res;
    const start = was, first = {}; for (const k in was.ctl) first[was.ctl[k].u] = [k, was.ctl[k].r]; const moved = (kind, k, a, b, i) => { const n = off(a, b); if (n > 1.5) put(kind, k, `${say(a, b)} after ${i} press${i > 1 ? 'es' : ''}`, n); };
    for (let i = 1; i <= walk.steps; i++) {
      if (!(await press(walk.next))) break;
      if (walk.end && await pg.evaluate(s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); }, walk.end)) break;   // the last one is behind us
      res.steps++;
      const m = await settle(pg, o, walk.slow ? 350 : 220);
      for (const k in start.stage) if (m.stage[k]) moved('STAGE', k, start.stage[k], m.stage[k], i); else put('STAGE', k, 'disappears', 999);
      for (const k in m.ctl) { const c = m.ctl[k]; if (!first[c.u]) first[c.u] = [k, c.r]; else if (!jumpy(first[c.u][0])) moved('BUTTONS', first[c.u][0], first[c.u][1], c.r, i); }
      await full(i);
    }
  } finally { await ctx.close(); }
  return res;
}

// plain names for the controls people know; anything else is shown by its place in the page
const NAME = { '#chart-container': 'the Wheel', '#fan-svg > g': 'the Wheel’s drawing', '#map': 'the map', '.j-mapbox': 'the map', '#fr-sur': 'the fun fact card', '.stg-card': 'the question card', '#viewer .vbox': 'the picture viewer', '#viewer .viewer-frame': 'the picture', '#lens-prev': 'the ‹ beside Explore patterns', '#lens-next': 'the › beside Explore patterns', '#lens-btn': 'Explore patterns', '#gen-select': 'Depth', '#wh-reset': 'Reset wheel', '#zoom-in': 'Zoom in', '#zoom-out': 'Zoom out', '#geom-210': '210° Fan', '#geom-360': '360° Wheel', '#ff-prev': 'Previous', '#ff-next': 'Next', '#ff-read': 'Read the story', '#v-prev': 'Previous', '#v-next': 'Next', '#v-close': 'Close', '#map-pick': 'Show on map', '#mf-places': 'Places', '#ffp-sel': 'the pattern’s picker', '#lens-year': 'the year slider', '#lens-play': 'Play' };
const nm = k => NAME[k] || k;

(async () => {
  const t0 = Date.now(), jobs = [], brandTree = d => ({ brand: d, archives: {} });
  let trees, prefixes;
  if (SITE === 'brand') {
    const A = Object.fromEntries(arg('archives', '').split(',').filter(Boolean).map(s => s.split('=')).map(([k, d]) => [REPO[k], path.resolve(d)]));
    trees = [BASE, HEAD].map(d => d && { brand: path.resolve(d), archives: A });
    const pages = []; (function walk(d, r) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.name.startsWith('.') || ['tools', 'assets', 'fonts', 'halley', 'how-i-built-this', 'tour', '_site', 'admin', 'account', 'keeper', 'hello', 'join', 'silly-gilly', 'migrations'].includes(f.name)) continue; if (f.isDirectory()) { if (r.split('/').length < 3) walk(path.join(d, f.name), r + f.name + '/'); } else if (f.name === 'index.html' && !/http-equiv=["']?refresh|location\.replace\(/.test(fs.readFileSync(path.join(d, f.name), 'utf8').slice(0, 6000))) pages.push(r); } })(path.resolve(HEAD), '');
    for (const p of pages) for (const s of SIZES) jobs.push({ prefix: '/', page: p, size: s });
    for (const seg in A) for (const w of WALKS) for (const s of SIZES) if (!(w.not && w.not.test(s[0])) && fs.existsSync(path.join(A[seg], w.page.split('?')[0]))) jobs.push({ prefix: '/' + seg + '/', page: w.page, walk: !w.on || w.on.test(seg) ? w : undefined, size: s });
  } else {
    trees = [BASE, HEAD].map(d => d && { brand: path.resolve(BRAND), archives: { [REPO[SITE]]: path.resolve(d) } });
    const pre = '/' + REPO[SITE] + '/', there = p => fs.existsSync(path.join(HEAD, p.split('?')[0]));
    for (const s of SIZES) { for (const w of WALKS) if (there(w.page) && !(w.not && w.not.test(s[0]))) jobs.push({ prefix: pre, page: w.page, walk: !w.on || w.on.test(pre) ? w : undefined, size: s }); for (const p of PAGES) if (there(p)) jobs.push({ prefix: pre, page: p, size: s }); }
    if (there(WALKS[0].page)) jobs.push({ prefix: pre, page: WALKS[0].page, walk: WALKS[0], size: NOFONTS });
  }
  const J = jobs.filter(j => (!ONLY || new RegExp(ONLY).test((j.walk ? j.walk.id : '') + ' ' + j.prefix + j.page + ' ' + j.size[0])));
  if (!J.length) { console.error('COULD NOT CHECK: no page matches' + (ONLY ? ' ' + ONLY : '')); process.exit(2); }   // opening nothing must never look like a pass
  const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const look = async jobs => { const work = []; jobs.forEach(j => { j.err = ''; j.base = j.head = undefined; if (trees[0]) work.push([j, 'base', trees[0]]); work.push([j, 'head', trees[1]]); });
    await Promise.all(Array.from({ length: CONC }, async () => { while (work.length) { const [j, side, tree] = work.shift(); for (let go = 0; go < 2; go++) try { j[side] = await visit(browser, tree, j.prefix, j, j.size); break; } catch (e) { if (go && side === 'head') j.err = `${j.prefix}${j.page} (${j.size[0]}): ${String(e.message).split('\n')[0]}`; } } })); };
  const place = j => (j.walk ? j.walk.id : (j.prefix + j.page)) + ', ' + j.size[0];
  const judge = j => {
    const fresh = [], old = [], diff = [], broken = j.err ? [j.err] : [], res = { fresh, old, diff, broken };
    if (!j.head) return res; if (j.walk && j.walk.min && !j.head.absent && j.head.steps < j.walk.min) broken.push(`${place(j)}: only ${j.head.steps} step(s) worked, expected at least ${j.walk.min}. If the button was renamed, update the walk in tools/rules/standing_rules.js`);
    if (j.head.absent && j.base && !j.base.absent) broken.push(`${place(j)}: opens on the live version and not on this change`);
    const a = j.base && j.base.first, b = j.head.first, restlessOne = k => [...(j.base && j.base.jitter || []), ...(j.head.jitter || [])].some(x => k.endsWith(x) || k.includes(x + '('));   // its size at any moment is chance; it is reported as restless instead
    for (const [k, v] of j.head.bad) { const [rule, el] = k.split('|'); const f = { rule, where: place(j), el, d: v.d }, was = j.base && j.base.bad.get(k); const same = was && Math.abs(v.n - was.n) <= 2 && v.d.replace(/ after.*|\d+/g, '') === was.d.replace(/ after.*|\d+/g, ''); if (was && !same) f.d += ` (today: ${was.d}; this change touches it, so it has to end up right)`; (same ? old : fresh).push(f); }
    if (a && b) {
      if (b.top - a.top > 24) fresh.push({ rule: 'HEAD', where: place(j), el: 'main content', d: `starts ${Math.round(b.top - a.top)} px lower than today` });
      for (const k in b.stage) if (a.stage[k] && off(a.stage[k], b.stage[k]) > 1.5) diff.push([place(j), `${nm(k)} is ${say(a.stage[k], b.stage[k])}`]);
      for (const k in b.ctl) if (!restlessOne(k)) { const x = a.ctl[k], y = b.ctl[k]; if (!x) diff.push([place(j), `new control: ${nm(k)}`]); else { if (off(x.r, y.r) > 1.5) diff.push([place(j), `${nm(k)} is ${say(x.r, y.r)}`]); if (x.look !== y.look) diff.push([place(j), `${nm(k)} looks different (${x.look} → ${y.look})`]); } }
      for (const k in a.ctl) if (!b.ctl[k] && !restlessOne(k)) diff.push([place(j), `gone: ${nm(k)}`]);
    }
    return res;
  };
  await look(J); const seen = new Map(J.map(j => [j, judge(j)])), once = [];
  // anything that would turn a pull request red is looked at a second time, on both versions; it counts only if it is there again
  const pr = require('./pr.js')(arg('body', '')), nothing = pr.given && pr.says === 'nothing';   // a pull request that says "nothing" also turns red on a move, so its moves are looked at twice too
  const again = BASE ? J.filter(j => seen.get(j).fresh.length || seen.get(j).broken.length || (nothing && seen.get(j).diff.length)) : [];
  if (again.length) { await look(again); for (const j of again) { const a = seen.get(j), b = judge(j), had = new Set(a.fresh.map(f => f.rule)), has2 = new Set(b.fresh.map(f => f.rule)); once.push(...a.fresh.filter(f => !has2.has(f.rule)), ...b.fresh.filter(f => !had.has(f.rule))); b.fresh = b.fresh.filter(f => had.has(f.rule)); const moved = new Set(a.diff.map(d => d[1])); b.diff = b.diff.filter(d => moved.has(d[1])); seen.set(j, b); } }
  await browser.close();
  const fresh = [], old = [], diff = [], broken = []; for (const v of seen.values()) { fresh.push(...v.fresh); old.push(...v.old); diff.push(...v.diff); broken.push(...v.broken); }
  const kinds = new Set(diff.map(d => d[1])).size, excused = fresh.filter(f => pr.ok.has(f.rule));
  for (const f of excused) fresh.splice(fresh.indexOf(f), 1);
  if (pr.given && pr.says === 'nothing' && kinds) fresh.push({ rule: 'SAYS', where: 'the pull request', el: '“What moves or looks different: nothing”', d: `but ${kinds} thing(s) moved or changed look; they are listed below` });
  const line = f => `${f.rule}  ${f.where}: ${nm(f.el)}, ${f.d}`; const L = [];
  if (broken.length) { L.push(`COULD NOT CHECK (${broken.length})`); broken.forEach(b => L.push('  ' + b)); }
  L.push(BASE ? `NEW BREAKS (${fresh.length})` : `BREAKS TODAY (${fresh.length})`); fresh.forEach(f => L.push('  ' + line(f)));
  if (once.length) { L.push(`SEEN ONCE, NOT THE SECOND TIME (${once.length}), so not held against this change; worth a look if it keeps coming back`); once.forEach(f => L.push('  ' + line(f))); }
  if (excused.length) { L.push(`EXCEPTIONS WRITTEN IN THE PULL REQUEST (${excused.length}), for 06 to confirm`); excused.forEach(f => L.push('  ' + line(f))); }
  if (BASE) { L.push(`Already on the live site, not held against this change (${old.length})`); if (has('all')) old.forEach(f => L.push('  ' + line(f)));
    // things that moved by the same amount on the same page are one change
    const by = new Map(), same = new Map(); diff.forEach(([w, t]) => { const m = t.match(/^(.*?) is (.*)$/); const k = m ? w + '|is ' + m[2] : w + '|' + t; if (!same.has(k)) same.set(k, []); same.get(k).push(m ? m[1] : t); });
    for (const [k, v] of same) { const i = k.indexOf('|'), w = k.slice(0, i), how = k.slice(i + 1), known = v.filter(x => !/[#.(]/.test(x)); const t = /^is /.test(how) ? (v.length > 3 ? `${(known.length ? known : v).slice(0, 3).join(', ')} and ${v.length - Math.min(3, (known.length || v.length))} more are ${how.slice(3)}` : `${v.join(', ')} ${v.length > 1 ? 'are' : 'is'} ${how.slice(3)}`) : how; by.set(t, (by.get(t) || []).concat(w)); }
    L.push(`WHAT MOVES OR LOOKS DIFFERENT (${by.size})`); [...by].slice(0, 40).forEach(([t, w]) => L.push(`  ${t}  [${[...new Set(w)].slice(0, 3).join('; ')}${w.length > 3 ? '; +' + (w.length - 3) : ''}]`)); if (by.size > 40) L.push(`  and ${by.size - 40} more`); }
  L.push(`${J.length} views, ${Math.round((Date.now() - t0) / 1000)} s`); console.log(L.join('\n'));
  if (OUT) fs.writeFileSync(OUT, JSON.stringify({ fresh, old, diff, broken }, null, 1));
  process.exit(broken.length ? 2 : fresh.length ? 1 : 0);
})().catch(e => { console.error('COULD NOT RUN: ' + e.message); process.exit(2); });
