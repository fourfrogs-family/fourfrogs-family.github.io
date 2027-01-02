/* The country question on /add/ (platform 0061/0062). SIMULATED archive answers: only US is open here. Nothing is sent.
     node tools/add/country_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./harness'), fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const GH = { id: '33333333-3333-4333-8333-333333333333', code: 'GH', name: 'Georgeson–Hiam family archive' };
const KEY = 'ffg_' + 'a'.repeat(43);
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const run = async (name, steps, opt = {}) => {
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, viewport: { width: 390, height: 900 }, ...opt.open }), errs = [], calls = [];
    page.on('pageerror', e => errs.push(e.message));
    const S = { state: opt.state, start: null };   // state: what the archive says about this person's country (undefined = an older archive function)
    await ctx.route('**/functions/v1/contribute*', async r => {
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
      const q = r.request().postDataJSON() || {}; calls.push(q); let s = 200, o = {};
      if (q.op === 'guest_start') { if (q.country !== 'US') { s = 403; o = { error: 'country_held' }; } else { S.state = 'ok'; o = { guest_key: KEY, archive: GH }; } }
      else if (q.op === 'targets') o = { archives: [{ ...GH, as: 'guest' }], ...(S.state ? { country: S.state } : {}) };
      else if (q.op === 'country') { if (q.country === 'US') { S.state = 'ok'; o = { country: 'ok' }; } else { s = 403; o = { error: 'country_held' }; } }
      else if (q.op === 'my_batches') o = { batches: [] };
      else if (q.op === 'start') { if (S.stuck) { s = 409; o = { error: 'country_needed' }; } else if (S.start) { s = 409; o = { error: S.start }; S.state = 'needed'; S.start = null; } else o = { batch_id: GH.id, receipt_code: 'ADD-TEST-0001', existing: false }; }
      else if (q.op === 'finish') o = { batch_id: GH.id, receipt_code: 'ADD-TEST-0001', archive_name: GH.name, status: 'sent', sent_at: new Date().toISOString(), items: [], files_arrived: 0, files_missing: 0 };
      return r.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
    });
    const ok = (label, c, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + ' · ' + label + (c ? '' : ' ' + JSON.stringify(got))); };
    const shot = async n => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); } };
    const h = () => page.textContent('#out h2'), wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    try { await steps({ ctx, page, ok, shot, calls, S, h, wide }); } catch (e) { bad++; console.log('FAIL ' + name + ' · ' + e.message.split('\n').slice(0, 3).join(' ')); if (process.env.DEBUG) console.log(calls.map(c => c.op).join(), await page.evaluate(() => document.querySelector('main').innerText).catch(() => '')); }
    ok('no page errors', !errs.length, errs); await ctx.close();
  };
  const back = page => page.addInitScript(k => { localStorage.setItem('ff-guest:GH', JSON.stringify({ key: k, name: 'Reed', relation: '' })); sessionStorage.setItem('ff-guest-me:GH', JSON.stringify({ id: k.slice(4, 16), t: Date.now() })); }, KEY);   // the same visit: a new one asks for the name first (shared_phone_check.js)
  const guestForm = async page => { await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#gWhere'); await page.fill('#gName', 'Cousin Reed'); await page.check('#gTerms'); await page.check('#gMine'); await page.check('#gAdult'); };
  const jobs = [];
  for (const [w, big] of [[390, 0], [320, 1], [1280, 0]]) jobs.push(run(`new guest abroad ${w}${big ? ' bigger text' : ''}`, async ({ page, ok, shot, calls, h, wide }) => {
    if (big) await page.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
    await guestForm(page);
    ok('nothing chosen for them', await page.$eval('#gWhere', s => s.value === '' && s.options[1].value === 'US' && s.options.length === 250));
    ok('names, not codes', await page.$eval('#gWhere', s => [...s.options].every(o => o.textContent.length > 3)));
    await shot('1-form-' + w); await page.click('#gGo'); ok('asks when left empty', /choose where you live/.test(await page.textContent('#gS')) && !calls.length);
    ok('fits the screen', await wide() <= 0, await wide()); ok('easy to tap', (await page.locator('#gWhere').boundingBox()).height >= 44);
    await page.selectOption('#gWhere', 'PH'); await page.click('#gGo'); await page.waitForSelector('#cBack'); await shot('2-not-yet-' + w);
    ok('says so kindly', /accept contributions from .+ yet/.test(await h()) && /Philippines/.test(await page.textContent('#out')), await h());
    ok('heading has focus', await page.evaluate(() => document.activeElement.tagName === 'H2')); ok('fits the screen after', await wide() <= 0);
    ok('no key kept', await page.evaluate(() => !localStorage.getItem('ff-guest:GH'))); ok('only the question was sent', calls.length === 1, calls);
    await page.click('#cBack'); await page.waitForSelector('#gWhere'); await page.fill('#gName', 'Reed'); await page.selectOption('#gWhere', 'US'); await page.check('#gTerms'); await page.check('#gMine'); await page.check('#gAdult'); await page.click('#gGo');
    await page.waitForSelector('#form:not([hidden])'); ok('a wrong choice can be put right', true);
  }, { open: { viewport: { width: w, height: 900 } } }));
  jobs.push(run('returning guest', async ({ page, ok, shot, calls, h }) => {
    await back(page); await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#cWhere'); await shot('3-asked-once');
    await page.click('#cGo'); ok('asks when left empty', /choose where you live/.test(await page.textContent('#cS')));
    await page.selectOption('#cWhere', 'CA'); await page.click('#cGo'); await page.waitForSelector('#cBack'); ok('told', /accept contributions from .+ yet/.test(await h()));
    await page.reload(); await page.waitForSelector('#cWhere'); ok('asked again next time, not remembered as Canada', await page.$eval('#cWhere', s => s.value === ''));
    await page.selectOption('#cWhere', 'US'); await page.click('#cGo'); await page.waitForSelector('#form:not([hidden])');
    await page.reload(); await page.waitForSelector('#form:not([hidden])'); ok('asked only once', await page.isHidden('#out'));
    ok('never tried to send', !calls.some(c => c.op === 'start'));
  }, { state: 'needed' }));
  jobs.push(run('signed in', async ({ page, ok }) => { await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#cWhere'); await page.selectOption('#cWhere', 'US'); await page.click('#cGo'); await page.waitForSelector('#form:not([hidden])'); ok('opens after answering', true); }, { state: 'needed', open: { persona: 'fern' } }));
  jobs.push(run('approved already', async ({ page, ok }) => { await back(page); await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#form:not([hidden])'); ok('not asked', await page.isHidden('#out')); }, { state: 'ok' }));
  jobs.push(run('older archive function', async ({ page, ok }) => { await back(page); await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#form:not([hidden])'); ok('works as before', await page.isHidden('#out')); }));
  // the older share page in a family archive (needs the sibling archive checkouts): same question, and nothing goes to the Google script
  const PAGES = { 'georgeson-hiam': ['P010', 'Walter Reinhold Rosenow'], 'harris-ledford-archive': ['P002', 'John Clinton Harris'] };
  for (const a of Object.keys(PAGES)) for (const w of [390, 1280]) jobs.push(run(`older share page, ${a} ${w}`, async ({ page, ok, shot, calls }) => {
    const [id, name] = PAGES[a], at = `${B}/${a}/`, out = []; page.on('request', r => { if (/script\.google/.test(r.url())) out.push(r.url()); });
    const land = async q => { await page.goto(at + 'share.html' + q, { waitUntil: 'commit' }).catch(() => {}); await page.waitForURL(/add\.html/); await page.waitForSelector('#gWhere'); return page.url().replace(at, ''); };
    const code = a === 'georgeson-hiam' ? 'GH' : 'HLA', want = k => `add.html?kind=${k}&archive=${code}&person=${id}`;
    let u = await land('?kind=photo&person=' + id); ok('a card link keeps the person', u === want('memory'), u);
    u = await land('?kind=fix&person=' + encodeURIComponent(name)); ok('a name becomes the person', u === want('fix'), u);
    u = await land('?kind=memory&person=Nobody%20Here'); ok('an unknown name is dropped, not repeated', u === 'add.html', u);
    ok('asks the country', await page.isVisible('#gWhere')); if (shots) await page.waitForTimeout(1500); await shot('4-older-page-' + a.split('-')[0] + '-' + w);
    ok('nothing sent anywhere', !calls.length && !out.length, [calls, out]);
  }, { open: { viewport: { width: w, height: 900 } } }));
  jobs.push(run('switched on while a page was open', async ({ page, ok, S, calls }) => {
    await back(page); await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#form:not([hidden])');
    await page.evaluate(() => { document.getElementById('more').open = true; }); await page.fill('#fMem', 'She sang while she cooked.'); await page.waitForTimeout(900);
    S.start = 'country_needed'; await page.click('#send'); await page.waitForSelector('#before:not([hidden])');
    for (const q of ['#qLiving', '#qKids']) await page.locator(q + ' input[value=no]').check(); await page.waitForTimeout(750); await page.click('#go');   // Send now ignores a double tap
    await page.waitForSelector('#cWhere'); ok('says it is still there', /still on this device/.test(await page.textContent('#out')));
    await page.selectOption('#cWhere', 'US'); await page.click('#cGo'); await page.waitForSelector('#receipt:not([hidden])');
    const f = calls.filter(c => c.op === 'finish'); ok('then it sends, once, whole', f.length === 1 && f[0].artifacts[0].memory_text === 'She sang while she cooked.', f);
  }, { state: 'ok' }));
  // the archive says "ok" but refuses the sending anyway: one reload, then a plain message, never round in circles (06 L-cq-a)
  jobs.push(run('answers that disagree', async ({ page, ok, S, calls }) => {
    await back(page); await page.goto(B + '/add/?archive=GH'); await page.waitForSelector('#form:not([hidden])');
    await page.evaluate(() => { document.getElementById('more').open = true; }); await page.fill('#fMem', 'She sang.'); await page.waitForTimeout(900);
    S.stuck = true; await page.click('#send'); await page.waitForSelector('#before:not([hidden])');
    for (const q of ['#qLiving', '#qKids']) await page.locator(q + ' input[value=no]').check(); await page.waitForTimeout(750); await page.click('#go');
    await page.waitForSelector('#failRow:not([hidden])', { timeout: 10000 }); await page.waitForTimeout(1500); const n = calls.filter(c => c.op === 'start').length;
    ok('stops after one reload', n === 2 && await page.isVisible('#retry'), n);
    S.stuck = false; await page.click('#retry'); await page.waitForSelector('#receipt:not([hidden])'); ok('Try again sends it once the archive agrees', true);
  }, { state: 'ok' }));
  await Promise.all(jobs); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
