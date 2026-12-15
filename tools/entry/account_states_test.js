const { chromium } = require('playwright'); const H = require('../add/harness.js');
(async () => { const b = await chromium.launch(); const out = [];
 for (const persona of ['fern', 'keeper']) {
  const { ctx, page } = await H.open(b, { target: 'mock', persona });
  await page.goto('https://fourfrogs.family/account/'); await page.waitForTimeout(2500);
  const t = await page.evaluate(() => ({ h1: (document.querySelector('main h1') || {}).innerText, txt: (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 400), first: (document.querySelector('main a.go') || {}).href || null }));
  out.push([persona, t]); await page.screenshot({ path: '/tmp/ce/shots/account-' + persona + '-390.png' }); await ctx.close();
 }
 console.log(JSON.stringify(out, null, 1)); await b.close(); })();
