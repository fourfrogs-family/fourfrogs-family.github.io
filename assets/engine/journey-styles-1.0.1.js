/* v1.0.1 (19 Dec 2026): 1.0.0 + Across the ocean crossings (pre-projected DISCOVERY_CROSSINGS) moved into Mercator too.
   Map styles for the closer-look journey maps (Across the ocean, To the Volga, New England, Norway and Sweden,
   Family graveyards and the rest that draw with journeys.js): the same four choices as Map of moves, Four Frogs,
   Canvas, Terrain and Satellite (Halley, 19 Dec 2026: "we should have the layer terrain options here", then "not just
   the graveyards map - all the map pages where you get a closer look at the move").

   How: journeys.js draws everything (routes, pins, the moving ship or train, labels) in an SVG, in the page's own map
   units. A tile map can only sit under it if both use the same projection, so this file does two things.
   1. Loaded right after discoveries-data.js, before the page's own script, it gives window.DISCOVERY_LAND a Mercator
      copy of its land drawing (the same land, the same box, in the same units across) and a merc() the page's ll()
      uses, so every place the page puts on the map lands where a web map puts it. The page's ll() reads L.merc when it
      is there (tools/journey_styles_19dec.js makes that one-line change on each page). This happens only when the saved
      choice is Canvas, Terrain or Satellite: Four Frogs keeps the page's own drawing and framing exactly as before.
      Moving between Four Frogs and a tile style reloads the page once (the projection is fixed when the page builds its
      data), keeping the open journey (?j=) and the scroll position.
   2. Once journeys.js has drawn, a Leaflet map is laid under the SVG and kept exactly under it: every time the SVG's
      view changes, the Leaflet view is set to the same centre and scale. It never takes the pointer, so every tap and
      key still goes to the journey map. Canvas, Terrain and Satellite hide the SVG's sea and land and show the tiles.
   The choice is a round button in the map's control rail; it is kept for every journey map (localStorage
   'ff-journey-style'). No zoom or drag is added: the journey maps keep their own camera rules.
   Pages that draw a diagram rather than a geographic map (Clint's highway page) have no DISCOVERY_LAND and are left as they are. */
(function () {
  var R = Math.PI / 180;
  function merc(lat) { return Math.log(Math.tan(Math.PI / 4 + lat * R / 2)) / R; }   // Mercator y, in degrees
  function unmerc(m) { return (2 * Math.atan(Math.exp(m * R)) - Math.PI / 2) / R; }

  // ---------- 1. the projection, before the page builds its data ----------
  var TILED = { positron: 1, terrain: 1, satellite: 1 }, saved0 = '';
  try { saved0 = localStorage.getItem('ff-journey-style') || ''; } catch (e) {}
  var L0 = window.DISCOVERY_LAND;
  if (L0 && !L0.merc && typeof L0.k === 'number' && TILED[saved0]) {
    var k = L0.k, lng0 = L0.lng0, lat1 = L0.lat1, top = merc(lat1);
    var conv = function (x, y) { var lat = lat1 - y; return [x, (top - merc(lat)) * k]; };
    var d = L0.d.replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, function (s, x, y) { var q = conv(+x, +y); return q[0] + ' ' + (Math.round(q[1] * 100) / 100); });
    window.DISCOVERY_LAND = { w: L0.w, h: (top - merc(lat1 - L0.h)) * k, d: d, lng0: lng0, lat1: lat1, k: k, merc: merc, flat: L0 };
    // Across the ocean takes its crossings already in map units (DISCOVERY_CROSSINGS path/dots, flat y = lat1 - lat), not
    // through ll(): move those into the same projection, or every route sits too far north on the tiles (C7, 19 Dec 2026).
    var fix = function (p) { return Array.isArray(p) && p.length >= 2 ? conv(+p[0], +p[1]) : p; };
    (window.DISCOVERY_CROSSINGS || []).forEach(function (c) {
      if (Array.isArray(c.path)) c.path = c.path.map(fix);
      if (Array.isArray(c.dots)) c.dots = c.dots.map(fix);
    });
  }
  var LAND = window.DISCOVERY_LAND;

  // ---------- 2. the tile map under the SVG ----------
  var STYLES = [['fourfrogs', 'Four Frogs'], ['positron', 'Canvas'], ['terrain', 'Terrain'], ['satellite', 'Satellite']];
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/', ATTR = 'Tiles \u00a9 Esri';
  function tiles(k) {
    var o = { maxZoom: 18, attribution: '' };
    if (k === 'positron') return window.L.layerGroup([window.L.tileLayer(ESRI + 'Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', o), window.L.tileLayer(ESRI + 'Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', o)]);
    if (k === 'terrain') return window.L.tileLayer(ESRI + 'World_Topo_Map/MapServer/tile/{z}/{y}/{x}', o);
    if (k === 'satellite') return window.L.tileLayer(ESRI + 'World_Imagery/MapServer/tile/{z}/{y}/{x}', o);
    return null;
  }
  var CSS = [
    '.jmap .j-mapbox.jsty-tiles{background:#e8e4dc}',
    '.jmap .j-mapbox.jsty-tiles svg#map .j-sea,.jmap .j-mapbox.jsty-tiles svg#map .j-landbg,.jmap .j-mapbox.jsty-tiles svg#map .j-land,.jmap .j-mapbox.jsty-tiles svg#map .j-hills{display:none}',
    '.jmap .j-mapbox > svg#map{position:relative;z-index:1}',
    '.jmap #jsty-map{position:absolute;left:0;top:0;width:100%;z-index:0;pointer-events:none;background:transparent}',
    '.jmap #jsty-map .leaflet-control-container{display:none}',
    '.jmap .j-mapbox:not(.jsty-tiles) #jsty-map{visibility:hidden}',
    '.jmap .jsty-attr{font:400 11px/1.3 Inter,system-ui,sans-serif;color:#5b5160;margin-left:auto;align-self:center}',
    '.jmap .jsty-attr[hidden]{display:none}',
    '.jmap .j-ctl .jsty-btn svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round}',
    '@media (max-width:860px){.jmap .j-ctl{flex-wrap:wrap;row-gap:6px;border-radius:28px;width:fit-content}}',   // the extra button must never push the phone rail off screen (06 F-js-a: 320 + Bigger text)
    '.jsty-menu{position:fixed;z-index:3000;display:flex;flex-direction:column;gap:2px;padding:4px;background:#fff;border:1px solid #e4dccf;border-radius:12px;box-shadow:0 10px 28px rgba(42,26,44,.22)}',
    '.jsty-menu[hidden]{display:none}',
    '.jsty-menu button{min-height:44px;min-width:150px;border:0;border-radius:8px;background:#fff;color:#2a1a2c;text-align:left;padding:0 14px;font:500 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer}',
    '.jsty-menu button:hover{background:#f3eee4}',
    '.jsty-menu button[aria-pressed="true"]{background:#351f38;color:#fff}',
    '.jsty-menu button:focus-visible{outline:3px solid #b79fba;outline-offset:2px}'
  ].join('\n');

  function attach() {
    var svg = document.getElementById('map'), box = svg && svg.closest('.j-mapbox'), world = svg && svg.querySelector('g.j-world');
    if (!svg || !box || !world || !window.L || !LAND || typeof LAND.k !== 'number') return false;
    if (box.dataset.jsty) return true; box.dataset.jsty = '1';
    var st = document.createElement('style'); st.id = 'jsty-css'; st.textContent = CSS; document.head.appendChild(st);
    var div = document.createElement('div'); div.id = 'jsty-map'; div.setAttribute('aria-hidden', 'true'); svg.before(div);
    var map = window.L.map(div, { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false,
      keyboard: false, touchZoom: false, zoomSnap: 0, zoomDelta: 0.25, minZoom: 0, maxZoom: 19, fadeAnimation: false, zoomAnimation: false, markerZoomAnimation: false, inertia: false });
    var layer = null, key = '';
    function zoomOf() { return parseFloat(getComputedStyle(document.documentElement).zoom) || 1; }
    function place() {   // the Leaflet box covers exactly the SVG's box
      var z = zoomOf(), r = svg.getBoundingClientRect(), b = box.getBoundingClientRect();
      div.style.top = ((r.top - b.top) / z - box.clientTop) + 'px'; div.style.left = ((r.left - b.left) / z - box.clientLeft) + 'px';
      div.style.width = (r.width / z) + 'px'; div.style.height = (r.height / z) + 'px'; map.invalidateSize({ pan: false });
    }
    function sync() {   // same centre and scale as the SVG's view
      if (!layer) return;
      var m = svg.getScreenCTM(), t = world.transform.baseVal.consolidate(); if (!m || !t) return;
      var M = m.multiply(t.matrix), z = zoomOf(), r = svg.getBoundingClientRect();
      // Chrome's getScreenCTM already includes the page zoom; Leaflet works in the box's own (unzoomed) pixels
      var px = M.a / (r.width / svg.clientWidth || z);
      if (!(px > 0)) return;
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2, inv = M.inverse();
      var ux = inv.a * cx + inv.c * cy + inv.e, uy = inv.b * cx + inv.d * cy + inv.f;
      var lng = ux / LAND.k + LAND.lng0, lat = unmerc(merc(LAND.lat1) - uy / LAND.k);
      var zoom = Math.log(px * 360 * LAND.k / 256) / Math.LN2;
      map.setView([lat, lng], zoom, { animate: false });
    }
    var attr = document.createElement('span'); attr.className = 'jsty-attr'; attr.textContent = ATTR; attr.hidden = true;
    var under = box.querySelector('.j-under'); if (under) under.appendChild(attr); else box.appendChild(attr);
    function setStyle(k) {
      if (!STYLES.some(function (s) { return s[0] === k; })) k = 'fourfrogs';
      if (!!TILED[k] !== !!LAND.merc) {   // other projection: save, then rebuild the page once
        try { localStorage.setItem('ff-journey-style', k); } catch (e) {}
        if (!booted) { k = LAND.merc ? 'positron' : 'fourfrogs'; }
        else {
          var u = new URL(location.href), on = document.querySelector('.jmap button[data-id][aria-pressed="true"]');
          if (on) u.searchParams.set('j', on.dataset.id);
          try { sessionStorage.setItem('ff-journey-style-y', String(scrollY)); } catch (e) {}
          location.replace(u.toString()); return;
        }
      }
      if (layer) { map.removeLayer(layer); layer = null; }
      layer = tiles(k); key = k;
      if (layer) { layer.addTo(map); box.classList.add('jsty-tiles'); place(); sync(); } else box.classList.remove('jsty-tiles');
      attr.hidden = !layer;
      try { localStorage.setItem('ff-journey-style', k); } catch (e) {}
      if (menu) [].forEach.call(menu.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === k)); });
      var name = STYLES.filter(function (s) { return s[0] === k; })[0][1];
      if (btn) { btn.setAttribute('aria-label', 'Map style: ' + name); btn.title = 'Map style: ' + name; }
    }
    // the control: a round button in the map's rail, its menu beside it
    var rail = document.querySelector('.jmap .j-ctl'), btn = null, menu = null;
    if (rail) {
      btn = document.createElement('button'); btn.type = 'button'; btn.className = 'jsty-btn'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'jsty-menu');
      btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/></svg>';
      menu = document.createElement('div'); menu.id = 'jsty-menu'; menu.className = 'jsty-menu'; menu.setAttribute('role', 'group'); menu.setAttribute('aria-label', 'Map style'); menu.hidden = true;
      STYLES.forEach(function (s) { var b = document.createElement('button'); b.type = 'button'; b.dataset.k = s[0]; b.textContent = s[1];
        b.addEventListener('click', function () { setStyle(s[0]); close(true); }); menu.appendChild(b); });
      var reset = document.getElementById('reset'); if (reset && reset.parentElement === rail) reset.before(btn); else rail.appendChild(btn);
      document.body.appendChild(menu);
      var spot = function () {   // beside the button and on screen (the page is zoomed for Bigger text, so work in its own px)
        var z = zoomOf(), r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth;
        menu.style.left = '0px'; menu.style.top = '0px';
        var m = menu.getBoundingClientRect(), left = r.right + 8, top = r.top;
        if (left + m.width > vw - 8) left = r.left - 8 - m.width;
        if (left < 8) { left = Math.max(8, Math.min(vw - 8 - m.width, r.left)); top = r.bottom + 6; }
        if (top + m.height > innerHeight - 8) top = Math.max(8, innerHeight - 8 - m.height);
        menu.style.left = (left / z) + 'px'; menu.style.top = (top / z) + 'px';
      };
      var close = function (focus) { if (menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); };
      btn.addEventListener('click', function (e) { e.stopPropagation(); if (!menu.hidden) return close(false);
        menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); spot(); (menu.querySelector('[aria-pressed="true"]') || menu.firstChild).focus(); });
      menu.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(true); });
      document.addEventListener('click', function (e) { if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) close(false); });
      window.addEventListener('resize', function () { if (!menu.hidden) spot(); });
      window.addEventListener('scroll', function () { if (!menu.hidden) spot(); }, { passive: true });
    }
    new MutationObserver(sync).observe(world, { attributes: true, attributeFilter: ['transform'] });
    var again = function () { place(); sync(); };
    if (window.ResizeObserver) new ResizeObserver(again).observe(svg); window.addEventListener('resize', again);
    var booted = false;
    setStyle(saved0 || 'fourfrogs'); booted = true; again();
    try { var y = sessionStorage.getItem('ff-journey-style-y'); if (y !== null) { sessionStorage.removeItem('ff-journey-style-y'); scrollTo(0, +y || 0); } } catch (e) {}
    window.FFJourneyStyles = { set: setStyle, get: function () { return key; }, map: map, version: '1.0.1' };
    return true;
  }
  var tries = 0;
  function go() { if (attach()) return; if (++tries < 60) setTimeout(go, 100); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  window.FFJourneyMerc = merc;
})();
