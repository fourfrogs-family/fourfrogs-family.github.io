"""Spike: put a one-person dataset into the example archive's StoryMap engine. Test data only; not published."""
import re, json, sys
src, dst, data = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
s = open(src, encoding='utf-8').read()
def span(name):
    m = re.search(r'\b(?:const|let|var) ' + name + r'\s*=\s*', s)
    if not m: raise SystemExit('missing ' + name)
    i = m.end(); open_ch = s[i]; close_ch = {'[': ']', '{': '}'}[open_ch]
    depth = 0; j = i; q = None; esc = False
    while True:
        c = s[j]
        if q:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == q: q = None
        elif c in '"\'`': q = c
        elif c == '/' and s[j+1] == '/': j = s.index('\n', j); continue
        elif c == open_ch: depth += 1
        elif c == close_ch:
            depth -= 1
            if depth == 0: return i, j + 1
        j += 1
for name, val in [(k, v) for k, v in data.items() if not k.startswith("_")]:
    i, j = span(name)
    s = s[:i] + json.dumps(val, ensure_ascii=False, indent=1) + s[j:]
open(dst, 'w', encoding='utf-8').write(s); print('wrote', dst)
