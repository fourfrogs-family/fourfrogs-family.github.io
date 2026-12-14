#!/usr/bin/env python3
"""Pin a repo's pages to a shared engine version on fourfrogs.family.

Usage: python3 -I tools/engine/pin_engine.py <repo-dir> <version> [--check]

Rewrites every src/href in *.html that points at a shared engine file
(local copy, root copy, ../ copy or an older /assets/engine/<v>/ path) to
/assets/engine/<version>/<file>, dropping any ?v= tag (versions are
immutable, so the path is the cache key). Idempotent. --check only reports.
Engine files: see ENGINE below. Brand pages keep migrations/journeys.css
(it differs from the archive journeys.css), so .css is only pinned in
archives.

Rule (CTO + 00b, 12 Dec 2026; URL plan U12): a published version is never
edited. A fix ships as a new version; each archive moves in its own PR.
"""
import pathlib, re, sys

ENGINE = ['ff-footer.js', 'family-lines.js', 'tree-list.js', 'journeys.js', 'journeys.css', 'forms.css', 'branch-share.js', 'add-relative.js', 'place-names.js', 'map-detail.js', 'map-layers.js']
repo, ver = pathlib.Path(sys.argv[1]), sys.argv[2]
check = '--check' in sys.argv
brand = (repo / 'migrations').is_dir() and not (repo / 'wheel.html').exists()
names = [n for n in ENGINE if not (brand and n.endswith('.css'))]
pat = re.compile(r'((?:src|href)=")(?:\.\./|/|/assets/engine/v[0-9.]+/)?(' +
                 '|'.join(map(re.escape, names)) + r')(?:\?v=[^"]*)?(")')
total = files = 0
for p in sorted(repo.rglob('*.html')):
    rel = p.relative_to(repo)
    if rel.parts[0] in ('tools', '.git', 'node_modules'):
        continue
    t = p.read_text(encoding='utf-8')
    n2, k = pat.subn(lambda m: f'{m.group(1)}/assets/engine/{ver}/{m.group(2)}{m.group(3)}', t)
    if k and n2 != t:
        files += 1; total += k
        if not check:
            p.write_text(n2, encoding='utf-8')
print(('would change' if check else 'changed'), total, 'references in', files, 'files')
