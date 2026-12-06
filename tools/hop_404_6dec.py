"""The brand site's 404 frog hops, the same hop as the family sites' 404 pages (founder, 6 Dec 2026, 3:54 am:
"i want the frog to hop on all the 404 pages"). Same drawing; the frog, its shadow and the branch move together;
everything holds still for visitors who ask for reduced motion. Refuses a second run.
    python3 -I tools/hop_404_6dec.py
"""
import re, sys
p = '404.html'
s = open(p, encoding='utf-8').read()
if '@keyframes hop' in s:
    sys.exit('Already run.')
CSS_OLD = '  svg { width: min(220px, 60vw); height: auto; display: block; }\n'
CSS_NEW = CSS_OLD + """  svg { overflow: visible; }
  /* The frog hops on its branch: a crouch, a jump, a landing, then a rest (same hop as the family sites' 404 pages) */
  .frog { transform-box: fill-box; transform-origin: 50% 100%; animation: hop 2.6s ease-in-out infinite; }
  .shadow { transform-box: fill-box; transform-origin: 50% 50%; animation: shadow 2.6s ease-in-out infinite; }
  .branch { transform-box: fill-box; transform-origin: 50% 50%; animation: bounce 2.6s ease-in-out infinite; }
  @keyframes hop {
    0%, 52%, 100% { transform: translateY(0) scale(1, 1); }
    8%  { transform: translateY(0) scale(1.08, .9); }
    22% { transform: translateY(-34px) scale(.96, 1.06); }
    36% { transform: translateY(0) scale(1.1, .88); }
    44% { transform: translateY(0) scale(1, 1); }
  }
  @keyframes shadow { 0%, 8%, 36%, 100% { transform: scale(1); opacity: .35; } 22% { transform: scale(.6); opacity: .15; } }
  @keyframes bounce { 0%, 34%, 52%, 100% { transform: translateY(0); } 38% { transform: translateY(3px); } 44% { transform: translateY(-1px); } }
  @media (prefers-reduced-motion: reduce) { .frog, .shadow, .branch { animation: none; } }
"""
assert s.count(CSS_OLD) == 1
s = s.replace(CSS_OLD, CSS_NEW)
a = s.index('<svg viewBox="0 0 200 130" role="img" aria-label="A frog sitting on a branch">')
b = s.index('</svg>', a) + len('</svg>')
SVG = """<svg viewBox="0 0 200 150" role="img" aria-label="A frog hopping on a branch">
  <ellipse class="shadow" cx="100" cy="117" rx="26" ry="4" fill="#1a0f1c" opacity=".35"/>
  <g class="branch">
    <path d="M10 122 C60 110 130 114 190 122" fill="none" stroke="#8a6a8d" stroke-width="10" stroke-linecap="round"/>
    <path d="M190 122 q22 -12 32 4 q-20 14 -32 -4z" fill="#cad942" transform="translate(-26 -4)"/>
  </g>
  <g class="frog"><g transform="translate(100 116) scale(1.3) translate(-32 -62)">
    <ellipse cx="32" cy="40" rx="24" ry="17" fill="#d9982b"/>
    <circle cx="19" cy="22" r="9" fill="#d9982b"/><circle cx="45" cy="22" r="9" fill="#d9982b"/>
    <circle cx="19" cy="21" r="4" fill="#f1e7cf"/><circle cx="45" cy="21" r="4" fill="#f1e7cf"/>
    <circle cx="19" cy="21" r="2" fill="#2a1a2c"/><circle cx="45" cy="21" r="2" fill="#2a1a2c"/>
    <path d="M21 43 Q32 51 43 43" fill="none" stroke="#2a1a2c" stroke-width="2" stroke-linecap="round"/>
    <ellipse cx="17" cy="58" rx="8" ry="4" fill="#b97f21"/><ellipse cx="47" cy="58" rx="8" ry="4" fill="#b97f21"/>
  </g></g>
</svg>"""
s = s[:a] + SVG + s[b:]
open(p, 'w', encoding='utf-8').write(s)
print('404.html: frog hops')
