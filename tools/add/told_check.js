/* Add something: a memory typed for someone else (Council 31 Dec 2026; 06 F-ts-a). SIMULATED: made-up words, in-memory stand-in.
   Not served (tools/).   node tools/add/told_check.js */
const { chromium } = require('playwright'), H = require('./harness');
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : x); };
const WORDS = 'Made-up <b>words</b> & more. She set out an extra spoon.';
(async () => {
  const br = await chromium.launch();
  await Promise.all([[1280, 900, 0], [390, 844, 0], [320, 640, 1]].map(async ([w, h, big]) => {
    const W = w + (big ? ' Bigger' : '') + ' · ', m = H.Mock(), errs = [];
    try {
      const t = await H.open(br, { mock: m, viewport: { width: w, height: h } }), p = t.page; p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.message));
      await p.goto('https://fourfrogs.family/add/'); if (big) { await p.evaluate(() => localStorage.setItem('ff-bigger-text', '1')); await p.reload(); }
      await p.waitForSelector('#form:not([hidden])');
      const send = async (before) => {
        await p.click('[data-kind=memory]'); await p.fill('#fMem', WORDS); await p.click('#send'); await p.waitForTimeout(750);
        await p.check('#qLiving input[value=no]'); await p.check('#qKids input[value=no]'); await before();
        await p.click('#go'); await p.waitForSelector('#receipt:not([hidden])'); const b = m.S.batches[m.S.batches.length - 1], a = m.S.arts[m.S.arts.length - 1];
        ok(a.memory_text === WORDS, W + 'the memory holds only their words', a.memory_text); await p.click('#again'); await p.waitForSelector('#form:not([hidden])'); return JSON.stringify(b.on_behalf_of || null);
      };
      const forThem = async () => { await p.check('#forOther'); await p.fill('#forName', 'Test Aunt'); await p.check('#forOk'); };
      let r = await send(async () => { await forThem(); await p.check('input[name=told][value=phone]'); await p.check('#forRead'); await p.check('input[name=sign][value=family]');
        ok(await p.evaluate(x => forSaid.textContent === x && !forSaid.children.length, WORDS), W + 'their words show as typed, to read back');
        ok(await p.$$eval('#forBox label.pill, #forBox label.chk', x => x.every(e => e.getBoundingClientRect().height >= 43.5)), W + 'choices at least 44 px');
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + 'no sideways scroll'); });
      ok(r === '{"name":"Test Aunt","how":"phone","read_back":true,"credit":"family"}', W + 'answers go beside the name', r);
      r = await send(async () => ok(await p.evaluate(() => !forOther.checked && forBox.hidden && !forName.value && !document.querySelector('#forTold input:checked')), W + 'nothing carried to the next one'));
      ok(r === 'null', W + 'an ordinary memory says nothing about it', r);
      r = await send(forThem); ok(r === '{"name":"Test Aunt","how":"other","read_back":false,"credit":"ask"}', W + 'unanswered is never a yes', r);
      r = await send(async () => { await forThem(); await p.check('#forRead'); await p.uncheck('#forOther'); }); ok(r === 'null', W + 'unticked before sending: nothing goes', r);
    } catch (e) { ok(false, W + 'stopped', e.message.slice(0, 300)); }
    ok(!errs.length, W + 'no page errors', errs.join(' | '));
  }));
  await br.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
