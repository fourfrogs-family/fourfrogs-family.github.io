/* Add a relative from a person's card (engine v1.2.0, 13 Dec 2026).
 *
 * Halley, 13 Dec 2026: "+ Add a child" on a person's card, and the same for a mother, a grandma or a
 * grandchild, including a grandchild when one of that grandchild's parents is not known.
 * Approved plan (Edit screens plan, Founder 11 Dec): edit in place. A small "+ Add" on the card opens one
 * card right on the page; the button says what happens; nothing is shown until the keeper adds it.
 *
 * Today the archives are static pages with no accounts, so this is a suggestion to the keeper:
 * it is sent to the archive's review sheet (Apps Script, kind "person") and nothing on the site changes.
 * Without a sending address (the example archive) it is a practice form and nothing leaves the page.
 *
 * Wiring, once per archive (tools/add_relative_install.py does it):
 *   <script src="/assets/engine/v1.2.0/add-relative.js" defer
 *           data-endpoint="https://script.google.com/.../exec"   (leave out = practice form)
 *           data-keeper="Halley"                                 (who checks it; leave out = "the archive's keeper")
 *           data-email="ribbit@fourfrogs.family"></script>       (fallback when sending is not switched on)
 *   and in the card template: ${window.FFAddRel ? FFAddRel.buttons(p, ahn) : ''}
 *
 * Rules kept here: relationships are never inferred or forced (the other parent is a choice, with
 * "Not known" and "Prefer not to say" as full answers); living people and under-18s are private by
 * default ("Not sure" counts as living and as under 18); on a ?share= link the form only offers names
 * the page already shows. The credit tick starts unticked (Halley, 12 Dec).
 */
(function () {
  'use strict';
  var me = document.currentScript || {};
  var ds = me.dataset || {};
  var ENDPOINT = (ds.endpoint || '').trim();
  var KEEPER = (ds.keeper || '').trim();
  var EMAIL = (ds.email || 'ribbit@fourfrogs.family').trim();
  var PRACTICE = !ENDPOINT;
  var NEEDS_VERSION = 4;           // Code.gs version that understands kind "person"
  var ready = PRACTICE ? true : null;   // null = not checked yet; false = old script or no answer

  function anc() { try { return typeof ANCESTORS !== 'undefined' ? ANCESTORS : {}; } catch (e) { return {}; } }
  function fam() { try { return typeof FAMILY !== 'undefined' ? FAMILY : {}; } catch (e) { return {}; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function shown(p) { return p && !p.private && p.name && p.name !== 'Private'; }
  function first(p) { return (p.given || p.name || '').split(' ')[0] || p.name; }
  function keeperWord() { return KEEPER || "the archive's keeper"; }
  function sendLabel() { return PRACTICE ? 'Send (practice)' : 'Send to ' + (KEEPER || 'the keeper'); }

  var RELS = [
    ['child', 'Child'], ['grandchild', 'Grandchild'], ['parent', 'Parent'], ['grandparent', 'Grandparent'],
    ['sibling', 'Brother or sister'], ['partner', 'Husband, wife or partner'], ['other', 'Someone else']
  ];
  var RELWORD = { child: 'a child', grandchild: 'a grandchild', parent: 'a parent', grandparent: 'a grandparent', sibling: 'a brother or sister', partner: 'a husband, wife or partner', other: 'a relative' };

  /* ---------- look: scoped to .ffar so the card never restyles the page under it ---------- */
  var CSS = ''
    + '.ffar-open{display:inline-flex;align-items:center;margin:6px 6px 0 0;border:1px dashed #B9B1A2;background:transparent;border-radius:999px;padding:5px 12px;font:600 15px Inter,system-ui,sans-serif;color:#2a1a2c;cursor:pointer;white-space:nowrap}'
    + '.ffar-open:hover{border-color:#2a1a2c}.ffar-open:focus-visible{outline:3px solid #351f38;outline-offset:2px}'
    + 'dialog.ffar{box-sizing:border-box;width:min(600px,100%);max-width:100%;max-height:100%;margin:auto;padding:0;border:0;border-radius:14px;background:#f8f5ee;color:#2a1a2c;font:400 16px/1.5 Inter,system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.3)}'
    + 'dialog.ffar::backdrop{background:rgba(42,26,44,.45)}'
    + '@media (max-width:620px){dialog.ffar{inset:0;width:auto;height:auto;max-width:none;max-height:none;border-radius:0;margin:0}}'   /* % and inset, not vw: Bigger text zooms the page */
    + '.ffar *,.ffar *::before,.ffar *::after{box-sizing:border-box}'
    + '.ffar .hd{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;padding:10px 12px 10px 16px;background:#f8f5ee;border-bottom:1px solid #e4dccf}'
    + '.ffar .hd h2{flex:1;min-width:0;margin:0;font:700 20px/1.2 "Playfair Display",Georgia,serif;outline:none}'
    + '.ffar .x{flex:none;min-width:44px;min-height:44px;padding:0 14px;border:1px solid #e4dccf;border-radius:999px;background:#fff;color:#2a1a2c;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}'
    + '.ffar .bd{padding:12px 16px 18px}'
    + '.ffar .lede{margin:0 0 10px;font-size:15px;color:#4a4250}'
    + '.ffar .practice{margin:0 0 12px;padding:8px 12px;border:1px solid #e4dccf;border-left:5px solid #351f38;border-radius:10px;background:#fff;font-size:15px}'
    + '.ffar fieldset,.ffar .q{margin:0 0 12px;padding:10px 12px 12px;border:1px solid #e4dccf;border-radius:12px;background:#fff;min-width:0}'
    + '.ffar legend,.ffar .qh{float:left;width:100%;margin:0 0 4px;padding:0;font:600 16px/1.3 Inter,system-ui,sans-serif}'
    + '.ffar legend+*,.ffar .qh+*{clear:both}'
    + '.ffar .hint{display:block;margin:0 0 6px;font-size:15px;color:#4a4250}'
    + '.ffar .opt{font-weight:500;color:#4a4250}'
    + '.ffar .f{margin-top:10px}.ffar .f:first-child{margin-top:0}'
    + '.ffar .f>label{display:block;margin:0 0 4px;font:600 15px/1.35 Inter,system-ui,sans-serif}'
    + '.ffar input[type=text],.ffar textarea,.ffar select{width:100%;min-height:44px;padding:9px 12px;border:1.5px solid #a59c8c;border-radius:10px;background:#fff;color:#2a1a2c;font:400 16px/1.4 Inter,system-ui,sans-serif}'
    + '.ffar textarea{min-height:72px;resize:vertical}'
    + '.ffar input:focus-visible,.ffar textarea:focus-visible,.ffar select:focus-visible,.ffar button:focus-visible,.ffar a:focus-visible{outline:3px solid #351f38;outline-offset:2px}'
    + '.ffar .pills{display:flex;flex-wrap:wrap;gap:6px;clear:both}'
    + '.ffar .pill{position:relative;display:inline-flex;align-items:center;min-height:44px;padding:6px 14px;border:1.5px solid #a59c8c;border-radius:999px;background:#fff;font:600 15px/1.25 Inter,system-ui,sans-serif;cursor:pointer}'
    + '.ffar .pill input{position:absolute;opacity:0;width:1px;height:1px}'
    + '.ffar .pill:has(input:checked){border-color:#351f38;background:#351f38;color:#fff}'
    + '.ffar .pill:has(input:focus-visible){outline:3px solid #351f38;outline-offset:2px}'
    + '.ffar .pill small{font-weight:400;margin-left:6px;opacity:.85}'
    + '.ffar .row2{display:grid;grid-template-columns:1fr 1fr;gap:10px}@media (max-width:520px){.ffar .row2{grid-template-columns:1fr}}'
    + '.ffar .note{margin:8px 0 0;padding:8px 10px;border-radius:8px;background:#F3EEF4;border-left:4px solid #8a6a8d;font-size:15px}'
    + '.ffar .tick{display:flex;gap:10px;align-items:flex-start;min-height:44px;padding:8px 0;font-size:15px;cursor:pointer}'
    + '.ffar .tick input{flex:none;width:22px;height:22px;margin:0;accent-color:#351f38}'
    + '.ffar .err{display:block;margin-top:4px;font:600 15px/1.4 Inter,system-ui,sans-serif;color:#9B2C2C}'
    + '.ffar .err::before{content:"! "}'
    + '.ffar .has-err{border-color:#9B2C2C;box-shadow:inset 3px 0 0 #9B2C2C}'
    + '.ffar .trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}'
    + '.ffar .acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}'
    + '.ffar .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 16px;border:1.5px solid #351f38;border-radius:999px;background:#fff;color:#351f38;font:600 15px/1.2 Inter,system-ui,sans-serif;text-decoration:none;cursor:pointer}'
    + '.ffar .btn.go{background:#351f38;color:#fff}.ffar .btn.go:hover{background:#4a2d4e}.ffar .btn:not(.go):hover{background:#F7F2F7}'
    + '.ffar .btn[disabled]{opacity:.6;cursor:default}'
    + '.ffar .who{margin:10px 0 0;font-size:15px;color:#4a4250}'
    + '.ffar .msg{margin:10px 0 0;padding:10px 12px;border-radius:10px;font-size:15px;background:#fff;border:1.5px solid #9B2C2C;color:#5e1717}'
    + '.ffar .msg.ok{border-color:#351f38;color:#2a1a2c}'
    + '.ffar dl{margin:0;display:grid;grid-template-columns:max-content 1fr;gap:4px 14px;font-size:15px}.ffar dt{font-weight:600}.ffar dd{margin:0;overflow-wrap:anywhere}'
    + '@media (max-width:420px){.ffar dl{grid-template-columns:1fr}.ffar dd{margin-bottom:6px}}'
    + '.ffar [hidden]{display:none !important}'
    + '@media (forced-colors:active){.ffar .pill:has(input:checked){outline:3px solid Highlight}}';

  function injectCss() {
    if (document.getElementById('ffar-css')) return;
    var st = document.createElement('style'); st.id = 'ffar-css'; st.textContent = CSS;
    document.head.appendChild(st);
  }

  /* ---------- the buttons on a card ---------- */
  function buttons(p, ahn) {
    if (!shown(p)) return '';
    injectCss();
    var n = esc(first(p));
    return '<button type="button" class="ffar-open" data-ffar-ahn="' + esc(ahn) + '" data-ffar-rel="child" title="Tell ' + esc(keeperWord()) + ' about a son or daughter of ' + n + '">+ Add a child</button>'
      + '<button type="button" class="ffar-open" data-ffar-ahn="' + esc(ahn) + '" data-ffar-rel="" title="A parent, grandparent, grandchild or other relative of ' + n + '">+ Add a relative</button>';
  }

  /* ---------- what the page already shows about this person ---------- */
  function context(ahn) {
    var A = anc(), F = fam(), a = +ahn, p = A[a] || {};
    var kids = ((F[a] || {}).k || []).filter(function (k) { return k && k.n; }).map(function (k) { return k.n; });
    var parents = [2 * a, 2 * a + 1].map(function (x) { return A[x]; }).filter(shown).map(function (q) { return q.name; });
    var partner = a > 1 ? A[a ^ 1] : null;
    return { p: p, ahn: a, kids: kids, parents: parents, partner: shown(partner) ? partner.name : '' };
  }

  /* ---------- the card ---------- */
  var dlg, ctx, opener, chain = null, lastAhn = null;

  function radios(name, items, checked) {
    return '<div class="pills">' + items.map(function (it, i) {
      var v = typeof it === 'string' ? it : it[0], l = typeof it === 'string' ? it : it[1];
      return '<label class="pill"><input type="radio" name="' + name + '" value="' + esc(v) + '"' + (v === checked ? ' checked' : '') + ' />' + esc(l) + '</label>';
    }).join('') + '</div>';
  }

  function formHtml(rel, pre) {
    var c = ctx, nm = esc(c.p.name), fn = esc(first(c.p));
    pre = pre || {};
    var kidItems = c.kids.map(function (k) { return [k, k]; });
    kidItems.push(['__other', 'Someone not listed'], ['Not sure', 'Not sure']);
    var parItems = c.parents.map(function (k) { return [k, k]; });
    parItems.push(['Not sure', 'Not sure']);
    var opItems = (c.partner ? [[c.partner, c.partner]] : []).concat([['__other', 'Someone else'], ['Not known', 'Not known'], ['Prefer not to say', 'Prefer not to say']]);
    return ''
      + '<div class="hd"><h2 id="ffar-h" tabindex="-1">Add a relative of ' + nm + '</h2><button type="button" class="x" data-ffar-close>Close</button></div>'
      + '<div class="bd">'
      + (PRACTICE ? '<p class="practice"><b>This is a practice form.</b> Nothing you type leaves this page.</p>'
        : '<p class="lede">' + esc(KEEPER || "The archive's keeper") + ' checks it first. Nothing shows on the site until ' + "it's added" + '.</p>')
      + '<p class="msg" id="ffar-notready" hidden></p>'
      + '<form id="ffar-f" novalidate>'
      + '<fieldset id="ffar-q-rel"><legend>Who you are adding</legend>' + radios('rel', RELS, rel) + '<span class="err" id="ffar-rel-err" hidden></span>'
      + '<div class="f" id="ffar-otherrel-w" hidden><label for="ffar-otherrel">How are they related to ' + fn + '?</label><input type="text" id="ffar-otherrel" maxlength="120" placeholder="Aunt, cousin, great-grandchild" value="' + esc(pre.otherRel || '') + '" /></div>'
      + '<div class="f" id="ffar-via-kid-w" hidden><span class="qh" id="ffar-via-kid-h">Which of ' + fn + "'s children is their parent?</span>" + radios('viakid', kidItems, pre.via ? '__other' : '')
      + '<div class="f" id="ffar-viatext-w" hidden><label for="ffar-viatext">Their parent\'s name</label><input type="text" id="ffar-viatext" maxlength="120" value="' + esc(pre.via || '') + '" /></div></div>'
      + '<div class="f" id="ffar-via-par-w" hidden><span class="qh">Through which parent of ' + fn + '?</span>' + radios('viapar', parItems, '') + '</div>'
      + '<div class="f" id="ffar-op-w" hidden><span class="qh" id="ffar-op-h">Their other parent</span><span class="hint">If you don\'t know, that\'s fine. Choose "Not known".</span>' + radios('op', opItems, '')
      + '<div class="f" id="ffar-optext-w" hidden><label for="ffar-optext">Other parent\'s name</label><input type="text" id="ffar-optext" maxlength="120" /></div></div>'
      + '<div class="f" id="ffar-sp-w" hidden><span class="qh">Do they have the same parents as ' + fn + '?</span><span class="hint">Half brothers and sisters count. If you don\'t know, leave it.</span>'
      + radios('sp', [['Both the same', 'Yes, both the same']].concat(parItems.length === 2 ? parItems.map(function (k) { return ['Only ' + k[0], 'Only ' + k[1] + ' is the same']; }) : [['Only one the same', 'Only one parent is the same']]).concat([['Not sure', 'Not sure']]), '') + '</div>'
      + '<div class="f" id="ffar-tie-w" hidden><label for="ffar-tie">Kind of family tie <span class="opt">(if you like)</span></label><select id="ffar-tie"><option value="">Birth, or not sure</option><option>Adopted</option><option>Step</option><option>Foster</option><option>Raised by</option></select></div>'
      + '</fieldset>'
      + '<fieldset id="ffar-q-who"><legend>About them</legend>'
      + '<div class="f"><label for="ffar-name">Their name</label><span class="hint" id="ffar-name-hint">As much as you know. A first name is fine.</span><input type="text" id="ffar-name" maxlength="120" autocomplete="off" aria-describedby="ffar-name-hint ffar-name-err" /><span class="err" id="ffar-name-err" hidden></span></div>'
      + '<div class="row2"><div class="f"><label for="ffar-other">Other names <span class="opt">(if any)</span></label><input type="text" id="ffar-other" maxlength="120" placeholder="Maiden name, nickname" autocomplete="off" /></div>'
      + '<div class="f"><label for="ffar-born">Born <span class="opt">(year is fine)</span></label><input type="text" id="ffar-born" maxlength="40" placeholder="About 1962" autocomplete="off" /></div></div>'
      + '<div class="f"><span class="qh">Still living</span>' + radios('living', ['Yes', 'No', 'Not sure'], 'Not sure') + '</div>'
      + '<div class="f" id="ffar-died-w" hidden><label for="ffar-died">Died <span class="opt">(year is fine)</span></label><input type="text" id="ffar-died" maxlength="40" autocomplete="off" /></div>'
      + '<div class="f" id="ffar-u18-w"><span class="qh">Under 18 today</span>' + radios('u18', ['Yes', 'No', 'Not sure'], 'Not sure') + '</div>'
      + '<p class="note" id="ffar-privnote"></p>'
      + '</fieldset>'
      + '<fieldset><legend>How do you know? <span class="opt">(if you like)</span></legend>' + radios('how', ['They\'re my family', 'A record shows it', 'Family told me', 'Not sure'], '')
      + '<div class="f"><label for="ffar-note">Anything else ' + esc(KEEPER || 'the keeper') + ' should know <span class="opt">(if you like)</span></label><textarea id="ffar-note" maxlength="2000"></textarea></div></fieldset>'
      + (PRACTICE ? '' : '<fieldset id="ffar-q-me"><legend>About you</legend><span class="hint">So ' + esc(keeperWord()) + ' knows who sent it. Your email or phone is never shown.</span>'
        + '<div class="f"><label for="ffar-me">Your name</label><input type="text" id="ffar-me" maxlength="120" autocomplete="name" aria-describedby="ffar-me-err" /><span class="err" id="ffar-me-err" hidden></span></div>'
        + '<div class="f"><label for="ffar-contact">Your email or phone <span class="opt">(if you like)</span></label><input type="text" id="ffar-contact" maxlength="200" autocomplete="email" /></div>'
        + '<label class="tick"><input type="checkbox" id="ffar-credit" /><span>Show my name as the person who shared this, if it is added</span></label>'
        + '<div class="trap" aria-hidden="true"><label>Leave this empty <input type="text" id="ffar-website" tabindex="-1" autocomplete="off" /></label></div></fieldset>')
      + '<div class="acts"><button type="submit" class="btn go" id="ffar-send">' + esc(sendLabel()) + '</button><button type="button" class="btn" data-ffar-close>Cancel</button></div>'
      + '<p class="msg" id="ffar-fail" role="alert" hidden></p>'
      + '</form></div>';
  }

  function c_partnerPill() { var i = ctx.partner && [].filter.call(dlg.querySelectorAll('input[name="op"]'), function (x) { return x.value === ctx.partner; })[0]; return i ? i.closest('.pill') : null; }
  function $(id) { return dlg.querySelector('#' + id); }
  function val(name) { var r = dlg.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function txt(id) { var e = $(id); return e ? e.value.trim() : ''; }

  function sync() {
    var rel = val('rel'), liv = val('living'), fn = first(ctx.p);
    $('ffar-otherrel-w').hidden = rel !== 'other';
    $('ffar-via-kid-w').hidden = rel !== 'grandchild';
    $('ffar-viatext-w').hidden = !(rel === 'grandchild' && val('viakid') === '__other');
    $('ffar-via-par-w').hidden = !(rel === 'grandparent' && ctx.parents.length);
    $('ffar-op-w').hidden = !(rel === 'child' || rel === 'grandchild');
    $('ffar-op-h').textContent = rel === 'grandchild' ? "Their other parent (besides " + (val('viakid') && val('viakid') !== '__other' && val('viakid') !== 'Not sure' ? val('viakid') : fn + "'s child") + ')' : 'Their other parent (besides ' + fn + ')';
    // the card person's partner is only offered for their own child, never for a grandchild
    var pp = c_partnerPill(); if (pp) { pp.hidden = rel !== 'child'; if (pp.hidden) pp.querySelector('input').checked = false; }
    $('ffar-optext-w').hidden = val('op') !== '__other' || $('ffar-op-w').hidden;
    $('ffar-tie-w').hidden = !(rel === 'child' || rel === 'parent');
    $('ffar-sp-w').hidden = rel !== 'sibling';
    $('ffar-died-w').hidden = liv !== 'No';
    $('ffar-u18-w').hidden = liv === 'No';
    var u = val('u18');
    var note = liv === 'No' ? 'Once ' + (KEEPER ? KEEPER + ' adds' : "it's added") + ', people who have died can be shown like the rest of the tree.'
      : (u === 'Yes' || u === 'Not sure') && liv !== 'No'
        ? 'Children stay private. Their parent and the keeper choose which family can see them.'
        : 'Living people stay hidden. They are shown only if they say yes, or if they ask ' + (KEEPER || 'the keeper') + ' to record their yes for them.';
    $('ffar-privnote').textContent = note;
    var h = dlg.querySelector('#ffar-h');
    h.textContent = rel ? 'Add ' + (RELWORD[rel] || 'a relative') + ' of ' + ctx.p.name : 'Add a relative of ' + ctx.p.name;
  }

  function open(ahn, rel, pre) {
    var c = context(ahn); if (!shown(c.p)) return;
    injectCss(); ctx = c;
    if (!dlg) {
      dlg = document.createElement('dialog'); dlg.className = 'ffar'; dlg.setAttribute('aria-labelledby', 'ffar-h');
      document.body.appendChild(dlg);
      dlg.addEventListener('click', function (e) {
        if (e.target.closest('[data-ffar-close]')) { close(); return; }   // no close on a tap outside: nobody loses what they typed
        var again = e.target.closest('[data-ffar-again]');
        if (again) { var g = JSON.parse(again.getAttribute('data-ffar-again')); open(ctx.ahn, g.rel, g.pre); }
      });
      dlg.addEventListener('change', function () { if (dlg.querySelector('#ffar-f')) sync(); });
      dlg.addEventListener('submit', function (e) { e.preventDefault(); send(); });
      dlg.addEventListener('close', function () { if (opener && document.contains(opener)) opener.focus(); });
    }
    var keep = !pre && lastAhn === c.ahn && dlg.querySelector('#ffar-f');   // reopened for the same person: what they typed is still there
    if (keep) { if (rel) { var rr = dlg.querySelector('input[name="rel"][value="' + rel + '"]'); if (rr) rr.checked = true; } }
    else {
      chain = pre || null;
      dlg.innerHTML = formHtml(rel || '', pre);
      if (pre && pre.via) {
        var r = [].filter.call(dlg.querySelectorAll('input[name="viakid"]'), function (x) { return x.value === pre.via; })[0]
          || dlg.querySelector('input[name="viakid"][value="__other"]');
        if (r) { r.checked = true; if (r.value !== '__other') $('ffar-viatext').value = ''; }
      }
    }
    lastAhn = c.ahn;
    sync();
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    dlg.scrollTop = 0;
    $('ffar-h').focus();
    if (!PRACTICE) checkReady();
  }
  function close() { if (dlg && dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }

  /* Is the family's script new enough to take a relative? Asked once per visit. */
  function checkReady() {
    if (ready !== null) { showReady(); return; }
    fetch(ENDPOINT, { method: 'GET' }).then(function (r) { return r.json(); })
      .then(function (j) { ready = !!(j && j.ok && +j.version >= NEEDS_VERSION); showReady(); })
      .catch(function () { ready = false; showReady(); });
  }
  function showReady() {
    if (!dlg || !$('ffar-notready')) return;
    var m = $('ffar-notready'), b = $('ffar-send');
    if (ready === false) {
      m.hidden = false; m.classList.add('ok');
      m.textContent = 'Sending from this page isn\'t switched on yet. Fill it in and press the button: your email opens with everything written out, ready to send to ' + EMAIL + '.';
      b.textContent = 'Email it to ' + (KEEPER || 'the keeper');
    } else { m.hidden = true; b.textContent = sendLabel(); }
  }

  /* ---------- check and send ---------- */
  function setErr(id, fsId, msg) {
    var e = $(id); if (!e) return;
    e.hidden = !msg; e.textContent = msg || '';
    var fs = $(fsId); if (fs) fs.classList.toggle('has-err', !!msg);
  }
  function collect() {
    var rel = val('rel'), via = '';
    if (rel === 'grandchild') via = val('viakid') === '__other' ? txt('ffar-viatext') : val('viakid');
    if (rel === 'grandparent') via = val('viapar');
    var op = val('op'); if (op === '__other') op = txt('ffar-optext');
    if (!(rel === 'child' || rel === 'grandchild')) op = '';
    var liv = val('living') || 'Not sure';
    return {
      kind: 'person', ref: Math.random().toString(36).slice(2, 8),
      linkedRef: chain && chain.ref || '',
      fromPid: ctx.p.pid || '', fromName: ctx.p.name || '',
      relation: rel, relationOther: rel === 'other' ? txt('ffar-otherrel') : '',
      via: via, otherParent: op, tie: rel === 'child' || rel === 'parent' ? txt('ffar-tie') : '',
      personName: txt('ffar-name'), otherNames: txt('ffar-other'), born: txt('ffar-born'),
      living: liv, died: liv === 'No' ? txt('ffar-died') : '',
      under18: liv === 'No' ? 'No' : (val('u18') || 'Not sure'),
      sharedParents: rel === 'sibling' ? (val('sp') || 'Not sure') : '',
      how: val('how'), note: [txt('ffar-note'), rel === 'sibling' ? '[Same parents as ' + (ctx.p.name || '') + ': ' + (val('sp') || 'Not sure') + ']' : ''].filter(Boolean).join('\n'),
      share: window.FFShare && FFShare.on ? (FFShare.keys || []).join(',') : '',
      page: location.pathname.split('/').pop() || 'index.html',
      name: PRACTICE ? '' : txt('ffar-me'), contact: PRACTICE ? '' : txt('ffar-contact'),
      credit: !PRACTICE && !!($('ffar-credit') || {}).checked,
      website: PRACTICE ? '' : txt('ffar-website')
    };
  }
  function summary(d) {
    var relw = d.relation === 'other' ? (d.relationOther || 'relative') : (RELS.filter(function (r) { return r[0] === d.relation; })[0] || [])[1] || '';
    var rows = [['Adding', relw + ' of ' + d.fromName], ['Name', d.personName]];
    if (d.otherNames) rows.push(['Other names', d.otherNames]);
    if (d.via) rows.push([d.relation === 'grandparent' ? 'Through' : 'Their parent', d.via]);
    if (d.otherParent) rows.push(['Other parent', d.otherParent]);
    if (d.tie) rows.push(['Family tie', d.tie]);
    if (d.sharedParents) rows.push(['Same parents as ' + d.fromName, d.sharedParents]);
    if (d.born) rows.push(['Born', d.born]);
    rows.push(['Living', d.living]);
    if (d.died) rows.push(['Died', d.died]);
    if (d.living !== 'No') rows.push(['Under 18', d.under18]);
    if (d.how) rows.push(['How I know', d.how]);
    if (d.note) rows.push(['Note', d.note]);
    return rows;
  }
  // Where they live, asked once before anything goes to the family's script without signing in (31 Dec 2026). Resolves true only when it may go.
  function mayGo() {
    return (window.FFCountry ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = '/ff-country.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }))
      .then(function () { return window.FFCountry.check(); });
  }
  function send() {
    var d = collect(), bad = [];
    setErr('ffar-rel-err', 'ffar-q-rel', d.relation ? '' : 'Choose who you are adding.');
    if (!d.relation) bad.push(dlg.querySelector('input[name="rel"]'));
    setErr('ffar-name-err', 'ffar-q-who', d.personName ? '' : 'Write their name, even just a first name.');
    if (!d.personName) bad.push($('ffar-name'));
    if (!PRACTICE && ready !== false) {
      setErr('ffar-me-err', 'ffar-q-me', d.name ? '' : 'Write your name, so ' + keeperWord() + ' knows who sent it.');
      if (!d.name) bad.push($('ffar-me'));
    }
    if (bad.length) { bad[0].focus(); return; }
    if (PRACTICE) { done(d, 'practice'); return; }
    var b = $('ffar-send'), f = $('ffar-fail'); b.disabled = true; f.hidden = true;
    mayGo().then(function (yes) {
      b.disabled = false; if (!yes) return;
      if (ready === false) { mailIt(d); return; }
      post(d);
    }, function () { b.disabled = false; f.hidden = false; f.textContent = 'That didn\'t go through (no connection?). Nothing was sent. Please try again.'; });
  }
  function post(d) {
    var b = $('ffar-send'); b.disabled = true; b.textContent = 'Sending…';
    fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.ok) { done(d, 'sent'); return; }
        var e = j && j.error;
        if (e === 'type' || e === 'file') { ready = false; showReady(); b.disabled = false; return; }   // an older script: nothing was saved
        fail(e === 'sender' || e === 'busy' ? 'Lots has been sent today, so this page is resting until tomorrow. Nothing was lost: you can email it instead.' : 'That didn\'t go through. Nothing was saved. You can try again, or email it instead.', d);
      })
      .catch(function () { fail('That didn\'t go through (no connection?). Nothing was saved. You can try again, or email it instead.', d); });
  }
  function mailBody(d) {
    return summary(d).map(function (r) { return r[0] + ': ' + r[1]; }).join('\n')
      + (d.share ? '\nShared link: ' + d.share : '') + '\n\nFrom: ' + (d.name || '') + (d.contact ? ' (' + d.contact + ')' : '')
      + '\nShow my name as the person who shared this: ' + (d.credit ? 'yes' : 'no');
  }
  function mailHref(d) {
    return 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Family tree: adding ' + d.personName) + '&body=' + encodeURIComponent(mailBody(d));
  }
  function mailIt(d) { location.href = mailHref(d); done(d, 'mailed'); }
  function fail(msg, d) {
    var b = $('ffar-send'), f = $('ffar-fail');
    b.disabled = false; b.textContent = sendLabel();
    f.hidden = false; f.innerHTML = esc(msg) + ' <a href="' + esc(mailHref(d)) + '" style="font-weight:600;color:inherit">Email it to ' + esc(KEEPER || 'the keeper') + '</a>';
  }

  function done(d, how) {
    var head = how === 'practice' ? 'Practice finished' : how === 'mailed' ? 'Your email is ready to send' : 'Sent to ' + (KEEPER || 'the keeper');
    var lede = how === 'practice' ? '<b>Nothing was sent or saved.</b> In a real archive this goes to the keeper, and nothing shows until they add it.'
      : how === 'mailed' ? 'Your email app opened with everything written out. Press send there. Nothing shows on the site until ' + esc(keeperWord()) + ' adds it.'
      : 'Thank you. ' + esc(KEEPER || "The archive's keeper") + ' checks it first. Nothing shows on the site until ' + "it's added" + '.';
    var acts = [];
    var who = esc(d.personName.split(' ')[0] || d.personName);
    if (d.relation === 'child') acts.push({ l: 'Add ' + who + "'s children", rel: 'grandchild', pre: { via: d.personName, ref: d.ref } });
    if (d.relation === 'grandchild') acts.push({ l: 'Add ' + who + "'s children", rel: 'other', pre: { otherRel: d.personName + "'s child (" + ctx.p.name + "'s great-grandchild)", ref: d.ref } });
    acts.push({ l: 'Add another ' + (d.relation === 'other' ? 'relative' : (RELS.filter(function (r) { return r[0] === d.relation; })[0] || ['', 'relative'])[1].toLowerCase()) + ' of ' + esc(first(ctx.p)), rel: d.relation, pre: d.relation === 'grandchild' && d.via ? { via: d.via, ref: d.linkedRef } : null });
    dlg.innerHTML = '<div class="hd"><h2 id="ffar-h" tabindex="-1">' + esc(head) + '</h2><button type="button" class="x" data-ffar-close>Close</button></div>'
      + '<div class="bd"><p class="lede">' + lede + '</p>'
      + '<div class="q"><dl>' + summary(d).map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl></div>'
      + '<div class="acts">' + acts.map(function (a, i) { return '<button type="button" class="btn' + (i === 0 ? ' go' : '') + '" data-ffar-again="' + esc(JSON.stringify({ rel: a.rel, pre: a.pre })) + '">' + a.l + '</button>'; }).join('')
      + '<button type="button" class="btn" data-ffar-close>Done</button></div></div>';
    $('ffar-h').focus();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ffar-open'); if (!b) return;
    opener = b; open(b.getAttribute('data-ffar-ahn'), b.getAttribute('data-ffar-rel') || '');
  });

  window.FFAddRel = { buttons: buttons, open: open, practice: PRACTICE };
})();
