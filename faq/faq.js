/* Support Center: search, Larger text, Print, and the Ask page's email link. Nothing is sent anywhere:
   search runs on the page, and "Open email draft" opens a draft in the visitor's own email app. */
(function () {
  var html = document.documentElement;
  var lt = document.querySelector('.lt-btn');
  if (lt) {
    lt.hidden = false;
    lt.addEventListener('click', function () {
      var on = !html.classList.contains('lt');
      html.classList.toggle('lt', on); lt.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  var pr = document.querySelector('.print');
  if (pr) { pr.hidden = false; pr.addEventListener('click', function () { window.print(); }); }

  var form = document.querySelector('.search'), data = document.getElementById('faq-index');
  if (form && data) {
    var idx = JSON.parse(data.textContent), input = form.querySelector('input');
    var res = document.getElementById('results'), browse = document.getElementById('browse');
    var list = res.querySelector('ul'), count = res.querySelector('.count');
    form.hidden = false;
    function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'"); }
    idx.forEach(function (x) { x.n = norm(x.t + ' ' + x.k); });
    function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    var t;
    // FQC-059: ordinary wording. Small words are skipped, simple endings are trimmed ("died" finds "dies"),
    // and a few everyday phrasings share one root. If no question has every word, the closest ones are shown.
    var STOP = ' a an and are as at be but by can do does for from has have how i if in is it just me my of on or our so some someone something that the their them there they this to was we what when where which who why will with you your ';
    var SAME = { died: 'die', dying: 'die', dead: 'die', death: 'die', deaths: 'die', passed: 'die', passing: 'die', funeral: 'die', obituary: 'die', obituaries: 'die',
      pics: 'photo', pictures: 'photo', picture: 'photo', photograph: 'photo', photographs: 'photo', snapshots: 'photo',
      grandma: 'grand', grandmother: 'grand', grandpa: 'grand', grandfather: 'grand', grandparents: 'grand', grandparent: 'grand',
      login: 'sign', signin: 'sign', password: 'sign', cost: 'price', costs: 'price', pay: 'price', paying: 'price', money: 'price' };
    function root(w) {
      if (SAME[w]) return SAME[w];
      if (w.length > 5 && /ing$/.test(w)) return w.slice(0, -3);
      if (w.length > 4 && /ied$/.test(w)) return w.slice(0, -2);
      if (w.length > 4 && /ed$/.test(w)) return w.slice(0, -2);
      if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);   // 'photos' finds 'photo' and 'photographs'
      return w;
    }
    function hay(x) { return x.r || (x.r = ' ' + x.n.split(/[^a-z0-9']+/).map(root).join(' ') + ' ' + x.n); }
    function has(x, w) { return hay(x).indexOf(w) >= 0; }
    var params = new URLSearchParams(location.search);
    function run() {
      var raw = input.value.trim(), q = norm(raw);
      try { var u = new URL(location.href); if (raw) u.searchParams.set('q', raw); else u.searchParams.delete('q'); history.replaceState(history.state, '', u); } catch (e) {}
      if (!q) { res.hidden = true; browse.hidden = false; return; }
      var all = q.split(/[^a-z0-9']+/).filter(Boolean);
      var words = all.filter(function (w) { return STOP.indexOf(' ' + w + ' ') < 0; });
      if (!words.length) words = all;
      words = words.map(root);
      var hits = idx.filter(function (x) { return words.every(function (w) { return has(x, w); }); });
      var near = false;
      if (!hits.length && words.length > 1) {
        hits = idx.map(function (x) { return { x: x, n: words.filter(function (w) { return has(x, w); }).length }; })
          .filter(function (h) { return h.n; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8).map(function (h) { return h.x; });
        near = hits.length > 0;
      }
      if (!near) hits.sort(function (a, b) { return has({ n: norm(b.t) }, words[0]) - has({ n: norm(a.t) }, words[0]); });
      list.innerHTML = hits.map(function (x) { return '<li><a class="card" href="' + x.u + '"><h3>' + esc(x.t) + '</h3><span>' + esc(x.s) + '</span></a></li>'; }).join('');
      count.textContent = near ? (hits.length === 1 ? '1 question might help.' : hits.length + ' questions might help.') :
        hits.length ? (hits.length === 1 ? '1 question matches.' : hits.length + ' questions match.') : 'No questions match. Try another word, browse the topics, or send us a question.';
      res.hidden = false; browse.hidden = true;
    }
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    // FQC-059: coming back (Back, or from Send us a question) shows the same search again
    if (params.get('q') && !input.value) input.value = params.get('q');
    if (input.value.trim()) run();
    window.addEventListener('pageshow', function (e) { if (e.persisted && input.value.trim()) run(); });
  }

  var ask = document.getElementById('ask');
  if (ask) {
    ask.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (id) { return (document.getElementById(id).value || '').trim(); };
      var body = v('ask-msg') + '\n\n' + (v('ask-name') ? 'Name: ' + v('ask-name') + '\n' : '') + (v('ask-email') ? 'Reply to: ' + v('ask-email') + '\n' : '');
      location.href = 'mailto:ribbit@fourfrogs.family?subject=' + encodeURIComponent('Question: ' + v('ask-topic')) + '&body=' + encodeURIComponent(body);
    });
  }
})();
