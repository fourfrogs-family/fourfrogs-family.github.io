/* One navigation for every archive page: "Family Home" (Council navigation review; Halley picked A, 14 Dec 2026).
   - The logo and the family's name go Home. Home, Family Wheel, Map, Discoveries and More, in words. Account always top right.
   - Under it, one quiet line: "You're exploring: Everyone in the family · Change" (explore.js owns the choice).
   - Phone (760 px and narrower): Home, Wheel, Map, Discover and More are five fixed tabs at the bottom; no branch buttons.
   Each page's old header stays in the page, out of sight, because its scripts still write to it (and its branch
   buttons are how explore.js tells the page what to show). Account and Bigger text are moved in, not copied, so
   they keep their own behaviour. The section the page belongs to is read from the old header's current tab.
   Load with defer, after explore.js:  <script src="/assets/engine/explore/v1.1.10/nav-shell.js"></script>  (v1.1.10: no defer, in <head>)
   The archive's own title comes from window.FF_SHELL_SITE = { title: '...' }.

   v1.1.0 = v1.0.1 + a second phone layout to compare, NOT a replacement (Council evening review 13 Dec, NAV-07).
   v1.1.13 = the same code as v1.1.12 (the link-first change is in explore.js only).
   v1.1.15 (21 Dec 2026, phone pass) = v1.1.13's code + the whole family name in the phone header and a left-aligned More menu.
   v1.1.18 (22 Dec 2026) = the same nav-shell code as v1.1.16.
   v1.1.20 (23 Dec 2026) = v1.1.19 + on a share link the header names only the families shared; explore.js says "Everyone in the family"
     and, when one family is shared, offers just its lines.
   v1.1.19 (22 Dec 2026) = v1.1.18 + (06 F-pp-a, 21 Dec 2026): on a phone the family name is never cut. When three lines aren't enough it drops
     "The ... family", then (Bigger text only) goes a little smaller, then drops whole names at the end ("& more"), never part of a word.
   v1.1.16 (22 Dec 2026) = the same nav-shell code as v1.1.15 (the keep-the-line-on-reload change is in explore.js only).
   v1.1.12 = the same code as v1.1.11 (the side-view family change is in explore.js only).
   v1.1.11 = v1.1.10 byte-for-byte, under a new path so browsers holding the broken pre-hotfix v1.1.10 (cached up to 4 h) fetch fresh (19 Dec).
   v1.1.10 = v1.1.9 + (Halley 19 Dec 2026: "how do we stop the pages from jumping each time i load a new page?"): the page's
     old header was painted first and swapped for this bar only once the page had finished loading (defer), so every page
     load jumped. Now this file runs in <head> (no defer): its style goes in at once (the old header never shows) and the bar
     is built the moment <body> starts, before any of the page is painted. Page-dependent parts wait for DOMContentLoaded.
   v1.1.9 = v1.1.8 (2ac3a46) + (Halley 19 Dec 2026: "we're forcing 2 different pages into one page"): Discoveries is split in two.
     "Collection" (discoveries.html?view=all, and the Photographs/Records/Stories/Newspapers views) is its own main item,
     before Discoveries (the Surprising Find, Explore & Play, Family Mysteries). Computers: Home, Wheel, Map, Collection,
     Discoveries, More. Phones keep five bottom tabs (Home, Wheel, Map, Collection, More), so Discoveries is the first line of
     the phone's More. The current item follows the view as the page changes it without a reload. Nothing else changes.
   v1.1.8 = v1.1.7 + (Halley 19 Dec 2026): the row loses "You're exploring" / "Exploring:" (dots, names, Change); explore.js has
     one tickbox picker; postcard "Back to …" and "Sign in" sit at the row's right end, Sign in under the Account pill.
   v1.1.7 = v1.1.6 + (FQC-027, 06 F-027-a, 19 Dec 2026): pages reached through More say their exact name inline at the start of the
     "You're exploring" row (no extra row; Home, Wheel, Map, Discoveries show none). The current page in More is bold with a bar
     (not colour alone) and aria-current; More itself is marked when it holds the current page (also when narrow screens fold
     Home/Discoveries/Map/Wheel into it). Based on ChatGPT engineering's candidate e293efe.
   v1.1.6 = v1.1.5 + (G1 QC brief + Founder QC FQC-005, 15 Dec 2026, for the 19 Dec gathering):
     - the header keeps Bigger text, Add something and Account at every width: a page script used to move Add and
       Account back into the old (hidden) header when the window crossed 900 px, so they vanished until a reload.
       The header now takes them back at once, and keyboard focus stays on the control;
     - phones: "Hide this bar" at the end of More folds the bottom bar away; a "Menu" button stays at the bottom left
       and brings it back (remembered on this device, ff-tabs-hidden). Nothing else moves when it folds;
     - "Tell us" sits above the bottom bar instead of under it.
   v1.1.5 = v1.1.4 + explore.js keeps a Christmas card's starting choice for that visit only, and card-entry.js (Wheel pill).
   v1.1.4 = v1.1.3 + the Account menu stays on screen: on a narrow phone with Bigger text it opened 40 px off the left
     edge (06 I-nv-b, 15 Dec 2026); it now narrows to the screen and slides right just enough to keep an 8 px margin.
   v1.1.3 = v1.1.2 + the header is always there (Halley, 15 Dec 2026: "persistent on every. single. page."):
     - on a computer (and with the top phone layout) the top row stays at the top of the window while the page scrolls;
       once you scroll, the "You're exploring" line folds away (its space is kept, so nothing below moves) and comes
       back at the top of the page;
     - a full-window viewer, open book, trading card or lightbox still covers the header (its own Close/Back returns to
       the page, header and all): opening them below the header squeezed their fixed heights and hid their Close;
     - the page's own sticky bars are moved down by the row's height so they are not hidden under it;
     - every control keeps its place and size on every page: "More" always says More (it is dark when you are on one of
       its pages, which the open menu marks), and the window always keeps room for a scrollbar, so a short page and a
       long page put the header in the same place;
     - Account is a pill like Bigger text (person icon + "Account" in one line), the word under the picture where Bigger
       text is "AA" (1180 px and narrower; icon only from v1.1.3 to 31 Dec 2026). It used to stack the icon over the word inside a 44 px circle and spill out.
   v1.1.2 = v1.1.1; explore.js keeps the Family lines picks per archive (C7 L-fl-1).
   v1.1.1 = v1.1.0 with the tab named "Discoveries" again ("Discover" on a phone), not "Finds" (Halley, 14 Dec 2026).
   Council withdrew its preference for a fixed bottom bar: with Bigger text or 200-400% zoom a header, a family line and a
   fixed bar can leave little room to read. So there are two candidates, one shell:
     bottom (default, Halley's pick A): five fixed tabs at the bottom on phones, as in v1.0.x;
     top (candidate): nothing fixed. Home, Wheel, Map, Discoveries and More sit in words in their own row under the archive
       name, and any word that no longer fits (narrow phone, big text) moves into More, so nothing is cut or scrolls sideways.
   Pick one for this visit with ?nav=top or ?nav=bottom (kept in sessionStorage "ff-nav-mode", this tab only).
   Which is better is for real people to show (large text, screen reader, 320/390 px); choose on their results, not looks.
   The overflow-into-More rule also guards the desktop row in both candidates. */
(function () {
  'use strict';
  var path = location.pathname, base = path.slice(0, path.lastIndexOf('/') + 1), page = path.slice(base.length) || 'index.html';
  var view = new URLSearchParams(location.search).get('view') || '';
  var SITE = window.FF_SHELL_SITE || {};
  // v1.1.20 (Halley 23 Dec 2026): on a share link the header names only the families shared ("The Rosenow family")
  if (window.FFShare && FFShare.on && /^The .+ family$/i.test(SITE.title || '')) SITE = Object.assign({}, SITE, { title: 'The ' + FFShare.names().replace(/ and (?=[^ ]*$)/, ' & ') + ' family' });
  var MODE = (function () {
    var q = new URLSearchParams(location.search).get('nav');
    try { if (q === 'top' || q === 'bottom') sessionStorage.setItem('ff-nav-mode', q); q = sessionStorage.getItem('ff-nav-mode'); } catch (e) {}
    return q === 'top' ? 'top' : 'bottom';
  })();
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  var ICON = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>',
    wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 3v6M12 15v6M3 12h6M15 12h6"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    coll: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="m21 17-5-5-8 7"/>',
    finds: '<path d="M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16l-4.9 3 1.2-5.8L4 9.3l5.6-.7z"/>',
    more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
  };
  function ic(k) { return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>'; }
  var MAIN = [
    { k: 'home', t: 'Home', s: 'Home', href: 'index.html' },
    { k: 'wheel', t: 'Wheel', s: 'Wheel', href: 'wheel.html' },
    { k: 'map', t: 'Map', s: 'Map', href: 'storymap.html' },
    { k: 'coll', t: 'Collection', s: 'Collection', href: 'discoveries.html?view=all' },
    { k: 'finds', t: 'Discoveries', s: 'Discover', href: 'discoveries.html' }
  ];
  // v1.1.9: the phone's five bottom tabs leave Discoveries out; it heads the phone's More instead
  var TABS = MAIN.filter(function (m) { return m.k !== 'finds'; });
  var COLL_VIEWS = { all: 1, album: 1, photos: 1, records: 1, stories: 1, papers: 1, newspapers: 1 };
  var MORE = [
    { k: 'timeline', t: 'Timeline', d: 'Places, moves and stories in order', href: 'storymap.html?view=timeline' },
    { k: 'calendar', t: 'Calendar', d: 'Family dates by day or by year', href: 'calendar.html' },
    { k: 'mysteries', t: 'Mysteries', d: 'Questions the family can help answer', href: 'mysteries.html' }
  ];
  // v1.1.8 (Halley 19 Dec: "pick a lane! I think both should live under account"): Add something and Add a date sit at the
  // top of the Account menu, signed in or not. The separate + Add pill is hidden and Add a date is no longer in More.
  var ACCT = [
    // v1.1.23 (Halley 26 Dec: "can a date be added to this page? then we can just get rid of 'add a date'" and "i need to
    // stay in this view"): one entry. Add something opens the family's own add.html, in this archive's look, where
    // A date is one of the choices. Old add-date.html links open it with A date chosen.
    { k: 'add', t: 'Add something', href: 'add.html' }
  ];
  // which section this page belongs to: its own name first, then the old header's current tab
  function section() {
    if (page === 'index.html') return 'home';
    if (page === 'storymap.html') return view === 'timeline' ? 'timeline' : 'map';
    if (page === 'discoveries.html') return COLL_VIEWS[new URLSearchParams(location.search).get('view')] ? 'coll' : 'finds';
    var byPage = { 'wheel.html': 'wheel', 'discoveries.html': 'finds', 'calendar.html': 'calendar', 'mysteries.html': 'mysteries', 'add.html': 'add', 'add-date.html': 'add' };
    if (byPage[page]) return byPage[page];
    var cur = document.querySelector('nav.site-nav .is-current, nav.site-nav [aria-current="page"]');
    var t = cur ? (cur.textContent || '').toLowerCase() : '';
    if (/tree|wheel/.test(t)) return 'wheel';
    if (/map/.test(t)) return 'map';
    if (/timeline/.test(t)) return 'timeline';
    if (/calendar/.test(t)) return 'calendar';
    if (/collection/.test(t)) return 'coll';
    if (/finds|discover/.test(t)) return 'finds';
    return '';
  }
  // 31 Dec 2026 (Council 10): the browser tab names the page itself. Its section's name replaced it, so the journey maps,
  // Places and Family graveyards all said "Map". A page's own <title> may carry the archive's name after ": " or " · ".
  var OWN = { 'family.html': 'Everyone in the family tree', 'places.html': 'Places' }, rawTitle = '';
  function ownTitle() {
    if (page === 'discoveries.html' || page === 'storymap.html' || MAIN.concat(MORE).some(function (m) { return m.href === page; })) return '';
    rawTitle = rawTitle || document.title;
    return OWN[page] || rawTitle.split(/: | · /)[0].trim();
  }
  // links into the Wheel carry the person being explored, so the Wheel opens on them
  function href(h) { var p = window.FFExplore && FFExplore.person(); return p && h === 'wheel.html' ? h + '?person=' + encodeURIComponent(p) : h; }

  var CSS = ''
    + 'html.ffs-wait body > :not(#ffs):not(script):not(style),html.ffs-wait #ffs .ffs-nav,html.ffs-wait #ffs .ffs-end{opacity:0!important;pointer-events:none}'   // v1.1.10: also the menu words + buttons, which slide while Account, Bigger text and Tell us arrive
    + 'header:has(nav.site-nav):not(#ffs *),.sitebar:not(#ffs *),.fam-phone:not(#ffs *),.ff-sticky-head:has(nav.site-nav){display:none!important}'
    + '#ffs .ff-textsize,#ffs .ff-acct-w,#ffs .ff-acct{position:relative!important;left:auto!important;right:auto!important;top:auto!important;margin:0!important;transform:none!important;order:0!important}'
    + '#ffs .ff-textsize{width:auto!important;min-width:44px;height:44px!important}'
    + '#ffs .ffx-done{color:#fff!important}'
    + '#ffs.ffs-fitting,#ffs.ffs-fitting *{transition:none!important}'
    + '.ffs{--ink:#2a1a2c;--hair:#e4dccf;--paper:#fbf8f2;font:400 15px/1.35 Inter,system-ui,sans-serif;color:var(--ink);background:var(--paper);border-bottom:1px solid var(--hair);position:relative;z-index:1100;flex:none}'
    + '.ffs-skip{position:fixed;left:8px;top:-80px;z-index:2000;display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:999px;background:#2a1a2c;color:#fff!important;font:600 16px Inter,system-ui,sans-serif;text-decoration:none}.ffs-skip:focus{top:8px;outline:3px solid #cad942;outline-offset:2px}'
    // when the row is full: closer words, then Bigger text and Tell us keep only their pictures and Account puts its word under the picture; menu words fold into More after that
    + '@media (min-width:900px){#ffs.ffs-t1 .ffs-row{gap:8px}#ffs.ffs-t1 .ffs-nav{gap:0}#ffs.ffs-t1 .ffs-nav a,#ffs.ffs-t1 .ffs-nav button.ffs-more-b{padding:0 9px}'
    + '#ffs.ffs-t2 .ff-textsize{padding:0 10px!important;font-size:0!important;gap:0!important}#ffs.ffs-t2 .ff-textsize .aa{font-size:16px!important}'
    + '#ffs.ffs-t3 .ff-acct{flex-direction:column!important;gap:0!important;width:auto!important;padding:0 4px!important;border-radius:14px!important}#ffs.ffs-t3 .ff-acct .w{font-size:15px!important;line-height:1!important}#ffs.ffs-t3 .ff-acct svg{width:20px!important;height:20px!important}'
    + '#ffs.ffs-t4 .fffb.dock .fffb-word{display:none!important}#ffs.ffs-t4 .fffb.dock .fffb-open{width:44px!important;padding:0!important;justify-content:center!important}'
    + '#ffs.ffs-t5 .ffs-brand b{font-size:15px;line-height:1.05;-webkit-line-clamp:3;line-clamp:3}}'
    + '.ffs a,.ffs button{color:inherit}.ffs :focus-visible{outline:3px solid var(--ink);outline-offset:2px}'
    + '.ffs-row{display:flex;align-items:center;gap:12px;padding:6px 20px;min-height:56px;box-sizing:border-box}'
    + '.ffs-brand{display:inline-flex;align-items:center;gap:10px;min-height:44px;text-decoration:none;color:var(--ink);min-width:0;flex:0 1 auto;overflow:hidden}'
    + '.ffs-brand img{width:36px;height:36px;flex:none}.ffs-brand .n{display:flex;flex-direction:column;min-width:0}'
    + '#ffs.ffs-nosub .ffs-brand small{display:none}#ffs.ffs-nosub .ffs-brand b{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2}'   // 19 Dec: never show part of a family name (06 F-hd-a)
    + '.ffs-brand b{font:700 17px/1.15 "Playfair Display",Georgia,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ffs-brand small{font:500 15px/1.2 Inter,system-ui,sans-serif;color:#5c5262;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.ffs-nav{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}'
    + '@media (max-width:1180px){#ffs .ff-textsize{padding:0 10px!important;font-size:0!important;gap:0!important}#ffs .ff-textsize .aa{font-size:16px!important}.ffs-nav a,.ffs-nav button.ffs-more-b{padding:0 10px}}'
    + '.ffs-nav a,.ffs-nav button.ffs-more-b{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border-radius:999px;text-decoration:none;font:600 15px Inter,system-ui,sans-serif;border:0;background:none;cursor:pointer;white-space:nowrap}'
    + '.ffs-nav a:hover,.ffs-nav button:hover{background:#f1ebe0}.ffs-nav > a[aria-current="page"],.ffs-nav button.ffs-more-b[data-contains-current]{background:var(--ink);color:#fff!important}'
    + '.ffs-end{display:flex;align-items:center;gap:6px;flex:none}.ffs .ff-acct-w{position:relative}'
    + '.ffs-ctx{display:flex;align-items:center;gap:12px;padding:4px 20px 6px;min-height:48px;box-sizing:border-box;border-top:1px solid #efe8dc}'
    + '.ffs-more{position:relative}.ffs-mpan{position:absolute;right:0;top:calc(100% + 4px);z-index:1300;width:300px;background:#fff;border:1px solid #d8cfc0;border-radius:14px;box-shadow:0 12px 32px rgba(42,26,44,.2);padding:8px;list-style:none;margin:0}'
    + '.ffs-mpan[hidden]{display:none}.ffs-mpan a{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;min-height:52px;padding:4px 12px;border-radius:10px;text-decoration:none;font-weight:600}'
    + '.ffs-mpan a span{font-weight:400;font-size:15px;color:#5c5262}.ffs-mpan a:hover{background:#f6f1e8}.ffs-mpan a[aria-current="page"]{background:#f3ede3;box-shadow:inset 3px 0 var(--ink);font-weight:700;color:var(--ink)!important}'
    + 'html body .ff-add{display:none!important}html body .ff-acct-menu .ffs-acadd{list-style:none;margin:0;padding:0}html body .ff-acct-menu .ffs-acadd a[aria-current="page"]{background:#f3ede3;box-shadow:inset 3px 0 #2a1a2c;font-weight:700}html body .ff-acct-menu .ffs-acadd .pl{flex:none;width:18px;height:18px;margin-left:auto}' // v1.1.8
    + '.ffs-tabs{display:none}.ffs-more-b .gm{display:none}'
    + '.ffs-mpan li.ffs-mx{display:none}.ffs-mpan li.ffs-mx.on{display:block}.ffs-mpan li.ffs-mx.last{border-bottom:1px solid #efe8dc;margin-bottom:4px;padding-bottom:4px}.ffs-mpan li.ffs-tx{border-bottom:1px solid #efe8dc;margin-bottom:4px;padding-bottom:4px}.ffs-nav a.ffs-off{display:none}'
    + '@media (max-width:899px){'
    + ' .ffs-nav{display:none}.ffs-row{padding:4px 12px}.ffs-ctx{padding:2px 12px 4px}'
    + ' .ffs-brand small{display:none}.ffs-brand b,#ffs.ffs-nosub .ffs-brand b{font-size:15px;line-height:1.05;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden}.ffs-brand{flex:1 1 auto}'   // v1.1.15: the whole family name shows on a phone, on up to three short lines, in the same row height
    + ' #ffs .ff-textsize{padding:0 10px!important;font-size:0!important;gap:0!important}#ffs .ff-textsize .aa{font-size:16px!important}'
    + ' #ffs .ffx:not(:has(.ffx-tmp)){flex-wrap:nowrap}#ffs .ffx-chg{flex:none}#ffs .ffx-now{overflow:hidden}#ffs .ffx-view{flex:none;max-width:62%;overflow:hidden;text-overflow:ellipsis}#ffs .ffx-view:not(:empty)::after{margin-left:8px} #ffs .ffx{flex-wrap:wrap;row-gap:0}#ffs .ffx-eyebrow{display:none}#ffs .ffx-now{flex:0 1 auto;min-width:0;max-width:100%}#ffs .ffx-now .t{min-width:0}'
    + ' #ffs .ffx-tmp{order:9;flex:1 0 100%;font-size:15px;padding-bottom:4px}#ffs .ffx-back{white-space:nowrap;margin-left:auto}'
    + '}@media (max-width:639px){#ffs .ffx:has(.ffx-end){flex-wrap:wrap}#ffs .ffx:has(.ffx-end) .ffx-now{flex:0 1 auto;max-width:calc(100% - 110px)}#ffs .ffx-end{flex:1 0 100%;flex-wrap:wrap;justify-content:flex-end;row-gap:0;padding-bottom:2px}' // v1.1.8: a card visitor's Back button gets its own right-aligned line on phones (same on every page of the visit)
    + '}@media (max-width:899px){'
    + ' .ffs-tabs{display:grid;grid-template-columns:repeat(5,1fr);position:fixed;left:0;right:0;bottom:0;z-index:1250;background:#fff;border-top:1px solid #d8cfc0;padding:0 0 env(safe-area-inset-bottom)}'
    + ' .ffs-tabs a,.ffs-tabs button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:60px;border:0;background:none;text-decoration:none;font:600 15px Inter,system-ui,sans-serif;color:var(--ink);cursor:pointer}'
    + ' .ffs-tabs > [aria-current="page"],.ffs-tabs .ffs-more-b[data-contains-current]{background:#f3ede3;box-shadow:inset 0 3px 0 var(--ink)}'
    + ' @media (max-width:360px){html.ff-big .ffs-tabs{zoom:.8}}'   /* Bigger text on the narrowest phones: the five tab labels keep their gaps (06 L-tf-a, 26 Dec) */
    + ' html.ffs-has-tabs body{padding-bottom:var(--ffs-tabh,64px)!important}html.ffs-has-tabs{--ffx-bottom:var(--ffs-tabh,64px)}'
    + ' .ffs-tabs .ffs-mpan a,.ffs-tabs .ffs-mpan button{align-items:flex-start;text-align:left}.ffs-tabs .ffs-mpan{position:fixed;left:8px;right:8px;bottom:calc(var(--ffs-tabh,64px) + 8px);top:auto;width:auto}'
    + '}'
    + '@media (max-width:899px){'
    + ' html.ffs-top .ffs-row{flex-wrap:wrap;row-gap:0}html.ffs-top .ffs-brand{flex:1 1 0}html.ffs-top .ffs-more-b .lb{display:none}html.ffs-top .ffs-more-b .gm{display:inline}'
    + ' html.ffs-top .ffs-nav{display:flex;order:3;flex:1 0 100%;margin:0 -6px;gap:0;justify-content:flex-start;border-top:1px solid #efe8dc;min-width:0}'
    + ' html.ffs-top .ffs-nav a,html.ffs-top .ffs-nav button.ffs-more-b{padding:0 10px;font-size:15px}html.ffs-top .ffs-nav .ffs-more{margin-left:auto}'
    + ' html.ffs-top .ffs-nav .ffs-mpan{width:min(300px,calc(100vw - 16px))}html.ffs-top .ffs-tabs{display:none!important}'
    + '}'
    + '@media print{.ffs-tabs,.ffs-ctx{display:none!important}}'
    // v1.0.1: the old phone branch row (.fam-phone) is hidden like the pills; an archive with no icon link uses /favicon.svg.
    // Also: while a page's own dialog is open (picture viewer, trading card, lightbox, share box), the header
    // drops under it and the phone tabs step aside, so the dialog's Back/Close and tools can be touched.
    + 'html.ffs-modal #ffs{z-index:auto!important}html.ffs-modal .ffs-tabs{display:none!important}html.ffs-modal.ffs-has-tabs body{padding-bottom:0!important}'
    // v1.1.3: the header stays (see the note at the top)
    // v1.1.6: fold away / bring back the phone bar; "Tell us" above the bar
    + '.ffs-show{display:none}.ffs-mpan li.ffs-hide{display:none}'
    + '@media (max-width:899px){'
    + ' html.ffs-has-tabs .ffs-tabs .ffs-mpan li.ffs-hide{display:block;border-top:1px solid #efe8dc;margin-top:4px;padding-top:4px}'
    + ' .ffs-mpan li.ffs-hide button{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;width:100%;min-height:52px;padding:4px 12px;border:0;border-radius:10px;background:none;font:600 15px Inter,system-ui,sans-serif;text-align:left;cursor:pointer;color:var(--ink)}'
    + ' .ffs-mpan li.ffs-hide button span{font-weight:400;font-size:15px;color:#5c5262}.ffs-mpan li.ffs-hide button:hover{background:#f6f1e8}'
    + ' html.ffs-has-tabs.ffs-tabs-off .ffs-tabs{display:none!important}'
    + ' html.ffs-has-tabs.ffs-tabs-off .ffs-show{display:inline-flex;align-items:center;gap:6px;position:fixed;left:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:1250;min-height:48px;padding:0 16px 0 12px;border:0;border-radius:999px;background:var(--ink);color:#fff;font:600 15px Inter,system-ui,sans-serif;box-shadow:0 4px 14px rgba(42,26,44,.25);cursor:pointer}'
    + ' html.ffs-has-tabs.ffs-tabs-off .ffs-show svg{width:22px;height:22px}'
    + ' html.ffs-modal .ffs-show{display:none!important}'
    + ' html.ffs-has-tabs:not(.ffs-modal) .fffb:not(.full):not(.inbar){bottom:calc(var(--ffs-tabh,64px) + 8px)!important}'
    + '}'
    + 'html{scrollbar-gutter:stable}html.ffs-clip{overflow-y:hidden}'
    + '@media (min-width:900px){#ffs{position:sticky;top:0}html{scroll-padding-top:var(--ffs-rowh,0px)}}html.ffs-top #ffs{position:sticky;top:0}html.ffs-top{scroll-padding-top:var(--ffs-rowh,0px)}'
    + 'html.ffs-slim #ffs .ffs-ctx{display:none}html.ffs-slim #ffs{margin-bottom:var(--ffs-ctxh,0px);box-shadow:0 2px 8px rgba(42,26,44,.08)}'
    + '#ffs .ff-acct{flex-direction:row!important;gap:6px!important;width:auto!important;min-width:44px;height:44px!important;padding:0 14px!important;border:1px solid #DDD6C8!important;border-radius:999px!important;background:#fff!important;color:var(--ink)!important;font:600 15px/1 Inter,system-ui,sans-serif!important;white-space:nowrap}'
    + '#ffs .ff-acct svg{width:18px!important;height:18px!important}#ffs .ff-acct:hover{background:#f1ebe0!important}'
    + '#ffs .ff-acct[aria-expanded="true"]{background:var(--ink)!important;border-color:var(--ink)!important;color:#fff!important}'
    + '#ffs .ff-acct .w{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;clip:auto!important;font:inherit!important}'
    // 31 Dec 2026: Halley's pick of 14 Dec, the word Account at every size: under the picture where the one-line button doesn't fit
    + '@media (max-width:1180px){#ffs .ff-acct{flex-direction:column!important;gap:0!important;width:auto!important;padding:0 4px!important;border-radius:14px!important}#ffs .ff-acct .w{font-size:15px!important;line-height:1!important}#ffs .ff-acct svg{width:20px!important;height:20px!important}}'
    // Bigger text shows 12.5 px as 15.6: the word stays whole and leaves the family's name its room
    + '@media (max-width:1180px){html.ff-big #ffs .ff-acct .w{font-size:12.5px!important}}html.ff-big #ffs.ffs-t3 .ff-acct .w{font-size:12.5px!important}'
    + '@media (max-width:480px){#ffs .ffs-row{gap:6px}#ffs .ffs-end{gap:4px}#ffs .ff-acct{padding:0 2px!important}html.ff-big #ffs .ff-textsize{min-width:36px;padding:0 5px!important}}';

  function build() {
    if (document.getElementById('ffs')) return;
    var here = section();
    var hereMore = MORE.filter(function (m) { return m.k === here; })[0] || null;
    var hereAcct = ACCT.filter(function (m) { return m.k === here; })[0] || null;
    var FAMILY = (window.FFExplore ? FFExplore.order() : []); FAMILY = FAMILY.length > 1 ? FAMILY.join(' · ') : '';   // v1.1.20: one shared family is already the title
    css();
    var icon = (document.querySelector('link[rel="icon"][type="image/svg+xml"]') || {}).href || '/favicon.svg'; // an archive without its own icon link uses the Four Frogs icon
    var cur = function (k) { return k === here ? ' aria-current="page"' : ''; };
    function morePanel(id) {
      var mx = id === 'ffs-mpan' ? MAIN.map(function (m) { return '<li class="ffs-mx" data-k="' + m.k + '"><a href="' + esc(href(m.href)) + '"' + cur(m.k) + '>' + esc(m.t) + '</a></li>'; }).join('')
        : MAIN.filter(function (m) { return TABS.indexOf(m) < 0; }).map(function (m) { return '<li class="ffs-tx" data-k="' + m.k + '"><a href="' + esc(m.href) + '"' + cur(m.k) + '>' + esc(m.t) + '<span>The Surprising Find, Explore &amp; Play and Family Mysteries</span></a></li>'; }).join('');
      return '<ul class="ffs-mpan" id="' + id + '" hidden>' + mx + MORE.map(function (m) { return '<li><a href="' + esc(m.href) + '"' + cur(m.k) + '>' + esc(m.t) + '<span>' + esc(m.d) + '</span></a></li>'; }).join('') + (id === 'ffs-mpan2' ? '<li class="ffs-hide"><button type="button" class="ffs-hide-b">Hide this bar<span>A Menu button stays at the bottom to bring it back</span></button></li>' : '') + '</ul>';
    }
    var h = '<div class="ffs-row"><a class="ffs-brand" href="index.html" aria-label="' + esc((SITE.title || 'Family Archive') + ', Home') + '"' + cur('home') + '><img src="' + esc(icon) + '" alt=""><span class="n"><b>' + esc(SITE.title || 'Family Archive') + '</b><small aria-hidden="true">' + esc(FAMILY) + '</small></span></a>'
      + '<nav class="ffs-nav" aria-label="Main">' + MAIN.map(function (m) { return '<a href="' + esc(href(m.href)) + '"' + cur(m.k) + '>' + esc(m.t) + '</a>'; }).join('')
      + '<span class="ffs-more"><button type="button" class="ffs-more-b" aria-expanded="false" aria-controls="ffs-mpan"' + (hereMore ? ' data-contains-current aria-describedby="ffx-view"' : '') + '>' + 'More' + ' <span aria-hidden="true">&#9662;</span></button>' + morePanel('ffs-mpan') + '</span></nav>'
      + '<div class="ffs-end"></div></div><div class="ffs-ctx"></div>'
      + '<nav class="ffs-tabs" aria-label="Main">' + TABS.map(function (m) { return '<a href="' + esc(href(m.href)) + '"' + cur(m.k) + '>' + ic(m.k) + esc(m.s) + '</a>'; }).join('')
      + '<span class="ffs-more" style="display:contents"><button type="button" class="ffs-more-b" aria-expanded="false" aria-controls="ffs-mpan2"' + (hereMore || here === 'finds' ? ' data-contains-current aria-describedby="ffx-view"' : '') + '>' + ic('more') + 'More</button>' + morePanel('ffs-mpan2') + '</span></nav>'
      + '<button type="button" class="ffs-show" aria-label="Show the menu bar">' + ic('more') + 'Menu</button>';
    var el = document.createElement('div'); el.id = 'ffs'; el.className = 'ffs'; el.innerHTML = h;
    document.body.insertBefore(el, document.body.firstChild);
    // 31 Dec 2026 (Council 10): the first Tab stop on every page skips the menu
    var skip = document.createElement('a'); skip.className = 'ffs-skip'; skip.href = '#content'; skip.textContent = 'Skip to content';
    skip.addEventListener('click', function (ev) {
      ev.preventDefault();   // the address stays as it is: several pages keep their place in it
      var m = [].filter.call(document.querySelectorAll('main,[role="main"],#view-timeline'), function (x) { return x.getClientRects().length; })[0]; if (!m) return;
      if (!m.hasAttribute('tabindex')) { m.setAttribute('tabindex', '-1'); m.style.outline = 'none'; }
      m.focus({ preventScroll: true }); if (m.getBoundingClientRect().top < 0 || m.getBoundingClientRect().top > innerHeight - 80) m.scrollIntoView();
    });
    function skipFirst() { if (document.body.firstElementChild !== skip && document.activeElement !== skip) document.body.insertBefore(skip, document.body.firstChild); }
    skipFirst(); document.addEventListener('DOMContentLoaded', skipFirst); addEventListener('load', skipFirst);
    document.documentElement.classList.add(MODE === 'top' ? 'ffs-top' : 'ffs-has-tabs');
    // Page padding follows the tab bar's real height (Bigger text makes it taller), so nothing sits under it.
    var tabs = el.querySelector('.ffs-tabs');
    // the folded bar keeps its space, so nothing on the page moves when it folds or comes back
    function tabH() { var hh = tabs.offsetHeight; if (hh) document.documentElement.style.setProperty('--ffs-tabh', Math.ceil(hh) + 'px'); else if (!document.documentElement.classList.contains('ffs-tabs-off')) document.documentElement.style.removeProperty('--ffs-tabh'); }
    tabH(); if (window.ResizeObserver) new ResizeObserver(tabH).observe(tabs); addEventListener('resize', tabH);
    // v1.1.6: fold the phone bar away (More > Hide this bar) and bring it back (Menu), remembered on this device
    var showB = el.querySelector('.ffs-show');
    function tabsOff(off, focus) {
      document.documentElement.classList.toggle('ffs-tabs-off', off);
      try { if (off) localStorage.setItem('ff-tabs-hidden', '1'); else localStorage.removeItem('ff-tabs-hidden'); } catch (e) {}
      if (focus) { var t = off ? showB : tabs.querySelector('.ffs-more-b'); if (t && t.getClientRects().length) t.focus(); }
    }
    try { if (localStorage.getItem('ff-tabs-hidden') === '1') tabsOff(true, false); } catch (e) {}
    showB.addEventListener('click', function () { tabsOff(false, true); });
    el.addEventListener('click', function (ev) { if (ev.target.closest('.ffs-hide-b')) { closeAll(false); tabsOff(true, true); } });
    if (window.FFExplore) FFExplore.control(el.querySelector('.ffs-ctx'));
    var context = el.querySelector('.ffs-ctx');
    var dropped = [];   // main links that fit() folded into More on this screen
    // v1.1.9: discoveries.html changes its view without a reload (Collection <-> Discoveries), so the current item follows it
    function follow() {
      var now = section(); if (now === here) return;
      here = now; hereMore = MORE.filter(function (m) { return m.k === here; })[0] || null;
      el.querySelectorAll('.ffs-nav > a, .ffs-tabs > a, .ffs-mpan a').forEach(function (a) { a.removeAttribute('aria-current'); });
      // each row counted from its own first word: counted as one list, the phone's tabs were never marked (31 Dec 2026)
      [['.ffs-nav > a', MAIN], ['.ffs-tabs > a', TABS]].forEach(function (row) { el.querySelectorAll(row[0]).forEach(function (a, i) { if (row[1][i] && row[1][i].k === here) a.setAttribute('aria-current', 'page'); }); });
      el.querySelectorAll('.ffs-mpan li[data-k] > a').forEach(function (a) { if (a.parentNode.getAttribute('data-k') === here) a.setAttribute('aria-current', 'page'); });
      var pb = tabs.querySelector('.ffs-more-b'); pb.toggleAttribute('data-contains-current', !!hereMore || here === 'finds');
      fit();
    }
    function phoneTabs() { return tabs.getClientRects().length > 0 && getComputedStyle(tabs).display !== 'none'; }
    function identify() {
      follow();
      var target = context && context.querySelector('#ffx-view');
      var entry = MAIN.concat(MORE, ACCT).find(function (x) { return x.k === here; });
      var years = document.getElementById('years');
      var activeView = new URLSearchParams(location.search).get('view');
      var names = {stories:'Stories',papers:'Newspapers',newspapers:'Newspapers',records:'Family records',photos:'Photos',album:'Photos',all:'Collection',crossings:'Across the ocean',timeline:'Timeline',cards:'Discoveries',map:'Map',numbers:'Graphs and charts'};
      var title = (here === 'calendar' && entry && years && !years.hidden ? entry.t + ' · Year by year' :
        (here === 'finds' || here === 'coll' || page === 'storymap.html') && Object.prototype.hasOwnProperty.call(names,activeView) ? names[activeView] :
        entry ? entry.t : '');
      var tab = ownTitle() || title;
      if (tab && document.title.indexOf(tab + ' · ') !== 0) document.title = tab + ' · ' + (SITE.title || 'Family archive');
      // v1.1.7: shown in the row only where the page is out of sight in More (FQC-027 / 06 F-027-a)
      var show = (hereMore || hereAcct || dropped.indexOf(here) >= 0 || (here === 'finds' && phoneTabs())) ? title : '';
      if (target && target.textContent !== show) target.textContent = show;
    }
    identify();
    var titles = new MutationObserver(identify);
    if (context) titles.observe(context,{childList:true,subtree:true});
    var years = document.getElementById('years');
    // v1.1.10: built before the page body exists, so the Calendar's Year by year switch is looked for once the page is parsed
    function watchYears() { var y = document.getElementById('years'); if (here === 'calendar' && y) titles.observe(y,{attributes:true,attributeFilter:['hidden']}); identify(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchYears); else watchYears();
    window.addEventListener('popstate',identify);
    document.addEventListener('click',function () { setTimeout(identify,0); });
    // Words that don't fit go into More (first Home, since the archive name also goes Home; then Discoveries, Map, Wheel).
    var nav = el.querySelector('.ffs-nav'), DROP = ['home', 'finds', 'coll', 'map', 'wheel'];
    var nameB = el.querySelector('.ffs-brand b');   // v1.1.9 (06 F-cl-b)
    var NAME = SITE.title || 'Family Archive', NAMES = NAME.replace(/^The /, '').replace(/ family$/i, ''), SURN = NAMES.split(/, | & /);
    function fitName() {   // v1.1.19: phones only; the link's label always says the full name
      if (!nameB) return;
      var set = function (t, z) { if (nameB.textContent !== t) nameB.textContent = t; nameB.style.fontSize = z || ''; };
      var logo = el.querySelector('.ffs-brand img'); if (logo) { logo.style.width = logo.style.height = ''; logo.parentNode.style.gap = ''; }
      nameB.style.letterSpacing = ''; set(NAME);
      if (innerWidth > 760 || !nameB.getClientRects().length) return;
      var cut = function () { return nameB.scrollHeight > nameB.clientHeight + 2 || nameB.scrollWidth > nameB.clientWidth + 1; };
      var small = document.documentElement.classList.contains('ff-big') ? '13px' : '';   // Bigger text shows 13 px as 16
      // 31 Dec 2026: the word Account takes some of the name's room, so the logo gives up a little before any surname goes
      if (cut() && logo) { logo.style.width = logo.style.height = '28px'; logo.parentNode.style.gap = '4px'; }
      if (cut()) set(NAMES);
      if (cut() && small) set(NAMES, small);
      for (var n = SURN.length - 1; n > 0 && cut(); n--) set(SURN.slice(0, n).join(', ') + ' & more', small);
      if (cut()) nameB.style.letterSpacing = '-.035em';   // the narrowest phones, one long surname
      // v1.1.20: Bigger text on a 320 px phone, one long surname: the logo gives up a little room, the letters stay the same size
      if (cut() && logo) { logo.style.width = logo.style.height = '26px'; logo.parentNode.style.gap = '4px'; }
    }
    // 29 Dec 2026: "The Hiam family" is under 140 px at its full size, which counted as squeezed and folded the whole menu
    // into More. The name's own one-line width is the limit when it is shorter than that.
    function ownWidth() {
      var c = nameB.style.cssText; nameB.style.cssText = c + ';position:absolute;width:max-content;max-width:none;white-space:nowrap';
      var w = nameB.getBoundingClientRect().width; nameB.style.cssText = c; return w;
    }
    function fit() {
      fitName();
      if (!nav.offsetParent) return;
      var TIGHT = ['ffs-t1', 'ffs-t2', 'ffs-t3', 'ffs-t4', 'ffs-t5'];
      TIGHT.forEach(function (c) { el.classList.remove(c); });
      el.classList.remove('ffs-nosub');   // 19 Dec (06 F-hd-a): the family-lines line shows whole or not at all
      var links = {}; nav.querySelectorAll(':scope > a').forEach(function (a, i) { links[MAIN[i].k] = a; a.classList.remove('ffs-off'); });
      var mxs = el.querySelectorAll('#ffs-mpan li.ffs-mx'); mxs.forEach(function (li) { li.classList.remove('on', 'last'); });
      var row = el.querySelector('.ffs-row'), off = [];
      // v1.1.9: six main words can squeeze the family's name to nothing before the row overflows (06 F-cl-b, 1280 + Bigger text),
      // so a name narrower than 140 px also counts as full and the next word folds into More
      function over() { return MODE === 'top' && innerWidth < 900 ? nav.scrollWidth > nav.clientWidth + 1 : row.scrollWidth > row.clientWidth + 1 || (nameB && nameB.getClientRects().length && nameB.getBoundingClientRect().width < Math.min(140, ownWidth() - 1)); }
      // 31 Dec 2026 (Council 10): Bigger text folded Home and Discoveries away on a computer while the end buttons kept their words
      var sub = el.querySelector('.ffs-brand small');
      var whole = function (e) { return !e || !e.getClientRects().length || e.scrollWidth <= e.clientWidth + 1; };
      var cut = function () { return nameB && nameB.getClientRects().length && (nameB.scrollHeight > nameB.clientHeight + 1 || nameB.scrollWidth > nameB.clientWidth + 1); };
      if (innerWidth >= 900 && (over() || !whole(sub) || !whole(nameB))) {
        el.classList.add('ffs-nosub');
        for (var t = 0; t < TIGHT.length && (over() || cut()); t++) el.classList.add(TIGHT[t]);
      }
      for (var i = 0; i < DROP.length && over(); i++) { links[DROP[i]].classList.add('ffs-off'); off.push(DROP[i]); }
      if (!whole(sub) || !whole(nameB) || (innerWidth >= 900 && cut())) {
        // the name or the lines' names would be cut: the lines' names step aside and the archive's name may take two lines, never cut;
        // if it still doesn't fit in two, more words fold into More
        el.classList.add('ffs-nosub');
        for (; i < DROP.length && (over() || cut()); i++) { links[DROP[i]].classList.add('ffs-off'); off.push(DROP[i]); }
      }
      var shown = []; mxs.forEach(function (li) { if (off.indexOf(li.getAttribute('data-k')) >= 0) { li.classList.add('on'); shown.push(li); } });
      if (shown.length) shown[shown.length - 1].classList.add('last');
      dropped = off;
      var more = nav.querySelector('.ffs-more-b'), inMore = !!hereMore || off.indexOf(here) >= 0;
      more.toggleAttribute('data-contains-current', inMore);
      if (inMore) more.setAttribute('aria-describedby', 'ffx-view'); else more.removeAttribute('aria-describedby');
      identify();
    }
    // 31 Dec 2026: fitting the name changes the name's size, which asked for another fit, without end: on a 320 px phone with Bigger text
    // it flipped between two forms about 50 times a second. Only a change in the room it has asks for a new fit.
    var fitted = '', sizes = function () { var a = el.querySelector('.ffs-brand'); return [el.clientWidth, a ? Math.round(a.getBoundingClientRect().width) : 0].join(); };
    // With Less motion on, every size change lands a moment late (its 0.01 ms transition), so each try measured the one before it and the
    // menu flipped between two layouts (1440 px + Bigger text). Nothing in the bar changes gradually while it is being measured.
    var fitOnce = fit; fit = function () { el.classList.add('ffs-fitting'); fitOnce(); fitted = sizes(); el.classList.remove('ffs-fitting'); };
    fit(); if (window.ResizeObserver) { var fitRO = new ResizeObserver(function () { if (sizes() !== fitted) fit(); }); fitRO.observe(el); if (nameB) fitRO.observe(nameB); }   // v1.1.9: also when the page's own styles squeeze the name (06 F-cl-b)
    addEventListener('resize', fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', fit);   // v1.1.19: Safari says "ready" before the name's typeface has arrived
    var row = el.querySelector('.ffs-row'), ctxEl = el.querySelector('.ffs-ctx'), H = document.documentElement;
    var modalT = 0;
    function modalCheck() {
      modalT = 0;
      var on = [].some.call(document.querySelectorAll('[aria-modal="true"]'), function (d) {
        if (el.contains(d) || d.hidden || !d.getClientRects().length) return false;
        var cs = getComputedStyle(d); return cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0;
      });
      document.documentElement.classList.toggle('ffs-modal', on);
    }
    // v1.1.3: the top row stays at the top of the window; the "You're exploring" line folds away once you scroll
    function stuck() { return getComputedStyle(el).position === 'sticky'; }
    function slim() {
      var s = stuck() && scrollY > 4 && !ctxEl.contains(document.activeElement) && !ctxEl.querySelector('[aria-expanded="true"]');
      if (!H.classList.contains('ffs-slim') && ctxEl.offsetHeight) H.style.setProperty('--ffs-ctxh', Math.round(ctxEl.getBoundingClientRect().height) + 'px');
      H.classList.toggle('ffs-slim', s);
    }
    var slimT = 0; addEventListener('scroll', function () { if (!slimT) slimT = requestAnimationFrame(function () { slimT = 0; slim(); }); }, { passive: true });
    el.addEventListener('focusin', slim); el.addEventListener('click', function () { setTimeout(slim, 0); });
    // the page's own sticky bars go below the row, not under it
    function stickies() {
      var on = stuck(), rh = on ? Math.round(row.getBoundingClientRect().height) : 0;
      H.style.setProperty('--ffs-rowh', rh + 'px');
      [].forEach.call(document.body.querySelectorAll('*'), function (n) {
        if (el.contains(n)) return;
        var cs = getComputedStyle(n); if (cs.position !== 'sticky' || cs.top === 'auto') return;
        for (var p = n.parentElement; p && p !== document.body; p = p.parentElement) { var o = getComputedStyle(p).overflowY; if (o === 'auto' || o === 'scroll' || o === 'hidden') return; }
        if (!n.hasAttribute('data-ffs-top')) n.setAttribute('data-ffs-top', cs.top);
        n.style.top = rh ? 'calc(' + n.getAttribute('data-ffs-top') + ' + ' + rh + 'px)' : '';
      });
      slim();
    }
    // A page that never scrolls (the Wheel, the Map) lets the body's overflow:hidden stand for the window, and then the
    // browser leaves no room for a scrollbar, so with classic (Windows) scrollbars its header sat 15 px wider than on a
    // page that scrolls. Clip on the root instead, so scrollbar-gutter keeps the same room on every page.
    function gutter() {
      H.classList.remove('ffs-clip');
      var hs = getComputedStyle(H).overflowY, bs = getComputedStyle(document.body).overflowY;
      H.classList.toggle('ffs-clip', hs === 'visible' && (bs === 'hidden' || bs === 'clip'));
    }
    var stT = 0; function stSoon() { clearTimeout(stT); stT = setTimeout(function () { gutter(); stickies(); }, 150); }
    gutter();
    stickies(); addEventListener('resize', stSoon); addEventListener('load', stSoon);
    if (window.ResizeObserver) new ResizeObserver(stSoon).observe(row);
    // v1.1.4: keep the Account menu on screen (narrow phone + Bigger text opened it off the left edge)
    function acctFit() {
      var m = el.querySelector('.ff-acct-menu'); if (!m) return;
      m.style.right = ''; m.style.width = '';
      if (m.hidden || !m.getClientRects().length) return;
      var r = m.getBoundingClientRect(), z = r.width / (m.offsetWidth || r.width) || 1, room = H.clientWidth - 16;
      if (r.width > room) { m.style.width = Math.floor(room / z) + 'px'; r = m.getBoundingClientRect(); }
      if (r.left < 8) m.style.right = -Math.ceil((8 - r.left) / z) + 'px';
      r = m.getBoundingClientRect(); if (r.right > H.clientWidth - 8) m.style.right = (parseFloat(m.style.right) || 0) + Math.ceil((r.right - H.clientWidth + 8) / z) + 'px';
    }
    el.addEventListener('click', function (ev) { if (ev.target.closest('.ff-acct')) setTimeout(acctFit, 0); });
    addEventListener('resize', acctFit);
    window.FFShell = { cover: function () { return stuck() ? Math.max(0, Math.round(row.getBoundingClientRect().bottom)) : 0; } };
    function modalSoon() { if (!modalT) modalT = setTimeout(modalCheck, 30); }
    ['click', 'keyup', 'popstate', 'hashchange'].forEach(function (t) { addEventListener(t, modalSoon, true); });
    if (window.MutationObserver) new MutationObserver(modalSoon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'open', 'class', 'style', 'aria-modal'] });
    modalCheck();
    var end = el.querySelector('.ffs-end');
    // v1.1.6: the header owns Bigger text, Add something and Account. Whenever a page script puts one back into the old
    // header (brand.js does at the 900 px line), take it straight back, keeping keyboard focus where it was.
    function move() {
      var a = document.activeElement, moved = false;
      [['.ff-textsize', null], ['.ff-add', '.ff-acct-w'], ['.ff-acct-w', null]].forEach(function (x) {
        var n = document.querySelector('body > :not(#ffs) ' + x[0]) || [].filter.call(document.querySelectorAll(x[0]), function (q) { return !el.contains(q); })[0];
        if (!n) return;
        var before = x[1] && end.querySelector(x[1]);
        if (before) end.insertBefore(n, before); else end.appendChild(n);
        moved = true;
      });
      var add = end.querySelector('.ff-add'), ac = end.querySelector('.ff-acct-w'); if (add && ac && add.nextElementSibling !== ac) end.insertBefore(add, ac);
      // a control that had focus loses it when a page script moves it; give it back
      if (moved && lastF && end.contains(lastF) && (a === document.body || !a)) lastF.focus({ preventScroll: true });
      return !!end.querySelector('.ff-acct-w');
    }
    // v1.1.8: Add something + Add a date at the top of the Account menu, whatever the menu shows (signed in or not).
    // The account script rewrites the menu when the sign-in state is known, so the list is put back each time.
    function acctAdd() {
      var m = document.getElementById('ff-acct-menu'); if (!m || m.querySelector('.ffs-acadd')) return;
      var ul = document.createElement('ul'); ul.className = 'ffs-acadd';
      ul.innerHTML = ACCT.map(function (x) { return '<li><a class="ffa-go" href="' + esc(x.href) + '"' + (x.k === here ? ' aria-current="page"' : '') + '>' + esc(x.t) + '</a></li>'; }).join('')
        + '<li class="ffa-sep" role="presentation"></li>';
      m.insertBefore(ul, m.firstChild);
    }
    acctAdd();
    if (window.MutationObserver) new MutationObserver(acctAdd).observe(document.body, { childList: true, subtree: true });
    var lastF = null;
    end.addEventListener('focusin', function (ev) { lastF = ev.target; });
    end.addEventListener('focusout', function (ev) { if (ev.relatedTarget) lastF = null; });
    if (!move()) { var n = 0, iv = setInterval(function () { if (move() || ++n > 40) clearInterval(iv); }, 100); }
    var mvT = 0;
    if (window.MutationObserver) new MutationObserver(function () {
      if (mvT) return;
      mvT = requestAnimationFrame(function () { mvT = 0; var stray = [].some.call(document.querySelectorAll('.ff-textsize, .ff-add, .ff-acct-w'), function (q) { return !el.contains(q); }); if (stray) move(); });
    }).observe(document.body, { childList: true, subtree: true });
    function closeAll(back) {
      el.querySelectorAll('.ffs-mpan').forEach(function (p) { if (!p.hidden && back) { var b = el.querySelector('[aria-controls="' + p.id + '"]'); if (b) b.focus(); } p.hidden = true; });
      el.querySelectorAll('.ffs-more-b').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    }
    el.addEventListener('click', function (ev) {
      var mb = ev.target.closest('.ffs-more-b'); if (!mb) return;
      var p = document.getElementById(mb.getAttribute('aria-controls')), o = p.hidden; closeAll(); p.hidden = !o; mb.setAttribute('aria-expanded', String(o));
      if (o) { var a = p.querySelector('a'); if (a) a.focus(); }
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeAll(true); });
    document.addEventListener('pointerdown', function (ev) { if (!ev.target.closest('.ffs-more')) closeAll(false); }, true);
  }
  // hotfix 19 Dec: own id; branch-share.js already uses "ffs-css", so the bar's style was skipped and the logo filled the page
  function css() { if (document.getElementById('ffs-shell-css')) return; var st = document.createElement('style'); st.id = 'ffs-shell-css'; st.textContent = CSS; (document.head || document.documentElement).appendChild(st); }
  // v1.1.10: style now, bar as soon as <body> exists (loaded in <head> without defer), so the page never paints without it
  css();
  // v1.1.10: the page under the bar stays out of sight while it is still being put together (its own scripts add rows,
  // toolbars and panels as it loads), then shows once it has loaded and its layout has held still for 250 ms. Never longer than 2.5 s, so a
  // slow or busy page can't stay hidden. Opacity, not visibility, so a page script can still focus things meanwhile.
  var H0 = document.documentElement;
  if (document.readyState === 'loading') {
    H0.classList.add('ffs-wait');
    var shown = false, t0 = Date.now(), last = -1, same = 0;
    var show = function () { if (shown) return; shown = true; H0.classList.remove('ffs-wait'); };
    var sig = function () {
      var out = 0, n = 0, vh = innerHeight;
      (function walk(e, d) {
        for (var c = e.firstElementChild; c && n < 600; c = c.nextElementSibling) {
          if (c.id === 'ffs' || c.tagName === 'SCRIPT' || c.tagName === 'STYLE') continue;
          n++; var r = c.getBoundingClientRect(); if (r.top > vh) continue;
          out = (out * 31 + Math.round(r.top) * 7 + Math.round(r.height)) % 1000000007;
          if (d < 5) walk(c, d + 1);
        }
      })(document.body, 0);
      return out;
    };
    var settle = function () {
      if (shown) return;
      if (Date.now() - t0 > 2500) return show();
      var v = sig(); if (v === last) same++; else { same = 0; last = v; }
      // the Map page's own scripts rebuild its toolbar 600-950 ms after load (setTimeout build/go/place), so it waits for those
      if (same >= 5 && document.readyState === 'complete' && Date.now() - tLoad >= (page === 'storymap.html' ? 1100 : 0)) show(); else setTimeout(settle, 50);
    };
    var tLoad = Infinity; addEventListener('load', function () { tLoad = Date.now(); });
    document.addEventListener('DOMContentLoaded', function () { setTimeout(settle, 0); });
    setTimeout(show, 2500);
  }
  if (document.body) build();
  else if (window.MutationObserver) { var bodyWait = new MutationObserver(function () { if (document.body) { bodyWait.disconnect(); build(); } }); bodyWait.observe(document.documentElement, { childList: true }); }
  else document.addEventListener('DOMContentLoaded', build);
})();
