/* Prices live behind "Get one for your family" (founder, 1 Jan 2027). Not served (tools/).
   The footer and the archives' Site info panel never link to Prices, and the page behind their waitlist link does, on screen without opening anything.
     NODE_PATH=$(npm root -g) FF_ARCHIVES=/home/user node tools/footer_prices_check.js */
const { chromium } = require('playwright'), H = require('./add/harness'), O = 'https://fourfrogs.family', bad = []; let n = 0;
const PAGES = [['/georgeson-hiam/calendar.html', 'Get one for your family', '/family-and-friends/'], ['/harris-ledford-archive/calendar.html', 'Get one for your family', '/family-and-friends/'],
  ['/mustermann-vandersample/calendar.html', 'Join the waitlist', '/your-family/'], ['/faq/', 'Join the waitlist', '/your-family/'], ['/pricing/', 'Join the waitlist', '/your-family/'], ['/family-and-friends/', 'Join the waitlist', '/your-family/'], ['/your-family/', 'Join the waitlist', '/your-family/']];
(async () => { const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }), jobs = []; for (const p of PAGES) for (const w of [1440, 800, 390, 320]) for (const g of [0, 1]) jobs.push([...p, w, g]);
  await Promise.all([...Array(6)].map(async () => { while (jobs.length) { const [u, t, to, w, g] = jobs.shift(), L = [u, w, g ? 'Bigger' : ''].join(' '); n++;
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: w, height: 800 } });
    try { if (g) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1')); await page.goto(O + u, { waitUntil: 'load' }); await page.waitForSelector('.ffcf nav a', { state: 'attached' });
      const f = await page.evaluate(() => [...document.querySelectorAll('.ffcf nav a')].map(a => [a.textContent.trim(), new URL(a.href).pathname]));
      if (f.some(x => x[1].startsWith('/pricing/') || /price/i.test(x[0]))) bad.push(L + ' footer links to Prices');
      if (!f.some(x => x[0] === t && x[1] === to)) bad.push(L + ' footer has no "' + t + '"');
      await page.goto(O + to, { waitUntil: 'load' }); const a = page.locator('main a[href="/pricing/"]'); const r = await a.first().boundingBox();
      if (await a.count() !== 1 || !r || r.height < 43.5 || r.x < 0 || r.x + r.width > w) bad.push(L + ' no "See the prices" on ' + to);
      else { await a.click(); await page.waitForURL(x => x.pathname === '/pricing/'); if (!/\$\d/.test(await page.locator('main').innerText())) bad.push(L + ' no price on /pricing/'); }
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) bad.push(L + ' scrolls sideways');
    } catch (e) { bad.push(L + ' ERR ' + e.message.split('\n')[0]); } finally { await ctx.close(); } } }));
  await b.close(); console.log(bad.length ? 'FAIL ' + bad.length + '\n' + bad.join('\n') : n + ' checks, all passed'); process.exit(bad.length ? 1 : 0); })();
