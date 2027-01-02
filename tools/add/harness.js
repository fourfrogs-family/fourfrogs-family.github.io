/* Test harness for /add/, /join/ and the Frog Pond (First Family Contributions, 15 Dec 2026). Not served (tools/).

   Serves this checkout as https://fourfrogs.family inside Playwright (requests answered from the files), so the pages
   run on their real origin. Two targets:
     mock     the Supabase host is answered by an in-memory stand-in that follows API contract v1
              (/mnt/project-files/first-family-contributions-19dec/api-contract-v1.md). Results are SIMULATED.
     sandbox  fff-auth.js is rewritten on the fly to point at fff-sandbox (dnjxgiwamvvvcgoxjvxo) and the page CSP is
              widened to that host; everything else is real (auth, contribute function, Storage, RLS).
   Production code never switches databases: only this harness rewrites the two constants, and only in the test browser.

     const H = require('./harness'); const { ctx, page, mock } = await H.open(browser, { target: 'mock', persona: 'fern' });
*/
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..');
const PROD = 'https://nxxbizvubhudwqahkgbg.supabase.co', SBX = 'https://dnjxgiwamvvvcgoxjvxo.supabase.co';
const SBX_KEY = process.env.SBX_KEY || 'sb_publishable_sandbox_key_needed';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', json: 'application/json', ico: 'image/x-icon' };

// archive pages live at fourfrogs.family/<repo>/: served from sibling checkouts (env FF_ARCHIVES, default ../<repo>)
const ARCH_DIR = process.env.FF_ARCHIVES || path.join(ROOT, '..'), ARCH = ['georgeson-hiam', 'harris-ledford-archive', 'mustermann-vandersample'];
function fileFor(u) {
  let p = decodeURIComponent(new URL(u).pathname); if (p.endsWith('/')) p += 'index.html';
  const seg = p.split('/')[1];
  if (ARCH.includes(seg)) { const base = path.join(ARCH_DIR, seg), f = path.join(base, p.slice(seg.length + 1)); return f.startsWith(base) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? f : null; }
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return null; return f;
}
function b64u(o) { return Buffer.from(JSON.stringify(o)).toString('base64url'); }
function jwt(p) { return b64u({ alg: 'HS256', typ: 'JWT' }) + '.' + b64u(p) + '.' + 'sig'; }

const PERSONAS = {
  fern: { id: '00000000-0000-4000-8000-0000000000f1', email: 'auntie-fern@example.test', name: 'Auntie Fern (06-QA)', aal: 'aal1', as: 'contributor' },
  ivy: { id: '00000000-0000-4000-8000-0000000000f2', email: 'auntie-ivy@example.test', name: 'Auntie Ivy (06-QA)', aal: 'aal1', as: 'contributor' },
  keeper: { id: '00000000-0000-4000-8000-0000000000k1', email: 'keeper@example.test', name: 'Keeper Kermit (06-QA)', aal: 'aal2', as: 'keeper' },
  other: { id: '00000000-0000-4000-8000-0000000000k2', email: 'other-keeper@example.test', name: 'Other Keeper', aal: 'aal2', as: 'keeper', arc: 'ZZB' },
};
const ARCS = { ZZA: { id: '11111111-1111-4111-8111-111111111111', code: 'ZZA', name: 'Frogerson–Pond (example)' }, ZZB: { id: '22222222-2222-4222-8222-222222222222', code: 'ZZB', name: 'Lilyworth (example)' } };

// ---------- in-memory stand-in for the contract (SIMULATED) ----------
function Mock() {
  const S = { batches: [], files: [], arts: [], links: [], events: [], objects: new Map(), invites: [], calls: [], drop: {} };
  const H = s => crypto.createHash('sha256').update(s).digest('hex');
  const ham = (a, b) => { if (!a || !b) return 99; let n = 0, x = BigInt('0x' + a) ^ BigInt('0x' + b); while (x) { n += Number(x & 1n); x >>= 1n; } return n; };
  function contribute(me, b) {
    S.calls.push({ who: me && me.email, op: b.op, t: Date.now() });
    if (!me) return [401, { error: 'not_signed_in' }];
    const arcId = ARCS[me.arc || 'ZZA'].id;
    const mine = id => S.batches.find(x => x.id === id && x.user === me.id);
    switch (b.op) {
      case 'targets': return [200, { archives: [{ id: arcId, name: ARCS[me.arc || 'ZZA'].name, as: me.as }] }];
      case 'start': {
        if (b.archive_id !== arcId) return [403, { error: 'not_allowed' }];
        let x = S.batches.find(x => x.user === me.id && x.csid === b.client_submission_id);
        if (x) return [200, { batch_id: x.id, receipt_code: x.receipt_code, existing: true }];
        const o = b.on_behalf_of; if (o && o.name && !(o.permission === true && o.lives_in_us === true)) return [400, { error: 'bad_request' }];   // platform 0060
        x = { id: crypto.randomUUID(), archive_id: arcId, user: me.id, contributor_name: (b.contributor && b.contributor.name) || me.name, csid: b.client_submission_id, receipt_code: 'ADD-' + crypto.randomBytes(2).toString('hex').toUpperCase() + '-' + crypto.randomBytes(2).toString('hex').toUpperCase(), status: 'draft', privacy: b.privacy || {}, on_behalf_of: b.on_behalf_of || null, created_at: new Date().toISOString() };
        S.batches.push(x); return [200, { batch_id: x.id, receipt_code: x.receipt_code, existing: false }];
      }
      case 'file': {
        const x = mine(b.batch_id); if (!x) return [403, { error: 'not_allowed' }]; if (x.status !== 'draft') return [409, { error: 'batch_closed' }];
        if (!/^(image\/(jpeg|png|heic|heif|webp|tiff)|application\/pdf)$/.test(b.mime)) return [415, { error: 'bad_type' }];
        if (b.bytes > 50 * 1024 * 1024) return [413, { error: 'too_big' }];
        let f = S.files.find(f => f.batch_id === x.id && f.cfid === b.client_file_id);
        if (f && f.status === 'stored') { f.cart = b.client_artifact_id; return [200, { file_id: f.id, status: 'stored' }]; }
        if (!f) { f = { id: crypto.randomUUID(), batch_id: x.id, archive_id: x.archive_id, cfid: b.client_file_id, status: 'pending' }; S.files.push(f); }
        Object.assign(f, { cart: b.client_artifact_id, part_role: b.part_role, page_no: b.page_no || null, sha256: b.sha256, dhash: b.dhash || null, bytes: b.bytes, mime: b.mime, original_name: b.original_name, path: `${x.archive_id}/${x.id}/${f.id}` });
        return [200, { file_id: f.id, status: 'pending', upload: { path: f.path, token: 'tok-' + f.id, signed_url: `${PROD}/storage/v1/object/upload/sign/quarantine/${f.path}?token=tok-${f.id}` } }];
      }
      case 'confirm': {
        const x = mine(b.batch_id); if (!x) return [403, { error: 'not_allowed' }];
        const f = S.files.find(f => f.batch_id === x.id && f.cfid === b.client_file_id); if (!f) return [403, { error: 'not_allowed' }];
        if (f.status === 'stored') return [200, { file_id: f.id, status: 'stored', suggestions: 0 }];
        const o = S.objects.get(f.path); if (!o || o.length !== f.bytes || H(o) !== f.sha256) return [409, { error: 'not_stored' }];
        f.status = 'stored';
        const prev = S.files.find(g => g !== f && g.status === 'stored' && g.sha256 === f.sha256 && S.batches.find(bb => bb.id === g.batch_id).user === me.id);
        if (prev) f.repeat_of = prev.id;
        let n = 0;
        for (const g of S.files) { if (g === f || g.status !== 'stored' || g.archive_id !== f.archive_id) continue; const other = S.batches.find(bb => bb.id === g.batch_id).user !== me.id;
          if (g.sha256 === f.sha256 && other) { S.links.push({ id: crypto.randomUUID(), archive_id: f.archive_id, from_file: f.id, to_file: g.id, relation: 'same_file', state: 'suggested', suggested_by: 'system' }); n++; }
          else if (g.sha256 !== f.sha256 && ham(g.dhash, f.dhash) <= 10) { S.links.push({ id: crypto.randomUUID(), archive_id: f.archive_id, from_file: f.id, to_file: g.id, relation: 'version_of', state: 'suggested', suggested_by: 'system' }); n++; } }
        return [200, { file_id: f.id, status: 'stored', repeat_of: f.repeat_of, suggestions: n }];
      }
      case 'finish': case 'receipt': {
        const x = mine(b.batch_id); if (!x) return [403, { error: 'not_allowed' }];
        if (b.op === 'finish' && x.status === 'draft') {
          x.status = 'submitted'; x.sent_at = new Date().toISOString(); if (b.privacy) x.privacy = b.privacy;
          for (const a of b.artifacts || []) S.arts.push({ id: crypto.randomUUID(), batch_id: x.id, archive_id: x.archive_id, cid: a.client_artifact_id, kind: a.kind, title: a.title || null, date_text: a.date_text || null, place_text: a.place_text || null, people_text: a.people_text || null, memory_text: a.memory_text || null, difference_note: a.difference_note || null, status: 'awaiting_review', files: a.files || [] });
          S.events.push({ batch_id: x.id, what: 'submit', at: x.sent_at, kind: 'contributor' });
          if (S.drop.finish) { S.drop.finish--; return [599, null]; }
        }
        if (x.status === 'draft') return [409, { error: 'bad_request' }];
        const items = S.arts.filter(a => a.batch_id === x.id).map(a => { const fs = S.files.filter(f => f.batch_id === x.id && f.cart === a.cid); return { client_artifact_id: a.cid, kind: a.kind, title: a.title, files_arrived: fs.filter(f => f.status === 'stored').length, files_missing: fs.filter(f => f.status !== 'stored').length }; });
        return [200, { batch_id: x.id, receipt_code: x.receipt_code, archive_name: ARCS[me.arc || 'ZZA'].name, status: 'sent', sent_at: x.sent_at, items, files_arrived: items.reduce((n, i) => n + i.files_arrived, 0), files_missing: items.reduce((n, i) => n + i.files_missing, 0) }];
      }
      default: return [400, { error: 'bad_request' }];
    }
  }
  // PostgREST-shaped reads for the keeper (RLS stand-in: keeper of the row's archive only) and the pond_* RPCs
  function tables(me) {
    const arc = me && me.as === 'keeper' && me.aal === 'aal2' ? ARCS[me.arc || 'ZZA'].id : null;
    const name = b => b.contributor_name;
    const T = {
      archive: Object.values(ARCS).map(a => ({ id: a.id, code: a.code, name: a.name, archive_id: a.id })),
      archive_membership: me && me.as === 'keeper' ? [{ archive_id: ARCS[me.arc || 'ZZA'].id, role: 'owner', status: 'active', user_id: me.id }] : [],
      contribution_batch: S.batches.map(b => ({ id: b.id, archive_id: b.archive_id, contributor_name: name(b), on_behalf_name: b.on_behalf_of && b.on_behalf_of.name || null, on_behalf_how: b.on_behalf_of && b.on_behalf_of.how || null, on_behalf_permission: (b.on_behalf_of || {}).permission || null, on_behalf_read_back: (b.on_behalf_of || {}).read_back || null, on_behalf_credit: (b.on_behalf_of || {}).credit || null, privacy_living: (b.privacy || {}).living || 'not_sure', privacy_children: (b.privacy || {}).children || 'not_sure', status: b.status, receipt_code: b.receipt_code, submitted_at: b.sent_at, created_at: b.created_at, keeper_seen_at: b.keeper_seen_at || null })),
      contribution_artifact: S.arts.map(a => ({ ...a, parent_artifact_id: a.parent_artifact_id || null, editorial: a.editorial || null, reviewed_at: a.reviewed_at || null })),
      contribution_file: S.files.map(f => ({ id: f.id, batch_id: f.batch_id, archive_id: f.archive_id, artifact_id: f.artifact_id !== undefined ? f.artifact_id : (S.arts.find(a => a.batch_id === f.batch_id && a.files.includes(f.cfid)) || {}).id || null, part_role: f.part_role, page_no: f.page_no, mime: f.mime, original_name: f.original_name, status: f.status, repeat_of: f.repeat_of || null, sha256: f.sha256, bytes: f.bytes })),
      contribution_link: S.links.map(l => { const art = fid => { const f = S.files.find(z => z.id === fid); return f ? (S.arts.find(a => a.batch_id === f.batch_id && a.files.includes(f.cfid)) || {}).id : null; }; return { id: l.id, archive_id: l.archive_id, from_artifact_id: l.from_artifact || art(l.from_file), to_artifact_id: l.to_artifact || art(l.to_file), relation: l.relation, state: l.state, suggested_by: l.suggested_by, note: l.note || null }; }), contribution_event: S.events.map((v, i) => ({ id: String(i + 1).padStart(9, '0'), batch_id: v.batch_id, action: v.what, at: v.at, actor_kind: v.kind || 'keeper', detail: v.detail || null, archive_id: (S.batches.find(b => b.id === v.batch_id) || {}).archive_id })),
      archive_invitation: S.invites, archive_contributor: S.contributors || [], keeper_pick: [], keeper_note: [], desk_office: [],
    };
    for (const k of Object.keys(T)) if (k.startsWith('contribution') || k === 'archive_invitation' || k === 'archive_contributor') T[k] = T[k].filter(r => r.archive_id === arc);
    return T;
  }
  function rest(me, table, q) {
    let rows = (tables(me)[table] || []).slice();
    for (const [k, v] of q) {
      if (['select', 'order', 'limit', 'offset'].includes(k)) continue;
      const [op, ...rest] = v.split('.'), val = rest.join('.');
      rows = rows.filter(r => { const x = r[k]; if (op === 'eq') return String(x) === val; if (op === 'neq') return String(x) !== val; if (op === 'gt') return String(x) > val; if (op === 'is') return val === 'null' ? x == null : true; if (op === 'in') return val.replace(/^\(|\)$/g, '').split(',').map(s => s.replace(/"/g, '')).includes(String(x)); return true; });
    }
    const by = new Map(q).get('order'); if (by) { const k = by.split('.')[0], s = /\.desc/.test(by) ? -1 : 1; rows.sort((x, y) => s * (String(x[k]) < String(y[k]) ? -1 : String(x[k]) > String(y[k]) ? 1 : 0)); }
    return rows;
  }
  function rpc(me, fn, a) {
    S.calls.push({ who: me && me.email, op: 'rpc:' + fn, t: Date.now() });
    const ev = (batch_id, what, detail) => S.events.push({ batch_id, what, at: new Date().toISOString(), actor_name: me.name, detail });
    const art = id => S.arts.find(x => x.id === id && x.archive_id === ARCS[me.arc || 'ZZA'].id);
    if (!me || me.as !== 'keeper' || me.aal !== 'aal2') return [403, { message: 'not found' }];
    if (fn === 'pond_mark_seen') { const b = S.batches.find(x => x.id === a.p_batch); if (b) b.keeper_seen_at = new Date().toISOString(); return [200, null]; }
    if (fn === 'pond_review') { const x = art(a.p_artifact); if (!x) return [404, { message: 'not found' }]; x.status = { accept: 'accepted', needs_clarification: 'needs_clarification', defer: 'deferred', decline: 'declined', reopen: 'awaiting_review' }[a.p_action]; x.reviewed_at = new Date().toISOString(); ev(x.batch_id, a.p_action, { message: a.p_message }); return [200, null]; }
    if (fn === 'pond_edit') { const x = art(a.p_artifact); x.editorial = { ...(x.editorial || {}), ...a.p_editorial }; ev(x.batch_id, 'edit', a.p_editorial); return [200, null]; }
    if (fn === 'pond_new_item') { const p = art(a.p_parent); const k = { id: crypto.randomUUID(), batch_id: p.batch_id, archive_id: p.archive_id, cid: crypto.randomUUID(), kind: a.p_kind, title: a.p_title, status: 'awaiting_review', parent_artifact_id: p.id, files: [] }; S.arts.push(k); ev(p.batch_id, 'new_item', { title: a.p_title }); return [200, k.id]; }
    if (fn === 'pond_link') { const x = art(a.p_from); S.links.push({ id: crypto.randomUUID(), archive_id: x.archive_id, from_artifact: x.id, to_artifact: a.p_to_artifact, relation: a.p_relation, state: 'confirmed', suggested_by: 'keeper', note: a.p_note }); ev(x.batch_id, 'link', { relation: a.p_relation }); return [200, null]; }
    if (fn === 'pond_decide_link') { const l = S.links.find(x => x.id === a.p_link); l.state = a.p_state; if (a.p_relation) l.relation = a.p_relation; if (a.p_note) l.note = a.p_note; return [200, null]; }
    if (fn === 'pond_set_file') { const f = S.files.find(x => x.id === a.p_file); if (a.p_part_role) f.part_role = a.p_part_role; if (a.p_artifact !== undefined) f.artifact_id = a.p_artifact; return [200, null]; }
    if (fn === 'create_invitation') { const code = crypto.randomBytes(4).toString('hex').toUpperCase(); S.invites.push({ id: crypto.randomUUID(), archive_id: ARCS[me.arc || 'ZZA'].id, purpose: a.p_purpose, email_lock: a.p_email, note: a.p_note, expires_at: new Date(Date.now() + a.p_days * 864e5).toISOString(), uses: 0, max_uses: 1, revoked_at: null, created_at: new Date().toISOString(), code }); return [200, code]; }
    if (fn === 'revoke_invitation') { const i = S.invites.find(x => x.id === a.p_invitation); i.revoked_at = new Date().toISOString(); return [200, null]; }
    if (fn === 'pond_revoke_contributor') { const c = (S.contributors || []).find(x => x.id === a.p_contributor); c.revoked_at = new Date().toISOString(); return [200, null]; }
    return [404, { message: 'mock: no rpc ' + fn }];
  }
  return { S, contribute, rest, rpc };
}

async function open(browser, opt) {
  opt = Object.assign({ target: 'mock', persona: 'fern', viewport: { width: 390, height: 844 } }, opt);
  const ctx = await browser.newContext({ viewport: opt.viewport, deviceScaleFactor: 1, serviceWorkers: 'block', ...(opt.ctx || {}) });
  const mock = opt.mock || Mock();
  const me = opt.persona && PERSONAS[opt.persona];
  const sandbox = opt.target === 'sandbox';
  await ctx.route('https://fourfrogs.family/**', async r => {
    const f = fileFor(r.request().url()); if (!f) return r.fulfill({ status: 404, body: 'not found' });
    let body = fs.readFileSync(f); const ext = path.extname(f).slice(1);
    if (sandbox && /\.(html|js)$/.test(f)) { let s = body.toString(); s = s.split(PROD).join(SBX).split('nxxbizvubhudwqahkgbg').join('dnjxgiwamvvvcgoxjvxo'); if (f.endsWith('fff-auth.js')) s = s.replace(/const KEY = '[^']+'/, `const KEY = '${SBX_KEY}'`); if ((f.endsWith('ff-suggest.js') || f.endsWith('ff-account.js')) && opt.codes) for (const [k, v] of Object.entries(opt.codes)) s = s.replace(new RegExp(`'${k}': '[A-Z0-9]+'`), `'${k}': '${v}'`); body = Buffer.from(s); }
    return r.fulfill({ status: 200, body, headers: { 'content-type': TYPES[ext] || 'application/octet-stream' } });
  });
  if (!sandbox) {
    let user = me;
    const tok = () => jwt({ sub: user.id, email: user.email, role: 'authenticated', aal: user.aal, amr: [{ method: user.aal === 'aal2' ? 'totp' : 'password', timestamp: 1 }], exp: Math.floor(Date.now() / 1000) + 3600, session_id: 's-' + user.id });
    await ctx.route(PROD + '/**', async r => {
      const u = new URL(r.request().url()), m = r.request().method();
      const json = (s, o) => r.fulfill({ status: s, body: o == null ? '' : JSON.stringify(o), headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      if (u.pathname === '/auth/v1/user') return user ? json(200, { id: user.id, email: user.email, user_metadata: { name: user.name }, factors: user.aal === 'aal2' ? [{ id: 'f1', factor_type: 'totp', status: 'verified' }] : [] }) : json(401, { msg: 'no' });
      if (u.pathname === '/auth/v1/logout') { user = null; return json(204, null); }
      const whoAmI = () => { const a = (r.request().headers().authorization || '').replace('Bearer ', ''); try { const p = JSON.parse(Buffer.from(a.split('.')[1], 'base64url').toString()); return Object.values(PERSONAS).find(x => x.id === p.sub) || null; } catch { return null; } };
      if (u.pathname.startsWith('/rest/v1/rpc/')) { const [s, o] = mock.rpc(whoAmI(), u.pathname.slice(13), JSON.parse(r.request().postData() || '{}')); return json(s, o); }
      if (u.pathname.startsWith('/rest/v1/')) { const rows = mock.rest(whoAmI(), u.pathname.slice(9), [...u.searchParams]);
        if (m === 'HEAD') return r.fulfill({ status: 200, headers: { 'content-range': `0-0/${rows.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' } });
        // like the real service: never more than maxRows at once, and the reply doesn't say it was cut short
        const some = rows.slice(0, Math.min(Number(u.searchParams.get('limit')) || Infinity, opt.maxRows || 1000));
        return r.fulfill({ status: 200, body: JSON.stringify(some), headers: { 'content-type': 'application/json', 'content-range': `0-${some.length}/${rows.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' } }); }
      if (u.pathname.startsWith('/functions/v1/contribute') && JSON.parse(r.request().postData() || '{}').op === 'view') {
        const me2 = whoAmI(), b = JSON.parse(r.request().postData()); const f = mock.S.files.find(x => x.id === b.file_id);
        if (!me2 || me2.as !== 'keeper' || !f || f.archive_id !== ARCS[me2.arc || 'ZZA'].id) return json(403, { error: 'not_allowed' });
        return json(200, { url: `${PROD}/storage/v1/object/sign/quarantine/${f.path}?token=view`, expires_in: 300 }); }
      if (u.pathname.startsWith('/storage/v1/object/sign/quarantine/')) { const o = mock.S.objects.get(u.pathname.replace('/storage/v1/object/sign/quarantine/', '')); return o ? r.fulfill({ status: 200, body: o, headers: { 'content-type': 'image/jpeg' } }) : json(400, { error: 'invalid' }); }
      if (u.pathname.startsWith('/functions/v1/contribute')) {
        if (opt.offline && opt.offline()) return r.abort('internetdisconnected');
        const a = (r.request().headers().authorization || '').replace('Bearer ', ''); let who = null;
        try { const p = JSON.parse(Buffer.from(a.split('.')[1], 'base64url').toString()); who = Object.values(PERSONAS).find(x => x.id === p.sub) || null; } catch {}
        const [s, o] = mock.contribute(who, JSON.parse(r.request().postData() || '{}'));
        if (s === 599) return r.abort('connectionreset');
        return json(s, o);
      }
      if (u.pathname.startsWith('/storage/v1/object/upload/sign/quarantine/')) {
        if (opt.uploadFail && opt.uploadFail()) return r.abort('connectionreset');
        const p = u.pathname.replace('/storage/v1/object/upload/sign/quarantine/', ''), f = mock.S.files.find(f => f.path === p && u.searchParams.get('token') === 'tok-' + f.id);
        if (!f) return json(400, { error: 'invalid' });
        let buf = r.request().postDataBuffer() || Buffer.alloc(0);
        const ct = r.request().headers()['content-type'] || '';
        if (ct.startsWith('multipart/form-data')) { const bnd = '--' + ct.split('boundary=')[1]; const parts = buf.toString('latin1').split(bnd); const fp = parts.find(p => /name=""/.test(p) || /filename=/.test(p)); if (fp) { const i = fp.indexOf('\r\n\r\n'); buf = Buffer.from(fp.slice(i + 4, fp.length - 2), 'latin1'); } }
        if (opt.truncate && opt.truncate()) buf = buf.subarray(0, Math.floor(buf.length / 2));
        mock.S.objects.set(p, buf); return json(200, { Key: 'quarantine/' + p });
      }
      return json(404, { error: 'mock: not handled ' + u.pathname });
    });
    if (me) {
      const sess = { access_token: tok(), refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: me.id, email: me.email, user_metadata: { name: me.name }, factors: me.aal === 'aal2' ? [{ id: 'f1', factor_type: 'totp', status: 'verified' }] : [] } };
      await ctx.addInitScript(s => { try { if (!sessionStorage.getItem('fff-signin')) sessionStorage.setItem('fff-signin', s); } catch (e) {} }, JSON.stringify(sess));
    }
  }
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERROR', e.message));
  page.on('console', m => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  return { ctx, page, mock };
}
module.exports = { open, Mock, PERSONAS, ARCS, ROOT };
