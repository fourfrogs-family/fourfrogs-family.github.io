#!/usr/bin/env python3
"""Pre-push check: pages don't explain themselves (founder, 6 Dec 2026, 3:10 pm: "everything is always explaining itself
and it shouldn't. site wide."; 3:39 pm: no headers and subheaders like "The chapters / Use the arrows, or pick a
chapter…"). Proposal: claude/rules-proposed-no-self-explaining.md.

Flags visible text on brand pages that
  1. tells the visitor how to use the page ("Tap…", "Pick a…", "Use the arrows", "Click…", "Scroll…", "Drag…",
     "Open one to…", "Press…", "Swipe…", "Hover…");
  2. announces something missing or held back ("coming soon", "more to come", "not ready", "waiting for", "preview");
  3. is a heading immediately followed by a one-line helper paragraph (the header-plus-subheader pattern).
Screen-reader-only text (class "sr", "sr-only", "visually-hidden") and aria labels are not checked.
Honesty labels (fictional archive lines) are content and are not flagged.

    python3 -I tools/self_explaining_check.py              # every page in the repo root and one folder down
    python3 -I tools/self_explaining_check.py about/index.html silly-gilly/index.html
Exit 1 if anything is found. It changes nothing.
"""
import glob, html, re, sys
from html.parser import HTMLParser

INSTRUCT = re.compile(r"(^|[.!?]\s+|\?\s*)(tap|click|pick|choose|select|press|swipe|scroll|drag|hover|use the arrows|"
                      r"open (one|any|a card)|start with|try)\b", re.I)   # imperative at the start of a sentence
MISSING = re.compile(r"\b(coming soon|more (chapters |pages )?to come|not ready|waiting (for|on)|for now|preview|"
                     r"isn['’]t built|not built yet|we['’]ll add)\b", re.I)
HIDDEN = {'sr', 'sr-only', 'visually-hidden', 'skip'}
SKIP_TAGS = {'script', 'style', 'svg', 'title', 'noscript', 'button', 'a', 'label', 'option', 'textarea'}


class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack, self.blocks, self.cur = [], [], None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = set((a.get('class') or '').split())
        hidden = bool(cls & HIDDEN) or 'hidden' in a or a.get('aria-hidden') == 'true'
        parent_hidden = self.stack[-1][1] if self.stack else False
        skip = (self.stack[-1][2] if self.stack else False) or tag in SKIP_TAGS
        if tag in ('br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'use', 'path', 'circle', 'rect', 'line', 'ellipse'):
            return
        self.stack.append((tag, hidden or parent_hidden, skip))
        if tag in ('h1', 'h2', 'h3', 'p', 'li') and not (hidden or parent_hidden) and not skip:
            self.cur = [tag, '']
            self.blocks.append(self.cur)

    def handle_endtag(self, tag):
        while self.stack:
            t = self.stack.pop()
            if t[0] == tag:
                break
        if tag in ('h1', 'h2', 'h3', 'p', 'li'):
            self.cur = None

    def handle_data(self, d):
        if self.cur is not None and self.stack and not self.stack[-1][2]:
            self.cur[1] += d


def check(path):
    p = P()
    p.feed(open(path, encoding='utf-8').read())
    blocks = [(t, ' '.join(x.split())) for t, x in p.blocks if x.strip()]
    found = []
    for i, (t, x) in enumerate(blocks):
        if INSTRUCT.search(x):
            found.append('tells the visitor how to use it: "%s"' % x[:110])
        if MISSING.search(x):
            found.append('announces something missing: "%s"' % x[:110])
        if t in ('h2', 'h3') and i + 1 < len(blocks) and blocks[i + 1][0] == 'p' and len(blocks[i + 1][1]) < 160 \
                and (INSTRUCT.search(blocks[i + 1][1]) or MISSING.search(blocks[i + 1][1])):
            found.append('heading plus helper line: "%s" / "%s"' % (x[:50], blocks[i + 1][1][:80]))
    return found


paths = sys.argv[1:] or sorted(glob.glob('*.html') + glob.glob('*/index.html'))
bad = 0
for f in paths:
    r = check(f)
    if r:
        bad += len(r)
        print(f)
        for line in dict.fromkeys(r):
            print('  ' + line)
print('%d finding(s)' % bad)
sys.exit(1 if bad else 0)
