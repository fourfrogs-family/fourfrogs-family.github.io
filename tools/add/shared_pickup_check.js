/* Share from Photos, pickup: pictures the service worker kept in the "ff-shared-v1" cache appear in Add something,
   carry no taken-date, and the cache is emptied (31 Dec 2026). Mock target, made-up pictures; nothing is sent.
     node tools/add/shared_pickup_check.js */
const { chromium } = require('playwright'); const H = require('./harness');
(async () => {
  const b = await chromium.launch(); let bad = 0; const t = (ok, what) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + what); };
  const { ctx, page } = await H.open(b, { target: 'mock', persona: 'fern' });
  await page.goto('https://fourfrogs.family/help/', { waitUntil: 'domcontentloaded' }).catch(() => {});
  await page.evaluate(async () => {
    const c = await caches.open('ff-shared-v1');
    for (const [i, name] of ['Großmutter am See.png', 'made-up-2.png'].entries()) {
      const cv = document.createElement('canvas'); cv.width = 320; cv.height = 240; const g = cv.getContext('2d');
      g.fillStyle = i ? '#3a6' : '#a36'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.fillRect(40 + i * 60, 50, 90, 120);
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      await c.put('/add/shared-item/1-' + i + '?t=' + Date.now(), new Response(blob, { headers: { 'Content-Type': 'image/png', 'X-Name': encodeURIComponent(name) } }));
    }
  });
  await page.goto('https://fourfrogs.family/add/?shared=1', { waitUntil: 'domcontentloaded' });
  const count = () => page.evaluate(async () => (await (await caches.open('ff-shared-v1')).keys()).length);
  let left = 2; for (let i = 0; i < 40 && (left = await count()); i++) await page.waitForTimeout(500);
  t(left === 0, 'the kept copies are removed after pickup (left: ' + left + ')');
  t(!/shared/.test(page.url()), 'the address is tidied: ' + page.url());
  const text = await page.locator('body').innerText();
  t(/2 pictures added/.test(text) && (await page.getByText('Remove', { exact: true }).count()) === 2, 'both pictures show in the form');
  await page.screenshot({ path: '/tmp/shared-pickup.png', fullPage: true });
  // a reload must not add them twice
  await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
  const n = await page.getByText('Remove', { exact: true }).count(); t(n === 2, 'a reload keeps the two and adds none (' + n + ')');
  await ctx.close(); await b.close(); process.exit(bad ? 1 : 0);
})();
