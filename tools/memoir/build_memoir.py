#!/usr/bin/env python3
"""Living Memoir build: Halley's life on the Four Frogs StoryMap/Timeline engine (founder, 6 Dec 2026, 6:12 pm and her picks
at about 6:40 pm: whole life + roots, Four Frogs engine, no living person named, unlisted page on fourfrogs.family).

Starts from the example archive's storymap.html (the shared engine), swaps in life.json, fixes the seven spots that assume
four family branches, turns family-site wording into life wording, then applies the same option B layout tools the live
Georgeson-Hiam StoryMap uses. Every target is asserted. Output: out/index.html (a draft; nothing is published here).

  python3 -I build_memoir.py ENGINE_storymap.html GEORGESON_TOOLS_DIR
"""
import json, os, re, subprocess, sys

ENGINE, TOOLS = sys.argv[1], sys.argv[2]
os.makedirs('out', exist_ok=True)
subprocess.run([sys.executable, '-I', 'swap.py', ENGINE, 'out/stage1.html', 'life.json'], check=True)
s = open('out/stage1.html', encoding='utf-8').read()


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n >= 1, ('missing', old[:80])
    if count == 1:
        assert n == 1, ('not unique', old[:80], n)
    s = s.replace(old, new) if count == 'all' else s.replace(old, new, 1)


# 1. the seven four-branch spots
rep("branch: 'mustermann',", "branch: 'halley',")
rep("const order = ['mustermann', 'lefaux', 'vandersample', 'tresample'].filter((b) => BRANCH_META[b]);", "const order = Object.keys(BRANCH_META);")
rep("(saved ? saved.branch : 'mustermann')", "(saved && BRANCH_META[saved.branch] ? saved.branch : Object.keys(BRANCH_META)[0])")
s, n = re.subn(r'const OV_TRUNK = \{[^}]*\};', 'const OV_TRUNK = {"halley": "Halley"};', s, count=1); assert n == 1
i = s.index('const OV_WAVES = ['); j = s.index('];', i); s = s[:i] + 'const OV_WAVES = [' + s[j:]
a = s.index('<button type="button" data-branch="mustermann"'); b = s.index('</button>', s.index('data-branch="tresample"')) + len('</button>')
first = s[a:s.index('</button>', a) + len('</button>')].replace('data-branch="mustermann"', 'data-branch="halley"').replace('Mustermann', 'Halley')
s = s[:a] + first + s[b:]   # one hidden button: the engine starts on its first branch button (hidden by memoir-css)
rep('role="group" aria-label="Grandparent Branches">', 'role="group" aria-label="Whose life">\n      <span class="memoir-name">Halley Georgeson</span>')

rep("if (!urlBranch && !saved && urlBranches.length < 2 && !urlParams.get('line') && !urlParams.get('stop')) {",
    "if (Object.keys(BRANCH_META).length > 1 && !urlBranch && !saved && urlBranches.length < 2 && !urlParams.get('line') && !urlParams.get('stop')) {   // one life: no 'All' overview to start on")

# 2. head and banner
rep('<title>Mustermann &amp; Vandersample Family Archive: StoryMap and Timeline</title>', '<title>Kind of… · Halley Georgeson</title>')
s = re.sub(r'<meta property="og:title" content="[^"]*" />', '<meta property="og:title" content="Kind of… · Halley Georgeson" />', s, count=1)
s = re.sub(r'<meta property="og:description" content="[^"]*" />', '<meta property="og:description" content="A life on the Four Frogs Family timeline and map." />', s, count=1)
s = re.sub(r'<meta property="og:url" content="[^"]*" />', '<meta property="og:url" content="https://fourfrogs.family/halley/" />', s, count=1)
s = re.sub(r'<meta property="og:image" content="[^"]*" />', '<meta property="og:image" content="https://fourfrogs.family/site-preview.png" />', s, count=1)
s = re.sub(r'(<div id="branch-subtitle" class="hidden">)\s*Mustermann &bull; Weber &bull; Brandt &bull; Schulte\s*', r'\1Colorado &bull; Minnesota &bull; Wisconsin &bull; Antarctica &bull; California', s, count=1)
s = re.sub(r'<meta property="og:image:alt" content="[^"]*" />', '<meta property="og:image:alt" content="Four Frogs Family" />', s, count=1)
rep('<p class="demo-note" role="note">Example family archive: all people, places and records are fictional.</p>', '')
if 'name="robots"' not in s:   # unlisted (founder's pick): never in search results
    s = s.replace('<meta name="viewport"', '<meta name="robots" content="noindex, nofollow" />\n  <meta name="viewport"', 1)
assert 'content="noindex, nofollow"' in s, 'noindex missing'

# 3. header: the life, not a branch; sections are Map, Timeline, Roots
s = re.sub(r'(<span id="branch-badge"[^>]*>)\s*MUSTERMANN BRANCH\s*', r'\1HALLEY GEORGESON', s, count=1)
s = re.sub(r'(<span id="branch-years"[^>]*>)\s*1644–2016\s*', r'\g<1>1985–now', s, count=1)
nav0 = s.index('<nav class="site-nav" aria-label="Sections">'); nav1 = s.index('</nav>', nav0) + len('</nav>')
s = s[:nav0] + ('<nav class="site-nav" aria-label="Sections">\n'
                '      <button type="button" id="tab-storymap" class="site-tab is-current">Map</button>\n'
                '      <button type="button" id="tab-timeline" class="site-tab">Timeline</button>\n'
                '      <a href="https://fourfrogs.family/georgeson-hiam/" class="site-tab">Roots</a>\n'
                '      <a href="under-the-hood.html" class="site-tab">The tech</a>\n'
                '    </nav>') + s[nav1:]
s = re.sub(r'<a class="site-home" href="index.html"', '<a class="site-home" href="https://fourfrogs.family/"', s, count=1)

s, n = re.subn(r'const OV_SUMMARY = "[^"]*";', 'const OV_SUMMARY = "Colorado, Minnesota, Wisconsin, Antarctica, San Francisco and Los Angeles.";', s, count=1); assert n == 1
s, n = re.subn(r'const OV_LINE = "[^"]*";', 'const OV_LINE = "Six moves, 1989 to 2013.";', s, count=1); assert n == 1

# 4. family-site wording -> life wording; family-only controls hidden
rep('<span class="tlb-label">Family lines</span>', '<span class="tlb-label">Threads</span>')
rep('Filter by Family Line', 'Threads')
rep('placeholder="Search places, ancestors, years..."', 'placeholder="Search places and years"')
CSS = '''<style id="memoir-css">
  /* Living Memoir: controls that only make sense for a family archive stay out of the way */
  #line-people-btn, #line-docs-btn, .share-open-btn, #share-tl-btn-top, [title^="Send a photo or record"],
  #all-branches-tab, [aria-label="Whose life"] .branch-tab { display: none !important; }
  #line-filters, .tlb-row.tlb-lines .tlb-label, #tl-line-filters, #tl-docs-badge { display: none !important; }   /* one thread: no thread chips */
  .ff-showing { display: none !important; }   /* the family-site 'Showing: <branch>' helper: one life, nothing to show */
  .memoir-name { font: 700 19px "Playfair Display", Georgia, serif; color: #1E2421; white-space: nowrap; }
  label:has(#tl-lore-toggle), label:has(#tl-docs-toggle), label:has(#tl-history-toggle), label:has(#lore-toggle) { display: none !important; }
</style>
'''
s = s.replace('</head>', CSS + '</head>', 1)

# 4b. accessibility: pins named by their place, the year slider labelled, Home gets a focus ring
rep("L.marker([era.lat, era.lng], { icon: makeIcon(), zIndexOffset: 200 })", "L.marker([era.lat, era.lng], { icon: makeIcon(), zIndexOffset: 200, title: era.loc, alt: era.loc })", count='all')
rep('id="time-slider" type="range"', 'id="time-slider" aria-label="Year" type="range"')
s = s.replace('</head>', '<style id="memoir-focus">.site-home:focus-visible,#time-slider:focus-visible{outline:3px solid #1E2421!important;outline-offset:3px!important}</style>\n</head>', 1)
# the hidden Timeline intro (kept: the code uses its link) loses its family-archive wording
s, n = re.subn(r'(<h2 id="tl-heading"[^>]*>)Branch Timeline', r'\1Timeline', s, count=1); assert n == 1
s, n = re.subn(r'(<p id="tl-intro"[^>]*>)\s*Every dated era and migration for this grandparent branch, interleaved with regional history\. Click (<a id="tl-open-map"[^>]*>Locate on Map &rarr;</a>) on any entry to open that place on its line\'s StoryMap\.',
               r'\1Where I have lived, in order. \2', s, count=1); assert n == 1

# open on the first stop (framed on Longmont), not on every stop at once: the South Pole would pull the view far south
s = s.replace('</body>', '''<script id="memoir-start">
window.addEventListener('load', function () {
  var q = new URLSearchParams(location.search);
  if (q.get('stop') || q.get('view') === 'timeline') return;
  setTimeout(function () { try { if (typeof selectEra === 'function') selectEra(0, 'mf'); } catch (e) {} }, 1200);
});
/* The South Pole stop: the engine frames the trip down from Minnesota and the pin lands just below the map's edge on a
   phone. After stepping there, pan just enough to bring the pin into view (tried live at 390x844, 6 Dec, 9:20 pm). */
window.addEventListener('load', function () {
  if (typeof selectEra !== 'function') return;
  var orig = selectEra;
  window.selectEra = selectEra = function (idx) {
    var out = orig.apply(this, arguments);
    try {
      var era = eraMarkers[idx] && eraMarkers[idx]._data;
      if (era && /^South Pole/.test(era.loc)) {
        var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        setTimeout(function () { if (state.activeEraIndex === idx) map.panInside([era.lat, era.lng], { padding: [48, 48], animate: !still }); }, 1700);
      }
    } catch (e) {}
    return out;
  };
});

</script>
</body>''', 1)


# fonts from the site itself, never Google Fonts (site layout §24; founder decision X2, 4 Dec)
s, n = re.subn(r'\s*<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', '', s); assert n == 2, n
s, n = re.subn(r'<link href="https://fonts\.googleapis\.com/css2\?[^"]*" rel="stylesheet" />', '<link rel="stylesheet" href="/fonts/fonts.css" />', s); assert n == 1, n
assert 'fonts.googleapis' not in s and 'fonts.gstatic' not in s

open('out/stage2.html', 'w', encoding='utf-8').write(s)

# 5. option B layout, same tools as the live family StoryMap
subprocess.run([sys.executable, '-I', os.path.join(TOOLS, 'map_first.py'), 'out/stage2.html', 'out/stage3.html'], check=True)
subprocess.run([sys.executable, '-I', os.path.join(TOOLS, 'card_below.py'), 'out/stage3.html', 'out/index.html'], check=True)
subprocess.run([sys.executable, '-I', os.path.join(TOOLS, 'short_screen.py'), 'out/index.html'], check=True)   # phones: the page scrolls, card reachable
left = [w for w in ('Mustermann', 'Lefaux', 'Vandersample', 'Tresample', 'fictional') if w.lower() in open('out/index.html', encoding='utf-8').read().lower()]
print('built out/index.html; example-family words left (data/comments to review):', left)

# 6. a folder of its own on fourfrogs.family (/halley/): shared footer and icons from the site root, the engine's own
#    small files copied beside the page
import shutil
h = open('out/index.html', encoding='utf-8').read()
for a, b in (('href="favicon.ico"', 'href="/favicon.ico"'), ('href="favicon.svg"', 'href="/favicon.svg"'),
             ('href="apple-touch-icon.png"', 'href="/apple-touch-icon.png"'), ('src="ff-footer.js?v=', 'src="/ff-footer.js?v='),
             ('href="storymap.html"', 'href="./"')):
    assert h.count(a) == 1, (a, h.count(a)); h = h.replace(a, b)
os.makedirs('out/halley', exist_ok=True)
# the shared footer gives its slim full-screen bar only to pages named wheel* or storymap*, so the page is
# halley/storymap.html and halley/index.html forwards to it (the link stays https://fourfrogs.family/halley/)
open('out/halley/storymap.html', 'w', encoding='utf-8').write(h)
open('out/halley/index.html', 'w', encoding='utf-8').write('''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kind of… · Halley Georgeson</title>
<meta http-equiv="refresh" content="0; url=storymap.html">
<script>location.replace('storymap.html' + location.search + location.hash);</script>
</head><body><p><a href="storymap.html">Kind of… · Halley Georgeson</a></p></body></html>
''')
src_dir = os.path.dirname(os.path.abspath(ENGINE))
shutil.copyfile('under-the-hood.html', 'out/halley/under-the-hood.html')
for f in ('brand.css', 'brand.js', 'pictures.js', 'pictures-web.js'):
    shutil.copyfile(os.path.join(src_dir, f), os.path.join('out/halley', f))
css = open('out/halley/brand.css', encoding='utf-8').read()
for f in ('grandstander-latin-ext-700-normal.woff2', 'grandstander-latin-700-normal.woff2'):
    assert css.count('url("%s")' % f) == 1, f
    css = css.replace('url("%s")' % f, 'url("/%s")' % f)   # the font lives at the site root
open('out/halley/brand.css', 'w', encoding='utf-8').write(css)
print('folder ready: out/halley/', sorted(os.listdir('out/halley')))
