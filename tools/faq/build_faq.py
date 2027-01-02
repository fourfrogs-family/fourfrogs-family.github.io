#!/usr/bin/env python3
"""Build the Pre-launch Support Center (/faq) from tools/faq/bank.json.

Founder handoff, 8 Dec 2026 (Chief Site Officer thread). Only entries with publish=true are written;
held (H) and unresolved (U) entries never reach a page. No review letters or internal ids are rendered:
article URLs use a slug of the question. Run from the repo root:

    python3 -I tools/faq/build_faq.py

Writes faq/index.html, faq/what-happens-if/, faq/<topic>/, faq/q/<slug>/, faq/ask/ (all generated).
"""
import html, json, os, re, shutil

ROOT = os.getcwd()
BANK = json.load(open('tools/faq/bank.json', encoding='utf-8'))
OUT = 'faq'
# Shared engine version the home page is pinned to (12 Dec 2026: /assets/engine/<v>/, no ?v tag).
FOOT_TAG = re.search(r'/assets/engine/(v[0-9.]+)/ff-footer\.js', open('index.html', encoding='utf-8').read()).group(1)
EMAIL = 'ribbit@fourfrogs.family'

TOPICS = [
    ('Getting started', 'What Four Frogs Family is, and how to begin.'),
    ('Getting your history together', 'Photographs, records and the notes that go with them.'),
    ('Everyday memories', 'Recipes, sayings, routines and the details of ordinary days.'),
    ('Objects and heirlooms', 'Keeping the story of a quilt, a tool or a medal.'),
    ('Exploring history', 'Places, work, journeys and the world around a family.'),
    ('Stories and research', 'Memories, records, sources and corrections.'),
    ('Participation and sharing', 'Bringing relatives and friends into the story.'),
    ('Celebrations and continuing stories', 'Birthdays, milestones and the history still being made.'),
    ('Waitlist and early access', 'Joining, changing or leaving the waitlist, and what it means.'),
    ('Accessibility and availability', 'Languages, countries, devices and ways to use the site.'),
    ('Technical help', 'When a page or a sign-in doesn\u2019t work.'),
    ('Printing and keeping copies', 'Paper copies and easier reading.'),
    ('Privacy and your choices', 'Who decides what, and how to raise a concern.'),
    ('Organizations and professionals', 'Cemeteries, museums, societies, schools and genealogists.'),
    ('Contact and feedback', 'Ideas, questions and corrections.'),
]
WHI = ('What happens if\u2026', 'Harder moments: an upsetting find, a death, a relative who says no, a record that seems wrong.')

# The first screen starts with what people came to do (Council, 2 Jan 2027, design A). Each goes to the answer that is true today.
TASKS = [   # (label, bank id); reads down the left column first on a computer, top to bottom on a phone
    ('I can\u2019t sign in', '36'),
    ('Join a family', 'T02'),
    ('Add a photo or story', 'T03'),
    ('Use the Wheel', 'T01'),
    ('Remove something about me', '26'),
    ('Get help with a payment or gift', 'T04'),
]
FOLLOW = 'T06'

def slug(s):
    s = s.lower().replace('\u2019', '').replace("'", '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def esc(s):
    return html.escape(s, quote=True)

def curly(s):
    s = re.sub(r"(\w)'(\w)", '\\1\u2019\\2', s)
    s = re.sub(r"(^|[\s(])'", '\\1\u2018', s)
    return s.replace("'", '\u2019')

PUB = [q for q in BANK if q['publish']]
for q in PUB:
    q['q'] = curly(q['q']); q['a'] = curly(q['a'])
    # A pinned slug keeps the address when the question's wording is edited (admin edits, 15 Dec 2026:
    # direct links must keep working). tools/site_copy/apply.py pins it before changing a question.
    q['slug'] = q.get('slug') or slug(q['q'])
    q['url'] = '/faq/q/%s/' % q['slug']
    if 'sum' in q: q['sum'] = curly(q['sum'])
assert len({q['slug'] for q in PUB}) == len(PUB), 'duplicate slugs'
BYID = {q['id']: q for q in PUB}
TSLUG = {t: slug(t) for t, _ in TOPICS}
for q in PUB:
    assert q['topic'] in TSLUG, q['topic']

def summary(a, q=None):
    if q and q.get('sum'):   # a card that must repeat the whole answer
        return q['sum']
    first = re.split(r'(?<=[.?!])\s', a.strip().split('\n\n')[0], maxsplit=1)[0]   # never runs into a list of steps
    return first

def describe(q):
    """What a search result shows under the title: the answer's own opening sentences, not just "Yes." (1 Jan 2027)."""
    if q.get('sum'):   # written to stand alone: the price never appears without "Payments are paused for now."
        return q['sum']
    text = re.sub(r'\s+', ' ', re.sub(r'(?m)^- ', '', q['a'])).strip()
    out = ''
    for s in re.split(r'(?<=[.?!])\s', text):
        if out and len(out) + 1 + len(s) > 160:
            break
        out = (out + ' ' + s).strip()
        if len(out) >= 110:
            break
    return out

def linkify(text):
    t = esc(text)
    t = t.replace(EMAIL, '<a href="mailto:%s">%s</a>' % (EMAIL, EMAIL))
    t = t.replace('privacy notice', '<a href="/privacy/">privacy notice</a>')
    t = t.replace('scanning guide on our resources page', 'scanning guide on our <a href="/resources/#r3">resources page</a>')
    t = t.replace('photo care guide on our resources page', 'photo care guide on our <a href="/resources/#r1">resources page</a>')
    t = t.replace('conservator directories on our resources page', 'conservator directories on our <a href="/resources/#pro">resources page</a>')
    t = t.replace('preservation leaflets on our resources page', 'preservation leaflets on our <a href="/resources/#r5">resources page</a>')
    t = t.replace('our Prices page', 'our <a href="/pricing/">Prices page</a>')
    t = t.replace('the Sign in page', 'the <a href="/sign-in/">Sign in page</a>', 1)
    t = t.replace('the Add something page', 'the <a href="/add/">Add something page</a>', 1)
    t = t.replace('the gift page', 'the <a href="/gift/">gift page</a>', 1)
    t = t.replace('open My account', 'open <a href="/account/">My account</a>', 1)
    # "contact us" or "tell us which page" says where to (Council 2 Jan 2027); only the first in a paragraph
    t = re.sub(r'\b(send us a question|contact us|tell us(?= (?:which|the page|what (?:you\u2019re|you\u2019d|doesn\u2019t|needs))))', r'<a href="/faq/ask/">\1</a>', t, count=1, flags=re.I)
    t = t.replace('our fictional example family', '<a href="/mustermann-vandersample/">our fictional example family</a>')
    return t

def paras(a):
    # A block whose lines all start with "- " is a list of steps (founder, 14 Dec 2026: how-to answers show how).
    out = []
    for p in a.split('\n\n'):
        p = p.strip()
        if not p:
            continue
        lines = p.split('\n')
        if all(l.startswith('- ') for l in lines):
            out.append('<ol class="steps">%s</ol>' % ''.join('<li>%s</li>' % linkify(l[2:].strip()) for l in lines))
        else:
            out.append('<p>%s</p>' % linkify(p))
    return ''.join(out)

# The "Tell us" button tag is part of the template (tools/feedback/feedback_install.py adds it to hand-made pages);
# without it a rebuild would drop the button from every Help page.
def page(title, desc, body, sub, canonical, home=False):
    bar = '<div class="sub">%s</div>' % sub if home else '<nav class="sub" aria-label="Help">%s</nav>' % sub
    return '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<script src="/assets/feedback/ff-feedback.js" defer></script>
<title>%s</title>
<meta name="description" content="%s">
<link rel="canonical" href="https://fourfrogs.family%s">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/faq/faq.css?v=CSSV">
</head>
<body class="faq">
<a class="skip" href="#main">Skip to the questions</a>
<header class="top"><a class="mark" href="/">Four Frogs Family</a>
<div class="top-r"><button type="button" class="lt-btn" aria-pressed="false" hidden><span aria-hidden="true">A+</span><span class="ltt"> Larger text</span></button><a class="home" href="/">Home</a></div></header>
%s<main id="main" class="%s">
%s
<p class="bigger">Your family is part of something bigger.</p>
%s</main>
<script src="/faq/faq.js?v=JSV" defer></script>
<script src="/assets/engine/%s/ff-footer.js" defer></script>
</body>
</html>
''' % (esc(title), esc(desc), canonical, '' if home else bar + '\n', 'home' if home else 'wrap', bar + '\n<div class="wrap">' + body if home else body, '</div>\n' if home else '', FOOT_TAG)

def card(href, title, text, h='h3'):
    return '<li><a class="card" href="%s"><%s>%s</%s><span>%s</span></a></li>' % (href, h, esc(title), h, esc(text))

ASK = '<a class="btn ask-us" href="/faq/ask/">Ask us</a>'   # the same place on every Help page

def back(href, label, printable=False, ask=True):
    s = '<a class="back" href="%s"><span aria-hidden="true">\u2190</span> <span class="bt"><span class="pw">Back to </span>%s</span></a><span class="sp"></span>' % (href, esc(label))
    if printable:
        s += '<button type="button" class="print" hidden>Print<span class="pw"> answer</span></button>'
    return s + (ASK if ask else '')

import sys; sys.dont_write_bytecode = True   # no __pycache__: the site copy publish loop stops on any unexpected file
import sys as _sys; _sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'tools')); import site_header
def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if path.endswith('index.html'): text = site_header.apply(os.path.relpath(path, site_header.ROOT), text)   # the shared main-site header
    open(path, 'w', encoding='utf-8').write(text)

def main():
    if os.path.isdir(OUT):
        for name in os.listdir(OUT):
            p = os.path.join(OUT, name)
            if os.path.isdir(p): shutil.rmtree(p)
            elif name.endswith('.html'): os.remove(p)
    # landing
    index = [dict({'t': q['q'], 's': summary(q['a'], q), 'u': q['url'], 'p': q['topic'], 'k': q['a']}, **({'o': q['also']} if q.get('also') else {})) for q in PUB]
    tasks = ''.join('<li><a class="task" href="%s">%s</a></li>' % (BYID[i]['url'], esc(lab)) for lab, i in TASKS if i in BYID)   # a hidden answer drops out of the list
    follow = '<a href="%s">Follow up</a>' % BYID[FOLLOW]['url'] if FOLLOW in BYID else ''
    topics = ''.join('<li><a class="pill" href="/faq/%s/">%s</a></li>' % (TSLUG[t], esc(t)) for t, _ in TOPICS)
    # Results open between the search and the tasks; the tasks and topics stay on the page (they used to vanish).
    body = ('<form class="search" role="search" hidden><label for="q">Search Help</label>'
            '<input id="q" type="search" placeholder="Try \u2018password\u2019" autocomplete="off"><button type="submit">Search</button></form>'
            '<section id="results" class="results" aria-labelledby="res-h" hidden><div class="res-top"><h2 id="res-h" tabindex="-1">Matching answers</h2><button type="button" class="clear">Clear search</button></div><p class="count" role="status"></p><ul class="cards one"></ul></section>'
            '<ul class="tasks">%s</ul>'
            '<p class="ways">%s<a href="/faq/what-happens-if/">What happens if\u2026</a><a href="/resources/">Helpful guides</a></p>'
            '<section id="topics" aria-labelledby="top-h"><h2 id="top-h">Browse all topics</h2><ul class="pills">%s</ul></section>'
            '<script type="application/json" id="faq-index">%s</script>') % (tasks, follow, topics, json.dumps(index, ensure_ascii=False).replace('<', '\\u003c'))   # every < escaped: '<!--<script' in an answer must not break the page (06 F-sc-a)
    sub = '<h1 class="ph">Help</h1><span class="sp"></span>' + ASK
    write(os.path.join(OUT, 'index.html'), page('Help and questions | Four Frogs Family', 'Find answers about the waitlist, using this site, and looking after family photos, records, and stories.', body, sub, '/faq/', True))
    # topics and the What happens if page
    groups = [(t, d, TSLUG[t], [q for q in PUB if q['topic'] == t]) for t, d in TOPICS]
    groups.append((WHI[0], WHI[1], 'what-happens-if', [q for q in PUB if q['whi']]))
    for t, d, s, qs in groups:
        body = '<h1 class="ph">%s</h1><ul class="cards two">%s</ul>' % (esc(t), ''.join(card(q['url'], q['q'], summary(q['a'], q), 'h2') for q in qs))
        write(os.path.join(OUT, s, 'index.html'), page('%s | Help | Four Frogs Family' % t.rstrip('\u2026'), d, body, back('/faq/', 'Help'), '/faq/%s/' % s))
    # articles
    for q in PUB:
        same = [x for x in PUB if x['topic'] == q['topic'] and x is not q]
        k = same.index(next((x for x in same if PUB.index(x) > PUB.index(q)), same[0])) if same else 0
        rel = (same[k:] + same[:k])[:2]
        # Compact row (founder, 14 Dec 2026): the question is a slim h1, not a big serif title; the topic link above it
        # repeated the Back button in the row above, so it is gone (say it once).
        body = ('<article class="answer"><h1 class="ph q">%s</h1>%s'
                '<p class="teach"><a href="/faq/ask/?about=%s">Correct this answer</a></p></article>'
                '<section class="related" aria-labelledby="rel-h"><h2 id="rel-h">Related help</h2><ul class="cards two">%s</ul><p class="ways"><a href="/faq/%s/">All of %s</a></p></section>') % (
            esc(q['q']), paras(q['a']), q['slug'], ''.join(card(x['url'], x['q'], summary(x['a'], x)) for x in rel), TSLUG[q['topic']], esc(q['topic']))
        write(os.path.join(OUT, 'q', q['slug'], 'index.html'), page('%s | Help | Four Frogs Family' % q['q'], describe(q), body, back('/faq/', 'Help', True), q['url']))
    # ask
    # One message box. The button opens an email draft, and says so first; a correction carries the answer's name (Council 2 Jan 2027).
    names = json.dumps({q['slug']: q['q'] for q in PUB}, ensure_ascii=False).replace('<', '\\u003c')
    body = ('<section class="ask"><h1 class="ph">Ask us</h1>'
            '<form id="ask" class="askf" action="mailto:%s" method="get" novalidate>'
            '<p id="ask-about" class="about" hidden>About: <b></b> <button type="button" class="clear">Remove title</button></p>'
            '<p><label for="ask-msg">Your message</label><textarea id="ask-msg" name="body" rows="6" required aria-describedby="ask-h"></textarea></p>'
            '<p id="ask-err" class="err" role="alert" hidden>Write a few words so we know what you need.</p>'
            '<p id="ask-h" class="hint">Please leave out passwords, sign-in codes, payment details and private family records. You don\u2019t need an account to ask for a name or photo to be removed, or to ask about a relative who has died.</p>'
            '<p class="hint">This opens your email app with your words filled in. Send the email there.</p>'
            '<p class="act"><button type="submit" class="btn">Write an email</button></p>'
            '<p class="addr">Or write to <a href="mailto:%s">%s</a> <button type="button" class="clear copy" hidden>Copy address</button> <span class="copied" role="status"></span></p>'
            '</form><script type="application/json" id="ask-names">%s</script></section>') % (EMAIL, EMAIL, EMAIL, names)
    write(os.path.join(OUT, 'ask', 'index.html'), page('Ask us | Four Frogs Family', 'Email a question to the Four Frogs Family team. No account is required.', body, back('/faq/', 'Help', ask=False), '/faq/ask/'))
    # The Help pages' own list for search engines, rebuilt here so a hidden or new question never leaves it out of date.
    # robots.txt names it beside /sitemap.xml (tools/sitemap.py writes that one, for every other page).
    urls = ['/faq/'] + ['/faq/%s/' % g[2] for g in groups] + [q['url'] for q in PUB] + ['/faq/ask/']
    write(os.path.join(OUT, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
          + ''.join('  <url><loc>https://fourfrogs.family%s</loc></url>\n' % u for u in urls) + '</urlset>\n')
    # version tags for the shared css/js
    import hashlib
    cv = hashlib.sha1(open(os.path.join(OUT, 'faq.css'), 'rb').read()).hexdigest()[:8]
    jv = hashlib.sha1(open(os.path.join(OUT, 'faq.js'), 'rb').read()).hexdigest()[:8]
    n = 0
    for dp, _, fs in os.walk(OUT):
        for f in fs:
            if f == 'index.html':
                p = os.path.join(dp, f); t = open(p, encoding='utf-8').read()
                open(p, 'w', encoding='utf-8').write(t.replace('CSSV', cv).replace('JSV', jv)); n += 1
    # What the founder admin edits (/admin/ > Content & site > Help answers): published questions only.
    # Same words as the pages; held answers never leave the repository.
    qs = [{'id': q['id'], 'q': q['q'], 'a': q['a'], 'sum': q.get('sum', ''), 'topic': q['topic'], 'url': q['url'], 'edit': q.get('edit', 0)} for q in PUB]
    write(os.path.join(OUT, 'questions.json'), json.dumps({'questions': qs}, ensure_ascii=False, indent=0) + '\n')
    print('pages', n, 'questions', len(PUB), 'held', len(BANK) - len(PUB), 'footer', FOOT_TAG)

main()
