// Where do you live? Asked once on this device, before something goes to the family's own script without signing in:
// a Mysteries answer, a name on a photo, an added relative, a request for a record, a Tell us note (Halley, 31 Dec 2026: "Tell them before they send").
//   FFCountry.check({ email }) -> Promise<boolean>   true = send it; false = don't (they closed the box, or we can't take things from there yet)
// email (optional): an address to show in the box, so someone we can't take things from can still reach us (Tell us).
// The person's own answer decides, never where they connect from. The archive says each time whether that country is open, so
// this file doesn't know the list. Only an approved answer is remembered, on this device. No answer from the archive = nothing is sent.
window.FFCountry = (function () {
  'use strict';
  var URL_ = 'https://nxxbizvubhudwqahkgbg.supabase.co/functions/v1/contribute', KEY = 'sb_publishable__l5J_qsoTzeSNX6CfrCviA_U_4ZDwq8';   // public by design, as in fff-auth.js
  var CODES = 'ADAEAFAGAIALAMAOAQARASATAUAWAXAZBABBBDBEBFBGBHBIBJBLBMBNBOBQBRBSBTBVBWBYBZCACCCDCFCGCHCICKCLCMCNCOCRCUCVCWCXCYCZDEDJDKDMDODZECEEEGEHERESETFIFJFKFMFOFRGAGBGDGEGFGGGHGIGLGMGNGPGQGRGSGTGUGWGYHKHMHNHRHTHUIDIEILIMINIOIQIRISITJEJMJOJPKEKGKHKIKMKNKPKRKWKYKZLALBLCLILKLRLSLTLULVLYMAMCMDMEMFMGMHMKMLMMMNMOMPMQMRMSMTMUMVMWMXMYMZNANCNENFNGNINLNONPNRNUNZOMPAPEPFPGPHPKPLPMPNPRPSPTPWPYQARERORSRURWSASBSCSDSESGSHSISJSKSLSMSNSOSRSSSTSVSXSYSZTCTDTFTGTHTJTKTLTMTNTOTRTTTVTWTZUAUGUMUSUYUZVAVCVEVGVIVNVUWFWSYEYTZAZMZW'.match(/../g);
  var STORE = 'ff-country', okNow = false, open = null;
  function kept() { try { var c = localStorage.getItem(STORE); return CODES.indexOf(c) >= 0 ? c : ''; } catch (e) { return ''; } }
  function keep(c) { try { if (c) localStorage.setItem(STORE, c); else localStorage.removeItem(STORE); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nameOf(c) { try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(c) || c; } catch (e) { return c; } }
  function thePlace(n) { return /( Islands|Republic|Territor(y|ies))$|^(Philippines|Netherlands|Bahamas|Gambia|Maldives|Seychelles|Comoros|United |Isle )/.test(n) ? 'the ' + n : n; }
  // -> 'ok' | 'held' | 'busy' | 'no'
  function ask(c) {
    var stop = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (stop) stop.abort(); }, 15000);
    return fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify({ op: 'country_ask', country: c }),
      credentials: 'omit', referrerPolicy: 'no-referrer', signal: stop ? stop.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return r.ok && j.country === 'ok' ? 'ok' : j.error === 'country_held' ? 'held' : r.status === 429 ? 'busy' : 'no'; }); })
      .catch(function () { return 'no'; }).then(function (v) { clearTimeout(t); return v; });
  }
  var CSS = 'dialog.ffc{box-sizing:border-box;width:min(440px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;margin:auto;padding:18px;border:0;border-radius:14px;background:#f8f5ee;color:#2a1a2c;font:400 16px/1.5 Inter,system-ui,sans-serif;text-align:left}' +
    'dialog.ffc::backdrop{background:rgba(42,26,44,.45)}dialog.ffc *{box-sizing:border-box}' +
    '.ffc h2{margin:0 0 6px;font:700 20px/1.25 Inter,system-ui,sans-serif;color:inherit;outline:none}.ffc p{margin:0 0 12px;font-size:16px}.ffc label{display:block;margin:0 0 6px;font-weight:600}' +
    '.ffc select{display:block;width:100%;min-height:44px;margin:0 0 12px;padding:8px 10px;border:2px solid #7d5a80;border-radius:8px;background:#fff;color:inherit;font:400 16px Inter,system-ui,sans-serif}' +
    '.ffc .ffc-r{display:flex;flex-wrap:wrap;gap:8px}.ffc button{min-height:44px;padding:8px 16px;border:1px solid #351f38;border-radius:8px;background:#fff;color:#351f38;font:600 16px Inter,system-ui,sans-serif;cursor:pointer}' +
    '.ffc button.ffc-go{background:#351f38;color:#fff}.ffc button[disabled]{opacity:.6}.ffc :focus-visible{outline:3px solid #351f38;outline-offset:2px}.ffc .ffc-e{margin:0 0 12px;color:#9B2C2C;font-weight:600}.ffc .ffc-e:empty{display:none}.ffc a{color:inherit;font-weight:600;overflow-wrap:anywhere}';
  function box(first, email) {   // first: 'held' = the answer kept here is no longer open; 'no' = couldn't check it
    if (open) return open;
    var was = document.activeElement;
    open = new Promise(function (done) {
      if (!document.getElementById('ffc-css')) { var st = document.createElement('style'); st.id = 'ffc-css'; st.textContent = CSS; document.head.appendChild(st); }
      var d = document.createElement('dialog'), sent = false; d.className = 'ffc'; d.setAttribute('aria-labelledby', 'ffc-h');
      function $(q) { return d.querySelector(q); }
      var mail = email ? '<p class="ffc-m">Something wrong on the site? You can write to <a href="mailto:' + esc(email) + '">' + esc(email).replace('@', '@<wbr>') + '</a>.</p>' : '';
      function finish(v) { sent = v; if (d.open) d.close(); }
      d.addEventListener('close', function () { d.remove(); open = null; if (was && was.focus && document.contains(was)) was.focus({ preventScroll: true }); done(sent); });
      // the photo viewer and the Wheel listen for Escape and the arrow keys on the whole page: not while this box is open
      d.addEventListener('keydown', function (e) { e.stopPropagation(); });
      d.addEventListener('click', function (e) { e.stopPropagation(); });
      function form(msg, c) {
        d.innerHTML = '<h2 id="ffc-h" tabindex="-1">Before this goes</h2><p>We ask everyone this once.</p><label for="ffc-c">Where do you live?</label>' +
          '<select id="ffc-c" autocomplete="country" aria-describedby="ffc-n"><option value="">Choose a place</option>' +
          ['US'].concat(CODES.filter(function (x) { return x !== 'US'; }).sort(function (a, b) { return nameOf(a).localeCompare(nameOf(b), 'en'); }))
            .map(function (x) { return '<option value="' + x + '">' + esc(nameOf(x)) + '</option>'; }).join('') + '</select>' +
          '<p id="ffc-n">We ask because we can currently accept contributions only from approved places.</p><p class="ffc-e" role="alert"></p>' + mail +
          '<div class="ffc-r"><button type="button" class="ffc-go">Send</button><button type="button" class="ffc-x">Not now</button></div>';
        if (c) $('select').value = c; $('.ffc-e').textContent = msg || '';
        $('.ffc-x').addEventListener('click', function () { finish(false); });
        $('.ffc-go').addEventListener('click', function () {
          var v = $('select').value, go = $('.ffc-go'), er = $('.ffc-e'); er.textContent = '';
          if (!v) { er.textContent = 'Please choose where you live.'; $('select').focus(); return; }
          go.disabled = true;
          ask(v).then(function (r) {
            if (r === 'ok') { keep(v); okNow = true; finish(true); return; }
            if (r === 'held') { keep(''); held(v); return; }
            go.disabled = false; er.textContent = r === 'busy' ? 'Lots of people are adding right now. Please try again in a while.' : 'We couldn\u2019t check that. Look at your connection and try again.'; go.focus();
          });
        });
      }
      function held(v) {
        d.innerHTML = '<h2 id="ffc-h" tabindex="-1">We can\u2019t accept contributions from ' + esc(thePlace(nameOf(v))) + ' yet</h2><p>We did not accept your contribution. If you have a family link, you can still open the pages you\u2019re allowed to see.</p>' + mail +
          '<div class="ffc-r"><button type="button" class="ffc-go">Close</button><button type="button" class="ffc-b">Choose a different place</button></div>';
        $('.ffc-go').addEventListener('click', function () { finish(false); });
        $('.ffc-b').addEventListener('click', function () { form(); $('select').focus(); });
        $('h2').focus();
      }
      document.body.appendChild(d); form(first === 'no' ? 'We couldn\u2019t check that. Look at your connection and try again.' : '', kept());
      if (d.showModal) d.showModal(); else { d.setAttribute('open', ''); d.open = true; }
      if (first === 'held') { var c0 = kept(); keep(''); held(c0); } else $('h2').focus();
    });
    return open;
  }
  function check(o) {
    var email = o && o.email || '';
    if (okNow) return Promise.resolve(true);
    var c = kept(); if (!c) return box('', email);
    return ask(c).then(function (r) { if (r === 'ok') { okNow = true; return true; } return box(r === 'held' ? 'held' : 'no', email); });
  }
  return { check: check };
})();
