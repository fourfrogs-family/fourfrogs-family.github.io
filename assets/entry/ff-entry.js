/* Card entry routes (Christmas postcards, C1 brief 15 Dec 2026; family addresses 19 Dec): /hiam-berg and /georgeson-rosenow
   (postcard QR codes), /harris-lunsford and /ledford-gibson (25 Dec), /clint, and one address per family (/hiam /berg /georgeson /rosenow /harris /ledford /gibson /lunsford).
   A printed address is a LOCATOR, never a key (RC03). It opens the same public Wheel anyone can already open, with a
   starting view picked for that card. It grants nothing, stores no identity and sends nothing anywhere.
   - Destinations are fixed here, inside this site only (no third-party redirect, no scan tracker).
   - "#all" or "#<branch>" after a route picks another starting view on the same Wheel (used by homepage words);
     only branches that the archive already shows are accepted.
   - The starting view lasts for this visit only: it goes in sessionStorage (this tab), so a scan never
     overwrites the choice someone saved on an earlier visit (engine explore v1.1.5 reads the visit copy first).
   - The only thing kept for later is which archive was opened last ("ff-app-family", the address alone), so the phone
     app's start page can open it again without listing any family by name (31 Dec 2026).
   - "?to=add" (the codeword box on /add/) goes on to that archive's Add something page. */
(function () {
  'use strict';
  var ROUTES = {
    // Halley 19 Dec: one family per surname address; the postcard QR codes open the pairs.
    // Halley 19 Dec: each postcard QR opens that side of the family as its own view (the whole archive shared down to
    // the two families, centred on that generation, four grandparent colours), not the main Wheel with slices lit.
    'hiam-berg':         { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['hiam', 'berg'], label: 'Hiam & Berg', page: 'wheel.html?share=hiam,berg' },
    'georgeson-rosenow': { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['georgeson', 'rosenow'], label: 'Georgeson & Rosenow', page: 'wheel.html?share=georgeson,rosenow' },
    // Halley, 25 Dec 2026: "i should have a harris-lunsford and a ledford-gibson". The two sides of Clint's archive.
    'harris-lunsford':   { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['harris', 'lunsford'], label: 'Harris & Lunsford', page: 'wheel.html?share=harris,lunsford' },
    'ledford-gibson':    { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['ledford', 'gibson'], label: 'Ledford & Gibson', page: 'wheel.html?share=ledford,gibson' },
    hiam:      { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['hiam'], label: 'Hiam' },
    georgeson: { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['georgeson'], label: 'Georgeson' },
    clint:     { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: [], label: '' },
    // single-family addresses (Halley, final Christmas QC 19 Dec): every eligible slice of the named family lights
    berg:      { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['berg'], label: 'Berg' },
    rosenow:   { a: 'georgeson-hiam', all: ['georgeson', 'rosenow', 'hiam', 'berg'], focus: ['rosenow'], label: 'Rosenow' },
    harris:    { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['harris'], label: 'Harris' },
    ledford:   { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['ledford'], label: 'Ledford' },
    gibson:    { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['gibson'], label: 'Gibson' },
    lunsford:  { a: 'harris-ledford-archive', all: ['harris', 'lunsford', 'ledford', 'gibson'], focus: ['lunsford'], label: 'Lunsford' }
  };
  var CAP = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var name = (location.pathname.split('/')[1] || '').toLowerCase();
  var r = ROUTES[name];
  if (!r) { location.replace('/404.html'); return; }
  var h = (location.hash || '').slice(1).toLowerCase(), focus = r.focus, label = r.label;
  if (h === 'all') { focus = []; label = ''; }
  else if (r.all.indexOf(h) >= 0) { focus = [h]; label = CAP(h); }
  var base = '/' + r.a + '/', add = /[?&]to=add\b/.test(location.search);
  try { localStorage.setItem('ff-app-family', base); } catch (e) { /* storage off */ }
  // A route with its own page opens that page as it is (no Wheel starting view to set); "#all"/"#<branch>" still open the Wheel.
  if (r.page && !h && !add) {
    // a postcard arrival: the Wheel opens on its full depth, also on a phone (no other view state to set)
    try { sessionStorage.setItem('ff-arrival:' + base, '/' + name + '/'); sessionStorage.removeItem('ff-wheel-depth'); } catch (e) { /* storage off */ }
    location.replace(base + r.page); return;
  }
  var dest = base + 'wheel.html' + (focus.length === 1 ? '?branch=' + focus[0] : focus.length > 1 ? '?branches=' + focus.join(',') : '');
  try {
    // this visit's starting view (overrides an older saved view only until the tab closes)
    var choice = focus.length > 1 ? { cmp: focus, all: false } : focus.length ? { b: focus[0] } : {};   // engine explore state shape
    sessionStorage.setItem('ff-visit:ff-explore:' + base, JSON.stringify(choice));
    sessionStorage.setItem('ff-visit:ff-family-lines:' + base, JSON.stringify({ branches: focus.length ? focus : r.all.slice(), lines: [] }));
    // A second scan of this very same card is still a new arrival.
    sessionStorage.removeItem('ff-myst-entry:' + base);
    sessionStorage.removeItem('ff-wheel-depth');   // the card decides the starting depth, not a depth picked earlier in this tab
    sessionStorage.setItem('ff-entry:' + base, JSON.stringify({ route: '/' + name + '/' + (location.hash || ''), focus: focus, label: label }));
  } catch (e) { /* storage off: the address alone still opens the right view */ }
  location.replace(add ? base + 'add.html' : dest);
})();
