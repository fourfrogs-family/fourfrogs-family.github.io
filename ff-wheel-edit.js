/* Wheel Explore + Edit mode (founder directive 15 Dec 2026: "Separate exploring from editing").
 *
 * Loaded on every archive Wheel page after wheel-card.js (tools/wheel_edit_15dec.py adds the tag).
 * Explore is the default and the same for everyone: the card is for learning about a person; the old
 * "+ Add a date / + Add a child / + Add a relative" buttons move into the quiet "Know something about…" corner.
 *
 * Signed in AND allowed, one control appears beside the Wheel controls (same place on every page):
 *   keeper (editor/owner, 2-step)       -> "Edit Wheel"       changes save straight to the family record
 *   member or invited contributor        -> "Suggest changes"  the same panel ends in "Send for review"
 *   anyone else                          -> nothing (and no data request is made)
 * In Edit mode a slice opens that person's edit panel in the card's place, on the same page. "Done editing"
 * returns to Explore with the same person, zoom and branch. Every right is checked again by the database
 * (0035 + 0036); this file only decides what to show.
 */
(function () {
  'use strict';
  if (window.FFWheelEdit) return;
  var CODES = { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA', 'mustermann-vandersample': 'MV' };
  var CODE = CODES[(location.pathname.split('/')[1] || '').toLowerCase()] || null;
  if (typeof renderDossier !== 'function' || typeof ANCESTORS === 'undefined') return;

  var e = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var newOp = function () { return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); };
  var first = function (n) { return String(n || '').replace(/".*?"/g, '').trim().split(/\s+/)[0] || 'them'; };
  var $ = function (id) { return document.getElementById(id); };

  /* ------------------------------------------------------------ styles */
  var css = document.createElement('style'); css.id = 'ff-wheel-edit-css';
  css.textContent = [
    // Explore: suggestion buttons sit quietly with "Know something about…", never in the way of the person
    '.ffwe-quiet{display:flex;flex-wrap:wrap;gap:0 14px;margin:4px 0 0}',
    '.ffwe-quiet .ffar-open,.ffwe-quiet .share-open-btn{all:unset;cursor:pointer;display:inline-flex!important;align-items:center;min-height:44px;font:500 15px/1.3 Inter,system-ui,sans-serif!important;color:#4a4250!important;text-decoration:underline!important;text-underline-offset:3px}',
    '.ffwe-quiet .ffar-open:focus-visible,.ffwe-quiet .share-open-btn:focus-visible{outline:3px solid #2a1a2c;outline-offset:2px;border-radius:4px}',
    // the one control
    '#ffwe-btn{font:600 15px/1 Inter,system-ui,sans-serif;min-height:34px;padding:0 14px;border-radius:999px;border:1px solid #e4dccf;background:#fff;color:#2a1a2c;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}',
    '#ffwe-btn:hover{border-color:#2a1a2c}#ffwe-btn:focus-visible{outline:3px solid #2a1a2c;outline-offset:2px}',
    '#ffwe-btn svg{width:14px;height:14px}',
    '#ffwe-btn.ffwe-tight{padding:0;width:44px;min-height:44px;justify-content:center}#ffwe-btn.ffwe-tight span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}#ffwe-btn.ffwe-tight svg{width:18px;height:18px}',   /* 06 F-b2-b: when the row is full, the pen alone (its name stays for screen readers and as a tooltip) */
    '#wh-bar .tlb-row>#ffwe-btn{margin-left:auto}',
    '#wh-lens-row>#ffwe-btn,#wh-country-row>#ffwe-btn,.ff-bp-row>#ffwe-btn{margin-left:0;flex:none}',
    '#wh-toggle-row>#ffwe-btn{margin-left:auto;min-height:44px}',
    '#ffwe-sheetrow{position:sticky;top:0;z-index:5;display:flex;justify-content:flex-end;padding:6px 12px;background:#fff;border-bottom:1px solid #f0e9dc}',
    '#ffwe-sheetrow>#ffwe-btn,html.ff-big #ffwe-btn{min-height:44px}',
    'body.ffwe-on #ffwe-btn{background:#351F38;border-color:#351F38;color:#fff}',
    // Edit mode: unmistakable, not bulky: a coloured edge round the Wheel and a small tag
    'body.ffwe-on #chart-container{box-shadow:inset 0 0 0 3px #b4532a;border-radius:6px}',
    '#ffwe-tag{display:none}',
    'body.ffwe-on #ffwe-tag{display:block;position:absolute;left:10px;top:10px;z-index:5;font:600 15px/1 Inter,system-ui,sans-serif;background:#b4532a;color:#fff;border-radius:999px;padding:7px 11px;pointer-events:none}',
    // the panel
    '.ffwe{font:400 15px/1.45 Inter,system-ui,sans-serif;color:#2a1a2c;padding-bottom:84px}',
    '.ffwe h2{margin:0 52px 2px 0;font:600 21px/1.2 "Playfair Display",Georgia,serif;outline:none}',
    '.ffwe .sub{margin:0 0 10px;color:#5d5361;font-size:15px}',
    '.ffwe fieldset{border:0;margin:0 0 6px;padding:0;min-width:0}',
    '.ffwe legend,.ffwe .lbl{font:600 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#6a5f6d;margin:12px 0 4px;padding:0}',
    '.ffwe label{display:block;font-size:15px;color:#4a4250;margin:6px 0 2px}',
    '.ffwe input[type=text],.ffwe select,.ffwe textarea{box-sizing:border-box;width:100%;min-height:44px;border:1px solid #d9d0c2;border-radius:8px;padding:8px 10px;font:400 15px/1.3 Inter,system-ui,sans-serif;color:#2a1a2c;background:#fff}',
    '.ffwe textarea{min-height:64px;resize:vertical}',
    '.ffwe .two{display:grid;grid-template-columns:2fr 3fr;gap:8px}',
    '.ffwe input:focus-visible,.ffwe select:focus-visible,.ffwe textarea:focus-visible,.ffwe button:focus-visible,.ffwe a:focus-visible{outline:3px solid #2a1a2c;outline-offset:1px}',
    '.ffwe .chk{display:flex;align-items:center;gap:8px;min-height:44px;margin:0}',
    '.ffwe .chk input{width:20px;height:20px}',
    '.ffwe .pills{display:flex;flex-wrap:wrap;gap:6px}',
    '.ffwe .pills label{margin:0;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 12px;border:1px solid #d9d0c2;border-radius:999px;background:#fff;cursor:pointer}',
    '.ffwe .pills input{margin:0}',
    '.ffwe .pills label:has(input:checked){border-color:#351F38;background:#f3edf4}',
    '.ffwe button{font:600 15px/1 Inter,system-ui,sans-serif;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #d9d0c2;background:#fff;color:#2a1a2c;cursor:pointer}',
    '.ffwe button.go{background:#351F38;border-color:#351F38;color:#fff}',
    '.ffwe button.link{border:0;background:none;padding:0 4px;text-decoration:underline;text-underline-offset:3px;font-weight:500}',
    '.ffwe button[disabled]{opacity:.55;cursor:default}',
    '.ffwe .adds{display:flex;flex-wrap:wrap;gap:6px}',
    '.ffwe .adds button{border-style:dashed;font-weight:500}',
    '.ffwe ul.fam{list-style:none;margin:0;padding:0}',
    '.ffwe ul.fam li{display:flex;align-items:center;gap:8px;min-height:40px;border-bottom:1px solid #efe8dc}',
    '.ffwe ul.fam li small{color:#6a5f6d}',
    '.ffwe ul.fam li .sp{flex:1}',
    '.ffwe .box{border:1px solid #e4dccf;border-radius:12px;padding:10px 12px;margin:8px 0;background:#fffdf8}',
    '.ffwe .ok{color:#1f5e3a;font-weight:600;margin:0 0 8px;outline:none}',
    '.ffwe .err{color:#8a1c1c;font-weight:600;margin:6px 0}',
    '.ffwe .mut{color:#5d5361;font-size:15px}',
    '.ffwe .bar{position:sticky;bottom:0;margin:12px -16px -18px;padding:10px 16px;background:#fbf8f2;border-top:1px solid #e4dccf;display:flex;flex-wrap:wrap;gap:8px;align-items:center;z-index:2}',
    '.ffwe .bar .st{flex:1 1 100%;font-size:15px;color:#4a4250;min-height:1em}',
    '.ffwe .match{margin:6px 0}',
    '.ffwe .match label{display:flex;gap:8px;align-items:center;min-height:44px}',
    '@media (prefers-reduced-motion:reduce){.ffwe *{transition:none!important}}'
  ].join('\n');
  document.head.appendChild(css);

  /* ------------------------------------------------------------ Explore: quiet the suggestion buttons */
  function quiet() {
    var box = $('dossier-content'); if (!box) return;
    var loose = [].slice.call(box.querySelectorAll('.ffar-open, a.share-open-btn[href^="add-date"]')).filter(function (b) { return !b.closest('.ffwe-quiet'); });
    if (!loose.length) return;
    var help = box.querySelector('.wc-help');
    if (!help) { help = document.createElement('div'); help.className = 'wc-help'; (box.querySelector('.wc-l1') || box).appendChild(help); }
    var q = help.querySelector('.ffwe-quiet'); if (!q) { q = document.createElement('div'); q.className = 'ffwe-quiet'; help.appendChild(q); }
    loose.forEach(function (b) { b.removeAttribute('style'); q.appendChild(b); });
  }

  /* ------------------------------------------------------------ who is this */
  var hasSession = function () { try { return !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (x) { return false; } };
  var load = function (src) { return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); };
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
    if(ended)return; // The editor reloads on identity change. Keep its layout mounted and invisible until navigation.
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
  var viewer = '', ended = false;
  var F = null, ARC = null, ROLE = null, G = null;   // ROLE: keeper | suggest ; G: family_graph (keepers and members)
  var BY_PID = {};                                     // page pid -> database person (from the graph)

  async function rpc(name, args, timeout) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, timeout || 15000);
    try {
      var r = await F.sb.rpc(name, args).abortSignal(ctl.signal);
      if (r.error) return { ok: false, ambiguous: !r.error.code || /abort|fetch|network/i.test(r.error.message || ''), code: r.error.message || r.error.code };
      return { ok: true, data: r.data };
    } catch (x) { return { ok: false, ambiguous: true, code: 'network' }; } finally { clearTimeout(t); }
  }
  // a write that may have reached the server although the answer was lost: resend the SAME op id first
  async function write(name, args) {
    for (var i = 0; i < 3; i++) {
      var r = await rpc(name, args, 20000);
      if (r.ok || !r.ambiguous) return r;
      say('Still trying to reach the archive…');
      await new Promise(function (ok) { setTimeout(ok, [1200, 3000, 0][i]); });
    }
    return { ok: false, ambiguous: true, code: 'network' };
  }
  async function loadGraph() {
    var r = await rpc('family_graph', { p_archive: ARC.id });
    if (!r.ok || ended) {
      G = null; BY_PID = {};
      if (ROLE === 'keeper' && !ended) {
        ROLE = null; ended = true; document.body.style.setProperty('display','none','important'); document.body.hidden = true; location.reload();
      }
      return false;
    }
    G = r.data; BY_PID = {};
    (G.people || []).forEach(function (p) { BY_PID[p.legacy_id] = p; });
    return true;
  }
  // Search the authorized family graph as well as the public ancestor slices.
  function familySearch() {
    var input = $('search-input'), box = $('search-results');
    if (!input || !box || ROLE !== 'keeper') return;
    var timer, seq = 0, section, empty;
    function clear() {
      clearTimeout(timer); seq++;
      if (empty) empty.hidden = false;
      empty = null;
      if (section) section.remove();
      section = null;
    }
    function plain(s) {
      return nfc(s).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    }
    function available() {
      return !ended && ROLE === 'keeper' && ARC && !document.hidden && !(window.FFShare && FFShare.on);
    }
    function search() {
      clear();
      var q = plain(input.value), turn = seq;
      if (!available() || !q) return;
      timer = setTimeout(async function () {
        if (!available() || turn !== seq) return;
        var r = await rpc('family_graph', {p_archive: ARC.id});
        if (!available() || turn !== seq || plain(input.value) !== q) return;
        var words = q.split(' '), graph = r.ok && r.data;
        var slices = new Map(Object.values(ANCESTORS).filter(function(p){return p && p.pid && !p.private;}).map(function(p){return [p.pid,plain(p.name)];}));
        var people = graph && graph.people || [];
        var hits = people.filter(function(p){
          var name = plain(p.name);
          return p.id && name && name !== slices.get(p.legacy_id) && words.every(function(w){return name.includes(w);});
        }).sort(function(a,b){
          return Number(plain(b.name) === q) - Number(plain(a.name) === q) || a.name.localeCompare(b.name);
        });
        if (graph && !hits.length && !box.classList.contains('hidden')) return;
        section = document.createElement('div');
        section.setAttribute('role','region');
        section.setAttribute('aria-label','Family records');
        var title = document.createElement('div');
        title.className = 'px-3 py-2 text-xs text-muted';
        title.setAttribute('role','status');
        title.textContent = !graph ? 'Family records unavailable. Try again.' : !hits.length ? 'No matching relatives found.' : 'Family records · ' + hits.length + (hits.length === 1 ? ' match' : ' matches');
        section.appendChild(title);
        var byId = new Map(people.map(function(p){return [p.id,p.name];}));
        hits.slice(0,20).forEach(function(p){
          var a = document.createElement('a');
          a.className = 'block px-3 py-2 text-left hover:bg-parchment text-ink';
          a.style.cssText = 'display:block;min-height:44px;overflow-wrap:anywhere';
          a.href = '/keeper/family/?a=' + encodeURIComponent(CODE) + '&m=desc&p=' + encodeURIComponent(p.id);
          a.textContent = p.name;
          var parents = (graph.links || []).filter(function(l){return l.child === p.id;}).map(function(l){return byId.get(l.parent);}).filter(Boolean);
          var hint = document.createElement('span');
          hint.className = 'block text-xs text-muted';
          hint.textContent = (parents.length ? 'Child of ' + parents.join(' and ') + ' · ' : '') + (p.audience === 'keepers' ? 'Keepers only · ' : '') + 'View family';
          a.appendChild(hint);
          a.onclick = function(ev){
            if (!available() || turn !== seq) { ev.preventDefault(); return; }
            if (ON && dirty()) { ev.preventDefault(); guard(function(){location.assign(a.href);}); }
          };
          section.appendChild(a);
        });
        if (hits.length > 20) title.textContent += ' · Showing 20. Type more to narrow the list.';
        if (box.childElementCount === 1 && box.firstElementChild.textContent.trim() === 'No matching ancestors found.') {
          empty = box.firstElementChild;
          empty.hidden = true;
        }
        box.prepend(section);
        box.classList.remove('hidden');
      }, 280);
    }
    input.setAttribute('aria-label','Find someone on the Wheel or in family records');
    input.placeholder = 'Find someone in your family';
    input.addEventListener('input',search);
    input.addEventListener('focus',search);
    input.addEventListener('keydown',function(ev){if(ev.key === 'Escape'){clear();box.classList.add('hidden');}});
    document.addEventListener('click',function(ev){if(ev.target !== input && !box.contains(ev.target)) clear();},true);
    document.addEventListener('visibilitychange',clear);
    window.addEventListener('pagehide',clear);
    if (document.activeElement === input) search();
  }
  async function start() {
    if (!CODE || !hasSession() || (window.FFShare && FFShare.on)) return;
    try {
      if (!window.supabase) await load('/keeper/vendor/supabase-2.45.4.js');
      if (!window.FFF) await load('/fff-auth.js');
      F = window.FFF; if (!F) return;
      var s = (await F.sb.auth.getSession()).data.session; if (!s || !s.user || !s.user.id) return;
      viewer = s.user.id;
      F.sb.auth.onAuthStateChange(function(event, next) {
        if (event !== 'SIGNED_OUT' && next && next.user && next.user.id === viewer) return;
        ended = true; ROLE = null; G = null; BY_PID = {}; ON = false; cur = null;
        try { Object.keys(sessionStorage).filter(function(k){return k.indexOf('ffwe-draft:')===0;}).forEach(function(k){sessionStorage.removeItem(k);}); } catch (_) {}
        document.body.style.setProperty('display','none','important'); document.body.hidden = true; location.reload();
      });
      var a = (await F.sb.from('archive').select('id, code, name').eq('code', CODE).limit(1)).data;
      ARC = a && a[0] || null;
      if (ARC && await loadGraph()) ROLE = 'keeper';          // family_graph answers keepers only (0036)
      else if (ARC) ROLE = 'suggest';                           // a member: same panel, ends in "Send for review"
      else {
        var t = await F.fn('contribute', { op: 'targets' }, { timeout: 12000 });
        var hit = t.ok && (t.data.archives || []).find(function (x) { return x.code === CODE; });
        if (hit) { ARC = { id: hit.id, code: CODE, name: hit.name, contributorOnly:true }; ROLE = 'suggest'; }
      }
    } catch (x) { ROLE = null; }
    if (ended) return;
    if (ROLE && ARC) {
      watchAccess(F.sb,viewer,async level=>{
        if (!ARC || !ROLE) return false;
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
      },()=>{ended=true;G=null;BY_PID={};ROLE=null;ON=false;cur=null;});
    }
    if (ROLE) control();
    if (ROLE === 'keeper') familySearch();
    // signed-in family see people added in the database in the card's Children list, too
    if (G) addDbChildren();
  }

  /* ------------------------------------------------------------ the control */
  var ON = false, btn = null;
  var PEN = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z"/></svg>';
  function label() {
    btn.innerHTML = PEN + '<span>' + (ON ? 'Done editing' : ROLE === 'keeper' ? 'Edit Wheel' : 'Suggest changes') + '</span>';
    btn.setAttribute('aria-pressed', ON ? 'true' : 'false');
    if (btn.parentNode) fitBtn();
  }
  // Phone: while a person's card is open as a bottom sheet it covers the toggle row (06 F-we-a),
  // so the control moves to the top of the sheet and goes back when the sheet closes.
  function place() {
    if (!btn) return;
    var phone = window.matchMedia('(max-width: 640px)').matches;
    var panel = $('dossier-panel'), row = $('ffwe-sheetrow'), host;
    var cl = panel && panel.classList;
    if (phone && cl && cl.contains('wc-on') && !cl.contains('dossier-closed') && !cl.contains('translate-x-full')) {
      if (!row) { row = document.createElement('div'); row.id = 'ffwe-sheetrow'; }
      if (panel.firstChild !== row) panel.insertBefore(row, panel.firstChild);
      host = row;
    } else {
      if (row && row.parentNode) row.parentNode.removeChild(row);
      host = (phone && $('wh-toggle-row')) || document.querySelector('#wh-bar .tlb-row') || $('wh-toggle-row');
    }
    if (host && btn.parentNode !== host) {
      var had = document.activeElement === btn;
      host.appendChild(btn);
      if (had) btn.focus();
      if (window.ffMoreFit) window.ffMoreFit();   // Halley 19 Dec: the "N older · Show" pill moves rather than push Edit Wheel onto its own row
    }
    fitBtn();
  }
  // 06 F-b2-b (19 Dec): Edit Wheel never drops to its own line. If the full label doesn't fit beside the other
  // controls, the button shows just the pen (same place, same name for screen readers).
  function fitBtn() {
    if (!btn || !btn.parentNode) return;
    btn.classList.remove('ffwe-tight'); btn.title = '';
    var key0 = btn.classList.contains('ffwe-inkey') && btn.parentNode, sl0 = key0 ? key0.scrollLeft : 0;
    if (btn.classList.contains('ffwe-inkey')) { btn.classList.remove('ffwe-inkey'); var home = btn.ffHome; if (home && home.isConnected) { var had0 = document.activeElement === btn; home.appendChild(btn); if (had0) btn.focus(); } }
    var row = btn.parentNode; if (row.id !== 'wh-toggle-row' && !row.classList.contains('tlb-row')) return;
    var first = [].filter.call(row.children, function (c) { return c !== btn && c.offsetParent && !/absolute|fixed/.test(getComputedStyle(c).position); })[0];
    if (!first) return;
    var wrapped = function () { return btn.getBoundingClientRect().top > first.getBoundingClientRect().top + 20; };
    if (wrapped()) { btn.classList.add('ffwe-tight'); btn.title = btn.textContent; if (window.ffMoreFit) window.ffMoreFit(); }
    // even the pen has no room (768 px, or 1280 px with Bigger text): it goes to the start of the key row below, never a line of its own
    var key = ['#wh-lens-row', '#wh-country-row', '#wh-keys .ff-bp-row'].map(function (q) { return document.querySelector(q); }).filter(function (k) { return k && k.offsetParent; })[0];   // the key row of this colouring: its own row, Country's pills (06 F-b2-b-4), or the branch pills
    if (wrapped() && key && key.offsetParent && row !== key) {
      var had = document.activeElement === btn; btn.ffHome = row; btn.classList.add('ffwe-inkey');
      key.appendChild(btn);   // at the end when the row has room for it
      if (key.scrollWidth > key.clientWidth + 1) { key.insertBefore(btn, key.firstChild); key.scrollLeft = key0 === key ? sl0 : 0; }   // 06 F-b2-b-3: otherwise first, never past the row's visible edge
      else if (key0 === key) key.scrollLeft = sl0;
      if (had) btn.focus();
    }
  }
  function watchSheet() {
    var panel = $('dossier-panel');
    if (!panel || !window.MutationObserver) return;
    new MutationObserver(place).observe(panel, { attributes: true, attributeFilter: ['class'], childList: true });
  }
  function control() {
    btn = document.createElement('button'); btn.type = 'button'; btn.id = 'ffwe-btn';
    label(); place(); watchSheet(); window.matchMedia('(max-width: 640px)').addEventListener('change', place);
    var fitSoon = 0; window.addEventListener('resize', function () { clearTimeout(fitSoon); fitSoon = setTimeout(fitBtn, 120); });
    if (window.MutationObserver) new MutationObserver(function () { clearTimeout(fitSoon); fitSoon = setTimeout(fitBtn, 120); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });   // Bigger text
    // 06 F-b2-b-2: re-fit when the bar itself changes (a colouring picked, the key row shown, hidden or redrawn, the
    // older-generations pill moved). A redraw of the key row can take the button with it, so then it is put back.
    var bar = $('wh-bar'), refits = [], barObs = null;
    function refit() {
      var now = Date.now(); refits = refits.filter(function (t) { return now - t < 1000; });
      if (refits.length >= 8) return; refits.push(now);   // never a loop with another fitter
      if (!btn.isConnected) { btn.classList.remove('ffwe-inkey', 'ffwe-tight'); place(); } else fitBtn();
      if (barObs) barObs.takeRecords();   // our own moves don't count as changes
    }
    if (bar && window.MutationObserver) {
      var barSoon = 0;
      barObs = new MutationObserver(function () { clearTimeout(barSoon); barSoon = setTimeout(refit, 60); });
      barObs.observe(bar, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
    }
    var tag = document.createElement('div'); tag.id = 'ffwe-tag'; tag.textContent = ROLE === 'keeper' ? 'Editing' : 'Suggesting changes';
    var stage = $('chart-container'); if (stage) { if (getComputedStyle(stage).position === 'static') stage.style.position = 'relative'; stage.appendChild(tag); }
    var live = document.createElement('div'); live.id = 'ffwe-live'; live.setAttribute('aria-live', 'polite'); live.className = 'sr-only';
    live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)'; document.body.appendChild(live);
    btn.addEventListener('click', function () { if (ON) leave(); else enter(); });
  }
  var announce = function (t) { var l = $('ffwe-live'); if (l) { l.textContent = ''; setTimeout(function () { l.textContent = t; }, 30); } };
  function enter() {
    ON = true; document.body.classList.add('ffwe-on'); label();
    announce(ROLE === 'keeper' ? 'Editing the Wheel. Choose a person to edit them.' : 'Suggesting changes. Choose a person to suggest changes for them.');
    if (state.selectedAhn) renderDossier(state.selectedAhn);
  }
  function leave(force) {
    if (!force && dirty()) { guard(function () { leave(true); }); return; }
    ON = false; document.body.classList.remove('ffwe-on'); label(); cur = null;
    if (state.selectedAhn) renderDossier(state.selectedAhn);
    announce('Back to exploring.'); btn.focus();
  }

  /* ------------------------------------------------------------ the panel */
  var cur = null;        // { ahn, p (page), db (database record, keepers), init (field values), chain (suggestions) }
  var PENDING = null;   // a message for the panel that is being redrawn
  var say = function (t, bad) { var s = $('ffwe-st'); if (s) { s.textContent = t; s.style.color = bad ? '#8a1c1c' : ''; } else PENDING = [t, bad]; };
  var DRAFT = function (ahn) { return 'ffwe-draft:' + viewer + ':' + ROLE + ':' + CODE + ':' + location.pathname + ':' + (ANCESTORS[ahn] || {}).pid + ':' + ahn; };

  function factOf(db, kind) { var f = (db && db.facts || []).filter(function (x) { return x.kind === kind; }); return f[f.length - 1] || null; }
  function initial(p, db) {
    var b = factOf(db, 'birth'), d = factOf(db, 'death'), o = factOf(db, 'occupation');
    return {
      name: (db && db.person.name) || p.name || '',
      other: (db ? (db.facts || []).filter(function (x) { return x.kind === 'other_name'; }).map(function (x) { return x.value; }).join('; ') : '') || p.otherNames || '',
      bdate: b ? b.date || '' : p.birthDate || '', bplace: b ? b.place || '' : p.birthPlace || '',
      ddate: d ? d.date || '' : p.deathDate || '', dplace: d ? d.place || '' : p.deathPlace || '',
      job: o ? o.value || '' : p.occupation || '',
      living: db ? db.person.living : (p.deathDate || /\d\s*$/.test(p.lifespan || '') ? 'deceased' : 'unknown'),
      audience: db ? db.person.audience : 'family',
      detail: '', source: ''
    };
  }
  var FIELDS = ['name', 'other', 'bdate', 'bplace', 'ddate', 'dplace', 'job', 'living', 'audience', 'detail', 'source'];
  // One form for every name and text we send or search (06 L-we-e): "Peña" typed as n + U+0303 and as ñ are the same name.
  // Only the sent value is normalised; the field itself is never rewritten, so the cursor never moves.
  function nfc(v) { v = String(v == null ? '' : v).trim(); return v.normalize ? v.normalize('NFC') : v; }
  function values() {
    var v = {}; FIELDS.forEach(function (k) { var el = $('ffwe-' + k); if (el) v[k] = el.type === 'radio' ? '' : nfc(el.value); });
    var lv = document.querySelector('input[name=ffwe-living]:checked'); if (lv) v.living = lv.value;
    var au = document.querySelector('input[name=ffwe-aud]:checked'); if (au) v.audience = au.value;
    v.keepb = !!($('ffwe-keepb') && $('ffwe-keepb').checked); v.keepd = !!($('ffwe-keepd') && $('ffwe-keepd').checked);
    return v;
  }
  function changed() {
    if (!cur || !$('ffwe-name')) return [];
    var v = values(), i = cur.init, out = [];
    if (v.name !== i.name) out.push({ kind: 'name', value: v.name });
    if (v.other !== i.other && v.other) v.other.split(/\s*;\s*/).filter(function (x) { return x && i.other.split(/\s*;\s*/).indexOf(x) < 0; }).forEach(function (x) { out.push({ kind: 'other_name', value: x }); });
    if (v.bdate !== i.bdate || v.bplace !== i.bplace) out.push({ kind: 'birth', date: v.bdate, place: v.bplace, keep_both: v.keepb });
    if (v.ddate !== i.ddate || v.dplace !== i.dplace) out.push({ kind: 'death', date: v.ddate, place: v.dplace, keep_both: v.keepd });
    if (v.job !== i.job && v.job) out.push({ kind: 'occupation', value: v.job });
    if (v.detail) out.push({ kind: 'detail', value: v.detail });
    if (v.source) out.forEach(function (c) { c.note = v.source; });
    if (v.source) out.push({ kind: 'source', value: v.source });
    return out.filter(function (c) { return c.kind === 'name' || c.value || c.date || c.place; });
  }
  function statusChange() {
    if (!cur || !$('ffwe-name')) return {};
    var v = values(), s = {};
    if (v.living && v.living !== cur.init.living) s.living = v.living;
    if (v.audience && v.audience !== cur.init.audience) s.audience = v.audience;
    return s;
  }
  function dirty() { return !!cur && (changed().length > 0 || Object.keys(statusChange()).length > 0 || (cur.chain || []).length > 0 || !!(document.querySelector('.ffwe .addf') && (($('ffwe-an') || {}).value || '').trim())); }
  function saveDraft() { if (!cur) return; try { var v = values(); v.chain = cur.chain || []; sessionStorage.setItem(DRAFT(cur.ahn), JSON.stringify(v)); } catch (x) {} }
  function dropDraft(ahn) { try { sessionStorage.removeItem(DRAFT(ahn)); } catch (x) {} }

  // Unsaved changes are never lost by a tap: the panel asks first, in the panel (no pop-up window)
  function guard(then) {
    var g = $('ffwe-guard'); if (!g) return then();
    g.hidden = false;
    g.innerHTML = '<p class="err" tabindex="-1" id="ffwe-gq">You have changes for ' + e(first(cur.p.name)) + ' that aren’t ' + (ROLE === 'keeper' ? 'saved' : 'sent') + ' yet.</p>' +
      '<div class="adds"><button type="button" class="go" id="ffwe-g-keep">Keep editing</button><button type="button" id="ffwe-g-drop">Discard changes</button></div>';
    $('ffwe-gq').focus();
    $('ffwe-g-keep').onclick = function () { g.hidden = true; var n = $('ffwe-name'); if (n) n.focus(); };
    $('ffwe-g-drop').onclick = function () { dropDraft(cur.ahn); cur.chain = []; cur.init = values(); var a = document.querySelector('.ffwe .addf'); if (a) a.remove(); then(); };
  }

  var pickedName = function (p) { return p && !p.private ? p.name : ''; };
  function fam(p, ahn) {
    // relatives for the panel: database record for keepers; the page's own lists otherwise
    var D = cur.db;
    if (D) return {
      parents: D.parents.map(function (x) { return { n: x.name, id: x.id, link: x.link, t: x.type }; }),
      partners: D.partners.map(function (x) { return { n: x.name, id: x.id, t: x.type }; }),
      children: D.children.map(function (x) { return { n: x.name, id: x.id }; }),
      siblings: D.siblings.map(function (x) { return { n: x.name, id: x.id }; }),
      claims: D.claims
    };
    var kids = (typeof FAMILY !== 'undefined' && FAMILY[ahn] && FAMILY[ahn].k) || [];
    return {
      parents: [ANCESTORS[ahn * 2], ANCESTORS[ahn * 2 + 1]].filter(function (q) { return q && !q.private; }).map(function (q) { return { n: q.name }; }),
      partners: [], siblings: [], claims: [],
      children: kids.filter(function (c) { return c && c.n; }).map(function (c) { return { n: c.n }; })
    };
  }
  var TYPE = { biological_parent: 'birth parent', adoptive_parent: 'adoptive parent', step_parent: 'step-parent', foster_parent: 'foster parent', guardian: 'guardian', marriage: 'married', partnership: 'partner' };
  var LABEL = { cousin: 'cousin', aunt_or_uncle: 'aunt or uncle', niece_or_nephew: 'niece or nephew', in_law: 'in-law', grandparent: 'grandparent', other: 'relative' };

  async function panel(ahn) {
    var box = $('dossier-content'); if (!box) return;
    var p = ANCESTORS[ahn];
    // an empty slot: the missing parent of the person beside it
    if (!p) {
      var child = ANCESTORS[Math.floor(ahn / 2)], role = ahn % 2 === 0 ? 'father' : 'mother';
      if (!child || child.private) { box.innerHTML = '<div class="ffwe"><h2 id="ffwe-h" tabindex="-1">Not found yet</h2><p class="mut">Choose someone on the Wheel to ' + (ROLE === 'keeper' ? 'edit' : 'suggest changes for') + ' them.</p></div>'; return; }
      cur = { ahn: Math.floor(ahn / 2), p: child, db: null, init: {}, chain: [] };
      await withDb(); if (!cur || cur.ahn !== Math.floor(ahn / 2)) return;
      if (ROLE === 'keeper' && !cur.db) { box.textContent = 'This record is unavailable. Go back to the family and try again.'; return; }
      box.innerHTML = '<div class="ffwe"><h2 id="ffwe-h" tabindex="-1">' + e(first(child.name)) + '’s ' + role + '</h2><p class="sub">Not found yet.</p><div id="ffwe-guard" hidden></div><div id="ffwe-addbox"></div>' + bar() + '</div>';
      addForm('parent', { parentRole: role });
      wire(); return;
    }
    if (p.private) { cur = null; box.innerHTML = '<div class="ffwe"><h2 id="ffwe-h" tabindex="-1">' + e(p.name) + '</h2><p class="mut">This person’s details are private and can’t be changed from the Wheel.</p></div>'; return; }
    cur = { ahn: ahn, p: p, db: null, init: {}, chain: [] };
    box.innerHTML = '<div class="ffwe"><h2 id="ffwe-h" tabindex="-1">' + e(p.name) + '</h2><p class="sub">Loading…</p></div>';
    await withDb(); if (!cur || cur.ahn !== ahn) return;
    if (ROLE === 'keeper' && !cur.db) {
      box.innerHTML = '<div class="ffwe"><h2 id="ffwe-h" tabindex="-1">' + e(p.name) + '</h2><p class="mut">' + e(first(p.name)) + ' isn’t in the family record you can edit yet, so changes can’t be saved here.</p></div>';
      return;
    }
    cur.init = initial(p, cur.db);
    var i = cur.init, nm = first(i.name), keeper = ROLE === 'keeper', f = fam(p, ahn), minor = cur.db && cur.db.person.age !== 'adult' && cur.db.person.living !== 'deceased';
    var list = function (title, xs, show) {
      return '<p class="lbl">' + title + '</p>' + (xs.length ? '<ul class="fam">' + xs.map(function (x) { return '<li><span class="sp">' + (keeper && x.id ? '<a data-ffwe-leave="1" href="/keeper/family/?a=' + encodeURIComponent(CODE) + '&amp;m=desc&amp;p=' + encodeURIComponent(x.id) + '">' + e(x.n || 'Name not known') + '</a>' : e(x.n || 'Name not known')) + (show && x.t && TYPE[x.t] ? ' <small>' + e(TYPE[x.t]) + '</small>' : '') + '</span></li>'; }).join('') + '</ul>' : '<p class="mut">None recorded yet.</p>');
    };
    var waiting = (f.claims || []).map(function (c) {
      return '<li><span class="sp">' + e(c.name || 'Someone') + ' <small>' + (c.kind === 'other_relative' ? e(LABEL[c.label] || 'relative') : c.kind === 'sibling_parent_unknown' ? (c.from_here ? 'brother or sister, parents not known yet' : 'brother or sister of this person') : c.from_here ? 'grandchild, parent not known yet' : 'grandchild') + '</small></span></li>';
    }).join('');
    box.innerHTML = '<div class="ffwe" role="region" aria-labelledby="ffwe-h">' +
      '<h2 id="ffwe-h" tabindex="-1">' + (keeper ? 'Edit ' : 'Suggest changes for ') + e(i.name) + '</h2>' +
      '<p class="sub">' + (keeper ? 'Changes save to the family record. Earlier versions are kept.' : 'A keeper of this family checks what you send before anything changes.') + '</p>' +
      '<div id="ffwe-guard" hidden></div>' +
      '<fieldset><legend>Name</legend>' +
        '<label for="ffwe-name">Full name</label><input type="text" id="ffwe-name" autocomplete="off" value="' + e(i.name) + '">' +
        '<label for="ffwe-other">Also known as <span class="mut">(separate with ;)</span></label><input type="text" id="ffwe-other" autocomplete="off" value="' + e(i.other) + '"></fieldset>' +
      '<fieldset><legend>Born</legend><div class="two"><div><label for="ffwe-bdate">Date</label><input type="text" id="ffwe-bdate" value="' + e(i.bdate) + '" placeholder="e.g. 4 July 1919 or about 1919"></div>' +
        '<div><label for="ffwe-bplace">Place</label><input type="text" id="ffwe-bplace" value="' + e(i.bplace) + '"></div></div>' +
        (i.bdate || i.bplace ? '<label class="chk"><input type="checkbox" id="ffwe-keepb"> Sources disagree: keep the earlier date and place too</label>' : '') + '</fieldset>' +
      '<fieldset><legend>Living or died</legend><div class="pills">' +
        [['living', 'Living'], ['deceased', 'Has died'], ['unknown', 'Not sure']].map(function (o) { return '<label><input type="radio" name="ffwe-living" value="' + o[0] + '"' + (i.living === o[0] ? ' checked' : '') + '> ' + o[1] + '</label>'; }).join('') + '</div>' +
        '<div id="ffwe-died"' + (i.living === 'deceased' ? '' : ' hidden') + '><div class="two"><div><label for="ffwe-ddate">Died: date</label><input type="text" id="ffwe-ddate" value="' + e(i.ddate) + '"></div>' +
        '<div><label for="ffwe-dplace">Place</label><input type="text" id="ffwe-dplace" value="' + e(i.dplace) + '"></div></div>' +
        (i.ddate || i.dplace ? '<label class="chk"><input type="checkbox" id="ffwe-keepd"> Sources disagree: keep the earlier date and place too</label>' : '') + '</div></fieldset>' +
      '<fieldset><legend>Life</legend><label for="ffwe-job">Work</label><input type="text" id="ffwe-job" value="' + e(i.job) + '">' +
        '<label for="ffwe-detail">Something to add about ' + e(nm) + '</label><textarea id="ffwe-detail"></textarea>' +
        '<label for="ffwe-source">Where is this from? <span class="mut">(a record, a letter, “Grandma told me”)</span></label><input type="text" id="ffwe-source"></fieldset>' +
      (keeper ? '<fieldset><legend>Who can see ' + e(nm) + '</legend><div class="pills">' +
        '<label><input type="radio" name="ffwe-aud" value="keepers"' + (i.audience === 'keepers' ? ' checked' : '') + '> Only keepers</label>' +
        '<label><input type="radio" name="ffwe-aud" value="family"' + (i.audience === 'family' ? ' checked' : '') + (minor ? ' disabled' : '') + '> Family in this archive</label></div>' +
        (minor ? '<p class="mut">A child stays private to keepers.</p>' : '') + '</fieldset>' : '') +
      '<p class="lbl">Photos</p><p class="mut">' + ((p.images || []).length ? (p.images || []).length + ' on the Wheel. ' : '') +
        '<a href="/add/?a=' + encodeURIComponent(CODE) + '" data-ffwe-leave="1">Add a photo or document of ' + e(nm) + '</a></p>' +
      '<p class="lbl">Family</p>' +
      '<div class="adds" role="group" aria-label="Add someone to ' + e(nm) + '’s family">' +
        [['child', 'Add a child'], ['parent', 'Add a parent'], ['sibling', 'Add a sibling'], ['partner', 'Add a partner'], ['grandchild', 'Add a grandchild'], ['other', 'Add another relative']]
          .map(function (b) { return '<button type="button" data-ffwe-add="' + b[0] + '">+ ' + b[1] + '</button>'; }).join('') + '</div>' +
      '<div id="ffwe-addbox"></div><div id="ffwe-chain"></div>' +
      list('Parents', f.parents, true) + list('Partners', f.partners, true) + list('Children', f.children) + list('Brothers and sisters', f.siblings) +
      (waiting ? '<p class="lbl">Waiting for a parent or link</p><ul class="fam">' + waiting + '</ul>' : '') +
      (keeper && cur.db ? '<p class="mut" style="margin-top:10px"><a href="/keeper/family/?a=' + encodeURIComponent(CODE) + '&p=' + encodeURIComponent(cur.db.person.id) + '&m=desc" data-ffwe-leave="1">See ' + e(nm) + '’s descendants</a>' +
        (cur.db.earlier ? ' · ' + cur.db.earlier + ' earlier version' + (cur.db.earlier === 1 ? '' : 's') + ' kept' : '') + '</p>' : '') +
      bar() + '</div>';
    // an unsaved draft from earlier in this visit comes back
    try {
      var d = JSON.parse(sessionStorage.getItem(DRAFT(ahn)) || 'null');
      if (d) {
        FIELDS.forEach(function (k) { var el = $('ffwe-' + k); if (el && d[k] != null && (el.tagName === 'TEXTAREA' || el.type === 'text')) el.value = d[k]; });
        if (d.living) { var r = document.querySelector('input[name=ffwe-living][value="' + d.living + '"]'); if (r) r.checked = true; }
        if (d.audience) { var a2 = document.querySelector('input[name=ffwe-aud][value="' + d.audience + '"]'); if (a2 && !a2.disabled) a2.checked = true; }
        cur.chain = d.chain || [];
        if (dirty()) say('Your unsaved changes from earlier are back.');
      }
    } catch (x) {}
    chainList(); wire(); $('ffwe-h').focus();
    if (PENDING) { var pm = PENDING; PENDING = null; say(pm[0], pm[1]); }
  }
  function bar() {
    return '<div class="bar"><span class="st" id="ffwe-st" role="status" aria-live="polite"></span>' +
      '<button type="button" class="go" id="ffwe-save">' + (ROLE === 'keeper' ? 'Save changes' : 'Send for review') + '</button>' +
      '<button type="button" id="ffwe-undo">Discard changes</button><button type="button" class="link" id="ffwe-done">Done editing</button></div>';
  }
  async function withDb() {
    if (ROLE !== 'keeper' || !cur || !cur.p) return;
    var owner = cur, m = BY_PID[cur.p.pid]; if (!m) { cur.db = null; return; }
    var r = await rpc('family_person', { p_archive: ARC.id, p_person: m.id });
    if (owner !== cur || ended) return;
    cur.db = r.ok ? r.data : null;
    if (!r.ok && r.code === 'not found') { say('Your keeper rights may have changed.', true); }
  }

  function wire() {
    var root = document.querySelector('.ffwe'); if (!root) return;
    root.addEventListener('input', function () { saveDraft(); say(''); });
    root.addEventListener('change', function (ev) {
      if (ev.target.name === 'ffwe-living') { var d = $('ffwe-died'); if (d) d.hidden = ev.target.value !== 'deceased'; }
      saveDraft();
    });
    root.addEventListener('click', function (ev) {
      var add = ev.target.closest('[data-ffwe-add]'); if (add) { addForm(add.getAttribute('data-ffwe-add'), {}); return; }
      if (ev.target.closest('a[data-ffwe-leave]') && dirty()) { saveDraft(); }
    });
    var sv = $('ffwe-save'); if (sv) sv.onclick = save;
    var un = $('ffwe-undo'); if (un) un.onclick = function () { dropDraft(cur.ahn); cur.chain = []; var a = cur.ahn; cur = null; PENDING = ['Changes discarded.']; renderDossier(a); };
    var dn = $('ffwe-done'); if (dn) dn.onclick = function () { leave(); };
    root.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && document.querySelector('.ffwe .addf')) { ev.stopPropagation(); closeAdd(); } });
  }

  /* ------------------------------------------------------------ add a relative (inline) */
  var opener = null;
  function closeAdd() { var b = $('ffwe-addbox'); if (b) b.innerHTML = ''; if (opener && opener.isConnected) opener.focus(); }
  function addForm(rel, o) {
    var box = $('ffwe-addbox'); if (!box || !cur) return;
    opener = document.activeElement;
    // o.parent: { id (database) | ref (suggestion chain) , n } when adding "X's child" from a success panel
    var anchorN = o.parent ? o.parent.n : cur.p.name, an = first(anchorN);
    var kids = cur.db ? cur.db.children : [];
    var head = { child: 'Add ' + an + '’s child', parent: 'Add ' + an + '’s ' + (o.parentRole || 'parent'), sibling: 'Add ' + an + '’s brother or sister', partner: 'Add ' + an + '’s partner', grandchild: 'Add ' + an + '’s grandchild', other: 'Add another relative of ' + an }[rel];
    var extra = '';
    if (rel === 'child' && ROLE !== 'keeper') extra = '<label for="ffwe-other-parent">Other parent, if known (optional)</label><input type="text" id="ffwe-other-parent" maxlength="120" autocomplete="off"><p class="mut">This goes to the keeper as a note. They’ll check the relationship before linking anyone.</p>';
    if (rel === 'parent') extra = '<label for="ffwe-at">How they are a parent</label><select id="ffwe-at"><option value="parent_unspecified">Not sure</option><option value="biological_parent">Birth parent</option><option value="adoptive_parent">Adoptive parent</option><option value="step_parent">Step-parent</option><option value="foster_parent">Foster parent</option><option value="guardian">Guardian</option></select>';
    if (rel === 'partner') extra = '<label for="ffwe-at">Together as</label><select id="ffwe-at"><option value="partnership">Partners</option><option value="marriage">Married</option></select>';
    if (rel === 'sibling') extra = '<fieldset><legend>Which parents do they share?</legend><div class="pills"><label><input type="radio" name="ffwe-via" value="all"> Same parents as ' + e(an) + '</label>' +
      (cur.db ? cur.db.parents.map(function(p){return '<label><input type="radio" name="ffwe-via" value="' + e(p.id) + '"> Only ' + e(p.name) + '</label>';}).join('') : '') +
      '<label><input type="radio" name="ffwe-via" value="" checked> Not known yet</label></div></fieldset>';
    if (rel === 'grandchild') extra = '<fieldset><legend>Which of ' + e(an) + '’s children is their parent?</legend><div class="pills">' +
      (ROLE === 'keeper' ? kids.map(function (k, ix) { return '<label><input type="radio" name="ffwe-via" value="' + e(k.id) + '"' + '' + '> ' + e(k.name) + '</label>'; }).join('') : '') +
      '<label><input type="radio" name="ffwe-via" value=""' + ' checked' + '> Not known yet</label></div></fieldset>';
    if (rel === 'other') extra = '<label for="ffwe-at">How they are related to ' + e(an) + '</label><select id="ffwe-at"><option value="cousin">Cousin</option><option value="aunt_or_uncle">Aunt or uncle</option><option value="niece_or_nephew">Niece or nephew</option><option value="in_law">In-law</option><option value="grandparent">Grandparent</option><option value="other">Something else</option></select>';
    box.innerHTML = '<div class="box addf" role="group" aria-labelledby="ffwe-ah"><p class="lbl" id="ffwe-ah" tabindex="-1">' + e(head) + '</p>' +
      '<label for="ffwe-an">Name or nickname</label><input type="text" id="ffwe-an" autocomplete="off">' +
      '<div id="ffwe-match"></div>' +
      '<fieldset><legend>Age</legend><div class="pills"><label><input type="radio" name="ffwe-aa" value="adult"> Adult</label><label><input type="radio" name="ffwe-aa" value="minor"> Under 18</label><label><input type="radio" name="ffwe-aa" value="unknown" checked> Not sure</label></div></fieldset>' +
      '<fieldset><legend>Living?</legend><div class="pills"><label><input type="radio" name="ffwe-al" value="living"> Living</label><label><input type="radio" name="ffwe-al" value="deceased"> Has died</label><label><input type="radio" name="ffwe-al" value="unknown" checked> Not sure</label></div></fieldset>' +
      (ROLE === 'keeper' ? '<fieldset><legend>Who can see them</legend><div class="pills"><label><input type="radio" name="ffwe-aw" value="keepers" checked> Only keepers</label><label><input type="radio" name="ffwe-aw" value="family"> Family in this archive</label></div></fieldset>' : '') +
      extra +
      '<div class="adds" style="margin-top:8px"><button type="button" class="go" id="ffwe-aok">' + (ROLE === 'keeper' ? 'Add privately' : 'Add to my suggestion') + '</button><button type="button" id="ffwe-ax">Cancel</button></div>' +
      '<p class="err" id="ffwe-aerr" role="alert"></p></div>';
    var nameEl = $('ffwe-an'), okB = $('ffwe-aok');
    var sync = function () {
      var n = first(nameEl.value.trim() || 'them');
      okB.textContent = ROLE === 'keeper' ? 'Add ' + n + ' privately' : 'Add ' + n + ' to my suggestion';
      var aw = document.querySelector('input[name=ffwe-aw][value=family]'), age = (document.querySelector('input[name=ffwe-aa]:checked') || {}).value;
      var lv = (document.querySelector('input[name=ffwe-al]:checked') || {}).value;
      if (aw) { aw.disabled = !(age === 'adult' || lv === 'deceased'); if (aw.disabled) document.querySelector('input[name=ffwe-aw][value=keepers]').checked = true; }
      if (aw) okB.textContent = (document.querySelector('input[name=ffwe-aw]:checked').value === 'keepers' ? 'Add ' + n + ' privately' : 'Add ' + n);
    };
    box.oninput = sync; box.onchange = sync; sync();
    var tm = null, matched = null, serial = 0;
    nameEl.addEventListener('input', function () { clearTimeout(tm); matched = null; serial++; $('ffwe-match').textContent = ''; tm = setTimeout(look, 350); });
    async function look() {
      if (ROLE !== 'keeper' || !nameEl.isConnected) return;
      var q = nfc(nameEl.value), m = $('ffwe-match'); if (!m) return;
      if (!q) { m.innerHTML = ''; return; }
      var seq = ++serial;
      var r = await rpc('family_find', { p_archive: ARC.id, p_name: q });
      if (!nameEl.isConnected || nfc(nameEl.value) !== q || seq !== serial) return;
      if (!r.ok) { m.textContent = 'We couldn’t check for a match. Please try again.'; return; }
      matched = q;
      var xs = r.ok ? r.data : [];
      m.innerHTML = xs.length ? '<div class="match" role="group" aria-label="Is this someone already in the family?"><p class="mut">Is this someone already in the family?</p>' +
        xs.map(function (x) { return '<label><input type="radio" name="ffwe-ex" value="' + e(x.id) + '"> ' + e(x.name) + (x.parents && x.parents.length ? ' <small class="mut">child of ' + e(x.parents.join(' and ')) + '</small>' : '') + '</label>'; }).join('') +
        '<label><input type="radio" name="ffwe-ex" value=""> No, someone new with the same name</label></div>' : '';
    }
    $('ffwe-ax').onclick = closeAdd;
    okB.onclick = async function () {
      var q = nfc(nameEl.value);
      if (ROLE === 'keeper' && q) {
        if (matched !== q) { clearTimeout(tm); await look(); }
        if (!okB.isConnected || matched !== q || okB.disabled) return;
        if (box.querySelector('[name=ffwe-ex]') && !box.querySelector('[name=ffwe-ex]:checked')) {
          $('ffwe-aerr').textContent = 'Choose the person you mean, or tell us this is someone new.';
          box.querySelector('[name=ffwe-ex]').focus(); return;
        }
      }
      await addSave(rel, o);
    };
    $('ffwe-ah').focus();
  }

  async function addSave(rel, o) {
    var name = nfc($('ffwe-an').value), err = $('ffwe-aerr');
    var ex = (document.querySelector('input[name=ffwe-ex]:checked') || {}).value || null;
    if (!name && !ex) { err.textContent = 'Please give a name or nickname.'; $('ffwe-an').focus(); return; }
    var person = { name: name, age: (document.querySelector('input[name=ffwe-aa]:checked') || {}).value || 'unknown',
      living: (document.querySelector('input[name=ffwe-al]:checked') || {}).value || 'unknown',
      audience: (document.querySelector('input[name=ffwe-aw]:checked') || {}).value || 'keepers' };
    var at = $('ffwe-at') ? $('ffwe-at').value : null;
    var via = (document.querySelector('input[name=ffwe-via]:checked') || {}).value;
    var an = first(o.parent ? o.parent.n : cur.p.name);
    if (ROLE !== 'keeper') {
      // suggestion chain: nothing is written until "Send for review"
      var ref = 'r' + (cur.chain || []).reduce(function(n,x){return Math.max(n,Number(x.ref.slice(1))+1);},1);
      var item = { ref: ref, relation: rel, name: name, age: person.age, living: person.living, audience: 'keepers', parentName: an };
      if (rel === 'child') {
        item.parent = o.parent ? o.parent.ref : 'anchor';
        var other = $('ffwe-other-parent') && nfc($('ffwe-other-parent').value);
        if (other) item.note = 'Other parent of ' + name + ' for the keeper to verify: ' + other;
      }
      if (rel === 'grandchild') item.parent = null;
      if (rel === 'sibling') item.via = via || null;
      if (rel === 'parent' || rel === 'partner') item.type = at;
      if (rel === 'other') item.label = at;
      cur.chain = (cur.chain || []).concat([item]); saveDraft();
      done(rel, { n: name, ref: ref }, an, true, null, o.parent); return;
    }
    var anchorId = o.parent ? o.parent.id : cur.db.person.id, op = o.op || (o.op = newOp()), r, owner = cur, submit = $('ffwe-aok');
    $('ffwe-aok').disabled = true; err.textContent = '';
    if (rel === 'child') r = await write('family_add_child', { p_archive: ARC.id, p_op_id: op, p_parent: anchorId, p_child: ex ? null : person, p_existing: ex });
    else if (rel === 'grandchild') r = await write('family_add_grandchild', { p_archive: ARC.id, p_op_id: op, p_grandparent: anchorId, p_via: via || null, p_child: ex ? null : person, p_existing: ex });
    else r = await write('family_add_relative', { p_archive: ARC.id, p_op_id: op, p_anchor: anchorId, p_relation: rel, p_new: ex ? null : person, p_existing: ex,
      p_via: rel === 'sibling' ? (via || null) : null, p_type: rel === 'parent' || rel === 'partner' ? at : null, p_label: rel === 'other' ? at : null });
    if (cur !== owner || submit !== $('ffwe-aok')) return;
    if (!r.ambiguous) o.op = null;
    $('ffwe-aok').disabled = false;
    if (!r.ok) {
      if (r.ambiguous) {
        submit.closest('.addf').querySelectorAll('input,select').forEach(function(i){i.disabled=true;});
        submit.textContent='Retry this exact entry';
      }
      err.textContent = r.ambiguous ? 'We couldn’t reach the archive. Press the button again; it won’t be added twice.'
        : ({ duplicate_link: 'They are already linked that way.', would_make_cycle: 'That would make someone their own ancestor, so it wasn’t saved.', self_link: 'That is the same person.',
             not_their_child: 'That person isn’t one of ' + an + '’s children.', not_their_parent: 'That person isn’t one of ' + an + '’s parents.', name_required: 'Please give a name or nickname.' }[r.code]
           || (r.code === 'not found' ? 'You can’t change this family right now. Your keeper rights may have changed. Nothing was saved.' : 'That didn’t save. Nothing was changed.'));
      return;
    }
    var nm = ex ? ((G.people || []).find(function(x){return x.id === ex;}) || {}).name || name : name;
    if (!await loadGraph() || cur !== owner) return; await withDb(); if (cur !== owner) return;
    o.savedParent = o.parent;
    done(rel, { n: nm, id: r.data.person_id }, an, false, r.data, o.savedParent);
  }
  // success: say what happened in plain words, offer the next step right away
  function done(rel, who, an, suggested, res, parent) {
    var box = $('ffwe-addbox'); if (!box) return;
    var waiting = res && res.claim_id;
    var what = { child: an + '’s child', parent: an + '’s parent', sibling: an + '’s brother or sister', partner: an + '’s partner', grandchild: an + '’s grandchild', other: 'a relative of ' + an }[rel];
    var n = first(who.n);
    box.innerHTML = '<div class="box" role="status"><p class="ok" id="ffwe-okh" tabindex="-1">' + e(n) + (suggested ? ' is in your suggestion as ' : ' was added as ') + e(what) + (waiting ? ', waiting for a parent to be named' : '') + '.</p>' +
      '<div class="adds">' + (rel === 'child' ? '<button type="button" id="ffwe-n1">Add ' + e(n) + '’s child</button><button type="button" id="ffwe-n2">Add another child of ' + e(an) + '</button>' : '') +
      '<button type="button" class="link" id="ffwe-n3">Done</button></div></div>';
    if (rel === 'child') {
      $('ffwe-n1').onclick = function () { addForm('child', { parent: { id: who.id, ref: who.ref, n: who.n } }); };
      $('ffwe-n2').onclick = function () { addForm('child', {parent:parent}); };
      if (!suggested && who.id) {
        var other = document.createElement('button'); other.type='button'; other.textContent='Add another parent for ' + n;
        other.onclick=function(){addForm('parent',{parent:who});};
        $('ffwe-n2').after(other);
        var view=document.createElement('a'); view.textContent='See ' + n + ' on the Wheel';
        view.href='/keeper/family/?a='+encodeURIComponent(CODE)+'&m=desc&p='+encodeURIComponent(parent ? parent.id : cur.db.person.id);
        view.setAttribute('data-ffwe-leave','1'); other.after(view);
      }
    }
    $('ffwe-n3').onclick = function () { if (suggested) chainList(); else { var a = cur.ahn; renderDossier(a); } };
    if (suggested) chainList();
    $('ffwe-okh').focus();
  }
  function chainList() {
    var c = $('ffwe-chain'); if (!c || !cur) return;
    var xs = cur.chain || [];
    c.innerHTML = xs.length ? '<p class="lbl">In your suggestion</p><ul class="fam">' + xs.map(function (x) {
      var w = { child: x.parentName + '’s child', parent: 'parent', sibling: 'brother or sister', partner: 'partner', grandchild: 'grandchild', other: LABEL[x.label] || 'relative' }[x.relation];
      return '<li><span class="sp">' + e(x.name) + ' <small>' + e(w) + (x.note ? ' · ' + e(x.note) : '') + '</small></span><button type="button" class="link" data-ffwe-unq="' + e(x.ref) + '">Remove</button></li>'; }).join('') + '</ul>' : '';
    [].slice.call(c.querySelectorAll('[data-ffwe-unq]')).forEach(function (b) {
      b.onclick = function () { var ref = b.getAttribute('data-ffwe-unq'); var gone = new Set([ref]); cur.chain = cur.chain.filter(function(x){if (gone.has(x.parent)) gone.add(x.ref); return !gone.has(x.ref);}); closeAdd(); saveDraft(); chainList(); };
    });
  }

  /* ------------------------------------------------------------ save / send */
  async function save() {
    if (!cur || ended) return;
    if ($('ffwe-an') && nfc($('ffwe-an').value)) { $('ffwe-aerr').textContent='Finish adding this person first, or cancel their entry.'; $('ffwe-an').focus(); return; }
    var owner = cur;
    var ch = changed(), st = statusChange(), sv = $('ffwe-save');
    if (ROLE === 'keeper') {
      if (!cur.db) { say('Reopen this person to check access before saving.',true); return; }
      if (!ch.length && !Object.keys(st).length) { say('Nothing has changed yet.'); return; }
      if (ch.some(function (c) { return c.kind === 'name' && !c.value; })) { say('A name can’t be left empty.', true); $('ffwe-name').focus(); return; }
      sv.disabled = true; say('Saving…');
      var r = await write('family_edit_person', { p_archive: ARC.id, p_op_id: cur.op || (cur.op = newOp()), p_person: cur.db.person.id, p_changes: ch, p_status: st });
      if (owner !== cur || !sv.isConnected) return; sv.disabled = false;
      if (!r.ok) { say(r.ambiguous ? 'We couldn’t reach the archive. Press Save again; nothing will be saved twice.' : r.code === 'not found' ? 'You can’t change this family right now. Your keeper rights may have changed. Nothing was saved.' : 'That didn’t save. Nothing was changed.', true); return; }
      cur.op = null; dropDraft(cur.ahn);
      if (!await loadGraph() || owner!==cur) return; await withDb(); if (owner!==cur) return;
      var a = cur.ahn; PENDING = ['Saved. Earlier versions are kept.']; renderDossier(a); announce('Saved.');
      return;
    }
    // suggestion: one item for the keeper, with the person it is about, what changes, who joins, and why
    var people = (cur.chain || []).map(function (x) { var y = Object.assign({}, x); delete y.parentName; return y; });
    if (!ch.length && !people.length) { say('Nothing to send yet.'); return; }
    var payload = { v: 2, title: 'Changes for ' + cur.p.name, anchor: { legacy_id: cur.p.pid, label: first(cur.p.name) },
      people: people, changes: ch, source: ($('ffwe-source') && nfc($('ffwe-source').value)) || '' };
    sv.disabled = true; say('Sending…');
    var id = cur.client || (cur.client = newOp()), r2 = null;
    for (var k = 0; k < 3; k++) {
      r2 = await F.fn('contribute', { op: 'suggest', archive_id: ARC.id, client_id: id, kind: 'add_relative', payload: payload }, { timeout: 20000 });
      if (r2.ok && r2.data.receipt_code) break;
      if (r2.status && r2.status < 500 && r2.status !== 429) break;
      await new Promise(function (ok) { setTimeout(ok, [1500, 4000, 0][k]); });
    }
    if (owner !== cur || !sv.isConnected) return; sv.disabled = false;
    if (r2 && r2.ok && r2.data.receipt_code) {
      dropDraft(cur.ahn); cur.chain = []; cur.client = null; cur.init = values();
      var b = document.querySelector('.ffwe');
      b.innerHTML = '<h2 id="ffwe-h" tabindex="-1">Sent for review</h2><p class="ok">Your reference is <b>' + e(r2.data.receipt_code) + '</b>.</p>' +
        '<p class="mut">A keeper of this family will look at it. Nothing on the Wheel changes until they add it. You can see it under <a href="/account/">My account</a>.</p>' +
        '<div class="adds"><button type="button" class="link" id="ffwe-done2">Done editing</button></div>';
      $('ffwe-done2').onclick = function () { leave(true); }; $('ffwe-h').focus();
    } else if (r2 && /^country_/.test(r2.data.error || '')) { say('We need to know which country you live in first. Open Add something to tell us, then come back and press Send again.', true); }
    else say(r2 && r2.status === 403 ? 'You can’t send suggestions to this family right now.' : 'That didn’t send. Press Send again; it won’t be sent twice.', true);
  }

  /* ------------------------------------------------------------ Explore: relatives from the record in the card */
  function addDbChildren() {
    var box = $('dossier-content'), wrap = box && box.querySelector('.wc-children'); if (!box || !G || ROLE !== 'keeper' || (window.FFShare && FFShare.on)) return;
    var p = ANCESTORS[state.selectedAhn]; var me = p && BY_PID[p.pid]; if (!me) return;
    if (p.private || box.querySelector('.ffwe-person')) return;
    var dest=box.querySelector('.wc-family,.wc-l1'); if (!dest) return;
    var a=document.createElement('a'); a.className='wc-link ffwe-person';
    a.href='/keeper/family/?a='+encodeURIComponent(CODE)+'&m=desc&p='+encodeURIComponent(me.id);
    a.textContent='Show descendants'; dest.appendChild(a);
  }

  /* ------------------------------------------------------------ hook into the card */
  var inner = renderDossier;
  renderDossier = function (ahn) {
    if (ON && cur && cur.ahn !== ahn && dirty()) {
      // the tap would lose typed changes: stay on this person and ask
      state.selectedAhn = cur.ahn; guard(function () { cur = null; selectAncestor(ahn, true); }); return;
    }
    var out = inner.apply(this, arguments);
    try {
      if (ON) panel(ahn); else { cur = null; quiet(); setTimeout(quiet, 0); if (G) addDbChildren(); }
    } catch (x) { if (window.console) console.error('ff-wheel-edit', x); }
    return out;
  };
  window.renderDossier = renderDossier;
  window.addEventListener('beforeunload', function (ev) { if (ON && dirty()) { saveDraft(); ev.preventDefault(); ev.returnValue = ''; } });
  window.FFWheelEdit = { role: function () { return ROLE; }, on: function () { return ON; } };
  quiet();
  if (document.readyState === 'complete') setTimeout(start, 400); else window.addEventListener('load', function () { setTimeout(start, 400); });
})();
