#!/usr/bin/env python3
"""Builds /pricing/, /pricing/thank-you/ and /family-and-friends/ from one price list.

Change PRICES or CHECKOUT below and run:  python3 tools/pricing/build.py
The page shell (top bar, frog symbol, footer band, palette) is read from your-family/index.html so the pages stay
in step with the waitlist page. Prices are shown only from PRICES; nothing else on the page names an amount.

Rules (project instructions, Commercial & Trust; Security): payment never grants archive access by itself, checkout is
Stripe's hosted page (no card data or keys on this site), equal-rate monthly and yearly (founder, 8 Dec 2026), no
urgency, no progress bars. Family and friends is a waitlist, not a purchase (founder, 13 Dec 2026).
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]

# Founder decision, 13 Dec 2026, 7:45 pm PT: Halley picked A ("$149 build + $12/mo; F&F $99"). An accidental tap on B at 7:42 pm was withdrawn.
PRICES = {
    'build': 149,        # we build your archive, one time (includes the $29 setup)
    'month': 12,         # membership, monthly
    'year': 144,         # membership, yearly: the same rate as 12 months (no annual discount)
    'ff_build': 99,      # family and friends build, slower
}
# Stripe Payment Links (Stripe-hosted checkout). Empty = checkout not open: the page shows the waitlist instead.
# Test-mode links start https://buy.stripe.com/test_ ; live links need the founder's go.
CHECKOUT = {
    # Founder 14 Dec 2026, 9:34 pm PT: go live with the buy button hidden until live links + Counsel's terms are ready.
    # Sandbox links for testing: build https://buy.stripe.com/test_fZu28t4KVag5gVAfp58g001 , support https://buy.stripe.com/test_8x2aEZ2CN2ND6gW1yf8g002
    'build': '',
    # Founder card 14 Dec 2026, 9:31 pm PT ("Open Chip in + Support by the 18th") and 15 Dec ("Chip in managed, Support plain").
    # Both are LIVE Stripe Payment Links where the customer chooses the amount, with no preset. Empty = card says "coming".
    'chip': 'https://buy.stripe.com/9B68wP7dq4O4eAk7525kk03',   # Managed Payments ON (SaaS personal use), live 15 Dec 2026
    'support': 'https://buy.stripe.com/3cI7sLcxK80gbo8bli5kk00',   # plain gift, Managed Payments off, live 15 Dec 2026
    # Founder 14 Dec 2026, 9:50 pm PT: founding-member gift Wheels, first 50 only: $99 = Wheel + 1 year; $149 = 3 years;
    # $199 = 5 years (normally $500; regular service $100 a year, her 9:49 pm card). Stripe link: $99 "Founding gift Wheel",
    # limited to 50 payments, optional "2 more years of service" $50, quantity 1-2.
    'gift_wheel': 'https://buy.stripe.com/3cI5kD7dqa8ofEo1KI5kk02',
    # Founder, same time: "allow people to also buy any amount, spend later". Customer chooses amount; code emailed by us.
    'gift_card': 'https://buy.stripe.com/7sY4gzeFS94kfEo4WU5kk01',
}
# Gift Wheels: Stripe enforces the cap. Update GIFT_WHEELS_SOLD from the Stripe dashboard (payment link
# plink_1UmodXHfrcfKWshit6auK1KE, Payments) and rebuild; the page shows a countdown once fewer than 25 are left.
GIFT_WHEELS_CAP = 50
GIFT_WHEELS_SOLD = 0
STATUS_TEST = False  # True while CHECKOUT holds test-mode links: the page says plainly that no real payment is taken.
# Family preview (founder copy, 14 Dec 2026, 2:31 am PT, "for https://fourfrogs.family/pricing/"): /pricing/ shows her
# preview text in her words. False brings back the price cards above (the approved prices stay in PRICES).
FAMILY_PREVIEW = True

SRC = (ROOT / 'your-family' / 'index.html').read_text()
CSS = SRC[SRC.index('<style>') + 7:SRC.index('</style>')]
CSS = CSS.split('.ideas{', 1)[0]  # keep tokens, top bar, base, button, form; drop waitlist-page layout
CSS = re.sub(r'/\*.*?\*/', '', CSS, flags=re.S)
SVG_TOP = SRC[SRC.index('<svg width="0"'):SRC.index('</header>') + 9]
FOOT = SRC[SRC.index('<footer class="band">'):SRC.index('</footer>') + 9]
FOOTER_JS = re.search(r'<script src="/assets/engine/[^"]+/ff-footer\.js"[^>]*></script>', SRC).group(0)  # same engine version as the waitlist page
ENDPOINT = re.search(r"const ENDPOINT = '([^']+)'", SRC).group(1)
FORM_CSS = '\n'.join(l for l in SRC[SRC.index('<style>'):SRC.index('</style>')].splitlines()
                     if l.startswith(('.sr{', '.wl{', '.wl label', '.wl input', '.notice', '.btn', '.wl-msg', '.small', '.wl-trap', '.wl-done')))
# 06 F-gf-a: the /gift/ code field is a text input; give it the same look and 52 px height as the email field.
FORM_CSS = FORM_CSS.replace('.wl input[type=email]', '.wl input[type=email],.wl input[type=text]')

PAGE_CSS = """
.wrap{max-width:1040px;margin:0 auto;padding:12px 16px 32px}
/* Compact page row (founder correction 14 Dec 2026; Design Bible 04 §1, §2.4): the h1 is a slim row, never a big
   heading, and nothing sits between it and the first choice. tools/compact_header_check.js fails a regression. */
.ph{display:flex;align-items:center;min-height:44px;margin:0 0 12px;border-bottom:1px solid var(--line)}
h1{margin:0;font:600 17px/1.3 Inter,system-ui,sans-serif;color:var(--purple)}
h2{margin:0 0 8px;font-size:var(--t-lead);line-height:1.3;color:var(--purple)}
.plans{display:grid;gap:36px;grid-template-columns:repeat(auto-fit,minmax(min(20em,100%),1fr));margin:0 0 24px}
.plan{border-top:2px solid var(--lav);padding:12px 0 0;display:grid;gap:8px;align-content:start}
.plan.main{border-top:6px solid var(--purple)}
.plan p{margin:0}
.eq .pb{display:grid;gap:8px;align-content:start}
.pause-all{margin:0 0 24px}
.paused{margin:0;min-height:44px;display:flex;align-items:center;font-size:var(--t-small);color:var(--muted);font-weight:600}
.eq>.plan.wide{grid-column:1/-1;grid-row:auto;grid-template-rows:none}
@media (min-width:44em){.eq .wide ul.inc{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px 36px;padding-left:20px}}
@supports (grid-template-rows:subgrid){.eq{row-gap:0}.eq>.plan{grid-row:span 4;grid-template-rows:subgrid;row-gap:8px;margin-bottom:36px}.eq .btn{align-self:start}}
.plan :is(h2,h3){margin:0;font-size:var(--t-lead);line-height:1.3;color:var(--purple)}
.price{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.price li{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px}
.amt{font:700 24px/1.2 Inter,system-ui,sans-serif;color:var(--purple)}
.per{color:var(--muted)}
.plan ul.inc{margin:0;padding-left:20px;display:grid;gap:4px}
.note{font-size:var(--t-small);line-height:1.45;color:var(--muted)}
.test{margin:0 0 16px;padding-left:12px;border-left:4px solid var(--purple);font-weight:600}
.btn{text-decoration:none}
.link{color:var(--purple);font-weight:600;text-underline-offset:3px}
.qs{max-width:44em}
.qs details{border-top:1px solid var(--line);padding:4px 0}
.qs summary{cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600;color:var(--purple)}
.qs summary:focus-visible{outline:3px solid var(--purple);outline-offset:2px;border-radius:6px}
.qs details p{margin:0 0 12px;max-width:40em}
.box{background:#fff;border:1px solid var(--line);border-radius:16px;padding:20px;max-width:38em}
@media (min-width:760px){.wrap{padding:16px 32px 32px}}
"""


def money(n):
    return '$' + str(n)


def page(path, title, desc, body, script=''):
    canon = 'https://fourfrogs.family' + path
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<script src="/assets/feedback/ff-feedback.js" defer></script>
<title>{html.escape(title)} | Four Frogs Family</title>
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<meta name="description" content="{html.escape(desc)}" />
<meta name="robots" content="noindex" />
<link rel="canonical" href="{canon}" />
<link rel="stylesheet" href="/fonts/fonts.css" />
<!-- Built by tools/pricing/build.py: edit the price list there, not here. -->
<style>{CSS}
{FORM_CSS}
{PAGE_CSS}</style>
</head>
<body>
{SVG_TOP}

<main class="wrap">
{body}
</main>

{FOOT}
{script}
{FOOTER_JS}
</body>
</html>
"""


P = {k: money(v) for k, v in PRICES.items()}
open_ = bool(CHECKOUT['build'])
test_note = ('<p class="test" role="note">Test checkout: no real payment is taken on this page yet.</p>'
             if open_ and STATUS_TEST else '')
buy = (f'<a class="btn" href="{html.escape(CHECKOUT["build"])}">Start my family archive</a>'
       '<p class="note">Payment happens on Stripe&rsquo;s secure checkout page. You&rsquo;ll see the total before you pay.</p>'
       if open_ else
       '<a class="btn" href="/your-family/#waitlist">Join the waitlist</a>'
       '<p class="note">We&rsquo;re not taking orders yet. Join the waitlist and we&rsquo;ll tell you when we are.</p>')

pricing = f"""<div class="ph"><h1>What it costs</h1></div>
{test_note}
<div class="plans">
 <section class="plan main" aria-labelledby="p1">
  <h2 id="p1">Your family archive</h2>
  <ul class="price">
   <li><span class="amt">{P['build']}</span><span class="per">once, to build your archive</span></li>
   <li><span class="amt">{P['month']}</span><span class="per">a month after it&rsquo;s ready, or {P['year']} a year</span></li>
  </ul>
  <ul class="inc">
   <li>We put your archive together for you.</li>
   <li>Your membership starts only when your archive is ready.</li>
   <li>Paying monthly or yearly costs the same. Pick what suits you.</li>
   <li>Relatives you invite can look for free.</li>
  </ul>
  {buy}
 </section>
 <section class="plan" aria-labelledby="p2">
  <h2 id="p2">Family and friends</h2>
  <p>Saw an archive a relative or friend shared with you? You can have one for your own family. It costs less and takes longer.</p>
  <ul class="price">
   <li><span class="amt">{P['ff_build']}</span><span class="per">once, to build your archive</span></li>
   <li><span class="amt">{P['month']}</span><span class="per">a month after it&rsquo;s ready, or {P['year']} a year</span></li>
  </ul>
  <p class="note">This is a waitlist, not a purchase. We&rsquo;ll email you when we can start yours.</p>
  <a class="btn" href="/family-and-friends/">Join the family and friends waitlist</a>
 </section>
</div>
<section class="qs" aria-labelledby="qh">
 <h2 id="qh">Questions</h2>
 <details><summary>Does paying give someone access to my archive?</summary><p>No. Paying never opens an archive to anyone. Your family decides who can see it.</p></details>
 <details><summary>Do my relatives have to pay to look?</summary><p>No. Relatives you invite can look at your archive for free.</p></details>
 <details><summary>Can I stop paying?</summary><p>Yes, any time. Before you cancel, we&rsquo;ll tell you plainly what happens to your archive and how to keep a copy.</p></details>
 <details><summary>Why is monthly the same as yearly?</summary><p>Paying for a whole year at once isn&rsquo;t easy for every family, so we don&rsquo;t charge more for paying monthly.</p></details>
 <details><summary>Can I give an archive as a gift?</summary><p>Not yet. Email <a class="link" href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a> and we&rsquo;ll let you know when you can.</p></details>
 <details><summary>Who do I ask about a payment?</summary><p>Email <a class="link" href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a>. Never send card numbers by email.</p></details>
</section>"""

# Optional support (founder, 13 Dec 2026). Kept apart from purchases: it buys and unlocks nothing, has no preset
# amounts, no reminders, and is not called a donation (FFF is a for-profit company, so it isn't tax-deductible).
# Wording waits on Counsel and Finance. Hidden while CHECKOUT['support'] is empty.
support = (f"""<section class="box" aria-labelledby="sh" style="margin:0 0 24px">
 <h2 id="sh">Support Four Frogs Family</h2>
 <p>If you&rsquo;d like to help us keep going, you can send any amount you choose. It&rsquo;s completely optional.</p>
 <p class="note">This is a gift to a small for-profit company, not a charitable donation, so it isn&rsquo;t tax-deductible. It doesn&rsquo;t buy anything or open any archive.</p>
 <p><a class="link" href="{html.escape(CHECKOUT['support'])}">Send a gift of support</a></p>
</section>""" if CHECKOUT['support'] else '')
pricing = pricing.replace('<section class="qs"', support + '\n<section class="qs"')

# 15 Dec 2026: Chip in and Support open with live links. The row keeps "Free preview": looking at a Wheel stays free.
# Wording proposed to Counsel/Finance (handbook inbox/to-chatgpt/2026-12-15-from-cto-to-counsel-finance-chip-in-support-wording.md).
# Counsel reply 27 Dec 2026 (handbook inbox/to-claude/2026-12-27-from-counsel-to-cto-pricing-checkout-clearance-reply.md):
# - PAUSED options keep their card (information only) but show Counsel's interim line instead of a pay button.
#   Pausing the site button does NOT switch off the Stripe link; that is a separate step in Stripe.
# - The blanket "Made a mistake? ... we'll refund it." line is gone. Refund terms are proposed, not adopted:
#   add REFUND_TERMS[...] only once Halley adopts them. Any payment made under the old line still gets it honoured.
# - Seller lines are Counsel's exact copy. Chip in names Stripe as seller (Managed Payments) and carries no rate
#   until Halley adopts one ("Decide what a Chip in buys" thread). "Payment", never "gift", for Chip in. Its text is
#   Counsel §5 word for word minus "Checkout shows how much time your payment adds" (no rate yet; 06 L-cs-a).
# - No "never expires" promise for Wheel codes; the gift card balance keeps "does not expire, no fees".
PAUSED = {'chip', 'support', 'gift_wheel', 'gift_card'}   # Counsel's recommendation; Halley decides (card 28 Dec)
REFUND_TERMS = {}   # e.g. {'support': '<p class="note">...</p>'} once adopted
# 30 Dec reformat (Halley "this page needs reformatting"): Counsel's interim line is said ONCE, under the header row,
# and each paused section keeps a short "Online payments paused." in its button's place, so nothing jumps when it reopens.
PAUSE_NOTE = '<p class="paused">Online payments paused.</p>'
SELLER = '<p class="note">Halley Day LLC operates Four Frogs Family and is the seller for this offer. Stripe processes the payment.</p>'
SELLER_SUP = '<p class="note">Halley Day LLC operates Four Frogs Family and receives this payment. Stripe processes the payment.</p>'
SELLER_CHIP = ('<p class="note">Stripe is the seller for this payment. Halley Day LLC, operating Four Frogs Family, provides the '
               'Wheel coverage. For payment help, use the support link in your Stripe receipt.</p>')
def cta(key, label, seller):
    """The button + small print of a card: Counsel's interim line while paused, otherwise the button and seller line."""
    if key in PAUSED or not CHECKOUT[key]:
        return PAUSE_NOTE
    return f'<a class="btn" href="{html.escape(CHECKOUT[key])}">{label}</a>\n  {seller}{REFUND_TERMS.get(key, "")}'
if CHECKOUT['chip']:
    chip = f"""<p>Pay toward coverage for this family&rsquo;s Wheel. This is a one-time payment for archive coverage. It does not renew or grant archive access.</p>
  <p class="note">It is not a charitable donation and is not deductible as a charitable contribution.</p>
  {cta('chip', 'Chip in', SELLER_CHIP)}"""
else:
    chip = """<p>Soon, relatives will be able to pay toward the same family&rsquo;s archive coverage, with no automatic renewal.</p>
  <p class="note"><em>Coming after the family preview.</em></p>"""
if CHECKOUT['support']:
    sup = f"""<p>Make a voluntary payment to support Four Frogs Family, a for-profit business.</p>
  <p class="note">This payment gives you no goods, services or archive access. It is not a charitable donation and is not deductible as a charitable contribution.</p>
  {cta('support', 'Support Four Frogs', SELLER_SUP)}"""
else:
    sup = """<p>We&rsquo;re building Four Frogs Family so more families can discover, share and preserve their stories. Voluntary support will be available later, in any amount you choose.</p>
  <p class="note"><em>Coming soon.</em></p>"""
left = max(GIFT_WHEELS_CAP - GIFT_WHEELS_SOLD, 0)
if CHECKOUT['gift_wheel'] and left:
    count = (f'<p class="note"><strong>{left} of {GIFT_WHEELS_CAP} left.</strong></p>' if left < 25 and 'gift_wheel' not in PAUSED else '')
    gw = f"""<p>For the first {GIFT_WHEELS_CAP} founding family Wheels. We build a Family Wheel for your family, or as a gift for someone you choose.</p>
  <ul class="inc">
   <li>$99 includes the Wheel build and one year of service.</li>
   <li>$149 includes the build and three years of service in total.</li>
   <li>$199 includes the build and five years of service in total.</li>
  </ul>
  {count}
  <p class="note">We email you a code to use yourself or pass on. It starts one build request and doesn&rsquo;t give access to any archive. No automatic renewal.</p>
  {cta('gift_wheel', 'Become a founding family', SELLER)}"""
else:
    gw = f"""<p>All {GIFT_WHEELS_CAP} founding family places are taken. Thank you!</p>"""
gc = (f"""<p>Choose the amount shown at checkout. This card can be used for eligible Four Frogs Family purchases.</p>
  <p class="note">The balance does not expire and there are no fees. Cash redemption is available where required by law. For your balance or cash redemption, email <a class="link" href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a>. A gift card gives no archive access.</p>
  {cta('gift_card', 'Buy a gift card', SELLER)}""" if CHECKOUT['gift_card'] else '')
gifts = (f""" <section class="plan" aria-labelledby="h-gc">
  <h2 id="h-gc">Gift card</h2>
  {gc}
 </section>
""" if gc else '') + (f""" <section class="plan wide" aria-labelledby="h-gw">
  <h2 id="h-gw">Become a founding family</h2>
  {gw}
 </section>
""" if CHECKOUT['gift_wheel'] else '')
# Founder correction, 14 Dec 2026 (10:10 am PT): one compact row, then the three choices straight away. No big
# heading, lede or "Want to help?". Support has no suggested amount: visitors choose their own, nothing preselected.
# 31 Dec 2026, Halley: "the waitlist should be more prominent right now". The waitlist form is the first thing under the
# row, with /your-family/'s own promise and script (page=/pricing/ in the sheet). It replaces the "Not ready yet?" card.
WAIT = """<section class="first" id="waitlist" aria-labelledby="h-wl">
 <h2 id="h-wl">Join the waitlist</h2>
 <form class="wl" id="wl" novalidate>
  <label for="wl-email">Email address</label>
  <p class="notice" id="wl-notice">For anyone 18 or older. We&rsquo;ll email a confirmation, then occasional updates, invitations to give feedback, and opening news.</p>
  <div class="wl-row"><input id="wl-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="wl-notice wl-more wl-msg" /><button class="btn" id="wl-go" type="submit">Join the waitlist</button></div>
  <p class="wl-msg" id="wl-msg" role="status" aria-live="polite"></p>
  <p class="notice" id="wl-more">Free to join. Joining doesn&rsquo;t reserve an archive. <a href="/privacy/">Privacy notice</a></p>
  <div class="wl-trap" aria-hidden="true"><label for="wl-web">Leave this empty</label><input id="wl-web" name="website" type="text" tabindex="-1" autocomplete="off" /></div>
 </form>
</section>"""
WAIT_CSS = """  /* phones: Tell us steps aside while someone is in the waitlist form, so it never covers the field */
  @media (max-width:599px){body:has(#wl:focus-within) .fffb{visibility:hidden}}
.first{margin:0 0 28px;max-width:44em;border-top:1px solid var(--line);padding:16px 0 0}
/* sections on the page, no boxes; one row per length of time */
.cl{max-width:44em;margin:0 0 28px;border-top:1px solid var(--line);padding:16px 0 0}
.ph+.cl{border-top:0;padding-top:0}
.cl p{margin:0 0 12px}
.terms{margin:0 0 12px;padding:0;list-style:none;border-top:1px solid var(--line)}
.terms li{display:flex;align-items:center;gap:12px;min-height:52px;border-bottom:1px solid var(--line)}
.terms b{color:var(--purple)}
.terms .amt{margin-left:auto;font-size:20px}
.cl details{border-bottom:1px solid var(--line)}
.cl summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:var(--purple);list-style:none}
.cl summary::-webkit-details-marker{display:none}
.cl summary:focus-visible{outline:3px solid var(--purple);outline-offset:2px;border-radius:6px}
.cl summary::after{content:'+';margin-left:auto;font-size:22px;padding:0 8px}
.cl details[open] summary::after{content:'\\2212'}
.cl .help{margin:12px 0 0}
.cl .link{display:inline-block;padding:10px 0}
.wl-row{display:flex;flex-wrap:wrap;gap:12px}
.wl-row input[type=email]{flex:1 1 16em;width:auto}
@media (max-width:600px){.wl-row .btn{flex:1 1 100%}}
/* Halley's card, 2 Jan 2027: on a computer the waitlist sits beside the prices, and the two lower parts share a row.
   Phones and tablets keep one column, and so does Bigger text until each column has room. */
@media (min-width:900px){
main:has(>.cl+.first){display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 48px;align-items:start}
main:has(>.cl+.first)>.ph{grid-column:1/-1}
main:has(>.cl+.first)>section{max-width:none;width:100%}
.cl+.first{border-top:0;padding-top:0}
.cl .link{margin:-10px 0}
}
@media (min-width:900px) and (max-width:1124px){
html.ff-big main:has(>.cl+.first){display:block}
html.ff-big main:has(>.cl+.first)>section{max-width:44em}
html.ff-big .cl+.first{border-top:1px solid var(--line);padding-top:16px}
}
"""
# Halley's card, 31 Dec 2026 ("Prices first, then the waitlist"): title Prices, one list by length of time, the pause line,
# then the waitlist. Chip in, gift card and support keep Counsel's words and fold away at the bottom. What happens when
# the time runs out is NOT on the page: how long viewing and a free copy stay open isn't decided, and Counsel hasn't seen it.
assert GIFT_WHEELS_SOLD < GIFT_WHEELS_CAP, 'the founding prices are gone: decide the new ones first'
assert 'gift_wheel' in PAUSED, 'this list has no pay button yet: it needs one checkout link per length of time first'
AIM = 'We&rsquo;re aiming to launch in early 2027. We haven&rsquo;t set a date.'
TERMS = [('1 year', 99), ('3 years', 149), ('5 years', 199)]   # founding offer, first GIFT_WHEELS_CAP families, build included
HELP = 'mailto:ribbit@fourfrogs.family'
fold = lambda t, body: f'<details><summary>{t}</summary>\n  {body}\n </details>' if body else ''
preview = f"""<div class="ph"><h1>Prices</h1></div>
<section class="cl" aria-labelledby="h-long">
 <h2 id="h-long">Choose how long</h2>
 <p>We build a Family Wheel for your family and look after it for the time you choose. Every price includes building it.</p>
 <ul class="terms">{''.join(f'<li><b>{t}</b><span class="amt">${a}</span></li>' for t, a in TERMS)}</ul>
 <p>You pay once. It doesn&rsquo;t renew. These are the prices for the first {GIFT_WHEELS_CAP} founding families.</p>
 <p><strong>Payments are paused.</strong> {AIM}</p>
</section>
{WAIT}
<section class="cl" aria-labelledby="h-code">
 <h2 id="h-code">For your family, or as a gift</h2>
 <p>We email you a code. Use it yourself or pass it on. It starts one build request. <a class="link" href="/gift/">Use a gift code</a></p>
 <p>Paying or using a code doesn&rsquo;t give anyone access to an archive.</p>
</section>
<section class="cl" aria-labelledby="h-other">
 <h2 id="h-other">Other ways to pay</h2>
 {fold('Chip in for a Wheel', chip)}
 {fold('Gift card', gc)}
 {fold('Support Four Frogs', sup)}
 <p class="help">For help with an existing payment or gift code, email <a class="link" href="{HELP}">ribbit@fourfrogs.family</a>.</p>
</section>"""
if FAMILY_PREVIEW:
    pricing = preview

# Council 30 Dec 2026: anyone can open this address, so it never says a payment was made or received.
thanks = """<div class="box" role="status" tabindex="-1" id="ok">
 <h1>Checking a payment?</h1>
 <p>This page can&rsquo;t tell whether a payment went through. If it did, Stripe emails a receipt to the address used to pay.</p>
 <p>No receipt? Please don&rsquo;t pay again. Email <a class="link" href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a> and a person will check. Leave out card numbers, passwords and gift codes.</p>
 <p><a class="link" style="display:inline-flex;align-items:center;min-height:44px" href="/">Return to the homepage</a></p>
</div>"""

# Founder card 14 Dec 2026, 9:35 am PT: during the family preview this page shows no prices.
# Founder, 1 Jan 2027: the footer has no Prices link; prices are behind "Get one for your family", so this page links to them.
FF_PRICE_LINE = ('' if FAMILY_PREVIEW else
                 f"Your archive costs less ({P['ff_build']} to build, then {P['month']} a month) and takes longer, because we build these when we have room. <a class=\"link\" href=\"/pricing/\">See all prices</a>")
ff = f"""<section class="box" aria-labelledby="wl-h">
 <h1 id="wl-h">Want one for your family?</h1>
 <p class="form-line">If someone shared their family archive with you, you can join our family and friends waitlist.{(" " + FF_PRICE_LINE) if FF_PRICE_LINE else ""}</p>
 <form class="wl" id="wl" novalidate>
  <label for="wl-email">Email address</label>
  <input id="wl-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="wl-notice wl-msg" />
  <p class="notice" id="wl-notice">Free, for adults 18 and over. We send one email to confirm. Joining doesn&rsquo;t reserve or buy an archive. You don&rsquo;t need to tell us who shared theirs. <a href="/privacy/">Privacy notice</a></p>
  <label class="wl-open" for="wl-open"><input id="wl-open" name="open" type="checkbox" /><span>Email me once if a family and friends place opens. I can leave the list at any time.</span></label>
  <button class="btn" id="wl-go" type="submit">Join the waitlist</button>
  <p class="wl-msg" id="wl-msg" role="status" aria-live="polite"></p>
  <div class="wl-trap" aria-hidden="true"><label for="wl-web">Leave this empty</label><input id="wl-web" name="website" type="text" tabindex="-1" autocomplete="off" /></div>
 </form>
 <p><a class="link" style="display:inline-flex;align-items:center;min-height:44px" href="/pricing/">See the prices</a></p>
</section>"""

# The form script is the waitlist page's own, unchanged except the no-email line below. It posts page=/family-and-friends/,
# which the waitlist sheet already stores (column J), so these signups are told apart with no Apps Script change.
s0 = SRC.index('<script>\n{\n  const ENDPOINT')
FORM_JS = SRC[s0:SRC.index('</script>', s0) + 9]
# 06 L-91a: mark a bad email as invalid for assistive tech, and clear it when the visitor edits.
FORM_JS = FORM_JS.replace("const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };",
                          "const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); if (bad) email.setAttribute('aria-invalid', 'true'); else email.removeAttribute('aria-invalid'); };")
assert 'aria-invalid' in FORM_JS
PRICING_JS = FORM_JS  # Prices keeps the waitlist page's own wording
# This page promises one confirmation email and nothing else, so it never mentions updates.
UPD = "We\\u2019ll be in touch from time to time with updates."
assert UPD in FORM_JS
FORM_JS = FORM_JS.replace(UPD, "You don\\u2019t need to do anything else.")
assert ENDPOINT in FORM_JS
# Counsel, 1 Jan 2027: a separate unticked box for the one opening email. The script keeps the choice and its date (column L).
# The Google script must take it before this page goes live, or the choice is lost.
SENT = "page: location.pathname };"
assert FORM_JS.count(SENT) == 1
FORM_JS = FORM_JS.replace(SENT, "page: location.pathname, open: document.getElementById('wl-open').checked };")

# Founder 15 Dec 2026: gift codes are ready-made and handled by hand (no code system yet). This page is where a
# receiver "redeems" one: it opens an email to us with the code. Nothing is checked or stored on the site, and a code
# never opens an archive; we start their Wheel or apply the credit by hand.
gift = """<section class="box" aria-labelledby="g-h">
 <h1 id="g-h">Use a gift code</h1>
 <p class="form-line">Got a Four Frogs Family gift? Type your code to write us an email with it.</p>
 <form class="wl" id="gc" novalidate>
  <label for="gc-code">Gift code</label>
  <input id="gc-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" required aria-describedby="gc-notice gc-msg" />
  <button class="btn" type="submit">Write the email</button>
  <p class="notice" id="gc-notice">This opens a draft in your email app. We don&rsquo;t get your code until you press Send there. For a Wheel, tell us whose family it&rsquo;s for.</p>
  <p class="notice">Need help? Email <a href="mailto:ribbit@fourfrogs.family">ribbit@fourfrogs.family</a> and leave out the code.</p>
  <p class="notice">Use a Wheel code to request a build, or use a gift card code for Four Frogs Family credit. Your gift card balance does not expire and has no fees. Paying or using a code doesn&rsquo;t give anyone access to an archive. Four Frogs Family is operated by Halley Day LLC. We issue Four Frogs Family gift cards.</p>
  <p class="wl-msg" id="gc-msg" role="status" aria-live="polite"></p>
 </form>
</section>"""
GIFT_JS = """<script>
{
  const f = document.getElementById('gc'), c = document.getElementById('gc-code'), m = document.getElementById('gc-msg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    // Dashes and spaces are optional when typing; the email always carries the code in its printed form.
    const k = /^(WHEEL|GIFT)([A-Z0-9]{16})$/.exec(c.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    const code = k && k[1] + '-' + k[2].match(/.{4}/g).join('-');
    if (!code) {
      m.textContent = 'That doesn\\u2019t look like a gift code. It starts with WHEEL or GIFT, for example WHEEL-AB23-CD45-EF67-GH89.';
      m.classList.add('bad'); c.setAttribute('aria-invalid', 'true'); c.focus(); return;
    }
    m.classList.remove('bad'); c.removeAttribute('aria-invalid');
    m.textContent = 'A draft should open in your email app. Nothing has been sent yet: press Send there. If no draft opens, email ribbit@fourfrogs.family for help.';
    location.href = 'mailto:ribbit@fourfrogs.family?subject=' + encodeURIComponent('My gift code ' + code)
      + '&body=' + encodeURIComponent('My gift code is ' + code + '.\\n\\nMy name: \\nWhose family (for a Wheel): \\n');
  });
  c.addEventListener('input', () => { c.removeAttribute('aria-invalid'); m.textContent = ''; });
}
</script>"""

thanks_js = "<script>document.getElementById('ok').focus();</script>"

# The floating Tell us button steps aside while the form is in use on a small screen (same rule as PR 234).
# These three pages sit on the page with no boxed card, like Prices (Design Bible 04 section 10).
FFFB = '<style>main .box,main .box:focus{background:none;border:0;box-shadow:none;outline:0;padding:0}@media(max-width:599px){body:has(form.wl:focus-within) .fffb{visibility:hidden}}</style>\n'
OPEN_CSS = '<style>form.wl .wl-open{display:flex;align-items:center;gap:12px;min-height:44px;margin:4px 0 12px;font-weight:400}.wl-open input{flex:none;width:24px;height:24px;margin:0;accent-color:var(--purple)}</style>\n'
out = {
    'pricing/index.html': page('/pricing/', 'Prices', 'What a Four Frogs Family archive costs.', pricing, PRICING_JS if FAMILY_PREVIEW else '').replace('</style>', WAIT_CSS + '</style>', 1),
    'pricing/thank-you/index.html': page('/pricing/thank-you/', 'Checking a payment', 'Help with a Four Frogs Family payment.', thanks, FFFB + thanks_js),
    'gift/index.html': page('/gift/', 'Use a gift code', 'Use a Four Frogs Family gift code.', gift, FFFB + GIFT_JS),
    'family-and-friends/index.html': page('/family-and-friends/', 'Family and friends waitlist',
                                          'Join the Four Frogs Family family and friends waitlist.', ff, FFFB + OPEN_CSS + FORM_JS),
}
assert STATUS_TEST or not any('/test_' in v for v in CHECKOUT.values()), 'test link with STATUS_TEST off'
# Guard (founder correction 14 Dec 2026): no lede, hero or subtitle under a page heading on these pages.
for rel, text in out.items():
    assert not re.search(r'class="[^"]*\b(lede|sh-lede|hero|subtitle)\b', text), rel + ': lede/hero pattern is not allowed'
import sys; sys.dont_write_bytecode = True   # no __pycache__: the site copy publish loop stops on any unexpected file
import sys; sys.path.insert(0, str(ROOT / 'tools')); import site_header
for rel, text in out.items():
    p = ROOT / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(site_header.apply(str(rel), text))   # the shared main-site header
    print('wrote', rel, len(text))
