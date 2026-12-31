#!/usr/bin/env python3
"""Build /about/ ("About Four Frogs Family") from about/text.json.

Halley, 25 Dec 2026: "make sure i can edit on the admin workspace". The page's heading and letter live in
about/text.json ({"title", "body", "edit"}). The founder edits them in /admin/ > Content & site (the row
"About page"); tools/site_copy/apply.py writes the saved text to about/text.json and the publish job runs this.

    python3 -I tools/about/build_about.py           # from the repo root; safe to run again
    python3 -I tools/about/build_about.py --check   # exit 1 if the page is out of date

The layout stays in about/index.html; only the heading, the page title and the paragraphs between the
ABOUT-TEXT markers are rewritten. Text is plain text and is escaped: a blank line starts a new paragraph,
and an email address becomes a link. The signature and the buttons are part of the page, not the text.
"""
import html, json, re, sys

PAGE, TEXT = 'about/index.html', 'about/text.json'


def esc(t):
    t = re.sub(r"(?<=\w)'(?=\w)", '’', t)   # a typed apostrophe reads as a real one
    return html.escape(t, quote=True).replace('’', '&rsquo;')


def para(t):
    t = esc(' '.join(t.split()))
    return re.sub(r'[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+', lambda m: '<a href="mailto:%s">%s</a>' % (m.group(0), m.group(0)), t)


def build(page, d):
    title, body = d['title'].strip(), d['body'].replace('\r\n', '\n').strip()
    assert title and body, 'empty heading or text'
    ps = [p for p in re.split(r'\n\s*\n', body) if p.strip()]
    block = ''.join('    <p>%s</p>\n' % para(p) for p in ps)
    out, n = re.subn(r'(<!-- ABOUT-TEXT -->\n).*?(    <!-- /ABOUT-TEXT -->)', lambda m: m.group(1) + block + m.group(2), page, count=1, flags=re.S)
    assert n == 1, 'ABOUT-TEXT markers not found'
    t = html.escape(re.sub(r"(?<=\w)'(?=\w)", '’', title), quote=True)
    tab = t if 'Four Frogs Family' in t else t + ' | Four Frogs Family'   # never the name twice in the browser tab
    for pat, rep in ((r'<title>.*?</title>', lambda m: '<title>%s</title>' % tab),
                     (r'(<meta property="og:title" content=")[^"]*', r'\g<1>' + t.replace('\\', '\\\\')),
                     (r'(<div class="ph"><h1>).*?(</h1>)', lambda m: m.group(1) + esc(title) + m.group(2))):
        out, n = re.subn(pat, rep, out, count=1, flags=re.S)
        assert n == 1, pat
    return out


if __name__ == '__main__':
    page = open(PAGE, encoding='utf-8').read()
    new = build(page, json.load(open(TEXT, encoding='utf-8')))
    if '--check' in sys.argv:
        sys.exit('about/index.html is out of date: run tools/about/build_about.py' if new != page else 0)
    if new != page:
        open(PAGE, 'w', encoding='utf-8').write(new); print('about/index.html rebuilt')
