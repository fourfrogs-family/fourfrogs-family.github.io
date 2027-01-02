/* Help search, the Ask us page and the Tell us card (Council, 2 Jan 2027). Nothing leaves this machine: every outside
   address is answered here or refused, and no email app opens.   node tools/faq/help_check.js   (from the repo root) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2' };
const FIRST = {   // what people typed in Council's 35 searches -> part of the first answer's title; '' = no answer yet, with a way to ask
  'locked out': 'lose access', 'password': 'lose access', 'sign in': 'lose access', 'lost password': 'lose access', 'I cannot sign in': 'lose access', "i can't sign in": 'lose access',
  'forgot password': 'lose access', 'pasword': 'lose access', 'remove a photo': 'correct or remove', 'remove me': 'correct or remove', 'take down': 'correct or remove', 'tak down': 'correct or remove',
  'add a photo': 'add a photo', 'gift code': 'payment or gift', 'refund': 'payment or gift', 'cancel': 'payment or gift', 'help with a payment': 'payment or gift', 'delete account': 'close my account',
  'how do i close my account': 'close my account', 'where is my invitation': 'join my family', 'lost my code': 'join my family', 'reference': 'follow up', 'follow up': 'follow up', 'keeper': 'invite relatives',
  'contact': 'listed here', 'i need a person': 'listed here', 'complaint': 'listed here', 'my mum died': 'someone dies', 'iphone': 'load', 'app': 'load', 'spanish': 'language', 'safety': 'about me appears',
  'AI': '', 'copyright': '', 'download': '' };
(async () => {
  const b = await chromium.launch(); let bad = 0;
  const say = (ok, t, got) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + t + (ok || got === undefined ? '' : '  ' + JSON.stringify(got))); };
  const open = async (w, server, big) => {   // server: 'now' | 'slow' | 'down' | 'no' (answers, then refuses the note) | 'lost' (the note leaves, no answer comes back)
    const c = await b.newContext({ viewport: { width: w, height: 800 }, reducedMotion: 'reduce' }), S = { sent: 0, mail: [] };
    await c.addInitScript(big => { if (big) localStorage.setItem('ff-bigger-text', '1'); window.FFCountry = { check: () => Promise.resolve(true) }; }, big);
    await c.route('**/*', async r => {
      const q = r.request(), u = new URL(q.url()), h = { 'access-control-allow-origin': '*' };
      if (u.host === 'script.google.com') {
        if (server === 'down') return r.abort(); if (server === 'slow') await new Promise(k => setTimeout(k, 900));
        if (q.method() === 'POST') { S.sent++; if (server === 'lost') return r.abort(); }
        return r.fulfill({ contentType: 'application/json', headers: h, body: JSON.stringify(q.method() === 'POST' && server === 'no' ? { ok: false } : { ok: true, version: 99, receipt: 'FF-TEST-0001' }) });
      }
      if (u.origin !== B) return r.abort();
      const f = path.join(process.cwd(), decodeURIComponent(u.pathname), u.pathname.endsWith('/') ? 'index.html' : '');
      return fs.existsSync(f) ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPE[f.split('.').pop()] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' });
    });
    const p = await c.newPage(); p.on('pageerror', e => say(false, 'page error', e.message));
    const cdp = await c.newCDPSession(p); await cdp.send('Page.enable'); cdp.on('Page.frameRequestedNavigation', e => { if (/^mailto:/.test(e.url)) S.mail.push(decodeURIComponent(e.url)); });
    return { c, p, S };
  };
  // search
  { const { c, p } = await open(1280, 'down'); await p.goto(B + '/faq/');
    for (const [q, want] of Object.entries(FIRST)) {
      await p.fill('#q', q); await p.press('#q', 'Enter');
      const g = await p.evaluate(() => ({ t: [...document.querySelectorAll('#results .card h3')].map(x => x.textContent), ask: !!document.querySelector('.count a[href="/faq/ask/"]'), tasks: document.querySelector('.tasks').offsetHeight > 0 }));
      say(g.tasks && (want ? (g.t[0] || '').includes(want) : !g.t.length && g.ask), 'search: ' + q, g); }
    // a word from an answer's own title always shows that answer (06 F-hs-a), unless more than eight have it
    const lost = await p.evaluate(async () => { const q = document.getElementById('q'), f = document.querySelector('.search'), out = [], stop = /^(what|when|where|will|with|does|have|from|that|them|they|this|your|dont|isnt|doesnt|cant|someone|something|just|there)$/;
      for (const x of JSON.parse(document.getElementById('faq-index').textContent)) for (const w of x.t.toLowerCase().replace(/[\u2019']/g, '').split(/[^a-z]+/)) { if (w.length < 4 || stop.test(w)) continue;
        q.value = w; f.requestSubmit(); const g = [...document.querySelectorAll('#results .card')].map(a => a.getAttribute('href')); if (!g.includes(x.u) && g.length < 8) out.push(w + ': ' + x.t); } return out; });
    say(!lost.length, 'a word from a title shows that answer', lost);
    await p.fill('#q', 'locked out'); await p.press('#q', 'Enter'); await p.click('#results .card'); await p.goBack();
    say(await p.inputValue('#q') === 'locked out' && await p.isVisible('#results'), 'Back shows the same search'); await c.close(); }
  // every Help page kind: nothing sideways, nothing small, Ask us in one place
  for (const w of [1280, 390, 320]) for (const big of [0, 1]) { const { c, p } = await open(w, 'down', big), at = new Set();
    for (const u of ['/faq/', '/faq/?q=locked+out', '/faq/?q=zzzz', '/faq/technical-help/', '/faq/q/what-if-i-lose-access-to-my-account/', '/faq/ask/?about=what-if-i-lose-access-to-my-account']) {
      await p.goto(B + u); await p.waitForTimeout(150);
      const g = await p.evaluate(() => { const r = (e => e && e.getBoundingClientRect())(document.querySelector('.ask-us'));
        return { side: document.documentElement.scrollWidth - innerWidth, ask: r && [r.left, r.top, r.width].map(Math.round).join(),
          cut: [...document.querySelectorAll('.sub *')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.matches('.pw')).map(e => e.className),
          small: [...document.querySelectorAll('main a,main button,.sub a,.sub button,main input')].filter(e => e.offsetParent && !e.closest('.answer p:not(.teach),.steps,.count,.addr') && e.getBoundingClientRect().height < 43.5).map(e => e.textContent) }; });
      if (g.ask) at.add(g.ask); say(g.side <= 0 && !g.cut.length && !g.small.length, `${w}${big ? ' bigger' : ''} ${u}`, g); }
    say(at.size === 1, `${w}${big ? ' bigger' : ''} Ask us stays in one place`, [...at]); await c.close(); }
  // Ask us
  { const { c, p, S } = await open(390, 'down'); await p.goto(B + '/faq/q/what-if-a-page-wont-load/'); await p.click('.teach a');
    say((await p.textContent('#ask-about b')) === 'What if a page won\u2019t load?', 'a correction carries the title'); await p.click('.askf .btn');
    say(!S.mail.length && await p.isVisible('#ask-err') && await p.evaluate(() => document.activeElement.id) === 'ask-msg', 'a blank message opens nothing');
    await p.fill('#ask-msg', 'Made up & tested'); await p.click('.askf .btn'); await p.waitForTimeout(200);
    say(S.mail.length === 1 && /subject=Correction: What if a page/.test(S.mail[0]) && /body=Made up & tested$/.test(S.mail[0]), 'the draft has the title and the words', S.mail);
    await p.click('#ask-about button'); await p.click('.askf .btn'); await p.waitForTimeout(200); say(/subject=A question/.test(S.mail[1]), 'the title can be removed', S.mail);
    await p.goto(B + '/faq/ask/?about=%3Cb%3Ex'); say(!await p.isVisible('#ask-about'), 'an unknown title in the address shows nothing'); await c.close(); }
  // Tell us: the card never changes by itself, and never opens email by itself
  const look = p => p.evaluate(() => JSON.stringify([...document.querySelectorAll('.fffd-go,.fffd-cancel,.fffd-how')].map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.x, r.y, r.width, r.height]; })));
  for (const w of [1280, 390, 320]) for (const big of [0, 1]) for (const how of ['now', 'slow', 'down']) { const { c, p } = await open(w, how, big);
    await p.goto(B + '/faq/'); await p.waitForFunction(() => window.FFFeedback); await p.evaluate(() => FFFeedback.open()); const a = await look(p); await p.waitForTimeout(how === 'slow' ? 1200 : 300); const z = await look(p);
    say(a === z && JSON.parse(a)[0][0] === 'Send message', `Tell us ${w}${big ? ' bigger' : ''} ${how}: still`, [a, z]); await c.close(); }
  for (const [how, want, sent] of [['now', /We got your note/, 1], ['slow', /We got your note/, 1], ['down', /can't send this from the site/, 0], ['no', /didn't send/, 1], ['lost', /couldn't tell if that arrived/, 1]]) { const { c, p, S } = await open(390, how);
    await p.goto(B + '/faq/'); await p.waitForFunction(() => window.FFFeedback); await p.evaluate(() => FFFeedback.open()); const x = JSON.parse(await look(p))[1];
    await p.fill('#fffd-note', 'Made-up note'); await p.click('.fffd-go'); await p.waitForFunction(() => /We got your note|Your words are still here/.test(document.querySelector('.fffd').textContent));
    const t = await p.textContent('.fffd'); say(want.test(t) && S.sent === sent && !S.mail.length, `Tell us send, ${how}`, [t.slice(-260), S]);
    if (how === 'down') { const y = JSON.parse(await look(p)); say(y[0][0] === 'Send message' && y[1][1] === x[1] && await p.inputValue('#fffd-note') === 'Made-up note', 'the words and buttons stay after a failed send', [x, y]);
      await p.click('.fffd-how a'); await p.waitForTimeout(200); say(/Made-up note/.test(S.mail[0]), 'Email instead takes the words along', S.mail); }
    await c.close(); }
  await b.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
