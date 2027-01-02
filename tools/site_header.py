#!/usr/bin/env python3
"""One header on every main-site page, and a short footer on the sign-in style pages (Council navigation review, 31 Dec 2026).

Writes the header between FF-HEADER markers and the short footer between FF-FOOT markers. Running it twice changes nothing.
The page builders (landing, pricing, faq) call apply() on what they write, so a rebuild keeps the header.

  python3 tools/site_header.py           write every page
  python3 tools/site_header.py --check   exit 1 if a page is out of date

No Prices link here (founder, 13 Dec 2026) or in the footer (founder, 1 Jan 2027): the two waitlist pages link to them. Family archives have their own header.
"""
import glob, hashlib, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FULL = ['index.html', '404.html', 'about/index.html', 'pricing/index.html', 'pricing/thank-you/index.html', 'gift/index.html',
        'our-philosophy/index.html', 'resources/index.html', 'your-family/index.html', 'family-and-friends/index.html',
        'privacy/index.html', 'terms/index.html', 'hello/index.html', 'account/delete/index.html']
NAV = [('Example family', '/mustermann-vandersample/', None), ('Helpful guides', '/resources/', 'resources/'), ('About', '/about/', 'about/'), ('Help', '/faq/', 'faq/')]
BIG = '<button type="button" data-ffh="big" aria-pressed="false">Bigger text</button>'
HELP = '<a href="/faq/">Help</a>'
# sign-in style pages: only what helps finish the task. ids are the ones each page's own script uses.
TASK = {
    'sign-in/index.html': HELP + BIG,
    'create-account/index.html': '<a class="acct" id="backLink" href="/" hidden>← Back</a><a class="acct" id="signIn" href="/sign-in/">Sign in</a>' + HELP + BIG,
    'join/index.html': HELP + '<button type="button" id="big" aria-pressed="false">Bigger text</button>',
    'add/index.html': '<label class="ffh-sr" for="arc">Adding to</label><select id="arc" hidden></select><button type="button" id="big" aria-pressed="false">Bigger text</button><a href="/account/">My account</a>',
    # My account (1 Jan 2027): Account is where you are on a computer, and opens the page's own menu on a phone
    'account/index.html': HELP + BIG + '<a id="acctHere" href="#home" aria-current="true">Account</a><button type="button" id="acctBtn" aria-expanded="false" aria-controls="rail">Account</button><button type="button" id="signOut" hidden>Sign out</button>',
    'app/index.html': '<a href="/account/">My account</a>' + HELP + BIG,
}
ZOOM = {'sign-in/index.html', 'app/index.html', '404.html'}   # no other Bigger text rule on these
TIGHT = {'account/index.html', 'create-account/index.html', 'add/index.html', 'app/index.html'}
FOOT = '''<!-- FF-FOOT --><footer class="ffh-foot"><p><a href="/about/">Hi, I’m Halley. I built this.</a><br>Four Frogs Family is a service of Halley Day L.L.C.</p><a href="/faq/">Help &amp; Contact</a><a href="/privacy/">Privacy notice</a><a href="/terms/">Terms</a></footer><!-- /FF-FOOT -->'''


def ver(rel):
    return hashlib.sha256(open(os.path.join(ROOT, rel), 'rb').read()).hexdigest()[:12]


def header(rel):
    cls = 'ffh' + (' ffh-task' if rel in TASK else '') + (' ffh-z' if rel in ZOOM else '') + (' ffh-tight' if rel in TIGHT else '')
    name = '<span class="ffh-sr">Four Frogs Family</span>' if rel == 'index.html' else '<span>Four Frogs Family</span>'   # the homepage's own big name is right below
    s = '<!-- FF-HEADER --><a class="ffh-skip" href="#main">Skip to content</a>\n<header class="%s" id="ffh"><a class="ffh-brand" href="/"><img src="/favicon.svg" alt="" width="30" height="30">%s</a>' % (cls, name)
    if rel in TASK:
        s += TASK[rel]
    else:
        s += '<nav id="ffh-nav" aria-label="Main"><ul>'
        for t, u, at in NAV:
            s += '<li><a href="%s"%s>%s</a></li>' % (u, ' aria-current="%s"' % ('page' if rel == at + 'index.html' else 'true') if at and rel.startswith(at) else '', t)
        s += '<li>%s</li>' % BIG
        if rel != '404.html': s += '<li><button type="button" data-ffh="prefs" aria-haspopup="dialog">Preferences</button></li>'
        s += '</ul></nav><a class="ffh-in"%s href="/sign-in/">Sign in</a><button type="button" class="ffh-menu" aria-expanded="false" aria-controls="ffh-nav">Menu</button>' % (' data-btn="home-login"' if rel == 'index.html' else '')
    return s + '</header><!-- /FF-HEADER -->'


def apply(rel, html):
    h = header(rel)
    if '<!-- FF-HEADER -->' in html:
        html = re.sub(r'<!-- FF-HEADER -->.*?<!-- /FF-HEADER -->', lambda m: h, html, count=1, flags=re.S)
    else:
        html = re.sub(r'<a class="skip"[^>]*>.*?</a>\s*', '', html, count=1, flags=re.S)
        if re.search(r'<header[\s>]', html): html = re.sub(r'<header[\s>].*?</header>', lambda m: h, html, count=1, flags=re.S)
        else: html = re.sub(r'(<body[^>]*>)', lambda m: m.group(1) + '\n' + h, html, count=1)
    m = re.search(r'<main([^>]*)>', html)
    if m and 'id=' not in m.group(1): html = html[:m.start()] + '<main id="main" tabindex="-1"%s>' % m.group(1) + html[m.end():]
    elif m and 'tabindex' not in m.group(1): html = html[:m.start()] + '<main%s tabindex="-1">' % m.group(1) + html[m.end():]
    html = re.sub(r'\n?<link rel="stylesheet" href="/assets/site-header/.*?</script>', '', html, flags=re.S)
    html = re.sub(r'\n?<script src="/assets/app-mode/ff-app-mode\.js[^"]*"></script>', '', html)
    html = re.sub(r'\n?<link rel="stylesheet" href="/assets/app-mode/ff-app-mode\.css[^"]*">', '', html)
    tags = '<link rel="stylesheet" href="/assets/app-mode/ff-app-mode.css?v=%s">\n<script src="/assets/app-mode/ff-app-mode.js?v=%s"></script>\n' % (ver('assets/app-mode/ff-app-mode.css'), ver('assets/app-mode/ff-app-mode.js'))   # first, so the app's rule is known before anything is drawn
    tags += '<link rel="stylesheet" href="/assets/site-header/site-header.css?v=%s">\n<script src="/assets/site-header/site-header.js?v=%s"></script>' % (ver('assets/site-header/site-header.css'), ver('assets/site-header/site-header.js'))
    html = html.replace('</head>', tags + '\n</head>', 1) if '\n</head>' in html else html.replace('</head>', '\n' + tags + '\n</head>', 1)
    if rel == '404.html': html = html.replace('<body>', '<body class="ffh-404">', 1)
    if rel in TASK or rel == '404.html':
        html = re.sub(r'\n?<!-- FF-FOOT -->.*?<!-- /FF-FOOT -->', '', html, flags=re.S)
        end = '</main>\n</div>' if rel == 'account/index.html' else '</main>'   # My account's menu and page share one frame; the footer goes under both
        html = html.replace(end, end + '\n' + FOOT, 1)
    return html


def pages():
    faq = sorted(os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(ROOT, 'faq', '**', 'index.html'), recursive=True))
    guides = sorted(os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(ROOT, 'resources', '*', 'index.html')))
    return FULL + list(TASK) + guides + faq


def main():
    bad = []
    for rel in pages():
        p = os.path.join(ROOT, rel); old = open(p, encoding='utf-8').read(); new = apply(rel, old)
        if new != old:
            bad.append(rel)
            if '--check' not in sys.argv: open(p, 'w', encoding='utf-8').write(new)
    if '--check' in sys.argv:
        print('site_header: ' + ('out of date: ' + ', '.join(bad) if bad else 'up to date')); sys.exit(1 if bad else 0)
    print('site_header: %d pages written' % len(bad))


if __name__ == '__main__':
    main()
