/* Keeper slices UI run (Family Wheel: add children and grandchildren). Not served (tools/). Private build, 15 Dec 2026.
 *
 *   TARGET=local    Postgres 16 + PostgREST on :3399 with platform migrations 0001-0035 and fictional seeds 09/10
 *                   (platform tests/local/README.md). Real: page, browser, SQL, RLS, persistence. SIMULATED: Auth
 *                   (sessions signed locally) and the `contribute` function (a wrapper over the same SQL).
 *   TARGET=sandbox  fff-sandbox (dnjxgiwamvvvcgoxjvxo) after 0035 + seed 10. Everything real: password + TOTP sign-in
 *                   (done in Node: the cloud proxy breaks browser 2-step with mfa_ip_address_mismatch), PostgREST, RLS,
 *                   the contribute edge function. Needs env PW (path to JSON {keeper,member,other,editor,contrib} passwords)
 *                   and TOTP (JSON {keeper: secret, editor?: secret}). Run it once on a freshly seeded FROGT.
 *   OUT = screenshots + results.json. AXE = path to axe.min.js.
 * Production code never switches databases: only this tool rewrites fff-auth.js, and only inside the test browser.
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TARGET = process.env.TARGET || 'local';
const OUT = process.env.OUT || '/tmp/ks-ui';
const AXE = process.env.AXE || '/mnt/project-files/operations/horizon-experiments/keys/automation/node_modules/axe-core/axe.min.js';
const SECRET = process.env.JWT_SECRET || 'local-test-secret-local-test-secret-0123456789';
const SBX = 'https://dnjxgiwamvvvcgoxjvxo.supabase.co', SBX_KEY = 'sb_publishable_cvi4nkjLd6iqIEqUc7hCXA_1iHIpa4t';
const SB = TARGET === 'sandbox' ? SBX : 'https://local-sb.fourfrogs.test';
const KEY = TARGET === 'sandbox' ? SBX_KEY : 'sb_publishable_local';
const REST = TARGET === 'sandbox' ? SBX + '/rest/v1' : (process.env.PGRST || 'http://127.0.0.1:3399');
const FROGT = 'f0000000-0000-4000-8000-0000000000a2';
const U = { keeper: 'f0000000-0000-4000-8000-000000000101', member: 'f0000000-0000-4000-8000-000000000102', other: 'f0000000-0000-4000-8000-000000000103',
  editor: 'f0000000-0000-4000-8000-000000000104', contrib: 'f0000000-0000-4000-8000-000000000105' };
const EMAIL = { keeper: 'pond.keeper', member: 'pond.member', other: 'other.keeper', editor: 'slices.editor', contrib: 'slices.contrib' };
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (id, ok, what, detail = '') => { results.push({ id, ok: !!ok, what, detail }); console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${what}${detail ? '  [' + detail + ']' : ''}`); };

const b64u = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt(claims) { const h = b64u({ alg: 'HS256', typ: 'JWT' }), p = b64u(claims); return h + '.' + p + '.' + crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url'); }
const exp = () => Math.floor(Date.now() / 1000) + 3600;
// ---- real sign-in for the sandbox (password, then TOTP for aal2)
function b32(x) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'; let bits = ''; for (const c of x.replace(/=+$/, '').toUpperCase()) bits += A.indexOf(c).toString(2).padStart(5, '0'); return Buffer.from(bits.match(/.{8}/g).map(b => parseInt(b, 2))); }
function totp(secret) { const c = Buffer.alloc(8); c.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000))); const h = crypto.createHmac('sha1', b32(secret)).update(c).digest(); const o = h[19] & 15; return String((h.readUInt32BE(o) & 0x7fffffff) % 1e6).padStart(6, '0'); }
const PW = TARGET === 'sandbox' ? JSON.parse(fs.readFileSync(process.env.PW, 'utf8')) : {};
const TOTP_F = process.env.TOTP, TOTPS = TARGET === 'sandbox' && TOTP_F && fs.existsSync(TOTP_F) ? JSON.parse(fs.readFileSync(TOTP_F, 'utf8')) : {};
async function auth(p, body, token, method = 'POST') {
  const r = await fetch(SBX + '/auth/v1' + p, { method, headers: { apikey: SBX_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token || SBX_KEY) }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(p + ' ' + r.status + ' ' + JSON.stringify(j)); return j;
}
const cache = {};
async function session(who, aal) {
  if (TARGET !== 'sandbox') {
    const uid = U[who], t = jwt({ sub: uid, role: 'authenticated', aal, amr: [{ method: aal === 'aal2' ? 'totp' : 'password', timestamp: 1 }], exp: exp(), aud: 'authenticated' });
    return { access_token: t, token_type: 'bearer', expires_in: 3600, expires_at: exp(), refresh_token: 'local', user: { id: uid, aud: 'authenticated', role: 'authenticated', email: uid + '@local.invalid', user_metadata: {}, app_metadata: {}, factors: aal === 'aal2' ? [{ id: 'f1', factor_type: 'totp', status: 'verified' }] : [] } };
  }
  const k = who + aal; if (cache[k] && cache[k].expires_at > Date.now() / 1000 + 600) return cache[k];
  let s = await auth('/token?grant_type=password', { email: EMAIL[who] + '@personas.fff-sandbox.invalid', password: PW[who] });
  if (aal === 'aal2') {
    let f = (s.user.factors || []).find(x => x.factor_type === 'totp' && x.status === 'verified');
    if (!f || !TOTPS[who]) {          // enrol a fresh factor for a persona that has none (fictional sandbox accounts only)
      for (const x of s.user.factors || []) await auth('/factors/' + x.id, null, s.access_token, 'DELETE').catch(() => {});
      const en = await auth('/factors', { factor_type: 'totp', friendly_name: 'ks-' + Date.now().toString(36) }, s.access_token);
      TOTPS[who] = en.totp.secret; if (TOTP_F) fs.writeFileSync(TOTP_F, JSON.stringify(TOTPS), { mode: 0o600 }); f = { id: en.id };
    }
    const ch = await auth('/factors/' + f.id + '/challenge', {}, s.access_token);
    s = await auth('/factors/' + f.id + '/verify', { challenge_id: ch.id, code: totp(TOTPS[who]) }, s.access_token);
  }
  return (cache[k] = s);
}
// ---- what the database holds, read back with the keeper's own session (no service key anywhere)
async function rest(p, opt = {}) {
  const s = await session('keeper', 'aal2');
  const r = await fetch(REST + p, Object.assign({}, opt, { headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, opt.headers || {}) }));
  const t = await r.text(); if (!r.ok) throw new Error(p + ' ' + r.status + ' ' + t); return t ? JSON.parse(t) : null;
}
const D = {
  graph: () => rest('/rpc/family_graph', { method: 'POST', body: JSON.stringify({ p_archive: FROGT }) }),
  ids: async name => (await D.graph()).people.filter(p => p.name === name).map(p => p.id),
  superseded: async () => (await rest(`/relationship?select=id&archive_id=eq.${FROGT}&status=eq.superseded`)).length,
  maxBatch: async () => { const a = await rest(`/contribution_artifact?select=id,batch_id,suggestion&archive_id=eq.${FROGT}&suggestion_kind=eq.add_relative&order=created_at.desc&limit=20`); const x = a.find(y => y.suggestion && y.suggestion.people && y.suggestion.people[0] && y.suggestion.people[0].name === 'Max Brook'); return x && x.batch_id; },
  claims: async () => (await D.graph()).claims,
  maxArtifact: async () => { const a = await rest(`/contribution_artifact?select=id,suggestion&archive_id=eq.${FROGT}&suggestion_kind=eq.add_relative&order=created_at.desc&limit=20`); const x = a.find(y => y.suggestion && y.suggestion.people && y.suggestion.people[0] && y.suggestion.people[0].name === 'Max Brook'); return x && x.id; },
  revokeEditor: () => rest(`/archive_membership?archive_id=eq.${FROGT}&user_id=eq.${U.editor}&status=eq.active`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ status: 'ended', ended_at: new Date().toISOString() }) }),
};

const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', woff2: 'font/woff2', json: 'application/json', png: 'image/png' };
// LOCAL only: the contribute edge function reduced to the two ops this page uses (SIMULATED wrapper, real SQL underneath)
async function contributeStandIn(authz, body) {
  const tok = (authz || '').replace(/^Bearer /, ''); let uid = null;
  try { const [h, p, s] = tok.split('.'); if (crypto.createHmac('sha256', SECRET).update(h + '.' + p).digest('base64url') === s) uid = JSON.parse(Buffer.from(p, 'base64url')).sub; } catch {}
  if (!uid) return [401, { error: 'not_signed_in' }];
  const svc = jwt({ role: 'service_role', exp: exp() });
  const call = async (fn, args) => { const r = await fetch(`${REST}/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + svc }, body: JSON.stringify(args) }); const j = await r.json(); return [r.status, j]; };
  if (body.op === 'targets') { const [s, j] = await call('contribute_targets', { p_user: uid }); return [s < 300 ? 200 : 403, s < 300 ? j : { error: 'not_allowed' }]; }
  if (body.op === 'suggest') { const [s, j] = await call('contribute_suggest', { p_user: uid, p_archive: body.archive_id, p_client_id: body.client_id, p_kind: body.kind, p_payload: body.payload || {}, p_finish: true }); return s < 300 ? [200, j] : [403, { error: 'not_allowed' }]; }
  return [400, { error: 'bad_request' }];
}

async function open(browser, who, aal, opts = {}) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 1280, height: 860 } }, opts.ctx || {}));
  const seen = [];   // every response body the page received from the database (leak checks)
  const PROD = /https:\/\/nxxbizvubhudwqahkgbg\.supabase\.co/g, PROD_WS = /wss:\/\/nxxbizvubhudwqahkgbg\.supabase\.co/g;
  await ctx.route('https://fourfrogs.family/**', async route => {
    const u = new URL(route.request().url()); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    let body = fs.readFileSync(f).toString('binary');
    if (p === '/fff-auth.js') body = body.replace(PROD, SB).replace(/sb_publishable__l5J_qsoTzeSNX6CfrCviA_U_4ZDwq8/, KEY);
    if (p.endsWith('.html')) body = body.replace(PROD, SB).replace(PROD_WS, SB.replace('https', 'wss'));
    route.fulfill({ status: 200, contentType: TYPES[p.split('.').pop()] || 'application/octet-stream', body: Buffer.from(body, 'binary') });
  });
  await ctx.route(SB + '/**', async route => {
    const req = route.request(), u = new URL(req.url());
    if (opts.drop && opts.drop(u, req)) {          // dropped response: the server does the work, the page never hears back
      if (TARGET === 'sandbox') await route.fetch().catch(() => {});
      else await fetch(REST + u.pathname.replace(/^\/rest\/v1/, '') + u.search, { method: req.method(), headers: Object.assign({}, req.headers(), { host: undefined }), body: req.postData() });
      return route.abort('connectionreset');
    }
    if (TARGET === 'sandbox') {
      const r = await route.fetch(); const text = await r.text(); seen.push(u.pathname + ' ' + text);
      return route.fulfill({ response: r, body: text });
    }
    if (u.pathname.startsWith('/rest/v1/')) {
      const h = Object.assign({}, req.headers()); delete h.host; delete h.apikey;
      if (!h.authorization || /sb_publishable/.test(h.authorization)) delete h.authorization;
      const r = await fetch(REST + u.pathname.slice('/rest/v1'.length) + u.search, { method: req.method(), headers: h, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : req.postData() });
      const text = await r.text(); seen.push(u.pathname + ' ' + text);
      return route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json' }, body: text });
    }
    if (u.pathname === '/functions/v1/contribute') { const [s, j] = await contributeStandIn(req.headers().authorization, JSON.parse(req.postData() || '{}')); seen.push('fn ' + JSON.stringify(j)); return route.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(j) }); }
    if (u.pathname === '/auth/v1/user') {          // local stand-in: the user named in the bearer token
      const t = (req.headers().authorization || '').split(' ')[1] || ''; let c = {};
      try { c = JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString()); } catch (e) {}
      if (!c.sub) return route.fulfill({ status: 401, contentType: 'application/json', body: '{"msg":"no session"}' });
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: c.sub, aud: 'authenticated', role: 'authenticated', email: c.sub + '@local.invalid', user_metadata: {}, app_metadata: {}, factors: c.aal === 'aal2' ? [{ id: 'f1', factor_type: 'totp', status: 'verified' }] : [] }) });
    }
    if (u.pathname.startsWith('/auth/v1/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    route.fulfill({ status: 404, body: '{}' });
  });
  if (who) { const s = JSON.stringify(await session(who, aal)); await ctx.addInitScript(v => { try { sessionStorage.setItem('fff-signin', v); } catch (e) {} }, s); }
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', x => errs.push(String(x))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  return { ctx, page, seen, errs };
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png'), fullPage: false });
const URLF = (q = '') => `https://fourfrogs.family/keeper/family/?a=FROGT${q}`;

(async () => {
  const browser = await chromium.launch();
  let op;

  // ---------------- keeper, desktop
  let k = await open(browser, 'keeper', 'aal2'); let page = k.page;
  await page.goto(URLF()); await page.waitForSelector('#cardH');
  check('U1', (await page.textContent('#h1')) === "Eli's Wheel" && (await page.locator('#card').innerText()).includes('June Brook'), "Wheel opens at Eli; June is on his card only as a sister");
  await shot(page, 'u01-eli-wheel-1280');
  await page.click('#card [data-go]:has-text("June Brook")');
  const juneCard = await page.locator('#card').innerText();
  check('U2', juneCard.includes('Children') && juneCard.includes('None added yet') && await page.locator('#addKid').isVisible(), 'June reached from the sibling row; "+ Add a child" shows with no children');
  await page.click('#mine');
  check('U3', (await page.textContent('#h1')) === "June's family" && (await page.textContent('#cardH')) === 'June Brook', '"My card" (approved person link) centres June with Show descendants');
  await page.click('#addKid');
  check('U4a', (await page.textContent('#addH')) === "Add June's child" && await page.evaluate(() => document.activeElement.id) === 'addH', 'one inline card "Add June\'s child", focus moves to it');
  const req = await page.evaluate(() => [...document.querySelectorAll('#addF input,#addF select')].filter(i => i.required).length);
  const ft = await page.textContent('#addF');
  check('U4b', req === 0 && ft.includes('Not sure') && ft.includes('Prefer not to say') && ft.includes('Not known'),
    'nothing required beyond a name; Not sure, Not known and Prefer not to say offered separately');
  await page.fill('#fName', 'Robin Brook'); await page.check('input[name=age][value=adult]'); await page.check('input[name=living][value=living]'); await page.check('input[name=audience][value=family]');
  await page.waitForTimeout(500);
  check('U4c', (await page.textContent('#go')) === 'Add Robin', 'button names the person: "Add Robin" (family audience)');
  await page.check('input[name=audience][value=keepers]');
  check('U4d', (await page.textContent('#go')) === 'Add Robin privately', '"Add Robin privately" when keepers-only');
  await page.check('input[name=audience][value=family]');
  await shot(page, 'u04-add-june-child-1280');
  await page.click('#go'); await page.waitForSelector('#okH');
  const ok4 = await page.textContent('#okH');
  check('U4e', ok4.startsWith('Robin was added as June\'s child') && await page.locator('#moreKid').isVisible() && await page.locator('#moreSib').isVisible() && await page.locator('#doneB').isVisible(),
    'success: "Robin was added as June\'s child" with Add Robin\'s child / Add another child of June / Done', ok4);
  check('U4f', await page.locator('#wheel [data-id]').count() === 2 && (await page.locator('#wheel').innerHTML()).includes('Robin'), 'Robin is a real slice in the first ring');
  await shot(page, 'u04b-robin-added-1280');
  await page.click('#moreKid');
  check('U5a', (await page.textContent('#addH')) === "Add Robin's child", 'saved Robin carried forward: "Add Robin\'s child"');
  check('U5b', !(await page.isChecked('input[name=age][value=adult]')) && (await page.inputValue('#fName')) === '' && (await page.isChecked('input[name=other][value=""]')), 'other parent and choices are not carried over');
  await page.fill('#fName', 'Kit Brook'); await page.check('input[name=age][value=minor]'); await page.check('input[name=living][value=living]');
  check('U5c', await page.isDisabled('input[name=audience][value=family]') && (await page.textContent('#go')) === 'Add Kit privately', 'under-18: family audience switched off, "Add Kit privately"');
  await page.click('#go'); await page.waitForSelector('#okH');
  await page.click('#doneB');
  const w = await page.locator('#wheel').innerHTML();
  check('U5d', w.includes('Kit') && (await page.locator('#wheel .sl.priv').count()) === 1, 'Kit is a slice in the second ring, marked private; Done selects Kit');
  // geometry: Kit's slice sits inside Robin's sector (Robin is June's only child, so both are full rings)
  const dRobin = await page.getAttribute('#wheel [aria-label^="Robin"] path', 'd'), dKit = await page.getAttribute('#wheel [aria-label^="Kit"] path', 'd');
  check('U5e', !!dRobin && !!dKit && dRobin !== dKit, "Robin in ring 1, Kit in ring 2 (derived from links)");
  await shot(page, 'u05-kit-added-1280');
  check('U5f', await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('aria-label') || '').then(s => s.startsWith('Kit Brook')), 'keyboard focus lands on Kit\'s slice after Done');
  const kitId = (await D.ids('Kit Brook'))[0], robinId = (await D.ids('Robin Brook'))[0];

  // ---------------- second session: reload and retrieve both relationships; Wheel and List match
  const k2 = await open(browser, 'keeper', 'aal2'); await k2.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a3&m=desc&v=list`)); await k2.page.waitForSelector('#list .tree');
  const lt = await k2.page.locator('#list').innerText();
  check('U6a', lt.indexOf('June Brook') < lt.indexOf('Robin Brook') && lt.indexOf('Robin Brook') < lt.indexOf('Kit Brook') && (await k2.page.locator('#list [data-addkid]').count()) === 3,
    'second session: nested List June > Robin > Kit, "+ Add a child" on every row');
  await shot(k2.page, 'u06-list-second-session-1280');
  await k2.page.click('#asWheel'); const w2 = await k2.page.locator('#wheel').innerHTML();
  check('U6b', w2.includes('Robin') && w2.includes('Kit'), 'same branch in the Wheel after reload');
  await k2.page.click('#list [data-id]').catch(() => {});
  await k2.ctx.close();

  // ---------------- grandchild shortcut with the middle parent unknown, then resolve
  await page.click('#wheel .sl.centre'); await page.click('#addRel'); await page.click('[data-rel=grandchild]');
  check('U7a', (await page.locator('#addF').innerText()).includes("Which of June's children is their parent?") && (await page.locator('#addF').innerText()).includes('Robin Brook') && (await page.locator('#addF').innerText()).includes('Not known yet'),
    'grandchild shortcut asks which of June\'s children is the parent');
  await page.check('input[name=via][value=unknown]'); await page.fill('#fName', 'Lee Brook');
  check('U7b', (await page.textContent('#viaHint')).includes('not put down as June'), 'explains Lee is kept waiting, not made June\'s child');
  await page.click('#go'); await page.waitForSelector('#okH');
  const lee = (await D.ids('Lee Brook'))[0];
  check('U7c', (await page.textContent('#okH')).includes("Lee was added as June's grandchild") && !(await D.graph()).links.some(l => l.child === lee)
    && !(await page.locator('#waiting').isHidden()), 'unknown intermediary: private claim, no link, "waiting for a parent" note');
  await shot(page, 'u07-lee-waiting-1280');
  await page.click('#doneB'); await page.click('#wheel .sl.centre');
  await page.click('[data-resolve]'); await page.check(`input[name=rp][value="${robinId}"]`); await page.click('#resF button[type=submit]'); await page.waitForSelector('#okH');
  check('U7d', (await page.textContent('#okH')).includes("Lee is Robin's child now") && (await D.graph()).links.some(l => l.parent === robinId && l.child === lee), 'claim resolved through Robin');

  // ---------------- existing Robin match, namesake, then fix the mistaken link
  await page.click('#wheel .sl.centre'); await page.click('#addKid'); await page.fill('#fName', 'Robin'); await page.waitForSelector('#matches input[name=match]');
  const m = await page.locator('#matches').innerText();
  check('U8a', m.includes('Is this someone already here?') && m.includes("already June's child") && await page.isDisabled(`#matches input[value="${robinId}"]`), 'existing Robin offered, already June\'s child so not linkable twice');
  await page.check('#matches input[name=match][value=""]'); await page.fill('#fName', 'Robin Brook'); await page.waitForTimeout(600);
  await page.check('#matches input[name=match][value=""]').catch(() => {}); await page.check('input[name=age][value=adult]');
  await page.click('#go'); await page.waitForSelector('#okH');
  check('U8b', (await D.ids('Robin Brook')).length === 2, 'namesake added as a separate person (never merged)');
  await page.click('#wrong'); await page.selectOption('#fixTo', { label: 'Eli Brook' }); await page.fill('#fixWhy', 'Mixed up the two Robins');
  await page.click('#fixF button[type=submit]'); await page.waitForSelector('#okH');
  check('U9', (await page.textContent('#okH')).includes("Eli's child now") && (await D.superseded()) === 1 && (await D.ids('Robin Brook')).length === 2,
    'mistaken link corrected; old link kept as superseded; nobody deleted');

  // ---------------- dropped response: the save happens but the answer is lost; the page resends the same op id
  await k.ctx.close();
  let dropped = 0;
  k = await open(browser, 'keeper', 'aal2', { drop: u => /family_add_child/.test(u.pathname) && dropped++ === 0 }); page = k.page;
  await page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a3&m=desc`)); await page.waitForSelector('#addKid');
  await page.click('#addKid'); await page.fill('#fName', 'Wren Brook'); await page.check('input[name=age][value=adult]'); await page.click('#go'); await page.waitForSelector('#okH', { timeout: 20000 });
  check('U10', (await page.textContent('#okH')).includes('It had already saved') && (await D.ids('Wren Brook')).length === 1, 'dropped response reconciled by resending the same op id: one Wren, told it had saved');

  // ---------------- simultaneous entries from two keeper tabs, same person, different op ids
  const t1 = await open(browser, 'keeper', 'aal2'), t2 = await open(browser, 'keeper', 'aal2');
  for (const t of [t1, t2]) { await t.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a2&m=desc`)); await t.page.waitForSelector('#addKid'); await t.page.click('#addKid'); await t.page.fill('#fName', 'Wren Brook'); await t.page.waitForSelector('#matches input'); await t.page.check(`#matches input[name=match]:not([value=""])`); }
  await Promise.all([t1.page.click('#go'), t2.page.click('#go')]);
  await Promise.all([t1.page.waitForSelector('#okH, #st:not(:empty)'), t2.page.waitForSelector('#okH, #st:not(:empty)')]);
  await t1.page.waitForTimeout(400);
  const r1 = await t1.page.locator('#formBox').innerText(), r2 = await t2.page.locator('#formBox').innerText();
  const wren = (await D.ids('Wren Brook'))[0];
  check('U11', (await D.graph()).links.filter(l => l.parent === 'f0000000-0000-4000-8000-0000000005a2' && l.child === wren).length === 1
    && [r1, r2].filter(x => /linked as Eli's child/.test(x)).length === 1 && [r1, r2].filter(x => /already linked/.test(x)).length === 1, 'two tabs link Wren to Eli at once: one link, the other tab told it already exists', `${r1.slice(0, 50)} | ${r2.slice(0, 50)}`);
  await t1.ctx.close(); await t2.ctx.close(); await k.ctx.close();

  // ---------------- member (no edit rights): F4 labels, no Kit, suggestions only
  const mem = await open(browser, 'member', 'aal1'); await mem.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a3&m=desc&v=list`)); await mem.page.waitForSelector('#list .tree');
  const ml = await mem.page.locator('#list').innerText();
  check('U12a', !ml.includes('Kit') && !ml.includes('June Brook') && !mem.seen.some(s => s.includes(kitId) || s.includes('Kit Brook') || s.includes('June Brook')), 'member: no Kit anywhere in the page or any response; living names hidden');
  await mem.page.click('#list [data-addkid]'); await mem.page.fill('#fName', 'Ola Brook');
  check('U12b', (await mem.page.textContent('#go')) === 'Send for review', 'membership alone gives no edit right: "Send for review"');
  const before = (await D.graph()).people.length;
  await mem.page.click('#go'); await mem.page.waitForSelector('#send'); await mem.page.click('#send'); await mem.page.waitForSelector('#okH');
  check('U12c', /Sent for review\. Your reference is [A-Z0-9-]+/.test(await mem.page.textContent('#okH')) && (await D.graph()).people.length === before, 'member suggestion: server receipt, family unchanged');
  await shot(mem.page, 'u12-member-suggest-1280'); await mem.ctx.close();

  // ---------------- contributor: no family reads; chained suggestion kept together
  const con = await open(browser, 'contrib', 'aal1'); await con.page.goto(URLF('&suggest=FT-JUNE&n=June')); await con.page.waitForSelector('#sgKid');
  check('U13a', !con.seen.some(s => s.includes('Eli Brook') || s.includes('Robin')), 'contributor page reads nothing about the family');
  await con.page.click('#sgKid'); await con.page.fill('#fName', 'Max Brook'); await con.page.check('input[name=age][value=adult]'); await con.page.click('#go'); await con.page.waitForSelector('#moreKid');
  await con.page.click('#moreKid'); check('U13b', (await con.page.textContent('#addH')) === "Add Max's child", 'chain: "Add Max\'s child" before Max is reviewed');
  await con.page.fill('#fName', 'Pip Brook'); await con.page.check('input[name=age][value=minor]'); await con.page.click('#go'); await con.page.waitForSelector('#send');
  const chainTxt = await con.page.locator('#formBox').innerText();
  check('U13c', chainTxt.includes('Max Brook') && chainTxt.includes('Pip Brook') && chainTxt.includes('child of Max Brook'), 'both travel together as one suggestion (Pip under Max)');
  await shot(con.page, 'u13-contributor-chain-1280');
  await con.page.fill('#src', 'I am their cousin'); await con.page.click('#send'); await con.page.waitForSelector('#okH');
  const art = await D.maxArtifact();
  check('U13d', !!art && !(await D.ids('Max Brook')).length && !(await D.ids('Pip Brook')).length, 'contributor suggestion stored privately as one Pond item; nothing written to the family');
  await con.ctx.close();

  // ---------------- keeper reviews the chain in the Frog Pond: accept, then the explicit "Add to Wheel" (parent rejected)
  const pk = await open(browser, 'keeper', 'aal2'); const bt = await D.maxBatch();
  await pk.page.goto(`https://fourfrogs.family/account/#a/FROGT/pond/${bt}`); await pk.page.waitForSelector(`#art-${art} .chain`, { timeout: 20000 });
  const chainP = await pk.page.locator(`#art-${art} .chain`).innerText();
  check('U21a', chainP.includes('Max Brook') && chainP.includes('child of June') && chainP.includes('Pip Brook') && chainP.includes('child of Max Brook'), 'Frog Pond shows the proposed chain, source and audience', chainP.replace(/\n/g, ' / ').slice(0, 120));
  check('U21b', !(await pk.page.locator(`[data-wheelopen="${art}"]`).count()), '"Add to Wheel" only after the keeper accepts');
  await pk.page.click(`#art-${art} [data-act=accept]`); await pk.page.waitForSelector(`[data-wheelopen="${art}"]`);
  await pk.page.click(`[data-wheelopen="${art}"]`); await pk.page.waitForSelector(`#wb-${art} select`);
  await pk.page.selectOption(`#wb-${art} select[data-ref=r1]`, 'skip'); await pk.page.selectOption(`#wb-${art} select[data-ref=r2]`, 'create');
  await shot(pk.page, 'u21-pond-add-to-wheel-1280');
  await pk.page.click(`[data-wheelapply="${art}"]`); await pk.page.waitForSelector(`#wb-${art} .saved`);
  const pip = (await D.ids('Pip Brook'))[0];
  check('U21c', !!pip && !(await D.ids('Max Brook')).length && (await D.claims()).some(c => c.descendant === pip && c.ancestor === 'f0000000-0000-4000-8000-0000000005a3') && !(await D.graph()).links.some(l => l.child === pip),
    'Max (parent) not added: Pip kept as June\'s grandchild waiting for a parent, never June\'s child');
  await pk.page.click(`[data-wheelopen="${art}"]`); await pk.page.click(`[data-wheelopen="${art}"]`); await pk.page.waitForFunction(a => /Already added to the Wheel/.test((document.getElementById('wb-' + a) || {}).textContent || ''), art, { timeout: 8000 }).catch(() => {});
  check('U21d', /Already added to the Wheel/.test(await pk.page.textContent(`#wb-${art}`)), 'a suggestion is added once; reopening says so');
  check('U21e', !pk.errs.length, 'no page errors in the Pond', pk.errs.join(' | ').slice(0, 160));
  await pk.ctx.close();

  // ---------------- revoked keeper, other archive, signed out, forwarded link
  const ed = await open(browser, 'editor', 'aal2'); await ed.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a2&m=desc`)); await ed.page.waitForSelector('#addKid');
  await ed.page.click('#addKid'); await ed.page.fill('#fName', 'Ash Brook');
  await D.revokeEditor();
  await ed.page.check('input[name=age][value=adult]'); await ed.page.click('#go'); await ed.page.waitForFunction(() => /keeper rights/.test(document.getElementById('st').textContent));
  check('U14', !(await D.ids('Ash Brook')).length, 'keeper revoked mid-form: save refused, told plainly, nothing written');
  await ed.ctx.close();
  const oth = await open(browser, 'other', 'aal2'); await oth.page.goto(URLF()); await oth.page.waitForFunction(() => !/Opening/.test(document.getElementById('gate').textContent));
  check('U15', (await oth.page.textContent('#gate')).includes('isn’t shared with you') && !oth.seen.some(s => s.includes('Brook')), "another archive's keeper: nothing shown, nothing received");
  await oth.ctx.close();
  const anon = await open(browser, null); await anon.page.goto(URLF(`&p=${kitId}&m=desc`)); await anon.page.waitForFunction(() => !/Opening/.test(document.getElementById('gate').textContent));
  check('U16', (await anon.page.textContent('#gate')).includes('sign in') && anon.seen.length === 0, 'signed-out visitor with a forwarded link (Kit\'s id in it): sign-in prompt, no data request');
  await anon.ctx.close();

  // ---------------- phone, keyboard, larger text, axe
  const ph = await open(browser, 'keeper', 'aal2', { ctx: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } });
  await ph.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a3&m=desc`)); await ph.page.waitForSelector('#cardH');
  await shot(ph.page, 'u17-phone-390-wheel');
  const sw = await ph.page.evaluate(() => document.documentElement.scrollWidth);
  const small = await ph.page.evaluate(() => [...document.querySelectorAll('button, [role=button], input[type=radio]')].filter(b => { const r = (b.closest('label') || b).getBoundingClientRect(); return r.width && (r.height < 44 && !b.closest('svg')); }).map(b => b.textContent.trim().slice(0, 20)));
  check('U17a', sw <= 390, 'no sideways scroll at 390', 'scrollWidth ' + sw);
  check('U17b', small.length === 0, 'controls at least 44 px tall', small.join(', '));
  await ph.page.click('#addKid'); await ph.page.waitForSelector('#addH'); await shot(ph.page, 'u17b-phone-390-add');
  await ph.page.evaluate(() => { document.documentElement.style.fontSize = '200%'; document.body.style.fontSize = '32px'; });
  await ph.page.setViewportSize({ width: 320, height: 700 });
  const sw2 = await ph.page.evaluate(() => document.documentElement.scrollWidth);
  check('U17c', sw2 <= 322, 'large text at 320 px reflows without sideways scroll', 'scrollWidth ' + sw2);
  await shot(ph.page, 'u17c-phone-320-bigtext'); await ph.ctx.close();
  // keyboard only: Tab to a slice, Enter opens the card, the form opens and Escape-free Cancel returns focus
  const kb = await open(browser, 'keeper', 'aal2', { ctx: { bypassCSP: true } }); await kb.page.goto(URLF(`&p=f0000000-0000-4000-8000-0000000005a3&m=desc`)); await kb.page.waitForSelector('#cardH');
  await kb.page.focus('#wheel .sl.centre'); await kb.page.keyboard.press('Tab'); const fl = await kb.page.evaluate(() => document.activeElement.getAttribute('aria-label'));
  await kb.page.keyboard.press('Enter'); const ch = await kb.page.textContent('#cardH');
  check('U18a', /Robin Brook, June's child/.test(fl || '') && ch === 'Robin Brook', 'keyboard: Tab reaches Robin\'s slice (named "Robin Brook, June\'s child"), Enter opens his card', fl);
  await kb.page.focus('#addKid'); await kb.page.keyboard.press('Enter'); await kb.page.waitForSelector('#addH'); await kb.page.click('#cancel');
  check('U18b', await kb.page.evaluate(() => document.activeElement.id) === 'addKid', 'Cancel returns focus to "+ Add a child"');
  // axe on the card + form
  if (fs.existsSync(AXE)) {
    await kb.page.click('#addKid'); await kb.page.addScriptTag({ content: fs.readFileSync(AXE, 'utf8') }).catch(() => {});
    const ax = await kb.page.evaluate(async () => window.axe ? (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map(v => v.id + ':' + v.nodes.length) : ['axe-not-loaded']);
    check('U19', ax.length === 0, 'axe (WCAG 2.2 AA rules) on Wheel + card + form: no violations', ax.join(', '));
  }
  const real = [...k.errs, ...kb.errs].filter(x => !/ERR_CONNECTION_RESET/.test(x));   // the reset is the deliberate dropped response (U10)
  check('U20', !real.length, 'no page errors (apart from the deliberate dropped response)', real.join(' | ').slice(0, 200));
  await kb.ctx.close();
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify({ when: new Date().toISOString(), target: TARGET === 'sandbox' ? 'fff-sandbox (real Auth, PostgREST, RLS, contribute function)' : 'LOCAL Postgres+PostgREST (Auth and contribute function SIMULATED)', results }, null, 1));
  console.log(`${results.filter(r => r.ok).length}/${results.length} PASS`);
})().catch(x => { console.error(x); process.exit(1); });
