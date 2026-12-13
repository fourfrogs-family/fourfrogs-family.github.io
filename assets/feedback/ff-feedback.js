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
   "Feedback" tab) and an email notice. Until version 5 is deployed it offers to send the note by email.
   The only thing kept in this browser is whether the button was made small (localStorage ff-feedback-small). */
(function () {
  var ON = true;   // <- the one switch. false = the button is gone from every page.
  if (!ON || window.__ffFeedback) return; window.__ffFeedback = 1;

  var ENDPOINT = 'https://script.google.com/macros/s/AKfycbzlXNE7fipC9hwWitf9gpbipKR9UlBlRZurrRf3Xmo5QmPL0gGgCDAaN9MnNWLu5gts0g/exec';
  var NEEDS_VERSION = 5;            // Code.gs version that understands kind "feedback"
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
    '.fffb{position:fixed;right:12px;bottom:12px;z-index:900;display:flex;align-items:center;gap:4px;' +
      'font:600 17px/1.2 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    /* full-screen pages (Wheel, StoryMap): the button sits in the empty right end of the "Site info" bar, over no content */
    '.fffb.full{bottom:6px;right:8px}' +
    '.fffb.full .fffb-open{min-height:40px;height:40px;border-color:#8a6a8d;box-shadow:none;font-size:15px}' +
    '.fffb.full .fffb-min{display:none}' +
    '.fffb.inbar{position:absolute}' +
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
      '.fffb .fffb-word,.fffb .fffb-min{display:none}.fffb.full .fffb-open{width:40px;min-height:40px}}' +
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
    '.fffd-go{border:2px solid #351f38;background:#351f38;color:#fbf6ea}' +
    '.fffd-alt{border:2px solid #351f38;background:#fff;color:#351f38}' +
    '.fffd-go[disabled]{opacity:.6;cursor:wait}' +
    '.fffd :is(button,a,summary):focus-visible{outline:3px solid #cad942;outline-offset:2px}' +
    '.fffd-err{margin:10px 0 0;padding:10px 12px;border-left:4px solid #a1302b;background:#fdecea;color:#5d1a16}' +
    '.fffd-ok{margin:4px 0 0;padding:12px 14px;border-left:4px solid #4d6b1f;background:#eef3dd;color:#2b3d0f}' +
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
  function details() {
    var s = [];
    s.push(root.classList.contains('ff-big') ? 'Bigger text on' : 'Bigger text off');
    s.push(root.classList.contains('ff-calm') ? 'Less motion on' : 'Less motion off');
    return {
      page: location.origin + location.pathname + location.search,
      screen: (window.innerWidth || 0) + ' × ' + (window.innerHeight || 0) + ' (screen ' + screen.width + ' × ' + screen.height + ')',
      settings: s.join(', '),
      browser: browser()
    };
  }

  var wrap, dlg, small = pref(), ready = null;

  function probe() {
    if (ready !== null) return;
    ready = false;
    try {
      fetch(ENDPOINT, { method: 'GET' }).then(function (r) { return r.json(); })
        .then(function (j) { ready = !!(j && j.ok && +j.version >= NEEDS_VERSION); showMode(); })
        .catch(function () { ready = false; showMode(); });
    } catch (e) { ready = false; }
  }

  function mailHref(note, name, contact, d) {
    var body = note + '\n\n' + (name ? 'From: ' + name + '\n' : '') + (contact ? 'Reach me at: ' + contact + '\n' : '') +
      '\nPage: ' + d.page + '\nScreen: ' + d.screen + '\nSettings: ' + d.settings + '\nBrowser: ' + d.browser;
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Site feedback: ' + (document.title || d.page)) + '&body=' + encodeURIComponent(body);
  }

  function showMode() {
    if (!dlg) return;
    var go = dlg.querySelector('.fffd-go'), hint = dlg.querySelector('.fffd-how');
    if (!go) return;
    go.textContent = ready ? 'Send' : 'Send by email';
    hint.textContent = ready ? '' : 'This opens your email with the note filled in. You can also write to ' + EMAIL + '.';
    hint.hidden = !!ready;
  }

  function form() {
    var d = details();
    return '<div class="fffd-bd">' +
      '<p>Something broken, confusing, or just not feeling right? Tell us in your own words. We read every note.</p>' +
      '<form novalidate>' +
        '<label for="fffd-note">What happened?</label>' +
        '<span class="fffd-hint" id="fffd-note-h">For example: a button did nothing, the words are too small, I got lost.</span>' +
        '<textarea id="fffd-note" name="note" required maxlength="4000" aria-describedby="fffd-note-h"></textarea>' +
        '<label for="fffd-name">Your name <span>(you can leave this out)</span></label>' +
        '<input id="fffd-name" name="name" maxlength="120" autocomplete="name">' +
        '<label for="fffd-contact">Email or phone, if you would like a reply <span>(you can leave this out)</span></label>' +
        '<input id="fffd-contact" name="contact" maxlength="200" autocomplete="email">' +
        '<div class="fffd-trap" aria-hidden="true"><label for="fffd-web">Leave this empty</label><input id="fffd-web" name="website" tabindex="-1" autocomplete="off"></div>' +
        '<details><summary>What we send with your note</summary>' +
          '<dl><dt>Page</dt><dd>' + esc(d.page) + '</dd><dt>Screen</dt><dd>' + esc(d.screen) + '</dd>' +
          '<dt>Settings</dt><dd>' + esc(d.settings) + '</dd><dt>Browser</dt><dd>' + esc(d.browser) + '</dd></dl>' +
          'Nothing else. No cookies, no tracking.</details>' +
        '<div class="fffd-err" role="alert" hidden></div>' +
        '<p class="fffd-how" hidden></p>' +
        '<div class="fffd-row"><button type="submit" class="fffd-go">Send</button>' +
          '<button type="button" class="fffd-alt fffd-cancel">Close</button></div>' +
      '</form>' +
      (!toggleable() ? '' : small ? '<button type="button" class="fffd-small" data-big>Make the feedback button bigger again</button>'
             : '<button type="button" class="fffd-small" data-sm>Make the feedback button smaller</button>') +
      '</div>';
  }

  // Making the button smaller only means something where it shows its words (wider screens, scrolling pages).
  function toggleable() { return !fullScreen && window.innerWidth >= 600; }

  function open() {
    if (dlg) return;
    probe();
    dlg = document.createElement('dialog');
    dlg.className = 'fffd';
    dlg.setAttribute('aria-labelledby', 'fffd-h');
    dlg.innerHTML = '<div class="fffd-hd"><h2 id="fffd-h">Tell us what\'s not right</h2>' +
      '<button type="button" class="fffd-x" aria-label="Close">Close</button></div>' + form();
    document.body.appendChild(dlg);
    showMode();
    var f = dlg.querySelector('form');
    dlg.querySelector('.fffd-x').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('close', function () {
      dlg.remove(); dlg = null;
      var b = wrap && wrap.querySelector('.fffb-open'); if (b) b.focus();
    });
    dlg.addEventListener('click', function (e) {
      var t = e.target;
      if (t.closest('.fffd-cancel')) dlg.close();
      else if (t.hasAttribute('data-sm')) { setSmall(true); dlg.close(); }
      else if (t.hasAttribute('data-big')) { setSmall(false); dlg.close(); }
      else if (t.closest('.fffd-again')) { var p = dlg; p.close(); open(); }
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

  function send(f) {
    var note = f.note.value.trim(), name = f.name.value.trim(), contact = f.contact.value.trim();
    var err = f.querySelector('.fffd-err'); err.hidden = true;
    if (!note) {
      f.note.setAttribute('aria-invalid', 'true');
      fail(f, 'Please write a few words about what happened.');
      f.note.focus();
      return;
    }
    f.note.removeAttribute('aria-invalid');
    var d = details();
    if (!ready) { location.href = mailHref(note, name, contact, d); return; }
    var go = f.querySelector('.fffd-go');
    go.disabled = true; go.textContent = 'Sending…';
    var body = { kind: 'feedback', note: note, name: name, contact: contact, website: f.website.value,
      page: d.page, screen: d.screen, settings: d.settings, browser: d.browser, title: document.title || '' };
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j || !j.ok) throw new Error(j && j.error || 'server');
        var bd = dlg.querySelector('.fffd-bd');
        bd.innerHTML = '<p class="fffd-ok" role="status" tabindex="-1">Thank you. We got your note' + (name ? ', ' + esc(name) : '') + '.</p>' +
          '<div class="fffd-row"><button type="button" class="fffd-alt fffd-cancel">Close</button>' +
          '<button type="button" class="fffd-alt fffd-again">Send another</button></div>';
        bd.querySelector('.fffd-ok').focus();
      })
      .catch(function () {
        go.disabled = false; go.textContent = 'Try again';
        fail(f, 'Sorry, that did not go through. Try again, or <a href="' + esc(mailHref(note, name, contact, d)) + '">send it by email</a> instead.');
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
      // Content above the bar can grow after load (maps, Bigger text) without the window changing size, so watch it.
      setTimeout(function () {
        var bar = document.getElementById('ffcf-bar');
        if (!bar || !window.ResizeObserver) return;
        var ro = new ResizeObserver(soon);
        [].forEach.call(bar.parentNode.children, function (el) { if (el !== wrap && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)) ro.observe(el); });
      }, 0);
    }
    wrap.querySelector('.fffb-open').addEventListener('click', open);
    wrap.querySelector('.fffb-min').addEventListener('click', function () { setSmall(true); wrap.querySelector('.fffb-open').focus(); });
    // Scrolling pages: leave room at the very end so the button never sits on the last links.
    if (!fullScreen) {
      var pad = function () {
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
