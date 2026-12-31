/* "Back to the family site" in the main site's header (Council 2-4, 31 Dec 2026). Not served (tools/).
     NODE_PATH=$(npm root -g) FF_ARCHIVES=/home/user node tools/family_return_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./add/harness'), si = process.argv.indexOf('--shots'), SH = si > 0 ? process.argv[si + 1] : '';
const O = 'https://fourfrogs.family', bad = [], jobs = [], place = {}; let n = 0;
const FROM = [['georgeson-hiam', 'mysteries.html?open=amelia-potato-race'], ['georgeson-hiam', 'discoveries.html?view=papers&paper=22'], ['georgeson-hiam', 'across.html?j=ZBYT-M01'], ['harris-ledford-archive', 'wheel.html']];
const PATHS = [['/pricing/'], ['/faq/', '/pricing/', '/privacy/'], ['/your-family/'], ['/family-and-friends/'], ['/sign-in/', '/create-account/'], ['/faq/', '#hash', '/about/']];
for (const f of FROM) for (const p of PATHS) for (const api of [1, 0]) jobs.push(['go', f, p, 1440, api]);
for (const w of [1440, 1200, 1000, 800, 390, 320]) for (const g of [0, 1]) for (const u of ['/', '/faq/', '/sign-in/', '/create-account/', '/404.html', '/join/', '/add/', '/app/']) jobs.push(['fit', u, w, g]);
for (const w of [1280, 390]) jobs.push(['cal', w]);   // Calendar day > Add an event > Help > back to Add, whose own way back is still that day
for (const v of [0, 1]) jobs.push(['acct', v]);   // signed in: My account hands the way back on; signing out there forgets it
jobs.push(['fresh'], ['mv'], ['evil'], ['typed']);
const hop = (page, u) => Promise.all([page.waitForURL(x => x.pathname === new URL(u, O).pathname), page.evaluate(u => { const a = document.createElement('a'); a.href = u; document.body.append(a); a.click(); }, u)]).then(() => page.waitForLoadState('load')).then(() => page.waitForTimeout(250));
const btn = page => page.locator('.ffh-from');
(async () => { const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); await Promise.all([...Array(7)].map(async () => { while (jobs.length) {
  const j = jobs.shift(), L = JSON.stringify(j); n++; const { ctx, page } = await H.open(b, { target: 'mock', persona: j[0] === 'acct' ? 'fern' : null, viewport: { width: j[0] === 'fit' ? j[2] : 1440, height: 800 } });
  try {
    if (j[0] === 'go') { const [, [a, f], p, , api] = j; if (!api) await page.addInitScript(() => { Object.defineProperty(window, 'navigation', { value: undefined }); });
      await page.goto(`${O}/${a}/${f}`, { waitUntil: 'load' }); await page.waitForTimeout(900); const was = page.url(), h2 = await page.evaluate(() => [document.title, history.length]);
      for (const u of p) { if (u === '#hash') { await page.evaluate(() => { location.hash = 'main'; }); continue; } await hop(page, u); if (!await btn(page).count()) bad.push(L + ' no button on ' + u); }
      await btn(page).click({ timeout: 4000 }); await page.waitForURL(x => x.pathname.startsWith('/' + a + '/')); await page.waitForTimeout(900); const now = await page.evaluate(() => [document.title, history.length]);
      if (page.url() !== was || now[0] !== h2[0]) bad.push(L + ' came back to ' + page.url());
    } else if (j[0] === 'fit') { const [, u, w, g] = j; if (g) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
      const ctl = () => page.evaluate(() => [...document.querySelectorAll('.ffh .ffh-in,.ffh .ffh-menu,.ffh > a[href="/faq/"],.ffh > button[data-ffh]')].filter(e => e.getClientRects().length).map(e => [(e.getAttribute('href') || e.dataset.ffh || e.className), Math.round(e.getBoundingClientRect().right)]));
      await page.goto(O + u, { waitUntil: 'load' }); const c0 = await ctl(); await page.goto(O + '/harris-ledford-archive/wheel.html', { waitUntil: 'domcontentloaded' }); await hop(page, u);
      const m = await page.evaluate(() => { const h = document.getElementById('ffh'), k = [...h.querySelectorAll(':scope > a,:scope > button,li a,li button')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map(e => e.getBoundingClientRect()).sort((x, y) => x.left - y.left); return { h: h.getBoundingClientRect().height, over: document.documentElement.scrollWidth - document.documentElement.clientWidth, out: k.filter(r => r.right > document.documentElement.clientWidth + .5 || r.left < 0).length, hit: k.filter((r, i) => i && r.left < k[i - 1].right - .5).length, at: h.querySelector('.ffh-from') ? ['left', 'right', 'top', 'bottom'].map(k => Math.round(h.querySelector('.ffh-from').getBoundingClientRect()[k])).join() : '-', small: h.querySelector('.ffh-from') ? h.querySelector('.ffh-from').getBoundingClientRect().height < 44 : 'none' }; });
      const pk = w; if (m.at !== (place[pk] = place[pk] || m.at))   // one place and size per width, normal and Bigger text alike
        bad.push(L + ' button at ' + m.at + ', other pages ' + place[pk]);
      if (m.h > 60 || m.over > 0 || m.out || m.hit || m.small || (await ctl()).some(([k, v]) => { const o = c0.find(x => x[0] === k); return o && o[1] !== v; })) bad.push(L + ' ' + JSON.stringify(m) + ' ' + JSON.stringify(c0) + ' > ' + JSON.stringify(await ctl()));
      if (SH && u !== '/') await page.screenshot({ path: `${SH}/from-${u.replace(/\W/g, '')}-${w}-${g}.png`, clip: { x: 0, y: 0, width: w, height: 70 } });
    } else if (j[0] === 'cal') { await page.goto(O + '/georgeson-hiam/calendar.html?d=12-30', { waitUntil: 'load' }); await page.waitForTimeout(900);
      await page.locator('#calendar-add-date').click(); await page.waitForURL(x => x.pathname.endsWith('/add.html')); await page.waitForTimeout(1500); const was = page.url(), fam = () => page.evaluate(() => (document.querySelector('.backfam') || {}).href || 'none'), f0 = await fam();
      await hop(page, '/faq/'); await btn(page).click({ timeout: 4000 }); await page.waitForURL(x => x.pathname.startsWith('/georgeson-hiam/')); await page.waitForTimeout(1500);
      if (page.url() !== was || !/calendar\.html\?d=12-30/.test(f0) || await fam() !== f0) bad.push(L + ' came back to ' + page.url() + ', whose own way back is ' + await fam() + ' (was ' + f0 + ')');
    } else if (j[0] === 'acct') { await page.goto(O + '/georgeson-hiam/wheel.html', { waitUntil: 'load' }); const was = page.url(); await hop(page, '/faq/'); await hop(page, '/account/'); await page.waitForTimeout(1200);
      if (j[1]) { await page.evaluate(() => sessionStorage.setItem('ff-from-go', '/')); await page.evaluate(() => document.getElementById('signOut').click()); await page.waitForURL(x => x.pathname !== '/account/'); await page.waitForTimeout(800);
        if (await btn(page).count() || await page.evaluate(() => sessionStorage.getItem('ff-from'))) bad.push(L + ' the way back outlives signing out'); }
      else { await hop(page, '/faq/'); if (!await btn(page).count()) bad.push(L + ' no button after My account'); else { await btn(page).click(); await page.waitForTimeout(1200); if (page.url() !== was) bad.push(L + ' came back to ' + page.url()); } }
    } else if (j[0] === 'fresh') { await page.goto(O + '/pricing/'); await hop(page, '/faq/'); if (await btn(page).count()) bad.push('fresh visit shows the button'); }
    else if (j[0] === 'mv') { await page.goto(O + '/mustermann-vandersample/wheel.html'); await hop(page, '/pricing/'); if (await btn(page).count()) bad.push('example archive shows the button'); }
    else if (j[0] === 'evil') { await page.goto(O + '/pricing/'); await page.evaluate(() => sessionStorage.setItem('ff-from', '//evil.test/georgeson-hiam/')); await hop(page, '/faq/'); if (await btn(page).count()) bad.push('outside address accepted'); }
    else { await page.goto(O + '/georgeson-hiam/wheel.html', { waitUntil: 'domcontentloaded' }); await hop(page, '/faq/'); await page.goto(O + '/pricing/'); if (await btn(page).count()) bad.push('a typed address still shows the button'); }
  } catch (e) { bad.push(L + ' ERR ' + e.message.split('\n')[0]); } finally { await ctx.close(); }
} })); await b.close(); console.log(bad.length ? 'FAIL ' + bad.length + '\n' + bad.join('\n') : n + ' checks, all passed'); process.exit(bad.length ? 1 : 0); })();
