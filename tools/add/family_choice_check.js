/* /add/ never opens another family's form by itself (Pair B finding, 25 Dec 2026). SIMULATED accounts, nothing is sent.
     node tools/add/family_choice_check.js */
const { chromium } = require('playwright'); const H = require('./harness');
const GH = { id: '33333333-3333-4333-8333-333333333333', code: 'GH', name: 'Georgeson–Hiam family archive', as: 'contributor' };
const HLA = { id: '44444444-4444-4444-8444-444444444444', code: 'HLA', name: 'Harris–Ledford family archive', as: 'contributor' };
const CARD = '/add/?archive=HLA&person=P014&kind=fix', B = 'https://fourfrogs.family';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const run = async (name, archives, steps) => {
    const { ctx, page } = await H.open(b, { target: 'mock', persona: 'fern' }); const errs = []; page.on('pageerror', e => errs.push(e.message));
    let list = archives;
    await ctx.route('**/functions/v1/contribute', async r => { let q = {}; try { q = r.request().postDataJSON(); } catch {} if (q && q.op === 'targets') return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ archives: list }) }); return r.fallback(); });
    const go = async (path, ref) => { await page.goto(B + path, ref ? { referer: B + ref } : {}); await page.waitForFunction(() => document.getElementById('gate').hidden || /can|still|Couldn/.test(document.getElementById('gate').textContent), null, { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(400); };
    const see = () => page.evaluate(() => { const v = i => { const e = document.getElementById(i); return e && !e.hidden && e.offsetParent !== null; }; const s = document.getElementById('arc');
      return { form: v('form'), h1: document.getElementById('h1').textContent, out: v('out') ? document.querySelector('#out h2').textContent : '', links: v('out') ? [...document.querySelectorAll('#out .row a')].map(a => [a.textContent, a.getAttribute('href')]) : [], gate: v('gate') ? document.getElementById('gate').innerText : '', going: (s.hidden ? '' : s.selectedOptions[0] && s.selectedOptions[0].textContent) + document.getElementById('to').textContent + '|' + document.getElementById('bTo').textContent, ask: v('arcAsk') ? document.getElementById('arcAskQ').textContent : '' }; });
    const ok = (label, c, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + ' · ' + label + (c ? '' : ' ' + JSON.stringify(got))); };
    try { await steps({ go, see, ok, page, set: l => { list = l; } }); } catch (e) { bad++; console.log('FAIL ' + name + ' · ' + e.message.split('\n')[0]); }
    ok('no page errors', !errs.length, errs); await ctx.close();
  };
  await Promise.all([
    run('correction, no access to that family', [GH], async ({ go, see, ok, page }) => {
      await go(CARD); let v = await see();
      ok('says which family', /Harris–Ledford/.test(v.out) && !v.form, v); ok('asks to join', v.links.some(l => /#ask\/HLA$/.test(l[1])), v); ok('other family is named', v.links.some(l => /Georgeson–Hiam.*instead/.test(l[0]) && l[1] === '/add/?archive=GH'), v);
      await page.click('#out .row a[href="/add/?archive=GH"]'); await page.waitForSelector('#form:not([hidden])'); v = await see(); ok('opens only after choosing', v.form && /Georgeson–Hiam/.test(v.going), v);
      await go('/add/', '/harris-ledford-archive/wheel.html'); v = await see(); ok('plain Add from that family asks again', !v.form && /Harris–Ledford/.test(v.out), v);
    }),
    run('correction, access to both', [GH, HLA], async ({ go, see, ok }) => {
      await go(CARD); let v = await see(); ok('opens the right family', v.form && v.h1 === 'Suggest a correction' && /Harris–Ledford/.test(v.going), v);
      await go('/add/', '/harris-ledford-archive/wheel.html'); v = await see(); ok('plain Add keeps that family', v.form && /Harris–Ledford/.test(v.going), v);
      await go('/add/', '/georgeson-hiam/wheel.html'); v = await see(); ok('plain Add from the other family', v.form && /Georgeson–Hiam/.test(v.going), v);
    }),
    run('typed address, two families', [GH, HLA], async ({ go, see, ok }) => { await go('/add/'); const v = await see(); ok('asks which', !v.form && /Which family/.test(v.out) && v.links.length === 2, v); }),
    run('typed address, one family', [HLA], async ({ go, see, ok }) => { await go('/add/'); const v = await see(); ok('opens it and names it', v.form && /Harris–Ledford/.test(v.going), v); }),
    run('something kept for the other family', [GH, HLA], async ({ go, see, ok, page }) => {
      await go('/add/', '/georgeson-hiam/wheel.html'); await page.evaluate(() => { document.getElementById('more').open = true; }); await page.fill('#fTitle', 'Practice'); await page.waitForTimeout(900);
      await go('/add/', '/harris-ledford-archive/wheel.html'); let v = await see(); ok('asks before moving it', v.form && /Harris–Ledford.*instead of the Georgeson–Hiam/.test(v.ask), v);
      await page.click('#arcNo'); v = await see(); ok('Keep leaves it', /Georgeson–Hiam/.test(v.going), v);
      await go(CARD); v = await see(); ok('card says what is unfinished', /still here/.test(v.gate) && /Georgeson–Hiam/.test(v.gate), v);
    }),
    run('from the example family', [GH], async ({ go, see, ok }) => { await go('/add/', '/mustermann-vandersample/wheel.html'); const v = await see(); ok('stays practice only', !v.form && /example family/.test(v.out), v); }),
    run('no family at all', [], async ({ go, see, ok }) => { await go(CARD); const v = await see(); ok('no form, asks to join the right family', !v.form && v.links.some(l => /#ask\/HLA$/.test(l[1])), v); }),
  ]);
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
