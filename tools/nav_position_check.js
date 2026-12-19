#!/usr/bin/env node
/* Navigation position check (Halley, 15 Dec 2026: "all navigation bars need to stay in the same place as their peers";
   her "fixed" rule of 13 Dec: recurring controls keep the same place and size, only content changes).

   Renders every archive page that carries the shared navigation (nav-shell), from local checkouts (no server: requests
   are answered from the files), at 1280, 1024, 768, 390 and 320 px, with normal text and with Bigger text, with REAL
   scrollbars (headless hides them by default, which once let a sideways pan pass). It fails when:
     N1  the header row, any of its links/buttons (Home, Family Wheel, Map, Discoveries, More, Bigger text, Account),
         the "You're exploring" line, or the phone tabs sit at a different place or size than on the archive's Home page;
     N2  the Discoveries tab bar (All finds / Photographs / Records / Stories / Newspapers) or any of its tabs sits at a
         different place or size on any of the five Discoveries pages than on All finds;
     N3  the Newspapers section tabs (Front / News / Weddings / Obits / All) move when you switch sections;
     N4  on a computer (900 px and wider) the header row is not at the top of the window after scrolling down;
     N5  a page with the shared navigation has no visible header row, or a Collection page (discoveries.html?view=all|album|records|stories|papers) has no visible tab bar;
     N6  a page opens scrolled down (it moved itself, so its bars are not where its peers' are).
   Tolerance 0.5 px. Pages the archive leaves out of the shared navigation (trial pages, 404, secret share pages)
   are listed, not failed.

     node tools/nav_position_check.js                         # the three archives, checked out beside this repo
     node tools/nav_position_check.js --archives /a/gh,/a/hl  # other checkouts (folder name = archive path)
     node tools/nav_position_check.js --widths 1280,390       # fewer widths
     node tools/nav_position_check.js --selftest              # proves the check fails a moved bar
   Exit 1 if anything fails. Needs Playwright (preinstalled in the cloud container). It changes nothing. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const BRAND = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SELF = process.argv.includes('--selftest');
const ARCH = (arg('--archives', ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'].map(n => path.join(BRAND, '..', n)).join(','))).split(',').filter(Boolean);
const WIDTHS = arg('--widths', '1280,1024,768,390,320').split(',').map(Number);
const HEIGHT = { 1280: 800, 1024: 768, 768: 1024, 390: 844, 320: 640 };
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ico': 'image/x-icon' };
const TOL = 0.5;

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
    r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' } });
  });
}
function shellPages(dir) {
  return fs.readdirSync(dir).filter(f => f.endsWith('.html')).sort((a, b) => (b === 'index.html') - (a === 'index.html') || (a < b ? -1 : 1)).filter(f => /\/assets\/engine\/explore\/v[0-9.]+\/nav-shell\.js/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
}
// every recurring navigation control on the page, as { key: [x, y, w, h] } (null = not shown)
function measure() {
  const vis = e => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const box = e => { if (!vis(e)) return null; const r = e.getBoundingClientRect(); return [r.left, r.top + scrollY, r.width, r.height].map(v => Math.round(v * 10) / 10); };
  const out = {}, f = document.getElementById('ffs');
  if (f) {
    out.row = box(f.querySelector('.ffs-row')); out.ctx = box(f.querySelector('.ffs-ctx'));
    out.brand = box(f.querySelector('.ffs-brand'));
    f.querySelectorAll('.ffs-nav > a, .ffs-nav .ffs-more-b').forEach((a, i) => { out['nav' + i] = box(a); });
    f.querySelectorAll('.ffs-tabs > a, .ffs-tabs .ffs-more-b').forEach((a, i) => { out['tab' + i] = box(a); });
    out.text = box(f.querySelector('.ff-textsize')); out.acct = box(f.querySelector('.ff-acct'));
  }
  const sw = document.getElementById('switch');
  const finds = sw ? { bar: box(sw) } : null;
  if (sw) sw.querySelectorAll('.site-tab').forEach((a, i) => { finds['t' + i] = box(a); });
  const pd = document.querySelector('#pd .pd-tabs, #pd [role="tablist"]') || (document.querySelector('#pd .pd-tb') || {}).parentElement;
  let paper = null;
  if (pd && vis(pd)) { paper = { bar: box(pd) }; pd.querySelectorAll('.pd-tb').forEach((a, i) => { paper['s' + i] = box(a); }); }
  return { shell: out, finds, paper, hasShell: !!f, sy: Math.round(scrollY) };
}
function diff(base, cur) {
  const bad = [];
  for (const k of new Set([...Object.keys(base || {}), ...Object.keys(cur || {})])) {
    const a = base && base[k], b = cur && cur[k];
    if (!a && !b) continue;
    if (!a || !b) { bad.push(k + (a ? ' missing' : ' extra')); continue; }
    const d = a.map((v, i) => Math.abs(v - b[i]));
    if (Math.max(...d) > TOL) bad.push(k + ' ' + JSON.stringify(a) + ' -> ' + JSON.stringify(b));
  }
  return bad;
}

async function run(selftest) {
  const browser = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const fails = [], notes = [];
  for (const dir of ARCH) {
    const name = path.basename(dir), pages = shellPages(dir);
    const left = fs.readdirSync(dir).filter(f => f.endsWith('.html') && pages.indexOf(f) < 0);
    if (left.length) notes.push(name + ': not on the shared navigation (listed, not failed): ' + left.join(', '));
    for (const big of [false, true]) for (const w of WIDTHS) {
      const ctx = await browser.newContext({ viewport: { width: w, height: HEIGHT[w] || 800 } });
      await serve(ctx);
      await ctx.addInitScript(b => { try { if (b) localStorage.setItem('ff-bigger-text', '1'); } catch (e) {} }, big);
      const pg = await ctx.newPage();
      const tag = name + ' ' + w + (big ? ' big' : '');
      const load = async (p) => {
        await pg.goto('https://fourfrogs.family/' + name + '/' + p, { waitUntil: 'load', timeout: 30000 });
        await pg.evaluate(() => document.fonts && document.fonts.ready); await pg.waitForTimeout(700);
        if (selftest && /view=papers/.test(p)) await pg.evaluate(() => window.scrollTo(0, 150));   // the 15 Dec bug, put back on purpose
        if (selftest && p === 'calendar.html') await pg.evaluate(() => { const r = document.querySelector('#ffs .ffs-row'); if (r) r.style.paddingTop = '9px'; });
        return pg.evaluate(measure);
      };
      let home = null;
      for (const p of pages) {
        const m = await load(p);
        if (!m.hasShell || !m.shell.row) { fails.push(tag + ' N5 ' + p + ': no header row'); continue; }
        if (m.sy) fails.push(tag + ' N6 ' + p + ': opened scrolled down ' + m.sy + ' px');
        if (!home) { home = m.shell; continue; }
        const d = diff(home, m.shell); if (d.length) fails.push(tag + ' N1 ' + p + ' vs ' + pages[0] + ': ' + d.slice(0, 4).join('; '));
      }
      if (pages.indexOf('discoveries.html') >= 0) {
        let base = null, pbase = null;
        for (const v of ['?view=all', '?view=album', '?view=records', '?view=stories', '?view=papers']) {   // v1.1.9: the tab bar is Collection's (Halley 19 Dec split); plain discoveries.html is Discoveries, with none
          const m = await load('discoveries.html' + v);
          if (m.sy) fails.push(tag + ' N6 discoveries' + v + ': opened scrolled down ' + m.sy + ' px');
          if (!m.finds || !m.finds.bar) { fails.push(tag + ' N5 discoveries' + v + ': no Collection tab bar'); continue; }
          if (!base) { base = m.finds; continue; }
          const d = diff(base, m.finds); if (d.length) fails.push(tag + ' N2 discoveries' + (v || '') + ' vs Collection All: ' + d.slice(0, 4).join('; '));
        }
        // N3: switch the paper's sections in place
        const secs = await pg.$$('#pd .pd-tb[data-sec]:not([disabled])');
        for (let i = 0; i < secs.length; i++) {
          try { await secs[i].click({ timeout: 3000 }); } catch (e) { continue; } await pg.waitForTimeout(250);
          const m = await pg.evaluate(measure);
          if (!m.paper) continue;
          if (!pbase) { pbase = m.paper; continue; }
          const d = diff(pbase, m.paper); if (d.length) fails.push(tag + ' N3 Newspapers section ' + i + ': ' + d.slice(0, 3).join('; '));
        }
      }
      if (w >= 900 && pages.length) {   // N4: the header row stays at the top of the window while you scroll
        await load(pages.indexOf('discoveries.html') >= 0 ? 'discoveries.html?view=album' : pages[0]);
        await pg.mouse.wheel(0, 1200); await pg.waitForTimeout(400);
        const t = await pg.evaluate(() => { const r = document.querySelector('#ffs .ffs-row'); return r && scrollY > 0 ? r.getBoundingClientRect().top : 0; });
        if (Math.abs(t) > TOL) fails.push(tag + ' N4 header row at ' + t + ' px after scrolling');
      }
      await ctx.close();
      if (process.env.NAV_PROGRESS) console.error('done ' + tag + ' (' + fails.length + ' fails so far)');
    }
  }
  await browser.close();
  return { fails, notes };
}

(async () => {
  if (SELF) {
    const { fails } = await run(true);
    const ok = fails.some(f => / N2 /.test(f)) && fails.some(f => / N1 calendar/.test(f));
    console.log(ok ? 'SELFTEST OK: the check fails a moved Discoveries tab bar (N2) and a moved header (N1)' : 'SELFTEST FAILED: ' + JSON.stringify(fails.slice(0, 5)));
    process.exit(ok ? 0 : 1);
  }
  const { fails, notes } = await run(false);
  notes.forEach(n => console.log('note ' + n));
  fails.forEach(f => console.log('FAIL ' + f));
  console.log(fails.length ? fails.length + ' FAIL' : 'PASS: every navigation bar sits where its peers do (' + WIDTHS.join('/') + ' px, normal and Bigger text, real scrollbars)');
  process.exit(fails.length ? 1 : 0);
})();
