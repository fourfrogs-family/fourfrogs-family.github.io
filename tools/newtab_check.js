#!/usr/bin/env node
/* Regression check for Founder QC 21 Dec item 10: every link to another site opens in a new tab and says so.
   node tools/newtab_check.js [--selftest] [--base https://fourfrogs.family] [--brand-root <dir>] [page ...]
   Loads each page (default: the public pages and the three archives' main pages, plus a Gazette article with a Source link),
   waits for late content, and fails when an off-site link lacks target="_blank", rel="noopener noreferrer", or an
   "opens in a new tab" cue (visually hidden text or aria-label). --selftest checks the rule itself on a made-up page. */
'use strict';
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const SELF = args.includes('--selftest'); if (SELF) args.splice(args.indexOf('--selftest'), 1);
const BASE = opt('--base', 'https://fourfrogs.family').replace(/\/$/, '');
const ROOT = opt('--brand-root', path.join(__dirname, '..'));
const PAGES = args.length ? args : [
  '/', '/pricing/', '/help/', '/contact/', '/your-family/', '/privacy/', '/resources/',
  '/georgeson-hiam/', '/georgeson-hiam/discoveries.html?view=papers', '/georgeson-hiam/mysteries.html', '/georgeson-hiam/wheel.html',
  '/harris-ledford-archive/', '/harris-ledford-archive/discoveries.html?view=papers', '/harris-ledford-archive/mysteries.html', '/harris-ledford-archive/wheel.html',
  '/mustermann-vandersample/', '/mustermann-vandersample/discoveries.html?view=papers', '/mustermann-vandersample/wheel.html',
  '@source:/harris-ledford-archive/', '@source:/georgeson-hiam/'
];
function audit() {
  const bad = [];
  document.querySelectorAll('a[href]').forEach((a) => {
    let u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    if (!/^https?:$/.test(u.protocol) || u.host === location.host || a.hasAttribute('data-ff-same-tab') || a.hasAttribute('download')) return;
    if (/(^|\.)(stripe\.com|paypal\.com|paypal\.me)$/i.test(u.hostname)) {   // checkout and payment links stay in the same tab
      if (a.getAttribute('target') === '_blank') bad.push(u.host + u.pathname.slice(0, 40) + ' [checkout opens a new tab] "' + (a.textContent || '').trim().slice(0, 40) + '"');
      return;
    }
    const rel = (a.getAttribute('rel') || '').split(/\s+/);
    const cue = a.querySelector('.ff-nt-sr') || /new (tab|window)/i.test((a.getAttribute('aria-label') || '') + ' ' + a.textContent);
    const why = [];
    if (a.getAttribute('target') !== '_blank') why.push('no target');
    if (rel.indexOf('noopener') < 0 || rel.indexOf('noreferrer') < 0) why.push('rel');
    if (!cue) why.push('no cue');
    if (why.length) bad.push(u.host + u.pathname.slice(0, 40) + ' [' + why.join(', ') + '] "' + (a.textContent || '').trim().slice(0, 40) + '"');
  });
  return { bad, n: document.querySelectorAll('a[href]').length };
}
(async () => {
  const b = await chromium.launch(); let fails = 0;
  if (SELF) {
    const p = await b.newPage();
    await p.route('https://ff.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head></head><body><a id=x href="https://example.org/a">Out</a><a id=i href="/in">In</a><a id=m href="mailto:a@b.c">Mail</a><a id=s data-ff-same-tab href="https://pay.example/">Pay</a><a id=l aria-label="Logo" href="https://example.org/"><img alt=""></a><a id=p href="https://buy.stripe.com/x">Chip in</a><svg><image id=g href="/i.png"/></svg></body></html>' }));
    await p.goto('https://ff.test/');
    await p.addScriptTag({ content: fs.readFileSync(path.join(ROOT, 'assets/engine/ff-newtab-1.0.0.js'), 'utf8') });
    await p.evaluate(() => { const a = document.createElement('a'); a.id = 'late'; a.href = 'https://example.org/late'; a.textContent = 'Late'; document.body.appendChild(a); document.getElementById('g').setAttribute('href', 'https://example.org/i.png'); });
    await p.waitForTimeout(100);
    const r = await p.evaluate(() => ['x', 'i', 'm', 's', 'l', 'late', 'p', 'g'].map((id) => { const a = document.getElementById(id); return id + ':' + (a.target || '-') + ':' + (a.rel || '-') + ':' + (a.querySelector('.ff-nt-sr') ? 'sr' : '') + (a.querySelector('.ff-nt-i') ? 'i' : '') + ':' + (a.getAttribute('aria-label') || ''); }));
    const want = ['x:_blank:noopener noreferrer:sri:', 'i:-:-::', 'm:-:-::', 's:-:-::', 'l:_blank:noopener noreferrer::Logo (opens in a new tab)', 'late:_blank:noopener noreferrer:sri:', 'p:-:-::', 'g:-:-::'];
    r.forEach((x, i) => { const ok = x === want[i]; if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + x + (ok ? '' : '  want ' + want[i])); });
    await b.close(); process.exit(fails ? 1 : 0);
  }
  for (const pg of PAGES) {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    try {
      if (pg.startsWith('@source:')) {   // a Gazette article whose Source offers the original page (the d.sourceUrl renderers)
        const arch = pg.slice(8);
        await p.goto(BASE + arch + 'discoveries.html?view=papers', { waitUntil: 'load' }); await p.waitForTimeout(1500);
        const n = await p.evaluate(() => (window.DISCOVERY_PAPERS || []).findIndex((x) => /^https?:/.test(x.sourceUrl || '')));
        if (n < 0) { console.log('skip ' + pg + ' (no article with a source link)'); continue; }
        await p.goto(BASE + arch + 'discoveries.html?view=papers&paper=' + n, { waitUntil: 'load' }); await p.waitForTimeout(2500);
        await p.evaluate(() => { const s = document.getElementById('v-src-btn'); if (s && !s.hidden) s.click(); }); await p.waitForTimeout(500);
      } else { await p.goto(BASE + pg, { waitUntil: 'load' }); await p.waitForTimeout(2500); }
      const r = await p.evaluate(audit);
      if (r.bad.length) { fails++; console.log('FAIL ' + pg + ' (' + r.bad.length + ')'); r.bad.slice(0, 8).forEach((x) => console.log('     ' + x)); }
      else console.log('ok   ' + pg + ' (' + r.n + ' links)');
    } catch (e) { fails++; console.log('FAIL ' + pg + ' ' + e.message.split('\n')[0]); }
    await p.context().close();
  }
  await b.close(); process.exit(fails ? 1 : 0);
})();
