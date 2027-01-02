/* Help: search, Print, and the Ask us page's email link. Nothing is sent anywhere:
   search runs on the page, and "Write an email" opens a draft in the visitor's own email app. */
(function () {
  var pr = document.querySelector('.print');
  if (pr) { pr.hidden = false; pr.addEventListener('click', function () { window.print(); }); }

  var form = document.querySelector('.search'), data = document.getElementById('faq-index');
  if (form && data) {
    var idx = JSON.parse(data.textContent), input = form.querySelector('input'), t;
    var res = document.getElementById('results'), list = res.querySelector('ul'), count = res.querySelector('.count'), head = document.getElementById('res-h');
    form.hidden = false;
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019']/g, ''); }
    function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    // Ordinary wording (FQC-059): small words are skipped, simple endings are trimmed, and everyday phrasings share one root.
    var STOP = ' a an and are as at be but by can cant cannot do does dont for from has have how i if im in is it its just me my of on or our so some someone something that the their them there they this to was we what when where which who why will with you your ';
    var SAME = { died: 'die', dying: 'die', dead: 'die', death: 'die', passed: 'die', passing: 'die', funeral: 'die', obituary: 'die', obituaries: 'die',
      pics: 'photo', pic: 'photo', picture: 'photo', pictures: 'photo', photograph: 'photo', photographs: 'photo', snapshots: 'photo', image: 'photo', images: 'photo',
      grandma: 'grand', grandmother: 'grand', grandpa: 'grand', grandfather: 'grand', grandparents: 'grand', grandparent: 'grand', nana: 'grand',
      mum: 'mom', mother: 'mom', login: 'sign', signin: 'sign', log: 'sign', cost: 'price', costs: 'price', pay: 'payment', paid: 'payment', paying: 'payment', payments: 'payment',
      delete: 'remove', removed: 'remove', erase: 'remove', cancelled: 'cancel', canceled: 'cancel', recipes: 'recipe', stories: 'story', memories: 'memory', families: 'family' };
    function root(w) {
      if (SAME.hasOwnProperty(w)) return SAME[w];
      if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
      if (w.length > 4 && /ied$/.test(w)) return w.slice(0, -2);
      if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
      if (w.length > 3 && /[^s]s$/.test(w)) return w.slice(0, -1);
      return w;
    }
    function split(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean); }
    function keep(ws) { var k = ws.filter(function (w) { return STOP.indexOf(' ' + w + ' ') < 0; }); return k.map(root); }
    // Whole words, or the start of one while it is still being typed; never letters inside a word ("AI" is not in "explain").
    function inside(ws, w) { return ws.some(function (x) { return x === w || w.length > 2 && x.indexOf(w) === 0; }); }
    var seen = {};
    idx.forEach(function (x) {
      x.o = (x.o || []).map(function (p) { return keep(split(p)); });
      x.t1 = keep(split(x.t)); x.o1 = [].concat.apply([], x.o); x.k1 = split(x.p + ' ' + x.k).map(root);
      x.t1.concat(x.o1, x.k1).forEach(function (w) { seen[w] = (seen[w] || 0) + 1; });
    });
    var vocab = Object.keys(seen);
    function oneOff(a, b) {   // one letter wrong, missing, added or swapped
      if (Math.abs(a.length - b.length) > 1) return false;
      var i = 0; while (i < a.length && a[i] === b[i]) i++;
      return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) ||
        a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    }
    function spell(w) {
      if (w.length < 4 || inside(vocab, w)) return w;
      return vocab.filter(function (v) { return v.length > 3 && oneOff(w, v); }).sort(function (a, b) { return seen[b] - seen[a]; })[0] || w;
    }
    function find(raw) {
      var words = keep(split(raw)).map(spell).filter(function (w, i, a) { return a.indexOf(w) === i; });
      if (!words.length) return { hits: [] };
      var all = [], some = [];
      idx.forEach(function (x) {
        var score = 0, n = 0, strong = 0, named = words.every(function (w) { return inside(x.t1, w); });
        // a phrase people use for this answer, word for word, comes first
        x.o.forEach(function (p) { if (p.length === words.length && words.every(function (w) { return inside(p, w); })) score = 40; });
        words.forEach(function (w) {
          var s = inside(x.t1, w) ? 8 : inside(x.o1, w) ? 6 : inside(x.k1, w) ? 1 : 0;
          if (s) n++; if (s > 1) strong++; score += s;
        });
        var h = { x: x, s: score, strong: strong, named: named };
        if (n === words.length) all.push(h); else if (strong && strong * 2 >= words.length) some.push(h);
      });
      var by = function (a, b) { return b.s - a.s; };
      if (all.length) {
        all.sort(by);
        // answers that only mention the words are left out once a real match exists; one with the words in its own title never is (06 F-hs-a)
        if (all[0].strong) all = all.filter(function (h) { return h.named || h.strong && h.s > all[0].s * .3; });
        return { near: !all[0].strong, hits: all.slice(0, 8).map(function (h) { return h.x; }) };
      }
      return { near: true, hits: some.sort(by).slice(0, 4).map(function (h) { return h.x; }) };
    }
    function run() {
      clearTimeout(t);
      var raw = input.value.trim();
      try { var u = new URL(location.href); if (raw) u.searchParams.set('q', raw); else u.searchParams.delete('q'); history.replaceState(history.state, '', u); } catch (e) {}
      res.hidden = !raw; if (!raw) { list.innerHTML = count.textContent = ''; return; }
      var r = find(raw), n = r.hits.length;
      list.innerHTML = r.hits.map(function (x) { return '<li><a class="card" href="' + x.u + '"><h3>' + esc(x.t) + '</h3><span>' + esc(x.s) + '</span></a></li>'; }).join('');
      head.textContent = n ? r.near ? 'Closest answers' : 'Matching answers' : 'No answer yet';
      count.innerHTML = n && !r.near ? n === 1 ? '1 answer.' : n + ' answers.' :
        'We couldn\u2019t find \u201c' + esc(raw) + '\u201d. ' + (n ? 'These might help, or ' : 'Try another word, <a href="#topics">browse all topics</a>, or ') + '<a href="/faq/ask/">ask us</a>.';
    }
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 200); });
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); if (!res.hidden) head.focus(); });
    res.querySelector('.clear').addEventListener('click', function () { input.value = ''; run(); input.focus(); });
    // FQC-059: coming back (Back, or from Ask us) shows the same search again
    var was = new URLSearchParams(location.search).get('q');
    if (was && !input.value) input.value = was;
    if (input.value.trim()) run();
    window.addEventListener('pageshow', function (e) { if (e.persisted && input.value.trim()) run(); });
  }

  var ask = document.getElementById('ask');
  if (ask) {
    var msg = document.getElementById('ask-msg'), err = document.getElementById('ask-err'), box = document.getElementById('ask-about');
    var mail = ask.getAttribute('action').slice(7), names = JSON.parse(document.getElementById('ask-names').textContent);
    var key = new URLSearchParams(location.search).get('about'), title = key && names.hasOwnProperty(key) ? names[key] : '';
    if (title) {   // only ever one of our own answer titles, never words from the address
      box.querySelector('b').textContent = title; box.hidden = false;
      box.querySelector('button').addEventListener('click', function () {
        title = ''; box.hidden = true; msg.focus();
        try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
      });
    }
    ask.addEventListener('submit', function (e) {
      e.preventDefault();
      var words = msg.value.trim();
      err.hidden = !!words; if (words) msg.removeAttribute('aria-invalid'); else { msg.setAttribute('aria-invalid', 'true'); msg.focus(); return; }
      location.href = 'mailto:' + mail + '?subject=' + encodeURIComponent(title ? 'Correction: ' + title : 'A question for Four Frogs Family') + '&body=' + encodeURIComponent(words);
    });
    var copy = ask.querySelector('.copy'), said = ask.querySelector('.copied');
    if (navigator.clipboard) {
      copy.hidden = false;
      copy.addEventListener('click', function () {
        navigator.clipboard.writeText(mail).then(function () { said.textContent = 'Copied.'; }, function () { said.textContent = 'That didn\u2019t copy. You can select the address instead.'; });
      });
    }
  }
})();
