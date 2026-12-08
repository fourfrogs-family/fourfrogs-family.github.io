#!/usr/bin/env python3
"""Leaf placement check (rules-proposed-leaf-placement.md). Run from the repo root before every push that touches a drawing:
    python3 -I tools/leaf_check.py
Every leaf in an inline drawing must sit on a branch tip:
  - a shared leaf, <use href="/leaves.svg#leaf-tip-left|right" x y>, must have x,y within 2 units of a branch end, and
    leaf-tip-left must be on the branch's left end, leaf-tip-right on its right end (leaves point away from the branch);
  - a hand-drawn leaf (a path whose d starts "M x y q", green #688243 or lime #cad942) must start within 10 units of a branch end.
A branch is a lavender (#8a6a8d) stroked path. Exits 1 and lists every leaf that floats, so drift is caught before Halley sees it.
"""
import glob, re, sys
NUM = r'-?\d+(?:\.\d+)?'
def ends(d):
    nums = [float(x) for x in re.findall(NUM, d)]
    if not d.strip().startswith('M') or len(nums) < 4 or re.search(r'[a-z]', d.replace('e', '')):
        return None
    return (nums[0], nums[1]), (nums[-2], nums[-1])
bad, seen = [], 0
files = sorted(set(glob.glob('*.html') + glob.glob('*/index.html')))
for f in files:
    s = open(f, encoding='utf-8').read()
    for svg in re.findall(r'<svg\b.*?</svg>', s, re.S):
        tips = []
        # branch paths: stroked lavender, either on the path or on an enclosing <g stroke=...>
        for g in re.findall(r'<g[^>]*stroke="#8a6a8d"[^>]*>(.*?)</g>', svg, re.S):
            for d in re.findall(r'<path[^>]*\bd="([^"]+)"', g):
                e = ends(d); e and tips.append(e)
        for tag in re.findall(r'<path[^>]*stroke="#8a6a8d"[^>]*>', svg):
            d = re.search(r'\bd="([^"]+)"', tag)
            e = d and ends(d.group(1)); e and tips.append(e)
        if not tips:
            continue
        for side, x, y in re.findall(r'<use[^>]*leaves\.svg#leaf-tip-(left|right)"[^>]*x="(' + NUM + r')"[^>]*y="(' + NUM + r')"', svg):
            seen += 1; x, y = float(x), float(y); ok = False
            for a, b in tips:
                left, right = (a, b) if a[0] <= b[0] else (b, a)
                pt = left if side == 'left' else right
                if abs(pt[0] - x) <= 2 and abs(pt[1] - y) <= 2: ok = True
            ok or bad.append(f'{f}: leaf-tip-{side} at {x:g},{y:g} is not on a {side} branch end')
        for m in re.finditer(r'<path[^>]*\bd="M(' + NUM + r') (' + NUM + r') q[^"]*"[^>]*>', svg):
            tag = m.group(0); before = svg[:m.start()]
            colour = re.search(r'fill="(#[0-9a-f]{6})"', tag) or list(re.finditer(r'<g[^>]*fill="(#[0-9a-f]{6})"', before))[-1:] and list(re.finditer(r'<g[^>]*fill="(#[0-9a-f]{6})"', before))[-1]
            if not colour or colour.group(1) not in ('#688243', '#cad942'):
                continue
            seen += 1; x, y = float(m.group(1)), float(m.group(2))
            if not any(abs(p[0] - x) <= 10 and abs(p[1] - y) <= 10 for t in tips for p in t):
                bad.append(f'{f}: hand-drawn leaf at {x:g},{y:g} is not on a branch tip')
print(f'leaves checked: {seen}')
for b in bad: print('FLOATING', b)
sys.exit(1 if bad else 0)
