/* Every footer, and the archives' Site info panel, lists "Terms" right after "Privacy notice" and it opens /terms/. Not served (tools/).
     NODE_PATH=$(npm root -g) FF_ARCHIVES=/home/user node tools/footer_terms_check.js */
const { chromium } = require('playwright'), H = require('./add/harness'), O = 'https://fourfrogs.family', bad = []; let n = 0;
const PAGES = ['/georgeson-hiam/calendar.html', '/georgeson-hiam/wheel.html', '/harris-ledford-archive/calendar.html', '/harris-ledford-archive/wheel.html', '/mustermann-vandersample/calendar.html', '/mustermann-vandersample/wheel.html', '/', '/faq/', '/terms/', '/family-and-friends/', '/app/', '/sign-in/', '/create-account/', '/join/', '/account/', '/add/', '/404.html'];
(async () => { const b = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }), jobs = []; for (const u of PAGES) for (const [w, g] of [[1440, 0], [1440, 1], [390, 0], [320, 1]]) jobs.push([u, w, g]);
  await Promise.all([...Array(6)].map(async () => { while (jobs.length) { const [u, w, g] = jobs.shift(), L = [u, w, g ? 'Bigger text, Less motion' : ''].join(' '); n++;
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: w, height: 800 } });
    try { if (g) await page.addInitScript(() => { localStorage.setItem('ff-bigger-text', '1'); localStorage.setItem('ff-less-motion', '1'); });
      await page.goto(O + u, { waitUntil: 'load' }); const sheet = /wheel/.test(u); let F = 'footer.ffcf nav a, footer.ffh-foot > a';
      if (sheet) { await page.locator('[aria-controls="ffcf-sheet"]').first().click({ timeout: 8000 }); F = '.ffcf-sheet nav a'; await page.mouse.move(2, 2); await page.waitForTimeout(400); }   // off the links: a pointer over one recolours it
      await page.waitForSelector(F, { state: 'attached', timeout: 12000 });
      const r = await page.$$eval(F, a => a.map(x => { const q = x.getBoundingClientRect(), s = getComputedStyle(x); return { t: x.textContent.trim(), p: new URL(x.href).pathname, h: q.height, in: q.x >= 0 && q.right <= innerWidth, look: s.fontSize + s.fontWeight + s.color }; }));
      const i = r.findIndex(x => x.t === 'Terms'), t = r[i];
      if (!t || r[i - 1].t !== 'Privacy notice' || t.p !== '/terms/') bad.push(L + ' no Terms after Privacy notice: ' + r.map(x => x.t));
      else { if (t.h < 43.5 && t.h < r[i - 1].h - .5 || !t.in) bad.push(L + ' Terms is small or cut ' + JSON.stringify(t)); if (t.look !== r[i - 1].look && u !== '/terms/') bad.push(L + ' Terms looks different from Privacy notice');
        await page.locator(F).nth(i).click(); await page.waitForURL(x => x.pathname === '/terms/', { timeout: 8000 }); }
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) bad.push(L + ' scrolls sideways');
    } catch (e) { bad.push(L + ' ERR ' + e.message.split('\n')[0]); } finally { await ctx.close(); } } }));
  await b.close(); console.log(bad.length ? 'FAIL ' + bad.length + '\n' + bad.join('\n') : n + ' checks, all passed'); process.exit(bad.length ? 1 : 0); })();
