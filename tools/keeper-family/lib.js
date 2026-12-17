/* Shared test harness for the keeper-family and Wheel Edit runs (copied from ui-run.js 15 Dec). Not served (tools/). */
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
const ARCH = { 'mustermann-vandersample': process.env.MV_DIR || '/home/user/mustermann-vandersample', 'georgeson-hiam': process.env.GH_DIR || '/home/user/georgeson-hiam', 'harris-ledford-archive': process.env.HL_DIR || '/home/user/harris-ledford-archive' };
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
    const arch = Object.keys(ARCH).find(a => p.startsWith('/' + a + '/'));
    const f = arch ? path.join(ARCH[arch], p.slice(arch.length + 1)) : path.join(ROOT, p);
    if (arch && opts.archBody && p.endsWith('.html')) { /* hook for page tweaks */ }
    if (!(f.startsWith(ROOT) || (arch && f.startsWith(ARCH[arch]))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: 'not found' });
    let body = fs.readFileSync(f).toString('binary');
    // test only: the Mustermann pages use the separate sandbox test archive MVW (seed 11), never the demo archive MV
    if (p === '/ff-wheel-edit.js') body = body.replace("'mustermann-vandersample': 'MV'", "'mustermann-vandersample': 'MVW'");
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
  if (opts.init) await ctx.addInitScript(opts.init);
  if (who) { const s = JSON.stringify(await session(who, aal)); await ctx.addInitScript(v => { try { sessionStorage.setItem('fff-signin', v); } catch (e) {} }, s); }
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', x => errs.push(String(x))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  return { ctx, page, seen, errs };
}
const shot = (page, n) => page.screenshot({ path: path.join(OUT, n + '.png'), fullPage: false });
const URLF = (q = '') => `https://fourfrogs.family/keeper/family/?a=FROGT${q}`;

module.exports = { fs, path, crypto, chromium, ROOT, TARGET, OUT, AXE, SB, KEY, REST, U, results, check, jwt, session, rest, open, shot, contributeStandIn, ARCH };
