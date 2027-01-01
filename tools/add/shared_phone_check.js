/* A phone more than one person uses (31 Dec 2026): on /add/ the next person never sees the last person's name, pictures
   or words; typing the same name brings a draft back; "Using someone else's phone" deletes what one person left.
   SIMULATED archive answers, made-up people. Nothing is sent.
     node tools/add/shared_phone_check.js [--shots DIR] */
const { chromium } = require('playwright'), H = require('./harness'), fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', AT = B + '/add/?archive=GH', shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const GH = { id: '33333333-3333-4333-8333-333333333333', code: 'GH', name: 'Georgeson–Hiam family archive' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const run = async (name, steps, opt = {}) => {
    const { ctx } = await H.open(b, { target: 'mock', persona: opt.persona || null, viewport: { width: opt.w || 360, height: 740 } }), errs = []; let n = 0;
    if (opt.big) await ctx.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
    if (!opt.persona) await ctx.route('**/functions/v1/contribute*', async r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
      let q = {}; try { q = r.request().postDataJSON() || {}; } catch {}
      if (q.op === 'guest_start') T.starts++; else if (T.refuse && r.request().headers()['x-ff-guest'] === T.refuse) return r.fulfill({ status: 401, contentType: 'application/json', headers: h, body: JSON.stringify({ error: T.why }) });
      if (opt.stuck && q.op === 'file') return r.abort();
      const o = q.op === 'guest_start' ? { guest_key: 'ffg_' + String(++n).repeat(43), archive: GH } : q.op === 'targets' ? { archives: [{ ...GH, as: 'guest' }], country: 'ok' } : q.op === 'my_batches' ? { batches: [] } :
        { batch_id: GH.id, receipt_code: 'ADD-TEST-0001', archive_name: GH.name, status: 'sent', sent_at: new Date().toISOString(), items: [], files_arrived: 0, files_missing: 0 };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(o) });
    });
    const ok = (l, c, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + ' · ' + l + (c || got === undefined ? '' : ' ' + JSON.stringify(got))); };
    const T = {
      ok, ctx, page: null, starts: 0, refuse: '', why: 'not_signed_in',
      visit: async (u = AT) => { if (T.page) await T.page.close(); T.page = await ctx.newPage(); T.page.on('pageerror', e => errs.push(e.message)); await T.page.goto(u); return T.page; },   // a new tab = a new visit
      form: () => T.page.waitForSelector('#form:not([hidden])'), text: () => T.page.innerText('main'), pics: () => T.page.locator('#thumbs img').count(),
      fresh: async who => { const p = T.page; await p.waitForSelector('#gName'); await p.fill('#gName', who); await p.selectOption('#gWhere', 'US'); await p.check('#gTerms'); await p.check('#gMine'); await p.check('#gAdult'); await p.click('#gGo'); await T.form(); },
      say: async who => { await T.page.waitForSelector('#wName'); await T.page.fill('#wName', who); await T.page.click('#wGo'); },
      add: async (f, memo) => { const p = T.page; await p.locator('#pickF').setInputFiles({ name: f, mimeType: 'image/png', buffer: PNG }); await p.waitForFunction(() => document.querySelectorAll('#thumbs img').length); await p.evaluate(() => { document.getElementById('more').open = true; }); await p.fill('#fMem', memo); await p.waitForTimeout(900); },
      left: () => T.page.evaluate(async () => { const d = await new Promise(r => { const q = indexedDB.open('ff-add'); q.onsuccess = () => r(q.result); }), all = s => new Promise(r => { const q = d.transaction(s).objectStore(s).getAllKeys(); q.onsuccess = () => r(q.result); });
        return { kv: (await all('kv')).filter(k => /contribution/.test(k)), blobs: await all('blobs'), names: Object.entries(localStorage).filter(([k]) => /ff-guest/.test(k)).map(([, v]) => v).join(' ') }; }),
      wait2: names => T.page.evaluate(async list => { const c = await caches.open('ff-shared-v1'); for (const [i, [nm, ago]] of list.entries()) { const cv = document.createElement('canvas'); cv.width = cv.height = 40 + i * 9; cv.getContext('2d').fillRect(0, 0, 20, 20 + i); const bl = await new Promise(r => cv.toBlob(r, 'image/png')), t = Date.now() - ago; await c.put(`/add/shared-item/${t}-${i}?t=${t}`, new Response(bl, { headers: { 'Content-Type': 'image/png', 'X-Name': nm } })); } }, names),
      waiting: () => T.page.evaluate(async () => (await (await caches.open('ff-shared-v1')).keys()).length),
      shot: async n => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await T.page.screenshot({ path: path.join(shots, n + '.png'), fullPage: true }); } },
      fits: async l => ok(l + ' fits the screen', await T.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)),
    };
    try { await steps(T); } catch (e) { bad++; console.log('FAIL ' + name + ' · ' + e.message.split('\n').slice(0, 3).join(' ')); if (T.page && process.env.DEBUG) console.log(await T.text().catch(() => '')); }
    ok('no page errors', !errs.length, errs); await ctx.close();
  };
  const PRIVATE = /Marisol|private\.png|quiet memory/i, jobs = [];
  for (const [w, big] of [[360, 0], [320, 1], [1280, 0]]) jobs.push(run(`next person ${w}${big ? ' bigger text' : ''}`, async T => {
    const { ok } = T; await T.visit(); await T.fresh('Made-up Marisol Peña'); await T.add('private.png', 'A quiet memory');
    await T.page.reload(); await T.form(); ok('a reload in the same visit carries on', await T.pics() === 1);
    await T.visit(); await T.page.waitForSelector('#wName'); await T.shot('1-next-person-' + w + (big ? '-big' : ''));
    const seen = async () => await T.page.evaluate(() => document.body.innerText + [...document.querySelectorAll('input,textarea')].map(i => i.value).join(' '));
    ok('nothing of the last person shows', !PRIVATE.test(await seen()) && await T.pics() === 0); await T.fits('the question'); ok('the question has focus', await T.page.evaluate(() => document.activeElement.tagName === 'H2'));
    ok('easy to tap', (await T.page.locator('#wName').boundingBox()).height >= 44 && (await T.page.locator('#wGo').boundingBox()).height >= 44);
    await T.page.click('#wGo'); ok('asks when left empty', /type your name/.test(await T.page.textContent('#wS')));
    await T.say('Made-up Ben'); await T.page.waitForSelector('#gName'); ok('their name is carried over', await T.page.inputValue('#gName') === 'Made-up Ben');
    ok('still nothing of the last person', !PRIVATE.test(await seen())); await T.fresh('Made-up Ben');
    ok('an empty form of their own', await T.pics() === 0 && !PRIVATE.test(await seen())); await T.add('ben.png', 'Ben was here');
    await T.visit(); await T.say('  made-up marisol PENA '); await T.form(); ok('the same name brings the draft back', await T.pics() === 1 && await T.page.inputValue('#fMem') === 'A quiet memory');
    await T.page.locator('#clearW summary').click(); await T.page.waitForTimeout(200); await T.shot('2-someone-elses-phone-' + w + (big ? '-big' : '')); await T.fits('the way out');
    await T.page.evaluate(() => scrollTo(0, 1e6)); await T.page.locator('#clearGo').scrollIntoViewIfNeeded(); ok('the button is not covered, and easy to tap', await T.page.evaluate(() => { const r = document.getElementById('clearGo').getBoundingClientRect(); return r.height >= 44 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.id === 'clearGo'; }));
    if (shots) await T.page.screenshot({ path: path.join(shots, '2b-view-' + w + (big ? '-big' : '') + '.png') });
    ok('says what goes', /1 thing here hasn’t been sent.*anyone here who types your name/.test(await T.page.textContent('#clearP')));
    await T.page.click('#clearGo'); await T.page.waitForSelector('text=Your things are gone'); await T.shot('3-gone-' + w + (big ? '-big' : '')); await T.fits('the last page');
    const l = await T.left(); ok('that person’s things are deleted, the other’s are kept', l.kv.length === 1 && l.blobs.length === 1 && /Ben/.test(l.names) && !/Marisol/.test(l.names), l);
    await T.visit(); await T.say('Made-up Marisol Peña'); await T.page.waitForSelector('#gName'); ok('gone means gone', true);
    await T.visit(); await T.say('Made-up Ben'); await T.form(); ok('the other person carries on', await T.pics() === 1);
  }, { w, big }));
  // the family's own Add page (needs the sibling archive checkouts, FF_ARCHIVES)
  if (fs.existsSync(path.join(process.env.FF_ARCHIVES || path.join(__dirname, '../../..'), 'georgeson-hiam/add.html'))) jobs.push(run('family’s own page', async T => { const u = B + '/georgeson-hiam/add.html'; await T.visit(u); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory');
    await T.visit(u); await T.page.waitForSelector('#wName'); T.ok('asks who it is', !PRIVATE.test(await T.text())); await T.shot('4-family-page'); await T.say('Made-up Marisol'); await T.form(); await T.page.locator('#clearW summary').click(); await T.page.waitForTimeout(200); await T.fits('the way out');
    await T.page.click('#clearGo'); await T.page.waitForSelector('text=Your things are gone'); T.ok('Done goes to the family home', await T.page.locator('#out a.btn').getAttribute('href') === 'index.html'); const l = await T.left(); T.ok('deleted', !l.kv.length && !l.blobs.length, l); }));
  const age = (T, days) => T.page.evaluate(ms => { const k = 'ff-guest:GH', g = JSON.parse(localStorage.getItem(k)); g.t -= ms; localStorage.setItem(k, JSON.stringify(g)); }, days * 864e5);
  jobs.push(run('thirty days', async T => { await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory'); await age(T, 29);
    await T.visit(); await T.page.waitForSelector('#wName'); T.ok('kept at 29 days', (await T.left()).blobs.length === 1); await age(T, 2);
    await T.visit(); await T.page.waitForSelector('#gName'); const l = await T.left(); T.ok('gone after 30, with the pictures', !l.kv.length && !l.blobs.length && !/Marisol/.test(l.names), l); }));
  jobs.push(run('ten people', async T => { await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory');
    await T.page.evaluate(() => localStorage.setItem('ff-guest-more:GH', JSON.stringify('abcdefghij'.split('').map((c, i) => ({ key: 'ffg_' + c.repeat(43), name: 'P' + c, relation: '', t: Date.now() - (i + 1) * 1000 })))));
    await T.visit(); await T.page.waitForSelector('#wName'); const l = await T.left(); T.ok('the one unused longest goes, the draft in use stays', (l.names.match(/ffg_/g) || []).length === 10 && !/"Pj"/.test(l.names) && l.blobs.length === 1, l); }));
  jobs.push(run('key refused', async T => { const { ok } = T; await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory');
    await T.visit(); await T.say('Made-up Marisol'); await T.form(); ok('the same name asks for no new key', T.starts === 1, T.starts);
    T.refuse = 'ffg_' + '1'.repeat(43); T.why = 'server'; await T.page.reload(); await T.page.waitForFunction(() => /Couldn’t reach/.test(document.getElementById('gate').textContent)); T.refuse = ''; await T.page.reload(); await T.form(); ok('a passing fault loses nothing', await T.pics() === 1);
    T.refuse = 'ffg_' + '1'.repeat(43); T.why = 'not_signed_in'; await T.page.reload(); await T.say('Made-up Ben'); await T.page.waitForSelector('#gName'); ok('another name isn’t told', /Nothing is waiting/.test(await T.page.textContent('#gNameH')));
    await T.visit(); await T.say('made-up marisol'); await T.page.waitForSelector('#gName'); ok('the same name is told it is still here', /still here/.test(await T.page.textContent('#gNameH')));
    await T.fresh('Made-up Marisol'); ok('and gets it back under a new key', await T.pics() === 1 && await T.page.inputValue('#fMem') === 'A quiet memory');
    const l = await T.left(); ok('one draft, one picture, the old key gone', l.kv.length === 1 && l.blobs.length === 1 && !/ffg_1/.test(l.names) && l.blobs[0].startsWith(l.kv[0]), l); await T.page.reload(); await T.form(); ok('and keeps it', await T.pics() === 1); }));
  jobs.push(run('left unused', async T => { await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory');
    await T.page.evaluate(() => { const k = 'ff-guest-me:GH', m = JSON.parse(sessionStorage.getItem(k)); m.t -= 31 * 60 * 1000; sessionStorage.setItem(k, JSON.stringify(m)); });
    await T.page.reload(); await T.page.waitForSelector('#wName'); T.ok('asks again after half an hour', true); }));
  jobs.push(run('remembered before this change', async T => { await T.visit(B + '/help/'); await T.page.evaluate(() => localStorage.setItem('ff-guest:GH', JSON.stringify({ key: 'ffg_' + 'z'.repeat(43), name: 'Reed', relation: '' })));
    await T.visit(); await T.say('reed'); await T.form(); T.ok('carries on by name', true); }));
  jobs.push(run('family not known', async T => { await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory'); await T.visit(B + '/add/'); await T.page.waitForSelector('#gName');
    if (await T.page.locator('input[name=gfam]').count()) await T.page.locator('input[name=gfam]').first().check(); await T.fresh('Made-up Ben'); T.ok('another name never opens the draft', await T.pics() === 0 && !PRIVATE.test(await T.text())); }));
  jobs.push(run('shared from Photos', async T => { const { ok } = T; await T.visit(); await T.fresh('Made-up Marisol'); await T.wait2([['private.png', 60000]]);
    await T.visit(); await T.say('Made-up Ben'); await T.fresh('Made-up Ben'); await T.page.waitForTimeout(800); ok('waiting pictures don’t go to the next person', await T.pics() === 0 && await T.waiting() === 1);
    await T.wait2([['ben.png', 0]]); await T.visit(AT + '&shared=1'); await T.say('Made-up Ben'); await T.form(); await T.page.waitForFunction(() => document.querySelectorAll('#thumbs img').length); await T.page.waitForTimeout(800);
    ok('only their own share arrives', await T.pics() === 1 && !PRIVATE.test(await T.text()) && await T.waiting() === 1); }));
  jobs.push(run('can’t send, then leaves', async T => { await T.visit(); await T.fresh('Made-up Marisol'); await T.add('private.png', 'A quiet memory'); const p = T.page; await p.click('#send'); await p.waitForSelector('#before:not([hidden])');
    for (const q of ['#qLiving', '#qKids']) await p.locator(q + ' input[value=no]').check(); await p.waitForTimeout(750); await p.click('#go'); await p.waitForSelector('#sending:not([hidden])');
    await p.locator('#clearW summary').click(); await p.click('#clearGo'); await p.waitForSelector('text=Your things are gone'); await p.waitForTimeout(6000); const l = await T.left(); T.ok('nothing left, nothing comes back', !l.kv.length && !l.blobs.length && !/Marisol/.test(l.names), l); }, { stuck: true }));
  jobs.push(run('signed in', async T => { await T.visit(B + '/add/'); await T.form(); await T.add('private.png', 'A quiet memory'); await T.page.locator('#clearW summary').click(); await T.page.waitForTimeout(200); T.ok('says it signs out', /signs you out/.test(await T.page.textContent('#clearP')));
    await T.page.click('#clearGo'); await T.page.waitForSelector('text=Your things are gone'); const l = await T.left(); T.ok('draft deleted', !l.kv.length && !l.blobs.length, l);
    T.ok('signed out', await T.page.evaluate(() => ![...Object.keys(localStorage), ...Object.keys(sessionStorage)].some(k => /auth/.test(k)))); }, { persona: 'fern' }));
  await Promise.all(jobs); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
