/* Migrations globe: drag or use arrow keys to turn it, pick a pin or a migration in the list.
   Picking one plays the journey: a ship, train, wagon, car or walker moves along the route while the globe
   follows and the years tick by (Halley, 7 Dec 2026, 4:22 pm PT). Pause, replay, and with reduced motion
   the whole route shows at once with nothing moving.
   Self-hosted: d3-geo-lite.js and land-110m.json sit beside this file. Honours prefers-reduced-motion. */
(function () {
  var BASE = (document.currentScript && document.currentScript.src) || location.href;
  var P = window.FF_PLACES, M = window.FF_MIGRATIONS, d3 = window.d3g;
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('globe');
  var card = document.getElementById('card');
  var list = document.getElementById('mlist');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var R = 196, C = 200;
  var proj = d3.geoOrthographic().scale(R).translate([C, C]).clipAngle(90).precision(0.4);
  var path = d3.geoPath(proj);
  var rot = [20, -22];             // start over the Atlantic
  var target = null, spin = false, vel = [0, 0], selected = null, landGeo = null;
  var zoom = 1, ZMIN = 1, ZMAX = 8;
  var shownIds = {}, pinShown = {};   // the filter: highlights by default, or a region, a country, or all

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var sphere = el('path', {class: 'g-sea'}, svg);
  var grat = el('path', {class: 'g-grat'}, svg);
  var land = el('path', {class: 'g-land'}, svg);
  var routesG = el('g', {class: 'g-routes'}, svg);
  var trailsG = el('g', {class: 'g-trails'}, svg);
  var pinsG = el('g', {class: 'g-pins'}, svg);
  var carsG = el('g', {class: 'g-cars', 'aria-hidden': 'true'}, svg);
  var gratGeo = d3.geoGraticule10();
  // Place name on hover. Our own label, set below the pin, so it never covers the pin or a vehicle resting on it (the browser's own tooltip did)
  var labG = el('g', {class: 'g-lab', 'aria-hidden': 'true', display: 'none'}, svg), labBox = el('rect', {rx: 4}, labG), labTx = el('text', {'text-anchor': 'middle'}, labG), labFor = null;
  function placeLab() {
    var g = labFor && pinEls[labFor];
    if (!g || g.getAttribute('display') === 'none') { labG.setAttribute('display', 'none'); return; }
    labG.removeAttribute('display');
    var xy = proj(P[labFor].at), w = labTx.getComputedTextLength() + 12, x = Math.max(w / 2 + 2, Math.min(398 - w / 2, xy[0]));
    // Below the pin, or above the space a resting vehicle takes: whichever covers fewer other pins
    function hits(y) { var n = y < 2 || y > 380 ? 99 : 0; Object.keys(P).forEach(function (id) { if (id === labFor || pinEls[id].getAttribute('display') === 'none') return; var q = proj(P[id].at); if (Math.abs(q[0] - x) < w / 2 + 6 && q[1] > y - 6 && q[1] < y + 24) n++; }); return n; }
    var yb = xy[1] + 13, ya = xy[1] - 50, y = hits(ya) < hits(yb) ? ya : yb;
    labBox.setAttribute('x', (x - w / 2).toFixed(1)); labBox.setAttribute('y', y.toFixed(1)); labBox.setAttribute('width', w.toFixed(1)); labBox.setAttribute('height', 18);
    labTx.setAttribute('x', x.toFixed(1)); labTx.setAttribute('y', (y + 13).toFixed(1));
  }
  function showLab(id) { if (id === labFor) return; labFor = id; if (id) labTx.textContent = P[id].name; placeLab(); }
  svg.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') showLab(nearestPin(e.clientX, e.clientY)); });   // the closest pin, as a tap picks it
  svg.addEventListener('pointerleave', function () { showLab(null); });

  // Routes: one path per migration (MultiLineString of great-circle legs)
  var routeEls = {};
  M.forEach(function (m) {
    var lines = m.route.map(function (stops) { return stops; });
    routeEls[m.id] = {geo: {type: 'MultiLineString', coordinates: lines}, el: el('path', {class: 'g-route'}, routesG)};
  });
  // Pins
  var pinEls = {};
  Object.keys(P).forEach(function (id) {
    var g = el('g', {class: 'g-pin', 'data-place': id}, pinsG);
    el('circle', {r: 26, class: 'g-hit'}, g);
    el('circle', {r: 5.5, class: 'g-dot'}, g);
    pinEls[id] = g;
  });

  function draw() {
    proj.rotate([rot[0], rot[1]]).scale(R * zoom);
    sphere.setAttribute('d', path({type: 'Sphere'}));
    grat.setAttribute('d', path(gratGeo));
    if (landGeo) land.setAttribute('d', path(landGeo));
    var centre = [-rot[0], -rot[1]];
    M.forEach(function (m) { routeEls[m.id].el.setAttribute('d', shownIds[m.id] ? path(routeEls[m.id].geo) || '' : ''); });
    Object.keys(P).forEach(function (id) {
      var at = P[id].at, g = pinEls[id];
      if (!pinShown[id] || d3.geoDistance(at, centre) > Math.PI / 2 - 0.02) { g.setAttribute('display', 'none'); return; }
      var xy = proj(at);
      g.removeAttribute('display');
      g.setAttribute('transform', 'translate(' + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1) + ')');
    });
    drawTrip(centre);
    placeLab();
  }

  // Animation loop: auto-turn until the visitor touches it, glide to a selection, coast after a drag
  var dragging = false, last = 0;
  function frame(t) {
    var dt = last ? Math.min(t - last, 50) : 16; last = t;
    var moved = false;
    if (trip && !trip.paused && !trip.done) {
      trip.elapsed += dt;
      var lead = tripPoint(trip.lead, ease(Math.min(1, trip.elapsed / trip.dur)));
      if (trip.follow && !dragging) {
        var fl = ((-lead[0] - rot[0] + 540) % 360) - 180, fp = clampLat(-lead[1]) - rot[1], kf = Math.min(1, dt / 380);
        rot[0] += fl * kf; rot[1] += fp * kf;
      }
      if (trip.elapsed >= trip.dur) finishTrip();
      draw();
      requestAnimationFrame(frame);
      return;
    }
    if (target) {
      var dl = ((target[0] - rot[0] + 540) % 360) - 180, dp = target[1] - rot[1];
      if (Math.abs(dl) < 0.3 && Math.abs(dp) < 0.3) { rot = target.slice(); target = null; }
      else { var k = Math.min(1, dt / 160); rot[0] += dl * k; rot[1] += dp * k; }
      moved = true;
    } else if (!dragging && (Math.abs(vel[0]) > 0.01 || Math.abs(vel[1]) > 0.01)) {
      rot[0] += vel[0] * dt; rot[1] = clampLat(rot[1] + vel[1] * dt);
      vel[0] *= 0.92; vel[1] *= 0.92; moved = true;
    } else if (spin && !dragging) {
      rot[0] += 0.006 * dt; moved = true;
    }
    if (moved) draw();
    requestAnimationFrame(frame);
  }
  function clampLat(v) { return Math.max(-70, Math.min(70, v)); }
  var pauseBtn = document.getElementById('pause');
  function stopSpin() { spin = false; syncPause(); }
  var replayBtn = document.getElementById('replay');
  var yearEl = document.getElementById('year');
  function syncPause() {
    if (!pauseBtn) return;
    pauseBtn.hidden = still.matches;
    var running = trip && !trip.done;
    var moving = running ? !trip.paused : spin;
    pauseBtn.dataset.paused = moving ? 'no' : 'yes';
    pauseBtn.setAttribute('aria-label', running ? (moving ? 'Pause the journey' : 'Play the journey') : (moving ? 'Pause the globe' : 'Spin the globe'));
    if (replayBtn) replayBtn.hidden = still.matches || !selected || !selected.length;
  }
  if (pauseBtn) pauseBtn.addEventListener('click', function () {
    if (trip && !trip.done) { trip.paused = !trip.paused; if (!trip.paused) trip.follow = true; syncPause(); return; }
    spin = !spin && !still.matches; target = null; vel = [0, 0]; syncPause();
  });
  if (replayBtn) replayBtn.addEventListener('click', function () { if (selected && selected.length) startTrip(selected); });
  // Moving content stops as soon as someone reaches for the page (WCAG 2.2.2)
  document.addEventListener('focusin', function (e) { if (e.target !== pauseBtn) stopSpin(); });
  svg.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') stopSpin(); });
  still.addEventListener && still.addEventListener('change', function () { if (still.matches) { spin = false; vel = [0, 0]; if (target) { rot = target; target = null; } clearTimeout(zoomBack); zoomBack = null; if (trip) finishTrip(); draw(); } syncPause(); });   // reduced motion switched on: every automatic movement stops at once, including a glide or a pending zoom-out

  function goTo(lonlat) {
    var r = [-lonlat[0], clampLat(-lonlat[1])];
    if (still.matches) { rot = r; target = null; draw(); } else target = r;
  }

  // Dragging (mouse, touch, pen). A press that barely moves is a tap on a pin.
  var start = null, prev = null, prevT = 0, pts = new Map(), pinch0 = null;
  function spread() { var a = Array.from(pts.values()); return Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); }
  svg.addEventListener('pointerdown', function (e) {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { pinch0 = {d: spread(), z: zoom}; dragging = false; }
    stopSpin(); target = null; vel = [0, 0]; if (trip) trip.follow = false;
    start = prev = [e.clientX, e.clientY]; prevT = e.timeStamp; dragging = pts.size < 2;
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', function (e) {
    if (pts.has(e.pointerId)) pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2 && pinch0) { setZoom(pinch0.z * spread() / pinch0.d); return; }
    if (!dragging) return;
    if (pts.size > 1) return;
    var s = 90 / (svg.getBoundingClientRect().width / 2) / zoom;  // degrees per pixel
    var dx = e.clientX - prev[0], dy = e.clientY - prev[1], dt = Math.max(1, e.timeStamp - prevT);
    rot[0] += dx * s; rot[1] = clampLat(rot[1] - dy * s);
    vel = still.matches ? [0, 0] : [dx * s / dt, -dy * s / dt];
    prev = [e.clientX, e.clientY]; prevT = e.timeStamp;
    draw();
  });
  function end(e) {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch0 = null;
    if (!dragging) return;
    dragging = false;
    var far = Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6;
    if (far) return;
    vel = [0, 0];
    var pid = nearestPin(e.clientX, e.clientY);
    if (pid) choosePlace(pid);
  }
  // A tap picks the closest visible pin centre, so pins that sit close together can each be reached
  function nearestPin(cx, cy) {
    var box = svg.getBoundingClientRect(), k = 400 / box.width, best = null, bd = 22;
    var x = (cx - box.left) * k, y = (cy - box.top) * k, centre = [-rot[0], -rot[1]];
    Object.keys(P).forEach(function (id) {
      if (!pinShown[id] || pinEls[id].getAttribute('display') === 'none') return;
      if (d3.geoDistance(P[id].at, centre) > Math.PI / 2 - 0.02) return;
      var xy = proj(P[id].at), dd = Math.hypot(xy[0] - x, xy[1] - y);
      if (dd < bd) { bd = dd; best = id; }
    });
    return best;
  }
  // Zoom: wheel or trackpad pinch, two-finger pinch, + and - buttons and keys
  var zoomBack = null;
  function setZoom(z, auto) { clearTimeout(zoomBack); zoomBack = null; if (!auto) autoZoomed = false; zoom = Math.max(ZMIN, Math.min(ZMAX, z)); syncZoom(); draw(); }
  // A couple of seconds after a zoomed-in journey ends, ease back out to the whole globe (Halley, 7 Dec 6:55 pm PT).
  // Any zoom by hand, or a new journey, cancels it.
  function zoomOutSoon() {
    clearTimeout(zoomBack);
    zoomBack = setTimeout(function step() {
      if (zoom <= 1.01) { zoom = 1; zoomBack = null; syncZoom(); draw(); return; }
      zoom = 1 + (zoom - 1) * 0.9; syncZoom(); draw();
      zoomBack = setTimeout(step, 16);
    }, 2000);
  }
  var zin = document.getElementById('zoomin'), zout = document.getElementById('zoomout');
  // aria-disabled, not disabled, so focus stays on the button at the limit (06)
  function syncZoom() {
    if (zin) zin.setAttribute('aria-disabled', zoom >= ZMAX - 1e-6 ? 'true' : 'false');
    if (zout) zout.setAttribute('aria-disabled', zoom <= ZMIN + 1e-6 ? 'true' : 'false');
  }
  if (zin) zin.addEventListener('click', function () { stopSpin(); setZoom(zoom * 1.6); });
  if (zout) zout.addEventListener('click', function () { setZoom(zoom / 1.6); });
  svg.addEventListener('wheel', function (e) {
    e.preventDefault(); stopSpin();
    setZoom(zoom * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }, {passive: false});
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', function (e) { dragging = false; pts.delete(e.pointerId); pinch0 = null; });

  // Keyboard on the globe itself
  svg.addEventListener('keydown', function (e) {
    var k = e.key, step = (e.shiftKey ? 30 : 10) / zoom;
    if (k === '+' || k === '=') { setZoom(zoom * 1.6); e.preventDefault(); return; }
    if (k === '-' || k === '_') { setZoom(zoom / 1.6); e.preventDefault(); return; }
    if (k === 'ArrowLeft') rot[0] -= step; else if (k === 'ArrowRight') rot[0] += step;
    else if (k === 'ArrowUp') rot[1] = clampLat(rot[1] - step); else if (k === 'ArrowDown') rot[1] = clampLat(rot[1] + step);
    else return;
    e.preventDefault(); stopSpin(); target = null; vel = [0, 0]; if (trip) trip.follow = false; draw();
  });

  // The list (keyboard and screen-reader route to everything on the globe)
  var cameFrom = null;   // where the page was scrolled to when a journey was picked from the list, for "Back to journeys"
  M.forEach(function (m) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.dataset.id = m.id;
    b.innerHTML = '<span class="t"></span><span class="y"></span>';
    b.querySelector('.t').textContent = m.title;
    b.querySelector('.y').textContent = m.years;
    b.addEventListener('click', function () { cameFrom = {y: window.scrollY}; chooseMigration(m.id, true); });
    li.appendChild(b); list.appendChild(li);
  });

  // ---- Reset and Surprise me ----
  var START = rot.slice();
  var resetBtn = document.getElementById('reset'), surprise = document.getElementById('surprise');
  if (resetBtn) resetBtn.addEventListener('click', function () {
    clearTrip(); highlight([], null); card.hidden = true; teachAbout('');
    vel = [0, 0]; zoom = 1; syncZoom();
    if (still.matches) { rot = START.slice(); target = null; draw(); } else { target = START.slice(); spin = false; }   // no idle spin: the globe turns by itself only when someone presses Spin (Halley, 10 Dec 2026, 8:40 pm PT)
    syncPause();
  });
  if (surprise) surprise.addEventListener('click', function () {
    var pool = M.filter(function (m) { return shownIds[m.id] && !m.separateView && !(selected && selected.length === 1 && selected[0] === m.id); });
    if (!pool.length) return;
    chooseMigration(pool[Math.floor(Math.random() * pool.length)].id, true);
  });

  // ---- Filter ----
  var showSel = document.getElementById('show'), showAll = document.getElementById('showall');
  var regions = [], countries = [];
  M.forEach(function (m) {
    (m.regions || []).forEach(function (r) { if (regions.indexOf(r) < 0) regions.push(r); });
    (m.countries || []).forEach(function (c) { if (countries.indexOf(c) < 0) countries.push(c); });
  });
  regions.sort(); countries.sort(function (a, b) { return a.localeCompare(b); });
  function opt(parent, value, label) { var o = document.createElement('option'); o.value = value; o.textContent = label; parent.appendChild(o); }
  function count(f) { return M.filter(f).length; }
  // Forced journeys are no longer hidden (Halley, 9 Dec 2026, 10:48 pm PT): every route shows under All, its region, its era and its kind.
  // They are still never a highlight, and the dice button still skips entries marked separateView, so nobody lands on one by surprise.
  function test(v) {
    if (v === 'all') return function () { return true; };
    if (v.indexOf('r:') === 0) return function (m) { return (m.regions || []).indexOf(v.slice(2)) >= 0; };
    if (v.indexOf('k:') === 0) return function (m) { return (m.kind || []).indexOf(v.slice(2)) >= 0; };
    if (v.indexOf('e:') === 0) return function (m) { return m.era === v.slice(2); };
    if (v.indexOf('c:') === 0) return function (m) { return (m.countries || []).indexOf(v.slice(2)) >= 0; };
    return function (m) { return m.featured; };
  }
  if (showSel) {
    opt(showSel, 'feat', 'Highlights (' + count(test('feat')) + ')');
    opt(showSel, 'all', 'All migrations (' + count(test('all')) + ')');
    var gr = document.createElement('optgroup'); gr.label = 'Region'; showSel.appendChild(gr);
    regions.forEach(function (r) { opt(gr, 'r:' + r, r + ' (' + count(test('r:' + r)) + ')'); });
    // Kind of move and era, so the set can be read by what happened to people and when (Council, 7 Dec 2026)
    var KINDS = ['Settling new lands', 'For work or land', 'Recruited or contract labour', 'Escaping hunger, violence or persecution', 'Indenture', 'Forced by a state or by enslavement'];
    var ERAS = ['Deep past', 'Ancient and medieval, to 1500', '1500 to 1800', 'The 1800s', 'The 1900s'];
    // Menu order: Region, Era, then Kind of move with the forced view as its last option (Halley, 8 Dec 2026, 9:48 am PT)
    var ge = document.createElement('optgroup'); ge.label = 'Era'; showSel.appendChild(ge);
    ERAS.forEach(function (e) { if (count(test('e:' + e))) opt(ge, 'e:' + e, e + ' (' + count(test('e:' + e)) + ')'); });
    var gk = document.createElement('optgroup'); gk.label = 'Kind of move'; showSel.appendChild(gk);
    KINDS.forEach(function (k) { if (count(test('k:' + k))) opt(gk, 'k:' + k, k + ' (' + count(test('k:' + k)) + ')'); });
    // Regions only, no countries (Halley, 7 Dec 5:39 pm PT); picking one turns the globe to face it
    showSel.addEventListener('change', function () { applyFilter(showSel.value); faceRegion(showSel.value); });
  }
  if (showAll) { showAll.textContent = 'Show all ' + count(test('all')); showAll.addEventListener('click', function () { if (showSel) { showSel.value = 'all'; showSel.focus(); } applyFilter('all'); }); }
  var REGION_AT = {Africa: [20, 2], Americas: [-75, 8], Asia: [95, 28], Europe: [14, 50], 'Middle East': [45, 30], Oceania: [150, -22]};
  function faceRegion(v) {
    var at = v.indexOf('r:') === 0 && REGION_AT[v.slice(2)];
    if (!at) return;
    stopSpin(); vel = [0, 0]; if (trip) trip.follow = false;
    goTo(at);
  }
  function applyFilter(v) {
    var f = test(v);
    shownIds = {};
    M.forEach(function (m) { if (f(m)) shownIds[m.id] = true; });
    syncPins();
    Array.prototype.forEach.call(list.querySelectorAll('li'), function (li) { li.hidden = !shownIds[li.firstChild.dataset.id]; });
    if (showAll) showAll.setAttribute('aria-pressed', v === 'all' ? 'true' : 'false');
    var st = document.getElementById('fstatus');
    if (st && showSel) st.textContent = 'Showing ' + Object.keys(shownIds).length + ' migrations';
    if (selected && selected.some(function (id) { return !shownIds[id]; })) { clearTrip(); highlight([], null); card.hidden = true; }
    draw();
  }

  // Pins mark where journeys begin; a picked journey also shows where it went (Halley, 4:57 pm PT)
  function syncPins() {
    pinShown = {};
    M.forEach(function (m) { if (shownIds[m.id]) pinShown[m.places[0]] = true; });
    (selected || []).forEach(function (id) { byId(id).places.forEach(function (p) { pinShown[p] = true; }); });
  }

  function byId(id) { for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i]; }
  function block(m) {
    var a = document.createElement('article');
    a.className = 'mig';
    a.innerHTML = '<h2></h2><p class="yr"></p><p class="kd"></p><p class="ft"></p><p class="tx"></p><p class="how"></p><p class="src"></p>';
    a.querySelector('h2').textContent = m.title;
    a.querySelector('.yr').textContent = m.years;
    var kd = a.querySelector('.kd');
    if (m.kind && m.kind.length) kd.textContent = m.kind.join(' · '); else kd.remove();
    // The drawn journey in words, for anyone who cannot see or follow the animation, and a plain statement that the line is illustrative
    var MODE_WORDS = {foot: 'on foot', canoe: 'by canoe', sail: 'by sailing ship', steam: 'by steamship', ship: 'by ship', train: 'by train', wagon: 'by wagon', car: 'by car', plane: 'by plane', mark: 'as a plain marker'};
    var seen = [];
    (m.modes || []).forEach(function (line) { line.forEach(function (md) { if (seen.indexOf(md) < 0) seen.push(md); }); });
    if (seen.length > 1 && seen.indexOf('mark') >= 0) { seen.splice(seen.indexOf('mark'), 1); seen.push('mark'); }   // mixed journey: the plain marker comes last, with its reason
    var words = seen.map(function (md) { return md === 'mark' && seen.length > 1 ? 'as a plain marker where the sources do not say how people travelled' : (MODE_WORDS[md] || md); });
    var said = words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0];
    a.querySelector('.how').textContent = 'On the globe this journey is shown ' + said + '. The line shows the general direction, not a recorded route.';
    a.querySelector('.ft').innerHTML = '<span></span> <span aria-hidden="true">→</span><span class="sr"> to </span> <span></span>';
    var sp = a.querySelectorAll('.ft span');
    sp[0].textContent = m.from; sp[3].textContent = m.to;
    a.querySelector('.tx').textContent = m.text;
    if (m.image) {   // Halley's picks, self-hosted; credit and licence shown with every picture
      var fig = document.createElement('figure'), im = document.createElement('img'), fc = document.createElement('figcaption');
      im.src = new URL(m.image.file, BASE).href; im.alt = m.image.alt; im.width = m.image.w; im.height = m.image.h; im.loading = 'lazy';
      fc.appendChild(document.createTextNode(m.image.caption + ' ' + m.image.credit + '. '));
      var la = document.createElement('a'); la.href = m.image.licenceUrl; la.textContent = m.image.licence; fc.appendChild(la);
      fc.appendChild(document.createTextNode(', '));
      var sa = document.createElement('a'); sa.href = m.image.source; sa.textContent = 'Wikimedia Commons'; fc.appendChild(sa);
      fig.appendChild(im); fig.appendChild(fc);
      a.insertBefore(fig, a.querySelector('.tx'));
      if (m.image.context) { var cx = document.createElement('p'); cx.className = 'ctx'; cx.textContent = m.image.context; a.insertBefore(cx, a.querySelector('.tx')); }   // what the picture shows, in words checked by Research; beside the caption, not in it
    }
    var src = a.querySelector('.src');
    src.textContent = m.sources.length > 1 ? 'Sources: ' : 'Source: ';
    m.sources.forEach(function (s, i) {
      if (i) src.appendChild(document.createTextNode(', '));
      var link = document.createElement('a');
      link.href = s.url; link.textContent = s.label;
      src.appendChild(link);
    });
    // every migration has a flat close-up map of its own, at /migrations/<id>/ (Halley, 7 Dec 2026, 7:47 pm PT)
    var more = document.createElement('p'), ml = document.createElement('a');
    more.className = 'more'; ml.href = new URL(m.id + '/', BASE).href; ml.textContent = 'See it close up';
    ml.addEventListener('click', function (e) {   // remember the page only when this tab itself leaves for the close-up, not for a link opened in a new tab or window
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      try { sessionStorage.setItem('ff-globe-return', JSON.stringify({id: m.id, y: window.scrollY, show: showSel ? showSel.value : 'feat', t: Date.now()})); } catch (er) {}
    });
    more.appendChild(ml); if (m.closeup !== false) a.appendChild(more);   // closeup: false until that journey's close-up page is built
    return a;
  }
  function highlight(ids, placeId) {
    selected = ids;
    M.forEach(function (m) { routeEls[m.id].el.classList.toggle('on', ids.indexOf(m.id) >= 0); });
    // bring selected routes to the top
    ids.forEach(function (id) { routesG.appendChild(routeEls[id].el); });
    Object.keys(pinEls).forEach(function (p) {
      var inSel = ids.some(function (id) { return byId(id).places.indexOf(p) >= 0; });
      pinEls[p].classList.toggle('on', inSel);
      pinEls[p].classList.toggle('here', p === placeId);
    });
    Array.prototype.forEach.call(list.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', ids.length === 1 && ids[0] === b.dataset.id ? 'true' : 'false');
    });
    syncPins();
    syncPause();
  }
  var quietShow = false;   // true while a returning visit is put back where it was, so the card does not scroll the page
  function show(nodes, title) {
    card.innerHTML = '';
    if (title) { var p = document.createElement('p'); p.className = 'place'; p.textContent = title; card.appendChild(p); }
    nodes.forEach(function (n) { card.appendChild(n); });
    card.hidden = false;
    card.style.setProperty('--p', still.matches ? 1 : 0);
    var r = card.getBoundingClientRect();
    if (!quietShow && (r.top < 0 || r.top > innerHeight - 80)) card.scrollIntoView({block: 'start', behavior: still.matches ? 'auto' : 'smooth'});
  }
  // The "Teach us" email names what the visitor was looking at
  var teach = document.getElementById('teach');
  function teachAbout(what) {
    if (teach) teach.href = 'mailto:ribbit@fourfrogs.family?subject=' + encodeURIComponent(what ? 'Migrations globe: ' + what : 'Migrations globe');
  }
  function chooseMigration(id, fromList) {
    var m = byId(id); stopSpin(); teachAbout(m.title);
    if (!fromList) cameFrom = null;
    highlight([id], null);
    var node = block(m); node.insertBefore(navRow(id), node.querySelector('.more'));
    show([node]);
    if (!startTrip([id])) goTo(mid(m));
  }
  // Under every journey: the way back to the list, and the next journey in the list as it is filtered now (Halley, 9 Dec 2026)
  function shownOrder() { return M.filter(function (m) { return shownIds[m.id]; }).map(function (m) { return m.id; }); }
  function listButton(id) { return list.querySelector('button[data-id="' + id + '"]'); }
  function navRow(id) {
    var p = document.createElement('p'); p.className = 'nav';
    var back = document.createElement('button'); back.type = 'button'; back.className = 'nav-back'; back.textContent = '\u2190 Back to journeys';
    back.addEventListener('click', function () {
      var b = listButton(id), auto = still.matches ? 'auto' : 'smooth';
      if (cameFrom) window.scrollTo({top: cameFrom.y, behavior: auto}); else if (b) b.scrollIntoView({block: 'center', behavior: auto});
      if (b) b.focus({preventScroll: true});
    });
    p.appendChild(back);
    var ids = shownOrder(), i = ids.indexOf(id);
    if (ids.length > 1) {
      var nid = ids[(i + 1) % ids.length], next = document.createElement('button');
      next.type = 'button'; next.className = 'nav-next'; next.textContent = 'Next journey \u2192';
      next.setAttribute('aria-label', 'Next journey: ' + byId(nid).title);
      next.addEventListener('click', function () {
        var keep = cameFrom; chooseMigration(nid, true); cameFrom = keep;
        var nb = card.querySelector('.nav-next'); if (nb) nb.focus({preventScroll: true});
      });
      p.appendChild(next);
    }
    return p;
  }
  function choosePlace(pid) {
    var ms = M.filter(function (m) { return shownIds[m.id] && m.places[0] === pid; });
    if (!ms.length) ms = M.filter(function (m) { return shownIds[m.id] && m.places.indexOf(pid) >= 0; });
    stopSpin(); teachAbout(P[pid].name);
    highlight(ms.map(function (m) { return m.id; }), pid);
    show(ms.map(block), P[pid].name);
    if (!startTrip(ms.map(function (m) { return m.id; }))) goTo(P[pid].at);
  }
  // Centre of a migration: the midpoint of its first leg, from start to finish
  function mid(m) {
    var leg = m.route[0];
    return d3.geoInterpolate(leg[0], leg[leg.length - 1])(0.5);
  }

  // ---- Journeys: each route line is a list of stops, each stretch between stops has a mode ----
  var trip = null;
  var PACE = {slow: 1.7, medium: 1, fast: 0.55}, pace = 'medium';   // Slow / Medium / Fast, the same three words as the other maps
  var speedSel = document.getElementById('speed');
  // One speed preference for the globe and the close-up maps: localStorage 'ff-journey-speed' = slow | normal | fast (the close-ups' key and words; Medium here is "normal" there)
  var SPEED_KEY = 'ff-journey-speed';
  try { var sv = localStorage.getItem(SPEED_KEY); sv = sv === 'normal' ? 'medium' : sv; if (PACE[sv]) { pace = sv; if (speedSel) speedSel.value = sv; } } catch (er) {}
  if (speedSel) speedSel.addEventListener('change', function () {
    var was = PACE[pace]; pace = PACE[speedSel.value] ? speedSel.value : 'medium';
    try { localStorage.setItem(SPEED_KEY, pace === 'medium' ? 'normal' : pace); } catch (er) {}
    if (trip && !trip.done) { var k = PACE[pace] / was; trip.dur *= k; trip.elapsed *= k; }
  });
  var SPEED = 3000;   // ms per radian of travel (about 6,400 km)
  function ease(x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
  function prepLine(stops, modes) {
    var cum = [0], legs = [];
    for (var i = 0; i < stops.length - 1; i++) {
      legs.push(d3.geoInterpolate(stops[i], stops[i + 1]));
      cum.push(cum[i] + d3.geoDistance(stops[i], stops[i + 1]));
    }
    return {stops: stops, modes: modes, legs: legs, cum: cum, len: cum[cum.length - 1]};
  }
  // Where a line is at distance d (radians from its start): point, stretch index
  function along(L, d) {
    d = Math.max(0, Math.min(L.len, d));
    for (var i = 0; i < L.legs.length; i++) {
      var a = L.cum[i], b = L.cum[i + 1];
      if (d <= b || i === L.legs.length - 1) return {pt: L.legs[i](b > a ? (d - a) / (b - a) : 1), i: i};
    }
  }
  function tripPoint(L, f) { return along(L, f * trip.longest - L.off).pt; }
  function years(m) {
    var y = (m.years.match(/\d{4}/g) || []).map(Number);   // "1845–1855" ticks; "1908" and "1930s" stay still
    return y.length > 1 ? y : null;
  }
  // Short journeys (a valley, a few hundred km) get a closer look; long ones go back to the whole globe
  var autoZoomed = false;
  function fitZoom(ids) {
    var span = 0;
    ids.forEach(function (id) { byId(id).route.forEach(function (stops) { stops.forEach(function (s) { span = Math.max(span, d3.geoDistance(byId(ids[0]).route[0][0], s)); }); }); });
    var want = span ? Math.min(4, 0.6 / span) : 1;
    if (want >= 1.5) { setZoom(want, true); autoZoomed = true; }
    else if (autoZoomed || zoomBack) { autoZoomed = false; setZoom(1); }   // also when a zoom-back is still pending (06)
  }
  function startTrip(ids) {
    clearTrip();
    fitZoom(ids);
    if (still.matches) return false;
    var lines = [];
    ids.forEach(function (id) {
      var m = byId(id);
      m.route.forEach(function (stops, li) {
        var L = prepLine(stops, (m.modes && m.modes[li]) || []);
        L.trail = el('path', {class: 'g-trail'}, trailsG);
        L.car = el('g', {class: 'g-car'}, carsG);
        L.use = el('use', {x: -12, y: -10}, L.car);
        L.mode = null; L.m = m; L.off = 0;
        // a branch sets off when the line it leaves from reaches the fork
        lines.forEach(function (P0) {
          if (P0.m !== m) return;
          P0.stops.forEach(function (st, k) { if (st[0] === stops[0][0] && st[1] === stops[0][1] && k) L.off = P0.off + P0.cum[k]; });
        });
        lines.push(L);
        routeEls[id].el.classList.add('ghost');
      });
    });
    var longest = Math.max.apply(null, lines.map(function (L) { return L.off + L.len; }));
    // the camera follows the longest line of the first migration
    var first = lines.filter(function (L) { return L.m.id === ids[0]; });
    var lead = first.reduce(function (a, b) { return b.len > a.len ? b : a; });
    trip = {lines: lines, lead: lead, longest: longest, elapsed: 0, dur: Math.max(3200, Math.min(12000, 1800 + SPEED * longest)) * PACE[pace],
            follow: true, paused: false, done: false, yrs: years(byId(ids[0]))};
    target = null; vel = [0, 0];
    if (yearEl) { yearEl.hidden = !trip.yrs; if (trip.yrs) yearEl.textContent = trip.yrs[0]; }
    syncPause();
    return true;
  }
  function finishTrip() {
    if (!trip) return;
    trip.elapsed = trip.dur; trip.done = true;
    trip.lines.forEach(function (L) { routeEls[L.m.id].el.classList.remove('ghost'); if (L.trail) { L.trail.remove(); L.trail = null; } });   // safe to call again on a finished journey
    if (yearEl && trip.yrs) yearEl.textContent = trip.yrs[1];
    if (still.matches) clearTrip();
    else if (autoZoomed) { autoZoomed = false; zoomOutSoon(); }
    syncPause();
  }
  function clearTrip() {
    if (!trip) return;
    trip.lines.forEach(function (L) { if (L.trail) L.trail.remove(); L.car.remove(); routeEls[L.m.id].el.classList.remove('ghost'); });
    trip = null;
    if (yearEl) yearEl.hidden = true;
  }
  function drawTrip(centre) {
    if (!trip) return;
    var f = ease(Math.min(1, trip.elapsed / trip.dur)), d = f * trip.longest;
    card.style.setProperty('--p', f.toFixed(3));
    if (yearEl && trip.yrs && !trip.done) yearEl.textContent = Math.round(trip.yrs[0] + (trip.yrs[1] - trip.yrs[0]) * f);
    var t = trip.elapsed;
    trip.lines.forEach(function (L, n) {
      var dl = d - L.off;
      if (dl < 0) { L.car.setAttribute('display', 'none'); if (L.trail) L.trail.setAttribute('d', ''); return; }
      var here = along(L, dl), ahead = along(L, Math.min(L.len, dl + 0.01)), back = along(L, Math.max(0, dl - 0.01));
      if (L.trail) {
        var pts = L.stops.slice(0, here.i + 1).concat([here.pt]);
        L.trail.setAttribute('d', path({type: 'LineString', coordinates: pts}) || '');
      }
      var mode = L.modes[here.i] || 'foot';
      if (mode !== L.mode) { L.use.setAttribute('href', '#v-' + ((L.m.art && L.m.art[mode]) || mode)); L.mode = mode; }   // a journey may name a more exact drawing for a mode
      if (d3.geoDistance(here.pt, centre) > Math.PI / 2 - 0.03) { L.car.setAttribute('display', 'none'); return; }
      L.car.removeAttribute('display');
      var a = proj(back.pt), b = proj(ahead.pt), xy = proj(here.pt);
      var dx = b[0] - a[0], dy = b[1] - a[1], left = dx < 0;
      var tilt = Math.atan2(dy, Math.abs(dx) || 1e-6) * 180 / Math.PI;
      tilt = mode === 'foot' ? 0 : Math.max(-28, Math.min(28, tilt)) * (left ? -1 : 1);   // walkers stay upright
      var k = mode === 'foot' ? 1.35 : 1;
      var sea = mode === 'sail' || mode === 'steam' || mode === 'ship' || mode === 'plane';
      var sober = (L.m.kind || []).some(function (k) { return k === 'Indenture' || k.indexOf('Forced') === 0; });   // no playful bounce on a forced journey
      var bob = trip.done ? -11 : sober ? 0 : (sea ? Math.sin(t / 260 + n) * 1.1 : Math.abs(Math.sin(t / 110 + n)) * -0.9);
      L.car.setAttribute('transform', 'translate(' + xy[0].toFixed(1) + ' ' + (xy[1] + bob).toFixed(1) + ') rotate(' + tilt.toFixed(1) + ') scale(' + (left ? -k : k) + ' ' + k + ')');
    });
  }

  applyFilter('feat');
  syncPause();
  syncZoom();
  draw();
  // Coming back from a close-up map: the same filter, the same journey open, the same place on the page, and focus on the link that was used
  // It happens once, only when the visitor came straight from that close-up (its link or the Back button) within half an hour.
  // A later fresh visit, a visit from Home, an unreadable record or blocked storage all leave the ordinary globe.
  try {
    var raw = sessionStorage.getItem('ff-globe-return'), ret = null;
    if (raw !== null) sessionStorage.removeItem('ff-globe-return');
    try { ret = JSON.parse(raw || 'null'); } catch (er2) { ret = null; }
    var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}, fromCloseup = false;
    if (ret && typeof ret.id === 'string') {
      try { fromCloseup = new URL(document.referrer).pathname.replace(/index\.html$/, '') === new URL(ret.id + '/', BASE).pathname; } catch (er3) {}
      if (!(Date.now() - ret.t < 18e5) || !(fromCloseup || nav.type === 'back_forward')) ret = null;
    }
    if (ret && byId(ret.id)) {
      if (showSel && ret.show && showSel.querySelector('option[value="' + ret.show.replace(/"/g, '') + '"]')) { showSel.value = ret.show; applyFilter(ret.show); }
      if (shownIds[ret.id]) {
        quietShow = true; chooseMigration(ret.id, false); quietShow = false; finishTrip(); draw();
        requestAnimationFrame(function () {
          window.scrollTo(0, ret.y || 0);
          var back = card.querySelector('.more a') || listButton(ret.id); if (back) back.focus({preventScroll: true});
        });
      }
    }
  } catch (er) {}
  requestAnimationFrame(frame);
  fetch(new URL('land-110m.json', BASE)).then(function (r) { return r.json(); }).then(function (g) { landGeo = g; draw(); });
})();
