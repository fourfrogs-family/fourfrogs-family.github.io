/* One search for the whole archive (Halley, 26 Dec 2026: "i want a search bar to be persistent in the same row as
   'Everyone in the family / Change' but on the far right").
   It sits at the right end of that row on every page: a box on a computer, a magnifier on a phone that opens the search
   over the page. Same place and size everywhere. It finds people, places, graveyards, stories, photographs, records,
   newspapers and family mysteries, and each result opens the thing it names.
   Load in <head>, right after nav-shell.js:
     <script src="/assets/engine/search/v1.0.2/ff-search.js" data-index="site-search-data.js?v=..."></script>
   The index (window.FF_SEARCH) is written by the archive's tools/site_search_26dec.js from what its pages already show, and
   is fetched the first time someone opens the search. On a share link only the shared families are searched.
   Nothing typed here is saved or sent anywhere.
   v1.0.1 (Halley, 27 Dec: "two search bars?"): the Timeline's own box is gone, with the row that held only it (its line chips moved to "Change" earlier). On the Timeline the first choice in this
   search is "Show only ... on the Timeline", which filters it as its own box did; Clear search shows everything again.
   v1.0.2 (Halley, 28 Dec: fold in the last three boxes): the same for the Newspapers search and the family tree's filter;
   in Family records the first choices are "Show only records for <person>", from the page's own chooser of people.

   How it matches (every word typed must match):
     a whole word, the start of a word, a known-as name (Clinton finds Clint, Peggy finds Margaret), then part of a long word;
     accents and case never matter; if nothing matches, one or two wrong letters are allowed and the list says so.
     A person is found by name; places and years narrow the list ("harris ohio", "ledford 1934"). */
(function () {
  'use strict';
  if (window.FFSearch) return;
  var me = document.currentScript, INDEX = (me && me.getAttribute('data-index')) || 'site-search-data.js';
  var base = location.pathname.slice(0, location.pathname.lastIndexOf('/') + 1), page = location.pathname.slice(base.length) || 'index.html';
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---- words ---- */
  var ODD = { 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ß': 'ss', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ı': 'i' };
  // Accents on Latin letters never matter. In other scripts the marks are part of the word (Tamil vowel signs, the two dots that
  // turn か into が), so they stay and never split a word (31 Dec 2026).
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/[øæœßłđðþı]/g, function (c) { return ODD[c]; }).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/['\u2019\u200c\u200d]/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').replace(/(^| )\p{M}+/gu, '$1').replace(/ +/g, ' ').trim(); }
  var CJK = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u;   // names often written with no space: a given name is found inside the whole one (1 Jan 2027)
  function words(t) { var n = norm(t); return n ? n.split(' ') : []; }
  // names people went by; a word finds every name on its own line
  var NICK = ('clinton clint|leonard len lenny leo|margaret peggy peg maggie meg madge daisy greta gretchen marge margie|elizabeth betsy betty beth bess bessie liz lizzie eliza libby elsie elisabeth|'
    + 'william bill billy will willie willy wm wilhelm|robert bob bobby rob robbie bert|john jack johnny jon johann johannes jan|james jim jimmy jamie jas|joseph joe joey josef|thomas tom tommy|charles charlie chas chuck carl karl|'
    + 'richard dick rick rich|edward ed eddie ted ned|henry hank harry heinrich|george geo georg|frederick fred freddie fritz friedrich|francis frank franz|mary molly polly mollie marie maria mae|sarah sally sallie sadie|martha patsy mattie|'
    + 'catherine katherine kathryn kate katie kathy cathy kitty katharina|anna ann anne annie nancy hannah|mildred millie|dorothy dot dottie dolly|susan sue susie susanna susannah|rebecca becky|deborah debbie|patricia pat patty|barbara barb|'
    + 'theodore ted teddy|samuel sam sammy|benjamin ben benny|daniel dan danny|david dave davy|michael mike michele|donald don donnie|kenneth ken kenny|ronald ron ronnie|raymond ray|lawrence larry lars|walter walt|albert al bert|alexander alex sandy|'
    + 'andrew andy drew|anthony tony anton|christopher chris kit christian|christina christine tina kirsten|jacob jake|nathaniel nathan nate|matthew matt|peter pete peder|stephen steven steve|timothy tim|gerald jerry gerry|eugene gene|clifford cliff|'
    + 'emily emma em|florence flo flossie|frances fannie fanny fran|gertrude gertie trudy|harriet hattie|helen nellie nell ellen ella eleanor nora|isabella isabel belle bella|jane jenny jennie janet|johanna joan jo hanna|josephine josie|'
    + 'louise lou louisa|lucille lucy lucinda lu|matilda tillie tilda|minnie minerva wilhelmina wilhelmine mina|virginia ginny|rose rosie rosa|winfield win scott').split('|').map(function (l) { return l.split(' '); });
  var ALSO = {}; NICK.forEach(function (g) { g.forEach(function (a) { g.forEach(function (b) { if (a !== b) (ALSO[a] = ALSO[a] || {})[b] = 1; }); }); });
  function near(a, b, max) {   // the number of wrong, missing, extra or swapped letters, up to max
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var p2 = null, p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i], low = i;
      for (j = 1; j <= b.length; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
        if (c[j] < low) low = c[j];
      }
      if (low > max) return max + 1; p2 = p; p = c;
    }
    return p[b.length];
  }
  function hit(w, list, loose, names) {   // how well one typed word matches a field's words: 0 to 1
    var best = 0;
    for (var i = 0; i < list.length && best < 1; i++) {
      var t = list[i], s = 0;
      if (t === w) s = 1;
      else if (t.lastIndexOf(w, 0) === 0) s = 0.85;
      else if (names && ALSO[w] && ALSO[w][t]) s = 0.8;
      else if ((w.length >= 4 || CJK.test(w)) && t.indexOf(w) > 0) s = 0.4;
      else if (loose && w.length >= 4 && !/\d/.test(w)) {
        var max = w.length >= 8 ? 2 : 1;
        if (near(w, t, max) <= max || (t.length > w.length + 1 && near(w, t.slice(0, w.length), 1) <= 1 && w.length >= 5)) s = 0.3;
      }
      if (s > best) best = s;
    }
    return best;
  }

  /* ---- the index ---- */
  var KINDS = [['who', 'People'], ['place', 'Places'], ['grave', 'Graveyards'], ['story', 'Stories'], ['photo', 'Photographs'], ['record', 'Records'], ['paper', 'Newspapers'], ['mystery', 'Family Mysteries']];
  var LIST = null, asked = false, failed = false, waiting = [];
  function has(b) { if (!window.FFShare || !FFShare.on) return true; return !!(b && b.length) && FFShare.has(b); }   // a share link: no branch named = left out
  function ready() {
    var D = window.FF_SEARCH; if (!D) return false;
    LIST = [];
    KINDS.forEach(function (k) {
      (D[k[0]] || []).forEach(function (x) {
        if (!has(x.b)) return;
        LIST.push({ k: k[0], x: x, t: words(x.n), a: words(x.a), e: words([x.y, x.s, x.x].join(' ')), n: norm(x.n) });
      });
    });
    return true;
  }
  function load(then) {
    if (LIST || (window.FF_SEARCH && ready())) return then();
    waiting.push(then); if (asked) return; asked = true; failed = false;
    var s = document.createElement('script'); s.src = INDEX;
    s.onload = function () { ready(); waiting.splice(0).forEach(function (f) { f(); }); };
    s.onerror = function () { asked = false; failed = true; s.remove(); waiting.splice(0).forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function run(q, loose) {
    var ws = words(q), whole = norm(q), out = {}, n = 0;
    if (!ws.length || !LIST) return { out: out, n: 0 };
    LIST.forEach(function (r) {
      var sum = 0, named = 0;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i], names = r.k === 'who';
        var t = hit(w, r.t, loose, names), a = 0.95 * hit(w, r.a, loose, names), e = 0.35 * hit(w, r.e, false, false), m = Math.max(t, a, e);
        if (!m || (w.length === 1 && m < 0.35)) return;
        if (Math.max(t, a) > 0) named++;
        sum += m;
      }
      if ((r.k === 'who' || r.k === 'place') && !named) return;   // a person or place is found by its name; the rest narrows
      var score = sum / ws.length + (r.n === whole ? 0.5 : r.n.lastIndexOf(whole, 0) === 0 ? 0.2 : 0) + (r.x.w || 0);
      (out[r.k] = out[r.k] || []).push({ r: r, s: score }); n++;
    });
    Object.keys(out).forEach(function (k) { out[k].sort(function (p, q2) { return q2.s - p.s || String(p.r.x.n).localeCompare(q2.r.x.n); }); });
    return { out: out, n: n };
  }
  function find(q) { var r = run(q, false); if (!r.n && norm(q).length >= 4) { r = run(q, true); r.loose = r.n > 0; } return r; }

  /* ---- the box ---- */
  var CSS = '.ffs-ctx{position:relative}.ffq{flex:none;display:flex;align-items:center;margin-left:auto}'
    + '.ffq *{box-sizing:border-box}.ffq-box{display:flex;align-items:center;gap:8px;width:300px;height:44px;padding:0 4px 0 12px;border:1px solid #bfb4a3;border-radius:999px;background:#fff;color:#2a1a2c}'
    + '.ffq-box:focus-within{outline:3px solid #2a1a2c;outline-offset:2px}.ffq svg{flex:none;width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round}'
    + '.ffq input{flex:1;min-width:0;height:40px;padding:0;border:0;outline:0!important;background:none;color:#2a1a2c;font:400 16px/1.2 Inter,system-ui,sans-serif;appearance:none;-webkit-appearance:none}'
    + '.ffq input::placeholder{color:#5c5262;opacity:1}.ffq input::-webkit-search-cancel-button{display:none}'
    + '.ffq button{border:0;background:none;color:#2a1a2c;cursor:pointer;font:600 15px Inter,system-ui,sans-serif}'
    + '.ffq-x{display:inline-flex;align-items:center;justify-content:center;width:36px;height:40px;padding:0;border-radius:50%;visibility:hidden}.ffq.has .ffq-x{visibility:visible}'
    + '.ffq-go,.ffq-close{display:none}'
    + '.ffq-out{position:absolute;z-index:1310;right:20px;top:calc(100% - 2px);width:min(460px,calc(100vw - 40px));max-height:min(70vh,620px);overflow-y:auto;overscroll-behavior:contain;padding:4px 8px 10px;border:1px solid #d8cfc0;border-radius:14px;background:#fff;box-shadow:0 12px 32px rgba(42,26,44,.2);color:#2a1a2c;font:400 15px/1.35 Inter,system-ui,sans-serif;text-align:left}'
    + '.ffq-out[hidden]{display:none}.ffq-out h2{margin:0;padding:10px 10px 2px;font:700 20px/1.2 "Playfair Display",Georgia,serif;letter-spacing:0;text-transform:none;color:#351f38}'
    // each group starts with a line and a heading in the archive's heading face, so it can't be taken for a result (Halley, 30 Dec: "need to stand out more")
    + '.ffq-out section+section{margin-top:8px;border-top:1px solid #8a6a8d}'
    + '.ffq-out ul{list-style:none;margin:0;padding:0}.ffq-out li a{display:flex;flex-direction:column;justify-content:center;min-height:44px;padding:5px 10px;border-radius:10px;color:#2a1a2c!important;text-decoration:none!important}'
    + '.ffq-out li a:hover{background:#f6f1e8}.ffq-out :focus-visible{outline:3px solid #2a1a2c;outline-offset:-3px}.ffq-out li b{font-weight:600}.ffq-out li mark{background:#eef2c4;color:inherit;border-radius:3px}'
    + '.ffq-out li small{font-size:15px;color:#5c5262}.ffq-out .ffq-all{display:flex;align-items:center;min-height:44px;padding:0 10px;text-decoration:underline;text-underline-offset:.25em}'
    + '.ffq-out p{margin:10px;color:#4a4250}'
    + '.ffq-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
    + 'html.ffq-open.ffs-slim #ffs .ffs-ctx{display:flex}html.ffq-open.ffs-slim #ffs{margin-bottom:0}'
    + '@media (min-width:900px) and (max-width:1100px){.ffq-box{width:230px}}'
    + '@media (max-width:899px){.ffs-ctx:has(.ffx-end)>.ffq{align-self:flex-start}.ffq-go{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;margin-right:-4px}.ffq-go svg{width:22px;height:22px}.ffq-box{display:none}'
    + ' .ffs-ctx{gap:4px!important}#ffs .ffx{gap:4px 8px}#ffs .ffx-now .t{white-space:normal;line-height:1.15;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}'
    + ' .ffq.open{position:fixed;inset:0;z-index:2600;display:flex;flex-wrap:wrap;align-content:flex-start;gap:0 4px;margin:0;padding:8px 8px 0;background:#fff}.ffq.open .ffq-go{display:none}.ffq.open .ffq-box{display:flex;flex:1 1 0;width:auto;min-width:0}'
    + ' .ffq.open .ffq-close{display:inline-flex;align-items:center;min-height:44px;padding:0 8px}'
    + ' .ffq.open .ffq-out{position:static;flex:1 0 100%;width:100%;height:calc(100dvh - 60px);max-height:none;margin-top:8px;padding:0 0 24px;border:0;border-top:1px solid #ece5d9;border-radius:0;box-shadow:none}html.ffq-open{overflow:hidden}html.ffq-open #ffs{z-index:2600!important}}'
    // the Wheel's and Everything-that-happened-here's own boxes did the same job one row lower
    + 'html.ffq-on #wh-bar .relative:has(#search-input),html.ffq-on body .plbar #pl-sbox,html.ffq-on .plbar:has(#all-places[style*=none]){display:none!important}'
    + 'html.ffq-on body:not(#ffq-a):not(#ffq-b):not(#ffq-c) #tl-search-box,html.ffq-on body:not(#ffq-a):not(#ffq-b):not(#ffq-c) #tl-bar .tlb-lines{display:none!important}'
    // v1.0.2: the same for the Newspapers search, the family tree's filter and the Family records name chooser
    + 'html.ffq-on body:not(#ffq-a):not(#ffq-b):not(#ffq-c) #pd-page .pd-line > .pd-qw,html.ffq-on body:not(#ffq-a):not(#ffq-b):not(#ffq-c) .tools:has(#wf-q),html.ffq-on body:not(#ffq-a):not(#ffq-b):not(#ffq-c) .ar-narrow .ar-f:has(#rc-person){display:none!important}'
    + '@media (min-width:601px){html.ffq-on body:not(#ffq-a) #pd-page .pd-line.pd-line{grid-template-columns:44px minmax(0,1fr) auto 44px}html.ffq-on body:not(#ffq-a) #pd-page .pd-line > .pd-sel.pd-sel{grid-column:3}html.ffq-on body:not(#ffq-a) #pd-page .pd-line > #pd-next#pd-next{grid-column:4}}'
    + '.ffq-here small{font-weight:400;font-size:15px;color:#5c5262}#pd-page .ffq-only,#view-records .ffq-only,main > .ffq-only{margin:0 0 12px;padding:4px 12px;border:1px solid #d8cfc0;border-radius:12px}#pd-page .ffq-only{grid-column:1/-1;letter-spacing:0;text-transform:none}'
    + '.ffq-out .ffq-here{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;margin-top:6px;padding:5px 10px;border-radius:10px;background:#f6f1e8;text-align:left;font-weight:600}.ffq-out .ffq-here:hover{background:#ece5d9}.ffq-more{margin:6px 0 0;padding:0 10px;font-size:15px;color:#5c5262}.ffq-plus{flex:none;width:20px;text-align:center;font-size:20px;line-height:1}'
    + '.ffq-only{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;padding:4px 24px;border-bottom:1px solid #d8cfc0;background:#f6f1e8;color:#2a1a2c;font:600 15px/1.3 Inter,system-ui,sans-serif}.ffq-only span{overflow-wrap:anywhere}'
    + '.ffq-only button{min-height:44px;padding:0 14px;border:1px solid #bfb4a3;border-radius:999px;background:#fff;color:#2a1a2c;cursor:pointer;font:600 15px Inter,system-ui,sans-serif}@media (max-width:700px){.ffq-only{padding:4px 14px}}@media print{.ffq-only{display:none}}'
    + '.ffq-go.on{position:relative}.ffq-go.on::after{content:"";position:absolute;top:8px;right:6px;width:10px;height:10px;border-radius:50%;background:#2a1a2c;border:2px solid #fff}'
    + '@media print{.ffq{display:none!important}}';
  var GLASS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.4-4.4"/></svg>', CROSS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  var box, inp, out, live, go, more = {}, last = '';
  function phone() { return matchMedia('(max-width:899px)').matches; }
  function end(t, n) { return n + (t.slice(n).match(/^\p{M}*/u) || [''])[0].length; }   // never part a letter from its mark
  function mark(name, q) {   // show which letters matched, only at the start of a word
    var ws = words(q).filter(function (w) { return w.length > 1; });
    return String(name).split(/(\s+)/).map(function (p) {
      var lead = (p.match(/^[^\p{L}\p{N}]*/u) || [''])[0], rest = p.slice(lead.length), n = norm(rest);
      var w = ws.filter(function (x) { return n.lastIndexOf(x, 0) === 0; }).sort(function (a, b) { return b.length - a.length; })[0];
      return w && n.length === rest.replace(/[^\p{L}\p{M}\p{N}]+$/u, '').length ? esc(lead) + '<mark>' + esc(rest.slice(0, end(rest, w.length))) + '</mark>' + esc(rest.slice(end(rest, w.length))) : esc(p);
    }).join('');
  }
  // one place name, spelled out ("Englevale / Hanson Twp., North Dakota" shows as "Englevale, North Dakota"); the search still finds the other names
  function spot(t) { return t && window.FFPlace && / \/ |\bTwp\.|\bCo\.,/.test(t) ? FFPlace.short(t) : t; }
  function row(h, q) { var x = h.r.x, name = h.r.k === 'grave' ? String(x.n).replace(/^(Buried in )(.+)$/, function (m, a, b) { return a + spot(b); }) : x.n, s = [x.y, h.r.k === 'paper' ? x.s : spot(x.s)].filter(Boolean).join(' \u00b7 '); return '<li><a href="' + esc(x.u) + '"' + (h.r.k === 'place' ? ' data-place="' + esc(x.i) + '"' : '') + '><b>' + mark(name, q) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</a></li>'; }
  /* a page that can show only what matches a word, or only one person's things: this search drives it, so the page needs
     no box of its own. f = the page's own (now hidden) field, v = its view, say = how the choice reads, bar = what the
     notice goes under. pick = the field is a chooser of people (Family records): l = its list, x = its clear button. */
  var HERE = [
    { f: '#tl-search-input', v: '#view-timeline', say: 'on the Timeline', bar: '#tl-bar' },
    { f: '#pd-q', v: '#view-papers', say: 'in Newspapers', bar: '#pd-page .pd-line' },
    { f: '#wf-q', v: '#wf-list', say: 'in the family tree', bar: '.tools:has(#wf-q)' },
    { f: '#rc-person', v: '#view-records', say: 'records for', bar: '#view-records .ar-narrow', pick: { l: '#rc-plist', x: '#rc-pclear' } }
  ];
  function here() {
    for (var i = 0; i < HERE.length; i++) {
      var H = HERE[i], f = document.querySelector(H.f), v = document.querySelector(H.v); if (!f || !v || !v.getClientRects().length) continue;
      var o = { f: f, say: H.say, bar: document.querySelector(H.bar) || v.firstElementChild };
      if (H.pick) { o.l = document.querySelector(H.pick.l); o.x = document.querySelector(H.pick.x); if (!o.l || !o.x) continue; }
      return o;
    }
    return null;
  }
  function now(h) { return !h ? '' : h.l ? (h.x.hidden ? '' : h.f.value.trim()) : h.f.value.trim(); }   // what the page is showing only, if anything
  function typed(h, q) { h.f.value = q; h.f.dispatchEvent(new Event('input', { bubbles: true })); }
  // the people the page's own chooser offers for these letters (only those it has something for), read without leaving it open
  function offers(h, q) {
    var was = h.f.value; typed(h, q);
    var l = [].slice.call(h.l.querySelectorAll('[role=option][data-i]')).map(function (li) { var s = li.querySelector('small'), c = li.firstElementChild.cloneNode(true); [].forEach.call(c.querySelectorAll('small,.sronly'), function (e) { e.remove(); }); return { i: li.getAttribute('data-i'), n: c.textContent.trim(), y: s ? s.textContent.trim() : '', z: !!li.querySelector('[data-add]') }; });
    h.f.value = was; h.l.hidden = true; h.f.setAttribute('aria-expanded', 'false'); return l;
  }
  function choose(h, q, i) { typed(h, q); var li = h.l.querySelector('[role=option][data-i="' + i + '"]'), add = li && li.querySelector('[data-add]'); if (add) add.click(); else if (li) li.click(); h.l.hidden = true; }   // someone with nothing yet: the page's own + (add a record)
  var applied = '';
  function only(q) {
    var h = here(); if (!h) return;
    if (h.l) { if (!q && !h.x.hidden) h.x.click(); }
    else if (h.f.value !== q) typed(h, q);
    applied = now(h); told();
  }
  function told() {   // said on the page itself, with the way back beside it (06 L-ts-a, L-ts-b); the magnifier says it too
    var h = here(), q = now(h), n = document.querySelector('.ffq-only'); if (!go) return;
    if (!q) { if (n) n.remove(); }
    else {
      if (!n) { n = document.createElement('div'); n.className = 'ffq-only'; n.innerHTML = '<span></span><button type="button">Show everything</button>'; n.querySelector('button').addEventListener('click', function () { inp.value = ''; last = ''; box.classList.remove('has'); only(''); if (phone()) go.focus({ preventScroll: true }); else { skip = true; inp.focus({ preventScroll: true }); } }); /* focus has somewhere to land (06 L-ts-c) */ }
      if (h.bar && n.previousElementSibling !== h.bar) h.bar.insertAdjacentElement('afterend', n);
      var sp = n.querySelector('span'), tx = 'Showing only ' + (h.l ? q : '\u201c' + q + '\u201d'); if (sp.textContent !== tx) sp.textContent = tx;
    }
    go.classList.toggle('on', !!q); var al = 'Search this archive' + (q ? '. This page is showing only ' + (h.l ? q : '\u201c' + q + '\u201d') : ''); if (go.getAttribute('aria-label') !== al) go.setAttribute('aria-label', al);
  }
  // the box always says what the page is showing only: after Back, a link that opens the page that way, or the page clearing it itself
  function mirror() {
    if (!box || box.classList.contains('open')) return; var cur = now(here());
    if (cur !== applied) { if (!inp.value || inp.value.trim() === applied) { inp.value = cur; last = cur; box.classList.toggle('has', !!cur); } applied = cur; }
    told();
  }
  function paint() {
    var q = inp.value.trim(); box.classList.toggle('has', !!inp.value);
    if (q !== last) { more = {}; last = q; }
    if (!norm(q)) { only(''); out.innerHTML = '<p>Try a name, a town, a graveyard, a year or a newspaper.</p>'; out.hidden = !box.classList.contains('open'); live.textContent = ''; return; }
    out.hidden = false;
    if (!LIST) { out.innerHTML = '<p>' + (failed ? 'Search didn\u2019t load. Check the connection and type again.' : 'Looking\u2026') + '</p>'; if (!failed) load(paint); else failed = false; return; }
    var r = find(q), h = '', pg = here();
    if (pg && pg.l) { var of = offers(pg, q); of.filter(function (o) { return !o.z; }).slice(0, 4).concat(of.filter(function (o) { return o.z; }).slice(0, 2)).forEach(function (o) { h += '<button type="button" class="ffq-here' + (o.z ? ' ffq-add' : '') + '" data-i="' + esc(o.i) + '">' + (o.z ? '<span class="ffq-plus" aria-hidden="true">+</span>' : GLASS) + '<span>' + (o.z ? 'Add a record for' : 'Show only ' + esc(pg.say)) + ' ' + esc(o.n) + (o.y ? ' <small>' + esc(o.y) + '</small>' : '') + '</span></button>'; }); var rest = of.length - Math.min(4, of.filter(function (o) { return !o.z; }).length) - Math.min(2, of.filter(function (o) { return o.z; }).length); if (rest > 0) h += '<p class="ffq-more">' + rest + ' more ' + (rest === 1 ? 'person matches' : 'people match') + '. Type more of the name.</p>'; }
    else if (pg) h += '<button type="button" class="ffq-here">' + GLASS + '<span>Show only \u201c' + esc(q) + '\u201d ' + pg.say + '</span></button>';
    if (r.loose) h += '<p>Nothing is spelled that way. These are close.</p>';
    KINDS.forEach(function (k) {
      var l = r.out[k[0]]; if (!l) return;
      var cap = k[0] === 'who' ? 6 : k[0] === 'place' ? 4 : 3; if (l.length === cap + 1) cap++;
      h += '<section aria-labelledby="ffq-' + k[0] + '"><h2 id="ffq-' + k[0] + '">' + k[1] + '</h2><ul>' + (more[k[0]] ? l : l.slice(0, cap)).map(function (z) { return row(z, q); }).join('') + '</ul>'
        + (l.length > cap && !more[k[0]] ? '<button type="button" class="ffq-all" data-k="' + k[0] + '">Show all ' + l.length + '</button>' : '') + '</section>';
    });
    if (!r.n) h += '<p>Nothing ' + (pg ? 'else ' : '') + 'found for \u201c' + esc(q) + '\u201d. Try a first name, a last name, a town or a year.</p>';
    out.innerHTML = h || '<p>Nothing found for \u201c' + esc(q) + '\u201d. Try a first name, a last name, a town or a year.</p>';
    live.textContent = r.n ? r.n + (r.n === 1 ? ' result' : ' results') + (r.loose ? ', close spellings' : '') : 'Nothing found';
  }
  function open() { if (box.classList.contains('open')) return; mirror(); box.classList.add('open'); document.documentElement.classList.add('ffq-open'); load(function () { paint(); }); paint(); if (phone()) { inp.focus(); } }
  function close(back) {
    if (!box.classList.contains('open')) return; box.classList.remove('open'); document.documentElement.classList.remove('ffq-open'); out.hidden = true;
    if (back) { if (phone()) go.focus({ preventScroll: true }); else if (document.activeElement !== inp) { skip = true; inp.focus({ preventScroll: true }); } }   // skip is set first: the focus it causes must not open the results again
  }
  var skip = false;
  // 31 Dec 2026 (Council): Back from a result brings the results back as they were: the words, any opened group, the place in
  // the list and the result you chose. Kept in this tab only, for half an hour, never in the address or the page's title.
  // Not on the example archive for now.
  var KEEP = 'ff-search-back', KEEPS = !/^\/mustermann-vandersample\//.test(base);
  function keep(a) {
    if (!KEEPS) return;
    try { sessionStorage.setItem(KEEP, JSON.stringify({ at: location.pathname + location.search, q: inp.value.trim(), more: more, n: [].indexOf.call(out.querySelectorAll('a'), a), top: out.scrollTop, t: Date.now() })); } catch (e) {}
  }
  function bring() {
    var k = null; if (!KEEPS) return false;
    try { k = JSON.parse(sessionStorage.getItem(KEEP)); } catch (e) {}
    if (!k || k.at !== location.pathname + location.search || !k.q) return false;
    try { sessionStorage.removeItem(KEEP); } catch (e) {}
    if (Date.now() - k.t > 18e5) return false;
    load(function () {
      close(false); inp.value = k.q; last = k.q; more = k.more || {};
      box.classList.add('open'); document.documentElement.classList.add('ffq-open'); paint();
      var a = out.querySelectorAll('a')[k.n]; if (a) a.focus({ preventScroll: true });   // the result itself, so a phone's keyboard stays down
      out.scrollTop = k.top;
    });
    return true;
  }
  function links() { return [].slice.call(out.querySelectorAll('a,button')); }
  function build(ctx) {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    box = document.createElement('div'); box.className = 'ffq'; box.setAttribute('role', 'search');
    box.innerHTML = '<button type="button" class="ffq-go" aria-label="Search this archive">' + GLASS + '</button>'
      + '<div class="ffq-box">' + GLASS + '<input type="search" id="ffq-in" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Search the family" aria-label="Search people, places, stories, pictures and newspapers" aria-controls="ffq-out"><button type="button" class="ffq-x" aria-label="Clear search">' + CROSS + '</button></div>'
      + '<button type="button" class="ffq-close">Close</button><div class="ffq-out" id="ffq-out" hidden></div><span class="ffq-sr" role="status" aria-live="polite"></span>';
    ctx.appendChild(box);
    inp = box.querySelector('input'); out = box.querySelector('.ffq-out'); live = box.querySelector('[role=status]'); go = box.querySelector('.ffq-go');
    go.addEventListener('click', open);
    box.querySelector('.ffq-close').addEventListener('click', function () { close(true); });
    box.querySelector('.ffq-x').addEventListener('click', function () { inp.value = ''; paint(); inp.focus(); });
    inp.addEventListener('focus', function () { if (skip) { skip = false; return; } open(); });
    inp.addEventListener('click', open);
    var t = 0; inp.addEventListener('input', function () { open(); clearTimeout(t); t = setTimeout(paint, 90); });
    box.addEventListener('keydown', function (ev) {
      ev.stopPropagation();   // the map's and Wheel's own keys stay out of it
      if (ev.key === 'Escape') { ev.preventDefault(); close(true); return; }
      var l = links(), i = l.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown' && l.length) { ev.preventDefault(); l[Math.min(l.length - 1, i + 1)].focus(); }
      else if (ev.key === 'ArrowUp' && i >= 0) { ev.preventDefault(); (i ? l[i - 1] : inp).focus(); }
      else if (ev.key === 'Enter' && ev.target === inp && (ev.isComposing || ev.keyCode === 229)) return;   // Enter only confirms the word being composed
      else if (ev.key === 'Enter' && ev.target === inp) { ev.preventDefault(); clearTimeout(t); load(function () { paint(); var a = out.querySelector('.ffq-here:not(.ffq-add), a'); if (a && norm(inp.value)) a.click(); }); }
    });
    out.addEventListener('click', function (ev) {
      var hb = ev.target.closest('.ffq-here'); if (hb) { var hh = here(), qq = inp.value.trim(); if (hh && hh.l) { choose(hh, qq, hb.getAttribute('data-i')); applied = now(hh); inp.value = applied || qq; last = inp.value.trim(); told(); } else only(qq); close(true); return; }
      var b = ev.target.closest('.ffq-all'); if (b) { var k = b.getAttribute('data-k'), at = b.closest('section').querySelectorAll('li').length; more[k] = 1; paint(); var a2 = document.getElementById('ffq-' + k).parentNode.querySelectorAll('a')[at]; if (a2) a2.focus(); return; }
      var a = ev.target.closest('a'); if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      // someone on a Wheel they were invited to stays on that Wheel
      if (/^wheel-[0-9a-f]+\.html$/.test(page)) { var w = a.getAttribute('href'); if (w.indexOf('wheel.html?') === 0) a.href = page + w.slice(10); }
      // on the map, a place opens where you are; nothing reloads
      if (a.dataset.place && page === 'storymap.html' && window.ffOpenPlace && ffOpenPlace(a.dataset.place)) { ev.preventDefault(); close(false); return; }
      keep(a);
      var u = new URL(a.href, location.href);
      if (u.pathname === location.pathname && u.search === location.search) { ev.preventDefault(); close(false); location.hash = u.hash; location.reload(); }
    });
    document.addEventListener('pointerdown', function (ev) { if (!box.contains(ev.target)) close(false); }, true);
    document.addEventListener('focusin', function (ev) { if (!phone() && !box.contains(ev.target)) close(false); });
    // on a phone the row is short: "Everyone in the family" becomes "Everyone" only where the full words would not fit on one line
    var busy = false;
    function fit() {
      var s = ctx.querySelector('.ffx-now .t'); if (!s || busy) return; busy = true;
      if (s.dataset.full) { s.textContent = s.dataset.full; }
      if (phone() && /^Everyone in the family$/.test(s.textContent)) { s.dataset.full = s.textContent; if (s.getBoundingClientRect().height > parseFloat(getComputedStyle(s).fontSize) * 1.7) s.textContent = 'Everyone'; }
      setTimeout(function () { busy = false; }, 0);
    }
    fit(); new MutationObserver(fit).observe(ctx, { childList: true, subtree: true }); addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    addEventListener('pageshow', function (e) { if (e.persisted && !bring()) close(false); });
    addEventListener('popstate', function () { bring(); });
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (nav && nav.type === 'back_forward') bring();
    // a word the page remembered (Back from a profile) shows in this box, so Clear search is in reach
    setInterval(mirror, 400);
  }
  function mount() { var c = document.querySelector('#ffs .ffs-ctx'); if (!c || !c.firstElementChild) return false; if (!document.querySelector('.ffq')) build(c); return true; }
  if (!mount()) { var mo = new MutationObserver(function () { if (mount()) mo.disconnect(); }); mo.observe(document.documentElement, { childList: true, subtree: true }); }
  document.documentElement.classList.add('ffq-on');
  window.FFSearch = { data: function (cb) { load(function () { cb(window.FF_SEARCH || null); }); }, find: function (q, cb) { load(function () { cb(find(q)); }); }, open: function () { open(); inp.focus(); } };
})();
