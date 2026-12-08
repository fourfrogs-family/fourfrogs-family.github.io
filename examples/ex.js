/* Audience examples: one wheel + record card engine, fed by window.EX from each page's data.js.
   Everything shown is made up (frog families). Plain presentation only: no search, matching, accounts or storage. */
(function () {
  var D = window.EX; if (!D) return;
  var NS = 'http://www.w3.org/2000/svg', C = 280;
  var byId = {}, order = [];
  function reg(o, ring, parent) { o.ring = ring; o.parent = parent; byId[o.id] = o; order.push(o); }
  reg(D.centre, 0, null);
  D.groups.forEach(function (g) { reg(g, 1, D.centre); (g.items || []).forEach(function (i) { i.color = i.color || g.color; reg(i, 2, g); }); });

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // [[id|text]] inside any text becomes a button that opens that record.
  function rich(s) { return esc(s).replace(/\[\[([\w-]+)\|([^\]]+)\]\]/g, function (m, id, t) { return byId[id] ? '<button type="button" class="go" data-go="' + id + '">' + t + '</button>' : t; }); }
  function tint(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; function m(v) { return Math.round(v + (255 - v) * k); } return 'rgb(' + m(r) + ',' + m(g) + ',' + m(b) + ')'; }
  function pt(r, a) { return [C + r * Math.cos(a), C + r * Math.sin(a)]; }
  function arc(r0, r1, a0, a1) {
    var big = a1 - a0 > Math.PI ? 1 : 0, p0 = pt(r1, a0), p1 = pt(r1, a1), p2 = pt(r0, a1), p3 = pt(r0, a0);
    return 'M' + p0 + 'A' + r1 + ',' + r1 + ' 0 ' + big + ' 1 ' + p1 + 'L' + p2 + 'A' + r0 + ',' + r0 + ' 0 ' + big + ' 0 ' + p3 + 'Z';
  }

  /* ---------- wheel ---------- */
  var wheel = document.getElementById('wheel'), svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 560 560'); svg.setAttribute('width', '560'); svg.setAttribute('height', '560'); svg.setAttribute('aria-hidden', 'true');
  wheel.appendChild(svg);
  var shapes = {}, labels = {};
  var total = D.groups.reduce(function (s, g) { return s + Math.max(1, (g.items || []).length); }, 0);
  var a = -Math.PI / 2 - (Math.PI * 2) * Math.max(1, (D.groups[0].items || []).length) / total / 2, gap = 0.012;
  function label(o, x, y, fg, max) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'who' + (o.ring === 0 ? ' c' : ''); b.dataset.go = o.id;
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.color = fg; if (max) b.style.maxWidth = Math.max(70, max) + 'px';
    b.innerHTML = esc(o.label) + (o.sub && o.ring < 2 ? '<span>' + esc(o.sub) + '</span>' : '');
    b.setAttribute('aria-pressed', 'false'); wheel.appendChild(b); labels[o.id] = b;
  }
  D.groups.forEach(function (g) {
    var n = Math.max(1, (g.items || []).length), span = Math.PI * 2 * n / total, a0 = a, a1 = a + span;
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', arc(74, 168, a0 + gap, a1 - gap)); p.setAttribute('fill', g.color);
    p.setAttribute('stroke', '#fff'); p.setAttribute('stroke-width', '2'); p.dataset.go = g.id; svg.appendChild(p); shapes[g.id] = p;
    var m = pt(121, (a0 + a1) / 2); label(g, m[0], m[1], '#fff', 121 * span * 0.9);
    (g.items || []).forEach(function (it, k) {
      var b0 = a0 + span * k / n, b1 = a0 + span * (k + 1) / n;
      var q = document.createElementNS(NS, 'path'); q.setAttribute('d', arc(176, 270, b0 + gap, b1 - gap)); q.setAttribute('fill', tint(g.color, 0.72));
      q.setAttribute('stroke', g.color); q.setAttribute('stroke-width', '1.5'); q.setAttribute('stroke-dasharray', '5 4'); q.dataset.go = it.id; svg.appendChild(q); shapes[it.id] = q;
      var mm = pt(223, (b0 + b1) / 2); label(it, mm[0], mm[1], '#2a1a2c', 223 * (b1 - b0) * 0.92);
    });
    a = a1;
  });
  var cc = document.createElementNS(NS, 'circle'); cc.setAttribute('cx', C); cc.setAttribute('cy', C); cc.setAttribute('r', 66);
  cc.setAttribute('fill', D.centre.color || '#5b3a7a'); cc.setAttribute('stroke', '#fff'); cc.setAttribute('stroke-width', '3'); cc.setAttribute('class', 'seg'); cc.dataset.go = D.centre.id;
  svg.appendChild(cc); shapes[D.centre.id] = cc; label(D.centre, C, C, '#fff', 124);

  // Phone list (the wheel's labels are too small to read below 600 px).
  var list = document.getElementById('list');
  if (list) {
    var h = '<div><button type="button" class="chip" data-go="' + D.centre.id + '">' + esc(D.centre.label) + '</button></div>';
    D.groups.forEach(function (g) {
      h += '<h2>' + esc(g.label) + '</h2><div><button type="button" class="chip" data-go="' + g.id + '">About this</button>';
      (g.items || []).forEach(function (i) { h += '<button type="button" class="chip" data-go="' + i.id + '">' + esc(i.label) + '</button>'; });
      h += '</div>';
    });
    list.innerHTML = h;
  }
  function fit() { var ww = document.getElementById('wheelWrap'), s = Math.min(1, ww.clientWidth / 560); wheel.style.transform = 'scale(' + s + ')'; ww.style.height = 560 * s + 'px'; }
  addEventListener('resize', fit); fit();

  /* ---------- pictures (simple drawn stand-ins, no real images) ---------- */
  function frog(c, extra) {
    return '<rect width="200" height="184" fill="' + tint(c, .8) + '"/><g transform="translate(36,30) scale(2)"><ellipse cx="32" cy="40" rx="24" ry="17" fill="' + c + '"/><circle cx="19" cy="22" r="9" fill="' + c + '"/><circle cx="45" cy="22" r="9" fill="' + c + '"/><circle cx="19" cy="21" r="4" fill="#f1e7cf"/><circle cx="45" cy="21" r="4" fill="#f1e7cf"/><circle cx="19" cy="21" r="2" fill="#2a1a2c"/><circle cx="45" cy="21" r="2" fill="#2a1a2c"/><path d="M21 43 Q32 51 43 43" fill="none" stroke="#2a1a2c" stroke-width="2" stroke-linecap="round"/>' + (extra || '') + '</g>';
  }
  var ACC = { glasses: '<g fill="none" stroke="#2a1a2c" stroke-width="1.6"><circle cx="19" cy="21" r="6"/><circle cx="45" cy="21" r="6"/><path d="M25 21h14"/></g>', hat: '<path d="M8 13h48l-6-4H14z" fill="#351f38"/><rect x="18" y="1" width="28" height="10" rx="2" fill="#351f38"/>', bow: '<path d="M26 55l6 3 6-3-6-3z" fill="#c65c44"/>', flower: '<circle cx="54" cy="10" r="4" fill="#d9982b"/><circle cx="54" cy="10" r="1.6" fill="#fff"/>', cap: '<path d="M6 14q26-16 52 0z" fill="#3f5f8f"/>' };
  var PICS = {
    frog: function (p) { return frog(p.c || '#688243', (p.acc || []).map(function (k) { return ACC[k] || ''; }).join('')); },
    stone: function (p) { return '<rect width="200" height="184" fill="#dfe6cf"/><rect y="140" width="200" height="44" fill="#9caf45"/><path d="M60 150V70q40-46 80 0v80z" fill="#b9b3a8" stroke="#7d766c" stroke-width="3"/><text x="100" y="92" text-anchor="middle" font-family="Georgia" font-size="13" fill="#3d3832">' + esc(p.t1 || '') + '</text><text x="100" y="112" text-anchor="middle" font-family="Georgia" font-size="12" fill="#3d3832">' + esc(p.t2 || '') + '</text><circle cx="72" cy="150" r="7" fill="#d9982b"/><circle cx="128" cy="152" r="6" fill="#c65c44"/>'; },
    house: function (p) { return '<rect width="200" height="184" fill="#e7eef4"/><rect y="150" width="200" height="34" fill="#9caf45"/><path d="M40 80l60-44 60 44z" fill="#8c2f39"/><rect x="50" y="80" width="100" height="70" fill="' + (p.c || '#f1e7cf') + '" stroke="#6b4630" stroke-width="2"/><rect x="90" y="110" width="20" height="40" fill="#6b4630"/><rect x="60" y="92" width="18" height="18" fill="#bcd3e6" stroke="#6b4630"/><rect x="122" y="92" width="18" height="18" fill="#bcd3e6" stroke="#6b4630"/>' + (p.porch ? '<rect x="44" y="122" width="112" height="6" fill="#6b4630"/><rect x="48" y="128" width="4" height="22" fill="#6b4630"/><rect x="148" y="128" width="4" height="22" fill="#6b4630"/>' : '') + (p.flats ? '<rect x="50" y="113" width="100" height="3" fill="#6b4630"/>' : ''); },
    chapel: function () { return '<rect width="200" height="184" fill="#eef0e4"/><rect y="152" width="200" height="32" fill="#9caf45"/><rect x="64" y="80" width="72" height="72" fill="#f1e7cf" stroke="#6b4630" stroke-width="2"/><path d="M58 82l42-34 42 34z" fill="#4a2f4e"/><rect x="92" y="20" width="16" height="32" fill="#f1e7cf" stroke="#6b4630"/><path d="M88 22l12-14 12 14z" fill="#4a2f4e"/><path d="M90 152v-26a10 10 0 0 1 20 0v26z" fill="#6b4630"/><circle cx="100" cy="98" r="8" fill="#cad942" stroke="#6b4630"/>'; },
    book: function (p) { return '<rect width="200" height="184" fill="#f1e7cf"/><rect x="40" y="36" width="120" height="112" rx="4" fill="' + (p.c || '#8c2f39') + '"/><rect x="50" y="36" width="6" height="112" fill="#00000033"/><rect x="66" y="60" width="78" height="24" fill="#f1e7cf"/><text x="105" y="77" text-anchor="middle" font-family="Georgia" font-size="12" fill="#2a1a2c">' + esc(p.t || '') + '</text>'; },
    clip: function (p) { return '<rect width="200" height="184" fill="#e8dcbf"/><text x="100" y="30" text-anchor="middle" font-family="Georgia" font-weight="700" font-size="15" fill="#2b2218">' + esc(p.t || 'THE CROAKER') + '</text><path d="M20 38h160M20 42h160" stroke="#2b2218"/><g fill="#2b221855">' + [56, 66, 76, 86, 96, 106, 116, 126, 136, 146, 156].map(function (y) { return '<rect x="20" y="' + y + '" width="74" height="5"/><rect x="106" y="' + y + '" width="74" height="5"/>'; }).join('') + '</g>'; },
    lure: function () { return '<rect width="200" height="184" fill="#dfeaf0"/><path d="M40 92q60-40 110 0q-50 40-110 0z" fill="#d9982b" stroke="#6b4630" stroke-width="2"/><circle cx="130" cy="88" r="6" fill="#fff"/><circle cx="131" cy="88" r="3" fill="#2a1a2c"/><path d="M50 92h-20m0 0l-6-8m6 8l-6 8" stroke="#555" stroke-width="2" fill="none"/><path d="M86 72v40M100 70v44M114 72v40" stroke="#c65c44" stroke-width="3"/>'; },
    quilt: function () { var h = '<rect width="200" height="184" fill="#f1e7cf"/>', cs = ['#c65c44', '#cad942', '#688243', '#d9982b', '#8a6a8d', '#3f5f8f']; for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) h += '<rect x="' + (36 + c * 32) + '" y="' + (28 + r * 32) + '" width="32" height="32" fill="' + cs[(r * 3 + c) % 6] + '" stroke="#fff" stroke-width="2"/>'; return h; },
    key: function () { return '<rect width="200" height="184" fill="#ece6da"/><rect x="40" y="120" width="120" height="16" fill="#6b4630"/><rect x="70" y="100" width="60" height="20" fill="#3d3832"/><path d="M100 100V70" stroke="#3d3832" stroke-width="5"/><circle cx="100" cy="64" r="10" fill="#2a1a2c"/><path d="M130 110h20" stroke="#b07b20" stroke-width="4"/>'; },
    group: function (p) { var cs = p.cs || ['#688243', '#d9982b', '#c65c44', '#cad942']; var h = '<rect width="200" height="184" fill="' + (p.bg || '#e7e0cf') + '"/>'; cs.forEach(function (c, i) { var x = 14 + i * (172 / cs.length); h += '<g transform="translate(' + x + ',70) scale(' + (1.6 / Math.max(1, cs.length / 3)) + ')"><ellipse cx="32" cy="40" rx="24" ry="17" fill="' + c + '"/><circle cx="19" cy="22" r="9" fill="' + c + '"/><circle cx="45" cy="22" r="9" fill="' + c + '"/><circle cx="19" cy="21" r="3" fill="#2a1a2c"/><circle cx="45" cy="21" r="3" fill="#2a1a2c"/><path d="M22 43 Q32 50 42 43" fill="none" stroke="#2a1a2c" stroke-width="2"/></g>'; }); return h; },
    minutes: function () { return '<rect width="200" height="184" fill="#d9cfb8"/><rect x="46" y="22" width="108" height="140" fill="#fbf8f0" stroke="#9c8f78"/>' + [44, 56, 68, 80, 92, 104, 116, 128, 140].map(function (y, i) { return '<path d="M56 ' + y + 'h' + (i % 3 === 2 ? 60 : 88) + '" stroke="#3f5f8f" stroke-width="2"/>'; }).join('') + '<path d="M150 150l-20-20" stroke="#351f38" stroke-width="4"/>'; },
    map: function () { return '<rect width="200" height="184" fill="#e9e4cf"/><path d="M0 120q60-30 100 0t100-10" stroke="#7fa7c9" stroke-width="12" fill="none"/><g fill="#9caf45"><circle cx="40" cy="50" r="10"/><circle cx="150" cy="40" r="12"/><circle cx="120" cy="150" r="9"/></g><path d="M20 20h60v40H20z" fill="none" stroke="#6b4630" stroke-dasharray="4 3"/><path d="M110 70h60v30h-60z" fill="none" stroke="#6b4630" stroke-dasharray="4 3"/><circle cx="140" cy="85" r="5" fill="#c65c44"/>'; }
  };
  function picture(p) {
    if (!p) return '';
    var f = PICS[p.k] || PICS.frog;
    return '<figure class="photo"><svg viewBox="0 0 200 184" role="img" aria-label="' + esc(p.alt || p.cap || 'Drawing') + '">' + f(p) + '</svg>' + (p.cap ? '<figcaption>' + esc(p.cap) + '</figcaption>' : '') + '</figure>';
  }
  function paper(p) {
    if (!p) return '';
    if (p.type === 'clip') return '<div class="paper clip"><p class="mast">' + esc(p.mast) + '</p><p class="meta"><span>' + esc(p.date) + '</span><span>' + esc(p.page || '') + '</span></p><h3>' + esc(p.head) + '</h3><p class="b">' + rich(p.text) + '</p></div>';
    if (p.type === 'register') {
      var t = '<div class="paper"><p class="pt">' + esc(p.title) + '</p><table class="reg"><caption class="sr">' + esc(p.title) + '</caption><tr>' + p.cols.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr>';
      p.rows.forEach(function (r, i) { t += '<tr' + (i === p.key ? ' class="key"' : '') + '>' + r.map(function (c) { return '<td>' + rich(c) + '</td>'; }).join('') + '</tr>'; });
      return t + '</table>' + (p.note ? '<p class="pq">' + esc(p.note) + '</p>' : '') + '</div>';
    }
    var h = '<div class="paper"><p class="pt">' + esc(p.title) + '</p>';
    (p.rows || []).forEach(function (r) { h += '<p class="pr"><span>' + esc(r[0]) + '</span><span>' + rich(r[1]) + '</span></p>'; });
    if (p.quote) h += '<p class="pq">' + rich(p.quote) + '</p>';
    if (p.stamp) h += '<p class="ps">' + esc(p.stamp) + '</p>';
    return h + '</div>';
  }

  /* ---------- record card ---------- */
  var box = document.getElementById('dossier'), cur = null;
  function show(id, focus) {
    var o = byId[id]; if (!o) return; cur = id;
    var h = '<h2>' + esc(o.title || o.label) + '</h2>' + (o.small ? '<p class="small">' + esc(o.small) + '</p>' : '');
    if (o.pic || o.paper) h += '<div class="media">' + picture(o.pic) + paper(o.paper) + '</div>';
    if (o.facts && o.facts.length) { h += '<dl class="facts">'; o.facts.forEach(function (f) { h += '<dt>' + esc(f[0]) + '</dt><dd>' + rich(f[1]) + '</dd>'; }); h += '</dl>'; }
    if (o.lab) h += '<p class="story"><span class="lab">' + esc(o.lab) + '</span>' + rich(o.labNote || '') + '</p>';
    if (o.story) h += '<p class="story">' + rich(o.story) + '</p>';
    if (o.link) h += '<p><a class="btn main" href="' + esc(o.link.href) + '">' + esc(o.link.t) + '</a></p>';
    var kids = o.ring === 0 ? D.groups : (o.items || []);
    if (kids.length) h += '<div class="row">' + kids.map(function (k) { return '<button type="button" class="chip" data-go="' + k.id + '">' + esc(k.label) + '</button>'; }).join('') + '</div>';
    if (o.parent) h += '<p class="small"><button type="button" class="go" data-go="' + o.parent.id + '">Back to ' + esc(o.parent.label) + '</button></p>';
    box.innerHTML = h;
    Object.keys(shapes).forEach(function (k) { shapes[k].classList.toggle('on', k === id); });
    Object.keys(labels).forEach(function (k) { labels[k].setAttribute('aria-pressed', k === id ? 'true' : 'false'); });
    if (list) [].forEach.call(list.querySelectorAll('.chip'), function (c) { c.setAttribute('aria-pressed', c.dataset.go === id ? 'true' : 'false'); });
    if (history.replaceState) history.replaceState(null, '', '#' + id);
    if (focus) { box.setAttribute('tabindex', '-1'); box.focus({ preventScroll: false }); }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go]'); if (!t) return;
    show(t.dataset.go, !wheel.contains(t) || innerWidth < 900);
  });

  /* ---------- guided tour (the Silly Gilly card deck) ---------- */
  var deck = document.getElementById('deck'), step = 0, steps = (D.tour && D.tour.steps) || [];
  function drawTour() {
    if (!deck || !steps.length) { if (deck) deck.hidden = true; return; }
    var s = steps[step];
    deck.innerHTML = '<p class="t">' + esc(D.tour.title) + ' · ' + (step + 1) + ' of ' + steps.length + '</p><p class="q">' + esc(s[1]) + '</p><div class="row"><button type="button" class="btn" id="tPrev"' + (step ? '' : ' disabled') + '>Back</button><button type="button" class="btn" id="tNext"' + (step < steps.length - 1 ? '' : ' disabled') + '>Next</button></div>';
    document.getElementById('tPrev').onclick = function () { step--; drawTour(); show(steps[step][0]); };
    document.getElementById('tNext').onclick = function () { step++; drawTour(); show(steps[step][0]); };
  }
  drawTour();
  var start = (location.hash || '').slice(1);
  show(byId[start] ? start : (steps[0] ? steps[0][0] : D.centre.id));
})();
