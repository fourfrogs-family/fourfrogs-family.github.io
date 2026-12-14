#!/usr/bin/env node
/* Compact page header check (founder correction, 14 Dec 2026; Design Bible 04 §1 and §2.4).

   Fails a page that opens with the banned pattern: an oversized heading, an introductory lede, a hero or subtitle,
   or a gap between the page heading and the first useful thing. The h1 must stay in the page (screen readers,
   search) but look like one slim row.

   For every served page (skips _config.yml exclude, tools/, assets/, _site/), at 1280 and 390 px, with normal text
   and with Bigger text (localStorage ff-bigger-text), it renders the page from this checkout (no server: requests
   are answered from the files) and fails when:
     L1  a visible element has class lede, sh-lede, hero, subtitle or intro;
     L2  the page has no h1 at all (one may be visually hidden: that passes);
     L3  the h1 text is larger than 20 px (Bigger text: 25 px, the 1.25 zoom);
     L4  the next visible thing after the h1 starts more than 32 px below it (40 px with Bigger text).
   Pages in ALLOW are reported with their reason and not failed. Add to ALLOW only with a Design Bible exception.
   Pages in OWED (the 14 Dec audit) are reported but not failed until their owners fix them; never add a new page there.

     node tools/compact_header_check.js                 # every served page
     node tools/compact_header_check.js pricing/ faq/   # only these paths (prefix match)
   Exit 1 if anything fails. Needs Playwright (preinstalled in the cloud container). It changes nothing. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');

// Design Bible 04 §1 exceptions, in full. Each entry: path prefix -> reason.
const ALLOW = {
  'index.html': 'home page keeps one headline (§1, home page)',
  'faq/q/': 'the question is the article’s own content title (§1)',
  'migrations/': 'each close-up’s journey name is its content title (§1); the globe page hides its h1',
  'our-philosophy/': 'founder’s verbatim essay; title is content (her call, flagged 14 Dec)',
  'resources/': 'Counsel/Marketing controlling text; flagged to its owner 14 Dec',
  'hello/': 'held birthday page (noindex), not in the site',
  'keeper/': 'sign-in form page: title and one short line (§2.5)',
  'sign-in/': 'sign-in form page: title and one short line (§2.5)',
};

// Audit 14 Dec 2026: pages that still open with the banned pattern. Each one is owed a fix by its owner; the check
// reports them as OWED and does not fail on them, so it can gate new work now. Remove a line once its page is fixed.
const OWED = {
  'account/': 'h1 36 px (account page, Slim/header thread)',
  'admin/': 'h1 22 px (staff page, not public)',
  'family-stories/': 'h1 46 px (story form; §2.5 allows a title, not a big one)',
  'how-i-built-this/': 'h1 48 px + lede (Halley’s own story: her call)',
  'privacy/': 'h1 48 px (privacy notice)',
  'your-family/': 'lede under the waitlist heading',
  'waitlist/': 'lede under the waitlist heading',
};

function excluded() {
  const y = fs.readFileSync(path.join(ROOT, '_config.yml'), 'utf8');
  const m = y.split(/^exclude:\s*$/m)[1] || '';
  const out = ['tools', 'assets', '_site', 'node_modules', '.git'];
  for (const line of m.split('\n')) {
    const k = line.match(/^\s+-\s+(\S+)/);
    if (k) out.push(k[1]); else if (/^\S/.test(line)) break;
  }
  return out;
}

function pages() {
  const ex = excluded(), out = [];
  (function walk(dir) {
    for (const f of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, f.name);
      if (ex.some(e => rel === e || rel.startsWith(e + '/'))) continue;
      if (f.isDirectory()) walk(rel);
      else if (f.name === 'index.html') out.push(rel);
    }
  })('');
  return out.sort();
}

(async () => {
  const only = process.argv.slice(2);
  let list = pages();
  if (only.length) list = list.filter(p => only.some(o => p.startsWith(o.replace(/^\//, ''))));
  // Answer pages are generated from one template: check one, not all 93.
  const q = list.filter(p => p.startsWith('faq/q/'));
  list = list.filter(p => !p.startsWith('faq/q/')).concat(q.slice(0, 1));
  const b = await chromium.launch();
  let fails = 0;
  for (const big of [false, true]) for (const w of [1280, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    if (big) await ctx.addInitScript(() => { try { localStorage.setItem('ff-bigger-text', '1'); } catch (e) {} });
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.host !== 'ff.test') return r.fulfill({ status: 204, body: '' });
      let f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ path: f });
    });
    const pg = await ctx.newPage();
    for (const rel of list) {
      const url = 'http://ff.test/' + rel.replace(/index\.html$/, '');
      await pg.goto(url, { waitUntil: 'load' }).catch(() => {});
      await pg.waitForTimeout(150);
      const r = await pg.evaluate(() => {
        const vis = el => { const s = getComputedStyle(el), b = el.getBoundingClientRect();
          return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 2 && b.height > 2 && !el.closest('[hidden],[aria-hidden="true"]'); };
        const lede = [...document.querySelectorAll('.lede,.sh-lede,.hero,.subtitle,.intro')].filter(vis)
          .map(e => (e.textContent || '').trim().slice(0, 60));
        const h1 = document.querySelector('main h1') || document.querySelector('h1');
        if (!h1) return { lede, h1: null };
        const hb = h1.getBoundingClientRect();
        let z = 1; for (let e = h1; e; e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom || 1) || 1;
        let n = null;   // the next visible thing after the h1, in reading order
        const all = [...document.body.querySelectorAll('*')];
        for (let i = all.indexOf(h1) + 1; i < all.length; i++) {
          const e = all[i];
          if (h1.contains(e) || e.contains(h1) || !vis(e)) continue;
          if (e.matches('script,style,svg *,br')) continue;
          if (e.getBoundingClientRect().top >= hb.bottom - 1) { n = e; break; }
        }
        return { lede, h1: (h1.textContent || '').trim().slice(0, 50), shown: vis(h1),
                 px: parseFloat(getComputedStyle(h1).fontSize) * z,
                 gap: n ? Math.round(n.getBoundingClientRect().top - hb.bottom) : 0,
                 next: n ? n.tagName.toLowerCase() + (n.className ? '.' + String(n.className).split(' ')[0] : '') : '' };
      });
      const allow = Object.keys(ALLOW).find(k => rel === k || rel.startsWith(k));
      const f = [];
      if (r.lede.length) f.push('L1 lede/hero: "' + r.lede[0] + '"');
      if (!r.h1) f.push('L2 no h1');
      else if (r.shown) {   // a visually hidden h1 (screen readers only) is the §1 ideal: nothing to measure
        if (r.px > (big ? 25.5 : 20.5)) f.push('L3 h1 ' + Math.round(r.px) + ' px');
        if (r.gap > (big ? 40 : 32)) f.push('L4 ' + r.gap + ' px gap before ' + r.next);
      }
      const tag = (big ? 'big ' : '') + w;
      const owed = Object.keys(OWED).find(k => rel.startsWith(k));
      if (f.length && allow) console.log('ALLOWED', tag, rel, '-', ALLOW[allow], '|', f.join('; '));
      else if (f.length && owed) console.log('OWED   ', tag, rel, '-', OWED[owed], '|', f.join('; '));
      else if (f.length) { fails++; console.log('FAIL   ', tag, rel, '|', f.join('; ')); }
      else console.log('pass   ', tag, rel, '|', r.h1, Math.round(r.px) + 'px', 'gap', r.gap);
    }
    await ctx.close();
  }
  await b.close();
  console.log(fails ? fails + ' failure(s)' : 'all pass');
  process.exit(fails ? 1 : 0);
})();
