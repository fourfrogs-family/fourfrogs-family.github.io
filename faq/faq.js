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
    function run() {
      var q = norm(input.value.trim());
      if (!q) { res.hidden = true; browse.hidden = false; return; }
      var words = q.split(/\s+/).map(function (w) { return w.length > 3 ? w.replace(/s$/, '') : w; });   // 'photos' finds 'photo' and 'photographs'
      var hits = idx.filter(function (x) { return words.every(function (w) { return x.n.indexOf(w) >= 0; }); });
      hits.sort(function (a, b) { return (norm(b.t).indexOf(words[0]) >= 0) - (norm(a.t).indexOf(words[0]) >= 0); });
      list.innerHTML = hits.map(function (x) { return '<li><a class="card" href="' + x.u + '"><h3>' + esc(x.t) + '</h3><span>' + esc(x.s) + '</span></a></li>'; }).join('');
      count.textContent = hits.length ? (hits.length === 1 ? '1 question matches.' : hits.length + ' questions match.') : 'No questions match. Try another word, browse the topics, or send us a question.';
      res.hidden = false; browse.hidden = true;
    }
    input.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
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
