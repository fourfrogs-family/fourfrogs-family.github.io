#!/usr/bin/env python3
"""Add (or remove) the soft-launch "Tell us" feedback button on every page of a repo.

Usage: python3 -I tools/feedback/feedback_install.py <repo-dir> [--remove] [--check]

A page gets the button when it loads the shared footer (ff-footer.js): that is what makes it a site
page. The tag goes on its own line right after the <meta name="viewport"> line (or after <head>), away
from the engine script tags, so engine re-pins never collide with it. Idempotent.

The button is switched off everywhere by ON = false in /assets/feedback/ff-feedback.js; --remove is
only the tidy-up afterwards (Halley, 13 Dec 2026: temporary, for friends and family during the SSL).
"""
import pathlib, re, sys

TAG = '<script src="/assets/feedback/ff-feedback.js" defer></script>'
repo = pathlib.Path(sys.argv[1])
remove, check = '--remove' in sys.argv, '--check' in sys.argv
tag_line = re.compile(r'^[ \t]*' + re.escape(TAG) + r'[ \t]*\r?\n', re.M)
anchor = [re.compile(r'^([ \t]*)<meta[^>]+name="viewport"[^>]*>[ \t]*\r?\n', re.M | re.I),
          re.compile(r'^([ \t]*)<head[^>]*>[ \t]*\r?\n', re.M | re.I)]
changed, skipped = 0, []
for p in sorted(repo.rglob('*.html')):
    rel = p.relative_to(repo)
    if rel.parts[0] in ('tools', '.git', 'node_modules', '_site'):
        continue
    t = p.read_text(encoding='utf-8')
    if remove:
        n = tag_line.sub('', t)
    else:
        if 'ff-footer.js' not in t or TAG in t:
            continue
        for a in anchor:
            m = a.search(t)
            if m:
                n = t[:m.end()] + m.group(1) + TAG + '\n' + t[m.end():]
                break
        else:
            skipped.append(str(rel)); continue
    if n != t:
        changed += 1
        if not check:
            p.write_text(n, encoding='utf-8')
print(('would change' if check else 'changed'), changed, 'pages', ('(removed)' if remove else ''))
if skipped:
    print('no <head> or viewport line, left alone:', *skipped, sep='\n  ')
