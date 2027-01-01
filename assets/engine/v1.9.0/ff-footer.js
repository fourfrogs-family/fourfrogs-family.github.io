/* Four Frogs Family corporate footer (MKT-FOOTER-001, claude/design-mkt-footer-001-v1.md v1.1).
   One shared file, byte-identical on every site: the brand pages, every family archive, customer site and the example
   family archive. Change it here and copy it to every repo in the same round (the same-fix-everywhere rule).

   How a page uses it:  <script src="ff-footer.js" data-variant="archive" defer></script>
     data-variant="archive"  family and customer archives.
     (no attribute)          brand pages.
   Contact is its own page (/contact/), linked under Company, not a footer column (founder, 7 Dec 2026, 2:03 pm). Label "Help & Contact" (founder, 11 Dec 2026).
   Scrolling pages: the footer replaces an existing footer band (footer.band / .ff-band) or goes at the end of the page.
   Full-screen pages (wheel*, storymap*): a 52 px "Site info" bar under the app opens the footer in a bottom sheet (§5a).
   "Hi, I'm Halley. I built this." under the brand name links to /about/ on every page, and the full-screen bar reads
   "Built by Halley · Site info" (founder, 25 Dec 2026: relatives at two demos asked whose site this is).
   No copyright row until CAF confirms the legal entity (§8a); no planned link until its page is live (§3).
   Settings (founder pick, 11 Dec 2026, 2:58 pm: "Working settings, every page"): a Settings button in the footer links
   opens one panel on every page and archive: text size, less motion, and language (English for now). Choices are kept
   only in this browser (localStorage ff-bigger-text, ff-less-motion) and are never sent anywhere.
   Top bar (founder pick, 12 Dec 2026: "A: Slim bar across the top"): a page with <div id="ff-topset"></div> (the brand home
   page) gets the same settings in one slim strip: language, Bigger text, Less motion and More options. Options that don't
   work yet are listed and labelled Coming; languages other than English stay Coming until a person checks each translation.
   v1.9.0 (Founder directive "Account menu and account management", 15 Dec 2026): the panel is called Preferences everywhere
   (footer button, panel, top bar, account menu); nothing labelled Coming is shown (unbuilt options stay listed in the Design
   Bible, not on screen); the top bar is Bigger text, Less motion and Preferences. window.FFPrefs lets the account menu keep
   a signed-in person's choices on their account as well as in this browser: FFPrefs.get(), FFPrefs.set({big, calm}), and a
   'ff-prefs-change' event on window after each change made by the person. */
(function () {
  if (window.__ffFooter) return; window.__ffFooter = 1;
  var me = document.currentScript;
  var archive = !!(me && me.getAttribute('data-variant') === 'archive');
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var fullScreen = /^(wheel|storymap)/.test(page);

  // Settings are applied first, before anything else draws or animates.
  var BIG = 'ff-bigger-text', CALM = 'ff-less-motion';
  function pref(k) { try { return localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function setPref(k, on) { try { localStorage.setItem(k, on ? '1' : '0'); } catch (e) {} }
  var root = document.documentElement;
  // Brand pages zoom for Bigger text, except pages built on a fixed stage (Silly Gilly), which already scale themselves.
  if (!archive && !/^\/silly-gilly\//.test(location.pathname)) root.classList.add('ffb');
  if (pref(BIG)) root.classList.add('ff-big');
  var mm = window.matchMedia;
  function calm(on) {
    root.classList.toggle('ff-calm', on);
    // Less motion also answers "yes" to every prefers-reduced-motion check, so maps and pages that already honour
    // the system setting (fly-to, tours, carousels) calm down too.
    if (!mm) return;
    window.matchMedia = on ? function (q) {
      var r = mm.call(window, q);
      if (!/prefers-reduced-motion\s*:\s*reduce/.test(q)) return r;
      try { return Object.create(r, { matches: { value: true } }); } catch (e) { return r; }
    } : mm;
  }
  // Maps: CSS can't stop Leaflet's flights, so with Less motion on every move jumps straight to its place instead.
  function calmMaps() {
    var L = window.L, P = L && L.Map && L.Map.prototype; if (!P || P.__ffCalm) return; P.__ffCalm = 1;
    function wrap(name, at) {
      var f = P[name]; if (!f) return;
      P[name] = function () {
        var a = [].slice.call(arguments);
        if (root.classList.contains('ff-calm')) { a[at] = L.extend({}, a[at], { animate: false }); if (name === 'flyTo') return P.setView.call(this, a[0], a[1], a[2]); if (name === 'flyToBounds') return P.fitBounds.call(this, a[0], a[1]); }
        return f.apply(this, a);
      };
    }
    wrap('setView', 2); wrap('flyTo', 2); wrap('flyToBounds', 1); wrap('fitBounds', 1); wrap('panTo', 1); wrap('panBy', 1); wrap('setZoom', 1);
  }
  calmMaps(); window.addEventListener('load', calmMaps);
  if (pref(CALM)) calm(true);

  var EXPLORE = archive ? [
    ['See an example family archive', 'https://fourfrogs.family/mustermann-vandersample/']   // 'How I built this' removed (founder, 7 Dec 2026, 4:28 pm); 'Your family' removed: it led to the waitlist page under a misleading label (Marketing Bible audit, founder GO 7 Dec 12:10 pm)
  ] : [   // brand pages, waitlist announcement (founder brief, 7 Dec 2026, 11:25 am): no demo links
    ['Example family', 'https://fourfrogs.family/mustermann-vandersample/'],   // Council navigation review, 31 Dec 2026 (the homepage links it too)
    ['Our philosophy', 'https://fourfrogs.family/our-philosophy/']   // 'How I built this' removed (founder, 7 Dec 2026, 4:28 pm)
  ];
  // Inside the example archive, its own link only confuses (persona review, 7 Dec 2026): leave it out there.
  if (/^\/mustermann-vandersample(\/|$)/.test(location.pathname)) EXPLORE = EXPLORE.filter(function (x) { return x[1].indexOf('/mustermann-vandersample/') < 0; });
  if (!archive) EXPLORE.push(['Helpful guides', 'https://fourfrogs.family/resources/']);   // was linked only from the homepage (Council navigation review, 31 Dec 2026)
  // No Prices link here or in the main navigation: prices are behind "Get one for your family" (founder, 1 Jan 2027), so the two waitlist
  // pages these links open, /family-and-friends/ and /your-family/, each carry "See the prices". Keep that link if either page changes.
  var COMPANY = archive ? [['Join the waitlist', 'https://fourfrogs.family/your-family/#waitlist'], ['Help & Contact', 'https://fourfrogs.family/contact/'], ['Privacy notice', 'https://fourfrogs.family/privacy/'], ['Terms', 'https://fourfrogs.family/terms/']]   // waitlist: founder, 6 Dec, 2:56 am; About us removed (founder, 7 Dec 2026, 8:20 pm: page taken off the site)
    : [['Join the waitlist', 'https://fourfrogs.family/your-family/#waitlist'], ['Help & Contact', 'https://fourfrogs.family/contact/'], ['Privacy notice', 'https://fourfrogs.family/privacy/'], ['Terms', 'https://fourfrogs.family/terms/']];
  // A real family's archive (not the fictional example): relatives it was shared with are pointed to the family and
  // friends waitlist instead of the general one (founder, 13 Dec 2026: "point her to a special family waitlist").
  if (archive && !/^\/mustermann-vandersample(\/|$)/.test(location.pathname)) COMPANY[0] = ['Get one for your family', 'https://fourfrogs.family/family-and-friends/'];

  var FROG = '<svg class="ffcf-frog" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
    '<ellipse cx="32" cy="40" rx="24" ry="17" fill="#cad942"/><circle cx="19" cy="22" r="9" fill="#cad942"/>' +
    '<circle cx="45" cy="22" r="9" fill="#cad942"/><circle cx="19" cy="21" r="4" fill="#f1e7cf"/>' +
    '<circle cx="45" cy="21" r="4" fill="#f1e7cf"/><circle cx="19" cy="21" r="2" fill="#2a1a2c"/>' +
    '<circle cx="45" cy="21" r="2" fill="#2a1a2c"/><path d="M21 43 Q32 51 43 43" fill="none" stroke="#2a1a2c" ' +
    'stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="58" rx="8" ry="4" fill="#a9b636"/>' +
    '<ellipse cx="47" cy="58" rx="8" ry="4" fill="#a9b636"/></svg>';

  var CSS = 'html.ff-app-no-money .ff-money{display:none!important}' +   // inside the phone apps (ff-app-mode.js)
    '.ffcf{--p:#351f38;--dp:#4a2f4e;--c:#f1e7cf;--l:#cad942;background:var(--p);color:var(--c);border-top:6px solid var(--dp);' +
      'font:400 17px/1.55 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;margin:12px 0 0;box-sizing:border-box}' +
    /* line breaks: headings balance, paragraphs avoid a single last word (Design Bible 04 §10); :where() so any page rule wins */
    ':where(h1,h2,h3,h4,button){text-wrap:balance}:where(p,li,dd,figcaption){text-wrap:pretty}' +
    /* company pages: the 70s stripe where the page meets the footer (Design Bible 05 §3.18); the landing page draws its own */
    'body:not(:has(.stripes)) footer.ffcf-co{border-top:0}body:not(:has(.stripes)) footer.ffcf-co::before{content:"";display:block;height:16px;' +
      'background:repeating-linear-gradient(-35deg,#c65c44 0 14px,#e8641c 14px 28px,#f2c230 28px 42px,#b7c94a 42px 56px,#7b4a7f 56px 70px)}' +
    'footer.ffcf{padding:0;margin:12px 0 0}.ffcf-sheet footer.ffcf{margin:0}' +
    '.ffcf *,.ffcf *::before,.ffcf *::after{box-sizing:border-box}' +
    '.ffcf-in{max-width:1440px;margin:0 auto;padding:24px 48px 20px;display:grid;grid-template-columns:4fr 6fr;gap:32px;align-items:start}' +
    '.ffcf-brand a{display:inline-flex;align-items:center;gap:12px;min-height:44px;color:var(--c);text-decoration:none;' +
      'font:700 19px/1.2 "Grandstander",Georgia,serif;word-spacing:.22em}' +
    '.ffcf-frog{width:40px;height:40px;flex:none}' +
    '.ffcf-brand a.ffcf-who{display:flex;width:max-content;max-width:100%;font:600 17px/1.3 Inter,system-ui,sans-serif;word-spacing:normal;text-decoration:underline;text-underline-offset:4px}' +
    '.ffcf-brand p{margin:4px 0 0;font-size:15px;line-height:1.55;color:var(--c)}' +
    '.ffcf nav ul{display:grid;grid-template-columns:repeat(2,max-content);column-gap:48px}' +
    '.ffcf ul{list-style:none;margin:0;padding:0}' +
    '.ffcf li a{display:flex;align-items:center;min-height:44px;color:var(--c);text-decoration:none;font-size:17px;overflow-wrap:anywhere}' +
    '.ffcf a:hover{color:#fff;text-decoration:underline;text-decoration-color:var(--l);text-decoration-thickness:2px;text-underline-offset:5px}' +
    '.ffcf a:focus-visible,.ffcf button:focus-visible{outline:3px solid var(--l)!important;outline-offset:3px!important;border-radius:4px}' +
    '@media (max-width:1023px){.ffcf-in{grid-template-columns:1fr;padding:24px 32px 20px;gap:16px}}' +
    '@media (max-width:659px){.ffcf-in{display:block;padding:20px 16px 16px}.ffcf-frog{width:36px;height:36px}' +
      '.ffcf nav{margin-top:12px}.ffcf nav ul{display:block}.ffcf li a{min-height:44px;border-top:1px solid var(--dp);justify-content:space-between;gap:12px}' +
      '.ffcf li:last-child a{border-bottom:1px solid var(--dp)}' +
      '.ffcf li a::after{content:"";flex:none;width:9px;height:9px;border-right:2px solid var(--c);border-top:2px solid var(--c);transform:rotate(45deg);margin-right:6px}' +
      '.ffcf li a:focus-visible{outline-offset:-3px!important}}' +
    /* full-screen pages: the bar under the app, and the sheet */
    '.ffcf-bar{flex:none;display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:52px;margin:0;border:0;' +
      'border-top:1px solid #4a2f4e;background:#351f38;color:#f1e7cf;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer;position:relative;z-index:5}' +
    '.ffcf-bar::after{content:"";width:8px;height:8px;border-left:2px solid #f1e7cf;border-top:2px solid #f1e7cf;transform:translateY(2px) rotate(45deg)}' +
    '.ffcf-bar:focus-visible{outline:3px solid #cad942!important;outline-offset:-5px!important;border-radius:0}' +
    '.ffcf-dim{position:fixed;inset:0;background:rgba(26,22,27,.55);z-index:1000}' +
    '.ffcf-sheet{position:fixed;left:0;right:0;bottom:0;max-height:82vh;max-height:82dvh;overflow:auto;z-index:1001;background:#351f38;' +
      'border-radius:16px 16px 0 0;box-shadow:0 -8px 30px rgba(0,0,0,.3)}' +
    '.ffcf-sheet .ffcf{margin:0;border-top:0}' +
    '.ffcf-close{display:flex;align-items:center;justify-content:center;gap:8px;min-height:44px;margin:8px 16px 0 auto;padding:0 16px;' +
      'border:1px solid #8a6a8d;border-radius:999px;background:transparent;color:#f1e7cf;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffcf-top{display:flex;justify-content:flex-end;padding:8px 8px 0}' +
    '@media (prefers-reduced-motion:reduce){.ffcf *,.ffcf-sheet{transition:none!important;animation:none!important}}' +
    /* Settings */
    /* Bigger text: archives zoom the whole page in their own brand.css; brand pages zoom everything but the top bar,
       which would not fit a small phone at 125%. */
    'html.ff-big:not(.ffb) .ffst{zoom:.8}html.ffb.ff-big body>:not(header):not(dialog):not(script):not(style){zoom:1.25}html.ffb.ff-big main :is(svg,img,video,iframe){max-width:100%;min-width:0}' +
    'html.ff-calm *,html.ff-calm *::before,html.ff-calm *::after{animation-duration:0s!important;animation-iteration-count:1!important;' +
      'transition-duration:0s!important;transition-delay:0s!important;scroll-behavior:auto!important}' +
    '.ffcf-set{display:flex;align-items:center;width:100%;min-height:44px;padding:0;border:0;background:none;color:var(--c);' +
      'font:inherit;font-size:17px;text-align:left;cursor:pointer}' +
    '.ffcf-set:hover{color:#fff;text-decoration:underline;text-decoration-color:var(--l);text-decoration-thickness:2px;text-underline-offset:5px}' +
    '@media (max-width:659px){.ffcf li .ffcf-set{border-top:1px solid var(--dp);justify-content:space-between;gap:12px}' +
      '.ffcf li:last-child .ffcf-set{border-bottom:1px solid var(--dp)}' +
      '.ffcf li .ffcf-set::after{content:"";flex:none;width:9px;height:9px;border-right:2px solid var(--c);border-top:2px solid var(--c);transform:rotate(45deg);margin-right:6px}}' +
    '.ffst{text-align:left;width:min(420px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:0;border:0;border-radius:14px;' +
      'background:#fbf6ea;color:#2a1a2c;box-shadow:0 12px 40px rgba(0,0,0,.35);font:400 16px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.ffst::backdrop{background:rgba(26,22,27,.55)}' +
    '.ffst *{box-sizing:border-box}' +
    '.ffst-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 8px 4px 18px}' +
    '.ffst h2{margin:0;font:700 20px/1.2 "Grandstander",Georgia,serif;color:#351f38}' +
    '.ffst-x{min-width:44px;min-height:44px;padding:0 12px;border:1px solid #c9b9cb;border-radius:999px;background:#fff;color:#351f38;font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffst fieldset{margin:0;padding:8px 18px 10px;border:0;border-top:1px solid #e6dcc6}' +
    '.ffst legend{float:left;width:100%;padding:0;margin:0 0 6px;font-weight:700;font-size:16px;color:#351f38}' +
    '.ffst-seg{clear:both;display:flex;gap:6px}' +
    '.ffst-seg label{flex:1;position:relative}' +
    '.ffst-seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}' +
    '.ffst-seg span{display:flex;align-items:center;justify-content:center;min-height:44px;padding:0 10px;border:1px solid #c9b9cb;border-radius:10px;' +
      'background:#fff;color:#351f38;font-size:16px;font-weight:600;text-align:center}' +
    '.ffst-seg input:checked+span{background:#351f38;border-color:#351f38;color:#fff}' +
    '.ffst-seg input:focus-visible+span{outline:3px solid #6b4a6f;outline-offset:2px}' +
    '.ffst-seg input:disabled+span{color:#6d6170;background:#f3eee3;cursor:not-allowed}' +
    '.ffst p{clear:both;margin:6px 0 0;font-size:15px;color:#4a3d4c}' +
    '.ffst-ft{padding:8px 18px 14px;border-top:1px solid #e6dcc6}' +
    '.ffst-ft p{margin:0}' +
    '.ffst a{color:#351f38;text-decoration:underline;text-underline-offset:.3em}' +
    '.ffst :focus-visible{outline:3px solid #6b4a6f;outline-offset:2px}' +
    '.ffst-soon{list-style:none;margin:0;padding:0;clear:both}.ffst-soon li{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:32px;border-bottom:1px solid #eee4d0;font-size:15px}' +
    '.ffts-tag{flex:none;padding:1px 8px;border-radius:999px;background:#351f38;color:#fff;font:700 15px/1.5 Inter,system-ui,sans-serif}' +
    /* Top bar */
    '.ffts{position:relative;width:100%;text-align:left;font:600 15px/1.2 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;color:#f1e7cf}' +
    '.ffts *{box-sizing:border-box}.ffts-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}' +
    '.ffts-lang{display:inline-flex;align-items:center;gap:6px}.ffts-lang span{font-weight:500}' +
    '.ffts select,.ffts-b{min-height:44px;padding:0 14px;border:1px solid rgba(241,231,207,.6);border-radius:999px;background:#2a1a2c;color:#f1e7cf;font:600 15px/1.2 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffts select{width:8.5em;padding-right:8px}.ffts-row .login{margin-left:auto}.ffts select option{background:#fff;color:#2a1a2c}.ffts select option:disabled{color:#6d6170}' +
    '.ffts-b{display:inline-flex;align-items:center;gap:6px}.ffts-b[aria-pressed=true]{background:#cad942;border-color:#cad942;color:#2a1a2c}' +
    '.ffts-b[aria-pressed=true]::before{content:"\\2713";font-weight:700}.ffts-b[aria-expanded]::after{content:"";width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg);margin-left:2px}' +
    '.ffts-b[aria-expanded=true]::after{transform:translateY(2px) rotate(-135deg)}' +
    '.ffts-b:hover,.ffts select:hover{border-color:#cad942}' +
    '.ffts :focus-visible{outline:3px solid #cad942;outline-offset:2px}' +
    '.ffts-more{position:absolute;left:0;top:calc(100% + 6px);z-index:40;width:min(520px,calc(100vw - 24px));padding:10px 16px 12px;border-radius:12px;background:#fbf6ea;color:#2a1a2c;box-shadow:0 10px 30px rgba(0,0,0,.35);font:400 15px/1.45 Inter,system-ui,sans-serif}' +
    '.ffts-more[hidden]{display:none}.ffts-more h2{margin:0 0 4px;font:700 16px/1.3 Inter,system-ui,sans-serif;color:#351f38}' +
    '.ffts-more ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;column-gap:16px}' +
    '.ffts-more li{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:34px;border-bottom:1px solid #e6dcc6}' +
    '.ffts-more p{margin:8px 0 0;font-size:15px;color:#4a3d4c}.ffts-more a{color:#351f38;text-underline-offset:.25em}.ffts-more :focus-visible{outline-color:#6b4a6f}' +
    '@media (max-width:560px){.ffts-lang span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.ffts-row{gap:6px}.ffts select{width:7.2em}.ffts-more ul{grid-template-columns:1fr}.ffts-b,.ffts select{padding:0 11px}}';

  // Inside the installed phone apps, links to prices and the waitlist are not shown (Council app stores review, 31 Dec 2026).
  // /assets/app-mode/ff-app-mode.js decides; pages that did not load it in their head get it here.
  var MONEY = /^https:\/\/fourfrogs\.family\/(pricing|gift|family-and-friends|your-family)\//;
  if (!window.FFApp) { var am = document.createElement('script'); am.src = 'https://fourfrogs.family/assets/app-mode/ff-app-mode.js'; document.head.appendChild(am); }
  function links(items) {
    return '<ul>' + items.map(function (x) { return '<li' + (MONEY.test(x[1]) ? ' class="ff-money"' : '') + '><a href="' + x[1] + '"' + (x[1].replace('https://fourfrogs.family', '').split('#')[0] === location.pathname ? ' aria-current="page"' : '') + '>' + x[0] + '</a></li>'; }).join('') + '</ul>';
  }
  var SETBTN = '<li><button type="button" class="ffcf-set" aria-haspopup="dialog">Preferences</button></li>';
  function footerHTML(idp) {
    return '<div class="ffcf-in">' +
      '<div class="ffcf-brand"><a href="https://fourfrogs.family/">' + FROG + '<span>Four Frogs Family</span></a>' +   // not "Made by": the tagline below already says Made (founder, 7 Dec 2026, 2:02 pm)
      '<a class="ffcf-who" href="https://fourfrogs.family/about/">Hi, I’m Halley. I built this.</a>' +
      '<p>Made with every generation in mind.</p>' +
      '<p>Four Frogs Family is a service of Halley Day L.L.C.</p></div>' +   // names the company behind the site (founder, 30 Dec 2026; the app stores check the site against the company)
      '<nav aria-label="Site links">' + links(EXPLORE.concat(COMPANY)).replace('</ul>', SETBTN + '</ul>') + '</nav>' +   // one group, no Explore/Company headings (founder, 8 Dec 2026: "they can all hang out together")
      '</div>';
  }
  function addCSS() {
    var s = document.createElement('style'); s.id = 'ffcf-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function scrolling() {
    var f = document.createElement('footer'); f.className = archive ? 'ffcf' : 'ffcf ffcf-co'; f.innerHTML = footerHTML('ffcf');
    var old = document.querySelector('footer.band, .ff-band');
    if (old) old.parentNode.replaceChild(f, old); else document.body.appendChild(f);
    // A page's own closing note stays as page content above the footer; it is no longer a second footer landmark.
    [].forEach.call(document.querySelectorAll('footer:not(.ffcf)'), function (x) { if (!x.closest('.ffcf')) x.setAttribute('role', 'note'); });
  }
  function sheet() {
    var bar = document.createElement('button');
    bar.type = 'button'; bar.className = 'ffcf-bar'; bar.id = 'ffcf-bar';
    bar.setAttribute('aria-expanded', 'false'); bar.setAttribute('aria-controls', 'ffcf-sheet');
    bar.textContent = 'Built by Halley · Site info';
    document.body.appendChild(bar);
    var dim, box;
    function close() {
      if (!box) return;
      box.remove(); dim.remove(); box = dim = null;
      bar.setAttribute('aria-expanded', 'false'); document.removeEventListener('keydown', onKey, true); bar.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key !== 'Tab' || !box) return;
      var f = [].slice.call(box.querySelectorAll('a[href],button')); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    function open() {
      dim = document.createElement('div'); dim.className = 'ffcf-dim'; dim.addEventListener('click', close);
      box = document.createElement('div'); box.className = 'ffcf-sheet'; box.id = 'ffcf-sheet';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Site info');
      box.innerHTML = '<div class="ffcf-top"><button type="button" class="ffcf-close">Close site info</button></div>' +
        '<footer class="ffcf">' + footerHTML('ffcfs') + '</footer>';
      document.body.appendChild(dim); document.body.appendChild(box);
      box.querySelector('.ffcf-close').addEventListener('click', close);
      bar.setAttribute('aria-expanded', 'true'); document.addEventListener('keydown', onKey, true);
      box.querySelector('.ffcf-close').focus();
    }
    bar.addEventListener('click', function () { box ? close() : open(); });
  }

  // Shared by the panel and the top bar: one way to change each setting, so both always agree.
  function setBig(on, quiet) {
    var tb = document.querySelector('.ff-textsize');   // archives: the Bigger text button beside Home keeps its own label in step
    if (tb && root.classList.contains('ff-big') !== on) { quietBig = !!quiet; tb.click(); quietBig = false; }
    else { setPref(BIG, on); root.classList.toggle('ff-big', on); window.dispatchEvent(new Event('resize')); }
    syncBar(); if (!quiet) changed();
  }
  function setCalm(on, quiet) { setPref(CALM, on); calm(on); syncBar(); if (!quiet) changed(); }
  // the archives' own Bigger text button (beside Home) is a change made by the person too
  var quietBig = false;
  document.addEventListener('click', function (e) { if (!quietBig && e.target.closest && e.target.closest('.ff-textsize')) setTimeout(changed, 0); });
  // Prepared, not working yet (Design Bible ch 03 §4, ch 05 §3.1–3.2, ch 09 §17): region, high contrast, less data, list view,
  // dates and calendars, name order, more languages. v1.9.0: none of them is shown until it changes something.
  function changed() { try { window.dispatchEvent(new CustomEvent('ff-prefs-change', { detail: { big: root.classList.contains('ff-big'), calm: root.classList.contains('ff-calm') } })); } catch (e) {} }
  window.FFPrefs = {
    get: function () { return { big: root.classList.contains('ff-big'), calm: root.classList.contains('ff-calm') }; },
    // from the person's account (signed in): applied quietly, no change event (it came from the account)
    set: function (p) { if (!p) return; if (typeof p.big === 'boolean' && p.big !== root.classList.contains('ff-big')) setBig(p.big, true); if (typeof p.calm === 'boolean' && p.calm !== root.classList.contains('ff-calm')) setCalm(p.calm, true); },
    open: function () { settings(); }
  };
  // Own-name first, English name second (CLDR autonyms; Research Desk verifies before any language goes live). Only English works.
  var LANGS = [['am','አማርኛ','Amharic'],['ar','العربية','Arabic','rtl'],['hy','Հայերեն','Armenian'],['bn','বাংলা','Bengali'],['yue','粵語','Cantonese'],['chr','ᏣᎳᎩ','Cherokee'],['zh-Hans','简体中文','Chinese, Simplified'],['zh-Hant','繁體中文','Chinese, Traditional'],['hr','Hrvatski','Croatian'],['cs','Čeština','Czech'],['da','Dansk','Danish'],['nl','Nederlands','Dutch'],['en','English','English'],['fil','Filipino','Filipino'],['fi','Suomi','Finnish'],['fr','Français','French'],['de','Deutsch','German'],['el','Ελληνικά','Greek'],['gu','ગુજરાતી','Gujarati'],['ht','Kreyòl ayisyen','Haitian Creole'],['haw','ʻŌlelo Hawaiʻi','Hawaiian'],['he','עברית','Hebrew','rtl'],['hi','हिन्दी','Hindi'],['hmn','Hmoob','Hmong'],['hu','Magyar','Hungarian'],['id','Bahasa Indonesia','Indonesian'],['ga','Gaeilge','Irish'],['it','Italiano','Italian'],['ja','日本語','Japanese'],['km','ខ្មែរ','Khmer'],['ko','한국어','Korean'],['lo','ລາວ','Lao'],['lt','Lietuvių','Lithuanian'],['mi','Te reo Māori','Māori'],['nv','Diné bizaad','Navajo'],['nb','Norsk bokmål','Norwegian Bokmål'],['fa','فارسی','Persian','rtl'],['pl','Polski','Polish'],['pt','Português','Portuguese'],['pa','ਪੰਜਾਬੀ','Punjabi (Gurmukhi)'],['pa-Arab','پنجابی','Punjabi (Shahmukhi)','rtl'],['ro','Română','Romanian'],['ru','Русский','Russian'],['gd','Gàidhlig','Scottish Gaelic'],['sr','Српски','Serbian'],['sk','Slovenčina','Slovak'],['so','Soomaali','Somali'],['es','Español','Spanish'],['sw','Kiswahili','Swahili'],['sv','Svenska','Swedish'],['ta','தமிழ்','Tamil'],['th','ไทย','Thai'],['tr','Türkçe','Turkish'],['uk','Українська','Ukrainian'],['ur','اردو','Urdu','rtl'],['vi','Tiếng Việt','Vietnamese'],['cy','Cymraeg','Welsh'],['yi','ייִדיש','Yiddish','rtl'],['yo','Èdè Yorùbá','Yoruba']];
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var bar;
  function syncBar() {
    if (!bar) return;
    bar.querySelector('[data-k=big]').setAttribute('aria-pressed', String(root.classList.contains('ff-big')));
    bar.querySelector('[data-k=calm]').setAttribute('aria-pressed', String(root.classList.contains('ff-calm')));
  }
  function topBar() {
    var host = document.getElementById('ff-topset'); if (!host) return;
    var opts = LANGS.map(function (l) {
      var en = l[0] === 'en';
      return '<option value="' + l[0] + '"' + (en ? ' selected' : ' disabled') + ' lang="' + l[0] + '"' + (l[3] ? ' dir="rtl"' : '') + '>' +
        esc(l[1]) + (en ? '' : ' – ' + esc(l[2]) + ' (coming)') + '</option>';
    }).join('');
    bar = document.createElement('div'); bar.className = 'ffts'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Preferences');
    bar.innerHTML = '<div class="ffts-row">' +
      '<button type="button" class="ffts-b" data-k="big" aria-pressed="false">Bigger text</button>' +
      '<button type="button" class="ffts-b" data-k="calm" aria-pressed="false">Less motion</button>' +
      '<button type="button" class="ffts-b" data-k="prefs" aria-haspopup="dialog">Preferences</button></div>';
    host.appendChild(bar);
    var lg = host.parentNode.querySelector('a.login'); if (lg) bar.querySelector('.ffts-row').appendChild(lg);   // a page's sign-in link joins the same row
    // v1.9.0: someone already signed in on this browser sees My account there instead (no network call; /account/ checks)
    var signed = false; try { signed = !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (e) {}
    if (lg && signed) { lg.textContent = 'My account'; lg.href = '/account/?from=' + encodeURIComponent(location.pathname); }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var k = b.getAttribute('data-k');
      if (k === 'big') setBig(!root.classList.contains('ff-big'));
      else if (k === 'calm') setCalm(!root.classList.contains('ff-calm'));
      else if (k === 'prefs') settings();
    });
    syncBar();
  }
  // The Settings panel: one native modal dialog (it keeps focus inside and closes on Escape by itself).
  var dlg;
  function seg(name, items) {
    return '<div class="ffst-seg">' + items.map(function (x) {
      return '<label><input type="radio" name="' + name + '" value="' + x[0] + '"' + (x[2] ? ' checked' : '') + (x[3] ? ' disabled' : '') +
        '><span>' + x[1] + '</span></label>';
    }).join('') + '</div>';
  }
  function settings() {
    if (dlg) dlg.remove();
    var opener = document.activeElement;   // FQC-063: where focus goes back to when Preferences closes
    var big = root.classList.contains('ff-big'), still = root.classList.contains('ff-calm');
    dlg = document.createElement('dialog'); dlg.className = 'ffst'; dlg.setAttribute('aria-labelledby', 'ffst-h');
    dlg.innerHTML = '<div class="ffst-hd"><h2 id="ffst-h">Preferences</h2><button type="button" class="ffst-x">Close</button></div>' +
      '<fieldset><legend>Text size</legend>' + seg('ffst-size', [['0', 'Normal', !big], ['1', 'Bigger', big]]) + '</fieldset>' +
      '<fieldset><legend>Motion</legend>' + seg('ffst-motion', [['0', 'Normal', !still], ['1', 'Less motion', still]]) +
        '<p>Stops moving pictures, slides and map flights.</p></fieldset>' +
      '<fieldset><legend>Language</legend>' + seg('ffst-lang', [['en', 'English', true]]) + '</fieldset>' +
      '<div class="ffst-ft"><p id="ffst-where">' + (window.FFAccountSignedIn ? 'Saved on this device and on your account, so they follow you when you sign in elsewhere.' : 'Saved on this device. Sign in to keep them on your account too.') +
        ' <a href="https://fourfrogs.family/privacy/#h-visit">Privacy notice</a></p></div>';
    document.body.appendChild(dlg);
    dlg.querySelector('.ffst-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // a click on the dimmed backdrop
    dlg.addEventListener('close', function () {
      dlg.remove(); dlg = null;
      // FQC-063 (Founder QC 17 Dec): opened from the account menu, the Preferences item has gone with the menu, so focus
      // fell to the page. Go back to the opener if it is still on screen, else to the account button, else the top-bar Preferences.
      setTimeout(function () {
        var a = document.activeElement; if (a && a !== document.body && a.isConnected) return;
        var vis = function (el) { return el && el.isConnected && el.getClientRects().length && !el.closest('[hidden],[inert]'); };
        var t = vis(opener) ? opener : [].slice.call(document.querySelectorAll('.ff-acct, .ffts-b[data-k=prefs], .ffcf-set')).filter(vis)[0];
        if (t) t.focus();
      }, 0);
    });
    dlg.addEventListener('change', function (e) {
      var t = e.target, on = t.value === '1';
      if (t.name === 'ffst-size') setBig(on);
      else if (t.name === 'ffst-motion') setCalm(on);
    });
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var c = dlg.querySelector('input:checked'); if (c) c.focus();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ffcf-set'); if (!b) return;
    var sh = document.querySelector('.ffcf-sheet .ffcf-close'); if (sh && sh.contains(b) === false && b.closest('.ffcf-sheet')) sh.click();
    settings();
  });
  // Archive pages: the row with the section menu and Home stays on screen while you scroll (founder, 7 Dec 2026, 4:26 pm).
  // Only that row stays: anything above it in the header (the branch pills, moved up on phones) scrolls away.
  function stickyMenu() {
    var h = document.querySelector('header.top'), nav = h && h.querySelector('nav.site-nav');
    if (!h || !nav) return;
    var st = document.createElement('style'); st.id = 'ffsh-css';
    st.textContent = 'header.top.ffsh{position:sticky;z-index:45}' +
      '@media (max-width:899px){header.top.ffsh>.lead,header.top.ffsh>.bar{order:-5!important}}' +   // these scroll away; Home and the menu stay

      'html.ffsh-on{scroll-padding-top:calc(var(--ffh,0px) + 8px)}' +
      'html.ffsh-on .crown,html.ffsh-on .pp-bar,html.ffsh-on #x-stage,html.ffsh-on .ystrip{top:var(--ffh,0px)!important}' +
      'html.ffsh-on .lanehead{top:calc(var(--ffh,0px) + 92px)!important}' +
      'html.ffsh-on #x-left,html.ffsh-on #x-side{top:calc(var(--ffh,0px) + 12px)!important}';
    document.head.appendChild(st);
    h.classList.add('ffsh'); document.documentElement.classList.add('ffsh-on');
    function fit() {
      // Short windows (phones on their side, 200% zoom): the bar would take too much of the screen, so it scrolls normally.
      var on = window.innerHeight >= 500;
      h.classList.toggle('ffsh', on); document.documentElement.classList.toggle('ffsh-on', on);
      if (!on) { h.style.top = ''; h.style.minHeight = ''; return; }
      // Home and Bigger text are positioned inside the header on some pages: keep the bar tall enough to hold them.
      h.style.minHeight = '';
      var hb = h.getBoundingClientRect().bottom, low = hb;
      [].forEach.call(h.querySelectorAll('.site-home,.ff-textsize'), function (x) { var b = x.getBoundingClientRect(); if (b.height) low = Math.max(low, b.bottom + 6); });
      if (low > hb + 1) h.style.minHeight = Math.ceil(h.getBoundingClientRect().height + (low - hb)) + 'px';
      var hr = h.getBoundingClientRect(), home = h.querySelector('.site-home');
      var rowTop = nav.getBoundingClientRect().top; if (home) rowTop = Math.min(rowTop, home.getBoundingClientRect().top);
      var hide = Math.max(0, Math.round(rowTop - hr.top - 6)); if (hide < 12) hide = 0;
      h.style.top = (-hide) + 'px';
      // --ffh is used inside the page, which Bigger text zooms (html zoom 1.25), while these sizes are measured on screen:
      // divide by that zoom so the sticky bars sit right under the menu, with no gap (06 L-37a, 12 Dec 2026).
      var z = parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
      document.documentElement.style.setProperty('--ffh', Math.round((hr.height - hide) / z) + 'px');
    }
    fit(); window.addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(h);
  }
  function start() { addCSS(); topBar(); if (fullScreen) sheet(); else { scrolling(); if (archive) stickyMenu(); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
/* Founder QC 21 Dec 2026, item 10 (P1): links to other sites open in a new tab, with a visible cue. The rule lives in its own
   file, ff-newtab-1.0.0.js; the footer loads it, so every page with the footer has it (no page tags to keep in step). */
(function () {
  if (window.FFNewTab || document.getElementById('ff-newtab-js')) return;
  var s = document.createElement('script'); s.id = 'ff-newtab-js'; s.src = '/assets/engine/ff-newtab-1.0.0.js';
  (document.head || document.documentElement).appendChild(s);
})();
