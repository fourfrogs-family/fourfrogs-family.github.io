#!/usr/bin/env python3
"""Build /assets/codeword/codewords.js: the family codeword box on the homepage.

A family codeword only ROUTES a visitor to an archive's normal front door (RC03):
it is not a sign-in and grants nothing. The archive page keeps its own rules.

What is published: a site salt and a fixed number of sealed entries (real ones plus
random decoys, shuffled). Each real entry is
    id  = first 16 bytes of PBKDF2-SHA256(codeword, salt, ITER, 48)
    key = last 32 bytes of the same
    ct  = AES-256-GCM(key, iv, path)
so the file does not list which archives exist, how many there are, or any codeword.
Someone who guesses a codeword offline learns only a path that is already public.

Codewords never go in the repository. Keep them in a private JSON file:
    {"codeword one": "/georgeson-hiam/", "codeword two": "/harris-ledford-archive/"}
Usage:
    python3 -I tools/codeword/build_codewords.py PRIVATE.json        # writes assets/codeword/codewords.js
    python3 -I tools/codeword/build_codewords.py --check PRIVATE.json  # every codeword opens its path
"""
import json, os, re, secrets, sys, unicodedata, hashlib, random
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

ITER = 250000
PAD = 64           # paths are padded with spaces to this many bytes
SLOTS = 32          # published entries, real + decoys (hides how many families there are)
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'codeword', 'codewords.js')
PATH_OK = re.compile(r'^/[a-z0-9][a-z0-9\-]*/(#[a-z]+)?$')  # an archive front door or a card route (Security 15 Dec): never a deep page
# Family words (C1 Christmas brief, 15 Dec 2026): short surnames like "Hiam" may route ONLY to a printed card route,
# which is already public on the card; a starting view after # is allowed. Real codewords keep the 8+ rule.
ALIAS_OK = re.compile(r'^/(hiam|georgeson|clint|berg|rosenow|harris|ledford|gibson|lunsford|hiam-berg|georgeson-rosenow|harris-lunsford|ledford-gibson)/(#[a-z]+)?$')


def norm(s):
    """Same as ff-codeword.js: NFKD, drop marks, lower case, keep letters and digits of any script."""
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.category(c).startswith('M')).lower()
    return ''.join(c for c in s if unicodedata.category(c)[0] in 'LN')


def derive(word, salt):
    dk = hashlib.pbkdf2_hmac('sha256', norm(word).encode('utf-8'), salt, ITER, 48)
    return dk[:16], dk[16:]


def load(p):
    d = json.load(open(p, encoding='utf-8'))
    seen = set()
    for w, path in d.items():
        n = norm(w)
        if len(n) < 8 and not ALIAS_OK.match(path):
            sys.exit('codeword too short (needs 8+ letters/digits; shorter family words only open a card route): %r' % w)
        if len(n) < 3:
            sys.exit('family word too short: %r' % w)
        if n in seen:
            sys.exit('two codewords are the same once spaces/case are ignored: %r' % w)
        seen.add(n)
        if not PATH_OK.match(path) or len(path) > PAD:
            sys.exit('path must be an archive front door like /georgeson-hiam/: %r' % path)
    if len(d) > SLOTS:
        sys.exit('more than %d codewords: raise SLOTS' % SLOTS)
    return d


def build(d):
    salt = secrets.token_bytes(16)
    rows = []
    for w, path in d.items():
        i, k = derive(w, salt)
        iv = secrets.token_bytes(12)
        plain = path.encode().ljust(PAD)   # every entry the same length, so sizes give nothing away
        rows.append([i.hex(), iv.hex(), AESGCM(k).encrypt(iv, plain, None).hex()])
    while len(rows) < SLOTS:   # decoys: random bytes the same shape as a real entry
        rows.append([secrets.token_hex(16), secrets.token_hex(12), secrets.token_hex(PAD + 16)])
    random.SystemRandom().shuffle(rows)
    body = json.dumps({'v': 1, 'iter': ITER, 'salt': salt.hex(), 'e': rows}, separators=(',', ':'))
    js = ('/* Family codewords (homepage box). Sealed entries only: no codewords, no list of archives.\n'
          '   Built by tools/codeword/build_codewords.py. A codeword routes to an archive front door; it grants no access (RC03). */\n'
          'window.FF_CODEWORDS=' + body + ';\n')
    open(OUT, 'w', encoding='utf-8').write(js)
    print('wrote', os.path.relpath(OUT), '(%d real, %d decoys)' % (len(d), SLOTS - len(d)))


def check(d):
    src = open(OUT, encoding='utf-8').read()
    data = json.loads(src.split('window.FF_CODEWORDS=', 1)[1].rstrip().rstrip(';'))
    salt = bytes.fromhex(data['salt'])
    assert data['iter'] == ITER and len(data['e']) == SLOTS, 'slot count/iterations changed'
    bad = 0
    for w, path in d.items():
        i, k = derive(w, salt)
        hit = [r for r in data['e'] if r[0] == i.hex()]
        got = AESGCM(k).decrypt(bytes.fromhex(hit[0][1]), bytes.fromhex(hit[0][2]), None).decode().rstrip(' ') if hit else None
        ok = got == path
        bad += not ok
        print('PASS' if ok else 'FAIL', path)
    for probe in ['wrong', 'smith', 'family', 'password', '']:
        i, _ = derive(probe or 'x', salt)
        if any(r[0] == i.hex() for r in data['e']):
            bad += 1; print('FAIL a probe matched')
    text = src.lower()
    for leak in ['georgeson', 'harris', 'ledford', 'hiam', 'mustermann'] + [norm(w) for w in d]:
        if leak and leak in text.split('*/', 1)[1]:
            bad += 1; print('FAIL file mentions', leak)
    print('ALL PASS' if not bad else '%d FAIL' % bad)
    return bad


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        sys.exit(__doc__)
    if a[0] == '--check':
        sys.exit(1 if check(load(a[1])) else 0)
    build(load(a[0]))
