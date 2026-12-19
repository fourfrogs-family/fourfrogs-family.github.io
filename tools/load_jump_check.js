#!/usr/bin/env node
/* Page-load jump check (Halley 19 Dec 2026: "how do we stop the pages from 'jumping' each time i load a new page?").
   Companion to nav_position_check.js and nav_controls_check.js. From local checkouts, real scrollbars.
     J1  every shared-navigation page loads with no visible layout shift (Chromium layout-shift entries, summed: at most 0.005)
         at 1280 and 390 px, after arriving from another page of the same archive (how people move around);
     J2  on a slow load (the page's last script held back 1.5 s), the old page header is never on screen and the shared bar is
         already there, at its final height.
     node tools/load_jump_check.js [--archives /a/gh,/a/hl,/a/mv] [--pages index.html,wheel.html] [--selftest]
   --selftest serves nav-shell.js with the v1.1.10 load-time wait removed and expects J1 to fail. Exit 1 if anything fails.
   It changes nothing. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const BRAND = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SELF = process.argv.includes('--selftest');
const ARCH = (arg('--archives', ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'].map(n => path.join(BRAND, '..', n)).join(','))).split(',').filter(Boolean);
const PAGES = arg('--pages', 'index.html,wheel.html,storymap.html,discoveries.html,calendar.html,mysteries.html,add-date.html').split(',');
const LIMIT = 0.005;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.gif': 'image/gif' };

function serve(ctx) {
  const roots = {}; ARCH.forEach(d => { roots['/' + path.basename(d) + '/'] = d + '/'; });
  return ctx.route(/.*/, r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'fourfrogs.family') return r.fulfill({ status: 404, body: '' });
    let p = decodeURIComponent(u.pathname), f = null;
    for (const k in roots) if (p.startsWith(k)) { f = roots[k] + p.slice(k.length); break; }
    if (!f) f = path.join(BRAND, p);
    if (f.endsWith('/')) f += 'index.html';
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    let body = fs.readFileSync(f);
    if (SELF && /nav-shell\.js$/.test(f)) body = Buffer.from(String(body).replace("H0.classList.add('ffs-wait');", ''));
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
  });
}
const LS = () => {
  window.__ls = [];
  new PerformanceObserver(l => { for (const e of l.getEntries()) window.__ls.push({ v: e.value, s: (e.sources || []).slice(0, 2).map(x => { const n = x.node; return n && n.nodeType === 1 ? n.tagName + (n.id ? '#' + n.id : '') : '?'; }).join(',') }); })
    .observe({ type: 'layout-shift', buffered: true });
};

(async () => {
  const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const fails = [], note = m => { fails.push(m); console.log('FAIL ' + m); };
  let runs = 0;
  for (const dir of ARCH) {
    const a = path.basename(dir);
    const here = PAGES.filter(p => fs.existsSync(path.join(dir, p)));
    // J1
    for (const w of [1280, 390]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: 800 } }); await serve(ctx); await ctx.addInitScript(LS);
      const pg = await ctx.newPage();
      for (const p of here) {
        await pg.goto('https://fourfrogs.family/' + a + '/' + p); await pg.waitForTimeout(/storymap/.test(p) ? 3000 : 2000); runs++;
        const ls = await pg.evaluate(() => window.__ls);
        const tot = ls.reduce((s, x) => s + x.v, 0);
        if (tot > LIMIT) note(`J1 ${a} ${p} ${w}px: page moved while loading (layout shift ${tot.toFixed(3)}; ${ls.filter(x => x.v > 0.001).slice(0, 3).map(x => x.s).join(' | ')})`);
      }
      await ctx.close();
    }
    // J2
    if (!SELF) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } }); await serve(ctx);
      await ctx.route(/brand\.js/, async r => { await new Promise(z => setTimeout(z, 1500)); r.fallback(); });
      const pg = await ctx.newPage();
      for (const p of here) {
        pg.goto('https://fourfrogs.family/' + a + '/' + p).catch(() => {}); await pg.waitForTimeout(900); runs++;
        const e = await pg.evaluate(() => { const f = document.getElementById('ffs'); return { ffs: f ? Math.round(f.getBoundingClientRect().height) : 0, legacy: [...document.querySelectorAll('nav.site-nav')].some(n => n.getClientRects().length && !n.closest('#ffs') && getComputedStyle(n).visibility !== 'hidden') }; }).catch(() => null);
        await pg.waitForLoadState('load').catch(() => {}); await pg.waitForTimeout(800);
        const f = await pg.evaluate(() => Math.round(document.getElementById('ffs').getBoundingClientRect().height)).catch(() => 0);
        if (!e) { note(`J2 ${a} ${p}: could not read the half-loaded page`); continue; }
        if (e.legacy) note(`J2 ${a} ${p}: the old page header is on screen while the page loads`);
        if (!e.ffs || e.ffs !== f) note(`J2 ${a} ${p}: the shared bar is ${e.ffs} px while loading, ${f} px once loaded`);
      }
      await ctx.close();
    }
  }
  await browser.close();
  if (SELF) { if (fails.length) { console.log(`selftest OK: a page that shows before it settles is caught (${fails.length} findings)`); process.exit(0); } console.log('selftest FAILED: nothing caught'); process.exit(1); }
  if (fails.length) { console.log(`FAIL: ${fails.length} finding(s) in ${runs} page loads`); process.exit(1); }
  console.log(`PASS: ${runs} page loads, ${ARCH.length} archive(s), no page moves while loading`);
})();
