/* Four Frogs shared engine v1.8.4: map-layers.js
   v1.8.4 (Halley, 31 Dec 2026, on Down the Great Wagon Road: "this doesn't need to have the atlantic in it?"): a move marked
   far (map-layers-data.js) no longer widens its journey's frame; it comes in from the map's edge with a small mark.
   v1.8.3 (release review, 25 Dec 2026): with only places on the map (Stories, Graveyards), the map's own Play button did
   nothing, because nothing picked had a route. It now plays the years as it does with nothing picked.
   v1.8.2 (Halley, 19 Dec 2026: "four frogs terrain has no map"): v1.8.1 fetched the land outline from
   /assets/v1.8.0/ff-land.json (404), so the Four Frogs style showed no land. It now loads /assets/engine/v1.8.0/ff-land.json.
   Nothing else changes.
   Map of moves layers (Halley, 13-14 Dec 2026: "move onto the main map"; card A, step 2).
   1. A "Four Frogs" map style beside Canvas, Terrain and Satellite: green land on a purple sea, the look of the
      journey maps. The land outline is ff-land.json beside this file (Natural Earth, public domain), drawn on the
      visitor's own screen; no map tiles or outside servers.
   2. "Show on map": every journey map and the graveyards become layers that can be switched on over the family's
      lines. Each layer has the same journeys, words and people as its own page (map-layers-data.js, written by the
      archive's tools/map_layers_14dec.js from those pages). A list beside the map gives every journey to keyboard
      and screen-reader users; a journey's card can play its route.
   Wiring, after the page's own map script:
     <script src="map-layers-data.js"></script>
     <script src="/assets/engine/v1.6.1/map-layers.js"></script>
     <script>FFMapLayers.attach({ map: map, sets: [basemaps, americasBasemaps, europeBasemaps] });</script>
   and a <button data-basemap="fourfrogs" class="basemap-btn">Four Frogs</button> in the map-style switch.
   v1.7.4 (Halley, 15 Dec 2026: "i have four journeys picked… when i hit play… it started playing all the journeys"):
   Play only ever plays what is picked under Show on map. A journey's card plays that journey; the list's Play plays every
   picked journey in date order; the map's own play button (#ov-play) does the same while anything is picked. While one
   plays, everything else on the map fades back, so it is plain what is playing.
   v1.8.0 (Halley, 15 Dec 2026: "we have enough data for a much more interesting map… I'd start with six prominent
   choices… then More ways to explore… allow people to combine map layers"): a row of switches across the top of the map,
   always in the same place and order: Stories, Birthplaces, Weddings, Graveyards, Journeys, History, and More. Each one
   is a layer (several can be on together); Journeys opens the Big journeys list that "Show on map" used to open, and More
   lists the archive's other layers. Point layers (kind 'points', from the archive's map-explore-data.js) put one pin per
   place, in the layer's own colour and symbol, each in its own spot around the place so layers that share a town don't
   hide each other; a pin's card lists the people or stories there, with links to their Wheel cards. A switch whose layer
   the archive doesn't have is left out, never shown empty.
   Display only: nothing is saved or sent anywhere. */
(function () {
  'use strict';
  if (window.FFMapLayers) return;
  var ME = (document.currentScript && document.currentScript.src) || '';
  var HERE = ME.replace(/[^/]*$/, '');
  var C = { purple: '#351f38', deep: '#4a2f4e', lav: '#b79fba', lime: '#cad942', green: '#688243', edge: '#556b36',
    mustard: '#d9982b', ribbon: '#f1e7cf' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function place(s) { return s && window.FFPlace && FFPlace.short ? FFPlace.short(s) : (s || ''); }
  function calm() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* v1.8.0: each layer's colour and symbol (the symbol tells layers apart without colour) */
  var S = 'viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var IC = {
    book: '<svg ' + S + '><path d="M12 6.5v12M12 6.5C9.6 4.8 6.6 4.8 4 6v12c2.6-1.2 5.6-1.2 8 .5M12 6.5c2.4-1.7 5.4-1.7 8-.5v12c-2.6-1.2-5.6-1.2-8 .5"/></svg>',
    cradle: '<svg ' + S + '><path d="M4 11h16a8 8 0 0 1-16 0zM7 21l2-3M17 21l-2-3M12 11V5a4 4 0 0 1 4 4"/></svg>',
    rings: '<svg ' + S + '><circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M10 5l2-2 2 2"/></svg>',
    stone: '<svg ' + S + '><path d="M6 21V9a6 6 0 0 1 12 0v12zM4 21h16M12 10v6M9.5 12.5h5"/></svg>',
    case: '<svg ' + S + '><rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/></svg>',
    clock: '<svg ' + S + '><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>',
    out: '<svg ' + S + '><path d="M5 19L19 5M10 5h9v9"/></svg>',
    in: '<svg ' + S + '><path d="M12 3v14M6 11l6 6 6-6M5 21h14"/></svg>',
    drop: '<svg ' + S + '><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></svg>',
    home: '<svg ' + S + '><path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/></svg>',
    more: '<svg ' + S + '><circle cx="5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="19" cy="12" r="1.2" fill="currentColor"/></svg>'
  };
  // slot = where the pin sits around its place (px), so layers sharing a town never cover each other
  var LOOK = {
    'x-stories': { c: '#EDB73C', g: '#2a1a2c', ic: 'book', slot: [0, 0] },
    'x-born': { c: '#3E7C73', ic: 'cradle', slot: [-15, -10] },
    'x-wed': { c: '#B0466A', ic: 'rings', slot: [15, -10] },
    'x-buried': { c: '#6b6370', ic: 'stone', slot: [0, 16] },
    'graveyards': { c: C.mustard, g: '#2a1a2c', ic: 'stone' },
    'journeys': { c: C.purple, ic: 'case' },
    'x-history': { c: C.deep, ic: 'clock', slot: [0, -19] },
    'x-from': { c: '#2f6ea5', ic: 'out', slot: [-17, 9] },
    'x-to': { c: C.green, ic: 'in', slot: [17, 9] },
    'x-baptized': { c: '#5b7fb5', ic: 'drop', slot: [-22, 0] },
    'x-home': { c: '#8C5A2B', ic: 'home', slot: [22, 0] }
  };
  function look(id) { return LOOK[id] || { c: C.deep, ic: 'more', slot: [0, 0] }; }
  function ic(id, cls) { var k = look(id); return '<span class="' + (cls || 'ffx-ic') + '" style="--c:' + k.c + (k.g ? ';--g:' + k.g : '') + '">' + IC[k.ic] + '</span>'; }
  // the six switches, always in this order (Halley's list); the archive's map-explore-data.js says which layer each one is
  var CHIPS = [['stories', 'Stories'], ['births', 'Birthplaces'], ['weddings', 'Weddings'], ['graves', 'Graveyards'], ['journeys', 'Journeys'], ['history', 'History']];

  var CSS = [
    '.leaflet-container.ffl-sea{background:' + C.purple + '!important}',
    'body.basemap-fourfrogs .leaflet-overlay-pane svg path.ov-case{display:inline}',
    '.leaflet-container.ffl-dim .leaflet-overlay-pane,.leaflet-container.ffl-dim .leaflet-marker-pane{opacity:.4}',
    '.leaflet-container.ffl-playing .leaflet-overlay-pane,.leaflet-container.ffl-playing .leaflet-marker-pane,.leaflet-container.ffl-playing .leaflet-tooltip-pane{opacity:.15}',
    '#ffl-wrap{position:relative;display:inline-flex}',
    '#ffl-btn{min-height:44px}',
    '#ffl-btn[aria-expanded="true"]{background:#2a1a2c;color:#fff;border-color:#2a1a2c}',
    '#ffl-btn .ffl-n{display:inline-block;min-width:20px;margin-left:6px;padding:0 6px;border-radius:10px;background:' + C.lime + ';color:#1a161b;font-size:15px;line-height:20px;text-align:center}',
    '#ffl-menu{position:absolute;z-index:1200;top:calc(100% + 6px);left:0;width:min(360px,calc(100vw - 24px));max-height:min(72vh,560px);overflow:auto;padding:6px 6px 8px;background:#fff;border:1px solid #e4dccf;border-radius:12px;box-shadow:0 10px 28px rgba(42,26,44,.22);font:15px/1.3 Inter,system-ui,sans-serif;color:#2a1a2c}',
    '#ffl-menu[hidden],#ffl-panel[hidden],#ffl-clear[hidden]{display:none}',
    '.ffl-raised{position:relative;z-index:1100!important}',
    '#ffl-btn .ffl-n[hidden]{display:inline-block;visibility:hidden}',   // the button keeps its width when the count shows (fixed rule)
    '#ffl-menu fieldset{border:0;margin:0;padding:0}',
    '#ffl-menu legend{padding:8px 10px 2px;font:700 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#4a4250}',
    '.ffl-row{display:flex;align-items:stretch;gap:6px}',
    '.ffl-row label{flex:1;display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 8px;border-radius:8px;cursor:pointer;font-weight:600}',
    '.ffl-row label small{display:block;font-weight:400;font-size:15px;color:#4a4250}',
    '.ffl-row input{width:22px;height:22px;flex:none;accent-color:' + C.deep + '}',
    '.ffl-row label:hover{background:#f3eee4}',
    '.ffl-row label:focus-within{outline:3px solid ' + C.lime + ';outline-offset:-3px;background:#f3eee4}',
    '.ffl-open{flex:none;display:flex;align-items:center;justify-content:center;width:44px;min-height:44px;border-radius:8px;color:' + C.deep + ';text-decoration:none}',
    '.ffl-open:hover,.ffl-open:focus-visible{background:#f3eee4;outline:3px solid ' + C.lime + ';outline-offset:-3px}',
    '.ffl-open svg{width:18px;height:18px}',
    '#ffl-clear{display:block;width:calc(100% - 12px);margin:6px 6px 0;min-height:44px;border:1px solid #d8cfc1;border-radius:8px;background:#fff;font:600 15px Inter,system-ui,sans-serif;color:#2a1a2c;cursor:pointer}',
    '#ffl-clear:focus-visible{outline:3px solid ' + C.lime + ';outline-offset:2px}',
    '#ffl-panel{position:absolute;z-index:1000;top:10px;right:10px;bottom:10px;width:320px;display:flex;flex-direction:column;box-sizing:border-box;background:#fffdf8;border:1px solid #e4dccf;border-left:7px solid ' + C.lime + ';border-radius:12px;box-shadow:0 8px 24px rgba(42,26,44,.2);font:15px/1.4 Inter,system-ui,sans-serif;color:#1a161b;cursor:auto;overflow:hidden}',
    '#ffl-panel .ffl-top{flex:none;display:flex;align-items:center;gap:4px;padding:4px 4px 4px 4px;border-bottom:1px solid #eee6d8}',
    '#ffl-panel .ffl-top h2{flex:1;min-width:0;margin:0;font:700 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#4a4250;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ffl-panel .ffl-body{flex:1;min-height:0;overflow:auto;padding:4px 12px 10px}',
    '#ffl-panel .ffl-foot{flex:none;display:flex;gap:6px;align-items:center;height:60px;box-sizing:border-box;padding:8px 12px;border-top:1px solid #eee6d8}',
    '#ffl-panel button,#ffl-panel a.ffl-btn{min-height:44px;min-width:44px;border-radius:8px;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}',
    '#ffl-panel .ffl-x,#ffl-panel .ffl-back{flex:none;width:44px;border:0;background:none;color:#2a1a2c;font-size:24px;line-height:1}',
    '#ffl-panel .ffl-back:disabled{visibility:hidden}',
    '#ffl-panel button:focus-visible,#ffl-panel a:focus-visible{outline:3px solid ' + C.lime + ';outline-offset:2px}',
    '#ffl-panel h3{margin:10px 0 2px;font:700 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:' + C.deep + '}',
    '#ffl-panel ul{list-style:none;margin:0;padding:0}',
    '#ffl-panel li button{display:block;width:100%;text-align:left;border:0;background:none;padding:6px 8px;color:#1a161b}',
    '#ffl-panel li button:hover{background:#f3eee4}',
    '#ffl-panel li button small{display:block;font-weight:400;font-size:15px;color:#4a4250}',
    '#ffl-panel .ffl-eye{margin:2px 0 0;font-size:15px;color:#4a4250}',
    '#ffl-panel .ffl-title{margin:0;font:700 18px/1.25 Inter,system-ui,sans-serif}',
    '#ffl-panel .ffl-route{margin:4px 0 0;font-weight:600}',
    '#ffl-panel p{margin:6px 0 0}',
    '#ffl-panel dl{margin:6px 0 0}#ffl-panel dt{font-weight:600}#ffl-panel dd{margin:0 0 4px}',
    '#ffl-panel .ffl-people a{display:inline-flex;align-items:center;min-height:44px;margin-right:10px;color:' + C.deep + ';font-weight:600}',
    '#ffl-panel .ffl-play{flex:none;width:112px;border:0;background:' + C.lime + ';color:#1a161b;padding:0}',
    '#ffl-panel .ffl-play:disabled{background:#ece6da;color:#6b6370;cursor:default}',
    '#ffl-panel .ffl-off{flex:1;min-width:0;border:1px solid #d8cfc1;background:#fff;color:#2a1a2c}',
    '#ffl-panel a.ffl-btn{flex:1;display:inline-flex;align-items:center;justify-content:center;padding:0 12px;border:1px solid #d8cfc1;color:#2a1a2c;text-decoration:none}',
    '.ffl-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
    '.ffl-stone{background:none;border:0}',
    /* v1.8.0: the switches across the top of the map, and the point layers' pins */
    '#ffx-bar{position:absolute;z-index:1001;top:8px;left:8px;right:8px;display:flex;gap:5px;align-items:flex-start;pointer-events:none;font:600 15px/1 Inter,system-ui,sans-serif}',
    '.ffx-on #ffl-panel{top:60px}',   /* the switches keep the whole top row; the list and cards open under them */
    '#ffx-bar .ffx-row.ffx-cut{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 36px),transparent)}',
    '#ffx-bar>*{pointer-events:auto}',
    '#ffx-bar .ffx-row{display:flex;gap:5px;min-width:0;overflow-x:auto;scrollbar-width:none;padding:8px 6px 2px 2px;margin:-8px -6px -2px -2px}',
    '#ffx-bar .ffx-row::-webkit-scrollbar{display:none}',
    '#ffx-bar button.ffx-chip,#ffx-bar #ffl-btn{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;height:44px;padding:0 12px 0 8px;border:1px solid #d8cfc1;border-radius:22px;background:#fff;color:#2a1a2c;font:600 15px/1 Inter,system-ui,sans-serif;box-shadow:0 2px 8px rgba(42,26,44,.18);cursor:pointer;white-space:nowrap}',
    '#ffx-bar button.ffx-chip:hover,#ffx-bar #ffl-btn:hover{background:#f3eee4}',
    '#ffx-bar button.ffx-chip:focus-visible,#ffx-bar #ffl-btn:focus-visible{outline:3px solid ' + C.lime + ';outline-offset:1px}',
    '#ffx-bar button.ffx-chip[aria-pressed="true"],#ffx-bar button.ffx-chip[aria-expanded="true"],#ffx-bar #ffl-btn[aria-expanded="true"],#ffx-bar #ffl-btn.ffx-has{background:#2a1a2c;color:#fff;border-color:#2a1a2c}',
    '#ffx-bar .ffx-ic{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:50%;background:var(--c);color:var(--g,#fff);box-shadow:0 0 0 1.5px #2a1a2c}',
    '#ffx-bar .ffx-ic svg{width:16px;height:16px}',
    '#ffx-bar button[aria-pressed="true"] .ffx-ic,#ffx-bar .ffx-has .ffx-ic{box-shadow:0 0 0 2px ' + C.lime + '}',
    '#ffx-bar .ffx-more{flex:none}',
    '#ffx-bar #ffl-wrap{flex:none}#ffx-bar #ffl-btn{position:relative}',
    /* the Journeys count sits on the switch's corner, so the switch never changes size ("fixed" rule) */
    '#ffx-bar #ffl-btn .ffl-n{position:absolute;top:-6px;right:-4px;margin:0;min-width:20px;box-shadow:0 0 0 1.5px #2a1a2c}#ffx-bar #ffl-btn .ffl-n[hidden]{display:none}',
    '#ffx-bar #ffl-menu,#ffx-bar #ffx-menu{top:52px}',
    '#ffx-menu{position:absolute;z-index:1200;width:min(340px,calc(100vw - 24px));max-height:min(72vh,560px);overflow:auto;padding:6px 6px 8px;background:#fff;border:1px solid #e4dccf;border-radius:12px;box-shadow:0 10px 28px rgba(42,26,44,.22);font:15px/1.3 Inter,system-ui,sans-serif;color:#2a1a2c}',
    '#ffx-menu[hidden]{display:none}#ffx-menu fieldset{border:0;margin:0;padding:0}',
    '#ffx-menu legend{padding:8px 10px 2px;font:700 15px/1.2 Inter,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#4a4250}',
    '#ffx-menu .ffl-row .ffx-ic{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--c);color:var(--g,#fff);box-shadow:0 0 0 1.5px #2a1a2c}',
    '#ffx-menu .ffx-ic svg{width:15px;height:15px}',
    '.ffx-pinwrap{background:none;border:0}',
    '.ffx-pin{position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--c);color:var(--g,#fff);border:2px solid ' + C.ribbon + ';box-shadow:0 0 0 1.5px #2a1a2c,0 2px 5px rgba(0,0,0,.35);box-sizing:border-box}',
    '.ffx-pin svg{width:14px;height:14px}',
    '.ffx-pin b{position:absolute;top:-8px;right:-11px;min-width:17px;height:17px;padding:0 4px;box-sizing:border-box;border-radius:9px;background:#fff;color:#2a1a2c;border:1.5px solid #2a1a2c;font:700 15px/14px Inter,system-ui,sans-serif;text-align:center}',
    '.leaflet-marker-icon.ffx-pinwrap:focus-visible{outline:none}.leaflet-marker-icon.ffx-pinwrap:focus-visible .ffx-pin,.ffx-sel .ffx-pin{box-shadow:0 0 0 3px ' + C.lime + ',0 0 0 5px #2a1a2c}',
    '#ffl-panel .ffx-rows li{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;min-height:44px;padding:4px 0;border-bottom:1px solid #f0e9dc}',
    '#ffl-panel .ffx-rows li a{display:inline-flex;align-items:center;min-height:36px;color:' + C.deep + ';font-weight:600}',
    '#ffl-panel .ffx-rows li span{font-weight:600}#ffl-panel .ffx-rows li small{font-size:15px;color:#4a4250}',
    '#ffl-panel .ffx-story{padding:6px 0 10px;border-bottom:1px solid #f0e9dc}#ffl-panel .ffx-story:last-child{border-bottom:0}',
    '#ffl-panel .ffx-story h4{margin:8px 0 0;font:700 16px/1.3 Inter,system-ui,sans-serif}',
    '#ffl-panel .ffx-story img{display:block;width:100%;max-height:170px;object-fit:cover;border-radius:8px;margin:6px 0 0;background:#f3eee4}',
    '#ffl-panel .ffx-story .ffl-people a{min-height:36px}',
    'html.ff-big #ffx-bar button.ffx-chip,html.ff-big #ffx-bar #ffl-btn{font-size:17px}',
    '@media (max-width:600px){#ffx-bar{top:6px;left:6px;right:6px}.ffx-on #ffl-panel{top:auto}#ffx-menu{position:fixed;left:12px;right:12px;top:auto!important;bottom:12px;width:auto;max-height:calc(100dvh - 24px)}' +
      '#ffx-bar button.ffx-chip,#ffx-bar #ffl-btn{padding:0 11px 0 8px;font-size:15px}}',
    'html.ff-big #ffl-menu,html.ff-big #ffl-panel{font-size:17px}html.ff-big .ffl-row label small,html.ff-big #ffl-panel li button small,html.ff-big #ffl-panel .ffl-eye{font-size:15px}html.ff-big #ffl-panel .ffl-title{font-size:21px}',
    '@media (max-width:600px){#ffl-menu{position:fixed;left:12px;right:12px;top:auto;bottom:12px;width:auto;max-height:calc(100dvh - 24px)}' +
      '#ffl-panel{top:auto;right:6px;left:6px;bottom:6px;width:auto;height:50%}}'
  ].join('\n');

  /* ---------- the Four Frogs map style ---------- */
  var landRings = null, landWait = [];
  function land(cb) {
    if (landRings) return cb(landRings);
    landWait.push(cb);
    if (landWait.length > 1) return;
    fetch(HERE + 'v1.8.0/ff-land.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
      landRings = j.rings.map(function (r) { var o = []; for (var i = 0; i < r.length; i += 2) o.push([r[i + 1], r[i]]); return o; });
      landWait.splice(0).forEach(function (f) { f(landRings); });
    }).catch(function () { landWait.length = 0; });   // the sea alone still shows the lines; nothing else depends on it
  }
  function makeBase(isMain) {
    var B = L.Layer.extend({
      getAttribution: function () { return 'Land: Natural Earth'; },
      onAdd: function (m) {
        var self = this; this._m = m;
        if (!m.getPane('fflLand')) { var p = m.createPane('fflLand'); p.style.zIndex = 199; p.style.pointerEvents = 'none'; }
        m.getContainer().classList.add('ffl-sea');
        if (isMain) document.body.classList.add('basemap-fourfrogs');
        land(function (rings) {
          if (self._m !== m) return;
          self._poly = L.polygon(rings, { pane: 'fflLand', renderer: L.canvas({ pane: 'fflLand', padding: 0.3 }), interactive: false,
            stroke: true, color: C.edge, weight: 0.6, fillColor: C.green, fillOpacity: 1, fillRule: 'evenodd', smoothFactor: 1.2 }).addTo(m);
        });
      },
      onRemove: function (m) {
        this._m = null;
        if (this._poly) { m.removeLayer(this._poly); this._poly = null; }
        m.getContainer().classList.remove('ffl-sea');
        if (isMain) document.body.classList.remove('basemap-fourfrogs');
      }
    });
    return new B();
  }

  /* ---------- Show on map ---------- */
  function attach(o) {
    var map = o.map, data = o.data || window.FF_MAP_LAYERS || { layers: [] };
    if (!map || !window.L) return;
    var st = document.createElement('style'); st.id = 'ffl-css'; st.textContent = CSS; document.head.appendChild(st);
    (o.sets || []).forEach(function (s, i) { if (s && !s.fourfrogs) s.fourfrogs = makeBase(i === 0); });


    // Scope the already permitted catalogue, including individual rows at shared sites.
    function scopedLayers(source, explorer, share, branches) {
      var selected = explorer ? explorer.branches() : [];
      var owners = Object.create(null);
      branches.forEach(function (b) {
        (b.lines || []).forEach(function (l) { owners[l.key.toLowerCase()] = b.key; });
      });
      function allowed(key) {
        var b = owners[key] || key;
        return (!share || !share.on || share.has(b)) && (!selected.length || selected.indexOf(b) >= 0);
      }
      function matches(keys, ids) {
        return keys.some(function (key) {
          return allowed(key) && (!explorer || (!explorer.lines().length && !explorer.person() && !explorer.state().all) ||
            explorer.keep(ids, owners[key] || key));
        });
      }
      return source.map(function (layer) {
        var journeys = [];
        layer.journeys.forEach(function (j) {
          var keys = j.groups || [j.group];
          if (!j.rows) {
            var ids = j.pids || (j.people || []).map(function (p) { return ((p.href || '').match(/person=(P[0-9]+)/i) || [])[1]; }).filter(Boolean);
            if (matches(keys, ids)) journeys.push(j);
            return;
          }
          var rows = j.rows.filter(function (r) {
            return matches(r.b ? [].concat(r.b) : keys, [r.pid].concat((r.who || []).map(function (p) { return p.pid; })).filter(Boolean));
          });
          if (!rows.length) return;
          var kept = keys.filter(allowed);
          var years = rows.reduce(function (a,r) { return a.concat([r.y,r.y1]); }, []).filter(Number.isFinite).sort(function (a,b) {return a-b;});
          var lo = years[0], hi = years[years.length-1];
          journeys.push(Object.assign({}, j, {rows:rows, groups:kept, group:kept[0], y0:lo, y1:hi,
            when:rows.length === j.rows.length ? j.when : !lo ? '' : lo === hi ? String(lo) : lo + '–' + hi}));
        });
        var labels = {};
        Object.keys(layer.groups || {}).filter(allowed).forEach(function (k) { labels[k] = layer.groups[k]; });
        return Object.assign({}, layer, {journeys:journeys, groups:labels});
      }).filter(function (l) { return l.journeys.length; });
    }
    var LAY = (data.layers || []).filter(function (l) { return !(l.held && /(^|\.)fourfrogs\.family$/.test(location.hostname)); });
    if (!LAY.length) return;
    if (!map.getPane('fflJ')) { var jp = map.createPane('fflJ'); jp.style.zIndex = 450; }
    var on = {}, groups = {}, sel = null, play = null, pass = false;

    /* the button and its menu */
    var wrap = document.createElement('span'); wrap.id = 'ffl-wrap';
    var openIc = '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 4H4v12h12v-4M11 3h6v6M17 3l-8 8"/></svg>';
    function rows(kind) {
      return LAY.filter(function (l) { return l.kind === kind; }).map(function (l) {
        return '<div class="ffl-row"><label><input type="checkbox" data-l="' + esc(l.id) + '"><span>' + esc(l.title) + (l.sub ? '<small>' + esc(l.sub) + '</small>' : '') + '</span></label>' +
          '<a class="ffl-open" href="' + esc(l.href) + '" aria-label="' + esc(l.title) + ', its own page" title="Its own page">' + openIc + '</a></div>';
      }).join('');
    }
    var chipsOn = !!(data.chips && LAY.some(function (l) { return l.kind === 'points'; }));
    var jr = rows('journeys'), pr = rows('places');
    wrap.innerHTML = '<button type="button" id="ffl-btn" class="mf-btn" aria-expanded="false" aria-controls="ffl-menu">' + (chipsOn ? ic('journeys') + 'Journeys' : 'Show on map') + '<span class="ffl-n" hidden></span></button>' +
      '<div id="ffl-menu" role="group" aria-label="' + (chipsOn ? 'Journeys' : 'Show on map') + '" hidden>' +
      (jr ? '<fieldset><legend>Big journeys</legend>' + jr + '</fieldset>' : '') +
      (pr ? '<fieldset><legend>Places</legend>' + pr + '</fieldset>' : '') +
      '<button type="button" id="ffl-clear" hidden>Take them all off</button></div>';
    var btn = wrap.firstChild, menu = wrap.lastChild, badge = btn.querySelector('.ffl-n'), clear = menu.querySelector('#ffl-clear');
    function fitMenu() {   /* phone: the sheet stops below the page header showing at the top, so nothing in it is covered */
      var z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;   // Bigger text zooms the page
      if (window.innerWidth > 600) {   /* computer: the menu ends above the bottom of the screen */
        menu.style.maxHeight = Math.max(160, Math.min(560 * z, window.innerHeight - btn.getBoundingClientRect().bottom - 18) / z) + 'px'; return;
      }
      var top = 0; [].forEach.call(document.querySelectorAll('header, .site-header, #ff-hdr'), function (h) { var r = h.getBoundingClientRect(); if (r.bottom > top && r.top <= 1 && r.height) top = r.bottom; });
      menu.style.maxHeight = Math.max(160, (window.innerHeight - top - 24) / z) + 'px';
    }
    // v1.6.1 (Council M01): the bar holding the menu is raised while it is open, so the story strip below can't cover it
    function openMenu(v, focus) { if (v) { fitMenu(); if (chipsOn) { openMore(false); placeMenu(menu, btn); } } menu.hidden = !v; var raise = wrap.closest('#mf-bar') || wrap.parentElement; if (raise) raise.classList.toggle('ffl-raised', !!v); btn.setAttribute('aria-expanded', v); if (v && focus) { var f = menu.querySelector('input'); if (f) f.focus(); } }
    btn.addEventListener('click', function () { openMenu(menu.hidden, false); });
    document.addEventListener('click', function (e) { if (e.isTrusted && !wrap.contains(e.target) && !menu.contains(e.target)) openMenu(false); });   // the map clicks its own controls while it starts up
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { openMenu(false); btn.focus(); } });
    menu.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { openMenu(false); btn.focus(); } });
    menu.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.l; if (k) setLayer(k, e.target.checked); });
    clear.addEventListener('click', function () { Object.keys(on).forEach(function (k) { setLayer(k, false); }); btn.focus(); openMenu(false); });

    /* the panel: the list of what is on the map, and a journey's card */
    var host = map.getContainer();
    var panel = document.createElement('section'); panel.id = 'ffl-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Journeys on the map');
    var live = document.createElement('p'); live.className = 'ffl-sr'; live.setAttribute('role', 'status');
    host.appendChild(panel); host.appendChild(live);
    L.DomEvent.disableClickPropagation(panel); L.DomEvent.disableScrollPropagation(panel);
    if (!map.getPane('fflP')) { var pp = map.createPane('fflP'); pp.style.zIndex = 640; }

    /* v1.8.0: the switches across the top of the map (built only when the archive has point layers) */
    var bar = null, picker = null, more = null, moreBtn = null, chipBtn = {};
    function placeMenu(m, b) {   // a menu opens under its switch, kept inside the map
      if (window.innerWidth <= 600) { m.style.left = ''; return; }
      var z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;   // Bigger text zooms the page
      var x = (b.getBoundingClientRect().left - bar.getBoundingClientRect().left) / z;
      m.style.left = Math.max(0, Math.min(x, bar.clientWidth - m.offsetWidth)) + 'px';
    }
    function leave(m, b, close) { m.addEventListener('focusout', function (e) { var t = e.relatedTarget; if (t && !m.contains(t) && t !== b) close(); }); }
    function openMore(v, focus) {
      if (!more) return;
      if (v) { openMenu(false); more.hidden = false; placeMenu(more, moreBtn); } else more.hidden = true;
      moreBtn.setAttribute('aria-expanded', !!v);
      if (v && focus) { var f = more.querySelector('input'); if (f) f.focus(); }
    }
    if (chipsOn) {
      bar = document.createElement('div'); bar.id = 'ffx-bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'What would you like to explore?');
      var row = document.createElement('div'); row.className = 'ffx-row'; bar.appendChild(row);
      CHIPS.forEach(function (c) {
        if (c[0] === 'journeys') { if (jr || pr) row.appendChild(wrap); return; }
        var lid = data.chips[c[0]], l = lid && byId(lid);
        if (!l) return;   // this archive has no such layer: no empty switch
        var b = document.createElement('button'); b.type = 'button'; b.className = 'ffx-chip'; b.setAttribute('aria-pressed', 'false'); b.dataset.l = lid;
        b.innerHTML = ic(lid) + esc(c[1]);
        b.addEventListener('click', function () { setLayer(lid, !on[lid]); });
        row.appendChild(b); chipBtn[lid] = b;
      });
      var extra = LAY.filter(function (l) { return l.kind === 'points' && l.more; });
      if (extra.length) {
        var secs = [];
        extra.forEach(function (l) { if (secs.indexOf(l.more) < 0) secs.push(l.more); });
        moreBtn = document.createElement('button'); moreBtn.type = 'button'; moreBtn.className = 'ffx-chip ffx-more'; moreBtn.setAttribute('aria-expanded', 'false'); moreBtn.setAttribute('aria-controls', 'ffx-menu');
        moreBtn.innerHTML = ic('more') + 'More';
        moreBtn.setAttribute('aria-label', 'More ways to explore');
        more = document.createElement('div'); more.id = 'ffx-menu'; more.hidden = true; more.setAttribute('role', 'group'); more.setAttribute('aria-label', 'More ways to explore');
        more.innerHTML = secs.map(function (sct) {
          return '<fieldset><legend>' + esc(sct) + '</legend>' + extra.filter(function (l) { return l.more === sct; }).map(function (l) {
            return '<div class="ffl-row"><label><input type="checkbox" data-l="' + esc(l.id) + '">' + ic(l.id) + '<span>' + esc(l.title) + (l.sub ? '<small>' + esc(l.sub) + '</small>' : '') + '</span></label></div>';
          }).join('') + '</fieldset>';
        }).join('');
        bar.appendChild(moreBtn); bar.appendChild(more);
        moreBtn.addEventListener('click', function () { openMore(more.hidden, false); });
        more.addEventListener('change', function (e) { var k = e.target.dataset && e.target.dataset.l; if (k) setLayer(k, e.target.checked); });
        more.addEventListener('keydown', function (e) { if (e.key === 'Escape') { openMore(false); moreBtn.focus(); } });
        moreBtn.addEventListener('keydown', function (e) { if (e.key === 'Escape') openMore(false); });
        document.addEventListener('click', function (e) { if (e.isTrusted && !moreBtn.contains(e.target) && !more.contains(e.target)) openMore(false); });
      }
      bar.appendChild(menu);   // the Big journeys list opens under its switch, outside the sliding row
      leave(menu, btn, function () { openMenu(false); }); if (more) leave(more, moreBtn, function () { openMore(false); });
      // the row slides sideways when the switches don't all fit; a fade at its end says there are more
      function cut() { row.classList.toggle('ffx-cut', row.scrollWidth - row.scrollLeft - row.clientWidth > 2); if (!menu.hidden) placeMenu(menu, btn); }
      row.addEventListener('scroll', cut, { passive: true }); window.addEventListener('resize', cut); setTimeout(cut, 0);
      host.classList.add('ffx-on');
      // Keep map controls in the toolbar. The same layer controls and handlers serve both layouts.
      picker = document.createElement('button');
      picker.id = 'map-pick'; picker.type = 'button'; picker.className = 'ffs-ctl';
      picker.textContent = 'Explore patterns ▾';
      picker.setAttribute('aria-expanded','false'); picker.setAttribute('aria-controls',bar.id);
      bar.classList.add('qc-picker'); bar.hidden = true;
      var style = document.createElement('style');
      style.textContent = '#map-pick{order:-1;flex:0 1 auto;min-height:44px;max-width:100%;padding:5px 12px;border:1px solid #755775;border-radius:12px;background:#fff;color:#39243a;font:600 15px/1.2 system-ui;cursor:pointer}#map-pick[aria-expanded=true]{background:#39243a;color:white}#ffx-bar.qc-picker[hidden]{display:none!important}#ffx-bar.qc-picker{position:fixed!important;z-index:2400;box-sizing:border-box;display:block;pointer-events:auto;inset:auto;overflow:auto;width:min(380px,calc(100vw - 24px));background:white;border:1px solid #cdbed2;border-radius:14px;box-shadow:0 8px 32px #39243a33;padding:12px}#ffx-bar.qc-picker .ffx-row{display:flex;flex-wrap:wrap;padding:0;overflow:visible;margin:0;mask-image:none}#ffx-bar.qc-picker .ffx-row:after{content:none}#ffx-bar.qc-picker #ffl-menu,#ffx-bar.qc-picker #ffx-menu{position:static!important;width:100%;box-shadow:none;box-sizing:border-box;margin:8px 0 0;max-height:none!important;overflow:visible}#map-pick:focus-visible,#ffx-bar.qc-picker button:focus-visible{outline:3px solid #935d13;outline-offset:2px}#ffx-bar.qc-picker .ffx-chip:disabled{opacity:.5}#ffx-bar.qc-picker .pick-close{display:block;margin:8px 0 0 auto;min-height:44px;border:0;border-radius:10px;padding:0 18px;background:#39243a;color:white;font:600 16px system-ui}';
      document.head.appendChild(style);
      var done = document.createElement('button');done.type='button';done.className='pick-close';done.textContent='Done';bar.appendChild(done);
      function position() {
        if (bar.hidden) return;
        var r=picker.getBoundingClientRect(), z=parseFloat(getComputedStyle(document.documentElement).zoom)||1;
        bar.style.width=Math.min(380,(innerWidth-24)/z)+'px';
        bar.style.left=Math.max(10,Math.min(r.left,innerWidth-bar.getBoundingClientRect().width-10))/z+'px';
        var top=Math.max(8,Math.min(r.bottom+6,innerHeight-250));
        bar.style.top=top/z+'px';bar.style.maxHeight=Math.max(110,(innerHeight-top-86)/z)+'px';
      }
      function fold(back) {
        bar.hidden=true;picker.setAttribute('aria-expanded','false');openMenu(false);openMore(false);
        if(back) picker.focus({preventScroll:true});
      }
      function unfold() {
        bar.hidden=false;picker.setAttribute('aria-expanded','true');position();
        var first=bar.querySelector('button:not(:disabled)'); if(first) first.focus({preventScroll:true});
      }
      picker.addEventListener('click',function(){if(bar.hidden)unfold();else fold(true);});
      done.addEventListener('click',function(){fold(true);});
      bar.addEventListener('keydown',function(e){if(e.key==='Escape'){e.preventDefault();fold(true);}});
      document.addEventListener('click',function(e){if(!bar.hidden&&!bar.contains(e.target)&&!picker.contains(e.target))fold(false);},true);
      document.addEventListener('focusin',function(e){if(!bar.hidden&&!bar.contains(e.target)&&!picker.contains(e.target))fold(false);});
      window.addEventListener('resize',position);
      var dockTries=0;
      function dock() {
        var tools=document.getElementById('mf-tools');
        if(!tools && dockTries++<50){setTimeout(dock,100);return;}
        (tools || host.parentNode).prepend(picker);
        picker.after(bar);
        if(window.FF_BJ || location.hash==='#journeys'){unfold();openMenu(true,true);}
      }
      dock();
      window.addEventListener('hashchange',function(){if(location.hash==='#journeys')unfold();});
      L.DomEvent.disableClickPropagation(bar); L.DomEvent.disableScrollPropagation(bar);
      bar.addEventListener('keydown', function (e) { e.stopPropagation(); });   // arrow keys and +/- stay with the switches, not the map
    }
    // v1.8.0 (06 F-mx-b): a pin's card closes back to its pin, by Escape or Close
    function backToPin() { var it = sel, el = it && it.pin && it.pin.getElement && it.pin.getElement(); hidePanel(); if (el && el.isConnected) el.focus({ preventScroll: true }); else (chipBtn[it && it.l.id] || btn).focus(); }
    panel.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Escape') { if (sel && sel.l.kind === 'points') return backToPin(); if (sel) { var was = sel; showList(); refocus(was); } else { hidePanel(); btn.focus(); } } });

    function byId(id) { for (var i = 0; i < LAY.length; i++) if (LAY[i].id === id) return LAY[i]; }
    function latlngsOf(l) { var a = []; l.journeys.forEach(function (j) { (j.far ? j.pts.slice(-1) : j.pts).forEach(function (p) { a.push(p); }); }); return a; }   // v1.8.4: a far-off start (j.far) never widens the frame
    function fit(pts, max) {
      if (!pts.length) return;
      var wide = host.clientWidth > 700 && !panel.hidden;
      map.flyToBounds(L.latLngBounds(pts), { paddingTopLeft: [30, 30], paddingBottomRight: [wide ? 350 : 30, wide ? 30 : Math.round(host.clientHeight * 0.45)], maxZoom: max || 6, duration: calm() ? 0 : 0.8, animate: !calm() });
    }

    // v1.8.4 (31 Dec 2026, Halley on Down the Great Wagon Road: "this doesn't need to have the atlantic in it?"): a move
    // whose start is far outside its journey's frame comes in from the edge of the map as it stands, with a small mark there.
    function edgeOf(j) {   // where the drawn line leaves the map: [latlng, points from there on]; null when all of it is in view
      var z = map.getSize(), hr = host.getBoundingClientRect(), pr = panel.getBoundingClientRect(), m = 14, w = z.x < 700 ? z.x - 56 : z.x;   // a phone's buttons stand at the right
      if (z.x >= 700 && !panel.hidden && pr.width && pr.left > hr.left && pr.left < hr.right - 1) w = pr.left - hr.left;
      function out(p) { return p.x < m || p.x > w - m || p.y < m || p.y > z.y - m; }
      var P = j.pts.map(function (q) { return map.latLngToContainerPoint(q); }), n = P.length - 1;
      if (out(P[n])) return null;
      for (var i = n - 1; i >= 0; i--) if (out(P[i])) {
        var a = P[i + 1], b = P[i], lo = 0, hi = 1;
        for (var k = 0; k < 14; k++) { var f = (lo + hi) / 2; if (out(L.point(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f))) hi = f; else lo = f; }
        var e = L.point(a.x + (b.x - a.x) * lo, a.y + (b.y - a.y) * lo), q = map.containerPointToLatLng(e);
        return { e: e, at: q, pts: [[q.lat, q.lng]].concat(j.pts.slice(i + 1)) };
      }
      return null;
    }
    function fromEdge(j) { var e = edgeOf(j); return e ? e.pts : j.pts; }
    var edgeG = null;
    function edgeMarks() {
      if (edgeG) edgeG.clearLayers(); else edgeG = L.layerGroup().addTo(map);
      Object.keys(on).forEach(function (k) { if (groups[k]) groups[k].items.forEach(function (it) {
        var e = it.j.far && edgeOf(it.j); if (!e) return;
        var at = e.at, under = e.e.y < 40;
        L.circleMarker(at, { pane: 'fflJ', radius: 6, color: C.ribbon, weight: 2, fillColor: C.mustard, fillOpacity: 1 }).on('click', function () { select(it, true); }).addTo(edgeG);
        L.marker(at, { pane: 'fflJ', keyboard: false, interactive: false, icon: L.divIcon({ className: '', iconSize: [0, 0], html: '<span style="position:absolute;right:-8px;' + (under ? 'top' : 'bottom') + ':11px;white-space:nowrap;padding:2px 9px;border-radius:999px;background:' + C.ribbon + ';color:' + C.purple + ';font:600 15px/1.3 Inter,system-ui,sans-serif">' + esc(it.j.far) + '</span>' }) }).addTo(edgeG);
      }); });
    }
    map.on('moveend', edgeMarks);

    function pinOf(l, j) {   // v1.8.0: one pin per place, in the layer's colour and symbol, in the layer's own spot
      var k = look(l.id), sl = k.slot || [0, 0], n = (j.rows || []).length;
      var m = L.marker(j.pts[0], { pane: 'fflP', keyboard: true, title: place(j.title) + ', ' + l.title, alt: place(j.title),
        icon: L.divIcon({ className: 'ffx-pinwrap', iconSize: [24, 24], iconAnchor: [12 - sl[0], 12 - sl[1]],
          html: '<span class="ffx-pin" style="--c:' + k.c + (k.g ? ';--g:' + k.g : '') + '">' + IC[k.ic] + (n > 1 ? '<b>' + n + '</b>' : '') + '</span>' }) });
      return m;
    }
    function draw(l) {
      var g = L.layerGroup(), items = [];
      if (l.kind === 'points') {
        l.journeys.forEach(function (j) {
          var it = { j: j, l: l, lines: [] };
          it.pin = pinOf(l, j).addTo(g);
          it.pin.on('click', function () { select(it, true); });
          // Enter or Space on a focused pin opens its card with focus in it (06 F-mx-b); Leaflet only sends these as keypress
          it.pin.on('keypress', function (e) { var k = e.originalEvent && e.originalEvent.key; if (k === 'Enter' || k === ' ') { L.DomEvent.preventDefault(e.originalEvent); select(it, true, true); } });
          items.push(it);
        });
        return { g: g, items: items };
      }
      l.journeys.forEach(function (j) {
        var pts = j.pts, it = { j: j, l: l, lines: [] };
        if (pts.length > 1) {
          it.base = L.polyline(pts, { pane: 'fflJ', color: C.purple, weight: 5, opacity: 0.85, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(g);
          // a guess is drawn dotted, stretch by stretch, as on the journey pages
          var run = null;
          for (var i = 1; i < pts.length; i++) {
            var gs = !!(j.guess && j.guess[i - 1]) || (!j.guess.length && j.theory);
            if (!run || run.gs !== gs) { run = { gs: gs, pts: [pts[i - 1]] }; it.lines.push(run); }
            run.pts.push(pts[i]);
          }
          it.lines = it.lines.map(function (r) { return L.polyline(r.pts, { pane: 'fflJ', color: C.lav, weight: 2.4, dashArray: r.gs ? '2 7' : null, lineCap: 'round', interactive: false }).addTo(g); });
          it.hit = L.polyline(pts, { pane: 'fflJ', color: '#000', opacity: 0, weight: 18, interactive: true }).addTo(g);
        }
        var start = pts[0];
        it.pin = l.kind === 'places'
          ? L.marker(start, { pane: 'fflJ', keyboard: false, icon: L.divIcon({ className: 'ffl-stone', iconSize: [20, 24], iconAnchor: [10, 22],
              html: '<svg width="20" height="24" viewBox="0 0 20 24" aria-hidden="true"><path d="M3 22V9a7 7 0 0 1 14 0v13z" fill="' + C.mustard + '" stroke="' + C.ribbon + '" stroke-width="2"/></svg>' }) }).addTo(g)
          : L.circleMarker(start, { pane: 'fflJ', radius: 6, color: C.ribbon, weight: 2, fillColor: C.mustard, fillOpacity: 1 }).addTo(g);
        [it.hit, it.pin].forEach(function (x) {
          if (!x) return;
          x.bindTooltip(esc(j.title) + (j.when ? ' · ' + esc(j.when) : ''), { sticky: true, direction: 'top' });
          x.on('click', function () { select(it, true); });
        });
        items.push(it);
      });
      return { g: g, items: items };
    }

    function setLayer(k, v, preserveView) {
      var l = byId(k); if (!l) return;
      if (v && !on[k]) {
        if (!groups[k]) groups[k] = draw(l);
        groups[k].g.addTo(map); on[k] = true;
        // v1.7.1: the map keeps whichever style is selected (Halley 14 Dec: picking a journey must not switch to Four Frogs)
        sel = null; showList(); if (!preserveView) fit(latlngsOf(l), l.kind === 'points' ? 5 : l.journeys.some(function (j) { return j.far; }) ? 7 : 6);
      } else if (!v && on[k]) {
        map.removeLayer(groups[k].g); delete on[k];
        if (sel && sel.l.id === k) { stopPlay(); sel = null; }
        if (Object.keys(on).length) showList(); else hidePanel();
      }
      edgeMarks();
      var n = Object.keys(on).length;
      if (picker) {
        var active = Object.keys(on).map(byId).filter(Boolean);
        picker.textContent = (active.length === 1 ? active[0].title : active.length ? 'Patterns (' + active.length + ')' : 'Explore patterns') + ' ▾';
        picker.setAttribute('aria-label',active.length ? 'Explore patterns. On the map: ' + active.map(function(l){return l.title;}).join(', ') : 'Explore patterns');
      }
      map.getContainer().classList.toggle('ffl-dim', n > 0);
      // with the switches, the Journeys button counts the journeys on; each switch shows its own on/off
      var nj = chipsOn ? Object.keys(on).filter(function (x) { var y = byId(x); return y && y.kind === 'journeys'; }).length : n;
      badge.hidden = !nj; badge.textContent = nj; badge.setAttribute('aria-label', nj + ' on the map');
      if (chipsOn) btn.classList.toggle('ffx-has', nj > 0);
      if (chipBtn[k]) chipBtn[k].setAttribute('aria-pressed', on[k] ? 'true' : 'false');
      if (more) { var mc = more.querySelector('input[data-l="' + k + '"]'); if (mc) mc.checked = !!on[k]; }
      clear.hidden = !n;
      var cb = menu.querySelector('input[data-l="' + k + '"]'); if (cb) cb.checked = !!on[k];
      live.textContent = (v ? l.title + ' is on the map' + (l.kind === 'points' ? ': ' + l.journeys.length + (l.journeys.length === 1 ? ' place.' : ' places.') : '.') : l.title + ' is off the map.');
    }

    /* The panel is one fixed frame (Halley, 14 Dec 2026: "our audience's eyes shouldn't jump around to see the same
       thing"): same place, same size, the back button, title and close in the same top row and the actions in the same
       bottom row, for the list and for every card. Only the words in the middle change. */
    function frame(title, back, body, foot) {
      panel.innerHTML = '<div class="ffl-top"><button type="button" class="ffl-back" aria-label="All on the map"' + (back ? '' : ' disabled aria-hidden="true" tabindex="-1"') + '>&lsaquo;</button>' +
        '<h2>' + esc(title) + '</h2><button type="button" class="ffl-x" aria-label="Close">&times;</button></div>' +
        '<div class="ffl-body">' + body + '</div><div class="ffl-foot">' + foot + '</div>';
      panel.hidden = false;
      panel.querySelector('.ffl-x').addEventListener('click', function () { if (sel && sel.l.kind === 'points') return backToPin(); hidePanel(); btn.focus(); });
      if (back) panel.querySelector('.ffl-back').addEventListener('click', function () { var was = sel; showList(); refocus(was); });
    }
    function refocus(was) {
      var b = was && panel.querySelector('li button[data-l="' + was.l.id + '"][data-i="' + groups[was.l.id].items.indexOf(was) + '"]');
      (b || panel.querySelector('li button') || panel.querySelector('.ffl-x')).focus();
    }
    function hidePanel() { stopPlay(); paint(null); sel = null; panel.hidden = true; }
    function showList() {
      stopPlay(); paint(null); sel = null;
      var h = '';
      LAY.forEach(function (l) {
        if (!on[l.id]) return;
        h += '<h3>' + esc(l.title) + '</h3><ul>' + groups[l.id].items.map(function (it, i) {
          var j = it.j, sub = l.kind === 'places' ? j.when : l.kind === 'points' ? [rowWord(l, j), j.when].filter(Boolean).join(' · ') : [j.when, place(j.from) && j.to ? place(j.from) + ' to ' + place(j.to) : place(j.from)].filter(Boolean).join(' · ');
          return '<li><button type="button" data-l="' + esc(l.id) + '" data-i="' + i + '">' + esc(l.kind === 'points' ? place(j.title) : j.title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button></li>';
        }).join('') + '</ul>';
      });
      var all = picked(), n = all.filter(function (it) { return it.j.pts.length > 1; }).length;
      frame('On the map', false, h, '<button type="button" class="ffl-play"' + (n ? '' : ' disabled') + '>' + (n > 1 ? 'Play all ' + n : 'Play') + '</button><button type="button" class="ffl-off">Take them all off</button>');
      var lp = panel.querySelector('.ffl-play'); if (n) lp.addEventListener('click', function () { toggle(all, lp); });
      panel.querySelector('.ffl-off').addEventListener('click', function () { Object.keys(on).forEach(function (k) { setLayer(k, false); }); btn.focus(); });
      [].forEach.call(panel.querySelectorAll('li button'), function (b) { b.addEventListener('click', function () { select(groups[b.dataset.l].items[+b.dataset.i], false, true); }); });
    }

    function paint(it) {
      Object.keys(groups).forEach(function (k) { groups[k].items.forEach(function (x) {
        var me = x === it;
        x.lines.forEach(function (ln) { ln.setStyle({ color: me ? C.lime : C.lav, weight: me ? 4 : 2.4 }); if (me) ln.bringToFront(); });
        if (x.pin.setStyle) x.pin.setStyle({ fillColor: me ? C.lime : C.mustard, color: me ? C.purple : C.ribbon });
        else if (x.l.kind === 'points' && x.pin._icon) x.pin._icon.classList.toggle('ffx-sel', me);
      }); });
    }

    function rowWord(l, j) {
      var n = (j.rows || []).length;
      if (l.id === 'x-stories') return n + (n === 1 ? ' story' : ' stories');
      if (l.id === 'x-history') return '';
      return n + (n === 1 ? ' person' : ' people');
    }
    function who(r) {   // a person's name, linked to their Wheel card when the archive names their card
      return r.pid ? '<a href="wheel.html?person=' + encodeURIComponent(r.pid) + '">' + esc(r.n) + '</a>' : '<span>' + esc(r.n) + '</span>';
    }
    function selectPoint(it, fromMap, focus) {
      var j = it.j, l = it.l, body = '<h3 class="ffl-sr">Place</h3><p class="ffl-title" tabindex="-1">' + esc(place(j.title)) + '</p>' +
        (j.when ? '<p class="ffl-eye">' + esc(j.when) + '</p>' : '');
      if (l.id === 'x-stories' || l.id === 'x-history') {
        body += j.rows.map(function (r) {
          return '<div class="ffx-story"><h4>' + esc(r.t) + '</h4><p class="ffl-eye">' + esc(r.y1 && r.y1 !== r.y ? r.y + ' to ' + r.y1 : r.y) + '</p>' +
            (r.pic ? '<img src="' + esc(r.pic) + '" alt="" loading="lazy">' : '') + (r.x ? '<p>' + esc(r.x) + '</p>' : '') +
            (r.who && r.who.length ? '<p class="ffl-people">' + r.who.map(who).join(' ') + '</p>' : '') + '</div>';
        }).join('');
      } else {
        body += '<ul class="ffx-rows">' + j.rows.map(function (r) {
          var when = r.d || (r.y ? String(r.y) : '');
          return '<li>' + who(r) + '<small>' + esc([r.e, when, r.t ? (r.t.indexOf('to ') === 0 ? 'to ' + place(r.t.slice(3)) : r.t.indexOf('from ') === 0 ? 'from ' + place(r.t.slice(5)) : r.t) : ''].filter(Boolean).join(' · ')) + '</small></li>';
        }).join('') + '</ul>';
      }
      // the same two buttons in the same places as on a journey's card ("fixed" rule): Zoom in here, then the layer's page or Take it off
      var foot = '<button type="button" class="ffl-play">Zoom in here</button>' +
        (l.href ? '<a class="ffl-btn" href="' + esc(l.href) + '">Its own page</a>' : '<button type="button" class="ffl-off">Take ' + esc(l.title) + ' off</button>');
      frame(l.title, true, body, foot);
      panel.querySelector('.ffl-play').addEventListener('click', function () { map.flyTo(j.pts[0], Math.max(map.getZoom(), 9), { duration: calm() ? 0 : 0.8, animate: !calm() }); });
      var off = panel.querySelector('.ffl-off'); if (off) off.addEventListener('click', function () { setLayer(l.id, false); (chipBtn[l.id] || moreBtn || btn).focus(); });
      // Leaflet hands focus back to the map after a pin's click, so the card takes it a moment later
      if (focus || fromMap) setTimeout(function () { var t = panel.querySelector('.ffl-title'); if (t && !panel.hidden) t.focus({ preventScroll: true }); }, 0);
      live.textContent = place(j.title) + ', ' + l.title;
      fit(j.pts, 7);
    }
    function select(it, fromMap, focus) {
      if (it.l.kind === 'points') { stopPlay(); sel = it; paint(it); return selectPoint(it, fromMap, focus); }
      stopPlay(); sel = it; paint(it);
      var j = it.j, l = it.l;
      var route = l.kind === 'places' ? '' : [place(j.from), place(j.to)].filter(Boolean).join(' to ');
      var body = (j.eyebrow ? '<p class="ffl-eye">' + esc(j.eyebrow) + '</p>' : '') +
        '<h3 class="ffl-sr">Journey</h3><p class="ffl-title" tabindex="-1">' + esc(j.title) + '</p>' +
        (j.when ? '<p class="ffl-eye">' + esc(j.when) + '</p>' : '') +
        (route ? '<p class="ffl-route">' + esc(route) + '</p>' : (l.kind === 'places' && j.from ? '<p class="ffl-route">' + esc(j.from) + '</p>' : '')) +
        (j.text ? '<p>' + esc(j.text) + '</p>' : '') +
        (j.facts && j.facts.length ? '<dl>' + j.facts.map(function (f) { return '<dt>' + esc(f[0]) + '</dt><dd>' + (f[2] ? '<a href="' + esc(f[2]) + '">' + esc(f[1]) + '</a>' : esc(f[1])) + '</dd>'; }).join('') + '</dl>' : '') +
        (j.people && j.people.length ? '<p class="ffl-people">' + j.people.map(function (p) { return p.href ? '<a href="' + esc(p.href) + '">' + esc(p.n) + '</a>' : esc(p.n); }).join(' ') + '</p>' : '');
      // Play keeps its place and size on every card; a graveyard (one place, no route) shows it greyed out
      var foot = '<button type="button" class="ffl-play"' + (j.pts.length > 1 ? '' : ' disabled') + '>Play</button>' +
        '<a class="ffl-btn" href="' + esc(l.href) + '">Its own page</a>';
      frame(l.title, true, body, foot);
      var pb = panel.querySelector('.ffl-play'); if (j.pts.length > 1) pb.addEventListener('click', function () { toggle([it], pb); });
      if (focus || fromMap) { var t = panel.querySelector('.ffl-title'); if (t) t.focus({ preventScroll: true }); }
      live.textContent = j.title + (j.when ? ', ' + j.when : '');
      if (j.far) fit(latlngsOf(l), 7); else fit(j.pts, j.pts.length > 1 ? 7 : 8);   // v1.8.4: a move from far off keeps the journey's own frame
    }

    /* Play: a lime trail and dot run the route, as on the journey pages; Less motion shows the whole trail at once.
       v1.7.4: Play runs only picked journeys (list = every picked one, date order); everything else fades while it plays. */
    function yearOf(j) { var m = /\d{4}/.exec(j.when || ''); return m ? +m[0] : 9999; }
    function picked() {
      var a = [];
      LAY.forEach(function (l) { if (on[l.id] && groups[l.id]) groups[l.id].items.forEach(function (it) { a.push(it); }); });
      return a.map(function (it, i) { return { it: it, i: i }; })
        .sort(function (x, y) { return (yearOf(x.it.j) - yearOf(y.it.j)) || (x.i - y.i); }).map(function (x) { return x.it; });
    }
    function fade(list) {   // null = everything back to normal
      host.classList.toggle('ffl-playing', !!list);
      Object.keys(groups).forEach(function (k) { groups[k].items.forEach(function (x) {
        var o = !list || list.indexOf(x) >= 0 ? 1 : 0.15;
        if (x.base) x.base.setStyle({ opacity: 0.85 * o });
        x.lines.forEach(function (ln) { ln.setStyle({ opacity: o }); });
        if (x.pin.setStyle) x.pin.setStyle({ opacity: o, fillOpacity: o }); else if (x.pin.setOpacity) x.pin.setOpacity(o);
      }); });
    }
    function label(pb, s) {   // the map's own round button shows symbols; the panel's buttons show words
      if (!pb) return;
      if (pb.id === 'ov-play') { pb.textContent = s === 'Stop' ? '❚❚' : '▶'; pb.setAttribute('aria-label', s === 'Stop' ? 'Pause' : 'Play'); }
      else pb.textContent = s;
    }
    function startPlay(list, pb) {
      list = list.filter(function (it) { return it.j.pts.length > 1; });
      if (!list.length) return;
      var g = L.layerGroup().addTo(map), me = { g: g, pb: pb, raf: 0, idle: label.bind(null, pb, pb && pb.id !== 'ov-play' && pb.textContent.indexOf('Play all') === 0 ? pb.textContent : 'Play') };
      var ov = document.getElementById('ov-play');   // the family-wide player stops first, so only one thing plays
      if (ov && ov.getAttribute('aria-label') === 'Pause')   /* ours was stopped above and reset the label, so Pause here means the family player runs */
        { pass = true; try { ov.click(); } finally { pass = false; } }
      play = me; fade(list); label(pb, 'Stop');
      if (list.length > 1) fit(latlngsOf({ journeys: list.map(function (it) { return it.j; }) }));
      var n = 0;
      (function next() {
        if (play !== me) return;
        if (n >= list.length) { me.raf = 0; me.ended = true; label(pb, pb && pb.id === 'ov-play' ? 'Play' : 'Play again'); live.textContent = 'The end of ' + (list.length > 1 ? 'the picked journeys.' : list[0].j.title + '.'); return; }
        var it = list[n++];
        if (list.length > 1) paint(it);
        live.textContent = 'Playing ' + it.j.title + '.';
        var pts = (it.j.far ? fromEdge(it.j) : it.j.pts).map(function (p) { return L.latLng(p[0], p[1]); }), d = [0];
        for (var i = 1; i < pts.length; i++) d.push(d[i - 1] + pts[i - 1].distanceTo(pts[i]));
        var total = d[d.length - 1] || 1, ms = Math.max(2500, Math.min(9000, total / 1000 * 1.6));
        var cas = L.polyline([pts[0]], { pane: 'fflJ', color: C.purple, weight: 7, lineCap: 'round', interactive: false }).addTo(g);
        var tr = L.polyline([pts[0]], { pane: 'fflJ', color: C.lime, weight: 4, lineCap: 'round', interactive: false }).addTo(g);
        var dot = L.circleMarker(pts[0], { pane: 'fflJ', radius: 7, color: C.purple, weight: 2, fillColor: C.lime, fillOpacity: 1, interactive: false }).addTo(g);
        function at(s) {
          var k = 1; while (k < d.length - 1 && d[k] < s) k++;
          var a = pts[k - 1], b = pts[k], f = d[k] > d[k - 1] ? (s - d[k - 1]) / (d[k] - d[k - 1]) : 1;
          f = Math.max(0, Math.min(1, f));
          return { k: k, p: L.latLng(a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f) };
        }
        function done() { tr.setLatLngs(pts); cas.setLatLngs(pts); dot.setLatLng(pts[pts.length - 1]); if (n < list.length) dot.remove(); next(); }
        if (calm()) return done();
        var t0 = performance.now();
        (function step(now) {
          if (play !== me) return;
          var f = Math.min(1, (now - t0) / ms);
          if (f >= 1) return done();
          var q = at(f * total), line = pts.slice(0, q.k).concat([q.p]);
          tr.setLatLngs(line); cas.setLatLngs(line); dot.setLatLng(q.p);
          me.raf = requestAnimationFrame(step);
        })(t0);
      })();
    }
    // Play / Stop / Play again: a finished run starts over on the first press
    function toggle(list, pb) { var again = play && play.ended && play.pb === pb, busy = play && !play.ended && play.pb === pb; stopPlay(); if (!busy || again) startPlay(list, pb); }
    function stopPlay() {
      if (!play) return;
      var p = play; play = null;
      if (p.raf) cancelAnimationFrame(p.raf);
      map.removeLayer(p.g); fade(null); paint(sel);
      if (p.pb && p.pb.isConnected) p.idle();
    }
    /* the map's own play button: while anything is picked under Show on map, it plays only those (never the unpicked ones) */
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('#ov-play');
      if (pass || !b || !Object.keys(on).length) return;
      var go = picked().filter(function (it) { return it.j.pts.length > 1; });
      if (!go.length) return;   // only places are picked (Stories, Graveyards): nothing here can run, so the map plays its years as usual
      e.preventDefault(); e.stopImmediatePropagation();
      toggle(go, b);
    }, true);

    /* where the button goes: beside Places once the map's tool row is built (o.before), else the top of the map area */
    var tries = 0;
    var catalogue = LAY.slice();
    function refreshScope() {
      var enabled = Object.keys(on);
      if (enabled.length) { stopPlay(); enabled.forEach(function (k) { setLayer(k, false); }); }
      groups = {};
      var current = scopedLayers(catalogue, window.FFExplore, window.FFShare, (window.FF_LINES_DATA || {}).branches || []);
      LAY.splice.apply(LAY, [0, LAY.length].concat(current));
      [menu,more].forEach(function (el) {
        if (!el) return;
        el.querySelectorAll('input[data-l]').forEach(function (c) {
          c.disabled = !byId(c.dataset.l);
          var row = c.closest('.ffl-row') || c.closest('label');
          if (row) row.style.display = c.disabled ? 'none' : '';
        });
      });
      Object.keys(chipBtn).forEach(function (k) { chipBtn[k].disabled = !byId(k); });
      enabled.forEach(function (k) { setLayer(k, true, true); });
    }
    refreshScope();
    document.addEventListener('ff-family-change', refreshScope);
    (function put() {
      if (chipsOn) {
        if (!picker && (window.FF_BJ || location.hash === '#journeys')) openMenu(true, true);
        var m0 = window.FF_SHOW || (/[#&]show=([a-z0-9-]+)/.exec(location.hash) || [])[1];
        if (m0 && byId(m0)) setTimeout(function () { setLayer(m0, true); }, 1200);
        return;
      }
      var before = (o.before && o.before()) || document.getElementById('mf-places') || document.getElementById('ph-btn'), tools = document.getElementById('mf-tools');
      if (before && before.parentNode) before.parentNode.insertBefore(wrap, before);
      else if (tools) tools.appendChild(wrap);
      else if (++tries < 40) return setTimeout(put, 100);
      else (document.querySelector('main') || document.body).prepend(wrap);
      if (window.FF_BJ || location.hash === '#journeys') { openMenu(true, true); try { wrap.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
      var m = window.FF_SHOW || (/[#&]show=([a-z0-9-]+)/.exec(location.hash) || [])[1];   // storymap.html#show=volga
      if (m && byId(m)) setTimeout(function () { setLayer(m, true); }, 1200);   // after the page's own opening view
    })();
    window.addEventListener('hashchange', function () { if (location.hash === '#journeys') openMenu(true, true); });
    return { set: setLayer, layers: LAY };
  }

  window.FFMapLayers = { attach: attach, version: '1.8.1' };
})();
