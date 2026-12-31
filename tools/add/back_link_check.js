/* "Back to the ... family" on an archive's Add something page never leads to an Add page (30 Dec 2026). Signed out; nothing is sent.
     node tools/add/back_link_check.js            this checkout and its sibling archive checkouts
     node tools/add/back_link_check.js --live     the published site */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const LIVE = process.argv.includes('--live'), B = 'https://fourfrogs.family', ROOT = path.resolve(__dirname, '../..'), UP = path.dirname(ROOT);
const ARCH = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'];
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml' };
const serve = async route => { const u = new URL(route.request().url()); if (u.origin !== B) return route.abort();
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ARCH.includes(p.split('/')[1]) ? UP : ROOT, p); if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ body: fs.readFileSync(f), contentType: TYPE[f.split('.').pop()] || 'application/octet-stream' }); };
(async () => {
  const b = await chromium.launch(LIVE && process.env.HTTPS_PROXY ? { proxy: { server: process.env.HTTPS_PROXY } } : {}); let bad = 0;
  const run = async (name, a, vp, start, open, want) => {
    const c = await b.newContext({ viewport: vp, ignoreHTTPSErrors: LIVE }), p = await c.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    if (!LIVE) await c.route('**/*', serve);
    const base = `${B}/${a}/`; let got = '';
    try {
      await p.goto(base + start, { waitUntil: 'domcontentloaded' });
      if (typeof open === 'string' && open.startsWith('go:')) await p.goto(base + open.slice(3), { referer: base + start, waitUntil: 'domcontentloaded' });
      else { const l = p.locator(open).first(); await l.waitFor({ timeout: 15000 }); await l.click(); }
      const back = p.locator('a.backfam').first(); await back.waitFor({ timeout: 15000 });
      if (!/^Back to the /.test(await back.textContent())) errs.push('label');
      await back.click(); await p.waitForURL(u => !/\/add(-date)?\.html/.test(u.pathname), { timeout: 8000 }).catch(() => {});
      got = decodeURIComponent(p.url().replace(base, ''));
    } catch (e) { got = 'ERROR ' + e.message.split('\n')[0]; }
    const ok = want.test(got) && !errs.length; if (!ok) bad++;
    console.log((ok ? 'ok   ' : 'FAIL ') + `${a} ${vp.width} · ${name} -> ${got || 'home'}` + (errs.length ? ' ' + errs.join('; ') : '')); await c.close();
  };
  const jobs = [], HOME = /^(index\.html)?$/;
  for (const a of ARCH.slice(0, 2)) for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) jobs.push(
    ['Calendar, add an event', a, vp, 'calendar.html?d=12-31', '#calendar-add-date', /^calendar\.html\?d=12-31#calendar-add-date$/],
    ['Home, add an event', a, vp, '', 'a[href="add-date.html"]:visible', HOME],
    ['old address, no day', a, vp, 'calendar.html', 'go:add-date.html?from=calendar-day', HOME],
    ['bad day in the address', a, vp, 'calendar.html', 'go:add-date.html?from=calendar-day&month=99&day=1.5', HOME],
    ['Add opened from Add', a, vp, 'add.html', 'go:add.html', HOME],
    ['Wheel, add something', a, vp, 'wheel.html', 'go:add.html', /^wheel\.html$/],
    ['Mysteries, add something', a, vp, 'mysteries.html?open=x', 'go:add.html', /^mysteries\.html\?open=/],
    // the older share page forwards to add.html (archives' tools/share_to_add_31dec.py) and never sends anyone back to itself
    ['Wheel, older share page', a, vp, 'wheel.html', 'go:share.html?kind=photo', /^wheel\.html$/],
    ['Home, older share page', a, vp, '', 'a[href="share.html"]:visible', HOME],
    ['older share page, typed', a, vp, 'add.html', 'go:share.html', HOME]);
  for (const [a, k] of [[ARCH[0], 'hiam,berg'], [ARCH[1], 'harris,ledford']]) for (const vp of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) jobs.push(
    ['share link, Calendar', a, vp, 'calendar.html?d=12-31&share=' + k, '#calendar-add-date', new RegExp('^calendar\\.html\\?d=12-31&share=' + k + '#calendar-add-date$')],
    ['share link, Home', a, vp, 'index.html?share=' + k, 'a[href*="add-date.html"]:visible', new RegExp('^(index\\.html)?\\?share=' + k + '$')],
    ['share link, Wheel', a, vp, 'wheel.html?share=' + k, 'go:add.html', new RegExp('^wheel\\.html\\?share=' + k + '$')]);
  await Promise.all(Array.from({ length: 6 }, async () => { while (jobs.length) await run(...jobs.shift()); }));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
