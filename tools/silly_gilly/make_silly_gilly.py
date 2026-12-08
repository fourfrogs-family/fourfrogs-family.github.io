"""Builds https://fourfrogs.family/silly-gilly/ from the founder-approved design (MKT-IMPROV-001; founder "great i love
it ok lets go", 6 Dec 2026, 2:10 pm; "lets get the silly gilly demo live so i can send it to a couple people and get
ideas and copy fixes", 2:23 pm).

    python3 -I tools/silly_gilly/make_silly_gilly.py     (from the repo root; writes silly-gilly/index.html)

Source: the Design Frog's canvas boards, copied unchanged into tools/silly_gilly/design/ (Main.dc.html = the stage,
Wheel.dc.html = the family wheel; canvas https://claude.ai/artifact/MwmLonFDfZcqogu8fThnMY, version 1796595689-46a7).
The stage drawing, the 13 objects, their card text, the wheel and the people's notes are taken from the boards as they
are; only the canvas's template plumbing is swapped for plain HTML and a small script. Every lift below must match.

Release gate (Marketing Frog, founder 6 Dec): the founder sends this first to Gil and a few people for ideas and copy
fixes. The page is noindex, not in the sitemap, and nothing on the site links to it until the founder says so.
"""
import re, sys, html

D = 'tools/silly_gilly/design/'
main = open(D + 'Main.dc.html', encoding='utf-8').read()
wheel = open(D + 'Wheel.dc.html', encoding='utf-8').read()
CURTAIN = '#8c2f39'


def cut(s, start, end, what):
    a = s.find(start)
    b = s.find(end, a + 1) if a >= 0 else -1
    if a < 0 or b < 0:
        sys.exit('design has changed: %s not found' % what)
    return s[a:b]


def unplumb(block, ring_offset):
    """Canvas buttons -> plain buttons with data-k; drop template outline and pressed bindings."""
    block = block.replace('{{curtain}}', CURTAIN)
    block = re.sub(r'aria-pressed="\{\{pressed\.(\w+)\}\}" onClick="\{\{picks\.(\w+)\}\}"',
                   lambda m: 'type="button" aria-pressed="false" data-k="%s"' % m.group(2), block)
    block = re.sub(r';outline:\{\{rings\.\w+\}\};outline-offset:%dpx' % ring_offset, '', block)
    left = re.findall(r'\{\{[^}]*\}\}', block)
    if left:
        sys.exit('template values left in the design: %s' % sorted(set(left))[:5])
    return block


# --- the stage (1200 x 640 drawing with 13 object buttons) ---
stage = cut(main, '<div style="position:relative;width:1200px;height:640px',
            '<div style="background:#ffffff;border:1px solid #e6dcc2;border-radius:12px;padding:24px 28px', 'stage')
stage = unplumb(stage.strip(), 4)
assert stage.count('data-k="') == 13, stage.count('data-k="')
# The wrapped present overlapped the apple boxes by 22 px, which left neither big enough to tap; nudge the present right
# (founder go for the build, 6 Dec 2026; flagged to Design).
n = stage.count('data-k="present" style="left:648px;')
assert n == 1, 'present position changed in the design'
stage = stage.replace('data-k="present" style="left:648px;', 'data-k="present" style="left:672px;')
stage = stage.replace('<div style="position:relative;width:1200px;height:640px;border-radius:12px;overflow:hidden">',
                      '<div class="stage" id="stage">', 1)
assert '<div class="stage" id="stage">' in stage, 'stage frame changed'

how = cut(main, '<div style="background:#f1e7cf;border-radius:12px;padding:28px 32px',
          '</div>\n\n</div>\n</x-dc>', 'How we work band') + '</div>'

# --- card text, word for word from the stage board's script ---
o_src = cut(main, '    const O = {', '\n    };', 'object card text') + '\n    };'
o_src = o_src.replace("'Wheel.dc.html', '_self'", "'#wheel', '_self'")
assert "'#wheel'" in o_src, 'photo card link changed'

# --- the wheel (640 x 640 drawing with 8 people buttons) ---
wh = cut(wheel, '<div style="position:relative;width:640px;height:640px;flex:none">',
         '<div style="flex:1;display:flex;flex-direction:column;gap:20px;padding-top:24px">', 'wheel')
wh = unplumb(wh.strip(), 3)
assert wh.count('data-k="') == 8, wh.count('data-k="')
wh = wh.replace('<div style="position:relative;width:640px;height:640px;flex:none">', '<div class="wheel" id="wheelpic">', 1)
p_src = cut(wheel, "    const unknown = ", '\n    };', 'people notes') + '\n    };'

PAGE = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex" />
<title>The Silly Gilly Family Archive | Four Frogs Family</title>
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="description" content="A family archive for an improvised holiday family dinner. Every person in it was made up on stage." />
<link rel="stylesheet" href="/fonts/fonts.css" />
<style>
@font-face{font-family:"Grandstander";font-weight:700;font-display:swap;src:url("/grandstander-latin-700-normal.woff2") format("woff2")}
:root{--purple:#351f38;--deep:#4a2f4e;--lav:#8a6a8d;--lime:#cad942;--cream:#f8f5ee;--ink:#2a1a2c;--line:#e6dcc2}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--cream);color:var(--ink);font:400 17px/1.5 Inter,system-ui,sans-serif;overflow-x:clip}
a{color:var(--deep)}a:hover{color:var(--purple)}
a,button{touch-action:manipulation}
a:focus-visible,button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid var(--lime);outline-offset:3px}
h1,h2{margin:0;font-family:"Playfair Display",Georgia,serif;color:var(--purple);line-height:1.15;text-wrap:balance}
h1{font-size:40px}h2{font-size:30px}
.wrap{max-width:1280px;margin:0 auto;padding:32px max(3vw,16px) 40px;display:flex;flex-direction:column;gap:24px}
.eyebrow{margin:0;font-size:15px;font-weight:600;color:var(--deep)}
.lede{margin:0;font-size:17px;color:var(--deep)}
.fiction{margin:0;font-size:15px;color:var(--deep)}
/* the stage keeps its 1200 x 640 drawing; it scales to the screen, and on a phone it pans sideways at a size you can tap */
.stagebox{width:100%;overflow-x:auto;overflow-y:hidden;border-radius:12px;-webkit-overflow-scrolling:touch}
.stagesize{position:relative;width:100%;aspect-ratio:1200/640}
.stage{position:absolute;left:0;top:0;width:1200px;height:640px;transform-origin:0 0;border-radius:12px;overflow:hidden}
.pan{display:none;margin:0;font-size:15px;color:var(--deep)}
@media (max-width:760px){.stagesize{width:1000px}.pan{display:block}}
.piece{position:absolute;background:transparent;border:0;padding:0;cursor:pointer;border-radius:6px}
.piece::before{content:"";position:absolute;left:50%;top:50%;width:max(100%,44px);height:max(100%,44px);transform:translate(-50%,-50%)}
.piece:hover{background:rgba(241,231,207,0.10)}
.piece[data-k="boxes"]{z-index:2}   /* the boxes sit partly behind the wrapped present in the drawing; keep both tappable */
.piece[aria-pressed="true"]{outline:3px solid var(--lime);outline-offset:4px}
.piece svg,.deco svg{display:block;width:100%;height:100%}
.deco{position:absolute;pointer-events:none}
.star{filter:drop-shadow(0 0 6px rgba(202,217,66,.9))}
.piece{animation:ffwig 6s ease-in-out infinite;transform-origin:50% 100%}
.piece:hover,.piece:focus-visible{animation-play-state:paused}
@keyframes ffwig{0%,86%,100%{transform:rotate(0)}90%{transform:rotate(-1.6deg)}94%{transform:rotate(1.4deg)}97%{transform:rotate(-0.6deg)}}
.tw{animation:fftw 3s ease-in-out infinite}
@keyframes fftw{0%,100%{opacity:1}50%{opacity:.35}}
.fl{animation:fffl 1.6s ease-in-out infinite;transform-origin:50% 100%;transform-box:fill-box}
@keyframes fffl{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.86)}}
.card{background:#fff;border:1px solid var(--line);border-radius:12px;padding:24px 28px;display:flex;flex-direction:column;gap:8px;min-height:96px}
.card .tag{margin:0;font-size:15px;font-weight:600;color:var(--deep)}
.card p{margin:0}
.quote{font-family:"Playfair Display",Georgia,serif;font-size:24px;color:var(--purple)}
.row{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:0 22px;border-radius:24px;background:var(--purple);color:var(--cream);font:600 17px Inter,sans-serif;text-decoration:none;border:0;cursor:pointer}
.btn:hover{color:#fff;background:var(--deep)}
.btn.line{background:transparent;color:var(--purple);border:2px solid var(--purple)}
.btn.lime{background:var(--lime);color:var(--purple)}
.how{background:#f1e7cf;border-radius:12px;padding:28px 32px;display:flex;flex-direction:column;gap:10px}
.how h2{font-size:24px;margin-bottom:4px}.how p{margin:0}
.real{background:var(--purple);color:var(--cream);border-radius:12px;padding:28px 32px;display:flex;flex-direction:column;gap:12px}
.real h2{color:var(--cream);font-size:24px}.real p{margin:0}
.real .btn{background:var(--lime);color:var(--purple)}.real .btn.line{background:transparent;color:var(--cream);border-color:var(--cream)}
/* the wheel */
.wheelrow{display:flex;gap:40px;align-items:flex-start;flex-wrap:wrap}
.wheelsize{position:relative;width:min(640px,100%);aspect-ratio:1}
.wheel{position:absolute;left:0;top:0;width:640px;height:640px;transform-origin:0 0}
.who{position:absolute;min-height:48px;border:0;border-radius:24px;padding:4px 10px;font:600 15px/1.2 Inter,sans-serif;cursor:pointer;animation:ffwig2 6.5s ease-in-out infinite}
.who:hover,.who:focus-visible{animation-play-state:paused}
.who[aria-pressed="true"]{outline:3px solid var(--purple);outline-offset:3px}
@keyframes ffwig2{0%,86%,100%{transform:rotate(0)}90%{transform:rotate(-2deg)}94%{transform:rotate(1.6deg)}97%{transform:rotate(-0.6deg)}}
.side{flex:1 1 320px;display:flex;flex-direction:column;gap:20px}
.added{border-top:1px solid var(--line);padding-top:10px;display:flex;flex-direction:column;gap:4px}
.added .by{font-size:15px;color:var(--deep)}
.addform{border-top:1px solid var(--line);padding-top:14px;display:flex;flex-direction:column;gap:14px}
.addform label{display:flex;flex-direction:column;gap:6px;font-weight:600;color:var(--purple)}
.addform textarea,.addform input{font:400 17px Inter,sans-serif;padding:10px 12px;border:2px solid var(--lav);border-radius:10px;color:var(--ink);background:#fff}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chip{min-height:44px;padding:0 16px;border-radius:22px;border:2px solid var(--purple);background:transparent;color:var(--purple);font:600 15px Inter,sans-serif;cursor:pointer}
.chip[aria-pressed="true"]{background:var(--purple);color:var(--cream)}
.small{margin:0;font-size:15px;color:var(--deep)}
@media (max-width:560px){h1{font-size:32px}h2{font-size:26px}.card,.how,.real{padding:20px}}
@media (prefers-reduced-motion: reduce){.piece,.tw,.fl,.who{animation:none}}
</style>
</head>
<body>
<main class="wrap">
<header style="display:flex;flex-direction:column;gap:6px">
<p class="eyebrow">Largo at the Coronet · December 5, 2026</p>
<h1>Silly Gilly — An Improvised Holiday Family Dinner</h1>
<p class="lede">Take your seat. Things that wiggle on the set have a story.</p>
<p class="fiction">A made-up family from an improvised show. Nobody here is a real person.</p>
</header>

<p class="pan" id="pan">Drag the stage sideways to look around the set.</p>
<div class="stagebox"><div class="stagesize" id="stagesize">
%(stage)s
</div></div>

<section class="card" id="card" aria-live="polite">
<h2 class="sr" style="position:absolute;left:-9999px">What you picked</h2>
<p style="font-size:20px;font-weight:600;color:var(--purple)">Nothing chosen yet</p>
<p style="color:var(--deep)">Start with the crab ashtray. It glows for a reason.</p>
</section>

<section id="wheel" style="display:flex;flex-direction:column;gap:24px;margin-top:16px;scroll-margin-top:16px">
<div style="display:flex;flex-direction:column;gap:6px">
<h2>The Silly Gilly family wheel</h2>
<p class="lede">Tap anyone to see what we know. The dashed lines are the mystery: nobody's sure yet how most of this family fits together.</p>
</div>
<div class="wheelrow">
<div class="wheelsize" id="wheelsize">
%(wheel)s
</div>
<div class="side"><div class="card" id="whocard" aria-live="polite"></div></div>
</div>
</section>

%(how)s

<section class="real">
<h2>Every family has a story</h2>
<p>Some are just a little better documented than others.</p>
<div class="row">
<a class="btn" href="/mustermann-vandersample/">Explore an example archive</a>
<a class="btn line" href="/your-family/#waitlist">Join the waitlist</a>
</div>
</section>
</main>

<script>
{
  // ---- the stage: card text from the design board, word for word ----
%(o)s
  const card = document.getElementById('card');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const pieces = [...document.querySelectorAll('.piece[data-k]')];
  let cur = null;
  function show(k) {
    cur = (cur === k) ? null : k;
    pieces.forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === cur ? 'true' : 'false'));
    const f = O[cur];
    if (!f) { card.innerHTML = '<p style="font-size:20px;font-weight:600;color:var(--purple)">Nothing chosen yet</p><p style="color:var(--deep)">Start with the crab ashtray. It glows for a reason.</p>'; return; }
    let h = '<p class="tag">' + esc(f[0]) + '</p><h2>' + esc(f[1]) + '</h2><p>' + esc(f[2]) + '</p>';
    if (f[6]) h += '<p class="quote">' + esc(f[6]) + '</p>';
    h += '<div class="row">';
    if (f[3]) h += '<a class="btn" href="' + esc(f[4]) + '"' + (f[5] === '_blank' ? ' target="_blank" rel="noopener"' : '') + '>' + esc(f[3]) + '</a>';
    h += '<button class="btn line" type="button" id="cardclose">Close</button></div>';
    card.innerHTML = h;
    document.getElementById('cardclose').addEventListener('click', () => { const was = cur; show(was); const b = pieces.find((p) => p.dataset.k === was); if (b) b.focus(); });
  }
  pieces.forEach((b) => b.addEventListener('click', () => { show(b.dataset.k); if (cur && window.matchMedia('(max-width:760px)').matches) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));

  // ---- scale the 1200 x 640 stage and the 640 x 640 wheel to their boxes ----
  const fit = (box, el, w) => { const s = box.clientWidth / w; el.style.transform = 'scale(' + s + ')'; };
  const stageBox = document.getElementById('stagesize'), stageEl = document.getElementById('stage');
  const wheelBox = document.getElementById('wheelsize'), wheelEl = document.getElementById('wheelpic');
  const refit = () => { fit(stageBox, stageEl, 1200); fit(wheelBox, wheelEl, 640); };
  new ResizeObserver(refit).observe(document.body); refit();
  // on a phone the stage pans; open it centred on the crab ashtray, the one that glows
  const box = document.querySelector('.stagebox');
  if (box.scrollWidth > box.clientWidth) { const c = document.querySelector('.piece[data-k=crab]').getBoundingClientRect(), bb = box.getBoundingClientRect(); box.scrollLeft = c.left - bb.left + c.width / 2 - box.clientWidth / 2; }

  // ---- the family wheel: people's notes from the design board, word for word ----
%(p)s
  const howLabels = ['I saw the show', 'Someone told me', 'It\\u2019s a guess'];
  const whoBtns = [...document.querySelectorAll('.who[data-k]')];
  const whocard = document.getElementById('whocard');
  const st = { picked: 'grandma', adding: false, how: '', added: {} };
  function drawWho() {
    whoBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === st.picked ? 'true' : 'false'));
    const w = people[st.picked];
    let h = '<p class="tag">' + esc(w.tag) + '</p><h2>' + esc(w.name) + '</h2>' +
            '<p><span style="font-weight:600">How they\\u2019re related: </span>' + esc(w.rel) + '</p><p>' + esc(w.note) + '</p>';
    (st.added[st.picked] || []).forEach((n) => { h += '<div class="added"><p>' + esc(n.text) + '</p><p class="by">' + esc(n.by) + ' \\u00b7 ' + esc(n.how) + ' \\u00b7 Not checked yet</p></div>'; });
    if (!st.adding) {
      h += '<button class="btn lime" type="button" id="startadd" style="align-self:flex-start;margin-top:6px">Add what you know about ' + esc(w.short) + '</button>';
    } else {
      h += '<div class="addform"><label>What do you know about ' + esc(w.short) + '?<textarea id="addtext" rows="3"></textarea></label>' +
           '<div role="group" aria-labelledby="howq"><p id="howq" style="margin:0 0 8px;font-weight:600;color:var(--purple)">How do you know?</p><div class="chips">' +
           howLabels.map((l) => '<button class="chip" type="button" aria-pressed="' + (st.how === l) + '" data-how="' + esc(l) + '">' + esc(l) + '</button>').join('') +
           '</div></div><label>Your name (optional)<input id="addby" type="text" autocomplete="name" /></label>' +
           '<div class="row" style="margin-top:0"><button class="btn" type="button" id="addsave">Add it</button><button class="btn line" type="button" id="addcancel">Cancel</button></div>' +
           '<p class="small">This preview keeps what you add on your screen only. Nothing is sent or saved.</p></div>';
    }
    whocard.innerHTML = h;
    const sa = document.getElementById('startadd');
    if (sa) sa.addEventListener('click', () => { st.adding = true; drawWho(); document.getElementById('addtext').focus(); });
    whocard.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
      st.how = c.dataset.how; whocard.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', x === c ? 'true' : 'false'));
    }));
    const save = document.getElementById('addsave');
    if (save) save.addEventListener('click', () => {
      const t = document.getElementById('addtext').value.trim();
      if (!t) { document.getElementById('addtext').focus(); return; }
      const by = document.getElementById('addby').value.trim() || 'Someone at the show';
      (st.added[st.picked] = st.added[st.picked] || []).push({ text: t, by: by, how: st.how || 'Not sure how' });
      st.adding = false; st.how = ''; drawWho(); document.getElementById('startadd').focus();
    });
    const cancel = document.getElementById('addcancel');
    if (cancel) cancel.addEventListener('click', () => { st.adding = false; st.how = ''; drawWho(); document.getElementById('startadd').focus(); });
  }
  whoBtns.forEach((b) => b.addEventListener('click', () => { st.picked = b.dataset.k; st.adding = false; st.how = ''; drawWho(); }));
  drawWho();
}
</script>
<script src="/ff-footer.js?v=%(ffv)s" defer></script>
</body>
</html>
'''

ffv = re.search(r'ff-footer\.js\?v=([0-9a-f]+)', open('your-family/index.html', encoding='utf-8').read()).group(1)
out = PAGE
for k, v in {'stage': stage, 'wheel': wh, 'how': how.strip(), 'o': o_src, 'p': p_src, 'ffv': ffv}.items():
    assert out.count('%(' + k + ')s') == 1, k
    out = out.replace('%(' + k + ')s', v)
import os
os.makedirs('silly-gilly', exist_ok=True)
open('silly-gilly/index.html', 'w', encoding='utf-8').write(out)
print('wrote silly-gilly/index.html (13 stage objects, 8 people; footer v=%s)' % ffv)

# Consent-based analytics tag on the approved pages (founder approval, 8 Dec 2026); the allowlist lives in ff-analytics.js.
import subprocess as _sp, sys as _sys
_sp.run([_sys.executable, "-I", "tools/analytics/install.py"], check=True)
