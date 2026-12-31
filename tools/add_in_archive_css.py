#!/usr/bin/env python3
"""Builds add/add-in-archive.css: the Add something look (account/account.css + add/add.css) scoped to .ff-add-in,
so a family archive's own add.html can show the form inside the archive's header and colours.

Halley, 26 Dec 2026: "when i click on 'add something' i go to admin view, i need to stay in this view, yes?"
The archive page keeps its own header, menu, footer and fonts; only what sits inside <div class="ff-add-in"> takes
these rules. The archive look is light, so the scope pins color-scheme: light. The company page's own top bar and
side rail rules are left out (the archive has its own header).

  python3 tools/add_in_archive_css.py          write add/add-in-archive.css
  python3 tools/add_in_archive_css.py --check  exit 1 if it is out of date

Re-run after any change to account/account.css or add/add.css.
"""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = [os.path.join(ROOT, 'account', 'account.css'), os.path.join(ROOT, 'add', 'add.css')]
OUT = os.path.join(ROOT, 'add', 'add-in-archive.css')
S = '.ff-add-in'
DROP = re.compile(r'(^|[\s>+~,])(\.top|\.brand|\.rail|nav\.rail|\.shell|#menuBtn|\.skip|\.who|\.alert)\b')


def strip_comments(css):
    return re.sub(r'/\*.*?\*/', '', css, flags=re.S)


def blocks(css):
    """Yield (prelude, body) for each top-level block."""
    i, n = 0, len(css)
    while i < n:
        j = css.find('{', i)
        if j < 0:
            return
        pre = css[i:j].strip()
        depth, k = 1, j + 1
        while k < n and depth:
            if css[k] == '{':
                depth += 1
            elif css[k] == '}':
                depth -= 1
            k += 1
        yield pre, css[j + 1:k - 1]
        i = k


def scope_sel(sel):
    sel = sel.strip()
    if not sel or DROP.search(sel):
        return None
    if sel.startswith('html.ff-big'):
        return None                     # the archive page has its own Bigger text
    for root in (':root[data-theme=light]', ':root[data-theme=dark]', ':root[data-density=roomy]'):
        if sel.startswith(root):
            return None
    sel = re.sub(r'^(:root|html|body)(\.add)?(?=$|[\s:>.\[#])', S, sel)
    if sel.startswith(S):
        return sel
    if sel == '*':
        return S + ' *'
    return S + ' ' + sel


def scope(css):
    out = []
    for pre, body in blocks(css):
        if pre.startswith('@media') or pre.startswith('@supports'):
            inner = scope(body)
            if inner.strip():
                out.append(pre + '{' + inner + '}')
            continue
        if pre.startswith('@'):
            continue                    # @font-face etc. stay with the archive
        sels = [s for s in (scope_sel(x) for x in pre.split(',')) if s]
        if sels:
            out.append(','.join(sels) + '{' + body.strip() + '}')
    return '\n'.join(out)


def build():
    head = ('/* Built by tools/add_in_archive_css.py from account/account.css + add/add.css: the Add something form inside a\n'
            '   family archive page (Halley 26 Dec 2026: stay in the archive\'s own view). Do not edit by hand. */\n')
    pin = S + '{color-scheme:light;color:var(--ink);font:16px/1.45 Inter,system-ui,sans-serif}\n'
    # on phones and tablets the archive's own tab bar is fixed at the bottom: the two buttons sit just above it, at the same
    # height whether the tab bar is showing or put away, and Tell us waits at the end of the page instead of floating over a field
    pin += 'html.ff-bar-on{scroll-padding-bottom:120px}html.ff-bar-on body{padding-bottom:104px}\n'
    pin += '@media (max-width:899px){html.ffs-has-tabs:not(.ffs-tabs-off) ' + S + ' .bar{bottom:var(--ffs-tabh,64px);padding-bottom:8px}'
    pin += 'html.ffs-has-tabs.ffs-tabs-off ' + S + ' .bar{padding-bottom:calc(var(--ffs-tabh,64px) + 8px)}'
    pin += 'html.ff-bar-on.ffs-has-tabs{scroll-padding-bottom:calc(var(--ffs-tabh,64px) + 120px)}html.ff-bar-on.ffs-has-tabs body{padding-bottom:calc(var(--ffs-tabh,64px) + 104px)!important}'
    pin += 'html.ff-bar-on .fffb:not(.dock){position:static!important;width:max-content;margin:16px auto}}\n'
    body = '\n'.join(scope(strip_comments(open(f, encoding='utf-8').read())) for f in SRC)
    return head + body.replace(S + '{color-scheme:light dark;', S + '{') + '\n' + pin


def main():
    new = build()
    old = open(OUT, encoding='utf-8').read() if os.path.exists(OUT) else ''
    if '--check' in sys.argv:
        if new != old:
            print('add_in_archive_css: out of date'); sys.exit(1)
        print('add_in_archive_css: up to date'); return
    if new != old:
        open(OUT, 'w', encoding='utf-8').write(new)
    print('add_in_archive_css: %s (%d bytes)' % ('written' if new != old else 'unchanged', len(new)))


if __name__ == '__main__':
    main()
