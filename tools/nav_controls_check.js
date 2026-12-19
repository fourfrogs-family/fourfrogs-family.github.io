#!/usr/bin/env node
/* Navigation controls check (Council G1 QC 15 Dec 2026: §2 and FQC-005 / FQC-013; Halley 15 Dec: "if the user wants to hide
   the menu, they can hide the menu, but we always want them to be able to find it"; 16 Dec card: Tell us in the top bar).
   Companion to nav_position_check.js (which checks that bars sit where their peers do). From local checkouts, real scrollbars.
     K1  resizing 899 -> 900 -> 805 -> 900 -> 1280 px without a reload keeps Bigger text, Add (where the archive has it) and
         Account visible inside the shared header at every step, and keyboard focus stays on the control that had it;
     K2  on phones (390 and 320 px, normal and Bigger text) "Hide this bar" folds the bottom bar: the Menu button is fully
         on screen, at least 44 px, the page content does not move, the choice survives a reload, and Menu brings the
         bar back with focus on More;
     K3  below 900 px, Tell us never overlaps the bottom bar or the Menu button; from 900 px it sits in the top bar;
     K4  on the family Home album (900 px and wider), Tell us never covers the album's side tabs at any scroll position
         (met by K3's top-bar placement; scanned only if Tell us is floating there).
     node tools/nav_controls_check.js [--archives /a/gh,/a/hl,/a/mv] [--selftest]
   --selftest proves K2 fails when the bar's fold is broken. Exit 1 if anything fails. It changes nothing. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const BRAND = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SELF = process.argv.includes('--selftest');
const ARCH = (arg('--archives', ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'].map(n => path.join(BRAND, '..', n)).join(','))).split(',').filter(Boolean);
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };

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
    if (SELF && /nav-shell\.js$/.test(f)) body = Buffer.from(String(body).replace("html.ffs-has-tabs.ffs-tabs-off .ffs-tabs{display:none!important}", ''));
    r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
  });
}
const R = () => { const b = e => { if (!e || !e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  return { tabs: b(document.querySelector('#ffs .ffs-tabs')), show: b(document.querySelector('.ffs-show')), fb: b(document.querySelector('.fffb .fffb-open')),
    fbDock: !!document.querySelector('#ffs .ffs-end .fffb'), main: b(document.querySelector('main') || document.body.firstElementChild), sy: Math.round(scrollY),
    vw: innerWidth, vh: innerHeight, act: document.activeElement && document.activeElement.className };
};
const ov = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

(async () => {
  const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const fails = [], note = m => { fails.push(m); console.log('FAIL ' + m); };
  let runs = 0;
  async function page(w, h, big, url) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }); await serve(ctx);
    if (big) await ctx.addInitScript(() => { if (!sessionStorage.getItem('k-init')) { localStorage.setItem('ff-bigger-text', '1'); sessionStorage.setItem('k-init', '1'); } });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(e.message));
    await pg.goto('https://fourfrogs.family/' + url); await pg.waitForTimeout(/storymap/.test(url) ? 2500 : 1000); runs++;  // StoryMap settles its map ~1.8 s after load
    return { ctx, pg, errs };
  }
  for (const dir of ARCH) {
    const a = path.basename(dir);
    if (!SELF) {
      // K1
      for (const [url, sel] of [['index.html', '.ff-acct'], ['index.html', '.ff-textsize button, .ff-textsize'], ['wheel.html', '.ff-acct']]) {
        const { ctx, pg, errs } = await page(899, 700, 0, a + '/' + url);
        const target = await pg.$('#ffs ' + sel.split(', ').join(', #ffs ')); if (target) await target.focus();
        for (const w of [900, 805, 900, 1280]) {
          await pg.setViewportSize({ width: w, height: 700 }); await pg.waitForTimeout(350);
          const s = await pg.evaluate(() => { const v = q => [...document.querySelectorAll('#ffs ' + q)].some(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
            const all = q => [...document.querySelectorAll(q)].filter(e => !document.getElementById('ffs').contains(e) && e.getClientRects().length).length;
            return { acct: v('.ff-acct-w'), add: v('.ff-add'), addAny: !!document.querySelector('.ff-add'), addMenu: !!document.querySelector('#ffs #ff-acct-menu .ffs-acadd a[href="/add/"]'), text: v('.ff-textsize'), stray: all('.ff-acct-w, .ff-add, .ff-textsize'), inFfs: document.getElementById('ffs').contains(document.activeElement) }; });
          const tag = `K1 ${a} ${url} ${w}px`;
          if (!s.acct) note(tag + ': Account not visible in the header');
          if (s.addAny && !s.add && !s.addMenu) note(tag + ': Add not visible in the header or the Account menu');   // explore v1.1.8 moves Add into the Account menu
          if (!s.text) note(tag + ': Bigger text not visible in the header');
          if (s.stray) note(tag + ': a header control is showing outside the header');
          if (target && !s.inFfs) note(tag + ': keyboard focus left the header');
        }
        if (errs.length) note(`K1 ${a} ${url}: page error ${errs[0]}`);
        await ctx.close();
      }
    }
    // K2 + K3 phones
    for (const [w, h, big, url] of [[390, 844, 0, 'index.html'], [390, 844, 1, 'index.html'], [320, 568, 1, 'wheel.html'], [390, 844, 0, 'storymap.html'], [805, 596, 0, 'storymap.html']]) {
      const tag = `K2 ${a} ${url} ${w}x${h}${big ? ' big' : ''}`;
      const { ctx, pg, errs } = await page(w, h, big, a + '/' + url);
      const b0 = await pg.evaluate(R);
      if (!b0.tabs) { note(tag + ': no bottom bar'); await ctx.close(); continue; }
      if (ov(b0.fb, b0.tabs)) note(`K3 ${a} ${url} ${w}: Tell us overlaps the bottom bar`);
      await pg.click('#ffs .ffs-tabs .ffs-more-b'); await pg.waitForTimeout(200);
      const hb = await pg.$('.ffs-hide-b'); if (!hb || !(await hb.isVisible())) { note(tag + ': no "Hide this bar" in More'); await ctx.close(); continue; }
      await hb.click(); await pg.waitForTimeout(350);
      const b1 = await pg.evaluate(R);
      if (b1.tabs) note(tag + ': bar still showing after Hide this bar');
      if (!b1.show) note(tag + ': no Menu button after hiding');
      else {
        if (b1.show[0] < 0 || b1.show[1] < 0 || b1.show[2] > b1.vw || b1.show[3] > b1.vh) note(tag + ': Menu button not fully on screen');
        if (b1.show[3] - b1.show[1] < 44) note(tag + ': Menu button shorter than 44 px');
        if (ov(b1.fb, b1.show)) note(`K3 ${a} ${url} ${w}: Tell us overlaps the Menu button`);
        if (!/ffs-show/.test(b1.act || '')) note(tag + ': focus did not move to the Menu button');
      }
      if (JSON.stringify(b0.main) !== JSON.stringify(b1.main) || b0.sy !== b1.sy) note(tag + ': page content moved when the bar folded');
      await pg.reload(); await pg.waitForTimeout(1000);
      const b2 = await pg.evaluate(R);
      if (b2.tabs || !b2.show) note(tag + ': hidden bar not remembered after reload');
      if (b2.show) { await pg.click('.ffs-show'); await pg.waitForTimeout(350);
        const b3 = await pg.evaluate(R); if (!b3.tabs) note(tag + ': Menu did not bring the bar back');
        if (!/ffs-more-b/.test(b3.act || '')) note(tag + ': focus not on More after restoring'); }
      if (errs.length) note(tag + ': page error ' + errs[0]);
      await ctx.close();
    }
    if (SELF) continue;
    // K3 wide + K4
    for (const [w, h, big] of [[900, 700, 0], [1024, 700, 0], [1024, 700, 1], [1280, 800, 1], [1440, 900, 0]]) {
      const tag = `K4 ${a} ${w}x${h}${big ? ' big' : ''}`;
      const { ctx, pg } = await page(w, h, big, a + '/index.html');
      const ob = pg.locator('.fa-cover button:visible').first(); if (await ob.count()) { await ob.click(); await pg.waitForTimeout(700); }
      // Docked in the top bar, Tell us cannot cover the album (tabs only pass under the whole header row while scrolling).
      if ((await pg.evaluate(R)).fbDock) { await ctx.close(); continue; }
      note(`K3 ${a} ${w}: Tell us not in the top bar`);
      const max = await pg.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (let y = 0; y <= max; y += 40) {
        const hit = await pg.evaluate(y => { scrollTo(0, y); const f = document.querySelector('.fffb .fffb-open'); if (!f) return null; const fr = f.getBoundingClientRect();
          return [...document.querySelectorAll('.fa-tabs button')].filter(t => t.getClientRects().length).map(t => { const r = t.getBoundingClientRect(); return r.left < fr.right && fr.left < r.right && r.top < fr.bottom && fr.top < r.bottom ? t.textContent.trim() : null; }).filter(Boolean)[0] || null; }, y);
        if (hit) { note(`${tag}: Tell us covers the "${hit}" tab at scroll ${y}`); break; }
      }
      await ctx.close();
    }
  }
  await browser.close();
  if (SELF) { if (fails.length) { console.log(`selftest OK: a broken fold is caught (${fails.length} findings)`); process.exit(0); } console.log('selftest FAILED: a broken fold passed'); process.exit(1); }
  console.log(fails.length ? `FAIL: ${fails.length} finding(s) in ${runs} page loads` : `PASS: ${runs} page loads, ${ARCH.length} archive(s)`);
  process.exit(fails.length ? 1 : 0);
})();
