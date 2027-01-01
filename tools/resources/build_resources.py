"""Build resources/index.html (Helpful guides) from tools/resources/resources.json.

Run from the repository root:  python3 -I tools/resources/build_resources.py
Head, header and footer are taken from privacy/index.html so the page matches the site
(and picks up its ff-footer.js tag). Released 12 Dec 2026 (founder): no noindex, not excluded.

Council redesign, 14 Dec 2026 (Halley forwarded it): presentation and information architecture only.
The resource records (names, purpose text, providers, links, costs, places, limits, dates, Counsel's
directory notice) are printed exactly as the Research Desk / Marketing / Counsel records give them.
  - one slim title row (Design Bible 04 §1; tools/compact_header_check.js), then search, place and tasks;
  - each card: title, purpose, provider, the external action; material limits (from 'surface') before the link;
  - everything else under a native Details control;
  - the place filter never hides a guide you can read anywhere (only items with 'area' are filtered),
    is never pre-set or guessed, and is not remembered;
  - a sponsored listing (none today) is labelled Advertisement, placed after editorial items, and the build
    fails if it carries no sponsor or a Four Frogs check date;
  - internal review fields (rec numbers, _note, _held, keywords) never reach the page text.
Without JavaScript the tools stay hidden and every guide is listed.
"""
import html, json, os, re, subprocess, sys

root = os.getcwd()
data = json.load(open(os.path.join(root, 'tools/resources/resources.json'), encoding='utf-8'))
src = open(os.path.join(root, 'privacy/index.html'), encoding='utf-8').read()
e = html.escape

DESC = 'Free guides for looking after family photos, papers, films and stories, and where to find a conservator.'
head = src[:src.index('</style>')]
head = re.sub(r'<title>.*?</title>', '<title>Helpful guides | Four Frogs Family</title>', head)
head = re.sub(r'<meta name="description"[^>]*>', f'<meta name="description" content="{DESC}" />', head)
head = head.replace('https://fourfrogs.family/privacy/', 'https://fourfrogs.family/resources/')
head = re.sub(r'<meta property="og:title"[^>]*>', '<meta property="og:title" content="Helpful guides | Four Frogs Family" />', head)
head = re.sub(r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{DESC}" />', head)
head = head.replace('<link rel="stylesheet" href="/fonts/fonts.css" />',
                    '<link rel="stylesheet" href="/fonts/fonts.css" />\n<link rel="stylesheet" href="/assets/engine/tokens/v1.0.0/ff-tokens.css">', 1)

TASKS = data['tasks']
TASK = {t['id']: t for t in TASKS}
AREAS = data['areas']
# One 70s household-reference colour per task: the tab on its card and its chip. Fills carry ink text.
COL = {'care': 'var(--ff-mustard)', 'copies': 'var(--ff-teal)', 'stories': 'var(--ff-avocado)',
       'pro': 'var(--ff-olive-fill)', 'damaged': 'var(--ff-orange)', 'assist': 'var(--ff-sunflower)'}

css = """
/* Helpful guides (Council redesign 14 Dec 2026). A calm 1970s household reference book: cream pages,
   index cards with coloured tabs, tab-divider topic keys. Compact page row (Design Bible 04 §1). */
.hg{max-width:60em;margin:0 auto;padding:12px 0 32px}
.ph{display:flex;align-items:center;min-height:44px;margin:0 0 12px;border-bottom:1px solid var(--line)}
.ph h1{margin:0;font:600 17px/1.3 Inter,system-ui,sans-serif;color:var(--purple)}
.tools{display:grid;gap:10px;margin:0 0 14px}
.tools[hidden],.keys[hidden]{display:none}
.find{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:end}
.find label{display:grid;gap:2px;font-weight:600;font-size:15px;color:var(--purple)}
.find .q{flex:1 1 18em}
.pl{display:flex;align-items:center;gap:8px;white-space:nowrap;flex:0 1 auto;font-weight:600;font-size:15px;color:var(--purple)}
.pl select{font:inherit;font-size:16px;min-height:44px;padding:0 10px;border:2px solid var(--ff-hair,#e4d6b8);border-radius:10px;background:#fff;color:var(--ink)}
.pl select:focus-visible{outline:3px solid var(--purple);outline-offset:2px}
.find input{font:inherit;font-size:17px;min-height:48px;padding:0 14px;border:2px solid var(--ff-hair,#e4d6b8);border-radius:12px;background:#fff;color:var(--ink);width:100%}
.find input:focus-visible{outline:3px solid var(--purple);outline-offset:2px;border-color:var(--purple)}
.keys{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.keys button{font:600 15px/1.2 Inter,system-ui,sans-serif;min-height:44px;padding:0 14px;border:2px solid var(--purple);border-radius:10px 10px 4px 4px;background:#fff;color:var(--purple);cursor:pointer;display:inline-flex;align-items:center;gap:8px}
.keys button::before{content:"";flex:none;width:12px;height:12px;border-radius:3px;background:var(--k,var(--ff-cream));border:1px solid rgba(0,0,0,.25)}
.keys button[aria-pressed="true"]{background:var(--purple);color:#fff}
.keys button:hover{background:var(--ff-cream,#f1e7cf)}
.keys button[aria-pressed="true"]:hover{background:var(--deep)}
.bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px}
.hgst{margin:0;font-size:15px;color:var(--soft);min-height:1.4em;flex:1 1 14em}
.hgst button{font:inherit;font-weight:600;color:var(--deep);background:none;border:0;padding:0 4px;min-height:44px;text-decoration:underline;cursor:pointer}
.cards{list-style:none;margin:0;padding:0;display:grid;gap:36px;grid-template-columns:repeat(auto-fill,minmax(min(24em,100%),1fr))}
.card{border-top:6px solid var(--k);padding:10px 0 0;display:flex;flex-direction:column;gap:4px}
.card[hidden]{display:none}
.card .tag{margin:0;font-size:15px;color:var(--ff-muted,#4a3d4c)}
.card h2{margin:0;font:600 19px/1.3 Inter,system-ui,sans-serif;color:var(--purple)}
.card .by{margin:0;font-size:15px;color:var(--soft)}
.card .do{margin:0}
.card .first p+p{margin-top:6px}
.card .first{margin:6px 0 0;font-size:15px;border-left:3px solid var(--ff-orange-text,#a9480f);padding:0 0 0 10px}
.card .ad{align-self:start;margin:0;font-size:15px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;border:2px solid var(--ink);border-radius:4px;padding:2px 6px}
.card .go{margin:4px 0 0;display:flex;flex-wrap:wrap;gap:6px 10px}
.card .go a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:14px;line-height:1.3;border:1.5px solid var(--ff-rust,#a8412b);color:var(--ff-rust,#a8412b);font-weight:600;text-decoration:none;font-size:16px}
.card .go a:hover{text-decoration:underline;color:var(--ff-rust,#a8412b)}
.card .go svg{flex:none}
.card details{margin-top:auto;border-top:1px dashed var(--ff-hair,#e4d6b8);padding-top:2px}
.card summary{display:flex;align-items:center;min-height:44px;font-weight:600;color:var(--deep);cursor:pointer;width:max-content;max-width:100%}
.card summary:focus-visible{outline:3px solid var(--purple);outline-offset:2px}
.card dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:0 0 6px;font-size:15px}
.card dt{color:var(--soft)}
.card dd{margin:0}
.card .dn{margin:0 0 8px;font-size:15px;color:var(--soft)}
.none{margin:8px 0 0;padding:12px 14px;background:#fff;border:2px dashed var(--ff-hair,#e4d6b8);border-radius:12px}
.none[hidden]{display:none}
.more{text-align:left;margin:22px 0 0;padding-top:10px;border-top:1px solid var(--line);font-size:15px;color:var(--soft)}
.more a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--deep)}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media (max-width:520px){.card dl{grid-template-columns:1fr}.card dt{margin-top:4px}.keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(9.5em,1fr));gap:6px}.keys button{width:100%;padding:4px 8px;font-size:15px;text-align:left}}
@media print{.top,.tools,.more{display:none}.card{break-inside:avoid}.card details>*{display:block}.card .go a{background:none;color:var(--ink);padding:0}.card .go a::after{content:" (" attr(href) ")";font-weight:400;word-break:break-all}}
"""

header = src[src.index('<body>'):src.index('<main')]
tail = src[src.index('</main>'):]

DIR_NOTE = ('We haven’t checked individual listings. Ask the provider about qualifications, availability, fees and terms.')
EXT = ('<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M9 2h5v5M14 2 7 9M12 10v4H2V4h4" '
       'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>')
FIELD = {'where': 'Where it applies', 'cost': 'Cost', 'limits': 'Limits'}

items = [it for g in data['groups'] for it in g['items']]
for it in items:
    if it.get('sponsored') and (not it.get('sponsor') or it.get('checked')):
        sys.exit(f'record {it["rec"]}: a sponsored listing needs "sponsor" and must not carry a Four Frogs check date')
    for t in it['tasks']:
        if t not in TASK:
            sys.exit(f'record {it["rec"]}: unknown task {t}')
order = {t['id']: i for i, t in enumerate(TASKS)}
items.sort(key=lambda it: (bool(it.get('sponsored')), order[it['tasks'][0]]))   # stable: keeps record order within a task


def card(it):
    t0 = it['tasks'][0]
    tags = ', '.join(TASK[t]['label'] for t in it['tasks'])
    words = ' '.join([it['name'], it['provider'], it['does'], it.get('keywords', '')] + [TASK[t]['label'] + ' ' + TASK[t]['keywords'] for t in it['tasks']]).lower()
    own = ' '.join([it['name'], it.get('keywords', '')]).lower()   # what this entry itself is about: ranks search results
    first = ''.join(f'<p><span class="sr">{e(FIELD[f])}: </span>{e(it[f])}</p>' for f in it.get('surface', []) if it.get(f))
    rows = [('Where it applies', it['where']), ('Cost', it['cost'])]
    if it.get('lang'):
        rows.append(('Language', it['lang']))
    if it.get('limits'):
        rows.append(('Limits', it['limits']))
    if it.get('own'):
        pass   # one of our own Help answers: no outside-source fields
    elif it.get('sponsored'):
        rows += [('Relationship', 'Advertisement paid for by ' + it['sponsor'])]
    else:
        rows += [('Accessibility', 'Not yet checked'), ('Relationship', 'External directory' if it.get('dir') else 'External resource'),
                 ('Four Frogs last checked', it.get('checked', data['checked']))]
    dl = ''.join(f'<dt>{e(k)}</dt><dd>{e(v)}</dd>' for k, v in rows)
    if it.get('notice'):   # a service that has paused or changed: said before the link
        first = f'<p>{e(it["notice"])}</p>' + first
    if it.get('dir'):
        first += f'<p>{e(DIR_NOTE)}</p>'   # Counsel G4 directory notice, shown before the link
    first = f'<div class="first">{first}</div>' if first else ''
    links = ''.join(
        f'<a href="{e(l[1])}"{(" lang=\"" + l[2] + "\" hreflang=\"" + l[2] + "\"") if len(l) > 2 else ""} rel="noopener noreferrer">'
        f'{e(l[0])}{"" if l[1].startswith(("tel:", "/")) else EXT + "<span class=\"sr\"> (another website)</span>"}</a>'
        for l in it['links'])
    ad = '<p class="ad">Advertisement</p>' if it.get('sponsored') else ''
    area = ' '.join(it.get('area', []))
    hid = f'h-r{it["rec"]}'
    return (f'    <li class="card" id="r{it["rec"]}" style="--k:{COL[t0]}" data-t="{" ".join(it["tasks"])}" data-a="{area}" data-o="{e(own)}" data-w="{e(words)}">'
            f'{ad}<p class="tag">{e(tags)}</p><h2 id="{hid}">{e(it["name"])}</h2><p class="by">{e(it["provider"])}</p>'
            f'<p class="do">{e(it["does"])}</p>{first}<p class="go">{links}</p>'
            f'<details><summary>Details<span class="sr"> about {e(it["name"])}</span></summary><dl>{dl}</dl></details></li>\n')


out = [head, css, '</style>\n</head>\n', header]
out.append('<main class="priv">\n<div class="wrap">\n<div class="hg">\n')
out.append('<div class="ph"><h1>Helpful guides</h1></div>\n')
# Search, place and task keys. Hidden until the script runs, so without JavaScript every guide is simply listed.
out.append('<form class="tools" id="tools" role="search" hidden onsubmit="return false">\n'
           ' <div class="find"><label class="q">What do you need help with?<input type="search" id="q" autocomplete="off" '
           'enterkeyhint="search" placeholder="e.g. photo storage"></label></div>\n'
           ' <div class="bar"><p class="hgst" id="st" role="status" aria-live="polite"></p>'
           '<label class="pl">Services for<select id="pl"><option value="">All places</option>'
           + ''.join(f'<option value="{a}">{e(n)}</option>' for a, n in AREAS) + '</select></label></div>\n'
           ' <ul class="keys" aria-label="Topics">'
           '<li><button type="button" data-k="" aria-pressed="true">All guides</button></li>'
           + ''.join(f'<li><button type="button" data-k="{t["id"]}" aria-pressed="false" style="--k:{COL[t["id"]]}">{e(t["label"])}</button></li>' for t in TASKS)
           + '</ul>\n</form>\n')
out.append('<ul class="cards" id="cards">\n' + ''.join(card(it) for it in items) + '</ul>\n')
out.append('<p class="none" id="none" hidden>No guides match that. Try a shorter word, or <button type="button" class="st-reset" style="font:inherit;font-weight:600;color:var(--deep);background:none;border:0;padding:0;min-height:44px;text-decoration:underline;cursor:pointer">show all guides</button>.</p>\n')
# Our own free tool lives here as a small "also" link, not in the help journey (Council point 10, 14 Dec 2026).
out.append('<p class="more">Also free from Four Frogs Family: <a data-btn="resources-migrations" href="/migrations/">Historical migrations</a></p>\n')
LEGACY = {l: t['id'] for t in TASKS for l in t.get('legacy', [])}
LEGACY.update({t['id']: t['id'] for t in TASKS})
PLACEWORDS = {'uk': 'uk britain british england english scotland scottish wales welsh london', 'ie': 'ireland irish dublin',
              'au': 'australia australian sydney melbourne', 'eu': 'europe european',
              'us': 'usa america american alabama alaska arizona arkansas california colorado connecticut delaware florida georgia hawaii '
                    'idaho illinois indiana iowa kansas kentucky louisiana maine maryland massachusetts michigan minnesota mississippi missouri '
                    'montana nebraska nevada hampshire jersey mexico york carolina dakota ohio oklahoma oregon pennsylvania rhode tennessee '
                    'texas utah vermont virginia washington wisconsin wyoming'}
PW = {w: a for a, ws in PLACEWORDS.items() for w in ws.split()}
js = """<script>
(function(){
var tools=document.getElementById('tools'),q=document.getElementById('q'),pl=document.getElementById('pl'),st=document.getElementById('st'),
    none=document.getElementById('none'),list=document.getElementById('cards'),cards=[].slice.call(list.querySelectorAll('.card')),
    keysBox=tools.querySelector('.keys'),keys=[].slice.call(keysBox.querySelectorAll('button')),
    LEG=%s,PW=%s,key='',N=cards.length,STOP={};
'the an and of in on at to for from my our me we how do does can could with what where who should my need want help find get some about into'.split(' ').forEach(function(w){STOP[w]=1;});
tools.hidden=false;
cards.forEach(function(c,i){c._i=i;c._w=c.dataset.w.split(/[^a-z0-9\\u00c0-\\u024f]+/);c._o=c.dataset.o.split(/[^a-z0-9\\u00c0-\\u024f]+/);});
function stem(w){return w.length>4?w.replace(/(ing|es|s)$/,''):w;}
function words(s){return s.toLowerCase().replace(/[^a-z0-9\\u00c0-\\u024f ]+/g,' ').split(/\\s+/).filter(function(w){return w.length>1&&!STOP[w];});}
function run(){
  var ws=words(q.value),a=pl.value,n=0,place='';
  // A place typed in the search ("conservator england") is used as the place, not as a word to match.
  ws=ws.filter(function(w){if(PW[w]){place=place||PW[w];return false;}return true;}).map(stem);
  if(place&&!a)a=place;
  keysBox.hidden=ws.length>0;
  cards.forEach(function(c){
    var ok=(ws.length||!key||(' '+c.dataset.t+' ').indexOf(' '+key+' ')>-1)&&(!a||!c.dataset.a||(' '+c.dataset.a+' ').indexOf(' '+a+' ')>-1);
    if(ok&&ws.length)ok=ws.every(function(x){return c._w.some(function(w){return w.indexOf(x)===0;});});
    c.hidden=!ok;if(ok)n++;
    // Best match first: entries that are themselves about the words typed, or whose main topic is the one chosen.
    c._r=ws.length?ws.filter(function(x){return !c._o.some(function(w){return w.indexOf(x)===0;});}).length:(key&&c.dataset.t.split(' ')[0]!==key?1:0);
    c._p=a&&c.dataset.a&&(' '+c.dataset.a+' ').indexOf(' '+a+' ')>-1?0:1;});
  // Services for the chosen place come first; otherwise the book order.
  cards.slice().sort(function(x,y){return (a?x._p-y._p:0)||x._r-y._r||x._i-y._i;}).forEach(function(c){list.appendChild(c);});
  none.hidden=n>0;
  var f=key||a||ws.length;
  st.innerHTML=f?(n+' of '+N+' guides shown. <button type="button" class="st-reset">Show all</button>'):(N+' guides');
  if(a&&n)st.insertAdjacentHTML('beforeend',' Guides you can read from anywhere are still shown.');
  return n;
}
function setKey(k){key=k;keys.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.k===k));});}
function reveal(){var c=cards.filter(function(c){return !c.hidden;}).sort(function(x,y){return x.getBoundingClientRect().top-y.getBoundingClientRect().top;})[0];
  var t=document.getElementById('ffh'),hb=t&&getComputedStyle(t).position==='sticky'?t.getBoundingClientRect().bottom:0;if(c&&c.getBoundingClientRect().top>innerHeight*0.6)scrollBy(0,c.getBoundingClientRect().top-hb-8);}
keys.forEach(function(b){b.addEventListener('click',function(){setKey(b.dataset.k);run();reveal();});});
q.addEventListener('input',function(){if(key)setKey('');run();});
pl.addEventListener('change',function(){run();});
document.addEventListener('click',function(ev){if(ev.target.classList&&ev.target.classList.contains('st-reset')){q.value='';pl.value='';setKey('');run();q.focus();}});
var h=location.hash.slice(1);if(LEG[h])setKey(LEG[h]);
run();
})();
</script>
""" % (json.dumps(LEGACY), json.dumps(PW))
out.append('</div>\n</div>\n')
out.append(tail.replace('</body>', js + '</body>', 1))
os.makedirs(os.path.join(root, 'resources'), exist_ok=True)
open(os.path.join(root, 'resources/index.html'), 'w', encoding='utf-8').write(''.join(out))
# The shared header (Council navigation review, 31 Dec 2026) is stamped on by its own tool.
subprocess.run([sys.executable, os.path.join(root, 'tools/site_header.py')], check=True)
print('resources/index.html', len(items), 'resources')
