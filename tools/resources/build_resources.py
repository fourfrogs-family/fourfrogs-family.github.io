"""Build Helpful guides: resources/index.html and one short page per topic, from tools/resources/resources.json.

Run from the repository root:  python3 -I tools/resources/build_resources.py
Option B, "Start with the task" (Halley, 1 Jan 2027, after the Council review). Eight topics, each with a first step,
then our own Help answers, then a few outside sources.
  - Head, header and footer come from privacy/index.html; tools/site_header.py stamps the shared header.
  - Nothing on the page moves: search results open over the topics, the topics keep their place.
  - Old addresses still work: #pro, #care and #r3 style links go on to the topic that holds them now.
  - Without JavaScript the search is hidden and every topic is a plain link.
"""
import html, json, os, re, subprocess, sys

root = os.getcwd()
topics = json.load(open(os.path.join(root, 'tools/resources/resources.json'), encoding='utf-8'))['topics']
src = open(os.path.join(root, 'privacy/index.html'), encoding='utf-8').read()
e = html.escape
DESC = 'First steps and trusted guides for family photos, letters, tapes, stories and records.'
EXT = ('<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M9 2h5v5M14 2 7 9M12 10v4H2V4h4" '
       'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>')

css = """
/* Helpful guides, option B (1 Jan 2027). Headings with a thin line, no boxes round the content. */
body .ffh-skip{min-height:44px;box-sizing:border-box}   /* the shared header draws it 43 px tall; take this out once that is fixed there */
.hg{max-width:60em;margin:0 auto;padding:12px 0 32px}
.ph{display:flex;flex-wrap:wrap;align-items:center;gap:0 12px;min-height:44px;margin:0 0 12px;border-bottom:1px solid var(--line)}
.ph h1{margin:0;font:600 17px/1.3 Inter,system-ui,sans-serif;color:var(--purple)}
.ph a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;font-size:15px;color:var(--deep)}
.find{position:relative;margin:0 0 14px}
.find[hidden],.hits[hidden]{display:none}
.find label{display:grid;gap:4px;font-weight:600;font-size:15px;color:var(--purple)}
.find input{font:inherit;font-weight:400;font-size:17px;min-height:48px;width:100%;padding:0 14px;border:2px solid var(--ff-hair,#e4d6b8);border-radius:12px;background:#fff;color:var(--ink)}
.find input:focus-visible{outline:3px solid var(--purple);outline-offset:2px;border-color:var(--purple)}
.hits{position:absolute;z-index:20;left:0;right:0;top:100%;margin-top:6px;max-height:min(70vh,30em);overflow:auto;background:#fff;border:2px solid var(--purple);border-radius:12px;box-shadow:0 10px 24px rgba(0,0,0,.18);padding:10px 14px}
.hits p{margin:0;font-size:15px;color:var(--soft)}
.hits ul,.topics,.rows{list-style:none;margin:0;padding:0}
.hits li a{display:block;min-height:44px;padding:8px 0;border-top:1px solid var(--line);text-decoration:none;color:var(--ink);font-size:16px;line-height:1.35}
.hits ul{margin-top:8px}
.hits b,.topics b{display:block;font-weight:600;color:var(--deep)}
.hits li a:hover b,.topics a:hover b{text-decoration:underline}
.hits li span{font-size:15px;color:var(--soft)}
.topics{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(22em,100%),1fr));gap:0 36px}
.topics a{display:block;height:100%;min-height:44px;padding:11px 0 12px;border-top:1px solid var(--line);color:var(--ink);text-decoration:none;line-height:1.4}
.topics b{font-size:18px;margin-bottom:2px}
.hg a:focus-visible{outline:3px solid var(--purple);outline-offset:2px}
/* the first steps are the page's own content, straight under the heading row, not an intro line */
.steps{margin:0;padding:0 0 0 1.2em;max-width:42em;display:grid;gap:8px}
.steps li::marker{color:var(--ff-rust,#a8412b)}
.hg h2{margin:22px 0 0;padding:0 0 6px;border-bottom:1px solid var(--line);font:600 17px/1.3 Inter,system-ui,sans-serif;color:var(--purple)}
.ours{list-style:none;margin:4px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(17em,100%),1fr));gap:0 28px}
.ours a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--deep)}
.rows{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(24em,100%),1fr));gap:24px 36px;margin-top:14px}
.rows h3{margin:0;font:600 18px/1.3 Inter,system-ui,sans-serif;color:var(--ink)}
.rows p{margin:2px 0 0}
.rows .by{font-size:15px;color:var(--soft)}
.rows .note{margin-top:6px;font-size:15px;border-left:3px solid var(--ff-orange-text,#a9480f);padding-left:10px}
.rows .go{display:flex;flex-wrap:wrap;gap:6px 10px;margin-top:8px}
.rows .go a{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:14px;line-height:1.3;border:1.5px solid var(--ff-rust,#a8412b);color:var(--ff-rust,#a8412b);font-weight:600;text-decoration:none;font-size:16px}
.rows .go a:hover{text-decoration:underline}
.rows .go svg{flex:none}
.seen{max-width:42em;margin:18px 0 0;font-size:15px;color:var(--soft)}
.seen+.seen{margin-top:6px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media print{.ffh,.ffh-skip,.find,.ph a,footer{display:none!important}.rows li{break-inside:avoid}.rows .go a{border:0;padding:0;color:var(--ink)}.rows .go a::after{content:" (" attr(href) ")";font-weight:400;word-break:break-all}.rows .go svg,.rows .go .sr{display:none}}
"""
body0 = src[src.index('<body>'):src.index('<main')]
tail = src[src.index('</main>'):]


def page(path, title, desc, main, js=''):
    head = src[:src.index('</style>')]
    for pat, new in [(r'<title>.*?</title>', f'<title>{e(title)}</title>'),
                     (r'<meta name="description"[^>]*>', f'<meta name="description" content="{e(desc)}" />'),
                     (r'<meta property="og:title"[^>]*>', f'<meta property="og:title" content="{e(title)}" />'),
                     (r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{e(desc)}" />')]:
        head = re.sub(pat, lambda m: new, head)
    head = head.replace('https://fourfrogs.family/privacy/', 'https://fourfrogs.family/' + path)
    head = head.replace('<link rel="stylesheet" href="/fonts/fonts.css" />',
                        '<link rel="stylesheet" href="/fonts/fonts.css" />\n<link rel="stylesheet" href="/assets/engine/tokens/v1.0.0/ff-tokens.css">', 1)
    out = head + css + '</style>\n</head>\n' + body0 + '<main class="priv">\n<div class="wrap">\n<div class="hg">\n' + main + '</div>\n</div>\n' + tail.replace('</body>', js + '</body>', 1)
    os.makedirs(os.path.join(root, path), exist_ok=True)
    open(os.path.join(root, path, 'index.html'), 'w', encoding='utf-8').write(out)


def row(it):
    note = f'<p class="note">{e(it["note"])}</p>' if it.get('note') else ''
    links = ''.join(f'<a href="{e(u)}" rel="noopener noreferrer">{e(t)}{EXT}<span class="sr"> (another website)</span></a>' for t, u in it['links'])
    return f'<li id="r{it["rec"]}"><h3>{e(it["title"])}</h3><p class="by">{e(it["by"])}</p><p>{e(it["text"])}</p>{note}<p class="go">{links}</p></li>\n'


index, moved = [], {}
for t in topics:
    url = f'/resources/{t["id"]}/'
    for h in t['legacy']:
        moved[h] = url
    index.append({'t': t['title'], 's': t['step'], 'u': url, 'k': t['keywords'], 'b': 0})
    m = f'<div class="ph"><a href="/resources/">All topics</a><h1>{e(t["title"])}</h1></div>\n' + '<ul class="steps">\n' + ''.join(f'<li>{e(p)}</li>\n' for p in t['open']) + '</ul>\n'
    ours = [(h['label'], h['href'], '', h['keywords']) for h in t['help']] + [tuple(o) for o in t.get('own', [])]
    if ours:
        m += '<h2>From us</h2>\n<ul class="ours">' + ''.join(f'<li><a href="{u}">{e(l)}</a></li>' for l, u, _, _ in ours) + '</ul>\n'
        index += [{'t': l, 's': d or 'From our Help', 'u': u, 'k': k, 'b': 1} for l, u, d, k in ours]
    m += '<h2>From other organizations</h2>\n<ul class="rows">\n' + ''.join(row(i) for i in t['out']) + '</ul>\n'
    days = {i['checked'] for i in t['out']}
    m += f'<p class="seen">We last opened these pages on {e(max(days))}.</p>\n' if len(days) == 1 else ''
    # Counsel's words, 1 Jan 2027; Halley confirmed the facts the same day. If any link ever pays or brings another benefit,
    # take this line out and say so beside that link.
    m += '<p class="seen">We choose these links ourselves. We receive no payment or other benefit for listing them or when you use them.</p>\n'
    for i in t['out']:
        moved[f'r{i["rec"]}'] = url + f'#r{i["rec"]}'
        name = i['title'] if t['id'] != 'find-a-conservator' or 'onserv' in i['title'] else 'Find a conservator: ' + i['title']
        index.append({'t': name, 's': i['by'], 'u': url + f'#r{i["rec"]}', 'k': i['keywords'], 'b': 1, **({'w': i['boost']} if i.get('boost') else {}), **({'p': i['places']} if i.get('places') else {})})
    page(f'resources/{t["id"]}/', t['title'] + ' | Helpful guides | Four Frogs Family', t['about'], m)   # about = what search engines show; it is not on the page
moved['r2'] = '/faq/q/what-about-negatives-and-slides/'

m = ('<div class="ph"><h1>Helpful guides</h1></div>\n'
     '<form class="find" id="find" role="search" hidden onsubmit="return false"><label for="q">Search the guides'
     '<input type="search" id="q" autocomplete="off" enterkeyhint="search" placeholder="slides, quilt, birth certificate" aria-controls="hits"></label>'
     '<div class="hits" id="hits" hidden><p id="say" role="status" aria-live="polite"></p><ul id="list"></ul></div></form>\n'
     '<ul class="topics">\n' + ''.join(f'<li><a href="/resources/{t["id"]}/"><b>{e(t["title"])}</b>{e(t["step"])}</a></li>\n' for t in topics) + '</ul>\n')
js = """<script>
(function(){
var MOVED=%s,IX=%s,h=location.hash.slice(1);
if(MOVED[h]){location.replace(MOVED[h]);return;}
var f=document.getElementById('find'),q=document.getElementById('q'),box=document.getElementById('hits'),say=document.getElementById('say'),list=document.getElementById('list'),STOP={},
  PL={canada:'ca',canadian:'ca',uk:'uk',britain:'uk',england:'uk',scotland:'uk',wales:'uk',ireland:'ie',australia:'au',europe:'eu',usa:'us',america:'us'},
  NO={mexico:1,india:1,philippines:1,zealand:1,africa:1,china:1,japan:1,brazil:1,nigeria:1,jamaica:1};
'a an the and or of in on at to for from with my our me we i how do does can could what where who when is are it some get find want need help about into old family someone'.split(' ').forEach(function(w){STOP[w]=1;});
f.hidden=false;
function toks(s){return s.toLowerCase().replace(/[^a-z0-9\\u00c0-\\uffff ]+/g,' ').split(/\\s+/).filter(Boolean);}
function stem(w){return w.length>4?w.replace(/(ies)$/,'y').replace(/(ing|s)$/,''):w;}
IX.forEach(function(x){x.T=toks(x.t).map(stem);x.K=toks(x.k).map(stem);});
function clean(){while(list.firstChild)list.removeChild(list.firstChild);}
function run(){
  var all=toks(q.value),ws=all.filter(function(w){return !STOP[w];}),place='',gap=false;clean();
  if(!ws.length)ws=all.filter(function(w){return w==='family'||w==='old';});
  if(!q.value.trim()){box.hidden=true;say.textContent='';return;}
  box.hidden=false;
  if(ws.indexOf('dna')>-1){say.textContent='We don\\u2019t offer DNA testing.';return;}
  ws=ws.filter(function(w){if(PL[w]){place=PL[w];return false;}if(NO[w]){gap=true;return false;}return w!=='new'||all.indexOf('zealand')<0;});
  var ss=ws.map(stem),best=0,seen={},wet=/\b(wet|soak|flood|water|damage|mou?ld|basement)/i.test(q.value);
  IX.forEach(function(x){x.n=0;x.r=0;ss.forEach(function(s,i){
      // the last word may still be half typed
      var last=i===ss.length-1&&s.length>2,hit=function(w){return w===s||(last&&w.indexOf(s)===0);};
      var a=x.T.some(hit),b=x.K.some(hit);if(a||b){x.n++;x.r+=a?4:3;if(a&&b)x.r++;}});
    if(x.w)x.r+=wet?x.w:-3;
    x.ok=!x.p||(!gap&&(!place||x.p.indexOf(place)>-1));if(x.ok)best=Math.max(best,x.n);});
  if(place&&!ss.length){IX.forEach(function(x){if(x.p&&x.ok){x.n=1;x.r=1;}});best=1;}
  var out=IX.filter(function(x){return x.ok&&x.n&&x.n===best;}).sort(function(x,y){return ((place&&y.p?1:0)-(place&&x.p?1:0))||(y.r+y.b)-(x.r+x.b);})
    .filter(function(x){if(seen[x.u])return false;seen[x.u]=1;return true;}).slice(0,6);
  var miss=best&&best<ss.length?'Not every word matched. ':'';
  say.textContent=(gap?'We don\\u2019t have a checked service for that place. ':'')+(out.length?miss+(out.length===1?'1 match':out.length+' matches')+(gap?' to read from anywhere.':'.'):gap?'':'We couldn\\u2019t find that. Try a word like photo, tape or letter, or choose a topic.');
  out.forEach(function(x){var li=document.createElement('li'),a=document.createElement('a'),b=document.createElement('b'),s=document.createElement('span');a.href=x.u;b.textContent=x.t;s.textContent=x.s;a.appendChild(b);a.appendChild(s);li.appendChild(a);list.appendChild(li);});
}
q.addEventListener('input',run);q.addEventListener('focus',run);
q.addEventListener('keydown',function(ev){var a=list.querySelector('a');if(ev.key==='ArrowDown'&&a){ev.preventDefault();a.focus();}if(ev.key==='Enter'&&a){ev.preventDefault();a.focus();}});
f.addEventListener('keydown',function(ev){if(ev.key==='Escape'&&!box.hidden){ev.preventDefault();box.hidden=true;q.focus();box.hidden=true;}});
document.addEventListener('click',function(ev){if(!f.contains(ev.target))box.hidden=true;});
f.addEventListener('focusout',function(ev){if(ev.relatedTarget&&!f.contains(ev.relatedTarget))box.hidden=true;});
})();
</script>
""" % (json.dumps(moved), json.dumps(index, ensure_ascii=False).replace('</', '<\\/'))
page('resources/', 'Helpful guides for family photos, papers and stories | Four Frogs Family', DESC, m, js)
subprocess.run([sys.executable, os.path.join(root, 'tools/site_header.py')], check=True)
print('resources:', len(topics), 'topics,', sum(len(t['out']) for t in topics), 'outside sources')
