#!/usr/bin/env node
/* HEADS: no picture frame cuts off anyone's head (Halley, 2 Jan 2027: "no bad cropping like this should happen").
     node tools/rules/heads_check.js --site gh --head DIR [--brand DIR] [--only wheel]      exit 0 clean, 1 a head is cut, 2 could not run
   Opens the archive's pages (no live site, no network), and every person's card on the Wheel that has pictures. For each picture
   on the page it works out which part of the picture its frame shows, and compares that with where the heads are
   (tools/picture_heads.json in the archive: looked at by eye, because face finders miss painted, old and frog faces).
   A picture of that archive which is in neither list there has not been looked at: it fails too, so a new picture can't slip by.
   Output is a page, a frame and a picture's file name, never a person's name: the logs are public. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const REPO = { gh: 'georgeson-hiam', hl: 'harris-ledford-archive', mv: 'mustermann-vandersample' };
const SITE = arg('site'), HEAD = arg('head') && path.resolve(arg('head')), BRAND = path.resolve(arg('brand', path.join(__dirname, '../..'))), ONLY = arg('only', '');
if (!REPO[SITE] || !HEAD || !fs.existsSync(path.join(HEAD, 'index.html'))) { console.error('usage: see the top of this file'); process.exit(2); }
const REG = path.join(HEAD, 'tools/picture_heads.json');
if (!fs.existsSync(REG)) { console.log('PASS: this version has no tools/picture_heads.json yet, so there is nothing to compare with'); process.exit(0); }
const reg = JSON.parse(fs.readFileSync(REG, 'utf8')), none = new Set(reg.none);

// runs in the page: every picture, the part its frame shows, and whether a head falls outside it
function CUT(heads) {
  const out = []; let seen = 0;
  for (const im of document.images) {
    const stem = decodeURIComponent((im.currentSrc || im.src).split(/[?#]/)[0].split('/').pop()).replace(/\.\w+$/, ''), h = heads[stem];
    if (!h || !im.naturalWidth || im.dataset.turn || im.closest('.leaflet-pane') || !im.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    const b = im.getBoundingClientRect(); if (b.width < 3 || b.height < 3) continue;
    const s = getComputedStyle(im), k = b.width / (im.offsetWidth || b.width), px = v => parseFloat(v) * k || 0;
    const X = b.left + px(s.paddingLeft) + px(s.borderLeftWidth), Y = b.top + px(s.paddingTop) + px(s.borderTopWidth), W = b.right - px(s.paddingRight) - px(s.borderRightWidth) - X, H = b.bottom - px(s.paddingBottom) - px(s.borderBottomWidth) - Y;
    const sx = W / im.naturalWidth, sy = H / im.naturalHeight, f = s.objectFit, z = f === 'cover' ? Math.max(sx, sy) : f === 'contain' ? Math.min(sx, sy) : f === 'none' ? k : f === 'scale-down' ? Math.min(sx, sy, k) : 0;
    const w = z ? im.naturalWidth * z : W, t = z ? im.naturalHeight * z : H, pos = s.objectPosition.split(' '), at = (p, room) => /%$/.test(p) ? room * parseFloat(p) / 100 : parseFloat(p) * k;
    const x0 = X + at(pos[0], W - w), y0 = Y + at(pos[1] || '50%', H - t);
    const r = [x0 + w * h[0] / 100, y0 + t * h[1] / 100, x0 + w * h[2] / 100, y0 + t * h[3] / 100];   // the heads on the screen
    let c = z ? [X, Y, X + W, Y + H] : [b.left, b.top, b.right, b.bottom];
    for (let p = im.parentElement, pin = s.position; p && p !== document.body; p = p.parentElement) {   // what the boxes around it cut away; a box that scrolls cuts nothing
      const o = getComputedStyle(p), q = p.getBoundingClientRect(); if (pin === 'fixed') break; if (pin === 'absolute' && o.position === 'static') continue; pin = o.position;
      if (/hidden|clip/.test(o.overflowX) && p.scrollWidth <= p.clientWidth + 400) { c[0] = Math.max(c[0], q.left); c[2] = Math.min(c[2], q.right); }
      if (/hidden|clip/.test(o.overflowY)) { c[1] = Math.max(c[1], q.top); c[3] = Math.min(c[3], q.bottom); }
      if (/auto|scroll/.test(o.overflowX + o.overflowY)) break;
    }
    if (c[2] - c[0] < 3 || c[3] - c[1] < 3) continue;   // not on show
    seen++;
    const lost = Math.max((c[0] - r[0]) / (r[2] - r[0]), (r[2] - c[2]) / (r[2] - r[0]), (c[1] - r[1]) / (r[3] - r[1]), (r[3] - c[3]) / (r[3] - r[1]));
    if (lost > 0.04) { let p = im, n = ''; while (p && !n) { n = p.id ? '#' + p.id : typeof p.className === 'string' && p.className.trim() ? '.' + p.className.trim().split(/\s+/)[0] : ''; p = p.parentElement; } out.push([n, stem, Math.round(Math.min(lost, 1) * 100)]); }
  }
  return { out, seen };
}
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// [page, size, what to press before looking again]
const SIZES = { computer: [1400, 860], phone: [390, 844] }, PRESS = {
  'discoveries.html': ['#ff-next', '#ff-next', '#ff-next', '#ff-next'], 'mysteries.html': Array(12).fill('[aria-label="Next question"]'), 'discoveries.html?view=album': ['.al-pic', '#v-next', '#v-next'],
  'cards.html': ['button.mini:not([data-surprise])'], 'hide-and-seek.html': ['button'] };
const PAGES = ['index.html', 'cards.html', 'places.html', 'family.html', 'calendar.html', 'hide-and-seek.html', 'mysteries.html', 'graveyards.html', 'across.html', 'share-branches.html', 'storymap.html', 'storymap.html?view=timeline', 'discoveries.html', ...['stories', 'album', 'records', 'papers', 'all'].map(v => 'discoveries.html?view=' + v), 'wheel.html'];

(async () => {
  const fails = new Map(), broken = []; let pics = 0; const t0 = Date.now();
  const note = (where, r) => { pics += r.seen; for (const [el, stem, n] of r.out) { const k = `${where.split(', ')[0]} ${el} ${stem}`; if (!fails.has(k) || fails.get(k).n < n) fails.set(k, { n, where, el, stem }); } };
  const files = require('child_process').execFileSync('git', ['-C', HEAD, 'ls-files', '-co', '--exclude-standard'], { encoding: 'utf8', maxBuffer: 1 << 27 }).split('\n').filter(f => /(^|\/)img-[a-z0-9]+\.(jpe?g|png|webp)$/i.test(f) && !/(^|\/)(thumbs|frames|web|home|tools)\//.test(f) && fs.existsSync(path.join(HEAD, f)));
  const unseen = files.map(f => path.basename(f).replace(/\.\w+$/, '')).filter(s => !reg.heads[s] && !none.has(s));
  const browser = await chromium.launch(), jobs = [];
  for (const p of PAGES) if (fs.existsSync(path.join(HEAD, p.split('?')[0])) && (!ONLY || p.includes(ONLY))) for (const s in SIZES) jobs.push([p, s]);
  const total = jobs.length;
  if (!total) { console.error('COULD NOT CHECK: no page matches'); process.exit(2); }
  await Promise.all(Array.from({ length: Math.max(2, os.cpus().length) }, async () => { while (jobs.length) {
    const [p, size] = jobs.shift(), where = `${p}, ${size}`, ctx = await browser.newContext({ viewport: { width: SIZES[size][0], height: SIZES[size][1] }, reducedMotion: 'reduce', hasTouch: size === 'phone' });
    try {
      await ctx.route(/.*/, r => { const u = new URL(r.request().url()), q = decodeURIComponent(u.pathname), pre = '/' + REPO[SITE] + '/', f = path.normalize(q.startsWith(pre) ? path.join(HEAD, q.slice(pre.length)) : path.join(BRAND, q));
        if (u.hostname !== 'fourfrogs.family' || !(f.startsWith(HEAD) || f.startsWith(BRAND)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
        r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } }); });
      const pg = await ctx.newPage();
      // every picture is fetched at once, also the ones far down the page
      await pg.addInitScript(() => { const go = () => document.querySelectorAll('img[loading="lazy"]').forEach(i => i.loading = 'eager'); new MutationObserver(go).observe(document, { childList: true, subtree: true }); });
      await pg.goto(`https://fourfrogs.family/${REPO[SITE]}/${p}`, { waitUntil: 'load', timeout: 40000 });
      const look = async ms => { await pg.waitForTimeout(ms); await pg.evaluate(() => Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(ok => { i.onload = i.onerror = ok; }))), new Promise(ok => setTimeout(ok, 6000))]).then(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok))))); let r = await pg.evaluate(CUT, reg.heads);
        if (r.out.length) { await pg.waitForTimeout(700); const again = await pg.evaluate(CUT, reg.heads), still = new Set(again.out.map(x => x[0] + x[1])); r.out = r.out.filter(x => still.has(x[0] + x[1])); }   // a card that was still turning over
        note(where, r); };
      await look(1200);
      for (const sel of PRESS[p] || []) { if (!(await pg.evaluate(s => { const e = [...document.querySelectorAll(s)].filter(x => x.checkVisibility()).pop(); if (!e || e.disabled) return false; e.click(); return true; }, sel))) break; await look(260); }
      if (p === 'wheel.html') {   // the card of everybody who has pictures
        const who = await pg.evaluate(() => typeof renderDossier !== 'function' ? null : Object.values(ANCESTORS).filter(x => x && !x.private && getImages(x).length).map(x => x.ahn));
        if (!who || !who.length) { broken.push(`${where}: nobody's card could be opened`); continue; }
        for (const a of who) { await pg.evaluate(n => { selectAncestor(n, true); }, a); await look(60); }
      }
    } catch (e) { broken.push(`${where}: ${String(e.message).split('\n')[0]}`); } finally { await ctx.close(); }
  } }));
  await browser.close();
  for (const s of unseen) console.log(`FAIL not looked at yet: ${s} (add it to tools/picture_heads.json)`);
  for (const f of [...fails.values()].sort((a, b) => a.where < b.where ? -1 : 1)) console.log(`FAIL head cut off: ${f.where} ${f.el} ${f.stem} ${f.n}`);
  for (const b of broken) console.log('COULD NOT CHECK ' + b);
  console.log(`note: ${total - broken.length} of ${total} pages opened, ${pics} pictures with people looked at, ${fails.size} with a head cut off, ${unseen.length} not looked at yet, ${Math.round((Date.now() - t0) / 1000)} s`);
  process.exit(broken.length ? 2 : fails.size || unseen.length ? 1 : 0);
})();
