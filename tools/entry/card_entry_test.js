// Run: OUT=/tmp/ce/ FF_ARCHIVES=<folder holding the three archive checkouts> node tools/entry/card_entry_test.js
// Card entry tests (dev, fictional fixtures where accounts are involved). Serves the brand checkout + sibling archives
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
async function wheelState(page) {
  await page.waitForFunction(() => typeof state !== 'undefined' && document.querySelector('#fan-svg path'), null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  return page.evaluate(() => {
    const p = document.querySelector('#ffx .ffx-card'), bar = document.querySelector('#ffx .ffx-bar');
    return { path: decodeURIComponent(location.pathname + location.search), multi: [...state.multiFilter].sort(), root: state.rootAhn, home: WHEEL_HOME,
      pill: p ? { hidden: !p.offsetParent, text: bar.innerText.replace(/\s+/g, ' ').trim() } : null };
  });
}
(async () => {
  const browser = await chromium.launch();
  let ctx = await ctxFor(browser), page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  // R0 /hiam-berg (Hiam & Berg postcard QR) -> the Hiam + Berg side view (?share=hiam,berg), not the main Wheel with slices lit (Halley 19 Dec)
  await page.goto('https://fourfrogs.family/hiam-berg');
  await page.waitForFunction(() => document.querySelector('#fan-svg path'), null, { timeout: 20000 }); await page.waitForTimeout(1200);
  let fan = await page.evaluate(() => ({ path: decodeURIComponent(location.pathname + location.search), t: document.querySelector('#fan-svg').textContent }));
  rec('R0 /hiam-berg opens the Hiam + Berg side view', fan.path === '/georgeson-hiam/wheel.html?share=hiam,berg' && /Thomas\s*(Duane)?\s*Hiam/.test(fan.t) && /(Peggy|Margaret\s*Ann)\s*Berg/.test(fan.t) && !/Donald Dean\s*Georgeson/.test(fan.t), fan.path);
  await page.screenshot({ path: (process.env.OUT || '/tmp/ce/') + 'shots/hiam-berg-1280.png' });
  // R0p the postcard QR on a phone opens the side view on its full depth (not the 4-ring phone default)
  { const c2 = await ctxFor(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); const p2 = await c2.newPage();
    await p2.goto('https://fourfrogs.family/hiam-berg'); await wheelState(p2);
    const rings = await p2.evaluate(() => shownGen());
    rec('R0p /hiam-berg on a 390 px phone opens at least 5 rings', rings >= 5, 'rings=' + rings); await c2.close(); }
  // R1 /georgeson-rosenow -> the Georgeson + Rosenow side view
  await page.goto('https://fourfrogs.family/georgeson-rosenow');
  await page.waitForFunction(() => document.querySelector('#fan-svg path'), null, { timeout: 20000 }); await page.waitForTimeout(1200);
  fan = await page.evaluate(() => ({ path: decodeURIComponent(location.pathname + location.search), t: document.querySelector('#fan-svg').textContent }));
  rec('R1 /georgeson-rosenow opens the Georgeson + Rosenow side view', fan.path === '/georgeson-hiam/wheel.html?share=georgeson,rosenow' && /Donald Dean\s*Georgeson/.test(fan.t) && !/Thomas\s*(Duane)?\s*Hiam/.test(fan.t), fan.path);
  // R1b, R1c the two sides of Clint's archive (Halley, 25 Dec 2026), on a computer and a phone
  for (const [id, route, share, yes, no] of [['R1b', 'harris-lunsford', 'harris,lunsford', /Lunsford/, /Ledford|Gibson/], ['R1c', 'ledford-gibson', 'ledford,gibson', /Gibson/, /Lunsford|Harris/]]) {
    for (const [w, h] of [[1280, 860], [390, 844]]) {
      const c3 = await ctxFor(browser, { viewport: { width: w, height: h } }), p3 = await c3.newPage();
      await p3.goto('https://fourfrogs.family/' + route); await wheelState(p3);
      const v = await p3.evaluate(() => ({ path: decodeURIComponent(location.pathname + location.search), t: document.querySelector('#fan-svg').textContent, rings: shownGen(), title: document.title }));
      rec(id + ' /' + route + ' at ' + w + ' px opens that side only', v.path === '/harris-ledford-archive/wheel.html?share=' + share && yes.test(v.t) && !no.test(v.t) && v.rings >= 5, v.title + ', rings=' + v.rings);
      await c3.close();
    }
  }
  await page.evaluate(() => { try { sessionStorage.clear(); } catch (e) {} });
  // R2/R3 a family address on the main Wheel: Show all four, then back (/hiam = Hiam alone)
  await page.goto('https://fourfrogs.family/hiam'); let s = await wheelState(page);
  rec('R2a /hiam opens Halley Wheel on Hiam', s.path === '/georgeson-hiam/wheel.html?branch=hiam' && s.pill && !s.pill.hidden && /Hiam/.test(s.pill.text) && /Show all four branches/.test(s.pill.text), JSON.stringify(s));
  await page.screenshot({ path: (process.env.OUT || '/tmp/ce/') + 'shots/hiam-1280.png' });
  await page.click('#ffx .ffx-card'); await page.waitForTimeout(600); s = await wheelState(page);
  rec('R2 Show all four branches shows the whole Wheel', s.multi.length === 0 && s.root === s.home && /Everyone/.test(s.pill.text) && /Back to Hiam/.test(s.pill.text), JSON.stringify(s));
  await page.click('#ffx .ffx-card'); await page.waitForTimeout(600); s = await wheelState(page);
  rec('R3 Back to the starting family', /Show all four/.test(s.pill.text) && /Hiam/.test(s.pill.text), JSON.stringify(s));
  // R4 focus carries across pages (StoryMap reads the visit copy)
  const fl = await page.evaluate(() => sessionStorage.getItem('ff-visit:ff-family-lines:/georgeson-hiam/'));
  await page.goto('https://fourfrogs.family/georgeson-hiam/calendar.html'); await page.waitForTimeout(1500);
  const calB = await page.evaluate(() => window.FFLines ? FFLines.branches() : null);
  rec('R4 focus carries to other pages this visit', calB && calB.sort().join() === 'hiam', 'visit=' + fl + ' calendar FFLines=' + JSON.stringify(calB));
  // R5 second scan overrides: /berg/ is Berg alone
  await page.goto('https://fourfrogs.family/berg/'); s = await wheelState(page);
  rec('R5 second scan (/berg/) opens Berg alone', s.path === '/georgeson-hiam/wheel.html?branch=berg' && s.pill && /Berg/.test(s.pill.text) && !/Hiam/.test(s.pill.text), JSON.stringify(s));
  // R6 /clint -> Clint's full Wheel, no pill
  await page.goto('https://fourfrogs.family/clint'); s = await wheelState(page);
  rec('R6 /clint opens Clint full Wheel', s.path === '/harris-ledford-archive/wheel.html' && s.multi.length === 0 && s.root === s.home && !s.pill, JSON.stringify(s));
  // R7 any case
  for (const u of ['/HIAM-BERG', '/Hiam-Berg/', '/GeOrGeSoN-RoSeNoW', '/CLINT/', '/hiam-berg//']) {
    await page.goto('https://fourfrogs.family' + u);
    if (/hiam|georg/i.test(u)) { await page.waitForTimeout(1500); const pth = await page.evaluate(() => decodeURIComponent(location.pathname + location.search)); rec('R7 ' + u + ' (any case / extra slash)', pth === '/georgeson-hiam/wheel.html?share=' + (/hiam/i.test(u) ? 'hiam,berg' : 'georgeson,rosenow'), pth); continue; }
    s = await wheelState(page); const want = 'harris-ledford-archive/wheel.html';
    rec('R7 ' + u + ' (any case / extra slash)', s.path.includes(want), s.path);
  }
  // R8 line words via route hash
  for (const b of ['harris', 'ledford', 'lunsford', 'gibson']) {
    await page.goto('https://fourfrogs.family/clint/#' + b); s = await wheelState(page);
    const B = b[0].toUpperCase() + b.slice(1);
    const rootOk = await page.evaluate((B) => state.rootAhn === BRANCH_ROOT[B], B);
    rec('R8 /clint/#' + b + ' focuses ' + B + ', all four available', rootOk && /Show all four branches/.test(s.pill.text) && s.pill.text.includes(B), JSON.stringify(s));
  }
  await page.goto('https://fourfrogs.family/georgeson/#all'); s = await wheelState(page);
  rec('R9 /georgeson/#all (word Halley) opens all four', s.multi.length === 0 && s.root === s.home && !s.pill, JSON.stringify(s));
  // R10 unknown route stays a friendly 404 with demo path, no family names
  const resp = await page.goto('https://fourfrogs.family/hiamx'); await page.waitForTimeout(400);
  const t404 = await page.evaluate(() => document.body.innerText);
  rec('R10 unknown address: 404 + demo path, no family names', resp.status() === 404 && /example family/.test(t404) && !/hiam|georgeson|harris|ledford|clint/i.test(t404), t404.replace(/\s+/g, ' '));
  rec('R0 no page errors so far', errs.length === 0, errs.slice(0, 3).join(' | '));
  await ctx.close();

  // P1 saved preference survives a scan (visit only)
  ctx = await ctxFor(browser); page = await ctx.newPage();
  await page.goto('https://fourfrogs.family/georgeson-hiam/wheel.html'); await wheelState(page);
  await page.evaluate(() => localStorage.setItem('ff-explore:/georgeson-hiam/', JSON.stringify({ b: 'rosenow' })));
  await page.goto('https://fourfrogs.family/hiam/'); s = await wheelState(page);
  const ls1 = await page.evaluate(() => localStorage.getItem('ff-explore:/georgeson-hiam/'));
  await page.click('#ffx .ffx-card'); await page.waitForTimeout(500);
  const ls2 = await page.evaluate(() => localStorage.getItem('ff-explore:/georgeson-hiam/'));
  rec('P1 scan overrides the saved view for this visit', /branch=hiam/.test(s.path) && /Hiam/.test(s.pill.text), JSON.stringify(s.multi));
  rec('P2 saved view untouched while browsing the card visit', JSON.parse(ls1).b === 'rosenow' && JSON.parse(ls2).b === 'rosenow', ls1 + ' / ' + ls2);
  const p2 = await ctx.newPage();   // a new tab = a new visit
  await p2.goto('https://fourfrogs.family/georgeson-hiam/wheel.html'); const s2 = await wheelState(p2);
  const rosenowRoot = await p2.evaluate(() => state.rootAhn === BRANCH_ROOT.Rosenow);
  rec('P3 next visit comes back to the saved view, no card pill', rosenowRoot && !s2.pill, JSON.stringify(s2));
  await ctx.close();

  // K1 keyboard + phone sizes
  for (const vp of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
    ctx = await ctxFor(browser, { viewport: vp, hasTouch: true, isMobile: true }); page = await ctx.newPage();
    await page.goto('https://fourfrogs.family/hiam'); s = await wheelState(page);
    const box = await page.evaluate(() => { const b = document.querySelector('#ffx').getBoundingClientRect(), btn = document.querySelector('#ffx .ffx-card').getBoundingClientRect(); return { l: btn.left, r: btn.right, w: innerWidth, bh: btn.height, bw: btn.width, sw: document.documentElement.scrollWidth }; });
    rec('K1 pill fits at ' + vp.width + ' px, button ≥ 24 px target', box.l >= 0 && box.r <= box.w && box.bh >= 24 && box.sw <= box.w, JSON.stringify(box));
    await page.screenshot({ path: (process.env.OUT || '/tmp/ce/') + `shots/hiam-${vp.width}.png` });
    await page.focus('#ffx .ffx-card'); await page.keyboard.press('Enter'); await page.waitForTimeout(500); s = await wheelState(page);
    rec('K2 keyboard Enter on the control at ' + vp.width, s.multi.length === 0 && /Back to/.test(s.pill.text), s.pill.text);
    await ctx.close();
  }
  // L1 list view carries the same control
  ctx = await ctxFor(browser); page = await ctx.newPage();
  await page.goto('https://fourfrogs.family/hiam'); await wheelState(page);
  const lb = await page.$('text=Show as a list'); if (lb) { await lb.click(); await page.waitForTimeout(600); }
  const inList = await page.evaluate(() => { const tl = document.getElementById('tree-list'); const c = document.querySelector('#ffx .ffx-card'); return (tl && tl.offsetParent ? 'list shown; ' : 'list hidden; ') + (c && c.offsetParent ? c.innerText : 'no control'); });
  await page.screenshot({ path: (process.env.OUT || '/tmp/ce/') + 'shots/hiam-list-1280.png' });
  rec('L1 the list view has the same control', /list shown/.test(inList) && /Show all four/.test(inList), inList);
  // S1 signed out: Sign in link returns to the card route
  const si = await page.evaluate(() => (document.querySelector('#ffx .ffx-si') || null) && document.querySelector('#ffx .ffx-si').getAttribute('href'));
  rec('S1 signed out: Sign in returns to this card', si === '/sign-in/?next=%2Fhiam%2F', si);
  await ctx.close();

  // C1 homepage family words (case-insensitive, sealed)
  ctx = await ctxFor(browser); page = await ctx.newPage();
  const words = { 'Hiam': '/hiam/', 'BERG': '/berg/', 'georgeson': '/georgeson/', 'Rosenow': '/rosenow/', 'halley': '/georgeson/#all', 'Clint': '/clint/', 'harris': '/clint/#harris', 'LEDFORD': '/clint/#ledford', 'Lunsford': '/clint/#lunsford', 'gibson': '/clint/#gibson' };
  for (const [w, want] of Object.entries(words)) {
    await page.goto('https://fourfrogs.family/'); await page.fill('#cw-word', w);
    await page.evaluate(() => { const o = location.assign.bind(location); window.__went = null; });
    const nav = page.waitForURL(/wheel\.html/, { timeout: 20000 }).catch(() => null);
    await page.click('#cw-go'); await nav;
    const went = await page.evaluate(() => sessionStorage.getItem('ff-entry:/georgeson-hiam/') || sessionStorage.getItem('ff-entry:/harris-ledford-archive/'));
    const route = went ? JSON.parse(went).route : null;
    rec('C1 word "' + w + '" -> ' + want, route === want, 'entry route seen by the Wheel: ' + route);
    await page.evaluate(() => sessionStorage.clear());
  }
  await page.goto('https://fourfrogs.family/'); await page.fill('#cw-word', 'Smith'); await page.click('#cw-go'); await page.waitForTimeout(1500);
  const miss = await page.evaluate(() => document.getElementById('cw-msg').innerText);
  rec('C2 unknown word: same message + demo path, no names', /didn.t match/.test(miss) && /example family/.test(miss) && !/hiam|harris/i.test(miss), miss);
  const src = fs.readFileSync(BR + '/assets/codeword/codewords.js', 'utf8').toLowerCase();
  rec('C3 published file names no family word', !/hiam|berg|georgeson|rosenow|halley|clint|harris|ledford|lunsford|gibson/.test(src.split('*/')[1]));
  await ctx.close();
  await browser.close();
  fs.writeFileSync((process.env.OUT || '/tmp/ce/') + 'results.json', JSON.stringify(results, null, 1));
  console.log(results.filter((r) => r.ok).length + '/' + results.length + ' PASS');
})();
