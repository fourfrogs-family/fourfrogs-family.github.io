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
  /* ---- the keeper's link maker: <div data-ffs-picker></div> on share-branches.html ----
     29 Dec 2026 (Halley: "as a wheel keeper, i should be able to divvy up my wheel into 1/4 and 1/2 slices"): one choice,
     a half (one parent's side) or a quarter (one grandparent's family), with the slice shown on a small Wheel and one link
     that opens straight on it. "Another mix" keeps the old any-families choice. Families go in Wheel order: the first two
     are one side, the last two the other. */
  // sides that already have a short address (assets/entry/ff-entry.js); it opens the very same view
  var SHORT = { '/georgeson-hiam/': { 'georgeson,rosenow': '/georgeson-rosenow/', 'hiam,berg': '/hiam-berg/' },
    '/harris-ledford-archive/': { 'harris,lunsford': '/harris-lunsford/', 'ledford,gibson': '/ledford-gibson/' } };
  var PCSS = '.ffs-pick{display:flex;flex-wrap:wrap;gap:16px 32px;align-items:flex-start;font:400 15px/1.5 Inter,system-ui,sans-serif;color:#2a1a2c}'
    + '.ffs-pick .opts{flex:1 1 300px;min-width:0}.ffs-pick svg{flex:0 1 340px;width:340px;max-width:100%;height:auto;margin:0 auto}'
    + '.ffs-pick svg path{fill:#ebe5d9;stroke:#f8f5ee;stroke-width:2}.ffs-pick svg text{font:600 15px Inter,system-ui,sans-serif;fill:#4a4250;text-anchor:middle}@media(max-width:380px){.ffs-pick svg text{display:none}}'
    + '.ffs-pick fieldset{border:0;margin:0 0 16px;padding:0;min-width:0}.ffs-pick legend{font-weight:600;padding:0;margin:0 0 4px}'
    + '.ffs-pick label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer}.ffs-pick label input{flex:none;width:20px;height:20px;margin:0;accent-color:#351f38}'
    + '.ffs-pick .mix{display:flex;flex-wrap:wrap;column-gap:20px;padding-left:30px}.ffs-pick [hidden]{display:none!important}'
    + '.ffs-pick .out{flex:1 1 100%;border-top:1px solid #e4dccf;padding-top:16px}.ffs-pick .out>label{display:block;min-height:0;font-weight:600;margin:0 0 6px;cursor:default}'
    + '.ffs-pick .row{display:flex;flex-wrap:wrap;gap:8px}.ffs-pick .row input{flex:1 1 18rem;min-width:0;min-height:44px;padding:0 10px;border:1px solid #8a7f8c;border-radius:8px;font:inherit;color:inherit;background:#fff;box-sizing:border-box}'
    + '.ffs-pick button,.ffs-pick .open{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid #351f38;background:#351f38;color:#fff;font:600 15px Inter,system-ui,sans-serif;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none;box-sizing:border-box}'
    + '.ffs-pick .open{background:none;color:#351f38}.ffs-pick [disabled]{opacity:.5;cursor:not-allowed}.ffs-pick p{margin:8px 0 0}.ffs-pick .say{min-height:1.5em}.ffs-pick .mut{color:#4a4250}'
    + '.ffs-pick :is(input,button,a):focus-visible{outline:3px solid #2a1a2c;outline-offset:2px}';
  function picker() {
    var box = document.querySelector('[data-ffs-picker]'); if (!box || KNOWN.length < 2) return;
    // on a share link this page would hide the other families, so it asks for the whole Wheel first
    if (on) { box.innerHTML = '<p><a href="?share=off" style="display:inline-flex;align-items:center;min-height:44px">Start from the whole Wheel</a></p>'; return; }
    var st = document.createElement('style'); st.textContent = PCSS; document.head.appendChild(st);
    var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var four = KNOWN.length === 4, halves = four ? [KNOWN.slice(0, 2), KNOWN.slice(2)] : [];
    var radio = function (v, t) { return '<label><input type="radio" name="ffs-part" value="' + v + '"> <span>' + t + '</span></label>'; };
    // the small Wheel: one 210 degree fan, a slice per family in Wheel order; a picture of the choice, so screen readers skip it
    var pie = '', n = KNOWN.length, pt = function (r, d) { var a = d * Math.PI / 180; return (170 + r * Math.cos(a)).toFixed(1) + ' ' + (166 + r * Math.sin(a)).toFixed(1); };
    KNOWN.forEach(function (k, i) {
      var a = -195 + i * 210 / n, z = a + 210 / n, m = pt(Math.abs((a + z) / 2 + 90) < 45 ? 126 : 112, (a + z) / 2).split(' ');
      pie += '<g data-k="' + k + '"><path d="M' + pt(44, a) + 'L' + pt(166, a) + 'A166 166 0 0 1 ' + pt(166, z) + 'L' + pt(44, z) + 'A44 44 0 0 0 ' + pt(44, a) + 'Z"/><text x="' + m[0] + '" y="' + (+m[1] + 5) + '">' + esc(NAME[k]) + '</text></g>';
    });
    box.innerHTML = '<div class="ffs-pick"><div class="opts">'
      + (four ? '<fieldset><legend>Half of the Wheel</legend>' + halves.map(function (h) { return radio(h.join(','), esc(names(h))); }).join('') + '</fieldset>' : '')
      + '<fieldset><legend>' + (four ? 'A quarter of the Wheel' : 'One family') + '</legend>' + KNOWN.map(function (k) { return radio(k, esc(NAME[k])); }).join('') + '</fieldset>'
      + (n > 2 ? '<fieldset style="margin:0"><legend class="ffa-sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Your own mix</legend>' + radio('mix', 'Another mix')
        + '<div class="mix" id="ffs-mix" hidden>' + KNOWN.map(function (k) { return '<label><input type="checkbox" value="' + k + '"> <span>' + esc(NAME[k]) + '</span></label>'; }).join('') + '</div></fieldset>' : '')
      + '</div><svg viewBox="0 0 340 212" aria-hidden="true" focusable="false">' + pie + '</svg>'
      + '<div class="out"><label for="ffs-link">Link to share</label><div class="row"><input id="ffs-link" type="text" readonly><button type="button" id="ffs-copy">Copy link</button><a class="open" id="ffs-open" target="_blank" rel="noopener">See what they’ll see</a></div>'
      + '<p class="say" id="ffs-say" role="status"></p>'
      + '<p class="mut">Anyone with this link can open it. It isn’t a lock: the whole Wheel is still at its usual address.</p></div></div>';
    var $ = function (s) { return box.querySelector(s); }, inp = $('#ffs-link'), cp = $('#ffs-copy'), op = $('#ffs-open'), say = $('#ffs-say'), mix = $('#ffs-mix');
    function upd() {
      var r = $('input[type=radio]:checked'), isMix = r.value === 'mix';
      if (mix) mix.hidden = !isMix;
      var pick = isMix ? [].slice.call(mix.querySelectorAll('input:checked')).map(function (x) { return x.value; }) : r.value.split(',');
      var ok = pick.length > 0 && pick.length < KNOWN.length, s = ok && SHORT[base] && SHORT[base][pick.join(',')];
      inp.value = !ok ? '' : location.origin + (s || base + 'wheel.html?share=' + pick.join(','));
      cp.disabled = !ok; op.hidden = !ok; if (ok) op.href = inp.value;
      say.textContent = ok ? '' : pick.length ? 'That’s the whole Wheel. Leave at least one family out.' : 'Choose at least one family.';
      box.querySelectorAll('svg g').forEach(function (g) {
        var k = g.getAttribute('data-k'), lit = pick.indexOf(k) >= 0;
        g.setAttribute('class', lit ? 'on' : ''); g.firstChild.style.fill = lit ? 'var(--' + k + ',#351f38)' : '';
        // white or dark words, whichever reads better on this family's colour
        var c = (getComputedStyle(g.firstChild).fill.match(/\d+/g) || []).slice(0, 3).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
        g.lastChild.style.fill = !lit ? '' : .2126 * c[0] + .7152 * c[1] + .0722 * c[2] > .2 ? '#2a1a2c' : '#fff';
      });
    }
    $('input[type=radio]').checked = true; upd();
    box.addEventListener('change', upd);
    cp.addEventListener('click', function () {
      function done() { say.textContent = 'Link copied. Paste it into a message or email.'; }
      function byHand() { inp.focus(); inp.select(); say.textContent = 'Select the link and copy it.'; }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(inp.value).then(done, byHand);
      else { inp.select(); try { if (document.execCommand('copy')) done(); else byHand(); } catch (e) { byHand(); } }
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
