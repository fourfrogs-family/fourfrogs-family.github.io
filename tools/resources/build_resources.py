"""Build resources/index.html from tools/resources/resources.json.

Run from the repository root:  python3 -I tools/resources/build_resources.py
Head, header and footer are taken from privacy/index.html so the page matches the site
(and picks up its ff-footer.js tag). Released 12 Dec 2026 (founder): no noindex, not excluded.
"""
import html, json, os, re

root = os.getcwd()
data = json.load(open(os.path.join(root, 'tools/resources/resources.json'), encoding='utf-8'))
src = open(os.path.join(root, 'privacy/index.html'), encoding='utf-8').read()
e = html.escape

head = src[:src.index('</style>')]
head = re.sub(r'<title>.*?</title>', '<title>Resources | Four Frogs Family</title>', head)
head = re.sub(r'<meta name="description"[^>]*>', '<meta name="description" content="Guides and directories for looking after family memories. Many guides are free; some search services, equipment and professional help may cost money." />', head)
head = head.replace('https://fourfrogs.family/privacy/', 'https://fourfrogs.family/resources/')
head = re.sub(r'<meta property="og:title"[^>]*>', '<meta property="og:title" content="Resources | Four Frogs Family" />', head)
head = re.sub(r'<meta property="og:description"[^>]*>', '<meta property="og:description" content="Guides and directories for looking after family memories. Many guides are free; some search services, equipment and professional help may cost money." />', head)

css = """
/* Resources (draft, sitemap §28 R-PUB-15). Compact cards, one per resource. */
.res{max-width:52em;margin:0 auto;padding:40px 0 24px}
.res .lede{font-size:19px;margin-top:14px}
.res nav.jump{margin-top:20px;display:flex;flex-wrap:wrap;gap:8px}
.res nav.jump a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:#fff;color:var(--deep);text-decoration:none;font-weight:600;font-size:15px}
.res nav.jump a:hover{border-color:var(--deep)}
.res h2{font-size:26px;margin:36px 0 6px}
.res .ours{margin:16px 0 0;display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;background:#fff;border:1px solid var(--line);border-top:8px solid #e8641c;border-radius:16px;padding:16px 20px}
.res .ours-t{flex:1 1 16em}
.res .ours h2{margin:0;font-size:22px}
.res .ours p{margin:4px 0 0;font-size:17px;font-weight:400}
.res .ours a{display:inline-flex;align-items:center;min-height:48px;padding:0 20px;border-radius:999px;background:#a8412b;color:#fff;font-weight:600;text-decoration:none}
.res .ours a:hover{text-decoration:underline}
.res .gi{color:var(--soft);margin-bottom:10px}
.rc{list-style:none;margin:10px 0 0;padding:0;display:grid;gap:12px}
.rc>li{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px 20px}
.rc h3{font-size:21px}
.rc .pv{font-size:15px;color:var(--soft);margin-top:2px}
.rc .do{margin-top:8px}
.rc dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:10px 0 0;font-size:15px}
.rc dt{font-weight:600;color:var(--purple)}
.rc dd{margin:0;color:var(--soft)}
.rc .dn{margin-top:10px;font-size:15px;background:var(--ribbon);border-radius:10px;padding:10px 12px}
.rc .go{margin-top:10px;display:flex;flex-wrap:wrap;gap:4px 16px}
.rc .go a{display:inline-flex;align-items:center;min-height:44px;font-weight:600;color:var(--deep)}
.draftnote{margin-top:16px;font-size:15px;border:2px dashed var(--mustard);border-radius:12px;padding:10px 14px;background:#fff}
@media (max-width:520px){.rc dl{grid-template-columns:1fr}.rc dt{margin-top:4px}.res h2{font-size:23px}}
@media print{.top,.res nav.jump,.draftnote{display:none}.rc>li{break-inside:avoid}.rc .go a::after{content:" (" attr(href) ")";font-weight:400;word-break:break-all}}
"""

header = src[src.index('<body>'):src.index('<main')]
header = header.replace('<nav class="topnav" aria-label="Main">', '<nav class="topnav" aria-label="Main">', 1)
tail = src[src.index('</main>'):]

DIR_NOTE = ('This directory is maintained by another organization. We have not individually checked the people '
            'or services listed there. Contact the provider to confirm availability, qualifications, fees and terms before deciding.')

out = [head, css, '</style>\n</head>\n', header]
out.append('<main class="priv">\n<div class="wrap">\n<section class="res" aria-labelledby="h-top">\n')
out.append('  <h1 id="h-top">Resources</h1>\n')
# Our own free resource first (founder, 14 Dec 2026: migrations shouldn't be hidden; it belongs in the public resource centre).
out.append('  <div class="ours"><div class="ours-t"><h2 id="migrations">Historical migrations</h2><p>How people have moved across the world, from the first journeys out of Africa to modern times. Free to explore, made by Four Frogs Family.</p></div>'
           '<a data-btn="resources-migrations" href="/migrations/">Explore historical migrations &rarr;</a></div>\n')
out.append('  <p class="lede">Start with what you have. A photograph with writing on the back, a box of papers, '
           'or a film you haven’t played in years. These guides can help you decide what to do next.</p>\n')
out.append('  <p class="lede">We choose resources that help with a particular task, from caring for photographs to finding records. '
           'We describe what each resource offers, where it is available, and what we know about its cost and limitations. '
           'Many guides are free to read. Some directory searches, equipment and professional help may cost money.</p>\n')
out.append('  <p class="lede">We show when we last checked the information we describe. Apart from historical migrations, every resource here comes from another organization; '
           'we don’t run any of them.</p>\n')
out.append('  <nav class="jump" aria-label="Topics on this page">' + ''.join(
    f'<a href="#{g["id"]}">{e(g["title"])}</a>' for g in data['groups']) + '</nav>\n')
for g in data['groups']:
    out.append(f'  <h2 id="{g["id"]}">{e(g["title"])}</h2>\n')
    if g.get('intro'):
        out.append(f'  <p class="gi">{e(g["intro"])}</p>\n')
    out.append('  <ul class="rc">\n')
    for it in g['items']:
        rows = [('Cost', it['cost']), ('Where it applies', it['where'])]
        if it.get('lang'):
            rows.append(('Language', it['lang']))
        if it.get('limits'):
            rows.append(('Limits', it['limits']))
        rows += [('Accessibility', 'Not yet checked'), ('Relationship', 'External directory' if it.get('dir') else 'External resource'),
                 ('Four Frogs last checked', it.get('checked', data['checked']))]
        dl = ''.join(f'<dt>{e(k)}</dt><dd>{e(v)}</dd>' for k, v in rows)
        links = ''.join(
            f'<a href="{e(l[1])}"{(" lang=\"" + l[2] + "\" hreflang=\"" + l[2] + "\"") if len(l) > 2 else ""} rel="noopener noreferrer">{e(l[0])}</a>'
            for l in it['links'])
        dn = f'<p class="dn">{e(DIR_NOTE)}</p>' if it.get('dir') else ''
        out.append(f'    <li id="r{it["rec"]}"><h3>{e(it["name"])}</h3><p class="pv">{e(it["provider"])}</p>'
                   f'<p class="do">{e(it["does"])}</p><dl>{dl}</dl>{dn}<p class="go">{links}</p></li>\n')
    out.append('  </ul>\n')
out.append('</section>\n</div>\n')
out.append(tail)
os.makedirs(os.path.join(root, 'resources'), exist_ok=True)
open(os.path.join(root, 'resources/index.html'), 'w', encoding='utf-8').write(''.join(out))
print('resources/index.html', sum(len(g['items']) for g in data['groups']), 'resources')
