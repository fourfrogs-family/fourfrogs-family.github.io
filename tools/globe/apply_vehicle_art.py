# After build-site-closeups.py: gives each close-up page the same drawings its journey uses on the globe.
# The close-up engine draws '#v-<mode>'. Where a journey's data.js entry names a more exact drawing for a mode (art: {sail: "w15"}),
# this puts that drawing under the mode's id on that journey's page, and drops the other journey-specific drawings from every page.
# Usage: python3 -I tools/globe/apply_vehicle_art.py .
import sys, os, re, json, subprocess
site = sys.argv[1]
mig = os.path.join(site, 'migrations')
js = "global.window={};require(process.argv[1]);const o={};window.FF_MIGRATIONS.forEach(m=>{o[m.id]=m.art||{}});console.log(JSON.stringify(o))"
art = json.loads(subprocess.check_output(['node', '-e', js, os.path.abspath(os.path.join(mig, 'data.js'))]))
g = open(os.path.join(mig, 'index.html')).read()
MODES = ('sail', 'steam', 'ship', 'train', 'wagon', 'car', 'canoe', 'foot', 'mark', 'plane')
line = lambda k, h: re.search(r'<g id="v-%s".*\n' % re.escape(k), h)
extras = [k for k in re.findall(r'<g id="v-([a-z0-9]+)"', g) if k not in MODES]
n = 0
for id, a in art.items():
    p = os.path.join(mig, id, 'index.html')
    if not os.path.exists(p): continue
    h = open(p).read()
    for mode, k in a.items():
        src, dst = line(k, h), line(mode, h)
        new = src.group(0).replace('<g id="v-%s"' % k, '<g id="v-%s"' % mode, 1)
        h = h.replace(dst.group(0), new, 1)
    for k in extras:
        m = line(k, h)
        if m: h = h.replace(m.group(0), '', 1)
    open(p, 'w').write(h); n += 1
print('pages', n, 'journey drawings', sum(1 for a in art.values() if a))
