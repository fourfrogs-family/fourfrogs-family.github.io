/* Family codeword box (homepage). A codeword only takes a family to their archive's
   front door; it is not a sign-in and grants nothing (RC03). The archive keeps its own rules.
   - Every wrong codeword gets the same answer, after the same amount of work.
   - Nothing typed is stored, logged or sent anywhere: the check runs in this browser.
   - The same box is on /app/ (data-then="app": this phone opens that family next time) and on /add/ (add.js sets
     FF_CODEWORD_GO, which goes straight to that family's Add something page). Signed-out visitors see no family names there (31 Dec 2026).
   - After 5 misses the box asks for a 30-second pause (a speed bump only; the real
     protection is that a match reveals nothing beyond a page that is already public). */
(function () {
  var f = document.getElementById('cw-form'), inp = document.getElementById('cw-word'),
      msg = document.getElementById('cw-msg'), btn = document.getElementById('cw-go'), D = window.FF_CODEWORDS;
  if (!f || !inp || !msg || !btn) return;
  var NO = 'That codeword didn’t match. Check the spelling, or ask the person who gave it to you.';
  var misses = 0, waitUntil = 0, busy = false;
  function say(t, bad) { msg.textContent = t; msg.className = 'cw-msg' + (bad ? ' bad' : ''); }
  function norm(s) {   // same as tools/codeword/build_codewords.py
    return s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  }
  function hex(b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function bytes(h) { var a = new Uint8Array(h.length / 2); for (var i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; }
  var SAFE = /^\/[a-z0-9][a-z0-9\-]*\/(#[a-z]+)?$/;   // an archive front door or a card route (+ starting view) on this site, never a deep page

  async function look(word) {
    var s = crypto.subtle, base = await s.importKey('raw', new TextEncoder().encode(word || 'x'), 'PBKDF2', false, ['deriveBits']);
    var dk = await s.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(D.salt), iterations: D.iter }, base, 384);
    var id = hex(dk.slice(0, 16)), key = await s.importKey('raw', dk.slice(16), 'AES-GCM', false, ['decrypt']);
    var hit = null;
    for (var i = 0; i < D.e.length; i++) if (D.e[i][0] === id) hit = D.e[i];   // look at every entry, match or not
    if (!hit) return null;
    try {
      var p = new TextDecoder().decode(await s.decrypt({ name: 'AES-GCM', iv: bytes(hit[1]) }, key, bytes(hit[2]))).replace(/ +$/, '');
      return SAFE.test(p) ? p : null;
    } catch (e) { return null; }
  }

  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (busy) return;
    var w = norm(inp.value || '');
    if (!w) { say('Please type your family codeword.', true); inp.focus(); return; }
    var now = Date.now();
    if (now < waitUntil) { say('Please wait a moment, then try again.', true); return; }
    if (!D || !window.crypto || !crypto.subtle || !window.TextEncoder) { say('This browser can’t check codewords. Please ask the person who gave it to you for the link.', true); return; }
    busy = true; btn.disabled = true; say('Checking…');
    var t0 = now, path = null;
    try { path = await look(w); } catch (err) { path = null; }
    var left = 600 - (Date.now() - t0);   // every answer takes at least the same time
    if (left > 0) await new Promise(function (r) { setTimeout(r, left); });
    busy = false; btn.disabled = false;
    if (path) {
      inp.value = ''; say('Found it. Opening your family…');
      var then = f.getAttribute('data-then');
      if (then === 'app') { try { localStorage.setItem('ff-app-family', path.split('#')[0]); } catch (e2) { /* storage off */ } location.replace(path); return; }
      location.assign(typeof window.FF_CODEWORD_GO === 'function' ? window.FF_CODEWORD_GO(path) : path); return;
    }
    misses++;
    if (misses >= 5) { waitUntil = Date.now() + 30000; misses = 0; }
    say(NO, true); inp.select();
    var a = document.createElement('a'); a.href = '/mustermann-vandersample/wheel.html'; a.textContent = 'Or look around the example family.'; msg.append(' ', a);   // a way on, revealing nothing
  });
})();
