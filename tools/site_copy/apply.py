#!/usr/bin/env python3
"""Apply the founder's saved admin edits to the Help answers bank (tools/faq/bank.json).

Halley, 15 Dec 2026: "i want to be able to edit the support FAQs from my admin dashboard. Same with all
site copy." She picked "Save, site updates itself" (card, 15 Dec 2026). Edits are saved in the
family-archive database (platform migration 0033, table site_copy_edit: founder-only, append-only).
The scheduled job .github/workflows/site-copy.yml reads the latest edit per item and runs:

    python3 -I tools/site_copy/apply.py edits.json      # rewrites tools/faq/bank.json if anything is new
    python3 -I tools/faq/build_faq.py                   # rebuilds /faq/

edits.json is a list of {id, item, title, body, summary, shown, created_at}, one (the latest) per item.

Rules:
  * Only items named faq/<an id already in bank.json> are applied. Anything else is reported and skipped.
  * An edit is applied once: the bank entry remembers the edit id ("edit"). A later change made by a pull
    request is never overwritten by an older admin edit; a newer admin edit always wins.
  * Before a question's wording changes, its web address is pinned ("slug"), so old links keep working.
  * Held answers (publish=false, never edited from admin) are never published from here.
  * Text is plain text: the builder escapes everything. Line breaks are kept ("- " lines become steps).
Prints one line per applied item; prints nothing and leaves the bank untouched when nothing is new.
"""
import json, re, sys

BANK = 'tools/faq/bank.json'
LIMITS = {'title': 200, 'body': 4000, 'summary': 300}


def slug(s):   # same as tools/faq/build_faq.py (curly quotes are removed there too)
    s = s.lower().replace('’', '').replace("'", '').replace('‘', '')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def clean(v, field):
    if v is None:
        return None
    v = str(v).replace('\r\n', '\n').replace('\r', '\n')
    if re.search(r'[\x00-\x09\x0b-\x1f\x7f]', v):
        raise ValueError('control character in %s' % field)
    v = v.strip()
    if len(v) > LIMITS[field]:
        raise ValueError('%s too long' % field)
    return v


def main(path):
    edits = json.load(open(path, encoding='utf-8'))
    bank = json.load(open(BANK, encoding='utf-8'))
    byid = {q['id']: q for q in bank}
    done, skipped = [], []
    for e in sorted(edits, key=lambda e: int(e['id'])):
        m = re.fullmatch(r'faq/([A-Za-z0-9]{1,8})', e.get('item') or '')
        q = byid.get(m.group(1)) if m else None
        if q is None:
            skipped.append('%s (no such question)' % e.get('item')); continue
        if int(e['id']) <= int(q.get('edit', 0)):
            continue
        if not q.get('publish') and 'edit' not in q:
            skipped.append('%s (held answer: publish it by pull request, not from admin)' % e['item']); continue
        try:
            title, body, summ = clean(e.get('title'), 'title'), clean(e.get('body'), 'body'), clean(e.get('summary'), 'summary')
        except ValueError as err:
            skipped.append('%s (%s)' % (e['item'], err)); continue
        if title == '' or body == '':
            skipped.append('%s (empty question or answer)' % e['item']); continue
        if title is not None and title != q['q'] and not q.get('slug'):
            q['slug'] = slug(q['q'])
        if title is not None:
            q['q'] = title
        if body is not None:
            q['a'] = body
        if summ is not None:
            if summ:
                q['sum'] = summ
            else:
                q.pop('sum', None)
        q['publish'] = bool(e.get('shown', True))
        q['edit'] = int(e['id'])
        q['edited_at'] = e.get('created_at')
        done.append('%s (edit %s%s)' % (e['item'], e['id'], '' if q['publish'] else ', hidden'))
    for s in skipped:
        print('skipped: ' + s, file=sys.stderr)
    if done:
        with open(BANK, 'w', encoding='utf-8') as f:
            json.dump(bank, f, ensure_ascii=False, indent=1)
            f.write('\n')
        print('\n'.join(done))


if __name__ == '__main__':
    main(sys.argv[1])
