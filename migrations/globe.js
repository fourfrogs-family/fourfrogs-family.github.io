/* Migrations globe: drag or use arrow keys to turn it, pick a pin or a migration in the list.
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
  var target = null, spin = !still.matches, vel = [0, 0], selected = null, landGeo = null;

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
  var pinsG = el('g', {class: 'g-pins'}, svg);
  var gratGeo = d3.geoGraticule10();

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
    var t = el('title', {}, g); t.textContent = P[id].name;
    pinEls[id] = g;
  });

  function draw() {
    proj.rotate([rot[0], rot[1]]);
    sphere.setAttribute('d', path({type: 'Sphere'}));
    grat.setAttribute('d', path(gratGeo));
    if (landGeo) land.setAttribute('d', path(landGeo));
    var centre = [-rot[0], -rot[1]];
    M.forEach(function (m) { routeEls[m.id].el.setAttribute('d', path(routeEls[m.id].geo) || ''); });
    Object.keys(P).forEach(function (id) {
      var at = P[id].at, g = pinEls[id];
      if (d3.geoDistance(at, centre) > Math.PI / 2 - 0.02) { g.setAttribute('display', 'none'); return; }
      var xy = proj(at);
      g.removeAttribute('display');
      g.setAttribute('transform', 'translate(' + xy[0].toFixed(1) + ' ' + xy[1].toFixed(1) + ')');
    });
  }

  // Animation loop: auto-turn until the visitor touches it, glide to a selection, coast after a drag
  var dragging = false, last = 0;
  function frame(t) {
    var dt = last ? Math.min(t - last, 50) : 16; last = t;
    var moved = false;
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
  function syncPause() {
    if (!pauseBtn) return;
    pauseBtn.hidden = still.matches;
    pauseBtn.setAttribute('aria-pressed', spin ? 'false' : 'true');
    pauseBtn.setAttribute('aria-label', spin ? 'Pause the globe' : 'Spin the globe');
  }
  if (pauseBtn) pauseBtn.addEventListener('click', function () {
    spin = !spin && !still.matches; target = null; vel = [0, 0]; syncPause();
  });
  // Moving content stops as soon as someone reaches for the page (WCAG 2.2.2)
  document.addEventListener('focusin', function (e) { if (e.target !== pauseBtn) stopSpin(); });
  svg.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') stopSpin(); });
  still.addEventListener && still.addEventListener('change', function () { if (still.matches) { spin = false; vel = [0, 0]; } syncPause(); });

  function goTo(lonlat) {
    var r = [-lonlat[0], clampLat(-lonlat[1])];
    if (still.matches) { rot = r; target = null; draw(); } else target = r;
  }

  // Dragging (mouse, touch, pen). A press that barely moves is a tap on a pin.
  var start = null, prev = null, prevT = 0;
  svg.addEventListener('pointerdown', function (e) {
    stopSpin(); target = null; vel = [0, 0];
    start = prev = [e.clientX, e.clientY]; prevT = e.timeStamp; dragging = true;
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var s = 90 / (svg.getBoundingClientRect().width / 2);  // degrees per pixel
    var dx = e.clientX - prev[0], dy = e.clientY - prev[1], dt = Math.max(1, e.timeStamp - prevT);
    rot[0] += dx * s; rot[1] = clampLat(rot[1] - dy * s);
    vel = still.matches ? [0, 0] : [dx * s / dt, -dy * s / dt];
    prev = [e.clientX, e.clientY]; prevT = e.timeStamp;
    draw();
  });
  function end(e) {
    if (!dragging) return;
    dragging = false;
    var far = Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6;
    if (far) return;
    vel = [0, 0];
    var hit = document.elementFromPoint(e.clientX, e.clientY);
    var pin = hit && hit.closest && hit.closest('.g-pin');
    if (pin) choosePlace(pin.getAttribute('data-place'));
  }
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', function () { dragging = false; });

  // Keyboard on the globe itself
  svg.addEventListener('keydown', function (e) {
    var k = e.key, step = e.shiftKey ? 30 : 10;
    if (k === 'ArrowLeft') rot[0] -= step; else if (k === 'ArrowRight') rot[0] += step;
    else if (k === 'ArrowUp') rot[1] = clampLat(rot[1] - step); else if (k === 'ArrowDown') rot[1] = clampLat(rot[1] + step);
    else return;
    e.preventDefault(); stopSpin(); target = null; vel = [0, 0]; draw();
  });

  // The list (keyboard and screen-reader route to everything on the globe)
  M.forEach(function (m) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-pressed', 'false'); b.dataset.id = m.id;
    b.innerHTML = '<span class="t"></span><span class="y"></span>';
    b.querySelector('.t').textContent = m.title;
    b.querySelector('.y').textContent = m.years;
    b.addEventListener('click', function () { chooseMigration(m.id, true); });
    li.appendChild(b); list.appendChild(li);
  });

  function byId(id) { for (var i = 0; i < M.length; i++) if (M[i].id === id) return M[i]; }
  function block(m) {
    var a = document.createElement('article');
    a.className = 'mig';
    a.innerHTML = '<h2></h2><p class="yr"></p><p class="ft"></p><p class="tx"></p><p class="src"></p>';
    a.querySelector('h2').textContent = m.title;
    a.querySelector('.yr').textContent = m.years;
    a.querySelector('.ft').innerHTML = '<span></span> <span aria-hidden="true">→</span><span class="sr"> to </span> <span></span>';
    var sp = a.querySelectorAll('.ft span');
    sp[0].textContent = m.from; sp[3].textContent = m.to;
    a.querySelector('.tx').textContent = m.text;
    var src = a.querySelector('.src');
    src.textContent = m.sources.length > 1 ? 'Sources: ' : 'Source: ';
    m.sources.forEach(function (s, i) {
      if (i) src.appendChild(document.createTextNode(', '));
      var link = document.createElement('a');
      link.href = s.url; link.textContent = s.label;
      src.appendChild(link);
    });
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
  }
  function show(nodes, title) {
    card.innerHTML = '';
    if (title) { var p = document.createElement('p'); p.className = 'place'; p.textContent = title; card.appendChild(p); }
    nodes.forEach(function (n) { card.appendChild(n); });
    card.hidden = false;
  }
  // The "Teach us" email names what the visitor was looking at
  var teach = document.getElementById('teach');
  function teachAbout(what) {
    if (teach) teach.href = 'mailto:ribbit@fourfrogs.family?subject=' + encodeURIComponent('Migrations globe: ' + what);
  }
  function chooseMigration(id, fromList) {
    var m = byId(id); stopSpin(); teachAbout(m.title);
    highlight([id], null);
    show([block(m)]);
    goTo(mid(m));
  }
  function choosePlace(pid) {
    var ms = M.filter(function (m) { return m.places.indexOf(pid) >= 0; });
    stopSpin(); teachAbout(P[pid].name);
    highlight(ms.map(function (m) { return m.id; }), pid);
    show(ms.map(block), P[pid].name);
    goTo(P[pid].at);
  }
  // Centre of a migration: the midpoint of its first leg, from start to finish
  function mid(m) {
    var leg = m.route[0];
    return d3.geoInterpolate(leg[0], leg[leg.length - 1])(0.5);
  }

  syncPause();
  draw();
  requestAnimationFrame(frame);
  fetch(new URL('land-110m.json', BASE)).then(function (r) { return r.json(); }).then(function (g) { landGeo = g; draw(); });
})();
