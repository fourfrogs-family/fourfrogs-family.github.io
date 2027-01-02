#!/usr/bin/env python3
"""(14 Dec 2026, thread "Redesign the fourfrogs.family landing page") Build the retro landing variants (A "Come on in", B "Pull up a chair") from the live index.html.
Usage: python3 tools/landing/build_landing.py tools/landing/base-index.html index.html a|b
SRC_INDEX is the pre-redesign landing (kept as tools/landing/base-index.html): the wordmark is lifted from it.
Keeps: settings bar (#ff-topset) + Sign in link (/sign-in/, 15 Dec), wordmark script, waitlist button key, feature slot, footer, buttons sheet."""
import re, sys

src, out, look = sys.argv[1], sys.argv[2], sys.argv[3]
h = open(src, encoding='utf-8').read()

wordmark = re.search(r'<div class="wm-wrap">.*?</div>', h, re.S).group(0)
scripts0 = h[h.index('<script>\n(function () {\n  // Five perches'):h.index('</body>')]
scripts0 = scripts0[scripts0.index('</script>') + 9:].lstrip()   # 31 Dec 2026: the frog tree and its hop script left the welcome (GLIMPSE below)
scripts = scripts0.replace("slot.closest('h1').parentNode.clientWidth", "slot.closest('.wordmark').parentNode.clientWidth - 44").replace("if (window.innerWidth > 600) room", "room")
wm_css = h[h.index('/* Wordmark: FROGS'):h.index('</style>')]
fontface = h[h.index('  @font-face'):h.index('  html, body')]

EX = '/mustermann-vandersample/'
ICON = {
 'album': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="18" y="10" width="70" height="72" rx="6" fill="#a8412b"/><rect x="24" y="16" width="58" height="60" rx="3" fill="none" stroke="#e3a73a" stroke-width="2"/><rect x="30" y="26" width="30" height="10" rx="2" fill="#e3a73a"/><g transform="rotate(8 92 60)"><rect x="66" y="34" width="44" height="40" fill="#fbf4e4" stroke="#c9b48c"/><rect x="71" y="39" width="34" height="26" fill="#8a7a66"/><circle cx="82" cy="49" r="5" fill="#d8ccb6"/><circle cx="95" cy="50" r="5" fill="#d8ccb6"/></g></svg>''',
 'map': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><path d="M12 18 L42 10 L74 18 L106 10 L106 72 L74 80 L42 72 L12 80Z" fill="#efe0bd" stroke="#c9b48c" stroke-width="2"/><path d="M42 10V72M74 18V80" stroke="#d8c59c" stroke-width="2"/><path d="M24 58 C40 40 58 62 72 40 S96 30 96 26" fill="none" stroke="#a8412b" stroke-width="3" stroke-dasharray="5 4"/><circle cx="24" cy="58" r="5" fill="#a8412b"/><circle cx="96" cy="26" r="5" fill="#a8412b"/><circle cx="92" cy="66" r="13" fill="#e3a73a" stroke="#8a5a1a" stroke-width="2"/><path d="M92 56 L96 66 L92 76 L88 66Z" fill="#a8412b"/></svg>''',
 'books': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="8" y="78" width="104" height="6" rx="2" fill="#8a5a3a"/><rect x="16" y="26" width="14" height="52" rx="2" fill="#a8412b"/><rect x="31" y="18" width="16" height="60" rx="2" fill="#e3a73a"/><rect x="48" y="30" width="12" height="48" rx="2" fill="#55692f"/><rect x="61" y="22" width="15" height="56" rx="2" fill="#7b4a7f"/><g transform="rotate(14 92 50)"><rect x="80" y="24" width="14" height="54" rx="2" fill="#c65c44"/></g><path d="M19 36h8M34 30h10M64 34h9" stroke="#fbf4e4" stroke-width="2" opacity=".7"/></svg>''',
 'drawer': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="14" y="30" width="80" height="48" rx="4" fill="#8a5a3a"/><rect x="14" y="30" width="80" height="10" fill="#6e4528"/><rect x="28" y="14" width="26" height="22" fill="#fbf4e4" stroke="#c9b48c" transform="rotate(-8 41 25)"/><rect x="50" y="12" width="28" height="22" fill="#efe0bd" stroke="#c9b48c" transform="rotate(6 64 23)"/><rect x="42" y="50" width="24" height="16" rx="3" fill="#e3a73a"/><text x="54" y="63" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="700" font-size="14" fill="#2a1a2c">?</text><circle cx="96" cy="58" r="11" fill="#fbf4e4" fill-opacity=".5" stroke="#a8412b" stroke-width="4"/><path d="M104 66 L114 78" stroke="#a8412b" stroke-width="6" stroke-linecap="round"/></svg>''',
 'gift': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="30" y="36" width="60" height="44" rx="3" fill="#fbf4e4"/><rect x="26" y="28" width="68" height="14" rx="3" fill="#fbf4e4"/><rect x="55" y="28" width="10" height="52" fill="#e3a73a"/><path d="M60 28 C46 10 34 20 44 28 M60 28 C74 10 86 20 76 28" fill="none" stroke="#e3a73a" stroke-width="5" stroke-linecap="round"/><circle cx="42" cy="60" r="5" fill="#c65c44"/><circle cx="78" cy="52" r="5" fill="#c65c44"/><circle cx="76" cy="70" r="4" fill="#c65c44"/></svg>''',
 'case': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="46" y="12" width="28" height="12" rx="5" fill="none" stroke="#6e4528" stroke-width="5"/><rect x="14" y="22" width="92" height="58" rx="8" fill="#8a5a3a"/><rect x="24" y="34" width="26" height="18" rx="3" fill="#e3a73a" transform="rotate(-8 37 43)"/><rect x="62" y="30" width="30" height="20" rx="3" fill="#a9b96a" transform="rotate(6 77 40)"/><rect x="40" y="56" width="30" height="16" rx="3" fill="#fbf4e4" transform="rotate(-3 55 64)"/><path d="M28 43h18M66 40h20" stroke="#2a1a2c" stroke-width="2" opacity=".5"/></svg>''',
 'glass': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="18" y="14" width="50" height="62" fill="#fbf4e4" stroke="#c9b48c" stroke-width="2" transform="rotate(-6 43 45)"/><rect x="25" y="21" width="36" height="40" fill="#8a7a66" transform="rotate(-6 43 45)"/><circle cx="43" cy="38" r="9" fill="#d8ccb6"/><path d="M30 60 q13 -14 26 0" fill="#d8ccb6"/><circle cx="76" cy="44" r="16" fill="#fbf4e4" fill-opacity=".45" stroke="#a8412b" stroke-width="5"/><path d="M88 56 L104 74" stroke="#6e4528" stroke-width="8" stroke-linecap="round"/></svg>''',
 'fish': '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><path d="M14 70 q12 -8 24 0 t24 0 t24 0 t24 0" fill="none" stroke="#fbf4e4" stroke-width="4"/><path d="M26 52 C40 28 80 24 96 40 C80 56 44 64 26 52Z" fill="#e3a73a"/><path d="M96 40 L112 28 L108 42 L112 56Z" fill="#c65c44"/><circle cx="40" cy="44" r="3.5" fill="#2a1a2c"/><path d="M52 42 q8 6 0 12 M64 40 q8 7 0 14" stroke="#c65c44" stroke-width="2.5" fill="none"/></svg>''',
}

ICON['tag'] = '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><path d="M30 18 H78 L104 45 L78 72 H30 a6 6 0 0 1 -6 -6 V24 a6 6 0 0 1 6 -6Z" fill="#e3a73a" stroke="#8a5a1a" stroke-width="2"/><circle cx="84" cy="45" r="6" fill="#fbf4e4" stroke="#8a5a1a" stroke-width="2"/><path d="M90 45 C100 45 108 36 112 26" fill="none" stroke="#a8412b" stroke-width="3"/><text x="52" y="54" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-weight="800" font-size="26" fill="#2a1a2c">$</text></svg>'''
ICON['globe'] = '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><circle cx="60" cy="42" r="32" fill="#7cc0bd" stroke="#2f6f6c" stroke-width="2"/><path d="M40 26 q10 -6 18 2 q4 8 -4 12 q-10 2 -8 12 q2 8 -6 8 q-8 -6 -6 -18 q0 -10 6 -16Z M66 18 q12 2 18 12 q-6 6 -14 2 q-6 -4 -4 -14Z M68 48 q10 -2 16 6 q-2 12 -12 14 q-8 -6 -4 -20Z" fill="#b7c94a"/><path d="M34 52 C50 30 70 64 88 34" fill="none" stroke="#a8412b" stroke-width="3" stroke-dasharray="5 4"/><path d="M60 74 v8 M44 84 h32" stroke="#8a5a3a" stroke-width="5" stroke-linecap="round"/></svg>'''
ICON['book'] = '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><path d="M60 20 C46 12 28 12 16 16 V78 C28 74 46 74 60 82Z" fill="#fbf4e4" stroke="#8a5a3a" stroke-width="2"/><path d="M60 20 C74 12 92 12 104 16 V78 C92 74 74 74 60 82Z" fill="#fbf4e4" stroke="#8a5a3a" stroke-width="2"/><path d="M24 30 H50 M24 40 H52 M24 50 H48 M70 30 H96 M68 40 H96 M70 50 H92" stroke="#c9b48c" stroke-width="3" stroke-linecap="round"/><rect x="76" y="6" width="10" height="30" fill="#a8412b"/><path d="M76 36 L81 31 L86 36Z" fill="#fbf4e4"/></svg>'''
ICON['door'] = '''<svg viewBox="0 0 120 90" aria-hidden="true" focusable="false"><rect x="34" y="10" width="52" height="72" rx="4" fill="#8a5a3a"/><rect x="40" y="16" width="40" height="66" rx="3" fill="#c65c44"/><rect x="46" y="24" width="28" height="18" rx="2" fill="#f2c230"/><circle cx="72" cy="54" r="3.5" fill="#f2c230"/><path d="M20 84 h80" stroke="#55692f" stroke-width="5" stroke-linecap="round"/><rect x="38" y="80" width="44" height="6" rx="2" fill="#b7c94a"/></svg>'''

CARDS = [
  ('album', 'Explore an example family', 'Demo', 'Wander a family&rsquo;s album, map, stories and mysteries. Everyone in it is made up.', EX, 'rust'),
  ('tag', 'See the prices', 'Prices', 'What it costs to have your family&rsquo;s archive built and kept.', '/pricing/', 'mustard'),
  ('book', 'Helpful guides', 'Free resources', 'Free guides for caring for photos and papers, making copies and finding a conservator.', '/resources/', 'berry'),
]  # 31 Dec 2026, Halley's card: the example comes first, then Prices. The waitlist is no longer the fourth card. Its form is in the welcome (WL below). Before that: founder, 14 Dec 2026: pricing, demo, free resources, bring your family. Free resources = Helpful guides (Council redesign 14 Dec: migrations off the help journey; still linked from /resources/)

LOOK = {
 'a': dict(
   h1='Come on in.<br><span class="h1-b">We&rsquo;ve got stories.</span>',
   lede='We build your family a website for your photos, stories and the places you&rsquo;ve called home.',
   cards=[
     ('album', 'The photo album', 'Photo album', 'Flip through family photos, portraits and everyday moments.', EX + 'discoveries.html?view=album', 'rust'),
     ('map', 'The old map', 'Map of moves', 'Follow the family&rsquo;s journeys across towns and countries.', EX + 'storymap.html', 'olive'),
     ('books', 'The bookshelf', 'Family stories', 'Family histories, letters and stories for every age.', EX + 'discoveries.html?view=stories', 'mustard'),
     ('drawer', 'The mystery drawer', 'Family mysteries', 'Unanswered questions. Can you help solve them?', EX + 'mysteries.html', 'berry'),
   ]),
 'b': dict(
   h1='Pull up a chair<br>and see what you <span class="h1-b">find.</span>',
   lede='Photos, people, places and the curious little stories that make us a family.',
   cards=[
     ('glass', 'Who&rsquo;s that in the picture?', 'Photo album', None, EX + 'discoveries.html?view=album', 'mustard'),
     ('case', 'How&rsquo;d they get here?', 'Map of moves', None, EX + 'storymap.html', 'cream'),
     ('fish', 'Something&rsquo;s fishy!', 'Family mysteries', None, EX + 'mysteries.html', 'olive'),
     ('gift', 'Surprise me!', 'A random find', None, EX + 'discoveries.html', 'rust'),
   ]),
}[look]

def card(c):
    ico, title, label, text, href, tone = c
    surprise = ' data-surprise' if ico == 'gift' else ''
    if ico == 'door': surprise += ' data-btn="home-waitlist"'   # protected waitlist key: the sheet can't hide or move it
    body = f'<span class="c-text">{text}</span>' if text else ''
    return (f'<li class="c c-{tone}"><a class="c-link"{surprise} href="{href}">'
            f'<span class="c-ico">{ICON[ico]}</span>'
            f'<span class="c-label" aria-hidden="true">{label}</span>'
            f'<span class="c-title">{title}</span>{body}'
            f'<span class="c-go" aria-hidden="true">&rarr;</span></a></li>')

cards = '\n  '.join(card(c) for c in CARDS)

CSS = r'''
  html, body { min-height: 100%; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--ff-paper); color: var(--ff-ink); font: 400 var(--ff-fs-body)/1.55 var(--ff-font-body); display: flex; flex-direction: column; min-height: 100vh; }
  /* Settings bar across the top (founder pick, 12 Dec 2026: "A: Slim bar across the top"); ff-footer.js fills #ff-topset. Same place and size as before. */
  .ffl-wrap { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 6px 14px; padding: 8px 16px; min-height: 60px; background: var(--ff-plum); border-bottom: 1px solid #4a2f4e; position: relative; z-index: 30; color: var(--ff-cream); }
  #ff-topset { flex: 1 1 auto; min-width: 0; }
  .login { display: inline-flex; align-items: center; min-height: 44px; padding: 0 4px; color: var(--ff-cream); font: 600 15px/1.2 var(--ff-font-body); text-decoration: underline; text-underline-offset: 3px; }   /* the one real sign-in (founder, 15 Dec 2026; was the tester page) */
  .login:hover { color: var(--ff-lime); }
  .login:focus-visible { outline: 3px solid var(--ff-lime); outline-offset: 2px; }
  main { flex: 1 0 auto; width: 100%; max-width: 1240px; margin: 0 auto; padding: 18px 24px 8px; }
  a:focus-visible, button:focus-visible { outline: 3px solid var(--ff-focus); outline-offset: 3px; }

  /* hero: words left, a page of the example album on the TV screen right */
  .hero { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: 8px 28px; align-items: center; }
  .wm-wrap { text-align: left; }
  .wordmark { margin: 0; font: 700 clamp(1.1rem, 1.8vw, 1.4rem)/1.2 "Grandstander", Georgia, serif; letter-spacing: .02em; display: flex; align-items: center; gap: 10px; }
  .wordmark img { width: 34px; height: 34px; flex: none; }
  .wordmark .wm { justify-content: flex-start; column-gap: .25em; }
  .wm-side { color: var(--ff-plum); opacity: 1; }
  .wm-frog { color: var(--ff-olive); font-size: 1.1em; }
  .hello { margin: 10px 0 0; font: 800 var(--ff-fs-hero)/1.02 var(--ff-font-display); font-variation-settings: "SOFT" 100; letter-spacing: -.01em; color: var(--ff-plum); text-wrap: balance; }
  .h1-b { color: var(--ff-rust); }
  .lede { margin: 12px 0 0; max-width: 30em; font: 400 var(--ff-fs-lede)/1.45 var(--ff-font-display); color: var(--ff-muted); text-wrap: pretty; }
  .ctas { display: flex; flex-wrap: wrap; gap: 12px; margin: 18px 0 0; }
  .cta { display: inline-flex; align-items: center; gap: 10px; min-height: 52px; padding: 0 24px; border-radius: var(--ff-radius-pill); border: 2px solid var(--ff-rust); font: 600 1.15rem/1.2 var(--ff-font-body); text-decoration: none; touch-action: manipulation; }
  .cta::after { content: "\2192"; font-weight: 600; }
  .cta.primary { background: var(--ff-rust); color: #fff; box-shadow: inset 0 3px 0 rgba(255,255,255,.22), 0 4px 0 #6e2a1c; }
  .cta.secondary { background: #fffaf0; color: var(--ff-olive); border-color: var(--ff-olive); box-shadow: 0 4px 0 #b9c29a; }
  .cta:hover { text-decoration: underline; text-underline-offset: 3px; }
  .wl-note { margin: 8px 0 0; font-size: var(--ff-fs-small); color: var(--ff-muted); }

  /* the 70s TV screen: rounded CRT corners, cream plastic bezel (Halley's 70s tech inspo, 14 Dec) */
  .aim { margin: 8px 0 0; font-size: 17px; line-height: 1.45; }
  .glimpse { margin: 0; min-width: 0; }
  .glimpse figcaption { margin: 14px 0 0; font-size: 15px; line-height: 1.45; color: var(--ff-muted); text-align: center; }
  .stage { position: relative; aspect-ratio: 640 / 450; width: 100%; max-height: 360px; background: #f0e6d0; border-radius: 44px / 38px; border: 10px solid var(--ff-cream); box-shadow: 0 0 0 2px var(--ff-hair), 0 8px 0 #d9c9a6; overflow: hidden; }
  .stage img { position: absolute; inset: 10px 0; width: 100%; height: calc(100% - 20px); object-fit: contain; display: block; }

  /* the ways in */
  .ways { list-style: none; margin: 16px 0 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
  .c-link { position: relative; display: grid; grid-template-rows: auto auto auto 1fr; height: 100%; padding: 12px 16px 14px; border-radius: var(--ff-radius); border: 2px solid var(--ff-hair); background: var(--ff-cream); color: var(--ff-ink); text-decoration: none; text-align: center; min-height: 44px; touch-action: manipulation; transition: transform .15s ease, box-shadow .15s ease; }
  .c-link { border: 0; border-top: 12px solid var(--cap, var(--ff-orange)); box-shadow: 0 0 0 2px var(--ff-hair), 0 6px 0 #d9c9a6; }
  .c-link:hover { transform: translateY(-2px); box-shadow: 0 0 0 2px var(--ff-hair), 0 8px 0 #d9c9a6, 0 10px 22px rgba(53,31,56,.14); }
  .c-ico svg { width: 116px; height: 86px; display: block; margin: 0 0 0 -8px; }
  .c-label { display: block; margin: 4px 0 0; font: 600 .9375rem/1.3 var(--ff-font-body); letter-spacing: .06em; text-transform: uppercase; color: var(--ff-muted); }
  .c-title { display: block; margin: 2px 0 0; font: 800 var(--ff-fs-card)/1.15 var(--ff-font-display); font-variation-settings: "SOFT" 100; color: var(--ff-plum); }
  .c-text { display: block; margin: 6px 0 0; font-size: 1.05rem; line-height: 1.45; color: var(--ff-muted); }
  .c-go { align-self: end; justify-self: start; display: inline-grid; place-items: center; width: 44px; height: 44px; margin: 10px 0 0; border-radius: 50%; background: var(--ff-plum); color: #fff; font: 600 1.3rem/1 var(--ff-font-body); box-shadow: inset 0 3px 0 rgba(255,255,255,.28), inset 0 -4px 0 rgba(0,0,0,.25); }
  .c-link:hover .c-title { text-decoration: underline; text-underline-offset: 4px; }
  .c-rust .c-go { background: var(--ff-rust); } .c-olive .c-go { background: var(--ff-olive); }
  .c-mustard .c-go { background: #8a5a1a; } .c-berry .c-go { background: var(--ff-teal-deep); }
  .c-link { background: #fffaf0; text-align: left; }
  .c-rust .c-link { --cap: var(--ff-orange); } .c-olive .c-link { --cap: var(--ff-avocado); } .c-mustard .c-link { --cap: var(--ff-sunflower); } .c-berry .c-link { --cap: var(--ff-teal); }
  .demo-note { margin: 10px 0 0; text-align: center; font-size: var(--ff-fs-small); color: var(--ff-muted); }
  .more { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 18px; margin: 4px 0 0; }
  .more a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 6px; color: var(--ff-plum); font-weight: 600; text-underline-offset: 3px; }
  .feature[hidden] { display: none; }

  /* rainbow stripes and a crochet edge where the page meets the footer */
  .stripes { height: 40px; margin-top: 18px; background: var(--ff-stripes-diag); position: relative; }
  .stripes::before { content: ""; position: absolute; left: 0; right: 0; top: -12px; height: 12px; background: radial-gradient(circle at 50% 100%, #e8641c 0 6px, transparent 6.5px) 0 0 / 18px 12px repeat-x; }
  .ffcf { margin-top: 0 !important; }

  @media (max-width: 760px) { .ways { grid-template-columns: 1fr; } }
  @media (max-width: 760px) {
    main { padding: 12px 16px 6px; }
    .hero { grid-template-columns: 1fr; }
    /* phones: words and form, codeword, then the picture. Nothing in the picture takes focus, so tab order still matches. */
    main { display: flex; flex-direction: column; }
    main > .hero { display: contents; }
    main > * { order: 4; }
    .words { order: 1; } main > .cw { order: 2; }
    .glimpse { order: 3; margin: 16px 0 0; }
    .stage { max-width: 300px; max-height: 300px; margin: 0 auto; }
    .ctas { margin-top: 14px; }
    .cta { flex: 1 1 100%; justify-content: center; padding: 0 16px; font-size: 1.08rem; }
  }
  @media (max-width: 520px) {
    .ways { grid-template-columns: 1fr; gap: 10px; }
    .c-title { font-size: 1.3rem !important; }
    .c-link { grid-template-columns: 72px minmax(0, 1fr) 44px; grid-template-rows: auto auto auto; column-gap: 12px; text-align: left; align-items: center; padding: 10px 12px; }
    .c-ico { grid-row: 1 / 4; } .c-ico svg { width: 72px; height: 54px; }
    .c-label, .c-title, .c-text { grid-column: 2; }
    .c-go { grid-column: 3; grid-row: 1 / 4; align-self: center; margin: 0; }
  }
  /* Bigger text on narrow phones: the icon sits above the words so lines stay long (06 L-ld-a) */
  @media (max-width: 420px) {
    html.ff-big .c-link{ grid-template-columns: minmax(0, 1fr) 44px; }
    html.ff-big .c-ico{ grid-row: auto; grid-column: 1; }
    html.ff-big .c-label, html.ff-big .c-title, html.ff-big .c-text{ grid-column: 1; }
    html.ff-big .c-go{ grid-row: 1; grid-column: 2; align-self: start; }
  }
  @media (prefers-reduced-motion: reduce) { .c-link { transition: none; } .c-link:hover { transform: none; } }
  html.ff-calm .c-link { transition: none; } html.ff-calm .c-link:hover { transform: none; }
'''

CSS_B = r'''
  /* Look B: a warm 1970s den. Dark wood room, coloured cards. */
  body { background: var(--ff-wood) repeating-linear-gradient(90deg, rgba(0,0,0,.06) 0 2px, transparent 2px 90px); color: var(--ff-cream); }
  .wm-side { color: var(--ff-cream); } .wm-frog { color: var(--ff-lime); }
  .hello { color: var(--ff-paper); } .h1-b { color: #f3c35b; text-decoration: underline; text-decoration-thickness: 6px; text-underline-offset: 10px; text-decoration-color: #e07a2f; }
  .lede { color: var(--ff-cream); font-style: normal; font-family: var(--ff-font-body); }
  .cta.primary { background: #f3c35b; border-color: #f3c35b; color: var(--ff-ink); }
  .cta.secondary { color: var(--ff-cream); border-color: var(--ff-cream); }
  .wl-note, .demo-note { color: var(--ff-cream); }
  .c-link { border: 0; text-align: left; grid-template-rows: auto auto 1fr; padding: 14px 16px 16px; box-shadow: 0 4px 0 rgba(0,0,0,.25); }
  .c-ico svg { margin: 0; }
  .c-title { font-size: 1.6rem; }
  .c-go { position: absolute; right: 14px; bottom: 14px; margin: 0; }
  .c-link .c-title { padding-right: 52px; }
  .c-mustard .c-link { background: var(--ff-mustard); } .c-mustard .c-go { background: var(--ff-plum); }
  .c-cream .c-link { background: var(--ff-cream); } .c-cream .c-go { background: var(--ff-rust); }
  .c-olive .c-link { background: var(--ff-olive-fill); } .c-olive .c-go { background: var(--ff-plum); }
  .c-rust .c-link { background: var(--ff-rust); color: #fff; } .c-rust .c-title { color: #fff; } .c-rust .c-label { color: #fbe9dc; } .c-rust .c-go { background: #fff; color: var(--ff-rust); }
  .c-label { color: rgba(42,26,44,.85); }
  .more a { color: var(--ff-cream); }
  .stripes::before { background: radial-gradient(circle at 50% 100%, #f1e7cf 0 6px, transparent 6.5px) 0 0 / 18px 12px repeat-x; }
  @media (max-width: 520px) { .c-go { position: static; } .c-link .c-title { padding-right: 0; } }
'''

SURPRISE = r'''
<script>
(function () {
  // Surprise me: opens one of the example archive's rooms at random. Without script the link opens Finds.
  var rooms = ['wheel.html', 'storymap.html', 'across.html', 'discoveries.html?view=album', 'discoveries.html?view=stories',
               'discoveries.html?view=papers', 'discoveries.html?view=records', 'mysteries.html', 'calendar.html'];
  var a = document.querySelector('[data-surprise]');
  if (!a) return;
  a.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    location.href = '/mustermann-vandersample/' + rooms[Math.floor(Math.random() * rooms.length)];
  });
})();
</script>
'''

wordmark2 = wordmark.replace('<h1 class="wordmark">', '<p class="wordmark"><img src="/favicon.svg" alt="">').replace('</h1>', '</p>')
# Halley's card, 31 Dec 2026 ("New sentence and the album picture"): the welcome says and shows what we make. The frogs on
# their tree are in base-index.html and in this file's history. The picture is the made-up example family's album page.
AIM = 'We&rsquo;re aiming to launch in early 2027. We haven&rsquo;t set a date.'
GLIMPSE = '''<figure class="glimpse"><div class="stage"><img src="/assets/home/example-album-page.webp" width="870" height="765" alt="Two illustrated frogs dressed for a wedding in the example family album"></div>
    <figcaption>From the example family&rsquo;s album. Everyone in it is made up.</figcaption></figure>'''

head = h[:h.index('<style>')]
head = head.replace('<title>Four Frogs Family</title>', '<title>Four Frogs Family</title>\n<link rel="stylesheet" href="/fonts/fonts.css">\n<link rel="stylesheet" href="/assets/engine/tokens/v1.0.0/ff-tokens.css">')
# What Google shows (1 Jan 2027): the welcome's own sentence, the site's name, and one address for the home page.
desc = 'We build your family a website for your photos, stories and the places you’ve called home. Explore an example family, or join the waitlist.'
head = re.sub(r'(name="description" content=")[^"]*', r'\g<1>' + desc, head)
head = head.replace('<title>Four Frogs Family</title>', '<title>Four Frogs Family: a website for your family’s photos and stories</title>\n<link rel="canonical" href="https://fourfrogs.family/">')
head = head.replace('<meta property="og:type"', '<meta property="og:site_name" content="Four Frogs Family">\n<meta property="og:type"', 1)
head += '''<script type="application/ld+json">
{"@context":"https://schema.org","@graph":[
{"@type":"WebSite","@id":"https://fourfrogs.family/#website","name":"Four Frogs Family","url":"https://fourfrogs.family/","publisher":{"@id":"https://fourfrogs.family/#organization"}},
{"@type":"Organization","@id":"https://fourfrogs.family/#organization","name":"Four Frogs Family","url":"https://fourfrogs.family/","logo":"https://fourfrogs.family/apple-touch-icon.png"}
]}
</script>
'''

page = f'''{head}<style>
{fontface}{wm_css}{CSS}{CSS_B if look == 'b' else ''}
  .wm-break {{ display: none !important; }}
  .wm-pause {{ font-size: 15px; }}
</style>
</head>
<body class="look-{look}">
<header class="ffl-wrap"><div id="ff-topset"></div><a class="login" data-btn="home-login" href="/sign-in/">Sign in</a></header>
<main>
<section class="hero" aria-labelledby="hello">
  <div class="words">
    {wordmark2}
    <h1 class="hello" id="hello">{LOOK['h1']}</h1>
    <p class="lede">{LOOK['lede']}</p>
  </div>
  {GLIMPSE}
</section>

<h2 class="sr">Ways in</h2>
<ul class="ways">
  {cards}
</ul>
<!-- Optional feature slot: stays hidden unless the "Site buttons" sheet turns on a "home-feature" row (for example Silly Gilly). -->
<p class="more feature" hidden><a data-btn="home-feature" href="/">Feature</a></p>
</main>
<div class="stripes" aria-hidden="true"></div>
{scripts}{SURPRISE}</body>
</html>
'''
# Family codeword box (15 Dec 2026): CSS after the look's CSS, the form under the lede, its two scripts before ff-buttons.js.
import hashlib, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
def stamp(rel): return hashlib.sha1(open(os.path.join(ROOT, rel), 'rb').read()).hexdigest()[:8]
CW_CSS = '''
  /* Family codeword: one compact row under the welcome, always in the same place (founder, 15 Dec 2026). Routes to an archive's front door; not a sign-in (RC03). */
  .words { min-width: 0; }   /* the codeword row must never widen the welcome column (06 F-cw-a) */
  .cw { margin: 20px 0 0; display: grid; grid-template-columns: auto minmax(0, 24em) 1fr; align-items: center; gap: 0 14px; }
  .cw .cw-msg { margin: 0; }
  @media (max-width: 1000px) { .cw { grid-template-columns: minmax(0, 34em); } }
  .cw label { display: block; margin: 0 0 4px; font: 600 1rem/1.3 var(--ff-font-body); color: var(--ff-plum); }
  .cw-row { display: flex; gap: 8px; }
  .cw input { flex: 1 1 auto; width: 100%; min-width: 0; min-height: 48px; padding: 0 14px; border: 2px solid #8a6a8d; border-radius: 12px; background: #fffaf0; color: var(--ff-ink); font: 400 1.05rem/1.2 var(--ff-font-body); }
  .cw input:focus-visible { outline: 3px solid var(--ff-focus); outline-offset: 2px; border-color: var(--ff-plum); }
  .cw button { flex: none; min-height: 48px; padding: 0 18px; border: 0; border-radius: var(--ff-radius-pill); background: var(--ff-plum); color: #fff; font: 600 1.05rem/1.2 var(--ff-font-body); cursor: pointer; touch-action: manipulation; }
  .cw button:hover { text-decoration: underline; text-underline-offset: 3px; }
  .cw button:disabled { opacity: .7; cursor: progress; }
  .cw-msg { min-height: 1.4em; margin: 4px 0 0; font-size: var(--ff-fs-small); color: var(--ff-muted); }
  .cw-msg.bad { color: #8a1c1c; }
  @media (max-width: 360px) { .cw-row { flex-wrap: wrap; } .cw button { flex: 1 1 100%; } }
  html.ff-big .cw-row { flex-wrap: wrap; } html.ff-big .cw button { flex: 1 1 100%; }
'''
CW_FORM = '''    <form class="cw" id="cw-form" autocomplete="off" novalidate>
      <label for="cw-word">Have a family codeword?</label>
      <div class="cw-row"><input id="cw-word" name="cw" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="cw-msg"><button id="cw-go" type="submit">Find our family</button></div>
      <p class="cw-msg" id="cw-msg" role="status" aria-live="polite"></p>
    </form>
'''
page = page.replace("\n  .wm-break { display: none !important; }", CW_CSS + "\n  .wm-break { display: none !important; }", 1)
page = page.replace('<h2 class="sr">Ways in</h2>', CW_FORM.replace('\n    ', '\n').lstrip() + '\n<h2 class="sr">Ways in</h2>', 1)
# Waitlist form in the welcome (Halley 31 Dec 2026: "the waitlist should be more prominent right now"). Same endpoint,
# script and promise as /your-family/; the script is lifted from that page so the two can't drift. The sheet records page "/".
yf = open(os.path.join(ROOT, 'your-family/index.html'), encoding='utf-8').read()
i = yf.index('<script>\n{\n  const ENDPOINT')
WL_JS = yf[i:yf.index('</script>', i) + 9]
back = "a.href = '/'; a.textContent = 'Return to the homepage';"
assert back in WL_JS
WL_JS = WL_JS.replace(back, "a.href = '/mustermann-vandersample/'; a.textContent = 'Explore an example family';")
WL_CSS = '''
  /* Waitlist: the one main action on the page */
  .wl { margin: 14px 0 0; max-width: 36em; display: grid; gap: 6px; }
  .wl label { font: 600 1.15rem/1.3 var(--ff-font-body); color: var(--ff-plum); }
  .wl-row { display: flex; gap: 8px; }
  .wl input[type=email] { flex: 1 1 auto; width: 100%; min-width: 0; min-height: 52px; padding: 0 14px; border: 2px solid #8a6a8d; border-radius: 12px; background: #fff; color: var(--ff-ink); font: 400 1.125rem/1.2 var(--ff-font-body); }
  .wl input:focus-visible { outline: 3px solid var(--ff-focus); outline-offset: 2px; border-color: var(--ff-plum); }
  .wl button { flex: none; min-height: 52px; padding: 0 24px; border: 2px solid var(--ff-plum); border-radius: var(--ff-radius-pill); background: var(--ff-lime); color: var(--ff-plum); font: 600 1.125rem/1.2 var(--ff-font-body); cursor: pointer; touch-action: manipulation; }
  .wl button:hover { text-decoration: underline; text-underline-offset: 3px; }
  .wl button:disabled { cursor: progress; }
  .wl .notice { margin: 0; font-size: 15px; line-height: 1.45; color: var(--ff-muted); }
  .wl .notice a, .wl-done a { color: var(--ff-plum); font-weight: 600; text-underline-offset: 3px; }
  .wl-msg { margin: 0; font-size: var(--ff-fs-small); font-weight: 600; color: var(--ff-plum); }
  .wl-msg:empty { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .wl-msg.bad { color: #8a1c1c; }
  .wl-trap { position: absolute; left: -9999px; width: 1px; height: 1px; overflow: hidden; }
  .wl-done { margin: 14px 0 0; max-width: 36em; display: grid; gap: 6px; }
  .wl-done h2 { margin: 0; font: 600 1.25rem/1.3 var(--ff-font-body); color: var(--ff-plum); }
  .wl-done p { margin: 0; font-size: var(--ff-fs-small); }
  .wl-done a { display: inline-flex; align-items: center; min-height: 44px; }
  .wl-done:focus { outline: 3px solid var(--ff-focus); outline-offset: 6px; border-radius: 8px; }
  @media (max-width: 520px) { .wl-row { flex-wrap: wrap; } .wl button { flex: 1 1 100%; } }
  /* phones: Tell us steps aside while someone is in the waitlist form, so it never covers the field */
  @media (max-width:599px){body:has(#wl:focus-within) .fffb{visibility:hidden}}
  html.ff-big .wl-row { flex-wrap: wrap; } html.ff-big .wl button { flex: 1 1 100%; }
'''
WL_FORM = '''    <form class="wl" id="wl" novalidate>
      <label for="wl-email">Join the waitlist with your email address</label>
      <p class="notice" id="wl-notice">For anyone 18 or older. We&rsquo;ll email a confirmation, then occasional updates, invitations to give feedback, and opening news.</p>
      <div class="wl-row"><input id="wl-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="wl-notice wl-more wl-msg"><button id="wl-go" type="submit">Join the waitlist</button></div>
      <p class="wl-msg" id="wl-msg" role="status" aria-live="polite"></p>
      <p class="notice" id="wl-more">Free to join. Joining doesn&rsquo;t reserve an archive. <a href="/privacy/">Privacy notice</a></p>
      <div class="wl-trap" aria-hidden="true"><label for="wl-web">Leave this empty</label><input id="wl-web" name="website" type="text" tabindex="-1" autocomplete="off"></div>
    </form>
'''
page = page.replace("\n  .wm-break { display: none !important; }", WL_CSS + "\n  .wm-break { display: none !important; }", 1)
page = page.replace(LOOK['lede'] + '</p>\n', LOOK['lede'] + '</p>\n    <p class="aim">' + AIM + '</p>\n' + WL_FORM, 1)
assert '<script src="/ff-buttons.js"' in page
page = page.replace('<script src="/ff-buttons.js"', WL_JS + '\n<script src="/ff-buttons.js"', 1)
# the live page's manifest link (added to index.html by hand on 21 Dec)
page = page.replace('<link rel="icon" href="/favicon.ico"', '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="icon" href="/favicon.ico"', 1)
page = page.replace('<script src="/ff-buttons.js"', '<script src="/assets/codeword/codewords.js?v=%s" defer></script>\n<script src="/assets/codeword/ff-codeword.js?v=%s" defer></script>\n<script src="/ff-buttons.js"' % (stamp('assets/codeword/codewords.js'), stamp('assets/codeword/ff-codeword.js')), 1)
import sys; sys.dont_write_bytecode = True   # no __pycache__: the site copy publish loop stops on any unexpected file
import sys as _sys; _sys.path.insert(0, os.path.join(ROOT, 'tools')); import site_header
page = site_header.apply('index.html', page)   # the shared main-site header
open(out, 'w', encoding='utf-8').write(page)
print(out, len(page))
