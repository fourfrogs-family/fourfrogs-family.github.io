/* Signed-out visitors never see a real family's name on /app/ or /add/ (Council review item 6, 31 Dec 2026), and everyone
   with a family link, card, codeword or account still gets where they were going. SIMULATED; nothing is sent.
     node tools/add/signed_out_names_check.js [--shots DIR]
   The codeword test uses a made-up codeword sealed here, never a real one. */
const { chromium } = require('playwright'), H = require('./harness'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const B = 'https://fourfrogs.family', shots = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
const NAMES = /Georgeson|Hiam|Harris|Ledford|Berg\b|Rosenow|Lunsford|Gibson/i;
function sealed(words) {   // same format as tools/codeword/build_codewords.py, with few rounds
  const salt = crypto.randomBytes(16), e = Object.entries(words).map(([w, p]) => { const dk = crypto.pbkdf2Sync(w, salt, 1000, 48, 'sha256'), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', dk.subarray(16), iv);
    return [dk.subarray(0, 16).toString('hex'), iv.toString('hex'), Buffer.concat([c.update(p.padEnd(32)), c.final(), c.getAuthTag()]).toString('hex')]; });
  return 'window.FF_CODEWORDS=' + JSON.stringify({ salt: salt.toString('hex'), iter: 1000, e }) + ';';
}
const WORDS = sealed({ testfrontdoor: '/georgeson-hiam/', testcard: '/clint/#gibson', testplain: '/hiam/' });
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const f of ['index.html', 'app/index.html', 'add/add.js']) for (const m of fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').matchAll(/\/(assets\/codeword\/[\w-]+\.js)\?v=(\w+)/g)) {   // rebuilt codewords must be restamped in all three
    const src = fs.readFileSync(path.join(__dirname, '../..', m[1])), h = ['sha256', 'sha1'].map(t => crypto.createHash(t).update(src).digest('hex').slice(0, 8)); if (!h.includes(m[2])) { /* the homepage builder stamps with sha1 */ bad++; console.log('FAIL stale stamp in ' + f + ': ' + m[1]); } }
  const run = async (name, steps, opt = {}) => {
    const { ctx, page } = await H.open(b, { target: 'mock', persona: null, ...opt }), errs = []; page.on('pageerror', e => errs.push(e.message));
    await ctx.route('**/assets/codeword/codewords.js*', r => r.fulfill({ contentType: 'text/javascript', body: WORDS }));
    const ok = (label, c, got) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + name + ' · ' + label + (c ? '' : ' ' + JSON.stringify(got))); };
    const all = () => page.evaluate(() => document.title + ' ' + document.documentElement.innerText + ' ' + [...document.querySelectorAll('main *')].map(e => [...e.attributes].map(a => a.value).join(' ')).join(' ') + ' ' + document.querySelector('main').textContent);
    const word = async w => { await page.fill('#cw-word', w); await page.click('#cw-go'); };
    const at = async re => { await page.waitForURL(re, { timeout: 9000, waitUntil: 'commit' }).catch(() => {}); return re.test(page.url()); };
    const store = o => page.addInitScript(x => { if (!sessionStorage.getItem('t-set')) { sessionStorage.setItem('t-set', '1'); for (const k in x) localStorage.setItem(k, x[k]); } }, o);
    try { await steps({ ctx, page, ok, all, word, at, store }); } catch (e) { bad++; console.log('FAIL ' + name + ' · ' + e.message.split('\n')[0]); }
    ok('no page errors', !errs.length, errs); await ctx.close();
  };
  const open = async (page, u, ref) => { await page.goto(B + u, ref ? { referer: B + ref } : {}); };
  const jobs = [
    run('fresh /app/', async ({ page, ok, all, word, at }) => { await open(page, '/app/?source=app'); await page.waitForSelector('#choose:not([hidden])'); const t = await all();
      ok('no family names, visible or hidden', !NAMES.test(t), t.match(NAMES)); ok('no empty family list', await page.isHidden('#fams')); ok('example family offered', /example family/.test(t));
      await word('nosuchword'); await page.waitForSelector('#cw-msg.bad'); ok('a wrong codeword names nobody', !NAMES.test(await all()));
      await word('testfrontdoor'); ok('codeword opens the family', await at(/\/georgeson-hiam\//), page.url());
      await open(page, '/app/'); ok('next start opens it again', await at(/\/georgeson-hiam\//), page.url());
      await open(page, '/app/?choose'); await page.waitForSelector('#fams a'); const f = await page.$$eval('#fams a', a => a.map(x => x.textContent)); ok('choices show only the family opened here', f.length === 1 && f[0] === 'Georgeson–Hiam family', f); }),
    run('/app/ after a card', async ({ page, ok, at }) => { await open(page, '/clint/'); await at(/harris-ledford-archive\/wheel/); await open(page, '/app/'); ok('opens that family', await at(/\/harris-ledford-archive\//), page.url()); }),
    run('/app/ on a phone that chose before', async ({ page, ok, at, store }) => { await store({ 'ff-app-family': '/harris-ledford-archive/' }); await open(page, '/app/'); ok('still opens it', await at(/\/harris-ledford-archive\//), page.url()); }),
    run('/app/ with a bad saved address', async ({ page, ok, store }) => { await store({ 'ff-app-family': '//evil.example/' }); await open(page, '/app/'); await page.waitForSelector('#choose:not([hidden])'); ok('asks instead', /\/app\/$/.test(page.url()), page.url()); }),
    run('fresh /add/', async ({ page, ok, all, word, at }) => { await open(page, '/add/'); await page.waitForSelector('#cw-word'); const t = await all();
      ok('no family names, visible or hidden', !NAMES.test(t), t.match(NAMES)); ok('no radio list', !await page.$('input[name=gfam]')); ok('sign in and example offered', /sign in/.test(t) && /example family/.test(t));
      await word('testfrontdoor'); ok('codeword opens that family’s Add something', await at(/\/georgeson-hiam\/add\.html/), page.url()); await page.waitForSelector('#gName'); ok('asks for a name, for that family', /Georgeson–Hiam/.test(await page.textContent('#out h2'))); }),
    run('/add/ with a card codeword', async ({ page, ok, word, at }) => { await open(page, '/add/'); await page.waitForSelector('#cw-word'); await word('testcard'); ok('opens Add something', await at(/\/harris-ledford-archive\/add\.html/), page.url()); await page.waitForSelector('#gName'); }),
    run('/add/ from a family page', async ({ page, ok }) => { await open(page, '/add/', '/harris-ledford-archive/wheel.html'); await page.waitForSelector('#gName'); const h = await page.textContent('#out h2'); ok('goes by that family', /Harris–Ledford/.test(h), h); }),
    run('/add/ from a Wheel card link', async ({ page, ok }) => { await open(page, '/add/?archive=GH&person=P014&kind=memory'); await page.waitForSelector('#gName'); const h = await page.textContent('#out h2'); ok('goes by that family', /Georgeson–Hiam/.test(h), h); }),
    run('/add/ after opening one family', async ({ page, ok, store }) => { await store({ 'ff-family-lines:/georgeson-hiam/': '{}' }); await open(page, '/add/'); await page.waitForSelector('#gName'); const r = await page.$$eval('.gfam label', l => l.map(x => x.textContent.trim()));
      ok('shows that family only', r.length === 1 && /Georgeson–Hiam/.test(r[0]), r); await page.click('#gOther'); ok('Another family asks for the codeword', await page.isVisible('#cw-word') && !NAMES.test(await page.textContent('#out'))); }),
    run('/add/ from the example family', async ({ page, ok, all }) => { await open(page, '/add/', '/mustermann-vandersample/wheel.html'); await page.waitForSelector('#out:not([hidden])'); const t = await all(); ok('stays practice only, no names', /made up/.test(t) && !NAMES.test(t), t.slice(0, 200)); }),
    run('card address', async ({ page, ok, at }) => { await open(page, '/hiam-berg/'); ok('postcard still opens its Wheel', await at(/georgeson-hiam\/wheel\.html\?share=hiam/), page.url()); }),
  ];
  for (const u of ['/app/', '/add/']) for (const w of [1440, 800, 390, 320]) for (const big of [0, 1]) jobs.push(run(`${u} ${w}px${big ? ' Bigger' : ''}`, async ({ page, ok, store }) => {
    await page.setViewportSize({ width: w, height: w > 700 ? 900 : 780 }); if (big) await page.addInitScript(() => { const f = () => document.documentElement && document.documentElement.classList.add('ff-big'); f(); document.addEventListener('DOMContentLoaded', f); });
    await open(page, u); await page.waitForSelector('#cw-word', { state: 'visible' });
    const m = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, small: [...document.querySelectorAll('main a,main button,main input')].filter(e => e.offsetParent && e.getBoundingClientRect().height < 43.5).map(e => e.textContent) }));
    ok('fits, nothing under 44 px', m.over <= 0 && !m.small.length, m); if (shots) await page.screenshot({ path: path.join(shots, `${u.replace(/\//g, '')}-${w}${big ? '-big' : ''}.png`) }); }));
  await Promise.all(jobs); await b.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})();
