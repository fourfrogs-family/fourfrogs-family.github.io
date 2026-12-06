#!/usr/bin/env python3
"""Design handbook checks for the brand's own pages (claude/design-handbook.md, section 8).

For each page and each width (1440, 660, 390 px) it reports:
  1. every visible text size and font family in use (drawing text inside <svg> and the
     newspaper illustration (.paper) is listed separately, as the handbook allows);
  2. any visible text smaller than 15 px (fails);
  3. any size outside the six handbook steps (fails; the 19 px brand name is allowed);
  4. sideways scroll at 390 px (fails).

Usage:  python3 tools/brand_page_check.py http://127.0.0.1:8000/how-i-built-this/ [more URLs]
Serve the repo locally first (python3 -m http.server 8000). Needs Playwright with Chromium.
Exit 0 = all pass, 1 = something to fix.
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

WIDTHS = (1440, 660, 390)
ALLOWED = {15, 17, 20, 24, 26, 30}          # small, body, lead, story heading, section heading (26 under 760 px), section heading
FAMILIES = ('Playfair Display', 'Inter', 'Grandstander')
JS = r"""(() => {
  const out = [];
  for (const e of document.querySelectorAll('body *')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const cs = getComputedStyle(e);
    if (cs.display === 'none' || cs.visibility === 'hidden' || e.closest('[hidden]')) continue;
    const r = e.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) continue;               // screen-reader-only text
    out.push({tag: e.tagName.toLowerCase(), cls: String(e.className.baseVal ?? e.className).slice(0, 40),
              size: parseFloat(cs.fontSize), fam: cs.fontFamily.split(',')[0].replace(/"/g, '').trim(),
              drawing: !!e.closest('svg, .paper'), h1: e.tagName === 'H1', brand: !!e.closest('.brand, .band a, .ffcf-brand a'),
              text: e.textContent.trim().slice(0, 40)});
  }
  return JSON.stringify({items: out, scroll: document.documentElement.scrollWidth, width: innerWidth});
})()"""

async def main(urls):
    bad = 0
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for url in urls:
            for w in WIDTHS:
                pg = await b.new_page(viewport={'width': w, 'height': 900}, reduced_motion='reduce')
                await pg.goto(url); await pg.wait_for_timeout(500)
                d = json.loads(await pg.evaluate(JS))
                sizes = {}
                for it in d['items']:
                    key = f"{it['fam']} {it['size']:g}{' (drawing)' if it['drawing'] else ''}"
                    sizes[key] = sizes.get(key, 0) + 1
                    if it['drawing']:
                        continue
                    if it['size'] < 15:
                        print(f"FAIL {url} @{w}: {it['size']:g}px under the 15 px floor: <{it['tag']} .{it['cls']}> {it['text']!r}"); bad += 1
                    elif not it['h1'] and not it['brand'] and round(it['size']) not in ALLOWED:
                        print(f"FAIL {url} @{w}: {it['size']:g}px is not a handbook size: <{it['tag']} .{it['cls']}> {it['text']!r}"); bad += 1
                    if it['fam'] not in FAMILIES:
                        print(f"FAIL {url} @{w}: font {it['fam']!r} is not a handbook family: <{it['tag']}> {it['text']!r}"); bad += 1
                if w == 390 and d['scroll'] > d['width']:
                    print(f"FAIL {url} @390: sideways scroll ({d['scroll']}px wide)"); bad += 1
                print(f"{url} @{w}: " + ', '.join(f'{k} x{v}' for k, v in sorted(sizes.items())))
                await pg.close()
        await b.close()
    print('PASS' if not bad else f'{bad} problem(s)')
    return 1 if bad else 0

if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    sys.exit(asyncio.run(main(sys.argv[1:])))
