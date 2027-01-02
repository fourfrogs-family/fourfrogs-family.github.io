#!/usr/bin/env python3
"""Write sitemap.xml: every page of the main site we are happy for Google to show, except Help (tools/faq/build_faq.py
writes /faq/sitemap.xml). Run from the repo root after adding or removing a page:

    python3 -I tools/sitemap.py            writes sitemap.xml
    python3 -I tools/sitemap.py --check    exit 1 if sitemap.xml is out of date

A page is listed only if it has a canonical address of its own and no "noindex". The family archives are separate
repositories and are never listed here. No <lastmod>: Google uses it only when it is always accurate, and ours was not.
"""
import re, subprocess, sys

SKIP = ('tools/', 'faq/', 'account/')   # account/delete/ stays reachable for the app stores but is no search result
HOST = 'https://fourfrogs.family'
excluded = tuple(re.findall(r'(?m)^  - (\S+)', open('_config.yml', encoding='utf-8').read().split('\ninclude:')[0].split('\nexclude:')[1]))
urls = []
for f in subprocess.check_output(['git', 'ls-files', '*.html'], text=True).split():
    if f.startswith(SKIP) or any(f == x or f.startswith(x.rstrip('/') + '/') for x in excluded):
        continue
    s = open(f, encoding='utf-8').read()
    own = HOST + '/' + re.sub(r'index\.html$', '', f)
    canon = re.search(r'<link rel="canonical" href="([^"]+)"', s)
    if canon and canon.group(1) == own and not re.search(r'<meta name="robots"[^>]*noindex', s):
        urls.append(own)
out = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
       + ''.join('  <url><loc>%s</loc></url>\n' % u for u in sorted(urls)) + '</urlset>\n')
if '--check' in sys.argv:
    same = open('sitemap.xml', encoding='utf-8').read() == out
    print('sitemap.xml is up to date' if same else 'sitemap.xml is out of date: run tools/sitemap.py')
    sys.exit(0 if same else 1)
open('sitemap.xml', 'w', encoding='utf-8').write(out)
print(len(urls), 'pages')
