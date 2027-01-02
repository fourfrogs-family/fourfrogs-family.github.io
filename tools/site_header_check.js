/* The main site's one header and footer (tools/site_header.py) on every kind of page, SIMULATED, nothing is sent.
     node tools/site_header_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./add/harness'), path = require('path');
const B = 'https://fourfrogs.family', shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const FULL = ['/', '/404.html', '/about/', '/pricing/', '/pricing/thank-you/', '/gift/', '/our-philosophy/', '/resources/', '/resources/wet-or-damaged/', '/resources/photos-letters-and-keepsakes/', '/resources/copies-phones-and-tapes/', '/resources/family-stories/', '/resources/names-and-records/', '/resources/after-a-death/', '/resources/find-a-conservator/', '/resources/help-with-a-computer/', '/your-family/', '/family-and-friends/', '/privacy/', '/terms/', '/hello/', '/account/delete/', '/faq/', '/faq/ask/'];
const TASK = ['/sign-in/', '/create-account/', '/join/', '/add/', '/app/'];
(async () => {
  const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); let bad = 0; const ok = (l, c, got) => { if (!c) { bad++; console.log('FAIL ' + l + ' ' + JSON.stringify(got)); } };
  const queue = []; for (const u of [...FULL, ...TASK]) for (const w of [1440, 800, 390, 320]) for (const big of [0, 1]) queue.push([u, w, big]);
  let n = 0; const one = async ([u, w, big]) => {
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: w, height: 800 } }), L = `${u} ${w}${big ? ' Bigger' : ''}`, errs = []; page.on('pageerror', e => errs.push(e.message));
    try {
      await ctx.route(/script\.google\.com|cloudflareinsights/, r => r.fulfill({ status: 204, body: '' })); if (big) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
      await page.goto(B + u, { waitUntil: 'load' }); await page.waitForTimeout(250); const full = FULL.includes(u);
      const m = await page.evaluate(() => { const vis = e => e && e.getClientRects().length > 0, q = s => [...document.querySelectorAll(s)].filter(vis); const h = document.getElementById('ffh'), r = h.getBoundingClientRect();
        return { headers: document.querySelectorAll('body>header').length, h: Math.round(r.height), over: document.documentElement.scrollWidth - document.documentElement.clientWidth, right: Math.max(...q('#ffh a,#ffh button').map(e => e.getBoundingClientRect().right)) - innerWidth,
          small: q('#ffh a,#ffh button,footer a,footer button').filter(e => e.getBoundingClientRect().height < 43.5 && !e.closest('p')).map(e => e.textContent), foot: q('footer.ffcf,footer.ffh-foot').length, footText: (document.querySelector('footer.ffcf,footer.ffh-foot') || {}).textContent || '', main: !!document.querySelector('main#main'), menu: vis(document.querySelector('.ffh-menu')), nav: vis(document.querySelector('#ffh nav')), big: document.documentElement.classList.contains('ff-big') }; });
      ok(L + ' one header, one footer, a main', m.headers === 1 && m.foot === 1 && m.main, m); ok(L + ' fits', m.over <= 0 && m.right <= 0.5, m); ok(L + ' targets 44 px', !m.small.length, m.small);
      ok(L + ' header height', m.h <= (big ? 72 : 60), m.h); ok(L + ' company line', /Halley Day L\.L\.C\./.test(m.footText) && /I built this/.test(m.footText) && /Privacy notice/.test(m.footText)); ok(L + ' Bigger text kept', m.big === !!big, m.big);
      if (shots) await page.screenshot({ path: path.join(shots, (u.replace(/\W/g, '') || 'home') + `-${w}${big ? '-big' : ''}.png`) });
      if (full) {
        ok(L + ' menu or links', m.menu === !m.nav, m);
        if (m.menu) { await page.click('.ffh-menu'); ok(L + ' menu opens', await page.isVisible('#ffh nav') && await page.$$eval('#ffh nav a,#ffh nav button', a => a.every(e => e.getBoundingClientRect().height >= 44)));
          if (shots && w === 390) await page.screenshot({ path: path.join(shots, (u.replace(/\W/g, '') || 'home') + `-${w}${big ? '-big' : ''}-menu.png`) });
          await page.keyboard.press('Escape'); ok(L + ' Escape closes, focus on Menu', !await page.isVisible('#ffh nav') && await page.evaluate(() => document.activeElement.className === 'ffh-menu')); await page.click('.ffh-menu'); }
        if (u !== '/404.html') { await page.click('[data-ffh=prefs]'); ok(L + ' Preferences opens', await page.isVisible('dialog.ffst')); await page.keyboard.press('Escape'); if (m.menu) await page.click('.ffh-menu'); }
      }
      const bt = full || u === '/sign-in/' || u === '/create-account/' || u === '/app/' ? '[data-ffh=big]' : '#big'; await page.click(bt); ok(L + ' Bigger text switches', await page.evaluate(() => document.documentElement.classList.contains('ff-big')) === !big);
      if (w === 1440 && !big && u !== '/pricing/thank-you/' && u !== '/app/') { /* those two put focus on their own heading */ await page.reload(); await page.waitForTimeout(200); await page.keyboard.press('Tab'); ok(L + ' first Tab is Skip to content', await page.evaluate(() => document.activeElement.classList.contains('ffh-skip') && document.activeElement.getBoundingClientRect().top >= 0)); await page.keyboard.press('Enter'); ok(L + ' skip lands in main', await page.evaluate(() => document.activeElement.id === 'main')); }
      ok(L + ' no page errors', !errs.length, errs); n++;
    } catch (e) { bad++; console.log('FAIL ' + L + ' ' + e.message.split('\n')[0]); }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 10 }, async () => { while (queue.length) await one(queue.shift()); }));
  await b.close(); console.log(n + ' page views, ' + (bad ? bad + ' FAILED' : 'all passed')); process.exit(bad ? 1 : 0);
})();
