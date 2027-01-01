/* Family journey maps: the flat, zoomed-in sibling of the migrations globe (fourfrogs.family/migrations/).
   Same look and the same habits: routes in lavender, the picked journey drawn in lime with its ship, train,
   wagon, car or walker moving along it, pins only where journeys begin, a year badge, a card beside the map
   with a progress bar, and one rail of round controls. Works at any scale: an ocean, a state, a county.
   Data: window.JM_DATA = { groups, base, journeys, unit }. No outside requests. Honours prefers-reduced-motion.
   Design thread "Redesign the migration map pages", 8 Dec 2026. Zoom, drag and auto close-up stay off (svg data-zoom="off")
   while the founder's feature hold lasts (7 Dec 2026, 4:45 pm PT).
   Kept in step with /mnt/project-files/migration-maps/preview/journeys.js (the preview adds nothing else).
   v1.6.1 (14 Dec 2026, Council map review M09): choosing a journey (list, pin, Previous/Next, Surprise) opens its story
     without moving it; Play ("Play this journey") starts the movement, so a motion-sensitive reader can read first.
   v1.9.4 (31 Dec 2026, Halley on Down the Great Wagon Road: "this doesn't need to have the atlantic in it?"):
     - a page may load its own local map, window.JM_LOCAL (journey-local-<page>.js): a tight frame, finer land, state lines,
       rivers, old roads and place names. A move whose start is far outside the frame (JM_LOCAL.far) comes in from the
       map's edge with a small mark there ("From Ulster, 1741"), and its card links to the crossing;
     - rivers are named as rivers ("Ohio River"), and a region's name never lands in the sea.
   v1.9.2 (21 Dec 2026): list lines follow one pattern (years · place, or years · from to to) and are never cut short.
   v1.5.1 (13 Dec 2026): period borders drawn as a thin solid line with a soft glow (journeys.css), so they no longer read as a route.
   v1.5.0 (13 Dec 2026, founder feedback on To the Volga and Across the ocean):
     - the vehicle follows the leg: a journey may give ways {land, sea} instead of modes, and each stretch is
       told apart by the map's own land shape (a train on land, a ship at sea, never a train over the Atlantic);
     - walkers ('foot', only where walking is documented) carry the clean moving dot at their feet; a stretch with no
       recorded way is the plain dot; ships are drawn larger, and the other routes
       quieten while a journey plays;
     - light map detail from map-detail.js (rivers, period borders and region names), each border and region shown
       only for the years it held, kept small and hidden on phones;
     - the map fits above the fold; the card's top line names regions by the place-name rule. */
(function () {
  var D = window.JM_DATA, J = D.journeys, B = D.base, G = D.groups || {};
  var NS = 'http://www.w3.org/2000/svg';
  var $ = function (id) { return document.getElementById(id); };
  var svg = $('map'), card = $('card'), list = $('jlist'), yearEl = $('year');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var ZOOM = svg.dataset.zoom !== 'off';          // zoom and auto-fit can be switched off per page (feature hold)
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  var P = function (t) { return window.FFPlace && t ? window.FFPlace.short(t) : t; };   // place-names.js, if the page loads it
  // v1.9.2 (21 Dec 2026, Halley: "these summaries are all over the place"): every list line follows one pattern, the years
  // (one, or first to last), then the place or "from to to" in the short place form. The full date stays on the open card.
  function listYears(w) {
    w = String(w || ''); var y = w.match(/\b\d{4}\b/g) || []; if (!y.length) return w;
    if (y[0] !== y[y.length - 1]) return y[0] + ' to ' + y[y.length - 1];
    // a single year keeps its one honest word: "By about 1908" is "About 1908", "After 1955" stays "After 1955"
    var pre = /\b(about|around|circa|c\.)\s/i.test(w) ? 'About ' : /^\s*after\b/i.test(w) ? 'After ' : /^\s*(before|by)\b/i.test(w) ? 'By ' : '';
    return pre + y[0];
  }
  function listLine(j) { var at = j.from ? P(j.from) + (j.to ? ' to ' + P(j.to) : '') : ''; return [listYears(j.when), at].filter(Boolean).join(' \u00b7 '); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- the page's own local map (v1.9.4) ----------
  var LM = window.JM_LOCAL && B.ll ? window.JM_LOCAL : null;
  function many(ps, shut) { return ps.map(function (r) { return r.map(function (q, i) { var p = B.ll(q[0], q[1]); return (i ? 'L' : 'M') + p[0].toFixed(3) + ' ' + p[1].toFixed(3); }).join('') + (shut ? 'Z' : ''); }).join(''); }
  if (LM) {
    var nw = B.ll(LM.frame[3], LM.frame[0]), se = B.ll(LM.frame[2], LM.frame[1]), lw = B.ll(LM.box[3], LM.box[0]), le = B.ll(LM.box[2], LM.box[1]);
    B.bounds = [nw[0], nw[1], se[0], se[1]]; B.landBox = [lw[0], lw[1], le[0], le[1]];
    B.land = LM.land.map(function (p) { return many(p, true); }).join('');
    B.labels = (B.labels || []).concat((LM.states_at || []).map(function (l) { return { t: l[0], cls: 'state sm', at: B.ll(l[1], l[2]) }; }),
      (LM.towns || []).map(function (l) { return { t: l[0], name: l[1], cls: 'town', always: true, at: B.ll(l[2], l[3]), side: l[4] }; }));
    J.forEach(function (j) {
      var f = LM.far && LM.far[j.id]; if (!f) return;
      j.far = f; j.farPts = j.pts.slice();
      if (f.href) j.facts = (j.facts || []).concat([['The crossing', f.say, f.href]]);
    });
  }

  // ---------- layers ----------
  var W = 600, H = 400;
  var world = el('g', { class: 'j-world' }, svg);                       // drawn in map units, scaled by the view
  if (B.sea) el('rect', { class: 'j-sea', x: -1e4, y: -1e4, width: 2e4, height: 2e4 }, world);
  else el('rect', { class: 'j-landbg', x: -1e4, y: -1e4, width: 2e4, height: 2e4 }, world);
  if (B.land) el('path', { class: 'j-land', d: B.land, 'fill-rule': 'evenodd' }, world);
  if (LM) {
    var locG = el('g', { class: 'j-local' }, world);
    if (LM.lakes.length) el('path', { class: 'j-lake', d: many(LM.lakes, true) }, locG);
    el('path', { class: 'j-states', d: many(LM.states) }, locG);
    LM.rivers.forEach(function (r) { el('path', { class: 'j-river', d: many(r.lines) }, locG); });
    if (LM.roads.length) el('path', { class: 'j-oldroad', d: many(LM.roads.map(function (r) { return r.pts; })) }, world);
  }
  function line(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ' ' + p[1]; }).join(''); }
  (B.hills || []).forEach(function (h) { el('path', { class: 'j-hills', d: line(h) + 'Z' }, world); });
  (B.water || []).forEach(function (w) { el('path', { class: 'j-water', d: line(w) }, world); });
  if (B.rail) { el('path', { class: 'j-rail', d: line(B.rail) }, world); }
  if (B.road) { el('path', { class: 'j-road', d: line(B.road) }, world); }
  // ---------- map detail (v1.5.0): rivers, period borders and region names from map-detail.js ----------
  // A page opts in with base.ll (its own latitude/longitude to map-unit function). Rivers are drawn in map units;
  // borders and regions carry the years they held [from, to] and show only when the year on the map falls inside.
  var detail = [], MD = window.FF_MAP_DETAIL;
  if (B.ll && MD) {
    var bx = B.bounds, inB = function (q) { return q[0] >= bx[0] && q[0] <= bx[2] && q[1] >= bx[1] && q[1] <= bx[3]; };
    var proj = function (pts) { return pts.map(function (q) { return B.ll(q[0], q[1]); }); };
    var detG = el('g', { class: 'j-detail' }, world);
    (LM ? [] : MD.rivers || []).forEach(function (r) {
      var parts = r.lines.map(proj).filter(function (ps) { return ps.some(inB); });
      if (!parts.length) return;
      var g = el('path', { class: 'j-river', d: parts.map(line).join('') }, detG);
      var vis = parts.reduce(function (a, ps) { return a.concat(ps.filter(inB)); }, []);
      detail.push({ g: g, kind: 'river', t: r.lab ? r.name + ' River' : '', at: vis[Math.floor(vis.length / 2)], yrs: null });
    });
    (MD.borders || []).forEach(function (b) {
      var ps = proj(b.pts); if (!ps.some(inB)) return;
      var g = el('path', { class: 'j-border', d: line(ps) }, detG);
      detail.push({ g: g, kind: 'border', t: b.lab ? b.name : '', at: b.lab ? B.ll(b.lab[0], b.lab[1]) : null, yrs: b.years });
    });
    (MD.regions || []).forEach(function (r) {
      var at = B.ll(r.at[0], r.at[1]); if (!inB(at)) return;
      // only regions near the journeys on this map (no Värmland on To the Volga)
      var near = (bx[2] - bx[0]) * 0.12;
      if (!J.some(function (j) { return j.pts.some(function (q) { return Math.hypot(q[0] - at[0], q[1] - at[1]) < near; }); })) return;
      detail.push({ g: null, kind: 'region', t: r.name, at: at, yrs: r.years });
    });
  }
  if (LM) LM.rivers.forEach(function (r) { if (r.name && r.at) detail.push({ g: null, kind: 'river', t: r.name, at: B.ll(r.at[0], r.at[1]), yrs: null }); });
  function heldIn(d, y) { return !d.yrs || (y != null && y >= d.yrs[0] && y <= d.yrs[1]); }
  var routesG = el('g', { class: 'j-routes' }, world);
  var screen = el('g', { class: 'j-screen' }, svg);                     // drawn in pixels, placed by the view
  var labelsG = el('g', { class: 'j-labels', 'aria-hidden': 'true' }, screen);
  var trailsG = el('g', { class: 'j-trails' }, screen);
  var pinsG = el('g', { class: 'j-pins' }, screen);
  var carsG = el('g', { class: 'j-cars', 'aria-hidden': 'true' }, screen);

  // routes: one path per journey, each stretch dotted where the way is a guess
  var R = {};
  J.forEach(function (j) {
    var g = el('g', { class: 'j-route' }, routesG), segs = [];
    if (G[j.group]) g.style.setProperty('--g', G[j.group][1]);   // the branch colour, for pages that draw lines in it (line diagram)
    for (var i = 0; i < j.pts.length - 1; i++) segs.push(el('path', { class: j.guess[i] ? 'guess' : '', d: line([j.pts[i], j.pts[i + 1]]) }, g));
    var cum = [0]; for (i = 1; i < j.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(j.pts[i][0] - j.pts[i - 1][0], j.pts[i][1] - j.pts[i - 1][1]));
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; j.pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    R[j.id] = { g: g, segs: segs, cum: cum, len: cum[cum.length - 1], box: [x0, y0, x1, y1] };
  });
  // v1.5.0: a journey that gives ways {land, sea} gets one mode per stretch, read from the land shape itself:
  // a stretch is at sea when most of the points along it are off the land. A lone short stretch that disagrees with
  // both neighbours (a cape or an island the line clips) takes theirs.
  var landP = null, landCtx = null;
  function onLand(q) {
    if (!B.land || typeof Path2D === 'undefined') return true;
    if (!landP) { landP = new Path2D(B.land); landCtx = document.createElement('canvas').getContext('2d'); }
    return landCtx.isPointInPath(landP, q[0], q[1]);
  }
  J.forEach(function (j) {
    if (!j.ways || (j.modes && j.modes.length)) return;
    var r = R[j.id], n = j.pts.length - 1, sea = [];
    for (var i = 0; i < n; i++) {
      var a = j.pts[i], b = j.pts[i + 1], off = 0, k = 7;
      for (var s2 = 1; s2 <= k; s2++) { var f = s2 / (k + 1); if (!onLand([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f])) off++; }
      sea.push(off * 2 > k);
    }
    for (i = 1; i < n - 1; i++) if (sea[i - 1] === sea[i + 1] && sea[i] !== sea[i - 1] && (r.cum[i + 1] - r.cum[i]) < r.len * 0.04) sea[i] = sea[i - 1];
    j.modes = sea.map(function (x) { return x ? j.ways.sea : j.ways.land; });
  });
  // pins: only where journeys begin; journeys that start at the same spot share one
  var pins = [];
  J.forEach(function (j) {
    var s = j.pts[0], hit = pins.filter(function (p) { return Math.hypot(p.at[0] - s[0], p.at[1] - s[1]) < 1e-6; })[0];
    if (hit) { hit.ids.push(j.id); return; }
    var g = el('g', { class: 'j-pin' }, pinsG); el('circle', { r: 6, class: 'j-dot' }, g);
    var t = el('title', {}, g); t.textContent = P(j.from);
    pins.push({ at: s, ids: [j.id], g: g, name: j.from });
  });
  var endPin = el('g', { class: 'j-pin here', display: 'none' }, pinsG); el('circle', { r: 7, class: 'j-dot' }, endPin);

  // ---------- the view: centre and scale, in map units ----------
  var full = B.bounds, view = null, goal = null, minS = 1, maxS = 8;
  function fitBox(b, pad) {
    var bw = Math.max(b[2] - b[0], 1e-3), bh = Math.max(b[3] - b[1], 1e-3);
    return { cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, s: Math.min((W - pad * 2) / bw, (H - pad * 2) / bh) };
  }
  function measure() {
    // the map is as tall as its area needs, up to most of the screen, so there is no empty sea under it
    var w0 = svg.getBoundingClientRect().width, phone = innerWidth < 861;
    var want = w0 * (full[3] - full[1]) / (full[2] - full[0]), cap = innerHeight * (phone ? 0.46 : 0.74);
    // v1.5.0: on a computer the whole map, with its key and speed row, sits above the fold when the page opens
    if (!phone) {
      var top0 = svg.getBoundingClientRect().top + (window.scrollY || 0), under = svg.parentNode.querySelector('.j-under');
      cap = Math.min(cap, innerHeight - top0 - (under ? under.getBoundingClientRect().height : 0) - 24);
    }
    // never shorter than 200 px (240 on a phone); 320 px when the window has room for it (06 Info, 13 Dec 2026)
    svg.style.height = Math.round(Math.max(Math.max(phone ? 240 : 200, Math.min(320, cap)), Math.min(cap, want))) + 'px';
    var r = svg.getBoundingClientRect(); W = Math.max(200, r.width); H = Math.max(160, r.height);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var f = fitBox(full, 8); minS = f.s; maxS = f.s * 8;
    if (!view) view = clampView(f); else { view.s = Math.max(minS, Math.min(maxS, view.s)); if (LM && !ZOOM) view = clampView(fitBox(full, 8)); }
    if (LM) { if (trip && trip.lines.some(function (L) { return L.j.far; })) finishTrip(); trimFar(); }
  }
  function clampView(v) {
    v.s = Math.max(minS, Math.min(maxS, v.s));
    var hw = W / 2 / v.s, hh = H / 2 / v.s;
    v.cx = Math.max(full[0] + Math.min(hw, (full[2] - full[0]) / 2), Math.min(full[2] - Math.min(hw, (full[2] - full[0]) / 2), v.cx));
    v.cy = Math.max(full[1] + Math.min(hh, (full[3] - full[1]) / 2), Math.min(full[3] - Math.min(hh, (full[3] - full[1]) / 2), v.cy));
    // v1.5.0: a map wider than its area never shows past the edge of the land drawing (base.landBox), which would read as sea
    var lb = B.landBox; if (lb) { if (v.cx + hw > lb[2]) v.cx = lb[2] - hw; if (v.cx - hw < lb[0]) v.cx = lb[0] + hw; }
    return v;
  }
  // v1.9.4: a move from far outside the frame starts where its line crosses the edge of the map as it stands
  function trimFar() {
    J.forEach(function (j) {
      if (!j.far) return;
      var o = j.farPts, b = o[0], a = o[o.length - 1], n = o.length - 1, hw = (W / 2 - 14) / view.s, hh = (H / 2 - 14) / view.s, t = 1;
      [[b[0] - a[0], view.cx - hw - a[0], view.cx + hw - a[0]], [b[1] - a[1], view.cy - hh - a[1], view.cy + hh - a[1]]].forEach(function (c) { if (c[0] > 0) t = Math.min(t, c[2] / c[0]); else if (c[0] < 0) t = Math.min(t, c[1] / c[0]); });
      var e = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], r = R[j.id], was = j.pts[0]; j.pts = [];
      for (var i = 0; i <= n; i++) j.pts.push([e[0] + (a[0] - e[0]) * i / n, e[1] + (a[1] - e[1]) * i / n]);
      r.segs.forEach(function (p, i2) { p.setAttribute('d', line([j.pts[i2], j.pts[i2 + 1]])); });
      r.cum = j.pts.map(function (p) { return Math.hypot(p[0] - e[0], p[1] - e[1]); }); r.len = r.cum[n];
      r.box = [Math.min(e[0], a[0]), Math.min(e[1], a[1]), Math.max(e[0], a[0]), Math.max(e[1], a[1])];
      pins.forEach(function (p) { if (p.ids.indexOf(j.id) >= 0 && p.at === was) p.at = j.pts[0]; });
    });
  }
  function S(p) { return [(p[0] - view.cx) * view.s + W / 2, (p[1] - view.cy) * view.s + H / 2]; }
  function setGoal(v) { goal = clampView(v); if (still.matches) { view = goal; goal = null; } kick(); }

  // labels sit in pixels so they stay readable at every zoom; town names show once there is room
  function drawLabels() {
    labelsG.textContent = ''; var towns = [];
    var z = view.s / minS;
    // map detail: borders and regions follow the year on the map; their names are small, never on a phone
    var yr = mapYear(), placed = [], rank = { region: 0, border: 1, river: 2 };
    // regions first, then borders, then rivers, so a crowded map keeps the names that place the story
    if (LM) (B.labels || []).forEach(function (l) { var q = S(l.at), w = l.t.length * (l.cls === 'town' ? 9 : 14); placed.push(l.cls === 'town' ? [q[0] - (l.side === 'l' ? w : 6), q[1] - 9, q[0] + (l.side === 'l' ? 6 : w), q[1] + 9] : [q[0] - w / 2, q[1] - 14, q[0] + w / 2, q[1] + 4]); });
    detail.slice().sort(function (a, b) { return rank[a.kind] - rank[b.kind]; }).forEach(function (d) {
      var on = heldIn(d, yr); if (d.g) d.g.style.display = on ? '' : 'none';
      if (!on || !d.t || !d.at || W < 500) return;
      var p = S(d.at); if (p[0] < 20 || p[0] > W - 20 || p[1] < 14 || p[1] > H - 8) return;
      var t = el('text', { class: 'j-lab j-d-' + d.kind, x: p[0], y: p[1], 'text-anchor': 'middle' }, labelsG); t.textContent = d.t;
      var w = t.getComputedTextLength(); t.setAttribute('x', Math.max(6 + w / 2, Math.min(W - 6 - w / 2, p[0])));   // whole name inside the map
      // never under a pin: try below, then above; a name with no clear spot is left out
      var pinBoxes = pins.filter(function (pn) { return pn.ids.some(function (id) { return shown[id]; }); }).map(function (pn) { var q = S(pn.at); return [q[0] - 9, q[1] - 9, q[0] + 9, q[1] + 9]; });
      // nor on another detail name
      var clear = function () { var r = t.getBBox(); return !pinBoxes.concat(placed).some(function (o) { return r.x < o[2] && r.x + r.width > o[0] && r.y < o[3] && r.y + r.height > o[1]; }); };
      var x0 = +t.getAttribute('x'), tries = [[0, 0], [0, 18], [0, -16], [-(w / 2 + 14), 4], [w / 2 + 14, 4], [0, 32], [0, -30]], ok = false;
      for (var ti = 0; ti < tries.length && !ok; ti++) { var nx = Math.max(6 + w / 2, Math.min(W - 6 - w / 2, x0 + tries[ti][0])); t.setAttribute('x', nx); t.setAttribute('y', p[1] + tries[ti][1]); ok = clear(); }
      // v1.9.4: a region's name belongs on land; pushed off its own land (ULSTER in the Atlantic), it is left out
      if (ok && d.kind === 'region') { var c0 = t.getBBox(); ok = onLand([(c0.x + c0.width / 2 - W / 2) / view.s + view.cx, (c0.y + c0.height / 2 - H / 2) / view.s + view.cy]); }
      if (!ok) { t.remove(); return; }
      var rb = t.getBBox(); placed.push([rb.x - 3, rb.y - 1, rb.x + rb.width + 3, rb.y + rb.height + 1]);
    });
    (B.labels || []).forEach(function (l) {
      if (W < 500 && / sm/.test(' ' + l.cls)) return;
      // line-diagram marks: a transfer (double ring, where a documented change of vehicle happened) and a plain tick
      // (a possible stop, unnamed). Both are drawn, never named here; the card and key say what they mean.
      if (l.cls === 'transfer' || l.cls === 'tick') {
        var m = S(l.at);
        if (l.cls === 'tick') el('path', { class: 'j-tick', d: 'M' + (m[0] - 6) + ' ' + m[1] + 'h12' }, labelsG);
        else { el('circle', { class: 'j-xfer', cx: m[0], cy: m[1], r: 9 }, labelsG); el('circle', { class: 'j-xfer in', cx: m[0], cy: m[1], r: 4.5 }, labelsG); }
        return;
      }
      if (l.cls === 'town' && !l.always && z < 1.25 && !(sel && sel.some(function (id) { var j = byId(id); return j.from === (l.name || l.t) || j.to === (l.name || l.t); }))) return;
      var p = S(l.at), side = l.side || 'r', dx = l.cls === 'town' ? (side === 'l' ? -9 : side === 'r' ? 9 : 0) : 0, dy = side === 'b' ? 16 : 4;
      if (l.cls === 'town') el('circle', { class: 'j-town', cx: p[0], cy: p[1], r: 3 }, labelsG);
      var t = el('text', { class: 'j-lab ' + l.cls, x: p[0] + dx, y: p[1] + dy, 'text-anchor': l.cls === 'town' ? (side === 'l' ? 'end' : side === 'r' ? 'start' : 'middle') : 'middle' }, labelsG);
      t.textContent = l.t;
      if (l.cls === 'town') towns.push({ t: t, p: p, l: l });
      // a name that would run off the map turns to the other side of its dot; if neither side has room it sits
      // under the dot, centred and kept inside, on two lines if it must (phones)
      var w = t.getComputedTextLength(), an = t.getAttribute('text-anchor'), fitR = p[0] + 9 + w <= W - 4, fitL = p[0] - 9 - w >= 4;
      if (l.cls === 'town' && an !== 'middle' && !(an === 'start' ? fitR : fitL)) {
        if (an === 'start' ? fitL : fitR) { t.setAttribute('text-anchor', an === 'start' ? 'end' : 'start'); t.setAttribute('x', p[0] + (an === 'start' ? -9 : 9)); }
        else { t.setAttribute('text-anchor', 'middle'); t.setAttribute('y', p[1] + 17); an = 'middle'; }
      }
      if (t.getAttribute('text-anchor') === 'middle') {
        if (w > W - 8) {
          var words = l.t.split(' '), best = 1, bd = 1e9;
          for (var k = 1; k < words.length; k++) { var d = Math.abs(words.slice(0, k).join(' ').length - words.slice(k).join(' ').length); if (d < bd) { bd = d; best = k; } }
          var y0 = +t.getAttribute('y'); t.textContent = '';
          [words.slice(0, best).join(' '), words.slice(best).join(' ')].forEach(function (ln, n) { var ts = el('tspan', { x: 0, dy: n ? 15 : 0 }, t); ts.textContent = ln; });
          w = 0; Array.prototype.forEach.call(t.childNodes, function (ts) { w = Math.max(w, ts.getComputedTextLength()); });
          var cx = Math.max(4 + w / 2, Math.min(W - 4 - w / 2, p[0])); Array.prototype.forEach.call(t.childNodes, function (ts) { ts.setAttribute('x', cx); });
          t.setAttribute('y', y0);
        } else t.setAttribute('x', Math.max(4 + w / 2, Math.min(W - 4 - w / 2, +t.getAttribute('x'))));
      }
    });
    // names must not sit on each other: names on the picked route go first; a name that finds no free spot on
    // either side or underneath waits until there is room (zoom in, or pick its route)
    // a label may show a shorter name (name: the place as the cards give it)
    var keep = [], rel = function (o) { var n = o.l.name || o.l.t; return sel && sel.some(function (id) { var j = byId(id); return j.from === n || j.to === n; }); };
    towns.sort(function (a, b) { return (rel(b) ? 1 : 0) - (rel(a) ? 1 : 0); });
    function box(t) { var r = t.getBBox(); return [r.x - 1, r.y, r.x + r.width + 1, r.y + r.height]; }
    function free(b) { return b[0] >= 2 && b[2] <= W - 2 && b[1] >= 0 && b[3] <= H && !keep.some(function (o) { return b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]; }); }
    function put(t, p, how) {
      var w = 0; t.textContent = t.dataset.full; t.setAttribute('y', p[1] + 4);
      if (how === 'b') { t.setAttribute('text-anchor', 'middle'); t.setAttribute('y', p[1] + 17); w = t.getComputedTextLength(); t.setAttribute('x', Math.max(4 + w / 2, Math.min(W - 4 - w / 2, p[0]))); }
      else { t.setAttribute('text-anchor', how === 'l' ? 'end' : 'start'); t.setAttribute('x', p[0] + (how === 'l' ? -9 : 9)); }
    }
    J.forEach(function (j) {   // v1.9.4: where a far-off start comes in
      if (!j.far || !shown[j.id]) return;
      var q = S(j.pts[0]), t = el('text', { class: 'j-lab j-far', x: 0, y: q[1] + 5 }, labelsG); t.textContent = j.far.label;
      var w = t.getComputedTextLength(); t.setAttribute('x', q[0] - 11 - w >= 4 ? q[0] - 11 - w : q[0] + 11);
      if (q[1] > 34) { t.setAttribute('y', q[1] - 11); t.setAttribute('x', Math.max(4, q[0] + 7 - w)); }
      keep.push(box(t));
    });
    towns.forEach(function (o) { keep.push([o.p[0] - 3, o.p[1] - 3, o.p[0] + 3, o.p[1] + 3]); });
    pins.forEach(function (pn) { if (!pn.ids.some(function (id) { return shown[id]; })) return; var q = S(pn.at); keep.push([q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6]); });
    towns.forEach(function (o) {
      var t = o.t, wrapped = t.childNodes.length > 1;
      if (wrapped) { var wb = box(t); if (free(wb) || rel(o)) keep.push(wb); else t.remove(); return; }
      t.dataset.full = t.textContent;
      var first = t.getAttribute('text-anchor') === 'end' ? 'l' : t.getAttribute('text-anchor') === 'middle' ? 'b' : 'r';
      var tries = [first].concat(['r', 'l', 'b'].filter(function (x) { return x !== first; }));
      for (var i = 0; i < tries.length; i++) { put(t, o.p, tries[i]); var b = box(t); if (free(b)) { keep.push(b); return; } }
      if (rel(o)) { put(t, o.p, first); keep.push(box(t)); } else t.remove();
    });
  }
  function draw() {
    world.setAttribute('transform', 'translate(' + (W / 2 - view.cx * view.s).toFixed(2) + ' ' + (H / 2 - view.cy * view.s).toFixed(2) + ') scale(' + view.s.toFixed(4) + ')');
    drawLabels();
    pins.forEach(function (p) {
      var on = p.ids.some(function (id) { return shown[id]; });
      if (!on) { p.g.setAttribute('display', 'none'); return; }
      var q = S(p.at); p.g.removeAttribute('display'); p.g.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')');
      p.g.classList.toggle('on', !!(sel && p.ids.some(function (id) { return sel.indexOf(id) >= 0; })));
    });
    if (sel && sel.length && (!trip || trip.done)) { var e = byId(sel[0]).pts, q = S(e[e.length - 1]); endPin.removeAttribute('display'); endPin.setAttribute('transform', 'translate(' + q[0].toFixed(1) + ' ' + q[1].toFixed(1) + ')'); }
    else endPin.setAttribute('display', 'none');
    drawTrip();
    syncZoom();
  }

  // ---------- animation loop: runs only while something moves ----------
  var raf = 0, last = 0;
  function kick() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
  function frame(t) {
    raf = 0; var dt = last ? Math.min(t - last, 50) : 16; last = t; var more = false;
    if (goal) {
      var k = Math.min(1, dt / 220);
      view.cx += (goal.cx - view.cx) * k; view.cy += (goal.cy - view.cy) * k; view.s = Math.exp(Math.log(view.s) + (Math.log(goal.s) - Math.log(view.s)) * k);
      if (Math.abs(goal.s / view.s - 1) < 0.002 && Math.abs(goal.cx - view.cx) * view.s < 0.5 && Math.abs(goal.cy - view.cy) * view.s < 0.5) { view = goal; goal = null; } else more = true;
    }
    if (trip && !trip.paused && !trip.done) {
      trip.elapsed += dt;
      if (trip.elapsed >= trip.dur) finishTrip(); else more = true;
    } else if (tour && tour.wait > 0 && !tour.paused) {
      tour.wait -= dt; if (tour.wait <= 0) nextInTour(); else more = true;
    }
    draw();
    if (more) { last = t; raf = requestAnimationFrame(frame); }
  }

  // ---------- journeys ----------
  var sel = null, trip = null, tour = null, shown = {};
  // Slow, Medium (stored as "normal"), Fast (the old Crossings page had them; "Slow is for reading", founder, 3 Dec 2026). Slow doubles every
  // journey and the reading pause after it; Fast halves them. Remembered on this device only.
  var SPEED = { slow: [2, 1.6], normal: [1, 1], fast: [0.5, 0.5] }, speed = 'normal';
  try { var sv = localStorage.getItem('ff-journey-speed'); if (SPEED[sv]) speed = sv; } catch (e) {}
  function byId(id) { for (var i = 0; i < J.length; i++) if (J[i].id === id) return J[i]; }
  // the year the map stands at: the playing or picked journey's, else the page's span when it fits one era
  var span = J.reduce(function (a, j) { return [Math.min(a[0], j.y0 || 1e4), Math.max(a[1], j.y1 || j.y0 || 0)]; }, [1e4, 0]);
  function mapYear() {
    if (trip && trip.yrs && !trip.done) return Math.round(trip.yrs[0] + (trip.yrs[1] - trip.yrs[0]) * ease(Math.min(1, trip.elapsed / trip.dur)));
    if (sel && sel.length) { var j = byId(sel[0]); return j.y1 || j.y0 || null; }
    return span[1] - span[0] <= 40 ? Math.round((span[0] + span[1]) / 2) : null;   // a long span: no period lines until a journey is picked
  }
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function along(j, d) {
    var r = R[j.id]; d = Math.max(0, Math.min(r.len, d));
    for (var i = 0; i < j.pts.length - 1; i++) {
      var a = r.cum[i], b = r.cum[i + 1];
      if (d <= b || i === j.pts.length - 2) { var f = b > a ? (d - a) / (b - a) : 1, p = j.pts[i], q = j.pts[i + 1]; return { pt: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], i: i }; }
    }
  }
  function moves(id) { return byId(id).pts.length > 1; }   // a stop (one place) has nothing to travel
  function startTrip(ids) {
    clearTrip();
    if (ZOOM) fitTo(ids);
    ids = ids.filter(moves);
    if (still.matches || !ids.length) { syncPause(); return false; }
    var lines = ids.map(function (id, n) {
      var j = byId(id);
      return { j: j, len: R[id].len, cas: el('path', { class: 'j-trail-case' }, trailsG), trail: el('path', { class: 'j-trail' }, trailsG), car: el('g', { class: 'j-car' }, carsG), mode: null, n: n };
    });
    routesG.classList.add('quiet');
    lines.forEach(function (L) {
      L.lead = el('circle', { class: 'j-lead', r: 5, display: 'none' }, carsG);   // the clean moving dot, under the walkers
      carsG.appendChild(L.car);
      L.use = el('use', { x: -12, y: -10 }, L.car); R[L.j.id].g.classList.add('ghost');
      // which way it faces to begin with: the way its first real stretch goes, else start to finish
      var p0 = L.j.pts[0], pz = L.j.pts[L.j.pts.length - 1], k0 = 1;
      while (k0 < L.j.pts.length - 1 && Math.abs(L.j.pts[k0][0] - p0[0]) < (R[L.j.id].len * 0.05)) k0++;
      var dx0 = L.j.pts[k0][0] - p0[0]; if (!dx0) dx0 = pz[0] - p0[0]; L.face = dx0 < 0 ? -1 : 1;
      L.tilt = 0; L.pend = null; L.t = 0;
      // legs: runs of one way of travel (wagon, then train...), so a short leg is not over in a blink
      var cum = R[L.j.id].cum; L.legs = [];
      for (var i = 0; i < L.j.modes.length; i++) { var lg = L.legs[L.legs.length - 1]; if (lg && lg.m === L.j.modes[i]) lg.d1 = cum[i + 1]; else L.legs.push({ m: L.j.modes[i], d0: cum[i], d1: cum[i + 1] }); }
    });
    var longest = Math.max.apply(null, lines.map(function (L) { return L.len; }));
    var px = longest * (ZOOM ? fitBox(unionBox(ids), 40).s : view.s);   // how far it travels on screen
    var y = byId(ids[0]);
    var base = Math.max(3600, Math.min(11000, 1600 + px * 9));
    trip = { lines: lines, longest: longest, elapsed: 0, base: base, dur: base * SPEED[speed][0], paused: false, done: false, yrs: y.y1 > y.y0 ? [y.y0, y.y1] : null,
             words: ids.reduce(function (n, id) { return n + (byId(id).text || '').split(/\s+/).length; }, 0) };
    // each leg's share of the trip is set once, here; a later change of speed only changes the pace from where it is (Council, 10 Dec 2026)
    lines.forEach(function (L) { L.sh = legShares(L, trip.dur); });
    if (yearEl) { yearEl.hidden = !y.y0; yearEl.textContent = y.y0 || ''; }   // no badge when the date is not a plain year
    syncPause(); kick();
    return true;
  }
  function finishTrip() {
    if (!trip || trip.done) return;   // safe to call again on a finished trip
    trip.elapsed = trip.dur; trip.done = true; routesG.classList.remove('quiet');
    trip.lines.forEach(function (L) { R[L.j.id].g.classList.remove('ghost'); L.trail.remove(); L.cas.remove(); L.trail = null; L.lead.setAttribute('display', 'none'); });
    if (yearEl && trip.yrs) yearEl.textContent = trip.yrs[1];
    card.style.setProperty('--p', 1);
    // time to read the card before the next journey: about a word every 0.11 s, 4 to 12 s, then the speed
    // with reduced motion a tour never moves on by itself: it waits for Next
    if (tour) { tour.wait = still.matches ? 0 : Math.max(4000, Math.min(12000, trip.words * 110)) * SPEED[speed][1]; if (still.matches) tour.paused = true; kick(); }
    syncPause();
  }
  function clearTrip() {
    if (!trip) return;
    trip.lines.forEach(function (L) { if (L.trail) { L.trail.remove(); L.cas.remove(); } L.car.remove(); L.lead.remove(); R[L.j.id].g.classList.remove('ghost'); });
    trip = null; routesG.classList.remove('quiet');
  }
  function drawTrip() {
    if (!trip) return;
    var f = ease(Math.min(1, trip.elapsed / trip.dur)), d = f * trip.longest, t = trip.elapsed;
    card.style.setProperty('--p', f.toFixed(3));
    if (yearEl && trip.yrs && !trip.done) yearEl.textContent = Math.round(trip.yrs[0] + (trip.yrs[1] - trip.yrs[0]) * f);
    trip.lines.forEach(function (L) {
      var j = L.j, dl = legDist(L, f), win = 18 / view.s, here = along(j, dl), a = along(j, Math.max(0, dl - win)), b = along(j, Math.min(L.len, dl + win));
      if (L.trail) { var pp = 'M' + j.pts.slice(0, here.i + 1).concat([here.pt]).map(function (p) { var q = S(p); return q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join('L'); L.trail.setAttribute('d', pp); L.cas.setAttribute('d', pp); }
      var mode = (j.modes && j.modes[here.i]) || 'mark';   // v1.5.0: no recorded way = the plain dot, never walkers (Research Desk, 13 Dec 2026)
      // j.art names a more exact drawing for a mode (an 1840s bark for 'sail', a liner for 'steam'); the mode still decides how it moves
      var sym = (j.art && j.art[mode]) || mode;
      if (sym !== L.mode) { L.use.setAttribute('href', '#v-' + sym); L.mode = sym; }
      var A = S(a.pt), Bp = S(b.pt), xy = S(here.pt), dx = Bp[0] - A[0], dy = Bp[1] - A[1], hyp = Math.hypot(dx, dy) || 1e-6;
      var step = Math.max(0, t - L.t); L.t = t;
      // Heading: it turns round only when the way ahead clearly runs the other way, and keeps doing so for a moment
      // (a third of a second), so bends, switchbacks and straight-north roads no longer make it flip back and forth.
      var across = Math.abs(dx) > hyp * 0.45, want = across ? (dx < 0 ? -1 : 1) : L.face;
      if (want !== L.face) { if (L.pend === null) L.pend = t; else if (t - L.pend > 320) { L.face = want; L.pend = null; } } else L.pend = null;
      // Tilt: a gentle lean with the slope, eased so it never snaps; less when the way is mostly up or down the page
      var sea = mode === 'sail' || mode === 'steam' || mode === 'ship', lim = mode === 'foot' ? 0 : (across ? (sea ? 14 : 18) : 8);
      var aim = Math.max(-lim, Math.min(lim, Math.atan2(dy, Math.abs(dx) || 1e-6) * 180 / Math.PI));
      L.tilt += (aim - L.tilt) * Math.min(1, step / 160 || 1);
      // ships are drawn larger and bolder (founder, 13 Dec 2026: the boats were lost among the lines)
      var left = L.face < 0, tilt = L.tilt * (left ? -1 : 1), k = sea ? 1.75 : mode === 'foot' ? 1.45 : 1.15;
      L.car.classList.toggle('sea', sea);
      // walkers carry the moving dot at their feet; the dot keeps to the line, they walk just above it
      var foot = mode === 'foot' && !trip.done;
      if (foot) { L.lead.removeAttribute('display'); L.lead.setAttribute('cx', xy[0].toFixed(1)); L.lead.setAttribute('cy', xy[1].toFixed(1)); } else L.lead.setAttribute('display', 'none');
      // a forced or indentured journey moves without the playful bob, as on the globe
      var bob = trip.done ? -12 : (j.sober || mode === 'mark') ? 0 : (sea ? Math.sin(t / 260 + L.n) * 1.1 : -Math.abs(Math.sin(t / 110 + L.n)) * 0.9);
      L.car.setAttribute('transform', 'translate(' + xy[0].toFixed(1) + ' ' + (xy[1] + bob - (foot ? 14 : 4)).toFixed(1) + ') rotate(' + tilt.toFixed(1) + ') scale(' + (left ? -k : k) + ' ' + k + ')');
    });
  }
  // where a vehicle is at a point in the trip: each leg gets its share of the time by length, with short legs raised
  // towards about 2.4 s at Medium (4.8 s Slow, 1.8 s Fast) and the long legs giving up the time, so the wagon from Sand
  // Lick to Berea can be watched at every speed (founder, 9 Dec 2026). The raise is a soft floor: shares are evened out
  // afterwards, so a leg lands somewhat under it (measured on the 1908 wagon: 4.8 s, 2.4 s, 1.2 s).
  // The shares are worked out when the trip starts (legShares) and kept, so changing speed mid-trip, or while paused,
  // leaves the vehicle where it is on the route.
  function legShares(L, dur) {
    var lg = L.legs; if (!lg || lg.length < 2) return null;
    var minT = Math.max(1800, 2400 * SPEED[speed][0]), minS = Math.min(0.8 / lg.length, minT / dur);
    var sh = lg.map(function (g) { return Math.max((g.d1 - g.d0) / L.len, minS); }), tot = sh.reduce(function (a, b) { return a + b; }, 0);
    return sh.map(function (x) { return x / tot; });
  }
  function legDist(L, f) {
    var lg = L.legs, sh = L.sh; if (!sh) return f * L.len;
    for (var i = 0, c = 0; i < lg.length; i++) { var w = sh[i]; if (f <= c + w || i === lg.length - 1) return lg[i].d0 + Math.min(1, (f - c) / w) * (lg[i].d1 - lg[i].d0); c += w; }
  }
  function unionBox(ids) {
    var b = [1e9, 1e9, -1e9, -1e9];
    ids.forEach(function (id) { var x = R[id].box; b = [Math.min(b[0], x[0]), Math.min(b[1], x[1]), Math.max(b[2], x[2]), Math.max(b[3], x[3])]; });
    return b;
  }
  // short journeys get a closer look; the whole map comes back for long ones (like the globe's fitZoom)
  function fitTo(ids) {
    var f = fitBox(unionBox(ids), 44); f.s = Math.min(f.s, minS * 4);
    setGoal(f.s < minS * 1.2 ? fitBox(full, 8) : f);
  }

  // ---------- the card ----------
  function block(j) {
    var g = G[j.group], a = document.createElement('article'); a.className = 'jm';
    a.innerHTML = '<p class="j-place"></p><h2></h2><p class="j-ft"></p><p class="j-tx"></p><dl></dl><p class="j-who"></p>';
    var place = a.querySelector('.j-place');
    if (g) { var dot = document.createElement('i'); dot.className = 'gdot'; dot.style.background = g[1]; dot.setAttribute('aria-hidden', 'true'); place.appendChild(dot); }
    // v1.5.0: the top line names the two regions by the place-name rule ("Sweden to North Dakota", never "Värmland to ND")
    var reg = function (t) { return (P(t) || '').split(', ').pop(); };
    var eb = j.eyebrow != null ? j.eyebrow : (j.to && reg(j.from) !== reg(j.to) ? reg(j.from) + ' to ' + reg(j.to) : reg(j.to || j.from));
    place.appendChild(document.createTextNode(eb));
    a.querySelector('h2').textContent = j.title;
    a.querySelector('.j-ft').innerHTML = '<span class="j-yr"></span> · <span></span> <span aria-hidden="true">→</span><span class="sr"> to </span> <span></span>';
    var sp = a.querySelectorAll('.j-ft > span'); sp[0].textContent = j.when; sp[1].textContent = P(j.from); sp[4].textContent = P(j.to);
    if (!j.to) { sp[2].remove(); sp[3].remove(); sp[4].remove(); }   // a stop: one place, no arrow
    a.querySelector('.j-tx').textContent = j.text; if (!j.text) a.querySelector('.j-tx').remove();
    var dl = a.querySelector('dl');
    // v1.0.1: an empty 'How' (Not recorded) says nothing, so it isn't shown (founder, 13 Dec 2026)
    (j.facts || []).filter(function (f) { return !(f[0] === 'How' && f[1] === 'Not recorded'); }).forEach(function (f) { var dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = f[0]; if (f[2]) { var l = document.createElement('a'); l.href = f[2]; l.textContent = f[1]; dd.appendChild(l); } else dd.textContent = f[1]; dl.appendChild(dt); dl.appendChild(dd); });
    // v1.0.1: no 'The way: our best guess, drawn dotted' row on every card; the map key explains the dotted line once (founder, 13 Dec 2026)
    var who = a.querySelector('.j-who');
    j.people.forEach(function (p) { var l = document.createElement('a'); l.href = p.href; l.textContent = p.n; who.appendChild(l); });
    if (!j.people.length) who.remove();
    return a;
  }
  // Previous / Next in an open story (founder, 12 Dec 2026): steps through the list as shown (or through the tour), keyboard reachable
  function pnOrder() { return tour ? tour.ids.slice() : Array.prototype.filter.call(list.querySelectorAll('li'), function (li) { return !li.hidden; }).map(function (li) { return li.firstChild.dataset.id; }); }
  function pnNav(id, title) {
    var order = pnOrder(), i = order.indexOf(id); if (order.length < 2 || i < 0) return null;
    var nav = document.createElement('nav'); nav.className = 'j-pn'; nav.setAttribute('aria-label', 'Other ' + D.unit + 's');
    [['prev', -1, '\u2039 Previous', 'Previous'], ['', 0], ['next', 1, 'Next \u203A', 'Next']].forEach(function (o) {
      if (!o[0]) { var c = document.createElement('span'); c.className = 'j-place j-top'; c.textContent = P(title) || (i + 1) + ' of ' + order.length; nav.appendChild(c); return; }
      var b = document.createElement('button'), to = order[i + o[1]]; b.type = 'button'; b.dataset.k = o[0]; b.textContent = o[2];
      if (!to) { b.disabled = true; b.setAttribute('aria-label', 'No ' + o[3].toLowerCase() + ' ' + D.unit); }
      else {
        b.setAttribute('aria-label', o[3] + ' ' + D.unit + ': ' + byId(to).title);
        b.addEventListener('click', function () {
          if (tour) { tour.i = i + o[1] - 1; tour.paused = false; clearTrip(); nextInTour(); } else choose(to, false);
          var again = card.querySelector('.j-pn [data-k="' + o[0] + '"]:not([disabled])') || card.querySelector('.j-pn button:not([disabled])');
          if (again) again.focus({ preventScroll: true });
        });
      }
      nav.appendChild(b);
    });
    return nav;
  }
  function show(js, title) {
    card.innerHTML = '';
    var nav = js.length === 1 ? pnNav(js[0].id, title) : null;
    if (nav) card.appendChild(nav);
    else if (title) { var p = document.createElement('p'); p.className = 'j-place j-top'; p.textContent = P(title); card.appendChild(p); }
    js.forEach(function (j) { card.appendChild(block(j)); });
    card.hidden = false; card.style.setProperty('--p', still.matches ? 1 : 0);
    // a map that scrolls with the page comes back into view so the journey can be watched; a sticky one stays put
    var how = still.matches ? 'auto' : 'smooth', st = svg.closest('.j-stage');
    if (st && getComputedStyle(st).position === 'static') { var s = st.getBoundingClientRect(); if (s.top < 0 || s.top > innerHeight * 0.5) st.scrollIntoView({ block: 'start', behavior: how }); }
    else { var r = card.getBoundingClientRect(); if (r.top > innerHeight - 60) card.scrollIntoView({ block: 'nearest', behavior: how }); }
  }
  function highlight(ids) {
    sel = ids;
    J.forEach(function (j) { R[j.id].g.classList.toggle('on', ids.indexOf(j.id) >= 0); });
    ids.forEach(function (id) { routesG.appendChild(R[id].g); });
    Array.prototype.forEach.call(list.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', ids.length === 1 && ids[0] === b.dataset.id ? 'true' : 'false'); });
    syncPause();
  }
  // play false: show the journey and its card without moving (a link straight to a journey is not a choice to watch it)
  function choose(id, play) { stopTour(); var j = byId(id); highlight([id]); show([j]); if (play === false) { clearTrip(); card.style.setProperty('--p', 1); if (ZOOM) fitTo([id]); syncPause(); } else startTrip([id]); draw(); }
  function choosePin(p) {
    stopTour(); var ids = p.ids.filter(function (id) { return shown[id]; });
    highlight(ids); show(ids.map(byId), ids.length > 1 ? p.name : ''); clearTrip(); card.style.setProperty('--p', 1); if (ZOOM) fitTo(ids); syncPause(); draw();
  }

  // ---------- the list ----------
  J.forEach(function (j) {
    var li = document.createElement('li'), b = document.createElement('button'), g = G[j.group];
    b.type = 'button'; b.dataset.id = j.id; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<span class="j-t"></span><span class="j-y"></span>';
    if (g) b.style.setProperty('--g', g[1]);
    b.querySelector('.j-t').textContent = j.title; b.querySelector('.j-y').textContent = listLine(j);
    b.addEventListener('click', function () { choose(j.id, false); });   // v1.6.1 (Council M09): choosing a journey opens its story; Play moves it
    li.appendChild(b); list.appendChild(li);
  });

  // ---------- filter by branch ----------
  var showSel = $('show');
  function inGroup(j, g) { return g === 'all' || (j.groups || [j.group]).indexOf(g) >= 0; }
  if (showSel) {
    var o = document.createElement('option'); o.value = 'all'; o.textContent = 'All branches (' + J.length + ')'; showSel.appendChild(o);
    Object.keys(G).forEach(function (g) {
      var n = J.filter(function (j) { return inGroup(j, g); }).length; if (!n) return;
      var o2 = document.createElement('option'); o2.value = g; o2.textContent = G[g][0] + ' (' + n + ')'; showSel.appendChild(o2);
    });
    showSel.addEventListener('change', function () { applyFilter(showSel.value); });
  }
  // g: 'all', one branch key, or a list of branch keys (the archive's branch pills)
  function applyFilter(g) {
    var many = Array.isArray(g) ? (g.length ? g : ['all']) : [g];
    shown = {}; J.forEach(function (j) { if (many.some(function (k) { return inGroup(j, k); })) shown[j.id] = true; });
    J.forEach(function (j) { R[j.id].g.style.display = shown[j.id] ? '' : 'none'; });
    Array.prototype.forEach.call(list.querySelectorAll('li'), function (li) { li.hidden = !shown[li.firstChild.dataset.id]; });
    var n = Object.keys(shown).length, st = $('fstatus'); if (st) st.textContent = 'Showing ' + n + ' ' + D.unit + (n === 1 ? '' : 's');
    if (sel && sel.some(function (id) { return !shown[id]; })) reset(true);
    // a tour keeps going only through the journeys still shown, in the same order; it never picks up new ones
    else if (tour) {
      var cur = tour.ids[tour.i]; tour.ids = tour.ids.filter(function (id) { return shown[id]; }); tour.i = tour.ids.indexOf(cur);
      var top = card.querySelector('.j-top'); if (top && tour.i >= 0) top.textContent = (tour.i + 1) + ' of ' + tour.ids.length;
      syncPause();
    }
    draw();
  }

  // ---------- the rail ----------
  var pauseBtn = $('pause'), replayBtn = $('replay'), zin = $('zoomin'), zout = $('zoomout');
  function syncPause() {
    var running = trip && !trip.done, touring = tour && !tour.paused;
    var moving = running ? !trip.paused : touring;
    pauseBtn.dataset.paused = moving ? 'no' : 'yes';
    var label = moving ? 'Pause' : running ? 'Play' : tour ? (still.matches ? (tour.i + 1 < tour.ids.length ? 'Next ' + D.unit + ', ' + (tour.i + 2) + ' of ' + tour.ids.length : 'Finish') : 'Play') : sel && sel.length && !trip && !still.matches && sel.some(moves) ? (sel.length === 1 ? 'Play this ' + D.unit : 'Play these ' + sel.length + ' ' + D.unit + 's') : 'Play every ' + D.unit + ', oldest first';
    pauseBtn.setAttribute('aria-label', label);
    pauseBtn.title = pauseBtn.getAttribute('aria-label');
    replayBtn.hidden = still.matches || !sel || !sel.length;
  }
  pauseBtn.addEventListener('click', function () {
    if (trip && !trip.done) { trip.paused = !trip.paused; if (tour) tour.paused = trip.paused; syncPause(); kick(); return; }
    if (tour) {
      if (still.matches) { nextInTour(); return; }   // reduced motion: one journey at a time, on request
      tour.paused = !tour.paused; if (!tour.paused && tour.wait <= 0 && (!trip || trip.done)) { nextInTour(); return; }
      syncPause(); kick(); return;
    }
    if (sel && sel.length && !trip && !still.matches && sel.some(moves)) { startTrip(sel); return; }   // a chosen journey plays when asked
    startTour();
  });
  replayBtn.addEventListener('click', function () { if (sel && sel.length) { stopTour(); startTrip(sel); } });
  // the old pages' "Start the trip" and "Set sail": every journey in turn, oldest first, with time to read each
  function startTour() {
    var ids = J.filter(function (j) { return shown[j.id]; }).sort(function (a, b) { return a.y0 - b.y0; }).map(function (j) { return j.id; });
    if (!ids.length) return;
    tour = { ids: ids, i: -1, wait: 0, paused: false }; nextInTour();
  }
  function nextInTour() {
    if (!tour) return;
    tour.i++; if (tour.i >= tour.ids.length) { tour = null; syncPause(); return; }
    var id = tour.ids[tour.i], j = byId(id); highlight([id]); show([j], (tour.i + 1) + ' of ' + tour.ids.length); var moved = startTrip([id]);
    if (still.matches) { tour.wait = 0; tour.paused = true; }
    else if (!moved) tour.wait = Math.max(4000, Math.min(12000, (j.text || '').split(/\s+/).length * 110)) * SPEED[speed][1];   // a stop: time to read it   // no timed change of card while someone reads
    syncPause(); kick();
  }
  function stopTour() { tour = null; }
  function reset(keepFilter) {
    stopTour(); clearTrip(); highlight([]); card.hidden = true; if (yearEl) yearEl.hidden = true;
    setGoal(fitBox(full, 8)); syncPause(); draw();
  }
  $('reset').addEventListener('click', function () { reset(); });
  $('surprise').addEventListener('click', function () {
    var pool = J.filter(function (j) { return shown[j.id] && !(sel && sel.length === 1 && sel[0] === j.id); });
    if (pool.length) choose(pool[Math.floor(Math.random() * pool.length)].id, false);
  });
  function setZoom(s, at) {
    var v = { cx: view.cx, cy: view.cy, s: Math.max(minS, Math.min(maxS, s)) };
    if (at) { v.cx = at[0] - (at[0] - view.cx) * view.s / v.s; v.cy = at[1] - (at[1] - view.cy) * view.s / v.s; }
    goal = null; view = clampView(v); draw();
  }
  function syncZoom() {
    if (!zin) return;
    zin.setAttribute('aria-disabled', view.s >= maxS * 0.999 ? 'true' : 'false');
    zout.setAttribute('aria-disabled', view.s <= minS * 1.001 ? 'true' : 'false');
  }
  if (!ZOOM) { if (zin) zin.hidden = zout.hidden = true; zin = null; }
  if (zin) {
    zin.addEventListener('click', function () { if (zin.getAttribute('aria-disabled') !== 'true') setGoal({ cx: view.cx, cy: view.cy, s: view.s * 1.6 }); });
    zout.addEventListener('click', function () { if (zout.getAttribute('aria-disabled') !== 'true') setGoal({ cx: view.cx, cy: view.cy, s: view.s / 1.6 }); });
  }

  // ---------- speed ----------
  var spBox = $('speed');
  function syncSpeed() { if (!spBox) return; spBox.hidden = still.matches; Array.prototype.forEach.call(spBox.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.speed === speed ? 'true' : 'false'); }); }
  if (spBox) spBox.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-speed]'); if (!b || !SPEED[b.dataset.speed]) return;
    speed = b.dataset.speed; try { localStorage.setItem('ff-journey-speed', speed); } catch (er) {}
    if (trip && !trip.done) { var f = trip.elapsed / trip.dur; trip.dur = trip.base * SPEED[speed][0]; trip.elapsed = f * trip.dur; }
    syncSpeed();
  });
  syncSpeed();

  // ---------- pointer and keys on the map ----------
  var pts = new Map(), drag = null, pinch = null;
  function toWorld(cx, cy) { var r = svg.getBoundingClientRect(); return [(cx - r.left - W / 2) / view.s + view.cx, (cy - r.top - H / 2) / view.s + view.cy]; }
  function spread() { var a = Array.from(pts.values()); return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); }
  svg.addEventListener('pointerdown', function (e) {
    pts.set(e.pointerId, [e.clientX, e.clientY]); goal = null;
    if (pts.size === 2 && ZOOM) { pinch = { d: spread(), s: view.s }; drag = null; }
    else drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, cx: view.cx, cy: view.cy };
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', function (e) {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && pts.size === 2) { setZoom(pinch.s * spread() / pinch.d); return; }
    if (!drag || !ZOOM) return;
    view = clampView({ cx: drag.cx - (e.clientX - drag.sx) / view.s, cy: drag.cy - (e.clientY - drag.sy) / view.s, s: view.s }); draw();
  });
  function up(e) {
    pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
    if (!drag) return;
    var tap = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6; drag = null;
    if (!tap) return;
    var r = svg.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 22;
    pins.forEach(function (p) { if (p.g.getAttribute('display') === 'none') return; var q = S(p.at), d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = p; } });
    if (best) choosePin(best);
  }
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', function (e) { pts.delete(e.pointerId); drag = pinch = null; });
  if (ZOOM) svg.addEventListener('wheel', function (e) { e.preventDefault(); setZoom(view.s * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), toWorld(e.clientX, e.clientY)); }, { passive: false });
  svg.addEventListener('keydown', function (e) {
    var k = e.key, step = (e.shiftKey ? 120 : 40) / view.s;
    if (!ZOOM) return;
    if (k === '+' || k === '=') setGoal({ cx: view.cx, cy: view.cy, s: view.s * 1.6 });
    else if (k === '-' || k === '_') setGoal({ cx: view.cx, cy: view.cy, s: view.s / 1.6 });
    else if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      view = clampView({ cx: view.cx + (k === 'ArrowLeft' ? -step : k === 'ArrowRight' ? step : 0), cy: view.cy + (k === 'ArrowUp' ? -step : k === 'ArrowDown' ? step : 0), s: view.s }); draw();
    } else return;
    e.preventDefault();
  });
  // moving content stops when someone reaches for the page (WCAG 2.2.2): any focus outside the rail pauses a tour
  document.addEventListener('focusin', function (e) { if (tour && !tour.paused && !e.target.closest('.j-ctl')) { tour.paused = true; if (trip) trip.paused = true; syncPause(); } });
  // reduced motion switched on: the moving journey jumps to its end and any tour waits for Next; switched off: nothing restarts until Play
  still.addEventListener && still.addEventListener('change', function () {
    if (still.matches) { goal = null; if (trip && !trip.done) finishTrip(); if (tour) { tour.paused = true; tour.wait = 0; } }
    else if (tour) tour.paused = true;
    syncPause(); syncSpeed(); draw();
  });

  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); view = clampView(view); draw(); }, 100); });
  measure(); applyFilter('all'); syncPause(); draw();
  // the key and speed row can wrap once the web fonts arrive: measure again then, so the map still fits above the fold
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); view = clampView(view); draw(); });
  // a link can open one journey: ?j=<id>
  var q = new URLSearchParams(location.search), want = q.get('j') || q.get('trip') || q.get('boat');
  window.JM = { filter: applyFilter };
  if (window.JM_READY) window.JM_READY(window.JM);
  if (want && byId(want) && shown[want]) choose(want, false);
})();
