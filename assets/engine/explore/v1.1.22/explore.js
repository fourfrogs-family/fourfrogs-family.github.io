/* v1.1.22 (25 Dec 2026) = v1.1.21 + Surprise me opens ONE find from the chosen family, line or person on Discoveries (discoveries.html?surprise=1; the archive page picks it and replaces the address, so Back returns here). On a branch-share page it keeps the v1.1.21 behaviour. Founder QC FQC-045.
   Also: Find a person matches every typed word, in any order, against the name and the names a person goes by ("aka"), accents folded.
   v1.1.21 (25 Dec 2026) = v1.1.20 + Surprise me stays inside the chosen family, line or person, and closes the picker (Founder QC, handbook issue 16). nav-shell.js unchanged. */
/* v1.1.19 (22 Dec 2026) = the same code as v1.1.18 (the phone family-name change is in nav-shell.js only). */
/* v1.1.18 (22 Dec 2026) = v1.1.16 + a family line also holds its relatives (the line's "kin" in family-lines-data.js). (v1.1.17 is the phone pass set 3.)
   v1.1.16 (22 Dec 2026) = v1.1.15 (phone pass, brand 187: nav-shell.js) + a ?branch= link that names the same families as the saved choice keeps the saved line or person
   (a reload after picking a line no longer dropped the line; v1.1.13 regression found by Founder QC item 7 tests). */
/* v1.1.14 (21 Dec 2026) = v1.1.13 + the family picker always shows its title, Close (X) and Done; only the list between them scrolls, and the
   panel is measured to end inside the window at every size and with Bigger text (Halley: "done can't hide down there"). nav-shell.js is unchanged. */
/* v1.1.13 (21 Dec 2026) = v1.1.12 + a ?branch=/?branches= link sets the choice before the page's first render (FQC-043/051: paired counts
   were stale on arrival). A saved newspaper article link (?paper=) widens like a photo link: for this page, saying so, with one button back (06 F-ka-a).
   Everything else is v1.1.12. */
/* v1.1.12 (19 Dec 2026) = v1.1.11 + side-view families (window.FF_SIDE.native, see driveBranches): a family can be a page tab plus some of its lines.
v1.1.8 (Halley 19 Dec 2026): Change opens ONE picker (Everyone, Surprise me, families with their lines as tickboxes, one
   person folded last); the row is just the dots, the names and Change. Card controls sit at the row's right end.
   "Who would you like to explore?"  One selection state for the whole archive (engine explore v1.1.0, 14 Dec 2026; v1.0.1 + "Surprise me", a random family, line or person).
   Council navigation review, Halley agreed 14 Dec 2026: "a visitor chooses whose family they want to explore, and the site remembers."

   ONE authoritative state per archive (localStorage "ff-explore:<archive path>"): it follows the visitor across pages and
   never crosses into another archive. Three ways in, then "More ways to choose":
     Everyone  |  a family ("Hiam family")  |  a person, with an explicit relationship scope
     More ways: a smaller family line ("Dailey line"), or Compare family lines (removable chips; "anyone in either"
     or "only where these lines connect").
   Everything reads this state:
     - window.FFLines keeps its old API (branches, lines, active, keep, pids, mount, sync), so every page's own filters
       read this state instead of their own copies;
     - the page's own branch buttons stay in the page, out of sight, as the page's way in: they are pressed to match the
       state, and a change the page makes by itself (a ?branch= link, a Wheel wedge) is read back into the state;
     - the StoryMap's own line row is pressed the same way;
     - "ff-family-change" fires on document after every change.
   Not access control: a branch share link (?share=, branch-share.js) cuts FF_LINES_DATA and FF_PEOPLE before this file
   reads them, so the chooser can only offer what the link shares and "Everyone" means everyone the link shares.
   A direct link to a person, photo or mystery opens that item: if the saved choice would hide it, this page shows
   everyone and says so, with one button back. The saved choice is kept.
   The Wheel's generation depth ("how far back?") is a different question and stays its own control.

   Load in <head>, without defer, after branch-share.js, family-lines-data.js and the archive's explore-people-data.js:
     <script src="explore-people-data.js"></script><script src="/assets/engine/explore/v1.1.2/explore.js"></script>
   Halley picked shell A, Family Home (14 Dec 2026): nav-shell.js shows this with FFExplore.control(where).
*/
(function () {
  'use strict';
  var D = window.FF_LINES_DATA || { branches: [] };
  var BR = {}, ALL = [], LINE = {};
  D.branches.forEach(function (b) { if (b && b.key) { BR[b.key] = b; ALL.push(b.key); } });
  // the archive's own order (branch-share.js has it: "Georgeson, Rosenow, Hiam, Berg"), not the data file's
  if (window.FFShare && FFShare.known && FFShare.known.length) { var ORD = FFShare.known; ALL.sort(function (a, b) { var x = ORD.indexOf(a), y = ORD.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }); }
  ALL.forEach(function (k) { (BR[k].lines || []).forEach(function (x) { LINE[k + '|' + x.key] = x; }); });
  // people a visitor can pick: only those the Wheel names, only in branches this visit may see
  var PEOPLE = (window.FF_PEOPLE || []).filter(function (p) { return p && p.id && p.n && (!p.b || BR[p.b]) && (!window.FFShare || !FFShare.on || (p.b && FFShare.has(p.b))); });
  var PBY = {}, PBA = {};
  PEOPLE.forEach(function (p) { PBY[p.id] = p; if (p.a) PBA[p.a] = p; });

  var path = location.pathname, base = path.slice(0, path.lastIndexOf('/') + 1);
  var page = path.slice(base.length) || 'index.html';
  var KEY = 'ff-explore:' + base;
  var LEGACY = 'ff-family-lines:' + base;   // the Family lines row (engine family-lines.js v1.7.3+, StoryMap) reads this archive's key (v1.1.2, C7 L-fl-1)

  /* ------------------------------------------------------------------ state ------------------------------------------------------------------ */
  // { b: family, l: line "b|L", p: person id, sc: 'up' | 'both', cmp: [families or lines] or null, all: only where they connect }
  function blank() { return { b: '', l: '', p: '', sc: 'up', cmp: null, all: false }; }
  function clean(s) {
    var o = blank(); if (!s || typeof s !== 'object') return o;
    if (Array.isArray(s.cmp)) {
      var c = []; s.cmp.forEach(function (k) { if ((BR[k] || LINE[k]) && c.indexOf(k) < 0) c.push(k); });
      if (c.length) { o.cmp = c; o.all = !!s.all; return o; }
    }
    if (s.p && PBY[s.p]) { o.p = s.p; o.sc = s.sc === 'both' ? 'both' : 'up'; return o; }
    if (BR[s.b]) { o.b = s.b; if (LINE[s.l] && s.l.split('|')[0] === s.b) o.l = s.l; }
    return o;
  }
  // v1.1.5 (15 Dec 2026, C1 Christmas cards): a card address (/hiam, /georgeson, /clint, /assets/entry/ff-entry.js) sets this
  // visit's starting choice in sessionStorage "ff-visit:ff-explore:<archive path>". While it is there the state is read from and
  // saved to that visit copy, so a scan never overwrites the choice the visitor saved earlier; a new tab goes back to it.
  function visit() { try { return sessionStorage.getItem('ff-visit:' + KEY); } catch (e) { return null; } }
  function read() { try { return clean(JSON.parse(visit() || localStorage.getItem(KEY) || 'null')); } catch (e) { return blank(); } }
  var S = read();
  function persist() { try { if (visit()) sessionStorage.setItem('ff-visit:' + KEY, JSON.stringify(S)); else localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} legacy(); }
  function legacy() { try { var v = JSON.stringify({ branches: branches().length ? branches() : ALL.slice(), lines: lineKeys() }); if (visit()) sessionStorage.setItem('ff-visit:' + LEGACY, v); else localStorage.setItem(LEGACY, v); } catch (e) {} }

  /* ------------------------------------------------------------ what it means ------------------------------------------------------------ */
  function bOf(k) { return String(k).split('|')[0]; }
  function inOrder(list) { return ALL.filter(function (k) { return list.indexOf(k) >= 0; }); }
  function branches() {
    if (S.p) return PBY[S.p].b ? [PBY[S.p].b] : [];
    if (S.cmp) { var b = []; S.cmp.forEach(function (k) { if (b.indexOf(bOf(k)) < 0) b.push(bOf(k)); }); b = inOrder(b); return b.length >= ALL.length && !S.cmp.some(function (k) { return LINE[k]; }) ? [] : b; }
    return S.b ? [S.b] : [];
  }
  function lineKeys() {
    if (!S.cmp) return S.l ? [S.l] : [];
    if (!S.cmp.some(function (k) { return LINE[k]; })) return [];
    var out = []; S.cmp.forEach(function (k) { if (LINE[k]) out.push(k); else (BR[k].lines || []).forEach(function (x) { out.push(k + '|' + x.key); }); });
    return out;
  }
  var cache = {};
  function pidsOf(k) {
    if (cache[k]) return cache[k];
    var s = new Set();
    // v1.1.18 (22 Dec 2026, Halley: "Yes yes yes"): a line also holds its relatives ("kin": brothers, sisters and their families,
    // with spouses), each placed under their nearest direct ancestor through verified parent links. family-lines-data.js lists them.
    if (LINE[k]) (LINE[k].pids || []).concat(LINE[k].kin || []).forEach(function (p) { s.add(p); });
    else if (BR[k]) (BR[k].lines || []).forEach(function (x) { (x.pids || []).concat(x.kin || []).forEach(function (p) { s.add(p); }); });
    return (cache[k] = s);
  }
  // a person's scope, from the Wheel's numbering: "up" = them, their parents, grandparents and further back;
  // "both" = that, plus the line down from them to the centre of the archive (their child, grandchild ... on the Wheel)
  function personSet(id, sc) {
    var k = 'P:' + id + ':' + sc; if (cache[k]) return cache[k];
    var me = PBY[id], s = new Set(); if (!me) return s;
    var n = me.a;
    Object.keys(PBA).forEach(function (a) { var m = +a; while (m > n) m = Math.floor(m / 2); if (m === n) s.add(PBA[a].id); });
    if (sc === 'both') { var d = Math.floor(n / 2); while (d >= 1) { if (PBA[d]) s.add(PBA[d].id); s.add('@' + d); d = Math.floor(d / 2); } }
    return (cache[k] = s);
  }
  function pids() {
    if (S.p) return new Set([].slice.call(personSet(S.p, S.sc)).filter(function (x) { return x[0] !== '@'; }));
    var s = new Set(); lineKeys().forEach(function (k) { pidsOf(k).forEach(function (p) { s.add(p); }); }); return s;
  }
  var perPerson = /^(wheel|storymap)/.test(page);   // pages that ask about one person at a time
  function meetMode() { return !!(S.cmp && S.all && S.cmp.length > 1 && !perPerson); }
  // should a record about these people (in branch b) show now?
  function keep(pidList, b) {
    var list = (pidList || []).filter(Boolean);
    if (S.p) { var ps = personSet(S.p, S.sc); return list.some(function (p) { return ps.has(p); }); }
    if (S.cmp) {
      var hit = function (k) { return (!LINE[k] && !!b && b === k) || list.some(function (p) { return pidsOf(k).has(p); }); };   // a record in a picked family counts even when its person is on none of that family's lines (19 Dec, Wunder-only postcard)
      return meetMode() ? S.cmp.every(hit) : S.cmp.some(hit);
    }
    if (S.l) { if (b && BR[b] && b !== bOf(S.l)) return false; return list.some(function (p) { return pidsOf(S.l).has(p); }); }
    if (S.b && b && BR[b]) return b === S.b;
    return true;
  }
  function personBranch(id) { if (PBY[id] && PBY[id].b) return PBY[id].b; for (var i = 0; i < ALL.length; i++) if (pidsOf(ALL[i]).has(id)) return ALL[i]; return ''; }

  /* ------------------------------------------------------------- words ------------------------------------------------------------- */
  function esc(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function fam(k) { return BR[k] ? BR[k].name + ' family' : ''; }
  function itemName(k) { return LINE[k] ? LINE[k].label + ' line' : fam(k); }
  function and(n) { return n.length < 2 ? (n[0] || '') : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; }
  var SCOPE = { up: 'their parents, grandparents and further back', both: 'their parents and grandparents, and their children and grandchildren on the Wheel' };
  function label() {
    if (S.p) return PBY[S.p].n + "'s family";
    if (S.cmp) {
      if (S.cmp.length === 1) return itemName(S.cmp[0]);
      var ln = S.cmp.every(function (k) { return LINE[k]; }), fm = S.cmp.every(function (k) { return BR[k]; });
      return ln || fm ? and(S.cmp.map(function (k) { return LINE[k] ? LINE[k].label : BR[k].name; })) + (ln ? ' lines' : ' families') : and(S.cmp.map(itemName));
    }
    if (S.l) return LINE[S.l].label + ' line, ' + fam(bOf(S.l));
    if (S.b && ALL.length > 1) return fam(S.b);   // v1.1.20: with one family, that family is everyone
    return 'Everyone in the family';   // v1.1.20: the header names the families on a share link, so this reads the same everywhere
  }
  function sentence() {
    if (S.p) return 'Showing ' + PBY[S.p].n + ' and ' + SCOPE[S.sc] + '.';
    if (S.cmp) return S.cmp.length === 1 ? 'Showing the ' + itemName(S.cmp[0]) + '.' : (meetMode() ? 'Showing only where the ' + and(S.cmp.map(itemName)) + ' connect.' : 'Showing anyone in the ' + and(S.cmp.map(itemName)) + '.');
    if (S.l) return 'Showing the ' + LINE[S.l].label + ' line of the ' + fam(bOf(S.l)) + '.';
    if (S.b) return 'Showing the ' + fam(S.b) + '.';
    return 'Showing ' + label().toLowerCase() + '.';
  }
  function colourOf(k) { return LINE[k] ? LINE[k].color : BR[k] ? BR[k].color : '#2a1a2c'; }
  function items() { return S.p ? (PBY[S.p].b ? [PBY[S.p].b] : []) : S.cmp ? S.cmp : S.l ? [S.l] : S.b ? [S.b] : []; }

  /* ------------------------------------------------------- the page's own controls ------------------------------------------------------- */
  var NATIVE = '#pills, #branch-pills, header [aria-label="Grandparent Branches"], .sitebar > .fam';
  function nativeBox() { return document.querySelector(NATIVE); }
  function btnKey(el) {
    var k = el.getAttribute('data-b'); if (k == null) k = el.getAttribute('data-branch');
    if (k != null) { k = String(k).toLowerCase(); return k === 'all' ? '' : k; }
    if (el.id === 'all-branches-tab') return '';
    var t = (el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (/^all\b/.test(t)) return '';
    for (var i = 0; i < ALL.length; i++) if (t.indexOf(BR[ALL[i]].name.toLowerCase()) === 0) return ALL[i];
    return null;
  }
  function nativeBtns() { var box = nativeBox(); if (!box) return []; return [].slice.call(box.querySelectorAll('button, [role="tab"]')).filter(function (el) { return btnKey(el) !== null; }); }
  function isOn(el) {
    var a = el.getAttribute('aria-pressed') || el.getAttribute('aria-selected');
    if (a === 'true') return true; if (a === 'false') return false;
    return el.classList.contains('on') || el.classList.contains('active') || el.classList.contains('is-active');
  }
  function nativeState() {
    var b = nativeBtns(); if (!b.length) return null;
    var on = []; b.forEach(function (el) { var k = btnKey(el); if (k && isOn(el) && on.indexOf(k) < 0) on.push(k); });
    on = inOrder(on); return on.length >= ALL.length ? [] : on;
  }
  function same(a, b) { return a.length === b.length && a.every(function (x) { return b.indexOf(x) >= 0; }); }
  function press(k) { var el = nativeBtns().filter(function (x) { return btnKey(x) === k; })[0]; if (el) el.click(); return !!el; }
  var busy = 0;
  // Add what is missing, wait for the page to redraw, then take off what is extra. Some pages redraw their buttons a
  // moment later (the StoryMap), so the buttons are read again only after a pause, never straight after a press.
  // Only if the page still disagrees does it go through "All" first.
  var driving = 0;
  // v1.1.12 (Halley 19 Dec 2026, side views such as ?share=hiam,berg: Hiam, Wunder, Berg and Zbytovsky are four families):
  // a family that the page shows as one of its tabs plus some of that tab's lines. The archive's side-view script sets
  // window.FF_SIDE.native = { family: { tab: 'hiam', lines: ['hiam|WunderGroup'] } } before this file runs; with no such
  // map nothing here changes. The page's tab is driven for the family, and the Family lines row (StoryMap) for its lines.
  // only for a family the page has no button of its own for (a page with a Wunder tab keeps pressing that tab)
  function sideMap() {
    var m = window.FF_SIDE && FF_SIDE.native; if (!m) return null;
    var have = {}; nativeBtns().forEach(function (el) { have[btnKey(el)] = 1; });
    var o = null; Object.keys(m).forEach(function (k) { if (!have[k] && m[k] && have[m[k].tab]) { o = o || {}; o[k] = m[k]; } });
    if (!o) return null;
    Object.keys(m).forEach(function (k) { if (!o[k] && m[k] && Object.keys(o).some(function (x) { return o[x].tab === m[k].tab; })) o[k] = m[k]; });   // its tab-mate too, so "both on" means the whole tab
    return o;
  }
  function nativeWant(w) {
    var m = sideMap(); if (!m) return w;
    var o = []; w.forEach(function (k) { var t = m[k] ? m[k].tab : k; if (o.indexOf(t) < 0) o.push(t); }); return o;
  }
  function sideLines() {
    var m = sideMap(); if (!m || S.p || S.l) return null;
    var ks = S.cmp ? S.cmp : S.b ? [S.b] : []; if (!ks.length || !ks.every(function (k) { return m[k]; })) return null;
    var tabs = {}, out = []; ks.forEach(function (k) { (tabs[m[k].tab] = tabs[m[k].tab] || []).push(k); });
    Object.keys(tabs).forEach(function (t) {
      var all = Object.keys(m).filter(function (k) { return m[k].tab === t; }); if (tabs[t].length >= all.length) return;   // the whole tab
      tabs[t].forEach(function (k) { (m[k].lines || []).forEach(function (l) { if (out.indexOf(l) < 0) out.push(l); }); });
    });
    return out;
  }
  function driveBranches(want, done) {
    want = nativeWant(want);
    var now = nativeState(); if (now === null || same(now, want)) { if (done) done(); return; }
    busy++; driving++;
    var step = 0, finish = function () { setTimeout(function () { busy--; driving--; if (done) done(); }, 60); };
    function next() {
      var n = nativeState() || [];
      if (same(n, want) || step > 3) return finish();
      step++;
      if (!want.length) press('');
      else if (step === 1) { var add = want.filter(function (k) { return n.indexOf(k) < 0; }); add.length ? press(add[0]) : press(n.filter(function (k) { return want.indexOf(k) < 0; })[0]); }
      else if (step === 2) { var extra = n.filter(function (k) { return want.indexOf(k) < 0; }), miss = want.filter(function (k) { return n.indexOf(k) < 0; }); if (miss.length) press(miss[0]); else if (extra.length) press(extra[0]); }
      else { press(''); }
      setTimeout(next, 220);
    }
    next();
  }
  function driveStoryLines() {
    var row = document.getElementById('ff-lines'); if (!row || !document.getElementById('famlines-js')) return;
    var chips = [].slice.call(row.querySelectorAll('.fl-chip[data-k]')).filter(function (c) { return c.getAttribute('data-k'); });
    if (!chips.length) return;
    var avail = chips.map(function (c) { return c.getAttribute('data-k'); });
    var on = chips.filter(function (c) { return c.getAttribute('aria-pressed') === 'true'; }).map(function (c) { return c.getAttribute('data-k'); });
    var want = (sideLines() || lineKeys()).filter(function (k) { return avail.indexOf(k) >= 0; });
    if (same(on, want)) return;
    busy++;
    try {
      var clr = row.querySelector('.fl-clear'); if (clr && on.length) clr.click();
      want.forEach(function (k) { var c = [].slice.call(document.querySelectorAll('#ff-lines .fl-chip')).filter(function (x) { return x.getAttribute('data-k') === k; })[0]; if (c && c.getAttribute('aria-pressed') !== 'true') c.click(); });
    } finally { busy--; }
  }
  var cfg = null;
  var seq = 0;
  function applyToPage() {
    if (temp) return;
    var my = ++seq;
    driveBranches(branches(), function () {
      if (my !== seq) return;   // a newer choice is on its way
      driveStoryLines();
      if (cfg && typeof cfg.onChange === 'function') { busy++; try { cfg.onChange(); } catch (e) {} finally { busy--; } }
      try { document.dispatchEvent(new CustomEvent('ff-family-change', { detail: { branches: branches(), lines: lineKeys(), person: S.p, meet: meetMode() } })); } catch (e) {}
    });
  }
  // The page's branch changed. If the visitor just did it (a Wheel wedge, a map branch card, a link), it becomes the
  // choice. If the page did it by itself (starting up with its own default), the page is put back in line.
  var lastUser = 0;
  ['click', 'keydown'].forEach(function (t) { document.addEventListener(t, function (ev) { if (ev.isTrusted && !(host && host.contains(ev.target))) lastUser = Date.now(); }, true); });
  function adopt() {
    if (busy || driving || !ready || temp) return;
    var n = nativeState(); if (n === null || same(n, nativeWant(branches()))) return;
    if (Date.now() - lastUser > 1500) { applyToPage(); return; }
    if (!n.length) S = blank();
    else if (n.length === 1) { var l = S.l && bOf(S.l) === n[0] ? S.l : ''; S = blank(); S.b = n[0]; S.l = l; }
    else { S = blank(); S.cmp = n.slice(); }
    persist(); paint(); say(sentence());
  }

  /* ------------------------------------------------------------- the chooser ------------------------------------------------------------- */
  var CSS = ''
    + '[data-ffx-native]{display:none!important}#ff-lines{display:none!important}'
    + '.ffx{position:relative;display:flex;align-items:center;flex-wrap:wrap;gap:4px 10px;min-width:0;font:400 15px/1.35 Inter,system-ui,sans-serif;color:#2a1a2c}'
    + '.ffx-eyebrow{font:700 12px/1 Inter,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#5c5262}'
    /* v1.1.7 (FQC-027): the exact page name, inline at the start of this row, only on pages reached through More */
    + '.ffx-view{font:700 15px/1.2 Inter,system-ui,sans-serif;color:var(--ink,#2a1a2c);white-space:nowrap;flex:none}.ffx-view:empty{display:none}.ffx-view:not(:empty)::after{content:"\\00b7";margin-left:12px;font-weight:400;color:#8a7f8d}'
    + '.ffx-now{display:inline-flex;align-items:center;gap:8px;font-weight:700;min-width:0}.ffx-now .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.ffx-dots{display:inline-flex;gap:3px;flex:none}.ffx-dot{width:10px;height:10px;border-radius:50%;display:inline-block;flex:none;box-shadow:0 0 0 1px rgba(42,26,44,.25)}'
    + '.ffx-chg,.ffx-back{display:inline-flex;align-items:center;min-height:44px;min-width:44px;padding:0 6px;border:0;background:none;color:#2a1a2c;font:600 15px Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:.25em;cursor:pointer}'
    + '.ffx-tmp{font-size:14px;color:#4a4250}'
    /* v1.1.8 (Halley 19 Dec): card controls at the row's right end, "Sign in" last, under the Account pill */
    + '.ffx{flex:1 1 auto}.ffx-end{display:inline-flex;align-items:center;gap:8px;margin-left:auto;flex:none}.ffx .ffx-end .ffx-card{margin-left:0}'
    + '.ffx-top{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px}.ffx-top .ffx-surp{width:auto;flex:1 1 180px;margin:0}'
    + '.ffx-every{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 14px;border:1px solid #d8cfc0;border-radius:10px;background:#fff;color:#2a1a2c;font:600 15px Inter,system-ui,sans-serif;cursor:pointer;flex:1 1 140px}'
    + '.ffx-every[aria-pressed="true"]{background:#f3ede3;border-color:#2a1a2c}'
    + '.ffx-pers{margin-top:8px;border-top:1px solid #ece5d9;padding-top:4px}.ffx-pers summary{display:flex;align-items:center;min-height:44px;cursor:pointer;font-weight:600}'
    + '.ffx-pan{position:absolute;z-index:1300;top:calc(100% + 4px);left:0;width:min(420px,calc(100vw - 16px));max-height:min(var(--ffx-room,60vh),680px);overflow:hidden;box-sizing:border-box;display:flex;flex-direction:column;background:#fff;border:1px solid #d8cfc0;border-radius:14px;box-shadow:0 12px 32px rgba(42,26,44,.2);text-align:left;font-size:15px}'
    + '.ffx-pan[hidden]{display:none}'
    // v1.1.14 (Halley, 21 Dec 2026: "'done' can't hide down there"): the title + Close row and the Done row always show; only the list between them scrolls
    + '.ffx-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:4px 6px 4px 16px;border-bottom:1px solid #ece5d9}'
    + '.ffx-x{flex:none;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:0;border-radius:50%;background:none;color:#2a1a2c;cursor:pointer}.ffx-x:hover{background:#f3ede3}'
    + '.ffx-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 16px}'
    + '.ffx-probe{position:fixed;top:0;bottom:var(--ffx-bottom,0px);left:0;width:0;visibility:hidden;pointer-events:none}'
    + '.ffx-pan h2{margin:0;font:700 18px/1.3 Inter,system-ui,sans-serif;color:#2a1a2c;letter-spacing:0;text-transform:none}'
    + '.ffx-pan h3{margin:12px 0 6px;font:700 15px/1.3 Inter,system-ui,sans-serif;color:#2a1a2c;letter-spacing:0;text-transform:none}'
    + '.ffx-pan p{margin:0 0 8px;color:#4a4250}'
    + '.ffx-opts{display:flex;flex-direction:column;gap:2px;margin:0 0 8px}'
    + '.ffx-opt{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 10px;border-radius:10px;cursor:pointer;font-weight:500}'
    + '.ffx-opt:hover{background:#f6f1e8}.ffx-opt input{width:20px;height:20px;margin:0;flex:none;accent-color:#2a1a2c}.ffx-opt.on{background:#f3ede3;font-weight:600}'
    + '.ffx-opt .sub{display:block;font-weight:400;font-size:14px;color:#5c5262}'
    + '.ffx-ind{margin-left:30px}.ffx-in{cursor:default}.ffx-in input,.ffx-in .ffx-dot{opacity:.6;cursor:default}'
    + '.ffx-find{width:100%;box-sizing:border-box;min-height:44px;padding:0 12px;border:1px solid #bfb4a3;border-radius:10px;font:inherit;color:inherit;background:#fbf8f2}'
    + '.ffx-res{list-style:none;margin:6px 0 8px;padding:0}.ffx-res button{display:flex;width:100%;justify-content:space-between;gap:10px;align-items:center;min-height:44px;padding:0 10px;border:0;border-radius:10px;background:none;font:500 15px Inter,system-ui,sans-serif;color:#2a1a2c;text-align:left;cursor:pointer}'
    + '.ffx-res button:hover{background:#f6f1e8}.ffx-res .y{color:#5c5262;font-size:14px;white-space:nowrap}'
    + '.ffx-link{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;border:0;background:none;color:#2a1a2c;font:600 15px Inter,system-ui,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:.25em}'
    + '.ffx-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;border-top:1px solid #ece5d9;padding:8px 16px;flex:none}'
    + '.ffx-done{min-height:44px;padding:0 20px;border-radius:999px;border:1px solid #2a1a2c;background:#2a1a2c;color:#fff;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}'
    + '.ffx-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 10px;padding:0;list-style:none}'
    + '.ffx-chip{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 6px 0 12px;border:1px solid #d8cfc0;border-radius:999px;background:#fff;font:600 14px Inter,system-ui,sans-serif;color:#2a1a2c;cursor:pointer}'
    + '.ffx-chip .x{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:#f3ede3;font-size:17px}'
    + '.ffx-surp{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;margin:0 0 8px;padding:6px 12px;box-sizing:border-box;border:1px dashed #8a7f8c;border-radius:10px;background:#fbf8f2;color:#2a1a2c;font:600 15px/1.3 Inter,system-ui,sans-serif;text-align:left;cursor:pointer}'
    + '.ffx-surp:hover{background:#f3ede3}.ffx-surp .ic{flex:none;width:20px;text-align:center;font-size:17px}.ffx-surp .sub{display:block;font-weight:400;font-size:14px;color:#5c5262}'
    + '.ffx-note{background:#f8f5ee;border-radius:10px;padding:8px 10px;font-size:14px}'
    + '.ffx .ffx-card{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;margin:0;border:1.5px solid #351f38;border-radius:999px;background:#351f38;color:#fff;margin-left:4px;font:600 14px Inter,system-ui,sans-serif;cursor:pointer;white-space:nowrap}'
    + '.ffx .ffx-card:hover{text-decoration:underline}.ffx .ffx-si{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;color:#2a1a2c;font:600 14px Inter,system-ui,sans-serif;white-space:nowrap}'
    + '@media (max-width:360px){.ffx .ffx-si{padding:0 2px}}'   // v1.1.8: on phones Sign in shares the Back button's own line
    + '.ffx-sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}'
    + '.ffx :focus-visible{outline:3px solid #2a1a2c;outline-offset:2px}'
    + '@media (max-width:700px),(max-height:520px){.ffx-pan{position:fixed;left:8px;right:8px;top:8px;bottom:calc(8px + var(--ffx-bottom,0px));margin-top:auto;width:auto;height:auto;max-height:640px}}';

  // v1.1.5 Christmas cards (C1 brief, 15 Dec 2026): after a card address opened this archive in this tab (ff-entry.js left
  // sessionStorage "ff-entry:<archive path>"), the row keeps ONE extra control beside Change: "Show all four branches" while the
  // card's families show, "Back to <card's families>" otherwise. Signed out, a quiet "Sign in" comes back to the card's view.
  // It only changes the view (RC03); nothing appears for anyone who did not arrive from a card.
  var CARD = (function () {
    var e = null; try { e = JSON.parse(sessionStorage.getItem('ff-entry:' + base) || 'null'); } catch (x) { e = null; }
    if (!e || !Array.isArray(e.focus)) return null;
    var f = e.focus.filter(function (k) { return BR[k]; }); if (!f.length || f.length >= ALL.length) return null;
    var route = /^\/(hiam|georgeson|georgeson-rosenow|clint|berg|rosenow|harris|ledford|gibson|lunsford)\/(#[a-z]+)?$/.test(e.route || '') ? e.route : '';
    var signedIn = false; try { signedIn = !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (x) {}
    return { s: clean(f.length > 1 ? { cmp: f, all: false } : { b: f[0] }), route: route, signIn: !signedIn && !!route };
  })();
  var NUM = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six' }[ALL.length] || String(ALL.length);
  function onCard() { return !!CARD && JSON.stringify(clean(S)) === JSON.stringify(CARD.s); }
  function cardLabel() { var k = S; S = CARD.s; var l = label(); S = k; return l.replace(/ famil(y|ies)$/, ''); }
  function cardHtml() {
    if (!CARD || temp) return '';
    return '<span class="ffx-end"><button type="button" class="ffx-card">' + (onCard() ? 'Show all ' + NUM + ' branches' : 'Back to ' + esc(cardLabel())) + '</button>'
      + (CARD.signIn ? '<a class="ffx-si" href="/sign-in/?next=' + encodeURIComponent(CARD.route) + '">Sign in</a>' : '') + '</span>';
  }
  var host = null, pan = null, live = null, view = 'main', moreOpen = false, temp = false, tempWhat = '', ready = false, savedLabel = '';
  function dots(list) { return list.length ? '<span class="ffx-dots" aria-hidden="true">' + list.slice(0, 4).map(function (k) { return '<i class="ffx-dot" style="background:' + colourOf(k) + '"></i>'; }).join('') + '</span>' : ''; }
  function say(t) { if (live) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); } }
  function paint() {
    if (!host) return;
    var h = '<span class="ffx-view" id="ffx-view"></span>'
      + '<span class="ffx-now">' + dots(items()) + '<span class="t">' + esc(temp ? 'Everyone' : label()) + '</span></span>';
    if (temp) h += '<span class="ffx-tmp">so the ' + esc(tempWhat) + ' you opened is in view.</span><button type="button" class="ffx-back">Back to ' + esc(savedLabel) + '</button>';
    else h += '<button type="button" class="ffx-chg" aria-haspopup="true" aria-expanded="' + (pan && !pan.hidden) + '" aria-controls="ffx-pan" aria-label="Change who you’re exploring. Now: ' + esc(label()) + '">Change</button>';
    h += cardHtml();
    var bar = host.querySelector('.ffx-bar'); bar.innerHTML = h;
    if (pan && !pan.hidden) panel();
  }
  function opt(type, name, value, checked, text, colour, sub, cls) {
    return '<label class="ffx-opt' + (checked ? ' on' : '') + (cls ? ' ' + cls : '') + '"><input type="' + type + '" name="' + name + '" value="' + esc(value) + '"' + (checked ? ' checked' : '') + '>'
      + (colour ? '<i class="ffx-dot" style="background:' + colour + '" aria-hidden="true"></i>' : '') + '<span>' + esc(text) + (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</span></label>';
  }
  var way = '';   // which of the three ways is open in the panel: '', 'family', 'person'
  var findText = '';
  // v1.1.8 (Halley 19 Dec: "the compare families UX should be the whole thing"): ONE picker. Families, each with its lines, as
  // tickboxes; ticking several is the normal way to choose. One tick reads as that family or line; none = Everyone. Everyone and
  // Surprise me sit at the top; one person (with relatives) is the last, folded section.
  // v1.1.20 (Halley 23 Dec 2026): a one-family share link has no family tick (it would only repeat Everyone), just that family's lines
  var ONE = ALL.length === 1;
  function ticked() { var c = S.p ? [] : S.cmp ? S.cmp.slice() : S.l ? [S.l] : S.b ? [S.b] : []; return ONE ? c.filter(function (k) { return LINE[k]; }) : c; }
  function fromTicks(c) {
    var n = blank();
    if (c.length === 1) { n.b = bOf(c[0]); if (LINE[c[0]]) n.l = c[0]; }
    else if (c.length > 1) { n.cmp = c; n.all = S.all; }
    return n;
  }
  function panel() {
    var h = '', c = ticked(), every = !S.p && !c.length;
    h += '<div class="ffx-head"><h2 id="ffx-ch" tabindex="-1">' + (ONE ? 'Family lines' : 'Families and lines') + '</h2><button type="button" class="ffx-x" data-act="close" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div><div class="ffx-body">';
    h += '<div class="ffx-top"><button type="button" class="ffx-every" data-act="everyone" aria-pressed="' + every + '">Everyone</button>';
    if (pool().length > 1) h += '<button type="button" class="ffx-surp" data-act="surprise"><span class="ic" aria-hidden="true">&#10022;</span><span>Surprise me</span></button>';
    h += '</div>';
    if (ALL.length > 1 || ALL.some(function (k) { return (BR[k].lines || []).length > 1; })) {
      h += '<p id="ffx-th">' + (ONE ? 'Tick one or more lines.' : 'Tick one or more families or lines.') + '</p>';
      ALL.forEach(function (k) {
        h += '<div role="group" aria-label="' + esc(fam(k)) + '">' + (ONE ? '' : opt('checkbox', 'ffx-c', k, c.indexOf(k) >= 0, 'All of the ' + fam(k), BR[k].color));
        // v1.1.8: a family's lines stay in place when the whole family is ticked (shown ticked and greyed), so nothing below moves
        var whole = c.indexOf(k) >= 0;
        if ((BR[k].lines || []).length > 1) BR[k].lines.forEach(function (x) { var lk = k + '|' + x.key; h += opt('checkbox', 'ffx-c', lk, whole || c.indexOf(lk) >= 0, x.label + ' line', x.color, '', (ONE ? '' : 'ffx-ind') + (whole ? ' ffx-in' : '')).replace(whole ? '<input ' : '\u0000', '<input disabled '); });
        h += '</div>';
      });
      // v1.1.8: the mode choice sits under the list, so ticking a second box never moves the boxes
      if (c.length > 1) {
        h += '<div class="ffx-opts" role="radiogroup" aria-label="Which results">' + opt('radio', 'ffx-mode', 'any', !S.all, 'Anyone in any of these', '') + opt('radio', 'ffx-mode', 'all', !!S.all, 'Only where these connect', '', 'For example a marriage between them') + '</div>';
        if (S.all && perPerson) h += '<p class="ffx-note">This page shows one person at a time, so here it shows anyone in these.</p>';
      }
    }
    if (PEOPLE.length) {
      var me = S.p && PBY[S.p];
      h += '<details class="ffx-pers"' + (S.p || way === 'person' ? ' open' : '') + '><summary data-act="pers">Or one person and their relatives</summary>';
      if (me) h += '<p><strong>' + esc(me.n) + '</strong>' + (me.y ? ' (' + esc(me.y) + ')' : '') + ' <button type="button" class="ffx-link" data-act="other">Choose someone else</button></p>';
      else {
        h += '<label class="ffx-sr" for="ffx-find">Find a person by name</label><input id="ffx-find" class="ffx-find" type="search" autocomplete="off" placeholder="Type a name" value="' + esc(findText) + '">';
        // v1.1.22: every typed word, in any order, against the name and any name the person goes by (FF_PEOPLE "aka"); the list shows n
        var q = fold(findText).trim(), words = q ? q.split(/\s+/) : [], list = q ? PEOPLE.filter(function (p) { var hay = fold(p.n + ' ' + [].concat(p.aka || []).join(' ')); return words.every(function (w) { return hay.indexOf(w) >= 0; }); }).slice(0, 8) : [];
        h += '<ul class="ffx-res" aria-label="People found">' + list.map(function (p) { return '<li><button type="button" data-pid="' + esc(p.id) + '"><span>' + esc(p.n) + '</span><span class="y">' + esc(p.y || '') + '</span></button></li>'; }).join('') + '</ul>';
        if (q && !list.length) h += '<p role="status">No one by that name is in this archive yet.</p>';
      }
      h += '<div class="ffx-opts" role="radiogroup" aria-label="Show which relatives">'
        + opt('radio', 'ffx-sc', 'up', S.sc !== 'both', 'Them and the people before them', '', 'Parents, grandparents and further back')
        + opt('radio', 'ffx-sc', 'both', S.sc === 'both', 'Before them and after them', '', 'Also their children and grandchildren on the Wheel') + '</div>'
        + '<p class="ffx-note">Brothers, sisters and cousins are not included yet.</p></details>';
    }
    h += '</div><div class="ffx-foot"><span></span><button type="button" class="ffx-done" data-act="done">Done</button></div>';
    var a = document.activeElement, fk = a && pan.contains(a) ? keyOf(a) : null;
    var op = pan.querySelector('details.ffx-pers'); if (op && op.open) way = 'person';
    var was = pan.querySelector('.ffx-body'), top = was ? was.scrollTop : 0;
    pan.innerHTML = h;
    pan.querySelector('.ffx-body').scrollTop = top;   // the list stays where it was when a tick redraws it
    if (fk) { var el = pan.querySelector(fk); if (el) { el.focus({ preventScroll: true }); if (el.id === 'ffx-find') { try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) {} } } }
  }
  function keyOf(el) {
    if (el.id === 'ffx-find') return '#ffx-find';
    if (el.matches('input')) return 'input[name="' + el.name + '"][value="' + String(el.value).replace(/"/g, '') + '"]';
    if (el.dataset && el.dataset.act) return '[data-act="' + el.dataset.act + '"]';
    return null;
  }
  // Everything "Surprise me" can pick: the families and lines on show (a share link has already cut these), and the people
  // the Wheel can centre on (FF_PEOPLE has no private people; a person needs a known family and a Wheel place).
  // v1.1.21 (Founder QC, handbook issue 16): with a family, line or person chosen, Surprise me stays inside that choice: a chosen
  // family offers its lines and its people, a chosen line its own people, a chosen person the rest of their family. Everyone = everything.
  function pool() {
    var out = [], cur = clean(S), fams = null, inLine = null;
    if (cur.p) { var me = PBY[cur.p]; if (me && me.b && BR[me.b]) fams = [me.b]; }
    else if (cur.cmp && cur.cmp.length) { fams = []; cur.cmp.forEach(function (k) { var b = bOf(k); if (BR[b] && fams.indexOf(b) < 0) fams.push(b); }); if (cur.cmp.every(function (k) { return LINE[k]; })) { inLine = new Set(); cur.cmp.forEach(function (k) { pidsOf(k).forEach(function (x) { inLine.add(x); }); }); } }
    else if (cur.l && LINE[cur.l]) { fams = [bOf(cur.l)]; inLine = pidsOf(cur.l); }
    else if (cur.b && BR[cur.b]) fams = [cur.b];
    var keep = fams ? fams : ALL;
    if (!fams && ALL.length > 1) ALL.forEach(function (k) { out.push({ b: k }); });
    if (!inLine) keep.forEach(function (k) { if ((BR[k].lines || []).length > 1) BR[k].lines.forEach(function (x) { out.push({ b: k, l: k + '|' + x.key }); }); });
    PEOPLE.forEach(function (p) { if (p.b && p.a && BR[p.b] && keep.indexOf(p.b) >= 0 && (!inLine || inLine.has(p.id))) out.push({ p: p.id }); });
    return out;
  }
  // v1.1.22 (FQC-045): the chosen family, line or person stays as it is; Discoveries opens one find inside it
  function fold(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function toSurprise() {
    var q0 = new URLSearchParams(location.search), q = new URLSearchParams();
    ['share', 'branch'].forEach(function (k) { if (q0.get(k)) q.set(k, q0.get(k)); });
    q.set('surprise', '1');
    location.href = 'discoveries.html?' + q;
  }
  function surprise() {
    var all = pool(), kinds = {};
    all.forEach(function (o) { var t = o.p ? 'p' : o.l ? 'l' : 'b'; (kinds[t] = kinds[t] || []).push(o); });
    var cur = clean(S), names = Object.keys(kinds), pick = null;
    for (var i = 0; i < 12 && names.length; i++) {   // one kind at random, then one of that kind, never what is already chosen
      var list = kinds[names[Math.floor(Math.random() * names.length)]], o = list[Math.floor(Math.random() * list.length)];
      if ((o.p || '') !== cur.p || (o.l || '') !== cur.l || (o.p ? '' : o.b || '') !== (cur.p ? '' : cur.b) || cur.cmp) { pick = o; break; }
    }
    if (!pick) return false;
    var n = blank();
    if (pick.p) { n.p = pick.p; n.sc = S.sc || 'up'; way = 'person'; } else { n.b = pick.b; n.l = pick.l || ''; way = 'family'; moreOpen = !!pick.l; }
    findText = ''; view = 'main';
    S = clean(n); var msg = 'Surprise: ' + sentence();
    change(n, msg); return true;
  }
  function change(n, msg) { temp = false; S = clean(n); persist(); paint(); applyToPage(); say(msg || sentence()); }
  function open() {
    if (!pan) return;
    view = 'main'; way = S.p ? 'person' : ''; findText = '';
    pan.hidden = false; var c = host.querySelector('.ffx-chg'); if (c) c.setAttribute('aria-expanded', 'true');
    panel(); fit(); var b = pan.querySelector('.ffx-body'), f = b.querySelector('input:checked') || b.querySelector('input,button'); b.scrollTop = 0; if (f) f.focus();
  }
  // Room below the control, in the page's own units (Bigger text zooms the page, so vh would overshoot): the panel, with Done, always ends inside the window
  function fit() {
    if (!pan || pan.hidden) return;
    var p = document.createElement('i'); p.className = 'ffx-probe'; host.appendChild(p);
    var r = p.getBoundingClientRect(), k = r.height ? p.offsetHeight / r.height : 1;
    var room = p.offsetHeight - host.getBoundingClientRect().bottom * k - 12; host.removeChild(p);
    pan.style.setProperty('--ffx-room', Math.max(240, Math.floor(room)) + 'px');
  }
  function close(back) {
    if (!pan || pan.hidden) return; pan.hidden = true;
    var c = host.querySelector('.ffx-chg'); if (c) { c.setAttribute('aria-expanded', 'false'); if (back) c.focus(); }
  }
  function onPanel(ev) {
    var t = ev.target, n;
    if (ev.type === 'input' && t.id === 'ffx-find') { findText = t.value; panel(); return; }
    if (ev.type === 'change' && t.name === 'ffx-way') {
      way = t.value;
      if (way === 'everyone') { change(blank()); way = ''; }
      else panel();
      return;
    }
    if (ev.type === 'change' && t.name === 'ffx-fam') { n = blank(); n.b = t.value; way = 'family'; change(n); return; }
    if (ev.type === 'change' && t.name === 'ffx-line') { n = blank(); n.b = S.b; n.l = t.value; change(n); return; }
    if (ev.type === 'change' && t.name === 'ffx-sc') { if (S.p) { n = clean(S); n.sc = t.value; way = 'person'; change(n); } else { S.sc = t.value; } return; }
    if (ev.type === 'change' && t.name === 'ffx-mode') { n = clean(S); n.all = t.value === 'all'; change(n); return; }
    if (ev.type === 'change' && t.name === 'ffx-c') {
      var c = ticked(), k = t.value;
      if (t.checked) { if (BR[k]) c = c.filter(function (x) { return bOf(x) !== k; }); c.push(k); } else c = c.filter(function (x) { return x !== k; });
      change(fromTicks(c)); panel(); return;
    }
    if (ev.type !== 'click') return;
    var p = t.closest('[data-pid]'); if (p) { n = blank(); n.p = p.dataset.pid; n.sc = S.sc || 'up'; way = 'person'; findText = ''; change(n); var sc = pan.querySelector('input[name="ffx-sc"]:checked'); if (sc) sc.focus(); return; }
    var a = t.closest('[data-act],[data-rm]'); if (!a) return;
    if (a.dataset.rm) { var r = (S.cmp || []).filter(function (x) { return x !== a.dataset.rm; }); n = blank(); n.cmp = r.length ? r : null; n.all = S.all; change(n, 'Removed the ' + itemName(a.dataset.rm) + '. ' + (r.length ? sentence() : '')); view = 'cmp'; panel(); var nx = pan.querySelector('.ffx-chip') || pan.querySelector('input'); if (nx) nx.focus(); return; }
    var act = a.dataset.act;
    if (act === 'everyone') { way = ''; change(blank()); panel(); var e = pan.querySelector('[data-act="everyone"]'); if (e) e.focus(); }
    else if (act === 'pers') { way = way === 'person' ? '' : 'person'; }
    else if (act === 'more') { moreOpen = !moreOpen; panel(); }
    else if (act === 'other') { n = clean(S); n.p = ''; S = n; way = 'person'; panel(); var f = pan.querySelector('#ffx-find'); if (f) f.focus(); }
    else if (act === 'cmp') { var st = S.p ? [] : items(); n = blank(); n.cmp = st.length ? st : null; view = 'cmp'; change(n, 'Compare family lines. Tick two or more.'); panel(); var g = pan.querySelector('#ffx-ch'); if (g) g.focus(); }
    else if (act === 'leave') { var one = S.cmp && S.cmp.length === 1 ? S.cmp[0] : ''; n = blank(); if (one) { n.b = bOf(one); if (LINE[one]) n.l = one; } view = 'main'; change(n); panel(); var d = pan.querySelector('input:checked'); if (d) d.focus(); }
    else if (act === 'surprise' && !(window.FFShare && FFShare.on && !new URLSearchParams(location.search).get('share'))) { close(true); toSurprise(); }   // v1.1.22: one find, not a new choice
    else if (act === 'surprise') { if (surprise()) close(true); else { var sb = pan.querySelector('[data-act="surprise"]'); if (sb) sb.focus(); } }   // v1.1.21: the panel closes on the surprise, so the page shows it
    else if (act === 'done' || act === 'close') close(true);
  }
  // FFExplore.control(where): draw "You're exploring: ... Change" inside where (the shell decides where)
  function control(where) {
    if (!where || host || !ALL.length) return null;
    if (!document.getElementById('ffx-css')) { var st = document.createElement('style'); st.id = 'ffx-css'; st.textContent = CSS; document.head.appendChild(st); }
    host = document.createElement('div'); host.className = 'ffx'; host.id = 'ffx';
    host.innerHTML = '<div class="ffx-bar" role="group" aria-label="Who you’re exploring" style="display:contents"></div><div class="ffx-pan" id="ffx-pan" role="group" aria-label="' + (ONE ? 'Family lines' : 'Families and lines') + ' to explore" hidden></div><span class="ffx-sr" role="status" aria-live="polite"></span>';
    pan = host.querySelector('.ffx-pan'); live = host.querySelector('[role="status"]');
    where.appendChild(host);
    host.addEventListener('click', function (ev) {
      if (ev.target.closest('.ffx-card')) { change(onCard() ? blank() : clean(CARD.s)); var b = host.querySelector('.ffx-card'); if (b) b.focus(); return; }
      if (ev.target.closest('.ffx-chg')) { if (pan.hidden) open(); else close(true); return; }
      if (ev.target.closest('.ffx-back')) { temp = false; S = read(); paint(); applyToPage(); say(sentence()); var c = host.querySelector('.ffx-chg'); if (c) c.focus(); }
    });
    pan.addEventListener('change', onPanel); pan.addEventListener('click', onPanel); pan.addEventListener('input', onPanel);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && pan && !pan.hidden) { ev.preventDefault(); close(true); } });
    document.addEventListener('pointerdown', function (ev) { if (pan && !pan.hidden && !pan.contains(ev.target) && !ev.target.closest('.ffx-chg')) close(false); }, true);
    window.addEventListener('resize', fit);
    paint();
    return host;
  }

  /* ------------------------------------------------------------- start ------------------------------------------------------------- */
  // a direct link opens what it names; if the saved choice would hide it, this page shows everyone and says so
  var Q = new URLSearchParams(location.search);
  var linkBranch = Q.get('branch') || Q.get('branches');
  var linkPerson = Q.get('person') || Q.get('p') || '';
  var linkItem = Q.get('photo') || Q.get('img') || Q.get('book') || Q.get('story') || Q.get('id') || Q.get('paper') || (page.indexOf('mysteries') === 0 && location.hash.length > 1 ? location.hash : '');
  // v1.1.13 (FQC-043/051, 21 Dec 2026): a ?branch= / ?branches= link is the choice from the very first render, so the
  // page's first counts, lists and line filters already follow it (they used to show the saved choice until the page settled).
  // An item link that also names its branches (a mystery's #question with ?branch=) keeps that scope instead of widening to everyone.
  var LINK_S = null;
  if (linkBranch) {
    var lk = inOrder(String(linkBranch).toLowerCase().split(',').map(function (x) { return x.trim(); }).filter(function (k) { return BR[k] && (!window.FFShare || !FFShare.on || FFShare.has(k)); }));   // never wider than a share link allows
    if (lk.length === 1) { LINK_S = blank(); LINK_S.b = lk[0]; }
    else if (lk.length > 1 && lk.length < ALL.length) { LINK_S = blank(); LINK_S.cmp = lk; }
    else if (lk.length && lk.length >= ALL.length) LINK_S = blank();
    // v1.1.16: the link names the same families as the saved choice (a page's own address after a line was picked, then a reload):
    // the saved choice is the finer one, so its line or person stays.
    if (LINK_S && !temp && (function () { var had = branches(), want = LINK_S.cmp ? LINK_S.cmp : LINK_S.b ? [LINK_S.b] : []; return (S.l || S.p || (S.cmp && S.cmp.some(function (k) { return LINE[k]; }))) && had.length === want.length && want.every(function (k) { return had.indexOf(k) >= 0; }); })()) LINK_S = null;
    if (LINK_S) S = LINK_S;
  }
  var narrowed = !!(S.b || S.cmp || S.p);
  if (narrowed && linkPerson) {
    var pb = personBranch(linkPerson);
    if (S.p ? !keep([linkPerson], pb) : (!pb || !keep([linkPerson], pb))) { savedLabel = label(); temp = true; tempWhat = 'person'; }
  } else if (narrowed && linkItem && !LINK_S) {
    savedLabel = label(); temp = true; tempWhat = page.indexOf('mysteries') === 0 ? 'mystery' : Q.get('photo') || Q.get('img') ? 'photo' : Q.get('paper') ? 'article' : 'item';   // v1.1.13: a saved newspaper article (?paper=) too (06 F-ka-a)
  }
  var SAVED = S;
  if (temp) S = blank();
  if (!linkBranch) legacy();

  function start() {
    var box = nativeBox();
    if (box) { box.setAttribute('data-ffx-native', ''); box.setAttribute('aria-hidden', 'true'); }
    // a ?branch= link is an explicit choice: read what the page drew from it, once it has drawn it
    function settle() {
      if (linkBranch && !temp && !settled) { var n = nativeState(); if (n !== null) { settled = true; lastUser = Date.now(); ready = true; adopt(); if (LINK_S && S === LINK_S) persist(); return; } }   // v1.1.13: the link's choice is kept, as before
      applyToPage();
    }
    var settled = false;
    function late() { setTimeout(function () { ready = true; settle(); paint(); }, /^storymap/.test(page) ? 1800 : 500); }
    if (document.readyState === 'complete') late(); else window.addEventListener('load', late);
    var b2 = box;
    if (b2 && window.MutationObserver) new MutationObserver(function () { if (!busy) setTimeout(adopt, 0); }).observe(b2, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected', 'class'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); }); else setTimeout(start, 0);
  if (temp) savedLabel = (function () { var k = S; S = SAVED; var l = label(); S = k; return l; })();

  window.FFLines = {
    branches: function () { return branches(); }, lines: function () { return lineKeys(); }, active: function () { return lineKeys(); },
    keep: function (p, b) { return keep(p, b); }, pids: function () { return pids(); },
    mount: function (o) { cfg = o || {}; }, sync: function () { if (!busy) setTimeout(adopt, 0); }, data: D
  };
  window.FFExplore = {
    control: control, order: function () { return ALL.map(function (k) { return BR[k].name; }); }, open: open, close: close, state: function () { return clean(S); }, branches: branches, lines: lineKeys, person: function () { return S.p; },
    keep: keep, label: label, sentence: sentence, set: function (n) { change(n); }, everyone: function () { change(blank()); }, key: KEY, temp: function () { return temp; }
  };
})();
