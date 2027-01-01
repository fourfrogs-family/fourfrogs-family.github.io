/* Add something: a story sent for someone else (Council 31 Dec 2026; Counsel 1 Jan 2027, section 3; 06 F-ts-a). SIMULATED:
   made-up words, in-memory stand-in. Not served (tools/).   node tools/add/told_check.js */
const { chromium } = require('playwright'), H = require('./harness');
let bad = 0; const ok = (c, m, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', m, c ? '' : x); };
const WORDS = 'Made-up <b>words</b> & more. She set out an extra spoon.';
const SAYS = ['I’m sending this story for someone else.', 'Does the person who told the story live in the United States?', 'They gave me permission to send this story to the archive keepers for review.', 'They checked these words and said they were right.', 'How did they ask to be credited if the story is added?', 'Use their name', 'Say “a family member”', 'Ask them first', 'I’m not sure'];
const KEEP = 'The sender reported this person’s credit choice. Before showing their name or identifying story, check that they agreed to this version, this credit and the people who will be able to see it. If you can’t confirm that, keep it out of the archive. “A family member” may still identify someone through the details in the story.';
async function keeper(br) {
  const A = H.ARCS.ZZA.id, YES = { name: 'Test Aunt', permission: true, lives_in_us: true };
  const CASES = [[{ ...YES, how: 'phone', read_back: true, credit: 'family' }, 'How they told it: by phone · Permission to send it for review: yes, the sender says · They checked these words: yes, the sender says · Credit: say “a family member”'],
    [{ ...YES, how: 'other' }, 'How they told it: Not confirmed · Permission to send it for review: yes, the sender says · They checked these words: Not confirmed · Credit: Not confirmed'],
    [{ name: 'Test Aunt' }, 'How they told it: Not confirmed · Permission to send it for review: Not confirmed · They checked these words: Not confirmed · Credit: Not confirmed'], [null, '']];
  await Promise.all([1280, 390, 320].map(async w => {
    const W = w + ' keeper · ', m = H.Mock(), at = '2026-12-30T00:01:00Z', id = n => '00000000-0000-4000-8000-00000000000' + n;
    CASES.forEach(([o], n) => { m.S.batches.push({ id: id(n), archive_id: A, user: 'u', contributor_name: 'Niece Test', receipt_code: 'ADD-T' + n, status: 'submitted', privacy: { living: 'no', children: 'no' }, created_at: at, sent_at: at, on_behalf_of: o });
      m.S.arts.push({ id: '00000000-0000-4000-9000-00000000000' + n, batch_id: id(n), archive_id: A, cid: 'c' + n, kind: 'memory', title: 'Made-up', memory_text: 'Made-up words', status: 'awaiting_review', files: [], created_at: at }); });
    try {
      const p = (await H.open(br, { mock: m, persona: 'keeper', viewport: { width: w, height: 900 } })).page; p.on('pageerror', e => ok(false, W + 'page error', e.message));
      for (const [n, [, want]] of CASES.entries()) {
        await p.goto('about:blank'); await p.goto('https://fourfrogs.family/account/#a/ZZA/pond/' + id(n)); await p.waitForSelector('.who1', { timeout: 12000 });
        const x = await p.locator('.who1').allInnerTexts(); ok(want ? x.length === 3 && x[1] === want && x[2] === KEEP : x.length === 1, W + (want ? 'answers, gaps and Counsel’s instruction ' + n : 'an ordinary one is as before'), x.join(' | '));
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + 'no sideways scroll');
        if (process.env.SHOTS && !n) await p.screenshot({ path: `${process.env.SHOTS}/keeper-${w}.png` });
      }
    } catch (e) { ok(false, W + 'stopped', e.message.slice(0, 300)); }
  }));
}
(async () => {
  const br = await chromium.launch();
  await Promise.all([[1280, 900, 0], [390, 844, 0], [320, 640, 1]].map(async ([w, h, big]) => {
    const W = w + (big ? ' Bigger' : '') + ' · ', m = H.Mock(), errs = [];
    try {
      const t = await H.open(br, { mock: m, viewport: { width: w, height: h } }), p = t.page; p.setDefaultTimeout(12000); p.on('pageerror', e => errs.push(e.message));
      await p.goto('https://fourfrogs.family/add/'); if (big) { await p.evaluate(() => localStorage.setItem('ff-bigger-text', '1')); await p.reload(); }
      await p.waitForSelector('#form:not([hidden])');
      const last = () => JSON.stringify(m.S.batches[m.S.batches.length - 1].on_behalf_of || null);
      const send = async (before) => {
        await p.click('[data-kind=memory]'); await p.fill('#fMem', WORDS); await p.click('#send'); await p.waitForTimeout(750);
        await p.check('#qLiving input[value=no]'); await p.check('#qKids input[value=no]'); await before();
        await p.click('#go'); await p.waitForSelector('#receipt:not([hidden])'); const a = m.S.arts[m.S.arts.length - 1];
        ok(a.memory_text === WORDS, W + 'the memory holds only their words', a.memory_text); await p.click('#again'); await p.waitForSelector('#form:not([hidden])'); return last();
      };
      const us = v => p.check(`input[name=forUS][value=${v}]`), seen = s => p.isVisible(s);
      const forThem = async () => { await p.check('#forOther'); await us('yes'); await p.check('#forOk'); await p.fill('#forName', 'Test Aunt'); };
      let r = await send(async () => {
        await p.check('#forOther'); ok(!(await seen('#forName')) && !(await seen('#forOk')) && await seen('input[name=forUS]'), W + 'the country comes first: no name box, no permission yet');
        const stuck = async (why) => { const n = m.S.batches.length; await p.click('#go'); await p.waitForTimeout(150); ok(m.S.batches.length === n && await seen('#bErr') && await seen('#before'), W + 'not sent: ' + why); };
        await stuck('country not answered');
        for (const v of ['no', 'unsure']) { await us(v);
          ok((await p.textContent('#forNo')) === 'Please leave out their name and story for now. You can ask us how to proceed without sending either.' && !(await seen('#forName')) && !(await seen('#forOk')), W + `country "${v}": Counsel's words, no name box`); await stuck('country ' + v); }
        await us('yes'); ok(!(await p.textContent('#forNo')) && await seen('#forOk') && !(await seen('#forName')), W + 'then permission, still no name box'); await stuck('no permission');
        await p.check('#forOk'); ok(await seen('#forName'), W + 'then the name box'); await stuck('no name');
        await p.fill('#forName', 'Typed Name'); await p.check('#forRead'); await us('unsure'); await us('yes'); await p.check('#forOk');
        ok(!(await p.inputValue('#forName')) && !(await p.isChecked('#forRead')), W + 'taking the country back forgets the name and the answers after it');
        const all = (await p.innerText('#before')).replace(/\s+/g, ' '); ok(SAYS.every(x => all.includes(x)), W + 'Counsel’s labels, word for word', SAYS.filter(x => !all.includes(x)).join(' | '));
        await p.fill('#forName', 'Test Aunt'); await p.check('input[name=told][value=phone]'); await p.check('#forRead'); await p.check('input[name=sign][value=family]');
        ok(await p.evaluate(x => forSaid.textContent === x && !forSaid.children.length, WORDS), W + 'their words show as typed, to check');
        ok(await p.$$eval('#forBox label.pill, #forBox label.chk', x => x.every(e => e.getBoundingClientRect().height >= 43.5)), W + 'choices at least 44 px');
        ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + 'no sideways scroll');
        if (process.env.SHOTS) await p.locator('#before').screenshot({ path: `${process.env.SHOTS}/form-${w}.png` }); });
      ok(r === '{"name":"Test Aunt","permission":true,"lives_in_us":true,"how":"phone","read_back":true,"credit":"family"}', W + 'answers go beside the name', r);
      r = await send(async () => ok(await p.evaluate(() => !forOther.checked && forBox.hidden && !forName.value && !document.querySelector('#forBox input:checked')), W + 'nothing carried to the next one'));
      ok(r === 'null', W + 'an ordinary memory says nothing about it', r);
      r = await send(forThem); ok(r === '{"name":"Test Aunt","permission":true,"lives_in_us":true,"how":"other"}', W + 'unanswered is never an answer', r);
      r = await send(async () => { await forThem(); await p.check('#forRead'); await p.uncheck('#forOther'); }); ok(r === 'null', W + 'unticked before sending: nothing about them goes', r);
      // a sending an older page left half way, with a name and no answers: back to the form, and nothing goes
      const n = m.S.batches.length; await p.click('[data-kind=memory]'); await p.fill('#fMem', WORDS);
      await p.click('#next'); await p.waitForTimeout(300);
      const draft = f => p.evaluate(async f => { const d = await new Promise(r => { const o = indexedDB.open('ff-add', 1); o.onsuccess = () => r(o.result); }), q = r => new Promise(z => { r.onsuccess = () => z(r.result); });
        const k = (await q(d.transaction('kv').objectStore('kv').getAllKeys())).find(x => String(x).startsWith('contribution:v2:')), v = await q(d.transaction('kv').objectStore('kv').get(k));
        if (f) { Object.assign(v, f); await q(d.transaction('kv', 'readwrite').objectStore('kv').put(v, k)); } return { status: v.status, on: v.on_behalf_of || null, n: v.items.length, text: v.items[0]?.memory_text }; }, f);
      await draft({ status: 'sending', on_behalf_of: { name: 'Test Aunt' }, privacy: { living: 'no', children: 'no' } });
      await p.reload(); await p.waitForSelector('#form:not([hidden])'); await p.waitForTimeout(400);
      const d = await draft(); ok(m.S.batches.length === n && d.status === 'editing' && !d.on && d.n === 1 && d.text === WORDS && /new question/.test(await p.textContent('#count')), W + 'a half-sent one from the older page asks again, and keeps the words', JSON.stringify(d));
    } catch (e) { ok(false, W + 'stopped', e.message.slice(0, 300)); }
    ok(!errs.length, W + 'no page errors', errs.join(' | '));
  }));
  // the keeper's side: what was answered, what wasn't, and Counsel's instruction
  await keeper(br);
  await br.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
