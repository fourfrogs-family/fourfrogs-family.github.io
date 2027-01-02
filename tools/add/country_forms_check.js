/* The country question on the forms that send without signing in: a Mysteries answer, a name on a photo, an added relative, a Tell us note.
   SIMULATED archive answers (only US is open) and a stand-in for the family's script: nothing leaves this machine.
     node tools/add/country_forms_check.js [--shots DIR]        needs the sibling archive checkouts */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', ROOT = path.resolve(__dirname, '../..'), UP = path.dirname(ROOT);
const shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const ARCH = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'];
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2' };
const list = f => fs.readFileSync(path.join(ROOT, f), 'utf8').match(/CODES = '([A-Z]+)'/)[1];
(async () => {
  let bad = 0; const say = (c, t, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t + (c ? '' : ' ' + JSON.stringify(got))); };
  say(list('ff-country.js') === list('add/add.js'), 'the same countries as Add something');
  const b = await chromium.launch();
  const open = async (vp, big) => {
    const c = await b.newContext({ viewport: vp }), S = { asked: [], sent: [], down: false, closed: false };
    if (big) await c.addInitScript(() => localStorage.setItem('ff-bigger-text', '1'));
    await c.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url()), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      if (/script\.google/.test(u.host)) { if (q.method() === 'POST') S.sent.push(q.postData()); return r.fulfill({ contentType: 'application/json', headers: cors, body: JSON.stringify({ ok: true, version: 99, receipt: 'FF-TEST-0001', open: [] }) }); }
      if (/supabase\.co$/.test(u.host)) {
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        const j = q.postDataJSON() || {}; if (j.op !== 'country_ask') return r.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"error":"not_signed_in"}' });
        S.asked.push(j); if (S.down) return r.abort();
        const ok = j.country === 'US' && !S.closed; return r.fulfill({ status: ok ? 200 : 403, headers: cors, contentType: 'application/json', body: JSON.stringify(ok ? { country: 'ok' } : { error: 'country_held' }) }); }
      if (u.origin !== B) return r.abort();
      let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ARCH.includes(p.split('/')[1]) ? UP : ROOT, p); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[f.split('.').pop()] || 'application/octet-stream' });
    });
    const page = await c.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); return { c, page, S, errs };
  };
  // each form: get to it, fill it with made-up words, press its own send button
  const FORMS = {
    'Mysteries answer': { page: 'mysteries.html', send: async p => { const f = p.locator('form:has([name=note]):visible').first(); await f.waitFor(); await f.locator('[name=note]').fill('A made-up answer'); await f.locator('.mf-go').click(); } },
    'photo name': { page: 'discoveries.html', send: async p => {
      await p.waitForFunction(() => window.FF_ALBUM || window.FF_TAGS);
      if (!await p.locator('#viewer:visible').count()) { const f = await p.evaluate(() => (window.FF_ALBUM || FF_TAGS.unk)[0].f.split('/').pop()); await p.goto(p.url().split('?')[0] + '?photo=' + f); }
      const t = p.locator('#v-tag-btn'), ppl = p.locator('#v-ppl-btn'); await p.locator('#v-ppl-btn:visible, #v-tag-btn:visible').first().waitFor(); if (!await t.isVisible()) { await ppl.click(); await p.locator('.ff2-more:visible').first().click(); } if (await t.getAttribute('aria-pressed') !== 'true') await t.click({ timeout: 8000 });
      await p.locator('[role=application]').first().focus(); await p.keyboard.press('Enter'); await p.locator('#pt-pop input').first().fill('Cousin Reed'); await p.keyboard.press('Enter'); } },
    'added relative': { page: 'wheel.html', skip: a => a === ARCH[2], send: async p => {
      if (!await p.locator('dialog.ffar[open]').count()) { await p.waitForFunction(() => window.FFAddRel); await p.waitForTimeout(500);
        await p.evaluate(() => { const x = document.createElement('div'); x.innerHTML = FFAddRel.buttons(ANCESTORS[8], 8); document.body.appendChild(x); x.querySelector('.ffar-open').click(); });
        await p.locator('#ffar-name').fill('Made Up'); await p.locator('#ffar-me').fill('Reed'); }
      await p.locator('#ffar-send').click(); } },
  };
  FORMS['record request'] = { page: 'mysteries.html', skip: x => x === ARCH[2], send: async p => {   // the example archive sends no requests
    const f = p.locator('form.rq-form').first(); await f.waitFor({ state: 'attached' });
    await f.evaluate(n => n.requestSubmit()); } };   // the form sits inside a closed question; its own submit handler is what is checked
  FORMS['Tell us'] = { page: 'index.html', mail: true, send: async p => {
    if (!await p.locator('dialog.fffd[open]').count()) { await p.waitForFunction(() => window.FFFeedback); await p.evaluate(() => FFFeedback.open()); await p.locator('#fffd-note').fill('A made-up note'); await p.waitForFunction(() => document.querySelector('.fffd-go').textContent === 'Send'); }
    await p.locator('.fffd-go').click(); } };
  const run = async (a, name, vp, big) => {
    const F = FORMS[name]; if (F.skip && F.skip(a)) return;
    const T = `${a || 'main site'} ${vp.width}${big ? ' bigger text' : ''} · ${name} · `, { c, page, S, errs } = await open(vp, big), D = page.locator('dialog.ffc');
    const shot = async n => { if (shots) { fs.mkdirSync(shots, { recursive: true }); await page.screenshot({ path: path.join(shots, `${n}-${name.replace(/ /g, '-')}-${a.split('-')[0] || 'main'}-${vp.width}.png`) }); } };
    try {
      await page.goto(`${B}/${a ? a + '/' : ''}${F.page}`); await F.send(page); await D.waitFor();
      say(!S.sent.length && !S.asked.length, T + 'asks before anything is sent', [S.sent.length, S.asked]); await shot('ask');
      say(await page.evaluate(() => { const r = document.querySelector('dialog.ffc').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight; }), T + 'fits the screen');
      await D.locator('.ffc-go').click(); say(/choose where you live/.test(await D.textContent()), T + 'asks when left empty');
      await D.locator('select').selectOption('PH'); await D.locator('.ffc-go').click(); await D.locator('text=/accept contributions from .+ yet/').waitFor(); await shot('held');
      say(!S.sent.length && /Philippines/.test(await D.textContent()) && await page.evaluate(() => !localStorage.getItem('ff-country')), T + 'not approved: told, nothing sent, not remembered', S.sent);
      if (F.mail) say(await D.locator('a').evaluate(x => [...new Set([...x.childNodes].filter(n => n.nodeType === 3).flatMap(n => { const r = document.createRange(); r.selectNode(n); return [new Set([...r.getClientRects()].map(q => Math.round(q.top))).size]; }))].join() === '1' && /<wbr>/.test(x.innerHTML)), T + 'the address breaks only after the @'); if (F.mail) say(await D.locator('a[href="mailto:ribbit@fourfrogs.family"]').isVisible(), T + 'our email address is in view');
      await page.keyboard.press('Escape'); await D.waitFor({ state: 'detached' }); say(!S.sent.length, T + 'Escape closes it and sends nothing');
      await F.again?.(page); if (name === 'photo name') { await page.locator('#pt-pop input').first().waitFor(); say(await page.locator('#pt-pop input').first().inputValue() === 'Cousin Reed', T + 'the name typed is still there'); await page.locator('#pt-pop input').first().focus(); await page.keyboard.press('Enter'); } else await F.send(page);
      await D.waitFor(); S.down = true; await D.locator('select').selectOption('US'); await D.locator('.ffc-go').click(); await page.waitForFunction(() => /couldn.t check/.test(document.querySelector('dialog.ffc').textContent));
      say(!S.sent.length, T + 'no answer from the archive: nothing sent'); S.down = false; await D.locator('.ffc-go').click(); await D.waitFor({ state: 'detached' });
      for (let i = 0; i < 40 && !S.sent.length; i++) await page.waitForTimeout(100);
      say(S.sent.length === 1, T + 'approved: sent once', S.sent.length); say(!/ff-country|"country"/.test(S.sent.join()), T + 'the country is not in what is sent');
      if (name === 'Mysteries answer') { await page.reload(); await F.send(page); for (let i = 0; i < 40 && S.sent.length < 2; i++) await page.waitForTimeout(100); say(S.sent.length === 2 && !await D.count(), T + 'asked only once on this device', S.sent.length);
        S.closed = true; await page.reload(); await F.send(page); await D.locator('text=/accept contributions from .+ yet/').waitFor(); say(S.sent.length === 2, T + 'approval withdrawn: held at once'); }
    } catch (e) { say(false, T + e.message.split('\n').slice(0, 3).join(' '), [S.asked, S.sent.length]); }
    say(!errs.length, T + 'no page errors', errs); await c.close();
  };
  const jobs = []; for (const a of ARCH) for (const n of Object.keys(FORMS)) jobs.push([a, n, { width: 390, height: 844 }]);
  for (const n of Object.keys(FORMS)) jobs.push([ARCH[0], n, { width: 1280, height: 800 }], [ARCH[0], n, { width: 320, height: 700 }, true]);
  jobs.push(['', 'Tell us', { width: 390, height: 844 }]);
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null;
  await Promise.all(Array.from({ length: 3 }, async () => { while (jobs.length) { const j = jobs.shift(); if (!only || only.test(j[0] + ' ' + j[1] + ' ' + j[2].width)) await run(...j); } }));
  await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
