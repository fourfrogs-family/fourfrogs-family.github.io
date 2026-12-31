/* Archive pages (Council 10, 31 Dec 2026): every page has its own browser-tab title, "Skip to content" is the first Tab
   stop and reaches the page, and Bigger text keeps the main words in the computer menu,
   and the word Account shows at every size (Halley, 14 Dec 2026). Not served (tools/).
     NODE_PATH=$(npm root -g) FF_ARCHIVES=/home/user node tools/archive_titles_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./add/harness'), fs = require('fs'), path = require('path');
const DIR = process.env.FF_ARCHIVES || path.resolve(__dirname, '..', '..'), si = process.argv.indexOf('--shots'), SH = si > 0 ? process.argv[si + 1] : '';
const A = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'], jobs = [], titles = {}, bad = [];
let menu = [];
for (const a of A) {
  for (const f of fs.readdirSync(path.join(DIR, a)).filter(f => /\.html$/.test(f) && !/^wheel-|trial|^404/.test(f))) jobs.push(['t', a, f]);
  for (const q of ['discoveries.html?view=numbers', 'discoveries.html?view=all', 'discoveries.html?view=stories', 'storymap.html?view=timeline']) jobs.push(['t', a, q]);
  for (const w of [1920, 1440, 1366, 1200, 1024, 900, 800, 390, 320]) for (const g of [0, 1]) jobs.push(['m', a, 'wheel.html', w, g], ['m', a, 'index.html', w, g]);
}
(async () => {
  const b = await chromium.launch();
  await Promise.all([...Array(8)].map(async () => { while (jobs.length) {
    const [k, a, f, w = 1440, g = 0] = jobs.shift(), { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: w, height: 800 } }), L = [a, f, w, g ? 'Bigger' : ''].join(' ');
    try {
      if (g) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
      await page.goto('https://fourfrogs.family/' + a + '/' + f, { waitUntil: 'load' }); await page.waitForTimeout(1200);
      if (k === 't') {
        const t = await page.title(), had = await page.evaluate(() => !!document.getElementById('ffs')); (titles[a] ??= {}); if (!/add-date/.test(f) || !/\/add\.html/.test(page.url())) (titles[a][t] ??= []).push(f);   /* old address: sends people on to add.html */
        if (!had) continue;
        const u = page.url(); await page.keyboard.press('Tab');
        const one = await page.evaluate(() => [document.activeElement.textContent, Math.round(document.activeElement.getBoundingClientRect().top)]);
        await page.waitForTimeout(80); await page.keyboard.press('Enter'); await page.waitForTimeout(150);
        const to = await page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return [e.id === 'view-timeline' ? 'MAIN' : e.tagName, e.getClientRects().length, r.top < innerHeight]; });
        if (one[0] !== 'Skip to content' || to[0] !== 'MAIN' || !to[1] || !to[2] || page.url() !== u) bad.push(L + ' skip ' + JSON.stringify([one, to]));
      } else {
        const m = await page.evaluate(() => { const R = e => e.getBoundingClientRect(), v = [...document.querySelectorAll('.ffs-nav > a')].filter(e => R(e).width).map(e => e.textContent), row = document.querySelector('.ffs-row'), n = document.querySelector('.ffs-brand b'), btn = [...document.querySelectorAll('.ffs-nav > a,.ffs-nav .ffs-more-b,.ffs-end button')].filter(e => R(e).width && !e.closest('[hidden]') && !e.classList.contains('fffb-min')).sort((x, y) => R(x).left - R(y).left);
          return { v, over: row.scrollWidth - row.clientWidth, cut: n.scrollHeight > n.clientHeight + 2 || n.scrollWidth > n.clientWidth + 1, says: n.textContent, high: Math.round(row.getBoundingClientRect().height), hit: btn.filter((e, i) => i && R(e).left < R(btn[i - 1]).right - .5).length, small: btn.filter(e => R(e).width < 43.5 || R(e).height < 43.5).length, name: Math.round(R(n).width), acct: (() => { const q = document.querySelector('#ffs .ff-acct'), e = q.querySelector('.w'), t = document.createRange(); t.selectNodeContents(e); const x = t.getBoundingClientRect(), y = R(q); return e.textContent.trim() === 'Account' && x.width > 40 && parseFloat(getComputedStyle(e).fontSize) * (document.documentElement.classList.contains('ff-big') ? 1.25 : 1) >= 15 && x.left >= y.left - .5 && x.right <= y.right + .5 && x.top >= y.top - .5 && x.bottom <= y.bottom + 1 && getComputedStyle(e).clip === 'auto'; })() }; });
        menu.push([L, m.v.join(' ') + ' | ' + m.says + ' | row ' + m.high]);
        if (m.over > 1 || m.cut || m.hit || m.small || !m.acct || (w >= 1200 && m.v.length !== 5)) bad.push(L + ' menu ' + JSON.stringify(m));
        if (SH && f === 'wheel.html') await page.screenshot({ path: `${SH}/menu-${a.slice(0, 2)}-${w}-${g}.png`, clip: { x: 0, y: 0, width: w, height: 80 } });
      }
    } catch (e) { bad.push(L + ' ERR ' + e.message.split('\n')[0]); } finally { await ctx.close(); }
  } }));
  await b.close();
  for (const a of A) for (const [t, fs_] of Object.entries(titles[a])) { if (process.argv.includes('-v')) console.log(a.slice(0, 2), t, '<', fs_.join(', ')); if (fs_.length > 1) bad.push(a + ' same title: ' + t + ' < ' + fs_.join(', ')); }
  if (process.argv.includes('-v')) menu.sort().forEach(m => console.log(m.join(' : ')));
  console.log(bad.length ? 'FAIL\n' + bad.join('\n') : 'all passed'); process.exit(bad.length ? 1 : 0);
})();
