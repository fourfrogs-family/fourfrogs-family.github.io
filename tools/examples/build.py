"""Build examples/<slug>/index.html for each audience example from its data.js page block.
Run: python3 tools/examples/build.py  (from the repo root). Pages are noindex until Counsel, 06 and the founder clear them."""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
EX = ROOT / 'examples'
CARDS = [  # same order and wording as the waitlist page cards
  ('families', 'Families', 'Photographs, letters, recipes and the stories behind them.', '/mustermann-vandersample/'),
  ('cemeteries', 'Cemeteries', 'Burial records, memorials and the people they remember.', None),
  ('historic-homes', 'Historic homes', 'The people who lived there and how the building changed.', None),
  ('churches', 'Churches', 'Registers, community histories and shared traditions.', None),
  ('museums', 'Museums', 'Collections and the lives connected to them.', None),
  ('libraries-archives', 'Libraries and archives', 'Local collections, newspapers and records.', None),
  ('historians-genealogists', 'Historians and genealogists', 'Research, sources and findings worth keeping together.', None),
  ('community-organizations', 'Community organizations', 'Minutes, photographs and the people who kept things going.', None),
]
FROG = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="frog" viewBox="0 0 64 62"><ellipse cx="32" cy="40" rx="24" ry="17" fill="var(--c)"/><circle cx="19" cy="22" r="9" fill="var(--c)"/><circle cx="45" cy="22" r="9" fill="var(--c)"/><circle cx="19" cy="21" r="4" fill="#f1e7cf"/><circle cx="45" cy="21" r="4" fill="#f1e7cf"/><circle cx="19" cy="21" r="2" fill="#2a1a2c"/><circle cx="45" cy="21" r="2" fill="#2a1a2c"/><path d="M21 43 Q32 51 43 43" fill="none" stroke="#2a1a2c" stroke-width="2" stroke-linecap="round"/><ellipse cx="17" cy="58" rx="8" ry="4" fill="var(--f)"/><ellipse cx="47" cy="58" rx="8" ry="4" fill="var(--f)"/></symbol></svg>'
def head(title, desc):
  return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>{title} | Four Frogs Family</title>
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<meta name="description" content="{desc}" />
<link rel="stylesheet" href="/fonts/fonts.css" />
<link rel="stylesheet" href="/examples/ex.css" />
</head>
<body>
{FROG}
<header class="top"><div class="in">
  <a class="brand" href="/"><svg width="28" height="27" viewBox="0 0 64 62" style="--c:#cad942;--f:#a9b636" aria-hidden="true"><use href="#frog"/></svg>Four Frogs Family</a>
  <nav aria-label="Main"><a href="/">Home</a><a href="/examples/">All examples</a><a href="/your-family/#waitlist">Join the waitlist</a></nav>
</div></header>
'''
NOTE = '<p class="note">An example with made-up frog families, to show what this could feel like. It isn&rsquo;t something you can use yet. <a href="/examples/">See all examples</a></p>'
TAIL = '''<section class="band" aria-labelledby="wl-h"><h2 id="wl-h">Do you hold something like this?</h2><p>We&rsquo;re still building. Join the waitlist for occasional updates and chances to give feedback.</p><div class="row"><a class="btn main" href="/your-family/#waitlist">Join the waitlist</a><a class="btn" href="/examples/">See all examples</a></div></section>
</main>
<footer class="band"></footer>
<script src="/ff-footer.js?v=32013722" defer></script>
'''
def page(slug):
  src = (EX / slug / 'data.js').read_text()
  m = re.search(r"page:\s*\{\s*kicker:\s*'([^']*)',\s*title:\s*'([^']*)',\s*sub:\s*'([^']*)'", src)
  kicker, title, sub = (s.encode().decode('unicode_escape').encode('latin-1').decode('utf-8') if '\\u' in s else s for s in m.groups())
  html = head(f'{kicker}: {title}', sub) + f'''<main>
{NOTE}
<div class="head"><p class="kicker">{kicker}</p><h1>{title}</h1><p class="sub">{sub}</p></div>
<div class="fam">
 <div class="wcol"><div id="wheelWrap"><div id="wheel" role="group" aria-label="{title}: pick a part to read about it"></div></div><nav id="list" class="list" aria-label="Everything on the wheel"></nav></div>
 <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:12px">
  <section id="dossier" class="dossier" aria-live="polite" aria-label="Record"></section>
  <section id="deck" class="deck" aria-label="Guided tour"></section>
 </div>
</div>
{TAIL}<script src="data.js"></script>
<script src="/examples/ex.js"></script>
</body>
</html>
'''
  (EX / slug / 'index.html').write_text(html)
def hub():
  items = ''.join(f'<li><a href="{url or f"/examples/{s}/"}"><strong>{t}</strong><span>{d}</span></a></li>' for s, t, d, url in CARDS)
  html = head('Examples: what could be preserved', 'Examples, with made-up frog families, of how different keepers of history could use Four Frogs Family.') + f'''<main>
{NOTE}
<div class="head"><p class="kicker">Examples</p><h1>What could be preserved?</h1><p class="sub">Pick who you are. Each example uses made-up frog families to show what keeping your history here could feel like.</p></div>
<ul class="cards">{items}</ul>
{TAIL}</body>
</html>
'''
  (EX / 'index.html').write_text(html)
for s, *_ , url in CARDS:
  if not url and (EX / s / 'data.js').exists(): page(s)
hub()
