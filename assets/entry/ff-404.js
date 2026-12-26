/* 404 helper (C1 brief 15 Dec 2026): a card address typed in another case, or with extra slashes, still opens.
   Only the card and family routes are matched; anything else stays on the friendly 404 page. */
(function () {
  var p = location.pathname.toLowerCase().replace(/\/+$/, '').replace(/\/index\.html$/, '');
  if (/^\/(hiam|georgeson|clint|berg|rosenow|harris|ledford|gibson|lunsford|hiam-berg|georgeson-rosenow|harris-lunsford|ledford-gibson)$/.test(p)) location.replace(p + '/' + location.hash);
})();
