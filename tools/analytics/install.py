#!/usr/bin/env python3
"""Put the consent-based analytics tag on the approved public pages, and check nothing else has it.
Run from the repo root:  python3 -I tools/analytics/install.py         (install or refresh the ?v= tag)
                         python3 -I tools/analytics/install.py check   (exit 1 if any page is wrong)
Run it again after rebuilding the FAQ, Silly Gilly or the migration close-ups if their builders didn't add the tag.

The page list is read from ff-analytics.js, so the file that gates sending and the pages that load it can't
drift apart. The tag goes right after the ff-footer.js tag (so the footer exists when "Analytics choices" is added).
Family archives live in other repositories and never get this file; tools/, halley/, hello/ and every page outside the
allowlist are refused here as well.
"""
import glob, hashlib, re, sys

js = open('ff-analytics.js', encoding='utf-8').read()
ver = hashlib.sha1(js.encode()).hexdigest()[:8]
def words(name):
    m = re.search(r"var %s = '([^']*)'\.split" % name, js)
    return m.group(1).split()


# The exact page list, read from ff-analytics.js (PAGES plus the three reviewed manifests), so the file that gates
# sending and the pages that load it can't drift apart. No patterns: a new page has to be written into the list.
pages = set(re.findall(r"'(/[a-z0-9/-]*)': '", js[js.index('var PAGES = {'):js.index('};', js.index('var PAGES = {'))]))
pages |= {'/migrations/%s/' % w for w in words('CLOSEUPS')}
pages |= {'/faq/%s/' % w for w in words('TOPICS')}
pages |= {'/faq/q/%s/' % w for w in words('QUESTIONS')}
assert len(pages) > 100 and '/faq/ask/' not in pages, len(pages)


def url(p):
    u = '/' + p[:-len('index.html')] if p.endswith('index.html') else '/' + p
    return u


def wanted(p):
    return url(p) in pages


TAG = re.compile(r'<script src="/ff-analytics\.js(?:\?v=[0-9a-f]*)?" defer></script>\n?')
FOOT = re.compile(r'<script src="(?:/assets/engine/v[0-9.]+)?/ff-footer\.js[^"]*" defer></script>\n?')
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
print('analytics tag v=%s; %d listed pages; changed %d page(s)' % (ver, len(pages), len(changed)))
missing = [u for u in pages if not __import__('os').path.exists(u[1:] + 'index.html')]
for u in sorted(missing):
    bad.append('%s: listed in ff-analytics.js but no page exists' % u)
for b in bad:
    print('PROBLEM', b)
sys.exit(1 if bad else 0)
