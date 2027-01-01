#!/usr/bin/env node
/* Signing in brings you back to the admin page you opened (Council fix 7, 31 Dec 2026). Walks the real /admin/ and /sign-in/
   pages from this checkout with a made-up sign-in service and made-up records from the platform checkout. No network.
   Usage: node tools/admin/signin_return_test.js        (FF_PLATFORM=path when platform isn't beside this repo) */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), PT = path.join(process.env.FF_PLATFORM || path.join(ROOT, '../platform'), 'tests/admin');
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
// A sign-in service that remembers its state in this tab: out -> password -> (2-step) -> in.
const AUTH = `;(()=>{const c0=window.supabase.createClient,K='test-auth',S=()=>JSON.parse(sessionStorage.getItem(K)||'{}'),W=v=>sessionStorage.setItem(K,JSON.stringify(v));
window.supabase.createClient=(...x)=>{const cl=c0(...x),f=cl.from;Object.assign(cl.auth,{getSession:async()=>({data:{session:S().who?{user:{id:'u1',user_metadata:{}}}:null}}),
 signInWithPassword:async({email})=>{W({who:email.startsWith('halfway')?'admin':email.split('@')[0],two:false});return {error:null};},signOut:async()=>{W({});return {};}});
 cl.auth.mfa={getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:S().two?'aal2':'aal1',nextLevel:S().who==='admin'?'aal2':'aal1'}}),listFactors:async()=>({data:{totp:[{id:'f',status:'verified'}]}}),
  challengeAndVerify:async({code})=>{if(code!=='123456')return {error:{code:'bad'}};W({...S(),two:true});return {error:null};}};
 cl.from=t=>{if(t==='desk_office'&&!(S().who==='admin'&&S().two)){const p={select:()=>p,eq:()=>p,order:()=>p,limit:()=>p,then:r=>r({data:[],error:null})};return p;}return f.call(cl,t);};return cl;};})();`;
const LIB = fs.readFileSync(path.join(PT, 'stub-supabase.js'), 'utf8') + ';' + fs.readFileSync(path.join(PT, 'council-fixtures.js'), 'utf8') + AUTH;
const id = (p, n) => p + '0000000-0000-4000-8000-' + String(n).padStart(12, '0'), KEY = 'fff-admin-next', X = 'e0000000-0000-4000-8000-000000000009';
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
{ // Security R2: the two pages must accept exactly the same page names
  const pat = f => (fs.readFileSync(path.join(__dirname, '../..', f), 'utf8').match(/\/\^\[a-z\]\+\(.*?\$\/i(?=\.test\()/g) || []);
  const a = pat('admin/index.html'), b = pat('sign-in/sign-in.js');
  ok(a.length === 1 && b.length === 1 && a[0] === b[0], 'the admin and the sign-in page use the same page-name pattern'); }
(async () => {
  const b = await chromium.launch(), errs = [], asked = [];
  const tab = async (w = 1366) => { const c = await b.newContext({ viewport: { width: w, height: 800 } }), p = await c.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', e => errs.push(p.url() + ' ' + e));
    await c.route('**/*', r => { const q = r.request(), u = new URL(q.url()); asked.push(q.url().split('#')[0] + ' ' + (q.headers().referer || ''));
      if (u.hostname === 'script.google.com') return r.fulfill({ body: '{"buttons":{}}', contentType: 'application/json' });
      if (u.hostname !== 'fourfrogs.family') return r.abort();
      if (/supabase-2/.test(u.pathname)) return r.fulfill({ body: LIB, contentType: 'text/javascript' });
      let f = path.join(ROOT, u.pathname); if (f.endsWith('/')) f += 'index.html';
      return fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[f.split('.').pop()] || 'application/octet-stream' }) : r.fulfill({ status: 404, body: '' }); });
    return p; };
  const at = p => { const u = new URL(p.url()); return u.pathname + u.search + u.hash; }, saved = p => p.evaluate(k => sessionStorage.getItem(k), KEY);
  const openOut = async (p, h) => { await p.goto('https://fourfrogs.family/admin/' + (h ? '#' + h : '')); await p.waitForSelector('#gateMsg a'); };
  const password = async (p, who) => { await p.fill('#email', who + '@example.test'); await p.fill('#pw', 'made-up-words-1'); await p.press('#pw', 'Enter'); };
  const code = async p => { await p.waitForSelector('#code'); await p.fill('#code', '123456'); await p.press('#code', 'Enter'); await p.waitForURL(/\/admin\//); await p.waitForTimeout(500); };
  const all = async (h, w) => { const p = await tab(w); await openOut(p, h); await p.click('#gateMsg a'); await p.waitForURL(/sign-in/); const s = at(p); await password(p, 'admin'); await code(p); return [p, s]; };

  const good = { 'requests/': id('b', 1), 'cases/': id('d', 2), 'accounts/': id('a', 4), 'archives/': 'TADL', 'money/': id('c', 1) };
  await Promise.all(Object.entries(good).map(async ([v, k]) => { const [p, s] = await all(v + k); const m = await p.locator('#main').innerText();
    ok(at(p) === '/admin/#' + v + k && s === '/sign-in/' && m.length > 80 && !/not found|couldn’t (open|load)/i.test(m) && await saved(p) === null, `${v} record: password, 2-step, then that record; nothing left behind`); }));
  await Promise.all([['accounts/' + id('a', 4) + '/activity', 0], ['money/late', 390], ['content/faq-12', 0], ['requests', 0]].map(async ([h, w]) => { const [p] = await all(h, w || 1366); ok(at(p) === '/admin/#' + h, `#${h.slice(0, 14)} comes back${w ? ' on a phone' : ''}`); }));
  { const [p] = await all(''); ok(/^\/admin\/(#home)?$/.test(at(p)), 'nothing asked for: Home'); }
  { const [p] = await all('people'); ok(at(p) === '/admin/#accounts', 'an old practice link still lands on the real page'); }
  { const p = await tab(); await openOut(p, 'search/fern'); ok(await saved(p) === null && at(p) === '/admin/#search', 'search words are never kept'); }

  // The record can't be shown: say so, with a way to the list
  await Promise.all(['requests/' + X, 'cases/' + X, 'accounts/' + X, 'archives/ZZZZ', 'money/' + X].map(async h => { const [p] = await all(h); const v = h.split('/')[0], m = await p.locator('#main').innerText();
    ok(at(p) === '/admin/#' + h && /isn’t|no longer|not found|couldn’t|there’s no|can’t/i.test(m) && await p.locator(`#main a[href="#${v}"]`).count() > 0, `${v}: a record that isn’t there is explained, with a link to the list | ${m.replace(/\s+/g, ' ').slice(0, 130)}`); }));

  // Password only, wrong person, changed their mind
  { const p = await tab(); await openOut(p, 'cases/' + id('d', 2)); await p.click('#gateMsg a'); await p.waitForURL(/sign-in/); await password(p, 'admin'); await p.waitForSelector('#code');
    await p.fill('#code', '000000'); await p.press('#code', 'Enter'); await p.waitForTimeout(200); ok(at(p) === '/sign-in/', 'a wrong code goes nowhere'); await p.goto('https://fourfrogs.family/admin/#cases/' + id('d', 2)); await p.waitForSelector('#gateMsg a');
    ok(await p.locator('#shellBox').isHidden(), 'password without 2-step: the admin stays closed'); await p.click('#gateMsg a'); await code(p); ok(at(p) === '/admin/#cases/' + id('d', 2), 'finishing 2-step then opens the case'); }
  { const p = await tab(); await openOut(p, 'cases/' + id('d', 2)); await p.click('#gateMsg a'); await p.waitForURL(/sign-in/); await password(p, 'una'); await p.waitForURL(/\/account\//); ok(await saved(p) === null, 'someone else signs in: My account, and the page is forgotten'); }
  { const p = await tab(); await openOut(p, 'cases/' + id('d', 2)); await p.click('#gateMsg a'); await p.waitForURL(/sign-in/); await password(p, 'admin'); await p.waitForSelector('#code'); await p.click('#mfaOut'); await p.waitForTimeout(400); ok(await saved(p) === null, 'signing out at the 2-step screen forgets the page'); }
  { const [p] = await all('cases/' + id('d', 2)); await p.click('#signOut'); await p.waitForURL(/sign-in/); await p.waitForTimeout(300); ok(await saved(p) === null && at(p) === '/sign-in/', 'signing out of the admin keeps nothing'); }

  // Tampered, old or broken values only ever open the admin's front page
  const now = Date.now(), bad = { 'another site': { h: '//evil.test', t: now }, 'a script': { h: 'javascript:alert(1)', t: now }, 'a path': { h: '../account/', t: now }, 'markup': { h: 'cases/<img>', t: now }, 'spaces': { h: 'search/fern croaker', t: now }, 'not text': { h: ['cases'], t: now }, 'too long': { h: 'cases/' + 'a'.repeat(80), t: now }, 'too old': { h: 'cases', t: now - 19e5 }, 'the future': { h: 'cases', t: now + 9e5 }, 'no time': { h: 'cases' }, 'broken': '{' };
  await Promise.all(Object.entries(bad).map(async ([n, v]) => { const p = await tab(); await p.goto('https://fourfrogs.family/sign-in/'); await p.evaluate(([k, v]) => sessionStorage.setItem(k, v), [KEY, typeof v === 'string' ? v : JSON.stringify(v)]);
    await password(p, 'admin'); await code(p); ok(/^\/admin\/(#home)?$/.test(at(p)) && await saved(p) === null, `saved value is ${n}: opens Home`); }));

  ok(!asked.some(a => /0000000-0000-4000/.test(a)), 'no record number in any web address or referrer sent');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2)); console.log(`${pass} passed, ${fail} failed`); await b.close(); process.exit(fail ? 1 : 0);
})();
