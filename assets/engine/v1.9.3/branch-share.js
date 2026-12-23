/* Share just these branches (Halley, 13 Dec 2026): "i meant bascially the whole site, with just two branches. there
   should be a way for people to do that when they share with their cousins."
   Same file in every archive. Load it first in <head>, without defer, so it is ready before the page's data:
     <script src="/assets/engine/v1.1.0/branch-share.js" data-branches="hiam:Hiam,berg:Berg,..."></script>
   data-branches = this archive's branch keys and names, in its usual order.
   A link with ?share=hiam,berg shows the whole archive cut down to those branches. The choice stays for the rest of
   the visit in this tab (sessionStorage, per archive) and rides on links opened in a new tab. ?share=off ends it.
   This only tidies what is shown: everything here is already on the public archive, so it is not access control.
   Data files assigned as window.NAME = [...] are cut as they load (each record's br, b or first item names its
   branch; a record with no branch is left out). Pages cut their own inline data with FFShare.only() and FFShare.drop(). */
(function () {
  'use strict';
  var me = document.currentScript;
  var KNOWN = [], NAME = {};
  String((me && me.getAttribute('data-branches')) || '').split(',').forEach(function (p) {
    var kv = p.split(':'), k = (kv[0] || '').trim().toLowerCase();
    if (/^[a-z][a-z0-9-]{0,30}$/.test(k) && KNOWN.indexOf(k) < 0) { KNOWN.push(k); NAME[k] = (kv[1] || k).trim(); }
  });
  var path = location.pathname, base = path.slice(0, path.lastIndexOf('/') + 1);
  var SK = 'ff-share:' + base;
  var q = new URLSearchParams(location.search), raw = q.get('share'), keys = [];
  function store(v) { try { if (v) sessionStorage.setItem(SK, v); else sessionStorage.removeItem(SK); } catch (e) {} }
  function clean(s) {
    var want = String(s || '').toLowerCase().split(/[\s,+]+/), out = [];
    want.forEach(function (k) { if (KNOWN.indexOf(k) >= 0 && out.indexOf(k) < 0) out.push(k); });
    return out;   // in the link's order, so ?share=hiam,berg reads "Hiam and Berg"
  }
  if (raw !== null) {
    keys = clean(raw);
    store(keys.length && keys.length < KNOWN.length ? keys.join(',') : '');
  } else {
    try { keys = clean(sessionStorage.getItem(SK)); } catch (e) { keys = []; }
  }
  if (keys.length >= KNOWN.length) keys = [];
  var on = keys.length > 0;
  function names(list) {
    var n = (list || keys).map(function (k) { return NAME[k] || k; });
    return n.length < 2 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1];
  }
  function has(b) {
    if (!on) return true;
    if (Array.isArray(b)) return b.some(has);
    return b != null && keys.indexOf(String(b).toLowerCase()) >= 0;
  }
  // which branch a record is in: its br, its b (when that is a key, not a birth date), its branch, or the first item of a row
  function brOf(x) {
    if (Array.isArray(x)) return typeof x[0] === 'string' ? x[0] : null;
    if (!x || typeof x !== 'object') return null;
    if (typeof x.br === 'string' || Array.isArray(x.br)) return x.br;
    if (typeof x.b === 'string') return x.b;
    if (typeof x.branch === 'string') return x.branch;
    return null;
  }
  function keepRec(x) { var b = brOf(x); return b != null && has(b); }
  // cut an array in place (it may be a const); get(x) names the branch (or says true/false), default brOf
  function only(arr, get) {
    if (!on || !Array.isArray(arr)) return arr;
    var g = get || brOf, w = 0;
    for (var i = 0; i < arr.length; i++) { var b = g(arr[i], i); if (b === true || (b != null && b !== false && has(b))) arr[w++] = arr[i]; }
    arr.length = w; return arr;
  }
  // cut an object's keys in place; get(value, key) names the branch, default: the key itself
  function drop(obj, get) {
    if (!on || !obj || typeof obj !== 'object') return obj;
    Object.keys(obj).forEach(function (k) { var b = get ? get(obj[k], k) : k; if (!(b === true || (b != null && b !== false && has(b)))) delete obj[k]; });
    return obj;
  }
  // cut window.NAME as its data file assigns it
  function trap(name, fn) {
    if (!on) return;
    var v, d = Object.getOwnPropertyDescriptor(window, name);
    if (d && !d.configurable) return;
    if (d && 'value' in d) v = fn(d.value);
    Object.defineProperty(window, name, { configurable: true, enumerable: true,
      get: function () { return v; }, set: function (x) { try { v = fn(x); } catch (e) { v = x; } } });
  }
  var list = function (x) { return only(x, null); };
  ['FAMILY_EVENTS', 'FAMILY_FUN_FACTS', 'DISCOVERY_PEOPLE', 'DISCOVERY_CROSSINGS', 'DISCOVERY_MOVES'].forEach(function (n) { trap(n, list); });
  trap('FF_LINES_DATA', function (d) { if (d && Array.isArray(d.branches)) only(d.branches, function (b) { return b.key; }); return d; });
  // Everyone in the family tree (whole-family.js): the shared branches' people, plus the direct line down to where
  // those branches meet; married-in people with no branch of their own are left out, and links to anyone cut go too
  trap('FF_WHOLE_FAMILY', function (d) {
    if (!d || !Array.isArray(d.people)) return d;
    var roots = {}, home = 0;
    d.people.forEach(function (p) { if (p.ahn && p.br && has(p.br) && (!roots[p.br] || p.ahn < roots[p.br])) roots[p.br] = p.ahn; });
    var slots = Object.keys(roots).map(function (k) { return roots[k]; });
    var under = function (a, r) { while (a > r) a = Math.floor(a / 2); return a === r; };
    if (slots.length) { home = slots[0]; while (home > 1 && !slots.every(function (x) { return under(x, home); })) home = Math.floor(home / 2); }
    only(d.people, function (p) { return p.br ? p.br : !!(p.ahn && home && under(home, p.ahn)); });
    var ids = {}; d.people.forEach(function (p) { ids[p.id] = 1; });
    var ok = function (i) { return ids[typeof i === 'object' ? i.i : i]; };
    d.people.forEach(function (p) { ['p', 'sp', 'k'].forEach(function (f) { if (Array.isArray(p[f])) p[f] = p[f].filter(ok); }); });
    return d;
  });
  // v1.7.2 (14 Dec 2026, 06 note on the mom's-side link): maps. A journey (or grave) stays when any of its groups is a
  // shared branch; one with no group is left out. A legend group goes when it is not shared and nothing left uses it.
  function maps(d) {
    if (!d || !Array.isArray(d.journeys)) return d;
    only(d.journeys, function (j) { return j && (j.groups || j.group || brOf(j)); });
    if (d.groups && typeof d.groups === 'object' && !Array.isArray(d.groups)) {
      var used = {};
      d.journeys.forEach(function (j) { [].concat(j.groups || j.group || []).forEach(function (g) { used[g] = 1; }); });
      drop(d.groups, function (v, k) { return used[k] ? true : k; });
    }
    return d;
  }
  // the journey pages (window.JM_DATA = {groups, journeys, ...}) and the Map of moves layers (window.FF_MAP_LAYERS);
  // a layer left with nothing to draw is taken off the Show on map menu
  trap('JM_DATA', maps);
  trap('FF_MAP_LAYERS', function (d) {
    if (!d || !Array.isArray(d.layers)) return d;
    d.layers.forEach(maps);
    only(d.layers, function (l) { return !Array.isArray(l.journeys) || l.journeys.length > 0; });
    return d;
  });

  window.FFShare = { on: on, keys: keys.slice(), known: KNOWN.slice(), has: has, only: only, drop: drop, brOf: brOf,
    names: names, phrase: on ? 'the ' + names() + (keys.length > 1 ? ' branches' : ' branch') : 'the whole family',
    link: function (list) {   // a link to this archive's home page that shows just these branches
      var k = clean((list || []).join(','));
      return location.origin + base + (k.length && k.length < KNOWN.length ? '?share=' + k.join(',') : '');
    } };
  /* ---- the keeper's link maker: <div data-ffs-picker></div> on the home page (hidden on a share link) ---- */
  var PCSS = '.ffs-pick{margin:16px 0 0;border:1px solid #e4dccf;border-radius:12px;background:#fff;font:400 15px/1.5 Inter,system-ui,sans-serif;color:#2a1a2c}'
    + '.ffs-pick summary{cursor:pointer;min-height:44px;display:flex;align-items:center;padding:0 16px;font-weight:600}'
    + '.ffs-pick summary:focus-visible,.ffs-pick button:focus-visible,.ffs-pick a:focus-visible,.ffs-pick input:focus-visible{outline:3px solid #2a1a2c;outline-offset:2px}'
    + '.ffs-pick .in{padding:0 16px 16px}.ffs-pick p{margin:0 0 10px;color:#4a4250}'
    + '.ffs-pick fieldset{border:0;margin:0 0 10px;padding:0;display:flex;flex-wrap:wrap;gap:8px}.ffs-pick legend{font-weight:600;margin-bottom:6px;padding:0}'
    + '.ffs-pick label{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px;border:1px solid #e4dccf;border-radius:999px;cursor:pointer}'
    + '.ffs-pick label input{width:20px;height:20px;margin:0}'
    + '.ffs-pick .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ffs-pick .row input{flex:1 1 16rem;min-width:0;min-height:44px;padding:0 10px;border:1px solid #e4dccf;border-radius:8px;font:inherit;color:inherit;background:#f8f5ee}'
    + '.ffs-pick button,.ffs-pick .open{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #2a1a2c;background:#2a1a2c;color:#fff;font:600 15px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}'
    + '.ffs-pick .open{background:#fff;color:#2a1a2c}.ffs-pick [disabled]{opacity:.5;cursor:not-allowed}.ffs-pick .say{min-height:1.5em;margin:8px 0 0;font-size:15px}';
  function picker() {
    var box = document.querySelector('[data-ffs-picker]'); if (!box || on || KNOWN.length < 2) return;
    var st = document.createElement('style'); st.textContent = PCSS; document.head.appendChild(st);
    var h = '<details class="ffs-pick"><summary>Share just some branches</summary><div class="in">'
      + '<p>Pick the branches a cousin cares about. The link opens the whole archive with only those branches in it.</p>'
      + '<fieldset><legend>Branches to share</legend>';
    KNOWN.forEach(function (k) { h += '<label><input type="checkbox" value="' + k + '"> ' + NAME[k].replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</label>'; });
    h += '</fieldset><div class="row"><label class="ffs-sr" for="ffs-link" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);min-height:0;padding:0;border:0">Link to share</label>'
      + '<input id="ffs-link" type="text" readonly value=""><button type="button" id="ffs-copy" disabled>Copy link</button><a class="open" id="ffs-open" href="#" target="_blank" rel="noopener" hidden>Try it</a></div>'
      + '<p class="say" id="ffs-say" role="status" aria-live="polite">Pick at least one branch, and not all of them.</p>'
      + '<p>Anyone with the link can open it. It leaves the other branches out of sight, but it is not a lock: the whole archive is still at its usual address.</p></div></details>';
    box.innerHTML = h;
    var inp = box.querySelector('#ffs-link'), cp = box.querySelector('#ffs-copy'), op = box.querySelector('#ffs-open'), say = box.querySelector('#ffs-say');
    function upd() {
      var pick = [].slice.call(box.querySelectorAll('fieldset input:checked')).map(function (x) { return x.value; });
      var ok = pick.length > 0 && pick.length < KNOWN.length;
      inp.value = ok ? window.FFShare.link(pick) : ''; cp.disabled = !ok; op.hidden = !ok; if (ok) op.href = inp.value;
      say.textContent = ok ? 'Showing the ' + names(pick) + (pick.length > 1 ? ' branches.' : ' branch.') : 'Pick at least one branch, and not all of them.';
    }
    box.addEventListener('change', upd);
    cp.addEventListener('click', function () {
      function done() { say.textContent = 'Link copied. Paste it into a message or email.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(done, function () { inp.select(); say.textContent = 'Select the link and copy it.'; });
      else { inp.select(); try { document.execCommand('copy'); done(); } catch (e) { say.textContent = 'Select the link and copy it.'; } }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', picker); else picker();
  if (!on) return;

  /* ---- page styles for a share link ---- */
  var CSS = ''
    + 'html.ffs-on .ffs-whole{display:none!important}'
    ;
  document.documentElement.classList.add('ffs-on');
  // links and buttons that go to a branch not shared ("?branch=georgeson", data-b="georgeson") are hidden
  var OFF = KNOWN.filter(function (k) { return keys.indexOf(k) < 0; });
  CSS += OFF.map(function (k) { var x = ':not(#ffs-x)'; return 'html.ffs-on body a[href*="branch=' + k + '"]' + x + ',html.ffs-on body [data-b="' + k + '"]' + x + ',html.ffs-on body [data-branch="' + k + '"]' + x + ',html.ffs-on body .stripe > [style*="var(--' + k + ')"]'; }).join(',') + (OFF.length ? '{display:none!important}' : '');
  var st = document.createElement('style'); st.id = 'ffs-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st);
  // v1.1.1 (Halley, 13 Dec 2026): no banner. The page's own titles and branch pills already say which branches are shown.

  // the archive's name lists every branch ("Georgeson, Rosenow, Hiam & Berg"): name only the ones shown
  var ALLN = KNOWN.map(function (k) { return NAME[k].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
  var RUN = ALLN.length > 2 ? new RegExp('(?:' + ALLN.join('|') + ')(?:(?:,\\s*|\\s*(?:&amp;|&|and)\\s*|,\\s*and\\s+)(?:' + ALLN.join('|') + ')){2,}', 'g') : null;
  // v1.9.3 (23 Dec 2026): only the last join becomes "&", so three shared families read "Rosenow, Hiam & Berg"
  function retitle(s) { return RUN ? s.replace(RUN, names().replace(/ and (?=[^ ]*$)/, ' & ')) : s; }
  function words() {
    if (!RUN) return;
    document.title = retitle(document.title).replace(/^Four-Branch /, '');
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { if (RUN.test(n.nodeValue)) { RUN.lastIndex = 0; n.nodeValue = retitle(n.nodeValue); } RUN.lastIndex = 0; }
    ['aria-label', 'title', 'alt'].forEach(function (a) {
      document.querySelectorAll('[' + a + ']').forEach(function (el) { var v = el.getAttribute(a); RUN.lastIndex = 0; if (RUN.test(v)) { RUN.lastIndex = 0; el.setAttribute(a, retitle(v)); } RUN.lastIndex = 0; });
    });
  }
  /* ---- links opened in a new tab carry the choice ---- */
  function carry(ev) {
    var a = ev.target && ev.target.closest && ev.target.closest('a[href]'); if (!a) return;
    var u; try { u = new URL(a.getAttribute('href'), location.href); } catch (e) { return; }
    if (u.origin !== location.origin || u.pathname.indexOf(base) !== 0 || u.searchParams.has('share')) return;
    if (!/(\.html|\/)$/.test(u.pathname)) return;
    u.searchParams.set('share', keys.join(','));
    a.setAttribute('href', u.pathname.slice(base.length) + u.search + u.hash || './');
  }
  ['pointerdown', 'focusin', 'contextmenu'].forEach(function (t) { document.addEventListener(t, carry, true); });
  /* ---- a helper box that only serves hidden items goes too (Family Mysteries' "Ask for the record" boxes):
     it is hidden when every item on the page that links to it sits inside a hidden branch ---- */
  function followers() {
    document.querySelectorAll('details.ask[id]').forEach(function (box) {
      var from = [].slice.call(document.querySelectorAll('a[href="#' + box.id + '"]'));
      var bs = from.map(function (a) { var li = a.closest('[data-b]'); return li ? li.getAttribute('data-b') : ''; });
      if (!bs.length || bs.some(function (b) { return !b || has(b); })) return;
      var li = box.closest('li') || box; li.hidden = true; li.setAttribute('data-ffs-cut', '');
    });
  }
  function ready() { words(); followers(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  window.addEventListener('load', words);
})();
