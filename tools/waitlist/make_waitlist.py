"""Waitlist with three ways in (founder go, 6 Dec 2026, 1:56 pm): type an email on the page and press Join;
"More options" opens optional extras; or send an email from your own app (kept, smaller).

    python3 -I tools/waitlist/make_waitlist.py trial     writes your-family/waitlist-trial.html (noindex, not in the sitemap)
    python3 -I tools/waitlist/make_waitlist.py live      rewrites the waitlist section of your-family/index.html

Signups go to the private sheet "Four Frogs waitlist (private)" through tools/waitlist/Code.gs. ENDPOINT below is
empty until the founder deploys that script; with no endpoint the form says it isn't connected and points to email.
"""
import sys

ENDPOINT = 'https://script.google.com/macros/s/AKfycbzZMsbOmNNnSDtCRjtGsRC_6VGvuwDC8QGVgD0_32XD6--EgqiXxLul9mFoLI2vjpjt/exec'   # deployed by the founder, 6 Dec 2026, 2:01 pm

MAILTO = ('mailto:ribbit@fourfrogs.family?subject=Waitlist%3A%20a%20family%20archive&amp;body=Hi!%20Please%20add%20me%20'
          'to%20the%20waitlist.%0A%0AMy%20name%3A%20%0AWhat%20I%27d%20like%20to%20bring%20to%20life%3A%20')

SECTION = '''<section class="wait" id="waitlist">
  <h2>Want to hear more?</h2>
  <form class="wl" id="wl" novalidate>
   <label for="wl-email">Your email</label>
   <div class="wl-row">
    <input id="wl-email" name="email" type="email" autocomplete="email" inputmode="email" required aria-describedby="wl-msg" />
    <button class="btn" id="wl-go" type="submit">Join the waitlist</button>
   </div>
   <details class="wl-more">
    <summary>More options</summary>
    <div class="wl-extras">
     <label for="wl-name">Your name <span class="opt">(optional)</span></label>
     <input id="wl-name" name="name" type="text" autocomplete="name" maxlength="80" />
     <fieldset>
      <legend>Who is it for? <span class="opt">(optional)</span></legend>
      <label class="pick"><input type="radio" name="who" value="Me" /> Me</label>
      <label class="pick"><input type="radio" name="who" value="A relative" /> A relative</label>
      <label class="pick"><input type="radio" name="who" value="A museum or group" /> A museum or group</label>
     </fieldset>
     <label for="wl-rel">The relative you'd build it for, first name only <span class="opt">(optional)</span></label>
     <input id="wl-rel" name="relative" type="text" autocomplete="off" maxlength="40" />
     <label for="wl-heard">How did you hear about us? <span class="opt">(optional)</span></label>
     <input id="wl-heard" name="heard" type="text" autocomplete="off" maxlength="80" />
     <label for="wl-note">Anything else? <span class="opt">(optional)</span></label>
     <textarea id="wl-note" name="note" rows="3" maxlength="500"></textarea>
     <button class="btn wl-go2" type="submit">Join the waitlist</button>
    </div>
   </details>
   <div class="wl-trap" aria-hidden="true"><label for="wl-web">Leave this empty</label><input id="wl-web" name="website" type="text" tabindex="-1" autocomplete="off" /></div>
   <p class="wl-msg" id="wl-msg" role="status" aria-live="polite"></p>
  </form>
  <div class="addr">Or <a class="wl-mail" href="''' + MAILTO + '''">send us an email</a> at <span id="addr">ribbit@fourfrogs.family</span><button class="copy" id="copy" type="button">Copy the address</button></div>
  <p class="small">We'll only use what you send here to tell you when Four Frogs Family is ready. It's kept in a private sheet, never sold or passed on, and we'll delete it whenever you ask.</p>
 </section>'''

CSS = '''
.wl{flex-basis:100%;display:grid;gap:10px}
.wl label,.wl legend{font-weight:600;font-size:17px}
.wl .opt{font-weight:400;color:var(--soft)}
.wl-row{display:flex;flex-wrap:wrap;gap:10px}
.wl input[type=email],.wl input[type=text],.wl textarea{flex:1 1 240px;min-height:50px;padding:10px 14px;border:2px solid var(--lav);border-radius:12px;background:#fff;color:var(--ink);font:400 17px Inter,system-ui,sans-serif;box-sizing:border-box;width:100%}
.wl-row input[type=email]{width:auto}
.wl input:focus-visible,.wl textarea:focus-visible,.wl summary:focus-visible,.wl-mail:focus-visible{outline:3px solid var(--mustard);outline-offset:3px}
.wl-row .btn{flex:0 0 auto;width:auto}
.wl-go2{justify-self:start;margin-top:6px;width:auto}
.wl-more summary{display:inline-flex;align-items:center;min-height:44px;cursor:pointer;font-weight:600;color:var(--purple);text-decoration:underline;text-underline-offset:3px}
.wl-extras{display:grid;gap:8px;padding:6px 0 4px}
.wl fieldset{border:0;margin:6px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px}
.wl legend{flex-basis:100%;padding:0;margin-bottom:4px}
.wl .pick{display:inline-flex;align-items:center;gap:8px;min-height:44px;font-weight:400}
.wl .pick input{width:22px;height:22px;margin:0;accent-color:var(--purple)}
.wl-trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.wl-msg{margin:0;font-weight:600;min-height:1.5em}
.wl-msg.bad{color:#9a2b1f}
.wl-done{flex-basis:100%;margin:0;font-size:20px;font-weight:600;color:var(--purple)}
.wl-mail{color:var(--purple);font-weight:600}
@media (max-width:560px){.wl-row .btn,.wl-go2{width:100%;justify-self:stretch}}
'''

JS = '''<script>
{
  const ENDPOINT = %s;
  const f = document.getElementById('wl'), msg = document.getElementById('wl-msg'), go = document.getElementById('wl-go');
  const email = document.getElementById('wl-email');
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); };
  email.addEventListener('input', () => { if (msg.classList.contains('bad')) say(''); });
  const gos = f.querySelectorAll('button[type=submit]');
  let sending = false;
  const busy = (on) => { sending = on; gos.forEach(b => { b.disabled = on; b.textContent = on ? 'Joining\\u2026' : 'Join the waitlist'; }); };
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (sending) return;
    const v = email.value.trim();
    if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$/.test(v)) { say('Please check your email address.', true); email.focus(); return; }
    if (!ENDPOINT) { say('This trial isn\\u2019t connected yet. Please send us an email instead.', true); return; }
    const who = f.querySelector('input[name=who]:checked');
    const data = { email: v, name: f.name.value, who: who ? who.value : '', relative: f.relative.value,
                   heard: f.heard.value, note: f.note.value, website: f.website.value, page: location.pathname };
    busy(true); say('');
    try {
      const r = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(data) });
      const j = await r.json();
      if (j.ok) {
        const done = document.createElement('p');
        done.className = 'wl-done'; done.setAttribute('role', 'status'); done.tabIndex = -1;
        done.textContent = 'You\\u2019re on the list. Thank you!';   // same words for a repeat, so the form never reveals who is already on the list
        f.replaceWith(done); done.focus();
        return;
      }
      say(j.why === 'email' ? 'Please check your email address.' : 'That didn\\u2019t go through. Please try again, or send us an email instead.', true);
    } catch (e) {
      say('That didn\\u2019t go through. Please try again, or send us an email instead.', true);
    }
    busy(false);
    email.focus();
  });
}
</script>
'''


def build(src):
    s = open(src, encoding='utf-8').read()
    a = s.index('<section class="wait" id="waitlist">')
    b = s.index('</section>', a) + len('</section>')
    s = s[:a] + SECTION + s[b:]
    assert s.count('</style>') == 1
    s = s.replace('</style>', CSS + '</style>')
    k = s.index('<script src="/assets/engine/')
    s = s[:k] + (JS % ("'" + ENDPOINT + "'")) + s[k:]
    return s


mode = sys.argv[1] if len(sys.argv) > 1 else ''
if mode == 'trial':
    s = build('your-family/index.html')
    old = '<link rel="canonical" href="https://fourfrogs.family/your-family/" />'
    assert s.count(old) == 1
    s = s.replace(old, '<meta name="robots" content="noindex" />\n' + old)
    open('your-family/waitlist-trial.html', 'w', encoding='utf-8').write(s)
    print('wrote your-family/waitlist-trial.html (endpoint %s)' % ('set' if ENDPOINT else 'not set'))
elif mode == 'live':
    assert ENDPOINT, 'set ENDPOINT before going live'
    src = open('your-family/index.html', encoding='utf-8').read()
    assert 'id="wl"' not in src, 'already live'
    out = build('your-family/index.html')   # build first, then write (opening for write first would empty the file)
    open('your-family/index.html', 'w', encoding='utf-8').write(out)
    print('your-family/index.html: waitlist form live')
else:
    sys.exit(__doc__)
