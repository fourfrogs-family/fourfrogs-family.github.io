#!/usr/bin/env python3
"""Put the consent-based analytics tag on the approved public pages, and check nothing else has it.
Run from the repo root:  python3 -I tools/analytics/install.py         (install or refresh the ?v= tag)
                         python3 -I tools/analytics/install.py check   (exit 1 if any page is wrong)
Run it again after rebuilding the FAQ, Silly Gilly or the migration close-ups if their builders didn't add the tag.

The page list is read from ALLOW in ff-analytics.js, so the file that gates sending and the pages that load it can't
drift apart. The tag goes right after the ff-footer.js tag (so the footer exists when "Analytics choices" is added).
Family archives live in other repositories and never get this file; tools/, halley/, hello/ and every page outside the
allowlist are refused here as well.
"""
import glob, hashlib, re, sys

js = open('ff-analytics.js', encoding='utf-8').read()
ver = hashlib.sha1(js.encode()).hexdigest()[:8]
block = js[js.index('var ALLOW = ['):js.index('];', js.index('var ALLOW = ['))]
allow = [re.compile(r.replace('\\/', '/')) for r in re.findall(r'/(\^.*?\$)/', block)]
assert len(allow) >= 8, allow


def url(p):
    u = '/' + p[:-len('index.html')] if p.endswith('index.html') else '/' + p
    return u


def wanted(p):
    return any(r.match(url(p)) for r in allow)


TAG = re.compile(r'<script src="/ff-analytics\.js(?:\?v=[0-9a-f]*)?" defer></script>\n?')
FOOT = re.compile(r'<script src="/ff-footer\.js[^"]*" defer></script>\n?')
mode = sys.argv[1] if len(sys.argv) > 1 else ''
bad, changed = [], []
for p in sorted(glob.glob('**/*.html', recursive=True)):
    if p.startswith(('tools/', '_site/', 'node_modules/')):
        continue
    s = open(p, encoding='utf-8').read()
    has = TAG.findall(s)
    if wanted(p):
        good = '<script src="/ff-analytics.js?v=%s" defer></script>\n' % ver
        if len(has) == 1 and has[0].rstrip('\n') == good.rstrip('\n'):
            continue
        if mode == 'check':
            bad.append('%s: missing or stale analytics tag' % p); continue
        s2 = TAG.sub('', s)
        m = FOOT.search(s2)
        if not m:
            bad.append('%s: no ff-footer.js tag to follow' % p); continue
        e = m.end() if m.group(0).endswith('\n') else m.end()
        s2 = s2[:e] + ('' if m.group(0).endswith('\n') else '\n') + good + s2[e:]
        open(p, 'w', encoding='utf-8').write(s2); changed.append(p)
    elif has:
        bad.append('%s: not on the allowlist but loads ff-analytics.js' % p)
if 'gtag(' in ''.join(open(p, encoding='utf-8').read() for p in glob.glob('**/*.html', recursive=True) if not p.startswith('tools/')):
    bad.append('a page calls gtag() directly (only ff-analytics.js may)')
print('analytics tag v=%s; changed %d page(s)' % (ver, len(changed)))
for b in bad:
    print('PROBLEM', b)
sys.exit(1 if bad else 0)
