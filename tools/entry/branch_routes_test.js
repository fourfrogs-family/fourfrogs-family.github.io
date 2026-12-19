// Run: OUT=/tmp/ce/ FF_ARCHIVES=<folder holding the three archive checkouts> node tools/entry/card_entry_test.js
// Family address (branch route) tests; harness shared with card_entry_test.js. Card entry tests (dev, fictional fixtures where accounts are involved). Serves the brand checkout + sibling archives
// as https://fourfrogs.family, emulating GitHub Pages: dir without slash -> 301 to slash; missing -> 404.html (status 404).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const BR = require('path').resolve(__dirname, '..', '..'), AR = process.env.FF_ARCHIVES || require('path').resolve(BR, '..'), ARCH = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', ico: 'image/x-icon', webp: 'image/webp' };
function resolve(p) {
  const seg = p.split('/')[1]; const base = ARCH.includes(seg) ? path.join(AR, seg) : BR; const rel = ARCH.includes(seg) ? p.slice(seg.length + 1) : p;
  let f = path.join(base, decodeURIComponent(rel));
  if (!f.startsWith(base)) return { s: 404 };
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) { f = path.join(f, 'index.html');   /* Pages would 301 /hiam -> /hiam/ first; Playwright can't re-route a fulfilled redirect */ }
  if (fs.existsSync(f)) return { s: 200, f };
  return { s: 404, f: path.join(ARCH.includes(seg) ? base : BR, '404.html') };
}
async function ctxFor(browser, opt = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 860 }, serviceWorkers: 'block' }, opt));
  await ctx.route('**/*', async (r) => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'fourfrogs.family') return r.abort();
    const x = resolve(u.pathname);
    if (x.s === 301) return r.fulfill({ status: 301, headers: { location: x.loc + u.search } });
    if (!x.f || !fs.existsSync(x.f)) return r.fulfill({ status: 404, body: 'nf' });
    const ext = x.f.split('.').pop();
    return r.fulfill({ status: x.s, body: fs.readFileSync(x.f), headers: { 'content-type': TYPES[ext] || 'application/octet-stream' } });
  });
  return ctx;
}
const results = [];
function rec(id, ok, note) { results.push({ id, ok, note }); console.log((ok ? 'PASS ' : 'FAIL ') + id + (note ? ' — ' + note : '')); }
// Halley's final Christmas QC (19 Dec 2026), FQC-043/051: each family address lights every eligible slice of the named
// families (by the archive's own branch per slot), opens on at least five generations, and wins over a saved view or depth.
// /hiam-berg is the Hiam & Berg postcard QR: it opens the share fan page, checked in card_entry_test.js R0.
const ROUTES = { 'georgeson-rosenow': ['Georgeson', 'Rosenow'], hiam: ['Hiam'], georgeson: ['Georgeson'], berg: ['Berg'], rosenow: ['Rosenow'],
  harris: ['Harris'], ledford: ['Ledford'], gibson: ['Gibson'], lunsford: ['Lunsford'], clint: null };
async function membership(page) {
  await page.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#fan-svg .wedge-path'), null, { timeout: 20000 });
  await page.waitForTimeout(1500);
  return page.evaluate(() => {
    const out = { rings: 0, lit: {}, dim: {}, gens: new Set() }; const g = new Set();
    d3.selectAll('#fan-svg .wedge-path').each(function (d) {
      g.add(Math.floor(Math.log2(d.ahn)));
      if (!d.person || d.ahn < 4) return;
      const k = d.branch, bag = this.classList.contains('dimmed') ? out.dim : out.lit; bag[k] = (bag[k] || 0) + 1;
    });
    out.rings = g.size; delete out.gens; out.path = location.pathname + location.search; return out;
  });
}
(async () => {
  const browser = await chromium.launch();
  for (const [w, h] of [[390, 844], [1440, 900]]) for (const saved of [false, true]) for (const [r, want] of Object.entries(ROUTES)) {
    const ctx = await ctxFor(browser, { viewport: { width: w, height: h } });
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    if (saved) {   // an earlier visit saved another family and a 3-generation depth in this tab
      const arch = ['harris', 'ledford', 'gibson', 'lunsford', 'clint'].includes(r) ? 'harris-ledford-archive' : 'georgeson-hiam';
      await page.goto('https://fourfrogs.family/' + arch + '/wheel.html');
      await page.evaluate((arch) => { localStorage.setItem('ff-explore:/' + arch + '/', JSON.stringify({ b: arch === 'georgeson-hiam' ? 'georgeson' : 'gibson' })); sessionStorage.setItem('ff-wheel-depth', JSON.stringify({ root: 1, gen: 3 })); }, arch);
    }
    await page.goto('https://fourfrogs.family/' + r);
    const m = await membership(page);
    const litK = Object.keys(m.lit), dimK = Object.keys(m.dim);
    const ok = want === null ? dimK.length === 0 : (want.every((k) => m.lit[k] && !m.dim[k]) && litK.every((k) => want.includes(k)));
    rec(`B ${r} ${w}px${saved ? ' (saved other view)' : ''}`, ok && m.rings >= 5 && !errs.length, JSON.stringify({ rings: m.rings, lit: m.lit, dim: m.dim, errs }));
    await ctx.close();
  }
  await browser.close();
  const pass = results.filter((x) => x.ok).length; console.log(pass + '/' + results.length + (pass === results.length ? ' PASS' : ' FAIL'));
  if (process.env.OUT) fs.writeFileSync(process.env.OUT + 'branch-routes.json', JSON.stringify(results, null, 1));
  process.exit(pass === results.length ? 0 : 1);
})();
