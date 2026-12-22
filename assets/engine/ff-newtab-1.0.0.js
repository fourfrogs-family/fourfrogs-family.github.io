/* ff-newtab 1.0.0 (Founder QC 21 Dec 2026, item 10, P1): Four Frogs stays open when a visitor follows a link to another site.
   Every link to another web site (http/https, another host) opens in a new tab with rel="noopener noreferrer", and says so:
   a small visible arrow after the words, and "(opens in a new tab)" for screen readers. Links inside Four Frogs are left alone.
   Links added later (viewers, captions, Source panels, menus) are handled as they appear.
   A link that must replace the page (a sign-in or payment hand-off) carries data-ff-same-tab and is left as it is.
   Checkout and payment pages (Stripe, PayPal) always stay in the same tab, as checkout pages normally do, so no tab is lost mid-payment (C1, 22 Dec).
   Only HTML <a> links are touched, never an SVG <image>, <use> or <link> whose href changes (06 L-nt-a).
   One file for every site: load it once per page, after the page's own scripts or with defer:
     <script src="/assets/engine/ff-newtab-1.0.0.js" defer></script>
   Regression check: tools/newtab_check.js (brand repo). */
(function () {
  'use strict';
  if (window.FFNewTab) return;
  var HOSTS = [location.host];
  var PAY = /(^|\.)(stripe\.com|paypal\.com|paypal\.me)$/i;   // checkout and payment hosts: same tab
  function external(a) {
    var h = a.getAttribute('href');
    if (!h || h.charAt(0) === '#' || a.hasAttribute('data-ff-same-tab') || a.hasAttribute('download')) return false;
    var u; try { u = new URL(h, location.href); } catch (e) { return false; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return HOSTS.indexOf(u.host) < 0 && !PAY.test(u.hostname);
  }
  var css = '.ff-nt-i{display:inline-block;margin-left:.2em;font-size:.85em;line-height:1;text-decoration:none;vertical-align:baseline}' +
    '.ff-nt-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}';
  function style() {
    if (document.getElementById('ff-nt-css') || !document.head) return;
    var s = document.createElement('style'); s.id = 'ff-nt-css'; s.textContent = css; document.head.appendChild(s);
  }
  function mark(a) {
    if (!a || a.tagName !== 'A' || a.namespaceURI !== 'http://www.w3.org/1999/xhtml' || !external(a)) return;
    if (a.getAttribute('target') !== '_blank') a.setAttribute('target', '_blank');
    var rel = (a.getAttribute('rel') || '').split(/\s+/).filter(Boolean);
    ['noopener', 'noreferrer'].forEach(function (r) { if (rel.indexOf(r) < 0) rel.push(r); });
    a.setAttribute('rel', rel.join(' '));
    if (a.querySelector('.ff-nt-sr') || /new (tab|window)/i.test(a.getAttribute('aria-label') || '') || /new (tab|window)/i.test(a.textContent || '')) return;
    if (a.hasAttribute('aria-label')) { a.setAttribute('aria-label', a.getAttribute('aria-label') + ' (opens in a new tab)'); return; }
    var words = (a.textContent || '').trim().length > 0 && !a.querySelector('img,svg');
    if (words) { var i = document.createElement('span'); i.className = 'ff-nt-i'; i.setAttribute('aria-hidden', 'true'); i.textContent = '\u2197'; a.appendChild(i); }
    var sr = document.createElement('span'); sr.className = 'ff-nt-sr'; sr.textContent = ' (opens in a new tab)'; a.appendChild(sr);
  }
  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.tagName === 'A') mark(root);
    root.querySelectorAll('a[href]').forEach(mark);
  }
  function start() {
    style(); scan(document.body);
    if (window.MutationObserver) new MutationObserver(function (list) {
      list.forEach(function (m) {
        if (m.type === 'attributes') { mark(m.target); return; }
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1) scan(n); });
      });
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
  }
  // A link clicked before the scan reached it still opens in a new tab.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a || !external(a)) return; mark(a);
  }, true);
  window.FFNewTab = { scan: scan, external: external };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
