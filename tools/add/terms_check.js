/* The Terms of Use question on /add/ (platform 0064). SIMULATED archive answers. Nothing is sent.
     node tools/add/terms_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./harness'), fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const GH = { id: '33333333-3333-4333-8333-333333333333', code: 'GH', name: 'Georgeson–Hiam family archive' }, KEY = 'ffg_' + 'a'.repeat(43);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const run = async (name, steps, opt = {}) => {
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: opt.w || 390, height: 900 }, ...opt.open }), errs = [], calls = [];
    page.on('pageerror', e => errs.push(e.message)); const S = { terms: opt.terms, fail: opt.fail };
    await ctx.route('**/functions/v1/contribute*', async r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      const q = r.request().postDataJSON() || {}; calls.push(q); let s = 200, o = {};
      if (q.op === 'guest_start') { S.terms = S.terms && { ...S.terms, state: 'ok' }; o = { guest_key: KEY, archive: GH }; }
      else if (q.op === 'targets') o = { archives: [{ ...GH, as: 'guest' }], country: 'ok', ...(S.terms ? { terms: S.terms } : {}) };
      else if (q.op === 'agree') { if (S.fail) { S.fail = false; s = 500; o = { error: 'server' }; } else { S.terms.state = 'ok'; o = { agreed: q.version }; } }
      else if (q.op === 'my_batches') o = { batches: [] };
      return r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
    });
    const ok = (l, c, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + ' · ' + l + (c ? '' : ' ' + JSON.stringify(got))); };
    const look = async n => {
      const m = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth - innerWidth, low: [...document.querySelectorAll('#out .chk')].filter(l => l.offsetHeight < 44).length }));
      ok('fits the screen, easy to tap', m.wide <= 0 && !m.low, m);
      if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); }
    };
    try { await steps({ page, ok, calls, look }); } catch (e) { bad++; console.log('FAIL ' + name + ' · ' + e.message.split('\n')[0]); }
    ok('no page errors', !errs.length, errs); await ctx.close();
  };
  const need = { state: 'needed', version: '2027-02-02' };
  const back = page => page.addInitScript(k => { localStorage.setItem('ff-guest:GH', JSON.stringify({ key: k, name: 'Reed', relation: '' })); sessionStorage.setItem('ff-guest-me:GH', JSON.stringify({ id: k.slice(4, 16), t: Date.now() })); }, KEY);
  const open = page => page.waitForSelector('#form:not([hidden])'), at = B + '/add/?archive=GH';
  for (const [w, big] of [[320, 1], [1280, 0]]) await run('new guest ' + w, async ({ page, ok, calls, look }) => {
    if (big) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
    await page.goto(at); await page.waitForSelector('#gTerms'); await page.fill('#gName', 'Cousin Reed'); await page.selectOption('#gWhere', 'US'); await page.check('#gAdult');
    ok('both boxes start empty', !await page.isChecked('#gTerms') && !await page.isChecked('#gMine')); await look('guest-' + w);
    await page.click('#gGo'); ok('asks for the Terms', /agree to the Terms/.test(await page.textContent('#gS')));
    await page.check('#gTerms'); await page.click('#gGo'); ok('the other box is its own answer', /right to share/.test(await page.textContent('#gS')) && !calls.length, calls);
    await page.check('#gMine'); await page.click('#gGo'); await open(page);
    ok('the version goes with it', calls[0].op === 'guest_start' && /^\d{4}-\d\d-\d\d$/.test(calls[0].terms), calls[0]);
  }, { w, terms: { ...need } });
  for (const [who, persona] of [['returning guest', null], ['signed in', 'fern']]) await run(who, async ({ page, ok, calls, look }) => {
    if (!persona) await back(page); await page.goto(at); await page.waitForSelector('#tGo'); await look(who.replace(' ', '-'));
    await page.click('#tGo'); ok('nothing is kept without a tick', !calls.some(c => c.op === 'agree'));
    await page.check('#tAgree'); await page.check('#tMine'); await page.click('#tGo'); await page.waitForFunction(() => /didn’t work/.test(document.getElementById('tS').textContent)); ok('a failure is said, and can be tried again', await page.isEnabled('#tGo'));
    await page.click('#tGo'); await open(page); ok('the archive’s own version is agreed to', calls.filter(c => c.op === 'agree').every(c => c.version === '2027-02-02'));
    await page.reload(); await open(page); ok('asked only once', await page.isHidden('#out'));
  }, { terms: { ...need }, fail: true, open: persona ? { persona } : {} });
  for (const [n, terms] of [['agreed already', { state: 'ok', version: '2027-02-02' }], ['older archive function', undefined]]) await run(n, async ({ page, ok }) => { await back(page); await page.goto(at); await open(page); ok('not asked', await page.isHidden('#out')); }, { terms });
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
