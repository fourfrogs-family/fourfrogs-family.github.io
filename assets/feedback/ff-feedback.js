/* Four Frogs Family: "Tell us what's not right" button for the soft launch (Halley, 13 Dec 2026:
   "a temporary but persistent chat bubble so while friends and family are navigating during the SSL
   they can just pop in and tell us what is broken or doesn't feel right").

   TO SWITCH IT OFF EVERYWHERE: set ON = false below and merge. Every page on fourfrogs.family and every
   family archive stops showing the button within about ten minutes. Nothing else needs to change.
   (Later, tools/feedback/feedback_install.py <repo> --remove takes the script tags out.)

   This file is deliberately NOT part of the versioned engine (/assets/engine/<v>/): it is temporary and
   its off switch has to work from one place without re-pinning every archive.

   What it does: a button at the bottom right of each page opens one card. The visitor types what went
   wrong; their name and a way to reach them are optional. Sent with the note, and shown to the visitor
   before they send it: the page address, the screen size, their Bigger text / Less motion settings and
   the kind of browser (for example "Safari on iPhone"). No cookies, no tracking, nothing sent until they
   press Send. It goes to the keeper's review sheet (Apps Script kind "feedback", Code.gs version 5,
   "Feedback" tab) and an email notice. Send always means this website; email is its own link under it, and only ever
   opens when the visitor picks it (Council 2 Jan 2027: the button used to change from "Send by email" to "Send" by itself).
   Pictures (Halley, 13 Dec 2026: "they can add screenshots / upload photos"): up to 3, each redrawn in the browser
   as a JPEG no longer than 1600 px on its longest side. Redrawing drops everything stored inside the file
   (camera details and GPS location), so only the picture itself is sent. They go to a "Feedback pictures" folder
   beside the review sheet (Code.gs version 6). In an email the visitor is asked to attach them.
   The only thing kept in this browser is whether the button was made small (localStorage ff-feedback-small). */
(function () {
  var ON = true;   // <- the one switch. false = the button is gone from every page.
  if (!ON || window.__ffFeedback) return; window.__ffFeedback = 1;

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzDlXqThzezWuamqEwSOAYbhrREH3vVXHhKZVXS94koBXA9gXI2IUbfJ9EDW2KPUxn5/exec';
  var NEEDS_VERSION = 6;            // Code.gs version that understands kind "feedback" with pictures
  var MAX_PICS = 3, MAX_SIDE = 1600, MAX_IN = 25 * 1024 * 1024;   // pictures per note, longest side after shrinking, biggest file we open
  var EMAIL = 'ribbit@fourfrogs.family';
  var SMALL = 'ff-feedback-small';
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  var fullScreen = /^(wheel|storymap)/.test(page);
  var root = document.documentElement;

  function pref() { try { return localStorage.getItem(SMALL) === '1'; } catch (e) { return false; } }
  function setPref(on) { try { localStorage.setItem(SMALL, on ? '1' : '0'); } catch (e) {} }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var ICON = '<svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.8A8 8 0 1 1 21 12z"/>' +
    '<path d="M8.5 10.5h7M8.5 14h4.5"/></svg>';

  var CSS =
    'html.ffs-modal .fffb{display:none!important}' +   /* a page's own full-screen dialog is open (engine explore v1.0.1+): keep its tools clear */
    '.fffb{position:fixed;right:12px;bottom:12px;z-index:900;display:flex;align-items:center;gap:4px;' +
      'font:600 17px/1.2 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    /* full-screen pages (Wheel, StoryMap): the button sits in the empty right end of the "Site info" bar, over no content */
    '.fffb.full{bottom:6px;right:8px}' +
    '.fffb.full .fffb-open{min-height:40px;height:40px;border-color:#8a6a8d;box-shadow:none;font-size:15px}' +
    '.fffb.full .fffb-min{display:none}' +
    '.fffb.inbar{position:absolute}' +
    '.fffb{transition:none!important}' +   /* its place is measured as it is set: with Less motion on, a 0.01 ms transition gave the old place, and the button landed on the map (31 Dec 2026) */
    '.fffb button{cursor:pointer;font:inherit}' +
    '.fffb-open{display:flex;align-items:center;gap:8px;min-height:52px;padding:0 18px 0 14px;border:2px solid #fbf6ea;border-radius:999px;' +
      'background:#351f38;color:#fbf6ea;box-shadow:0 4px 14px rgba(26,22,27,.35)}' +
    '.fffb-open:hover{background:#4a2f4e}' +
    '.fffb-min{display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:2px solid #351f38;border-radius:999px;' +
      'background:#fbf6ea;color:#351f38;font-size:22px;line-height:1;box-shadow:0 2px 8px rgba(26,22,27,.25)}' +
    '.fffb.small .fffb-open{width:52px;padding:0;justify-content:center}' +
    '.fffb.small .fffb-word,.fffb.small .fffb-min{display:none}' +
    '.fffb button:focus-visible{outline:3px solid #cad942;outline-offset:3px}' +
    /* phones: a round button with no words, tucked into the corner so it clears the page's own buttons */
    '@media (max-width:599px){.fffb{right:8px;bottom:8px}.fffb .fffb-open{width:48px;min-height:48px;padding:0;justify-content:center}' +
      '.fffb .fffb-word,.fffb .fffb-min{display:none}.fffb.full .fffb-open{width:44px;min-height:44px}}' +
    /* screens 900 px and wider with the shared header (engine explore): the button lives in the top bar beside Add and Account,
       so it never covers a page's own controls (Council FQC-013: it sat on the album's Calendar tab) */
    '.fffb.dock{position:static;z-index:auto;font-size:15px}' +
    '.fffb.dock .fffb-min{display:none}' +
    '.fffb.dock .fffb-open{gap:6px;min-height:44px;height:44px;padding:0 14px 0 10px;border:1px solid #DDD6C8!important;background:#fff!important;' +
      'color:#2a1a2c!important;box-shadow:none;font:600 15px/1 Inter,system-ui,sans-serif;white-space:nowrap}' +
    '.fffb.dock .fffb-open:hover{background:#f4efe6!important}' +
    '.fffb.dock.small .fffb-open{width:44px;padding:0;justify-content:center}' +
    '@media (max-width:1180px){.fffb.dock .fffb-word{display:none}.fffb.dock .fffb-open{width:44px;padding:0;justify-content:center}}' +
    /* company pages, below 1200 px wide or with Bigger text: the button sits at the end of the page, above the footer, so it never
       covers a field, a button or a line of text (Council 30 Dec 2026: it sat on the waitlist form) */
    '.fffb.flow{position:static;z-index:auto;width:max-content;max-width:100%;margin:24px 0 0;visibility:visible!important}' +
    'body>.fffb.flow{margin:24px 16px}' +
    '.fffb.flow .fffb-open{width:auto;height:auto;min-height:52px;padding:0 18px 0 14px;box-shadow:none}' +
    '.fffb.flow .fffb-word{display:inline!important}.fffb.flow .fffb-min{display:none!important}' +
    '@media print{.fffb{display:none}}' +
    /* the card */
    '.fffd{text-align:left;width:min(460px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:0;border:0;border-radius:14px;' +
      'background:#fbf6ea;color:#2a1a2c;box-shadow:0 12px 40px rgba(0,0,0,.35);font:400 17px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.fffd::backdrop{background:rgba(26,22,27,.55)}' +
    '.fffd *{box-sizing:border-box}' +
    '.fffd-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:12px 10px 0 18px}' +
    '.fffd h2{margin:6px 0 0;font:700 21px/1.2 "Grandstander",Georgia,serif;color:#351f38}' +
    '.fffd-x{flex:none;min-width:44px;min-height:44px;padding:0 14px;border:1px solid #c9b9cb;border-radius:999px;background:#fff;color:#351f38;' +
      'font:600 16px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.fffd-bd{padding:4px 18px 18px}' +
    '.fffd p{margin:6px 0 12px}' +
    '.fffd label{display:block;margin:12px 0 4px;font-weight:700;color:#351f38}' +
    '.fffd label span{font-weight:400;color:#5b4a5d}' +
    '.fffd-hint{display:block;margin:0 0 6px;font-size:16px;color:#5b4a5d}' +
    '.fffd textarea,.fffd input{display:block;width:100%;min-height:48px;padding:10px 12px;border:2px solid #8a7a8c;border-radius:10px;background:#fff;' +
      'color:#2a1a2c;font:inherit}' +
    '.fffd textarea{min-height:132px;resize:vertical}' +
    '.fffd textarea:focus,.fffd input:focus{outline:3px solid #cad942;outline-offset:1px;border-color:#351f38}' +
    '.fffd-trap{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}' +
    '.fffd details{margin:14px 0 0;padding:8px 12px;border:1px solid #e6dcc6;border-radius:10px;background:#fff;font-size:16px}' +
    '.fffd summary{min-height:32px;cursor:pointer;color:#351f38;font-weight:600}' +
    '.fffd dl{margin:6px 0 2px;display:grid;grid-template-columns:auto 1fr;gap:2px 10px}' +
    '.fffd dt{font-weight:600}.fffd dd{margin:0;overflow-wrap:anywhere}' +
    '.fffd-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}' +
    '.fffd-go,.fffd-alt{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border-radius:999px;' +
      'font:700 17px/1.1 Inter,system-ui,sans-serif;cursor:pointer;text-decoration:none}' +
    '.fffd-go{min-width:9.4em;border:2px solid #351f38;background:#351f38;color:#fbf6ea}' +
    '.fffd-alt{border:2px solid #351f38;background:#fff;color:#351f38}' +
    '.fffd-go[disabled]{opacity:.6;cursor:wait}' +
    '.fffd :is(button,a,summary):focus-visible{outline:3px solid #cad942;outline-offset:2px}' +
    '.fffd-pics{margin-top:12px}.fffd [hidden]{display:none!important}' +
    '.fffd-lab{display:block;margin:0 0 4px;font-weight:700;color:#351f38}.fffd-lab span{font-weight:400;color:#5b4a5d}' +
    '.fffd-pick{gap:8px}.fffd-pick[disabled]{opacity:.55;cursor:default}' +
    '.fffd-thumbs{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:10px}' +
    '.fffd-thumbs li{display:flex;flex-direction:column;align-items:center;gap:4px;width:96px}' +
    '.fffd-thumbs img{width:96px;height:72px;object-fit:cover;border:1px solid #c9b9cb;border-radius:8px;background:#fff}' +
    '.fffd-thumbs button{min-height:44px;min-width:44px;padding:0 10px;border:1px solid #c9b9cb;border-radius:999px;background:#fff;color:#351f38;' +
      'font:600 15px/1 Inter,system-ui,sans-serif;cursor:pointer}' +
    '.fffd-picnote{margin:6px 0 0;font-size:16px;color:#5b4a5d}' +
    '.fffd-err{margin:10px 0 0;padding:10px 12px;border-left:4px solid #a1302b;background:#fdecea;color:#5d1a16}' +
    '.fffd-ok{margin:4px 0 0;padding:12px 14px;border-left:4px solid #4d6b1f;background:#eef3dd;color:#2b3d0f}' +
    '.fffd p.fffd-how{margin:12px 0 0;font-size:16px}.fffd-how a{display:inline-block;padding:11px 0;color:#351f38}' +
    '.fffd-small{margin-top:14px;padding:0;border:0;background:none;color:#351f38;font:inherit;font-size:16px;text-decoration:underline;cursor:pointer;min-height:44px}' +
    /* Bigger text: archives already zoom the whole page (their brand.css); brand pages leave dialogs out of their zoom, so enlarge here */
    'html.ffb.ff-big .fffd{font-size:20px}html.ffb.ff-big .fffd h2{font-size:24px}';

  // What goes with the note. Shown to the visitor before they send it.
  function browser() {
    var u = navigator.userAgent || '', b = 'Another browser', os = '';
    if (/Edg\//.test(u)) b = 'Edge'; else if (/SamsungBrowser/.test(u)) b = 'Samsung Internet'; else if (/Firefox|FxiOS/.test(u)) b = 'Firefox';
    else if (/Chrome|CriOS/.test(u)) b = 'Chrome'; else if (/Safari/.test(u)) b = 'Safari';
    if (/iPhone/.test(u)) os = 'iPhone'; else if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) os = 'iPad';
    else if (/Android/.test(u)) os = 'Android'; else if (/Mac OS X|Macintosh/.test(u)) os = 'Mac'; else if (/Windows/.test(u)) os = 'Windows';
    else if (/CrOS/.test(u)) os = 'Chromebook'; else if (/Linux/.test(u)) os = 'Linux';
    return os ? b + ' on ' + os : b;
  }
  /* Only known view settings from the address are sent (Council 13 Dec): never an unknown parameter, so a future
     invitation, recovery or picker code in the URL can't reach the feedback sheet. Values are short and plain. */
  var SAFE_Q = ['view', 'person', 'branch', 'branches', 'share', 'show', 'centre', 'month', 'day', 'kind', 'doc', 'trip', 'embed', 'from'];
  function safeQuery() {
    var out = [];
    try {
      new URLSearchParams(location.search).forEach(function (v, k) {
        if (SAFE_Q.indexOf(k) >= 0 && /^[\w .,:+-]{0,60}$/.test(v)) out.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
      });
    } catch (e) { /* very old browser: send no query at all */ }
    return out.length ? '?' + out.join('&') : '';
  }
  function details() {
    var s = [];
    s.push(root.classList.contains('ff-big') ? 'Bigger text on' : 'Bigger text off');
    s.push(root.classList.contains('ff-calm') ? 'Less motion on' : 'Less motion off');
    return {
      page: location.origin + location.pathname + safeQuery(),
      screen: (window.innerWidth || 0) + ' × ' + (window.innerHeight || 0) + ' (screen ' + screen.width + ' × ' + screen.height + ')',
      settings: s.join(', '),
      browser: browser()
    };
  }

  var wrap, dlg, small = pref(), ready = null, pics = [], gen = 0;
  var PIC = '<svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>';

  // One picture: open it, redraw it no bigger than MAX_SIDE, keep only the pixels (a fresh JPEG has no camera or GPS data).
  function shrink(file) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type || 'image/')) return reject('type');
      if (file.size > MAX_IN) return reject('size');
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, MAX_SIDE / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject('open'); };
      img.src = url;
    });
  }

  function drawPics(say) {
    if (!dlg) return;
    var ul = dlg.querySelector('.fffd-thumbs'), pick = dlg.querySelector('.fffd-pick');
    if (!ul) return;
    ul.innerHTML = pics.map(function (src, i) {
      return '<li><img src="' + src + '" alt="Picture ' + (i + 1) + ' of ' + pics.length + '">' +
        '<button type="button" data-rm="' + i + '" aria-label="Remove picture ' + (i + 1) + '">Remove</button></li>';
    }).join('');
    pick.disabled = pics.length >= MAX_PICS;
    pick.lastChild.textContent = pics.length ? 'Add another picture' : 'Add a picture';
    if (say != null) dlg.querySelector('.fffd-picnote').textContent = say;
  }

  function addFiles(list) {
    var files = [].slice.call(list || []), room = MAX_PICS - pics.length, skipped = 0, big = 0, notPic = 0, bad = 0, mine = gen;
    if (files.length > room) { skipped = files.length - room; files = files.slice(0, room); }
    dlg.querySelector('.fffd-picnote').textContent = files.length ? 'Getting your picture ready…' : '';
    Promise.all(files.map(function (f) {
      return shrink(f).then(function (s) { if (mine === gen) pics.push(s); },
        function (why) { if (why === 'size') big++; else if (why === 'type') notPic++; else bad++; });
    }))
      .then(function () {
        if (mine !== gen || !dlg) return;   // the card was closed meanwhile (06 L-fbp-a)
        var msg = pics.length ? pics.length + (pics.length === 1 ? ' picture' : ' pictures') + ' ready to send.' : '';
        if (big) msg += ' ' + (big === 1 ? 'One file is' : big + ' files are') + ' too big (over 25 MB).';
        if (notPic) msg += ' ' + (notPic === 1 ? 'One file is' : notPic + ' files are') + ' not a picture.';
        if (bad) msg += ' ' + (bad === 1 ? 'One picture' : bad + ' pictures') + ' could not be opened. Try a screenshot.';
        if (skipped) msg += ' Only ' + MAX_PICS + ' fit.';
        drawPics(msg.trim());
      });
  }

  // Can the website take notes right now? Asked when the card opens, so Send rarely waits; asked again after a no.
  function probe() {
    return ready || (ready = new Promise(function (ok) {
      setTimeout(function () { ok(false); }, 15000);
      fetch(ENDPOINT, { method: 'GET' }).then(function (r) { return r.json(); })
        .then(function (j) { ok(!!(j && j.ok && +j.version >= NEEDS_VERSION)); })
        .catch(function () { ok(false); });
    }).then(function (yes) { if (!yes) ready = null; return yes; }));
  }

  function mailHref(note, name, contact, d) {
    var body = note + '\n\n' + (pics.length ? '(I am attaching ' + pics.length + (pics.length === 1 ? ' picture' : ' pictures') + ' to this email.)\n\n' : '') +
      (name ? 'From: ' + name + '\n' : '') + (contact ? 'Reach me at: ' + contact + '\n' : '') +
      '\nPage: ' + d.page + '\nScreen: ' + d.screen + '\nSettings: ' + d.settings + '\nBrowser: ' + d.browser;
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Site feedback: ' + (document.title || d.page)) + '&body=' + encodeURIComponent(body);
  }

  function form() {
    var d = details();
    return '<div class="fffd-bd">' +
      '<p>' + esc(ctx && ctx.intro || 'Something broken or confusing? Tell us. We read every note.') + '</p>' +
      '<form novalidate>' +
        '<label for="fffd-note">' + esc(ctx && ctx.label || 'What happened?') + '</label>' +
        '<span class="fffd-hint" id="fffd-note-h">' + esc(ctx && ctx.hint || 'For example: a button did nothing, or the words are too small.') + '</span>' +
        '<textarea id="fffd-note" name="note" required maxlength="4000" aria-describedby="fffd-note-h"></textarea>' +
        '<div class="fffd-pics" role="group" aria-labelledby="fffd-pic-l" aria-describedby="fffd-pic-h">' +
          '<span class="fffd-lab" id="fffd-pic-l">Pictures <span>(optional)</span></span>' +
          '<span class="fffd-hint" id="fffd-pic-h">Up to ' + MAX_PICS + '. We remove hidden location tags. Please check pictures for private details.</span>' +
          '<button type="button" class="fffd-alt fffd-pick">' + PIC + 'Add a picture</button>' +
          '<input type="file" accept="image/*" multiple hidden tabindex="-1" aria-hidden="true" class="fffd-file">' +
          '<ul class="fffd-thumbs"></ul>' +
          '<p class="fffd-picnote" role="status"></p>' +
        '</div>' +
        '<label for="fffd-name">Your name <span>(optional)</span></label>' +
        '<input id="fffd-name" name="name" maxlength="120" autocomplete="name">' +
        '<label for="fffd-contact">Email, for a reply <span>(optional)</span></label>' +
        '<input id="fffd-contact" name="contact" maxlength="200" autocomplete="email">' +
        '<div class="fffd-trap" aria-hidden="true"><label for="fffd-web">Leave this empty</label><input id="fffd-web" name="website" tabindex="-1" autocomplete="off"></div>' +
        '<details><summary>What else we send</summary>' +
          '<dl>' + (ctx && ctx.about ? '<dt>About</dt><dd>' + esc(ctx.about) + '</dd>' : '') + '<dt>Page</dt><dd>' + esc(d.page) + '</dd><dt>Screen</dt><dd>' + esc(d.screen) + '</dd>' +
          '<dt>Settings</dt><dd>' + esc(d.settings) + '</dd><dt>Browser</dt><dd>' + esc(d.browser) + '</dd></dl>' +
          'That\'s all. No tracking.</details>' +
        '<div class="fffd-err" role="alert" hidden></div>' +
        '<div class="fffd-row"><button type="submit" class="fffd-go">Send message</button>' +
          '<button type="button" class="fffd-alt fffd-cancel">Close</button></div>' +
        '<p class="fffd-how">Email instead: <a href="mailto:' + esc(EMAIL) + '">' + esc(EMAIL).replace('@', '@<wbr>') + '</a></p>' +
      '</form>' +
      (!toggleable() || ctx ? '' : small ? '<button type="button" class="fffd-small" data-big>Make the button bigger</button>'
             : '<button type="button" class="fffd-small" data-sm>Make the button smaller</button>') +
      '</div>';
  }

  // Making the button smaller only means something where it shows its words (wider screens, scrolling pages).
  function toggleable() { return !fullScreen && window.innerWidth >= 600; }

  // A picture viewer's red flag (26 Dec) opens this same card about one picture: FFFeedback.open({ heading, about, ... })
  var ctx = null;
  window.FFFeedback = { open: function (o) { if (dlg) return; ctx = o || null; open(); } };
  function open() {
    if (dlg) return;
    probe();
    dlg = document.createElement('dialog');
    dlg.className = 'fffd';
    dlg.setAttribute('aria-labelledby', 'fffd-h');
    dlg.innerHTML = '<div class="fffd-hd"><h2 id="fffd-h">' + esc(ctx && ctx.heading || 'Tell us what\'s not right') + '</h2>' +
      '<button type="button" class="fffd-x" aria-label="Close">Close</button></div>' + form();
    document.body.appendChild(dlg);
    var f = dlg.querySelector('form');
    // "Email instead" takes the words along; it is never opened for them
    dlg.querySelector('.fffd-how a').addEventListener('click', function () {
      var n = f.note.value.trim(), nm = f.name.value.trim(), c = f.contact.value.trim();
      this.href = n || pics.length ? mailHref(about(n), nm, c, details()) : 'mailto:' + EMAIL;
    });
    dlg.querySelector('.fffd-x').addEventListener('click', function () { dlg.close(); });
    var fileIn = dlg.querySelector('.fffd-file');
    dlg.querySelector('.fffd-pick').addEventListener('click', function () { fileIn.value = ''; fileIn.click(); });
    fileIn.addEventListener('change', function () { addFiles(fileIn.files); });
    drawPics();
    // Escape closes only this card: a picture viewer underneath stays open, and focus goes back to its flag (06 L-v2-d)
    dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') e.stopPropagation(); });
    dlg.addEventListener('close', function () {
      dlg.remove(); dlg = null; pics = []; gen++;
      var b = ctx && ctx.back || wrap && wrap.querySelector('.fffb-open'); ctx = null; if (b) b.focus();
    });
    dlg.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.fffd-cancel')) dlg.close();
      else if (t.hasAttribute('data-sm')) { setSmall(true); dlg.close(); }
      else if (t.hasAttribute('data-big')) { setSmall(false); dlg.close(); }
      else if (t.closest('.fffd-again')) { var p = dlg, keep = ctx; pics = []; p.close(); ctx = keep; open(); }
      else if (t.hasAttribute('data-rm')) {
        pics.splice(+t.getAttribute('data-rm'), 1);
        drawPics('Picture removed. ' + pics.length + (pics.length === 1 ? ' picture' : ' pictures') + ' left.');
        var next = dlg.querySelector('[data-rm]') || dlg.querySelector('.fffd-pick'); next.focus();
      }
    });
    f.addEventListener('submit', function (e) { e.preventDefault(); send(f); });
    // Archives zoom the whole page for Bigger text (html zoom), so the card's window-sized limits are divided back
    // by that zoom; otherwise the card is taller than the window and its heading and Close are off-screen (06 F-97b).
    var z = parseFloat(getComputedStyle(root).zoom) || 1;
    if (z !== 1) {
      dlg.style.maxHeight = 'calc((100dvh - 24px) / ' + z + ')';
      dlg.style.width = 'min(460px, calc((100vw - 24px) / ' + z + '))';
    }
    dlg.showModal();
    dlg.querySelector('#fffd-note').focus();
  }

  function fail(f, msg) {
    var box = f.querySelector('.fffd-err');
    box.innerHTML = msg; box.hidden = false;
  }

  // Where they live, asked once before a note goes (31 Dec 2026). Our email address stays in view either way.
  function mayGo() {
    return (window.FFCountry ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '/ff-country.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }))
      .then(function () { return window.FFCountry.check({ email: EMAIL }); });
  }
  function about(note) { return ctx && ctx.about ? '[' + ctx.about + '] ' + note : note; }   // a flag from a picture viewer says which picture
  function send(f) {
    var note = f.note.value.trim(), name = f.name.value.trim(), contact = f.contact.value.trim();
    var err = f.querySelector('.fffd-err'); err.hidden = true;
    if (!note) {
      f.note.setAttribute('aria-invalid', 'true');
      fail(f, 'Please write a few words first.');
      f.note.focus();
      return;
    }
    f.note.removeAttribute('aria-invalid');
    note = about(note);
    var d = details();
    var go = f.querySelector('.fffd-go'); go.disabled = true;
    mayGo().then(function (yes) {
      go.disabled = false; if (yes && dlg && dlg.contains(f)) post(f, note, name, contact, d);
    }, function () {
      go.disabled = false; fail(f, 'That didn\'t send. Try again, or write to <a href="mailto:' + esc(EMAIL) + '">' + esc(EMAIL) + '</a>.');
    });
  }
  function post(f, note, name, contact, d) {
    var go = f.querySelector('.fffd-go');
    go.disabled = true; go.textContent = 'Sending…';
    var body = { kind: 'feedback', note: note, name: name, contact: contact, website: f.website.value,
      page: d.page, screen: d.screen, settings: d.settings, browser: d.browser, title: document.title || '',
      files: pics.map(function (s) { return { type: 'image/jpeg', data: s.slice(s.indexOf(',') + 1) }; }) };
    var sent = pics.length, went = false, refused = false;   // went: it left this page. refused: our side answered no
    probe().then(function (yes) {
      if (!yes) throw new Error('not now');
      went = true;
      return fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    }).then(function (r) { return r.json(); })
      .then(function (j) {
        if (!dlg || !dlg.contains(f)) return;
        if (!j || !j.ok) { refused = true; throw new Error(j && j.error || 'server'); }
        var bd = dlg.querySelector('.fffd-bd');
        bd.innerHTML = '<p class="fffd-ok" role="status" tabindex="-1">Thank you' + (name ? ', ' + esc(name) : '') + '. We got your note' + (sent ? ' and ' + (sent === 1 ? 'picture' : sent + ' pictures') : '') + '.' +
          (j.receipt && /^FF-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(j.receipt) ? ' Your reference is <b>' + j.receipt + '</b>, if you want to ask us about it.' : '') + '</p>' +
          '<div class="fffd-row"><button type="button" class="fffd-alt fffd-cancel">Close</button>' +
          '<button type="button" class="fffd-alt fffd-again">Send another</button></div>';
        pics = [];
        bd.querySelector('.fffd-ok').focus();
      })
      .catch(function () {
        if (!dlg || !dlg.contains(f)) return;
        go.disabled = false; go.textContent = 'Send message';
        fail(f, (!went ? 'We can\'t send this from the site right now.' : refused ? 'That didn\'t send.' : 'We couldn\'t tell if that arrived.') +
          ' Your words are still here. Try again, or <a href="' + esc(mailHref(note, name, contact, d)) + '">send it by email</a>.');
      });
  }

  function setSmall(on) {
    small = on; setPref(on);
    if (!wrap) return;
    wrap.classList.toggle('small', on);
    var b = wrap.querySelector('.fffb-open');
    b.setAttribute('aria-label', 'Tell us what\'s not right');
  }

  function build() {
    if (wrap) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    wrap = document.createElement('div');
    wrap.className = 'fffb' + (fullScreen ? ' full' : '') + (small ? ' small' : '');
    wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', 'Feedback');
    wrap.innerHTML = '<button type="button" class="fffb-open" aria-haspopup="dialog" aria-label="Tell us what\'s not right">' + ICON +
      '<span class="fffb-word" aria-hidden="true">Tell us</span></button>' +
      '<button type="button" class="fffb-min" aria-label="Make the feedback button smaller">&minus;</button>';
    document.body.appendChild(wrap);
    if (fullScreen) {
      var sit = function () {
        var bar = document.getElementById('ffcf-bar');
        if (wrap.classList.contains('dock')) return;
        var r = bar && bar.getBoundingClientRect();
        if (!r || !r.height) { wrap.classList.remove('full', 'inbar'); wrap.style.bottom = wrap.style.top = ''; return; }
        wrap.classList.add('full');
        // Bar pinned to the bottom of the window: fixed in its right end. Page scrolls (phones, tablets, 06 F-97a):
        // ride along in the bar's right end so the button never sits on the map's year slider or other controls.
        var pinned = Math.abs(window.innerHeight - r.bottom) < 3;
        wrap.classList.toggle('inbar', !pinned);
        if (pinned) { wrap.style.top = ''; wrap.style.bottom = (r.height - 40) / 2 + 'px'; return; }
        // Absolute on the page, in the bar's right end. Measure how page units map to the screen first, because
        // Bigger text zooms the whole archive page and getBoundingClientRect counts screen pixels.
        wrap.style.bottom = 'auto';
        wrap.style.top = '0px'; var a0 = wrap.getBoundingClientRect().top;
        wrap.style.top = '1000px'; var scale = (wrap.getBoundingClientRect().top - a0) / 1000 || 1;
        var h = wrap.getBoundingClientRect().height;
        wrap.style.top = ((r.top + (r.height - h) / 2 - a0) / scale) + 'px';
      };
      var queued = 0, soon = function () { if (!queued) { queued = 1; requestAnimationFrame(function () { queued = 0; sit(); }); } };
      window.addEventListener('load', sit); window.addEventListener('resize', soon); window.addEventListener('scroll', soon, { passive: true });
      setTimeout(sit, 0);
      // Content above the bar can grow after load (maps, Bigger text) without the window changing size, so watch it. On a slow
      // connection the bar itself, or whole blocks of the page, arrive after this runs: watch those too, or the button stays
      // where the bar used to be, on the map's year slider (seen in the Android app, 21 Dec).
      if (window.ResizeObserver && window.MutationObserver) {
        var ro = new ResizeObserver(soon), home = null;
        var watch = function () {
          var bar = document.getElementById('ffcf-bar');
          if (!bar) return;
          if (home !== bar.parentNode) { home = bar.parentNode; if (home !== document.body) mo.observe(home, { childList: true }); }
          [].forEach.call(home.children, function (el) { if (el !== wrap && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)) ro.observe(el); });
          soon();
        };
        var mo = new MutationObserver(watch);
        mo.observe(document.body, { childList: true });
        setTimeout(watch, 0); window.addEventListener('load', watch);
      }
    }
    // Company pages (not a family archive, not a full-screen map): at the end of the page when there isn't room beside the text.
    var main = document.querySelector('main');
    var archive = !!document.querySelector('#ffs,script[data-variant="archive"]') || document.documentElement.classList.contains('ffs-wait');
    if (!archive && !fullScreen && main && window.matchMedia) {
      var narrow = window.matchMedia('(max-width: 1199px)');
      var place = function () {
        var want = narrow.matches || root.classList.contains('ff-big');
        if (want === wrap.classList.contains('flow')) return;
        var had = wrap.contains(document.activeElement);
        wrap.classList.toggle('flow', want);
        if (want) main.parentNode.insertBefore(wrap, main.nextSibling); else document.body.appendChild(wrap);
        if (had) wrap.querySelector('.fffb-open').focus({ preventScroll: true });
      };
      place();
      if (narrow.addEventListener) narrow.addEventListener('change', place); else narrow.addListener(place);
      if (window.MutationObserver) new MutationObserver(place).observe(root, { attributes: true, attributeFilter: ['class'] });
    }
    // Dock into the shared header's end on wide screens; float again below 900 px. Keyboard focus stays on the button.
    var wide = window.matchMedia ? window.matchMedia('(min-width: 900px)') : null;
    var dock = function () {
      var end = document.querySelector('#ffs .ffs-end');
      var want = !!(end && wide && wide.matches);
      var a = document.activeElement, had = wrap.contains(a);
      if (want && wrap.parentNode !== end) {
        end.insertBefore(wrap, end.firstChild);
        wrap.classList.add('dock'); wrap.classList.remove('full', 'inbar'); wrap.style.top = wrap.style.bottom = '';
        wrap.removeAttribute('role');
      } else if (!want && wrap.parentNode !== document.body && !wrap.classList.contains('flow')) {
        document.body.appendChild(wrap);
        wrap.classList.remove('dock'); if (fullScreen) wrap.classList.add('full');
        wrap.setAttribute('role', 'region');
        window.dispatchEvent(new Event('resize'));
      } else return;
      if (had && document.activeElement !== a) a.focus({ preventScroll: true });
    };
    dock(); setTimeout(dock, 0); window.addEventListener('load', dock);
    var tries = 0, t = setInterval(function () { dock(); if (++tries > 20 || document.querySelector('#ffs .ffs-end')) clearInterval(t); }, 150);
    if (wide) { if (wide.addEventListener) wide.addEventListener('change', dock); else if (wide.addListener) wide.addListener(dock); }
    wrap.querySelector('.fffb-open').addEventListener('click', open);
    wrap.querySelector('.fffb-min').addEventListener('click', function () { setSmall(true); wrap.querySelector('.fffb-open').focus(); });
    // Scrolling pages: leave room at the very end so the button never sits on the last links.
    if (!fullScreen) {
      var pad = function () {
        if (wrap.classList.contains('flow')) return;   // it has its own place on the page
        var foot = [].filter.call(document.querySelectorAll('.ffcf'), function (x) { return !x.closest('.ffcf-sheet'); }).pop();
        if (foot) { foot.style.paddingBottom = 'calc(' + (getComputedStyle(foot).paddingBottom || '0px') + ' + 76px)'; return; }
        var room = document.createElement('div'); room.className = 'fffb-room'; room.setAttribute('aria-hidden', 'true');
        room.style.height = '76px'; document.body.appendChild(room);
      };
      if (document.readyState === 'complete') setTimeout(pad, 0); else window.addEventListener('load', function () { setTimeout(pad, 0); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
