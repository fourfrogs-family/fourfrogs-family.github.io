/* Back from a search result shows the results again (Council, 31 Dec 2026). Not served (tools/).
     NODE_PATH=$(npm root -g) FF_ARCHIVES=/home/user node tools/search_back_check.js */
const { chromium } = require('playwright'), H = require('./add/harness');
const jobs = [], bad = []; let n = 0;
for (const [a, q] of [['georgeson-hiam', 'berg'], ['harris-ledford-archive', 'harris'], ['mustermann-vandersample', 'otto']]) for (const w of [1440, 390, 320]) for (const f of ['index.html', 'wheel.html', 'storymap.html', 'discoveries.html?view=stories', 'calendar.html']) jobs.push([a, q, w, f]);
(async () => {
  const b = await chromium.launch();
  await Promise.all([...Array(6)].map(async () => { while (jobs.length) {
    const [a, q, w, f] = jobs.shift(), L = [a, f, w].join(' '), { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: w, height: 800 } }); n++;
    const see = () => page.evaluate(() => { const o = document.getElementById('ffq-out'), e = document.activeElement; return { open: !!o && !o.hidden && o.getClientRects().length > 0, q: (document.getElementById('ffq-in') || {}).value, links: o ? o.querySelectorAll('a').length : 0, on: o && o.contains(e) ? e.textContent.slice(0, 60) : '', seen: o && o.contains(e) ? e.getBoundingClientRect().top < innerHeight && e.getBoundingClientRect().bottom > 0 : false, url: location.href, title: document.title }; });
    try {
      await page.goto('https://fourfrogs.family/' + a + '/' + f, { waitUntil: 'load' }); await page.waitForSelector('.ffq', { state: 'attached' }); await page.waitForTimeout(500);
      await page.evaluate(() => FFSearch.open()); await page.fill('#ffq-in', q); await page.waitForSelector('#ffq-out a'); await page.waitForTimeout(250);
      if (await page.$('.ffq-all')) { await page.locator('.ffq-all').first().click(); await page.waitForTimeout(100); }
      const i = await page.evaluate(() => { const l = [...document.querySelectorAll('#ffq-out a')]; let i = l.findIndex((x, k) => k >= Math.min(7, l.length - 1) && !x.dataset.place); if (i < 0) i = l.findIndex(x => !x.dataset.place); l[i].scrollIntoView({ block: 'center' }); return i; });
      const was = await see(), name = await page.evaluate(i => document.querySelectorAll('#ffq-out a')[i].textContent.slice(0, 60), i);
      await page.locator('#ffq-out a').nth(i).click(); await page.waitForTimeout(1200); const mid = await see();
      if (mid.open) bad.push(L + ' results stayed open on the next page');
      await page.goBack({ waitUntil: 'load' }).catch(() => {}); await page.waitForTimeout(1500); const now = await see();
      if (a[0] === 'm') { if (now.open) bad.push(L + ' example archive should be unchanged'); }
      else if (!now.open || now.q !== was.q || now.links !== was.links || now.on !== name || !now.seen) bad.push(L + ' ' + JSON.stringify({ name, was: was.links, mid: mid.url, now }));
      if (now.url.includes('ffq') || new RegExp('\\b' + q + '\\b.*·', 'i').test(now.title)) bad.push(L + ' search words in the address or title');
      if (a[0] !== 'm') { await page.keyboard.press('Escape'); await page.waitForTimeout(100); if ((await see()).open) bad.push(L + ' Escape does not close'); await page.reload({ waitUntil: 'load' }); await page.waitForTimeout(700); if ((await see()).open) bad.push(L + ' opens again on reload'); }
    } catch (e) { bad.push(L + ' ERR ' + e.message.split('\n')[0]); } finally { await ctx.close(); }
  } }));
  await b.close(); console.log(bad.length ? 'FAIL\n' + bad.join('\n') : n + ' journeys, all passed'); process.exit(bad.length ? 1 : 0);
})();
