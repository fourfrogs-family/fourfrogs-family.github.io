/* Family Wheel: add children and grandchildren (keeper slices). Private build, 15 Dec 2026.
 * G1 brief "Add children and grandchildren to the Family Wheel" (Halley, 15 Dec). Platform migration 0035.
 *
 * Who sees what (the database decides; this page only follows its answer):
 *   keeper (editor/owner of THIS archive, 2-step sign-in)  -> names, adds privately, fixes links
 *   member, or keeper without 2-step                       -> F4 labels only, "Send for review"
 *   contributor (write-only right)                          -> only the suggestion card for the person in ?suggest=
 *   anyone else                                             -> nothing about the family at all
 * URL: /keeper/family/?a=FROGT[&p=<person id>&m=desc|anc&v=wheel|list]   contributor: ?a=FROGT&suggest=FT-JUNE&n=June
 */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const e = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const qs = new URLSearchParams(location.search);
  const CODE = (qs.get('a') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 6);
  const PARENT_TYPES = [['parent_unspecified', 'Parent (not stated)'], ['biological_parent', 'Birth parent'], ['adoptive_parent', 'Adoptive parent'],
    ['step_parent', 'Step-parent'], ['foster_parent', 'Foster parent'], ['guardian', 'Guardian']];
  const say = t => { $('say').textContent = ''; setTimeout(() => { $('say').textContent = t; }, 30); };
  const newOp = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));

  let F, ARC = null, G = null, ROLE = null;          // G = { people: Map, kids: Map, parents: Map, claims: [] }
  const S = { mode: 'anc', focus: null, view: 'wheel', sel: null, trail: [] };
  let opener = null;                                   // element that opened the current card or form (focus returns here)

  /* ------------------------------------------------------------ data */
  async function rpc(name, args, timeout) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout || 15000);
    try {
      const { data, error } = await F.sb.rpc(name, args).abortSignal(ctl.signal);
      if (error) {
        const ambiguous = !error.code || /abort|fetch|network/i.test(error.message || '');
        return { ok: false, ambiguous, code: error.message || error.code };
      }
      return { ok: true, data };
    } catch (x) { return { ok: false, ambiguous: true, code: 'network' }; } finally { clearTimeout(t); }
  }
  // a write that may have reached the server even if the answer was lost: resend the SAME op id (the server returns the
  // first result and writes nothing twice) before ever telling the keeper to try again
  async function write(name, args, onWait) {
    for (let i = 0; i < 3; i++) {
      const r = await rpc(name, args, 20000);
      if (r.ok || !r.ambiguous) return r;
      if (onWait) onWait(i);
      await new Promise(ok => setTimeout(ok, [1200, 3000, 0][i]));
    }
    return { ok: false, ambiguous: true, code: 'network' };
  }
  function build(d) {
    const people = new Map(), kids = new Map(), parents = new Map();
    (d.people || []).forEach(p => people.set(p.id, p));
    (d.links || []).forEach(l => {
      if (!people.has(l.parent) || !people.has(l.child)) return;
      (kids.get(l.parent) || kids.set(l.parent, []).get(l.parent)).push(l);
      (parents.get(l.child) || parents.set(l.child, []).get(l.child)).push(l);
    });
    return { people, kids, parents, claims: d.claims || [], me: d.me, root: d.root };
  }
  async function load() {
    const r = await rpc('family_graph', { p_archive: ARC.id });
    if (!access.active()) return false;
    if (!r.ok && ROLE==='keeper') { access.lock();return false; }
    if (r.ok) { G = build(r.data); ROLE = 'keeper'; return true; }
    // not a keeper (0036: family_graph is keepers only). A member reads what row security lets them see: no protected
    // minors, no keepers-only or held people, no links touching them, and "Living" labels instead of living names.
    const sb = F.sb, A = ARC.id;
    const [ps, rs, xs, cs] = await Promise.all([
      sb.from('person').select('id, legacy_id, public_label, living_status, age_class, merged_into').eq('archive_id', A),
      sb.from('relationship').select('id, person_a, person_b, type').eq('archive_id', A).eq('status', 'asserted'),
      sb.from('external_identifier').select('person_id, value').eq('archive_id', A).eq('origin', 'ahnentafel_legacy'),
      sb.from('person_claim').select('person_id, status').eq('archive_id', A).eq('status', 'approved')]);
    if (ps.error || !ps.data || !ps.data.length) return false;
    const ahn = new Map((xs.data || []).map(x => [x.person_id, x.value]));
    const PT = ['biological_parent', 'adoptive_parent', 'step_parent', 'foster_parent', 'guardian', 'parent_unspecified'];
    const people = ps.data.filter(p => !p.merged_into).map(p => ({ id: p.id, legacy_id: p.legacy_id, name: p.public_label, living: p.living_status, age: p.age_class, audience: 'family', ahn: ahn.get(p.id) || null }));
    const root = (people.find(p => p.ahn === '1') || {}).id || null, me = ((cs.data || [])[0] || {}).person_id || null;
    G = build({ people, links: (rs.data || []).filter(l => PT.includes(l.type)).map(l => ({ id: l.id, parent: l.person_a, child: l.person_b, type: l.type })), claims: [], me: people.some(p => p.id === me) ? me : null, root });
    ROLE = 'member'; return true;
  }
  const P = id => G.people.get(id);
  const nm = id => { const p = P(id); return p ? p.name : ''; };
  const first = id => (nm(id).split(' ')[0] || nm(id));
  const childrenOf = id => (G.kids.get(id) || []).map(l => l.child);
  const parentsOf = id => (G.parents.get(id) || []).map(l => l.parent);
  const siblingsOf = id => { const s = new Set(); parentsOf(id).forEach(p => childrenOf(p).forEach(c => { if (c !== id) s.add(c); })); return [...s]; };
  const claimsUnder = id => G.claims.filter(c => c.ancestor === id);
  const linkOf = (parent, child) => (G.kids.get(parent) || []).find(l => l.child === child);

  /* ------------------------------------------------------------ state in the address (back button + reload keep context) */
  function stateUrl() {
    const u = new URL(location.href);
    ['p', 'm', 'v'].forEach(k => u.searchParams.delete(k));
    if (S.focus) u.searchParams.set('p', S.focus); u.searchParams.set('m', S.mode); u.searchParams.set('v', S.view);
    return u.pathname + u.search;
  }
  function go(mode, focus, push = true) {
    if (push && S.focus) S.trail.push({ mode: S.mode, focus: S.focus });
    S.trail = S.trail.slice(-6);
    S.mode = mode; S.focus = focus;
    history[push ? 'pushState' : 'replaceState']({ mode, focus, trail: S.trail, view: S.view }, '', stateUrl());
    draw();
  }
  addEventListener('popstate', ev => { const s = ev.state; if (!s) return; S.mode = s.mode; S.focus = s.focus; S.trail = s.trail || []; S.view = s.view || 'wheel'; draw(); });

  /* ------------------------------------------------------------ geometry: slices are derived from links, never stored */
  // descendants: ring 1 = focus's children share 360°; each next ring splits ONLY its parent's sector
  function descRings(focus, depth) {
    const rings = [], seen = new Set([focus]);
    let cur = [{ id: focus, a0: 0, a1: 360 }];
    for (let d = 0; d < depth; d++) {
      const next = [];
      cur.forEach(s => {
        const ks = childrenOf(s.id).filter(k => !seen.has(k));
        ks.forEach((k, i) => { seen.add(k); const w = (s.a1 - s.a0) / ks.length; next.push({ id: k, a0: s.a0 + i * w, a1: s.a0 + (i + 1) * w, via: s.id }); });
      });
      if (!next.length) break; rings.push(next); cur = next;
    }
    return rings;
  }
  // ancestors: ring 1 = focus's parents share 360°; each next ring splits its child's sector
  function ancRings(focus, depth) {
    const rings = []; let cur = [{ id: focus, a0: 0, a1: 360 }];
    for (let d = 0; d < depth; d++) {
      const next = [];
      cur.forEach(s => { const ps = parentsOf(s.id); ps.forEach((p, i) => { const w = (s.a1 - s.a0) / ps.length; next.push({ id: p, a0: s.a0 + i * w, a1: s.a0 + (i + 1) * w, via: s.id }); }); });
      if (!next.length) break; rings.push(next); cur = next;
    }
    return rings;
  }
  const R0 = 64, RW = 74;
  const pt = (r, a) => { const t = (a - 90) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; };
  function arc(r0, r1, a0, a1) {
    if (a1 - a0 >= 359.99) return `M${-r1},0A${r1},${r1} 0 1,0 ${r1},0A${r1},${r1} 0 1,0 ${-r1},0ZM${-r0},0A${r0},${r0} 0 1,1 ${r0},0A${r0},${r0} 0 1,1 ${-r0},0Z`;
    const big = a1 - a0 > 180 ? 1 : 0, [x0, y0] = pt(r1, a0), [x1, y1] = pt(r1, a1), [x2, y2] = pt(r0, a1), [x3, y3] = pt(r0, a0);
    return `M${x0},${y0}A${r1},${r1} 0 ${big},1 ${x1},${y1}L${x2},${y2}A${r0},${r0} 0 ${big},0 ${x3},${y3}Z`;
  }
  // a name that fits: drop whole words, never cut one in half (Wheel name rule, 13 Dec)
  function fit(name, px) {
    const max = Math.max(3, Math.floor(px / 8.2)); const w = String(name).split(/\s+/);
    for (let n = w.length; n > 0; n--) { const s = w.slice(0, n).join(' '); if (s.length <= max) return s; }
    return w[0].length <= max ? w[0] : '';
  }
  function relWord(id) {
    if (S.mode === 'desc') {
      let gen = 0, cur = id; const path = [];
      while (cur && cur !== S.focus && gen < 6) { const ps = parentsOf(cur); const up = ps.find(p => isDescOf(p, S.focus) || p === S.focus); if (!up) break; path.push(up); cur = up; gen++; }
      return gen === 1 ? `${first(S.focus)}'s child` : gen === 2 ? `${first(S.focus)}'s grandchild, ${first(path[0])}'s child` : `${first(S.focus)}'s descendant`;
    }
    return `on ${first(S.focus)}'s side`;
  }
  function isDescOf(id, anc, d = 0) { if (d > 8) return false; return parentsOf(id).some(p => p === anc || isDescOf(p, anc, d + 1)); }

  /* ------------------------------------------------------------ drawing */
  function draw() {
    if (!S.focus || !P(S.focus)) S.focus = G.root || G.me || [...G.people.keys()][0];
    $('asWheel').setAttribute('aria-pressed', S.view === 'wheel'); $('asList').setAttribute('aria-pressed', S.view === 'list');
    $('wheel').hidden = S.view !== 'wheel'; $('list').hidden = S.view !== 'list';
    $('h1').textContent = S.mode === 'desc' ? `${first(S.focus)}'s family` : `${first(S.focus)}'s Wheel`;
    const prev = S.trail[S.trail.length - 1];
    $('trail').innerHTML = prev && P(prev.focus) ? `<button type="button" class="t" id="backBtn">← Back to ${e(prev.mode === 'desc' ? first(prev.focus) + "'s family" : first(prev.focus) + "'s Wheel")}</button>` : '';
    if ($('backBtn')) $('backBtn').onclick = () => history.back();
    S.view === 'wheel' ? drawWheel() : drawList();
    const waiting = S.mode === 'desc' && ROLE === 'keeper' ? claimsUnder(S.focus).length : 0;
    $('waiting').hidden = !waiting;
    $('waiting').textContent = waiting ? `${waiting === 1 ? 'One grandchild is' : waiting + ' grandchildren are'} waiting for a parent to be named. Open ${first(S.focus)}'s card to name them.` : '';
    if (!S.sel || !P(S.sel)) S.sel = S.focus;
    openCard(S.sel, false);
  }
  function drawWheel() {
    const rings = S.mode === 'desc' ? descRings(S.focus, 3) : ancRings(S.focus, 3);
    const R = R0 + RW * Math.max(1, rings.length) + 8;
    let g = '';
    rings.forEach((ring, d) => ring.forEach(s => {
      const r0 = R0 + d * RW, r1 = r0 + RW, mid = (s.a0 + s.a1) / 2, span = s.a1 - s.a0;
      const p = P(s.id), priv = p.audience === 'keepers';
      const [tx, ty] = pt(r0 + RW / 2, mid);
      // label along the ring when the slice is wide, otherwise radial; never upside down
      const along = span * Math.PI / 180 * (r0 + RW / 2) > RW + 10;
      let rot = along ? mid : mid - 90; if (along ? (mid > 90 && mid < 270) : (mid > 180)) rot += 180;
      const room = along ? span * Math.PI / 180 * (r0 + RW / 2) - 10 : RW - 12;
      const label = `${p.name}, ${relWord(s.id)}${priv ? ', private to keepers' : ''}`;
      g += `<g class="sl${s.id === S.sel ? ' on' : ''}${priv ? ' priv' : ''}" role="button" tabindex="0" data-id="${e(s.id)}" aria-label="${e(label)}" aria-pressed="${s.id === S.sel}">
        <path d="${arc(r0, r1, s.a0, s.a1)}" class="g${d % 3}"/>
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${rot.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" text-anchor="middle" dominant-baseline="middle" aria-hidden="true">${e(fit(p.name, room))}</text></g>`;
    }));
    const c = P(S.focus);
    const empty = !rings.length ? `<text class="hint" x="0" y="${R0 + 30}" text-anchor="middle" aria-hidden="true">${S.mode === 'desc' ? 'No children added yet' : 'No parents added yet'}</text>` : '';
    $('wheel').innerHTML = `<svg viewBox="${-R} ${-R} ${2 * R} ${2 * R}" role="group" aria-label="${e(S.mode === 'desc' ? first(S.focus) + "'s children and grandchildren" : first(S.focus) + "'s parents and grandparents")}">
      <g class="sl centre${S.focus === S.sel ? ' on' : ''}" role="button" tabindex="0" data-id="${e(S.focus)}" aria-label="${e(c.name + ', centre of the Wheel')}" aria-pressed="${S.focus === S.sel}">
        <circle r="${R0 - 2}"/><text x="0" y="0" text-anchor="middle" dominant-baseline="middle" aria-hidden="true">${e(fit(c.name, 2 * R0 - 16))}</text></g>${g}${empty}</svg>`;
    $('wheel').querySelectorAll('.sl').forEach(el => {
      const pick = () => { opener = el; S.sel = el.dataset.id; draw(); focusSel(); };
      el.addEventListener('click', pick);
      el.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(); } });
    });
  }
  function focusSel() { const el = document.querySelector(`#${S.view === 'wheel' ? 'wheel' : 'list'} [data-id="${CSS.escape(S.sel)}"]`); if (el) el.focus(); }
  // the matching nested List: the same people, the same actions
  function drawList() {
    const seen = new Set();
    const row = (id, depth) => {
      if (seen.has(id) || depth > 4) return ''; seen.add(id);
      const p = P(id), ks = S.mode === 'desc' ? childrenOf(id) : parentsOf(id);
      const waiting = S.mode === 'desc' && ROLE === 'keeper' ? claimsUnder(id).filter(c => P(c.descendant)) : [];
      return `<li><div class="lr${id === S.sel ? ' on' : ''}"><button type="button" class="t who" data-id="${e(id)}" aria-pressed="${id === S.sel}">${e(p.name)}</button>
        ${p.audience === 'keepers' ? '<span class="tag">Private</span>' : ''}${canWrite() || canSuggest() ? `<button type="button" class="q sm" data-addkid="${e(id)}">+ Add a child<span class="sr"> of ${e(p.name)}</span></button>` : ''}</div>
        ${ks.length || waiting.length ? `<ul>${ks.map(k => row(k, depth + 1)).join('')}${waiting.map(c => `<li><div class="lr"><span>${e(nm(c.descendant))}</span> <span class="mut">grandchild, parent not named yet</span></div></li>`).join('')}</ul>` : ''}</li>`;
    };
    $('list').innerHTML = `<ul class="tree" aria-label="${e(S.mode === 'desc' ? first(S.focus) + "'s descendants" : first(S.focus) + "'s ancestors")}">${row(S.focus, 0)}</ul>`;
    $('list').querySelectorAll('[data-id]').forEach(b => b.onclick = () => { opener = b; S.sel = b.dataset.id; draw(); focusSel(); });
    $('list').querySelectorAll('[data-addkid]').forEach(b => b.onclick = () => { opener = b; S.sel = b.dataset.addkid; draw(); form({ kind: 'child', parent: b.dataset.addkid }); });
  }

  /* ------------------------------------------------------------ the person card */
  const canWrite = () => ROLE === 'keeper';
  const canSuggest = () => ROLE === 'member';
  function peopleLinks(ids, rel) {
    return ids.map(id => `<li><button type="button" class="t" data-go="${e(id)}">${e(nm(id))}</button>${canWrite() && rel ? `<button type="button" class="t fix" data-fix="${e(rel(id))}" aria-label="Fix the link between ${e(nm(id))} and ${e(nm(S.sel))}">Fix</button>` : ''}</li>`).join('');
  }
  function openCard(id, focus = true) {
    const p = P(id); if (!p) return; S.sel = id;
    const ps = parentsOf(id), sib = siblingsOf(id), ks = childrenOf(id), waiting = canWrite() ? claimsUnder(id).filter(c => P(c.descendant)) : [];
    const facts = [p.living === 'deceased' ? 'Has died' : p.living === 'living' ? 'Living' : null, p.age === 'minor' ? 'Under 18' : null,
      canWrite() ? (p.audience === 'keepers' ? 'Only keepers see this person' : 'Family members of this archive can see this person') : null].filter(Boolean);
    $('card').hidden = false;
    $('card').innerHTML = `<div class="ch"><h2 id="cardH" tabindex="-1">${e(p.name)}</h2>${id === G.me ? '<span class="tag live">You</span>' : ''}</div>
      ${facts.length ? `<p class="mut facts">${facts.map(e).join(' · ')}</p>` : ''}
      <section class="fam-sec" aria-labelledby="famH"><h3 id="famH">Family</h3>
        ${ps.length ? `<h4>Parents</h4><ul class="pl">${peopleLinks(ps, x => linkOf(x, id).id)}</ul>` : ''}
        ${sib.length ? `<h4>Brothers and sisters</h4><ul class="pl">${peopleLinks(sib)}</ul>` : ''}
        <div class="kh"><h4 id="kidsH">Children</h4>${canWrite() || canSuggest() ? `<button type="button" class="q sm" id="addKid" aria-describedby="kidsH">+ Add a child</button>` : ''}</div>
        ${ks.length ? `<ul class="pl">${peopleLinks(ks, x => linkOf(id, x).id)}</ul>` : '<p class="mut none">None added yet.</p>'}
        ${waiting.length ? `<h4>Grandchildren waiting for a parent</h4><ul class="pl">${waiting.map(c => `<li>${e(nm(c.descendant))} <button type="button" class="t" data-resolve="${e(c.id)}">Name the parent</button></li>`).join('')}</ul>` : ''}
      </section>
      <div class="row acts">
        ${canWrite() || canSuggest() ? `<button type="button" class="q" id="addRel" aria-expanded="false" aria-controls="relMenu">Add a relative</button>` : ''}
        ${S.mode === 'desc' && S.focus === id ? `<button type="button" class="q" id="showAnc">Show ${e(first(id))}'s parents</button>` : `<button type="button" class="q" id="showDesc">Show descendants</button>`}
      </div>
      <div class="relmenu row" id="relMenu" hidden><button type="button" class="q sm" data-rel="child">A child</button><button type="button" class="q sm" data-rel="grandchild">A grandchild</button></div>
      ${!canWrite() && ROLE === 'member' ? `<p class="mut">You can suggest people. A keeper of this family checks each one before it is added.</p>` : ''}
      <div id="formBox"></div>`;
    const c = $('card');
    c.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { opener = b; S.sel = b.dataset.go; draw(); $('cardH').focus(); });
    c.querySelectorAll('[data-fix]').forEach(b => b.onclick = () => { opener = b; fixForm(b.dataset.fix); });
    c.querySelectorAll('[data-resolve]').forEach(b => b.onclick = () => { opener = b; resolveForm(b.dataset.resolve); });
    if ($('addKid')) $('addKid').onclick = ev => { opener = ev.currentTarget; form({ kind: 'child', parent: id }); };
    if ($('addRel')) $('addRel').onclick = ev => { const m = $('relMenu'); m.hidden = !m.hidden; ev.currentTarget.setAttribute('aria-expanded', !m.hidden); if (!m.hidden) m.querySelector('button').focus(); };
    c.querySelectorAll('[data-rel]').forEach(b => b.onclick = () => { opener = $('addRel'); form({ kind: b.dataset.rel, parent: id }); });
    if ($('showDesc')) $('showDesc').onclick = () => { S.sel = id; go('desc', id); $('cardH').focus(); };
    if ($('showAnc')) $('showAnc').onclick = () => { S.sel = id; go('anc', id); $('cardH').focus(); };
    if (focus) $('cardH').focus();
  }

  /* ------------------------------------------------------------ add form (one inline card, edit in place) */
// Local review candidate. Preserve in-progress controls across a valid return.
function watchAccess(sb, identity, check, invalidate, resume) {
  let generation = 0, stopped = false, checking = false;
  const body = document.body;
  const display=body.style.getPropertyValue('display'), priority=body.style.getPropertyPriority('display');
  function reveal(){
    if(display)body.style.setProperty('display',display,priority);else body.style.removeProperty('display');
    body.inert=false;body.hidden=false;
  }
  let screen, renewal, expiry;
  // Bound the lifetime of the currently rendered private view. Never run when hidden.
  function arm(){
    clearTimeout(renewal); clearTimeout(expiry);
    if(stopped || document.hidden || screen || body.hidden)return;
    renewal=setTimeout(()=>verify(true),25000);
    expiry=setTimeout(()=>{if(!stopped)pause()},30000);
  }
  function pause(){
    if(stopped)return;
    hold(); checking=false;
    screen=document.createElement('main');
    const retry=document.createElement('button');
    retry.textContent='Check access again';retry.id='recheckAccess';
    retry.onclick=verify;
    screen.append('Please check your access before continuing. ',retry);
    document.documentElement.append(screen);
  }
  function hold(){
    clearTimeout(renewal);clearTimeout(expiry);screen?.remove();screen=null;
    generation++;checking=false;
    body.style.setProperty('display','none','important');
    body.hidden = true;
    body.inert = true;
  }
  function lock(){
    if(stopped) return;
    stopped=true; hold(); invalidate();
    const box=document.createElement('main'), msg=document.createElement('p'), retry=document.createElement('button');
    msg.textContent='Please check your access before continuing.';
    retry.textContent='Reload page';
    retry.onclick=()=>location.reload();
    box.append(msg,retry); body.replaceChildren(box);
    document.title='Check access | Four Frogs Family';
    reveal();
  }
  async function verify(quiet=false){
    if(stopped || document.hidden) return;
    quiet=quiet===true;
    if(!quiet)hold();
    checking=true;
    const stamp=generation;
    const timer=setTimeout(()=>{if(stamp===generation)pause()},15000);
    try{
      const u=await sb.auth.getUser();
      const m=await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      const valid=!u.error && u.data?.user?.id===identity && !m.error && m.data &&
        (m.data.nextLevel!=='aal2'||m.data.currentLevel==='aal2') && await check(m.data.currentLevel);
      if(stopped||stamp!==generation||document.hidden)return;
      if(!valid)return pause();
      if(!quiet&&resume)resume();
      reveal();arm();
    }catch { if(stamp===generation)pause(); }
    finally{clearTimeout(timer); if(stamp===generation)checking=false;}
  }
  window.addEventListener('pagehide',hold);
  window.addEventListener('pageshow',e=>{if(e.persisted)verify()});
  document.addEventListener('visibilitychange',()=>{if(!stopped){if(document.hidden)hold();else verify();}});
  sb.auth.onAuthStateChange((event,s)=>{
    if(stopped)return;
    if(event==='SIGNED_OUT'||s?.user?.id!==identity){lock();return;}
    if(event!=='INITIAL_SESSION'){
      hold();const epoch=generation;setTimeout(()=>{if(epoch===generation)verify()},0);
    }
  });
  window.addEventListener('focus',()=>{if(!stopped && !document.hidden && !checking && !screen)verify()});
  arm();
  return {lock,active:()=>!stopped,epoch:()=>generation};
}
  let viewer, access;
  const DRAFT = k => 'ff-fam-draft:' + viewer + ':' + ROLE + ':' + CODE + ':' + k;
  function radios(name, opts, val, legend, hint) {
    return `<fieldset><legend>${legend}</legend>${hint ? `<span class="hint mut">${hint}</span>` : ''}<div class="pills">${opts.map(([v, l]) => `<label class="pill"><input type="radio" name="${name}" value="${e(v)}"${v === val ? ' checked' : ''}> ${e(l)}</label>`).join('')}</div></fieldset>`;
  }
  function form(o) {
    // o: { kind: 'child' | 'grandchild', parent, via?, chain? }  parent = the person whose card it is
    const key = o.kind + ':' + o.parent, saved = (() => { try { return JSON.parse(sessionStorage.getItem(DRAFT(key)) || 'null'); } catch { return null; } })() || {};
    const d = Object.assign({ name: '', age: 'unknown', living: 'unknown', audience: 'keepers', type: 'parent_unspecified', other: '', via: o.via || '', match: '', op: newOp() }, saved);
    if(o.via) d.via=o.via;
    d.match='';
    const who = o.displayParent ? o.displayParent.split(' ')[0] : first(o.parent), kids = o.displayParent ? [] : childrenOf(o.parent);
    const title = o.kind === 'child' ? `Add ${who}'s child` : `Add ${who}'s grandchild`;
    $('relMenu') && ($('relMenu').hidden = true);
    $('formBox').innerHTML = `<form class="addf box" id="addF" novalidate aria-labelledby="addH">
      <h3 id="addH" tabindex="-1">${e(title)}</h3>
      ${o.kind === 'grandchild' ? `<fieldset><legend>Which of ${e(who)}'s children is their parent?</legend><div class="pills col">
        ${kids.map(k => `<label class="pill"><input type="radio" name="via" value="${e(k)}"${d.via === k ? ' checked' : ''}> ${e(nm(k))}</label>`).join('')}
        <label class="pill"><input type="radio" name="via" value="new"${d.via === 'new' ? ' checked' : ''}> Someone not listed yet</label>
        <label class="pill"><input type="radio" name="via" value="unknown"${d.via === 'unknown' ? ' checked' : ''}> Not known yet</label></div>
        <span class="hint mut" id="viaHint"></span></fieldset>` : ''}
      <div class="f"><label for="fName">Name or nickname</label><input id="fName" type="text" maxlength="120" autocomplete="off" value="${e(d.name)}" aria-describedby="mHint"></div>
      <div id="matches" class="matches" aria-live="polite"></div><span id="mHint" class="sr"></span>
      ${radios('age', [['adult', 'Adult'], ['minor', 'Under 18'], ['unknown', 'Not sure']], d.age, 'Age')}
      ${radios('living', [['living', 'Living'], ['deceased', 'Has died'], ['unknown', 'Not sure']], d.living, 'Living?')}
      ${radios('audience', [['keepers', 'Only keepers of this family'], ['family', 'Family members of this archive']], d.audience, 'Who can see them?', 'Nothing is ever public from here. Under 18s and anyone whose age isn’t known stay with keepers only.')}
      <details class="more"${d.type !== 'parent_unspecified' || d.other ? ' open' : ''}><summary>Relationship details <span class="mut">(optional)</span></summary>
        <div class="f"><label for="fType">How they are related to <span class="pn">${e(o.kind === 'child' ? who : 'their parent')}</span></label><select id="fType">${PARENT_TYPES.map(([v, l]) => `<option value="${v}"${v === d.type ? ' selected' : ''}>${e(l)}</option>`).join('')}</select></div>
        ${radios('other', [['', 'Add later'], ['not_known', 'Not known'], ['prefer_not', 'Prefer not to say']], d.other, 'Their other parent')}
      </details>
      <p class="mut perm" id="perm"></p>
      <div class="row"><button type="submit" id="go"></button><button type="button" class="q" id="pause">Pause</button><button type="button" class="t" id="cancel">Cancel</button></div>
      <p class="status" id="st" role="status"></p></form>`;
    const f = $('addF'), val = n => (f.querySelector(`input[name=${n}]:checked`) || {}).value;
    const keep = () => { d.name = $('fName').value; d.age = val('age'); d.living = val('living'); d.audience = val('audience'); d.type = $('fType').value; d.other = val('other') || ''; d.via = val('via') || d.via; try { sessionStorage.setItem(DRAFT(key), JSON.stringify(d)); } catch {} };
    const label = () => {
      const n = ($('fName').value.trim().split(/\s+/)[0]) || (o.kind === 'child' ? who + "'s child" : who + "'s grandchild");
      const forced = (val('age') !== 'adult' && val('living') !== 'deceased');
      f.querySelectorAll('input[name=audience]').forEach(i => { if (i.value === 'family') { i.disabled = forced; if (forced && i.checked) f.querySelector('input[name=audience][value=keepers]').checked = true; } });
      const priv = val('audience') === 'keepers';
      $('go').textContent = canWrite() ? (d.match ? `Link ${n} as ${o.kind === 'child' ? who + "'s child" : 'their grandchild'}` : `Add ${n}${priv ? ' privately' : ''}`) : 'Send for review';
      $('perm').textContent = canWrite() ? (priv ? `Only keepers of this family will see ${n}.` : `Family members of this archive will see ${n} as “Living”.`)
        : `A keeper of this family checks it first. Nothing changes until they add it.`;
      if (o.kind === 'grandchild') { const v = val('via'); $('viaHint').textContent = v === 'unknown' ? `${n} will be kept as ${who}'s grandchild, waiting for a parent. Nobody is made up and ${n} is not put down as ${who}'s child.` : v === 'new' ? `First you'll add ${who}'s child, then ${n}.` : ''; }
    };
    let tm, seq=0, checkedName=null;
    const look = () => {
      clearTimeout(tm); seq++; checkedName=null; d.match=''; $('matches').textContent=''; $('mHint').textContent='';
      tm=setTimeout(checkName,350);
    };
    async function checkName() {
      const current=++seq;
      if (!f.isConnected) return;
      const q = $('fName').value.trim(); if (!canWrite() || !q) { $('matches').innerHTML = ''; d.match = ''; label(); return; }
      const r = await rpc('family_find', { p_archive: ARC.id, p_name: q }); if (current!==seq || !f.isConnected || $('fName').value.trim()!==q) return;
      if(!r.ok){$('st').textContent='We couldn’t check for a match. Please try again.';return;}
      checkedName=q;
      const hits = (r.data || []).filter(x => x.id !== o.parent);
      if (!hits.length) { $('matches').innerHTML = ''; d.match = ''; label(); return; }
      $('matches').innerHTML = `<fieldset><legend>Is this someone already here?</legend><div class="pills col">
        ${hits.map(x => { const already = childrenOf(o.parent).includes(x.id); return `<label class="pill"><input type="radio" name="match" value="${e(x.id)}"${d.match === x.id ? ' checked' : ''}${already ? ' disabled' : ''}> ${e(x.name)}<small>${x.parents && x.parents.length ? ' · child of ' + e(x.parents.join(' and ')) : ''}${already ? ' · already ' + e(who) + "'s child" : ''}</small></label>`; }).join('')}
        <label class="pill"><input type="radio" name="match" value=""> No, someone new with the same name</label></div>
        <span class="hint mut">Nobody is ever joined together without you choosing it.</span></fieldset>`;
      $('mHint').textContent = `${hits.length} ${hits.length === 1 ? 'person has' : 'people have'} a similar name.`;
      $('matches').querySelectorAll('input[name=match]').forEach(i => i.onchange = () => { d.match = i.value; keep(); label(); });
      label();
    }
    f.addEventListener('input', () => { label(); keep(); }); f.addEventListener('change', () => { if (f.isConnected) { label(); keep(); } });
    $('fName').addEventListener('input', look);
    $('pause').onclick = () => { keep(); close(`Saved for later. Open ${title} again to carry on.`); };
    $('cancel').onclick = () => { try { sessionStorage.removeItem(DRAFT(key)); } catch {} close(''); };
    f.onsubmit = async ev => {
      ev.preventDefault(); keep();
      const name = $('fName').value.trim();
      if (!name && !d.match) { $('st').textContent = 'Please give a name or nickname.'; $('fName').focus(); return; }
      if (canWrite()) {
        if (name!==checkedName) { clearTimeout(tm); await checkName(); }
        if (!f.isConnected || name!==checkedName || $('go').disabled) return;
        const matches=$('matches');
        if (matches.querySelector('input') && !matches.querySelector('input:checked')) {
          $('st').textContent='Choose an existing person or confirm a new person first.';matches.querySelector('input:not(:disabled)').focus();return;
        }
        d.match=matches.querySelector('input:checked')?.value||'';
      }
      const via = o.kind === 'grandchild' ? val('via') : null;
      if (o.kind === 'grandchild' && !via) { $('st').textContent = `Please choose which of ${who}'s children is their parent, or “Not known yet”.`; f.querySelector('input[name=via]').focus(); return; }
      if (via === 'new' && !canWrite()) { form({ kind: 'child', parent: o.parent, anchorRef: o.anchorRef }); return; }
      if (via === 'new') { try { sessionStorage.setItem(DRAFT('then'), JSON.stringify({ grand: o.parent, d })); } catch {} form({ kind: 'child', parent: o.parent, chain: 'grand' }); $('st').textContent = ''; return; }
      keep();
      const person = { name, age: d.age, living: d.living, audience: d.audience };
      const note = d.other === 'not_known' ? 'Other parent: not known' : d.other === 'prefer_not' ? 'Other parent: prefer not to say' : null;
      $('go').disabled = true; $('st').textContent = 'Saving…';
      if (!canWrite()) return suggest(o, person, note, via);
      const wait = i => { $('st').textContent = `Checking whether ${name || 'it'} was saved… (${i + 1})`; };
      const r = o.kind === 'child'
        ? await write('family_add_child', { p_archive: ARC.id, p_op_id: d.op, p_parent: o.parent, p_child: d.match ? null : person, p_existing: d.match || null, p_type: d.type, p_note: note }, wait)
        : await write('family_add_grandchild', { p_archive: ARC.id, p_op_id: d.op, p_grandparent: o.parent, p_via: via === 'unknown' ? null : via, p_child: d.match ? null : person, p_existing: d.match || null, p_type: d.type, p_note: note }, wait);
      $('go').disabled = false;
      if (!r.ok) {
        $('st').textContent = r.ambiguous ? 'We couldn’t reach the archive. Nothing is lost: press the button again when you’re back online, and it won’t be added twice.'
          : ({ duplicate_link: `${name} is already linked to ${who}.`, would_make_cycle: 'That would make someone their own ancestor, so it wasn’t saved.', not_their_child: `That person isn’t one of ${who}'s children.`, name_required: 'Please give a name or nickname.' }[r.code]
            || (r.code === 'not found' ? 'You can’t add people to this family right now. Your keeper rights may have changed. Nothing was saved.' : 'That didn’t save. Nothing was changed.'));
        return;
      }
      try { sessionStorage.removeItem(DRAFT(key)); } catch {}
      if(!await load()) return;
      const res = r.data, nid = res.person_id;
      const then = (() => { try { return JSON.parse(sessionStorage.getItem(DRAFT('then')) || 'null'); } catch { return null; } })();
      if (o.chain === 'grand' && then) { sessionStorage.removeItem(DRAFT('then')); S.sel = then.grand; draw(); form({ kind: 'grandchild', parent: then.grand, via: nid }); say(`${nm(nid)} was added as ${who}'s child. Now add their child.`); return; }
      success(o, res);
    };
    label(); look();
    $('addH').focus();
  }
  function success(o, res) {
    const nid = res.person_id, n = first(nid), who = first(o.parent);
    const parentId = res.parent_id, linkId = res.link_id;
    S.sel = o.parent; draw();
    const msg = res.claim_id ? `${n} was added as ${who}'s grandchild. Their parent isn’t named yet.`
      : o.kind === 'child' ? `${n} was ${res.created === false ? 'linked' : 'added'} as ${who}'s child.` : `${n} was added as ${first(parentId)}'s child, ${who}'s grandchild.`;
    $('formBox').innerHTML = `<div class="done box" role="status"><p class="ok" id="okH" tabindex="-1">${e(msg)}${res.repeat ? ' <span class="mut">(It had already saved.)</span>' : ''}</p>
      <div class="row"><button type="button" id="moreKid">Add ${e(n)}'s child</button><button type="button" class="q" id="moreSib">Add another child of ${e(o.kind === 'child' || !parentId ? who : first(parentId))}</button><button type="button" class="q" id="doneB">Done</button></div>
      ${linkId ? `<p><button type="button" class="t" id="wrong">Wrong parent? Fix this link</button> <span class="mut">${e(n)} stays in the family either way.</span></p>` : ''}</div>`;
    $('moreKid').onclick = ev => { opener = ev.currentTarget; S.sel = nid; draw(); form({ kind: 'child', parent: nid }); };
    $('moreSib').onclick = ev => { opener = ev.currentTarget; const p = o.kind === 'child' || !parentId ? o.parent : parentId; S.sel = p; draw(); form({ kind: 'child', parent: p }); };
    $('doneB').onclick = () => { S.sel = nid; draw(); focusSel(); say(`${nm(nid)} selected.`); };
    if ($('wrong')) $('wrong').onclick = ev => { opener = ev.currentTarget; fixForm(linkId); };
    $('okH').focus(); say(msg);
  }
  function close(msg) { $('formBox').innerHTML = msg ? `<p class="mut" role="status">${e(msg)}</p>` : ''; if (opener && opener.isConnected) opener.focus(); else $('cardH') && $('cardH').focus(); }

  /* ------------------------------------------------------------ fix a mistaken link without deleting anyone */
  function fixForm(linkId) {
    const l = [...G.kids.values()].flat().find(x => x.id === linkId); if (!l) return;
    const n = first(l.child), others = [...G.people.values()].filter(p => p.id !== l.child && p.id !== l.parent && !isDescOf(p.id, l.child));
    $('formBox').innerHTML = `<form class="addf box" id="fixF" aria-labelledby="fixH"><h3 id="fixH" tabindex="-1">Fix: ${e(n)} as ${e(first(l.parent))}'s child</h3>
      <div class="f"><label for="fixTo">Who is ${e(n)}'s parent instead?</label><select id="fixTo"><option value="">Nobody here: just remove this link</option>${others.map(p => `<option value="${e(p.id)}">${e(p.name)}</option>`).join('')}</select></div>
      <div class="f"><label for="fixWhy">Note <span class="mut">(optional)</span></label><input id="fixWhy" type="text" maxlength="300"></div>
      <p class="mut">${e(n)} stays in the family. The old link is kept in the history, marked as corrected.</p>
      <div class="row"><button type="submit">Save the fix</button><button type="button" class="t" id="fixCancel">Cancel</button></div><p role="status" id="fixSt"></p></form>`;
    const op = newOp();
    $('fixCancel').onclick = () => close('');
    $('fixF').onsubmit = async ev => {
      ev.preventDefault(); $('fixSt').textContent = 'Saving…';
      const r = await write('family_correct', { p_archive: ARC.id, p_op_id: op, p_link: linkId, p_new_parent: $('fixTo').value || null, p_new_type: null, p_note: $('fixWhy').value || null });
      if (!r.ok) { $('fixSt').textContent = r.ambiguous ? 'We couldn’t reach the archive. Press Save again; it won’t be done twice.' : r.code === 'duplicate_link' ? 'They are already linked that way.' : r.code === 'would_make_cycle' ? 'That would make someone their own ancestor.' : 'That didn’t save.'; return; }
      if(!await load()) return; S.sel = l.child; draw(); $('formBox').innerHTML = `<p class="ok" role="status" tabindex="-1" id="okH">Fixed. ${e(n)} is ${r.data.parent_id ? e(first(r.data.parent_id)) + "'s child now" : 'no longer linked to ' + e(first(l.parent))}.</p>`; $('okH').focus();
    };
    $('fixH').focus();
  }
  function resolveForm(claimId) {
    const c = G.claims.find(x => x.id === claimId); if (!c) return;
    const ks = childrenOf(c.ancestor), n = first(c.descendant);
    $('formBox').innerHTML = `<form class="addf box" id="resF" aria-labelledby="resH"><h3 id="resH" tabindex="-1">Which of ${e(first(c.ancestor))}'s children is ${e(n)}'s parent?</h3>
      <div class="pills col">${ks.map(k => `<label class="pill"><input type="radio" name="rp" value="${e(k)}"> ${e(nm(k))}</label>`).join('')}</div>
      ${ks.length ? '' : `<p class="mut">Add ${e(first(c.ancestor))}'s child first, then name them here.</p>`}
      <div class="row"><button type="submit"${ks.length ? '' : ' disabled'}>Save</button><button type="button" class="t" id="resCancel">Not yet</button></div><p role="status" id="resSt"></p></form>`;
    const op = newOp();
    $('resCancel').onclick = () => close('');
    $('resF').onsubmit = async ev => {
      ev.preventDefault(); const v = ($('resF').querySelector('input[name=rp]:checked') || {}).value; if (!v) { $('resSt').textContent = 'Please choose one.'; return; }
      const r = await write('family_resolve_claim', { p_archive: ARC.id, p_op_id: op, p_claim: claimId, p_parent: v });
      if (!r.ok) { $('resSt').textContent = r.ambiguous ? 'We couldn’t reach the archive. Press Save again; it won’t be done twice.' : 'That didn’t save.'; return; }
      if(!await load()) return; draw(); $('formBox').innerHTML = `<p class="ok" role="status" tabindex="-1" id="okH">${e(n)} is ${e(first(v))}'s child now.</p>`; $('okH').focus();
    };
    $('resH').focus();
  }

  /* ------------------------------------------------------------ suggestions (members and contributors): private intake only */
  // related people travel together in ONE suggestion, so a grandchild never arrives without its proposed parent
  const chain = { anchor: null, people: [] };
  async function suggest(o, person, note, via) {
    if (!chain.anchor) chain.anchor = o.anchorRef || { person_id: o.parent, label: first(o.parent) };
    const ref = 'r' + (chain.people.length + 1);
    // parent: 'anchor' | an earlier ref in this suggestion | the id of one of the anchor's children | null (not known)
    const parent = o.parentRef || (o.kind === 'child' ? 'anchor' : via && via !== 'unknown' ? via : null);
    chain.people.push(Object.assign({ ref, parent, relation: o.kind, note }, person));
    showChain(o, ref);
  }
  function showChain(o, lastRef) {
    const last = chain.people.find(x => x.ref === lastRef), anchorName = chain.anchor.label;
    const line = x => { const par = x.parent === 'anchor' ? anchorName : x.parent ? ((chain.people.find(y => y.ref === x.parent) || {}).name || nm(x.parent)) : null;
      return `<li>${e(x.name)} <span class="mut">${par ? '· child of ' + e(par) : '· grandchild of ' + e(anchorName) + ', parent not known'}</span></li>`; };
    $('formBox').innerHTML = `<div class="box done"><h3 id="chH" tabindex="-1">Ready to send</h3><ul class="pl">${chain.people.map(line).join('')}</ul>
      <div class="f"><label for="src">How do you know? <span class="mut">(optional)</span></label><input id="src" type="text" maxlength="300" placeholder="I’m Robin’s cousin"></div>
      <div class="row"><button type="button" id="moreKid">Add ${e(last.name.split(' ')[0])}'s child too</button><button type="button" id="send">Send for review</button><button type="button" class="t" id="drop">Start over</button></div>
      <p class="mut">They go to the keepers together, as one suggestion. Nothing changes until a keeper adds them.</p><p role="status" id="sendSt"></p></div>`;
    $('moreKid').onclick = () => form(Object.assign({}, o, { kind: 'child', parent: o.parent, parentRef: lastRef, displayParent: last.name, anchorRef: chain.anchor }));
    $('drop').onclick = () => { chain.anchor = null; chain.people = []; close(''); };
    $('send').onclick = async () => {
      const id = chain.client || (chain.client = newOp()); $('send').disabled = true; $('sendSt').textContent = 'Sending…';
      const payload = { v: 1, title: `Relatives of ${anchorName}`, anchor: chain.anchor, people: chain.people, source: $('src').value || null };
      let r;
      for (let i = 0; i < 3; i++) {
        r = await F.fn('contribute', { op: 'suggest', archive_id: ARC.id, client_id: id, kind: 'add_relative', payload }, { timeout: 20000 });
        if (r.ok || (r.status && r.status < 500 && r.status !== 429)) break;
        $('sendSt').textContent = 'Checking whether it arrived…'; await new Promise(ok => setTimeout(ok, [1500, 4000, 0][i]));
      }
      $('send').disabled = false;
      if (r.ok && r.data.receipt_code) {
        $('formBox').innerHTML = `<div class="box done" role="status"><p class="ok" id="okH" tabindex="-1">Sent for review. Your reference is <b>${e(r.data.receipt_code)}</b>.</p><p class="mut">A keeper of this family will check it. You can see it under My account.</p></div>`;
        chain.anchor = null; chain.people = []; chain.client = null; $('okH').focus();
      } else $('sendSt').textContent = r.status === 0 || r.status >= 500 ? 'We couldn’t reach the archive. Press Send again; it won’t arrive twice.' : 'You can’t send suggestions to this family right now. Nothing was sent.';
    };
    $('chH').focus();
  }

  /* ------------------------------------------------------------ start */
  async function start() {
    if (!window.FFF) { $('gate').textContent = 'This page could not load. Please refresh.'; return; }
    F = window.FFF;
    const { data: { session } } = await F.sb.auth.getSession();
    if (!session) { $('gate').innerHTML = `Please <a href="/sign-in/?next=${encodeURIComponent(location.pathname + location.search)}">sign in</a> to see this family.`; return; }
    // the archive: members read it directly; contributors only learn it from their own allowed list
    viewer = session.user.id;
    access=watchAccess(F.sb,viewer,async level=>{
      if(!ARC || !ROLE) return false;
      if (ROLE==='keeper') {
          if(level!=='aal2')return false;
          const m=await F.sb.from('archive_membership').select('archive_id,role,status,ended_at,expires_at').eq('user_id',viewer).eq('archive_id',ARC.id);
          return !m.error && m.data?.some(row=>row.archive_id===ARC.id && ['editor','owner'].includes(row.role) && row.status==='active' && row.ended_at===null && (row.expires_at===null||Date.parse(row.expires_at)>Date.now()));
        }
      if (ARC.contributorOnly) {
          const t=await F.fn('contribute',{op:'targets'},{expectedUser:viewer,timeout:12000});
          return t.ok && t.data.archives?.some(a=>a.id===ARC.id&&a.code===CODE);
        }
        const a=await F.sb.from('archive').select('id').eq('id',ARC.id).limit(1);
      return !a.error && a.data?.[0]?.id===ARC.id;
    },()=>{G=null;ROLE=null;});
    F.sb.auth.onAuthStateChange((event,next)=>{
      if(event!=='SIGNED_OUT' && next && next.user.id===viewer) return;
      document.body.hidden=true;
      try { Object.keys(sessionStorage).filter(k=>k.startsWith('ff-fam-draft:')).forEach(k=>sessionStorage.removeItem(k)); } catch {}
      location.reload();
    });
    const { data: arcs } = await F.sb.from('archive').select('id, code, name').eq('code', CODE).limit(1);
    ARC = arcs && arcs[0];
    if (!ARC) { const t = await F.fn('contribute', { op: 'targets' }, { timeout: 12000 }); const a = t.ok && (t.data.archives || []).find(x => x.code === CODE); if (a) ARC = { id: a.id, code: CODE, name: a.name, contributorOnly: true }; }
    if (!ARC) { $('gate').textContent = 'This family isn’t shared with you.'; return; }
    $('arcName').textContent = ARC.name || '';
    if (ARC.contributorOnly || !(await load())) {
      if(!access.active())return;
      const anchor = qs.get('suggest'), label = (qs.get('n') || '').slice(0, 60);
      if (!anchor || !label) { $('gate').textContent = 'Open a person’s card in the family archive to suggest a relative.'; return; }
      // contributor: no family data is read at all; the card is just for the person they came from
      ROLE = 'member'; G = { people: new Map([['anchor', { id: 'anchor', name: label }]]), kids: new Map(), parents: new Map(), claims: [] };
      $('gate').hidden = true; $('stage').hidden = false; $('h1').textContent = `Suggest a relative of ${label}`;
      $('card').hidden = false;
      $('card').innerHTML = `<div class="ch"><h2 id="cardH" tabindex="-1">${e(label)}</h2></div><p class="mut">You can suggest people. A keeper of this family checks each one before it is added.</p>
        <div class="row"><button type="button" id="sgKid">+ Add a child</button><button type="button" class="q" id="sgGrand">Add a grandchild</button></div><div id="formBox"></div>`;
      $('view').hidden = true; $('stage').classList.add('solo');
      const ref = /^[A-Za-z0-9_.-]{1,32}$/.test(anchor) ? { legacy_id: anchor, label } : null;
      if (!ref) { $('gate').hidden = false; $('gate').textContent = 'That link isn’t complete.'; return; }
      $('sgKid').onclick = ev => { opener = ev.currentTarget; form({ kind: 'child', parent: 'anchor', anchorRef: ref }); };
      $('sgGrand').onclick = ev => { opener = ev.currentTarget; form({ kind: 'grandchild', parent: 'anchor', anchorRef: ref }); };
      return;
    }
    $('gate').hidden = true; $('stage').hidden = false; $('tools').hidden = false;
    if (ROLE !== 'keeper') { const lv = await F.sb.auth.mfa.getAuthenticatorAssuranceLevel(); if (lv.data && lv.data.nextLevel === 'aal2' && lv.data.currentLevel !== 'aal2') { $('gate').hidden = false; $('gate').innerHTML = `Keepers: <a href="/sign-in/?next=${encodeURIComponent(location.pathname + location.search)}">finish signing in with your 2-step code</a> to add people. Until then you can suggest them.`; } }
    S.focus = qs.get('p') && P(qs.get('p')) ? qs.get('p') : (G.root || G.me);
    S.mode = qs.get('m') === 'desc' ? 'desc' : 'anc'; S.view = qs.get('v') === 'list' ? 'list' : 'wheel';
    history.replaceState({ mode: S.mode, focus: S.focus, trail: [], view: S.view }, '', stateUrl());
    $('mine').hidden = !G.me; $('mine').onclick = () => { S.sel = G.me; go('desc', G.me); $('cardH').focus(); };
    $('asWheel').onclick = () => { S.view = 'wheel'; history.replaceState(Object.assign({}, history.state, { view: 'wheel' }), '', stateUrl()); draw(); };
    $('asList').onclick = () => { S.view = 'list'; history.replaceState(Object.assign({}, history.state, { view: 'list' }), '', stateUrl()); draw(); };
    const names = () => { $('findList').innerHTML = [...G.people.values()].map(p => `<option value="${e(p.name)}"></option>`).join(''); };
    names();
    $('find').addEventListener('change', () => { const v = $('find').value.trim().toLowerCase(); const hit = [...G.people.values()].filter(p => p.name.toLowerCase() === v || p.name.toLowerCase().startsWith(v));
      if (hit.length === 1) { S.sel = hit[0].id; draw(); $('cardH').focus(); $('find').value = ''; } else say(hit.length ? `${hit.length} people match. Keep typing.` : 'Nobody here by that name.'); });
    draw();
  }
  start();
})();
