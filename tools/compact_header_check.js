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
     L4  the first useful choice (a card, section, form, list item, or link/button/field) starts more than 32 px
         below the row (40 px with Bigger text), measured from below any allowed §2.5 form line or notice;
     L5  anything visible sits between the row and that choice: text, a heading, or an empty spacer;
     L3  also: with a visually hidden h1, any heading over 20 px before the first choice (measured from the header).
   Pages in ALLOW are reported with their reason and not failed. Add to ALLOW only with a Design Bible exception.
   Pages in OWED (the 14 Dec audit) are reported but not failed until their owners fix them; never add a new page there.

     node tools/compact_header_check.js                 # every served page
     node tools/compact_header_check.js pricing/ faq/   # only these paths (prefix match)
     node tools/compact_header_check.js --selftest      # proves the check fails the banned patterns
   Exit 1 if anything fails. Needs Playwright (preinstalled in the cloud container). It changes nothing. */
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');

// Design Bible 04 §1 exceptions, in full. Each entry: path prefix -> reason.
const ALLOW = {
  'index.html': 'home page keeps one headline (§1, home page)',
  'migrations/': 'each close-up’s journey name is its content title (§1); the globe page hides its h1',
  'our-philosophy/': 'founder’s verbatim essay; title is content (her call, flagged 14 Dec)',
  'resources/': 'Counsel/Marketing controlling text; flagged to its owner 14 Dec',
  'hello/': 'held birthday page (noindex), not in the site',
  'keeper/': 'sign-in form page: title and one short line (§2.5)',
  'sign-in/': 'sign-in form page: title and one short line (§2.5)',
  'pricing/thank-you/': 'short feedback after an action (§1 exception)',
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
  'silly-gilly/': 'stage page: 116–354 px of stage frame before the first piece (needs a look)',
};


// Runs in the page. Start = the bottom of the visible h1 (or, when the h1 is visually hidden, of the site header).
// First choice = the first card/section/form/list item/details, or the first link/button/field, after the start;
// on an article page, the article's first block after its h1.
// Anything visible between the two (text, a heading, an empty spacer) is reported, except a §2.5 notice class.
const NOTICE = ['ask-note', 'form-line', 'notice', 'wl-msg', 'test', 'skip', 'ffcf-skip'];   // §2.5 form line and notices
function MEASURE(NOTICE_) {
  if (!document.querySelector('main form, form')) NOTICE_ = ['skip', 'ffcf-skip'];   // §2.5: the form line/notice exemption is for form pages only (06 L-ch-b)
  const vis = el => { const s = getComputedStyle(el), b = el.getBoundingClientRect();
    return s.display !== 'none' && s.visibility !== 'hidden' && b.width > 2 && b.height > 2 && !el.closest('[hidden],[aria-hidden="true"]'); };
  const zoomOf = el => { let z = 1; for (let e = el; e; e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom || 1) || 1; return z; };
  const lede = [...document.querySelectorAll('.lede,.sh-lede,.hero,.subtitle,.intro')].filter(vis)
    .map(e => (e.textContent || '').trim().slice(0, 60));
  const h1 = document.querySelector('main h1') || document.querySelector('h1');
  const out = { lede, h1: h1 ? (h1.textContent || '').trim().slice(0, 50) : null, shown: !!(h1 && vis(h1)),
                px: 0, gap: 0, choice: '', between: [], bigHead: '' };
  if (h1) out.px = parseFloat(getComputedStyle(h1).fontSize) * zoomOf(h1);
  let startEl = out.shown ? h1 : (document.querySelector('body > header, header.top, .top, header') || null);
  const all = [...document.body.querySelectorAll('*')];
  let i0 = startEl ? all.indexOf(startEl) : 0;
  const startBottom = startEl ? startEl.getBoundingClientRect().bottom : 0;
  const CHOICE = 'section,article,li,form,details,fieldset,.plan,.card,.box,a[href],button,input,select,textarea,summary,canvas,svg,img,video,iframe';
  let choice = null;
  for (let i = i0 + 1; i < all.length; i++) {
    const e = all[i];
    if (startEl && (startEl.contains(e) || e.contains(startEl))) continue;
    if (!vis(e) || e.matches('script,style')) continue;
    if (e.getBoundingClientRect().top < startBottom - 1) continue;
    if (e.matches(CHOICE)) { choice = e; break; }
    // On an article page (a Help answer, a story) the article's own text is the content.
    if (startEl && e.parentElement && e.parentElement.matches('article') && e.parentElement.contains(startEl)) { choice = e; break; }
  }
  if (!choice) return out;
  const cb = choice.getBoundingClientRect();
  let from = startBottom;   // a §2.5 form line or notice may sit between: measure from below it
  for (const n of document.querySelectorAll(NOTICE_.map(c => '.' + c).join(','))) {
    const b = n.getBoundingClientRect();
    if (vis(n) && b.top >= startBottom - 1 && b.bottom <= cb.top + 1) from = Math.max(from, b.bottom);
  }
  out.gap = Math.round(cb.top - from);
  out.choice = choice.tagName.toLowerCase() + (choice.className && typeof choice.className === 'string' ? '.' + choice.className.split(' ')[0] : '');
  const ic = all.indexOf(choice);
  for (let i = i0 + 1; i < ic; i++) {
    const e = all[i];
    if ((startEl && (startEl.contains(e) || e.contains(startEl))) || e.contains(choice) || !vis(e)) continue;
    if (e.matches('script,style,br') || e.closest('header,nav,.ph,.sub,.top')) continue;
    if (NOTICE_.some(c => e.classList.contains(c)) || e.closest(NOTICE_.map(c => '.' + c).join(','))) continue;
    const b = e.getBoundingClientRect();
    if (b.top < startBottom - 1 || b.top >= cb.top) continue;
    const own = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (/^H[2-6]$/.test(e.tagName) && parseFloat(getComputedStyle(e).fontSize) * zoomOf(e) > 20.5)
      out.bigHead = out.bigHead || e.tagName.toLowerCase() + ' ' + Math.round(parseFloat(getComputedStyle(e).fontSize) * zoomOf(e)) + ' px';
    if (own) out.between.push(e.tagName.toLowerCase() + ' "' + e.textContent.trim().slice(0, 50) + '"');
    else if (b.height > 8 && !e.children.length) out.between.push(e.tagName.toLowerCase() + ' spacer ' + Math.round(b.height) + ' px');
  }
  return out;
}

// --selftest: copies of /pricing/ with the patterns Halley named (06 F-ch-a). Each must FAIL; the baseline must pass.
const ROW = /<div class="ph"><h1>[^<]*<\/h1><\/div>/;
const MUTATIONS = {
  'baseline': h => h,
  'note-under-row': h => h.replace(ROW, m => m + '<p class="note" style="margin:0">During this family preview there is nothing to pay. Here is what each choice below means for you and your family.</p>'),
  'hidden-h1-big-h2-lede': h => h.replace(ROW, '<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Prices</h1><h2 style="font-size:48px;margin:0">Your family archive is yours to enjoy.</h2><p class="lede">There is nothing to pay.</p>'),
  'hidden-h1-big-h2-plain': h => h.replace(ROW, '<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Prices</h1><h2 style="font-size:48px;margin:0">Your family archive is yours to enjoy.</h2>'),
  'spacer': h => h.replace(ROW, m => m + '<div style="height:120px"></div>'),
  'big-h1': h => h.replace(ROW, '<h1 style="font-size:36px">Family &amp; Friends</h1>'),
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
  const SELF = process.argv.includes('--selftest');
  const only = process.argv.slice(2).filter(a => a !== '--selftest');
  let list = SELF ? Object.keys(MUTATIONS) : pages();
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
      if (SELF && u.pathname.startsWith('/__mut/')) {
        const k = u.pathname.slice(7).replace(/\/$/, '');
        const base = fs.readFileSync(path.join(ROOT, 'pricing/index.html'), 'utf8');
        return r.fulfill({ status: 200, contentType: 'text/html', body: MUTATIONS[k](base) });
      }
      let f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (f.endsWith('/')) f += 'index.html';
      if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
      r.fulfill({ path: f });
    });
    const pg = await ctx.newPage();
    for (const rel of list) {
      const url = SELF ? 'http://ff.test/__mut/' + rel + '/' : 'http://ff.test/' + rel.replace(/index\.html$/, '');
      await pg.goto(url, { waitUntil: 'load' }).catch(() => {});
      await pg.waitForTimeout(150);
      const r = await pg.evaluate(MEASURE, NOTICE);
      const allow = SELF ? null : Object.keys(ALLOW).find(k => rel === k || rel.startsWith(k));
      const f = [];
      if (r.lede.length) f.push('L1 lede/hero: "' + r.lede[0] + '"');
      if (!r.h1) f.push('L2 no h1');
      if (r.h1 && r.shown && r.px > (big ? 25.5 : 20.5)) f.push('L3 h1 ' + Math.round(r.px) + ' px');
      if (r.bigHead) f.push('L3 heading ' + r.bigHead + ' before the first choice');
      if (r.between.length) f.push('L5 between the row and the first choice: ' + r.between[0]);
      if (r.gap > (big ? 40 : 32)) f.push('L4 ' + r.gap + ' px before the first choice (' + r.choice + ')');
      const tag = (big ? 'big ' : '') + w;
      const owed = SELF ? null : Object.keys(OWED).find(k => rel.startsWith(k));
      if (SELF) { const want = rel !== 'baseline'; const got = f.length > 0;
        if (want !== got) fails++;
        console.log(want === got ? 'ok     ' : 'WRONG  ', tag, rel, want ? '(must fail)' : '(must pass)', '|', f.join('; ') || 'passes'); continue; }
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
