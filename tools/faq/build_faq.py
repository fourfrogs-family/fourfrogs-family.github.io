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

FEATURED = [   # (label, bank id, summary) from the founder handoff
    ('Do I need a family tree?', '03', 'No. Start with one photograph, one name, or a story you’ve heard a dozen times.'),
    ('Can I keep a recipe?', 'M16', 'Yes\u2014handwriting, substitutions, and who made it matter too.'),
    ('Should I photograph the back?', 'M09', 'Please do. Names, dates, and studio stamps tell its story.'),
    ('Why show migrations on a globe?', 'M32', 'Let\u2019s see where curiosity takes us across borders and time.'),
    ('Can I start with one name?', 'M06', 'Start with what you already have and what you\u2019d like to know.'),
    ('How much will it cost?', '07', None),   # None: card uses bank 'sum' = the answer's own first sentence, same words (founder 10 Dec: same answer everywhere; 14 Dec: cards keep one size)
]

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
def page(title, desc, body, sub, canonical):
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
<nav class="sub" aria-label="Help">%s</nav>
<main id="main" class="wrap">
%s
<p class="bigger">Your family is part of something bigger.</p>
</main>
<script src="/faq/faq.js?v=JSV" defer></script>
<script src="/assets/engine/%s/ff-footer.js" defer></script>
</body>
</html>
''' % (esc(title), esc(desc), canonical, sub, body, FOOT_TAG)

def card(href, title, text, h='h3'):
    return '<li><a class="card" href="%s"><%s>%s</%s><span>%s</span></a></li>' % (href, h, esc(title), h, esc(text))

def fallback():
    return ('<section class="help" aria-labelledby="help-h"><h2 id="help-h">Still looking for something specific?</h2>'
            '<a class="btn" href="/faq/ask/">Send us a question</a></section>')

def back(href, label, printable=False):
    s = '<a class="back" href="%s"><span aria-hidden="true">\u2190</span> <span class="bt">%s</span></a>' % (href, esc(label))
    if printable:
        s += '<button type="button" class="print" hidden>Print this guide</button>'
    return s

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
    index = [{'t': q['q'], 's': summary(q['a'], q), 'u': q['url'], 'k': q['topic'] + ' ' + q['a']} for q in PUB]
    feat = ''.join(card(BYID[i]['url'], lab, s or summary(BYID[i]['a'], BYID[i])) for lab, i, s in FEATURED if i in BYID)   # a hidden question drops out of the front row
    topics = ''.join('<li><a class="pill" href="/faq/%s/">%s</a></li>' % (TSLUG[t], esc(t)) for t, _ in TOPICS)
    # Founder correction 14 Dec 2026 (Design Bible 04 §1, §2.4): compact h1 row, no lede; the first choice follows at once.
    body = ('<h1 class="ph">How can we help?</h1>'
            '<section id="results" class="results" aria-labelledby="res-h" hidden><h2 id="res-h">Matching questions</h2><p class="count" aria-live="polite"></p><ul class="cards one"></ul></section>'
            '<div id="browse">'
            '<section aria-labelledby="feat-h"><h2 id="feat-h">Questions people ask first</h2><ul class="cards three">%s</ul></section>'
            '<section aria-labelledby="top-h"><h2 id="top-h">Browse by topic</h2><ul class="pills">%s</ul></section>'
            '</div>%s'
            '<script type="application/json" id="faq-index">%s</script>') % (feat, topics, fallback(), json.dumps(index, ensure_ascii=False).replace('<', '\\u003c'))   # every < escaped: '<!--<script' in an answer must not break the page (06 F-sc-a)
    sub = ('<form class="search" role="search" hidden><label for="q">Search help</label>'
           '<input id="q" type="search" placeholder="Try \u2018old photos\u2019 or \u2018waitlist\u2019" autocomplete="off"></form>'
           '<a class="pill whi" href="/faq/what-happens-if/">What happens if\u2026</a>')
    write(os.path.join(OUT, 'index.html'), page('Help and questions | Four Frogs Family', 'Find answers about the waitlist, using this site, and looking after family photos, records, and stories.', body, sub, '/faq/'))
    # topics and the What happens if page
    groups = [(t, d, TSLUG[t], [q for q in PUB if q['topic'] == t]) for t, d in TOPICS]
    groups.append((WHI[0], WHI[1], 'what-happens-if', [q for q in PUB if q['whi']]))
    for t, d, s, qs in groups:
        body = '<h1 class="ph">%s</h1><ul class="cards two">%s</ul>%s' % (esc(t), ''.join(card(q['url'], q['q'], summary(q['a'], q), 'h2') for q in qs), fallback())
        write(os.path.join(OUT, s, 'index.html'), page('%s | Help | Four Frogs Family' % t.rstrip('\u2026'), d, body, back('/faq/', 'Back to all questions'), '/faq/%s/' % s))
    # articles
    for q in PUB:
        same = [x for x in PUB if x['topic'] == q['topic'] and x is not q]
        k = same.index(next((x for x in same if PUB.index(x) > PUB.index(q)), same[0])) if same else 0
        rel = (same[k:] + same[:k])[:2]
        # Compact row (founder, 14 Dec 2026): the question is a slim h1, not a big serif title; the topic link above it
        # repeated the Back button in the row above, so it is gone (say it once).
        body = ('<article class="answer"><h1 class="ph q">%s</h1>%s'
                '<p class="teach"><a href="/faq/ask/">Suggest a correction</a></p></article>'
                '<section class="related" aria-labelledby="rel-h"><h2 id="rel-h">Related questions</h2><ul class="cards two">%s</ul></section>') % (
            esc(q['q']), paras(q['a']), ''.join(card(x['url'], x['q'], summary(x['a'], x)) for x in rel))
        write(os.path.join(OUT, 'q', q['slug'], 'index.html'), page('%s | Help | Four Frogs Family' % q['q'], describe(q), body, back('/faq/%s/' % TSLUG[q['topic']], 'Back to %s' % q['topic'], True), q['url']))
    # ask
    opts = ''.join('<option>%s</option>' % esc(t) for t, _ in TOPICS)
    body = ('<section class="ask"><h1 class="ph">Send us a question</h1><p class="ask-note">Tell us which page you were on and what you were trying to do. Please leave out passwords, sign-in codes, payment details, and private family records.</p>'
            '<form id="ask" class="askf" action="mailto:%s" method="get" novalidate>'
            '<p><label for="ask-topic">What do you need help with?</label><select id="ask-topic" name="topic">%s</select></p>'
            '<p><label for="ask-name">Your name (optional)</label><input id="ask-name" name="name" type="text" autocomplete="name"></p>'
            '<p><label for="ask-email">Email address where we can reply</label><input id="ask-email" name="email" type="email" autocomplete="email"></p>'
            '<p><label for="ask-msg">Tell us what happened or what you need</label><textarea id="ask-msg" name="message" rows="6"></textarea></p>'
            '<div class="reassure"><p>You do not need an account to ask for a name or photo to be removed, or to ask about a relative who has died.</p></div>'
            '<p class="act"><button type="submit" class="btn">Open email draft</button></p>'
            '<p class="addr">This opens a draft in your own email app with your note filled in. Nothing is sent until you send it there. Or write to us directly at <a href="mailto:%s">%s</a>.</p>'
            '</form></section>') % (EMAIL, opts, EMAIL, EMAIL)
    write(os.path.join(OUT, 'ask', 'index.html'), page('Send us a question | Four Frogs Family', 'Email a question to the Four Frogs Family team. No account is required.', body, back('/faq/', 'Back to all questions'), '/faq/ask/'))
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
