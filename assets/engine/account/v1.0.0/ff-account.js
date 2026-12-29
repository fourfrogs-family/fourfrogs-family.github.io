/* Four Frogs Family account menu (Founder directive "Account menu and account management", 15 Dec 2026, Super Soft Launch).
   One shared file for every archive header (and any page with the account button). The archive's brand.js makes the button
   and the empty menu, then calls FFAccount.mount(button, menu); everything inside the menu is drawn here.

   Signed out:  Sign in · Create an account · Preferences
   Signed in:   name + initials, the person's role in THIS archive (only what the database says; nothing when it says nothing),
                My account · My Wheels (every Wheel this account may open, the current one marked) · Manage this Wheel and Share part of
                this Wheel (keepers and co-keepers of this archive only) · Preferences · Sign out
   Rules kept: nothing labelled Coming; no tester or sandbox links; the person comes back to the same page after Sign in,
   My account and Sign out; roles fail closed (an error, an old session or a missing answer shows the signed-out menu or no
   role, never more). A visitor who is not signed in makes no network call: this file only talks to the database when this
   browser already holds a Four Frogs sign-in ('fff-signin'), like /ff-suggest.js.
   Preferences: a signed-in person's text size and motion are kept on their account (public.account.preferences.ff, own row
   only, 0007 account_update_own) as well as in this browser, and applied when they sign in on another device. */
window.FFAccount = (() => {
  // archive pages live at fourfrogs.family/<repo>/; each maps to one archive code in the database (same map as /ff-suggest.js)
  const CODES = { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA', 'mustermann-vandersample': 'MV' };
  const PATHS = {}; Object.keys(CODES).forEach(k => { PATHS[CODES[k]] = '/' + k + '/wheel.html'; });
  // the sitemap v1.0 role names (keeper, co-keeper, member, viewer, researcher); "contributor" = can add, not a member
  const ROLE = { owner: 'Keeper', editor: 'Co-keeper', member: 'Family member', researcher: 'Researcher', contributor: 'Contributor' };
  const KEEPS = { owner: 1, editor: 1 };
  const here = () => CODES[(location.pathname.split('/')[1] || '').toLowerCase()] || null;
  const back = () => location.pathname + location.search + location.hash;
  const hasSession = () => { try { return !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let boot = null;
  function ready() {
    if (!boot) boot = (async () => {
      if (!window.supabase) await load('/keeper/vendor/supabase-2.45.4.js');
      if (!window.FFF) await load('/fff-auth.js');
      return window.FFF;
    })();
    return boot;
  }
  function initials(name) {
    const w = String(name || '').replace(/\(.*?\)/g, ' ').trim().split(/\s+/).filter(x => /\p{L}/u.test(x));
    if (!w.length) return '';
    return ((w[0].match(/\p{L}/u) || [''])[0] + (w.length > 1 ? (w[w.length - 1].match(/\p{L}/u) || [''])[0] : '')).toUpperCase();
  }

  // ---------- who is signed in, and what the database lets them open ----------
  // -> null (signed out, or anything went wrong) | { id, name, ini, wheels: [{ code, name, role, status, keeper }], prefs }
  async function who() {
    if (!hasSession()) return null;
    try {
      const F = await ready();
      const { data: { session } } = await F.sb.auth.getSession();
      if (!session) return null;
      const u = session.user, sb = F.sb;
      // a person still on a temporary password or a 2-step step is not signed in yet
      if (u.user_metadata && u.user_metadata.temp_password === true) return null;
      const [acc, mem, arcs, tg, jr] = await Promise.all([
        sb.from('account').select('display_name, preferences').eq('user_id', u.id).maybeSingle(),
        sb.from('archive_membership').select('archive_id, role, status, expires_at, ended_at').eq('user_id', u.id),
        sb.from('archive').select('id, code, name'),
        F.fn('contribute', { op: 'targets' }, { timeout: 8000 }).catch(() => ({ ok: false })),
        sb.rpc('join_request_mine').then(r => r, () => ({ data: [] }))]);
      if (mem.error) return null;
      const now = Date.now();
      const live = m => !m.ended_at && (!m.expires_at || new Date(m.expires_at).getTime() > now);
      const byId = {}; (arcs.data || []).forEach(a => { byId[a.id] = a; });
      const wheels = [];
      (mem.data || []).filter(live).forEach(m => {
        // an invited person may not read the archive yet (0007 archive_read: active members only), so no name until they accept
        if (m.status === 'invited') { const a = byId[m.archive_id]; wheels.push({ id: m.archive_id, code: a ? a.code : '', name: a ? a.name : 'A family invitation', role: m.role, status: 'invited', keeper: false }); return; }
        const a = byId[m.archive_id]; if (!a || m.status !== 'active') return;
        wheels.push({ code: a.code, name: a.name, role: m.role, status: m.status, keeper: m.status === 'active' && !!KEEPS[m.role] });
      });
      // contributors: can add to an archive without being a member of it (0030 archive_contributor), shown as Contributor
      ((tg && tg.ok && tg.data && tg.data.archives) || []).forEach(t => {
        const a = byId[t.id] || t; if (!a.code || wheels.some(w => w.code === a.code)) return;
        wheels.push({ code: a.code, name: a.name, role: 'contributor', status: 'active', keeper: false });
      });
      wheels.sort((x, y) => x.name.localeCompare(y.name));
      const md = u.user_metadata || {}, ad = (acc.data && acc.data.display_name) || '';
      const name = ad || md.display_name || md.name || md.full_name || (u.email || '').split('@')[0];
      const reqs = (jr && jr.data) || [], asked = reqs.filter(r => r.status === 'pending').map(r => r.archive_code);
      // a request the keeper said yes to becomes an invitation the person accepts (0037 + membership_guard T17); the
      // person may not read the archive yet, so the request tells us which family it is (archive_id, else the one match)
      const yes = reqs.filter(r => r.status === 'approved'), blank = wheels.filter(w => w.status === 'invited' && !w.code);
      blank.forEach(w => { const r = yes.find(x => x.archive_id && x.archive_id === w.id) || (yes.length === 1 && blank.length === 1 ? yes[0] : null); if (r) w.code = r.archive_code; });
      return { id: u.id, name, ini: initials(name) || '?', wheels, asked, prefs: (acc.data && acc.data.preferences) || {}, sb };
    } catch (e) { return null; }
  }

  // ---------- drawing ----------
  const CSS = `
html body .ff-acct-menu.ffa{padding:6px;width:280px}
html body .ff-acct-menu.ffa ul{list-style:none;margin:0;padding:0}
html body .ff-acct-menu.ffa .ffa-who{text-align:left;display:flex;align-items:center;gap:10px;margin:0 0 4px;padding:8px 10px 10px;border-bottom:1px solid #e4dccf}
html body .ff-acct-menu.ffa .ffa-av{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#351F38;color:#fff;font:700 15px/1 Inter,system-ui,sans-serif}
html body .ff-acct-menu.ffa .ffa-who b{display:block;font:700 15px/1.25 Inter,system-ui,sans-serif;color:#2a1a2c;overflow-wrap:anywhere}
html body .ff-acct-menu.ffa .ffa-role{display:block;font:500 15px/1.3 Inter,system-ui,sans-serif;color:#5b4a5d}
html body .ff-acct-menu.ffa :is(.ffa-go,.ffa-do){text-align:left;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:44px;padding:0 10px;border:0;border-radius:8px;background:none;color:#2a1a2c;font:600 15px/1.2 Inter,system-ui,sans-serif;text-align:left;text-decoration:none;cursor:pointer;box-sizing:border-box}
html body .ff-acct-menu.ffa :is(.ffa-go,.ffa-do):hover{background:#f3efe6}
html body .ff-acct-menu.ffa :is(.ffa-go,.ffa-do):focus-visible{outline:3px solid #2d6cdf;outline-offset:-3px}
html body .ff-acct-menu.ffa .ffa-go::after{content:"";flex:none;width:7px;height:7px;margin-right:3px;border-right:2px solid currentColor;border-top:2px solid currentColor;transform:rotate(45deg);opacity:.55}
html body .ff-acct-menu.ffa .ffa-do[aria-expanded]::after{content:"";flex:none;width:7px;height:7px;margin-right:3px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(45deg);opacity:.55}
html body .ff-acct-menu.ffa .ffa-do[aria-expanded="true"]::after{transform:rotate(225deg);margin-top:5px}
html body .ff-acct-menu.ffa .ffa-wheels{margin:0 0 2px 10px;padding-left:8px;border-left:2px solid #e4dccf}
html body .ff-acct-menu.ffa .ffa-wheels a{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;text-align:left;min-height:44px;padding:4px 10px;border-radius:8px;color:#2a1a2c;text-decoration:none;font:600 15px/1.25 Inter,system-ui,sans-serif}
html body .ff-acct-menu.ffa .ffa-wheels a:hover{background:#f3efe6}
html body .ff-acct-menu.ffa .ffa-wheels a span{font-weight:500;font-size:15px;color:#5b4a5d}
html body .ff-acct-menu.ffa .ffa-wheels a[aria-current]{background:#f3efe6}
html body .ff-acct-menu.ffa .ffa-sep{height:1px;background:#e4dccf;margin:4px 6px}
html body .ff-acct .ffa-ini{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:50%;background:#d4e157;color:#2a1a2c;font:700 15px/1 Inter,system-ui,sans-serif;flex:none}
html body .ff-acct[aria-expanded="true"] .ffa-ini{background:#fff}
.ffa-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}`;
  function style() { if (document.getElementById('ffa-css')) return; const s = document.createElement('style'); s.id = 'ffa-css'; s.textContent = CSS; document.head.appendChild(s); }
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.6-3.6 4.6-5.5 8-5.5s6.4 1.9 8 5.5"/></svg>';
  const go = (href, t) => `<li><a class="ffa-go" href="${esc(href)}">${esc(t)}</a></li>`;
  const q = p => '?next=' + encodeURIComponent(p);

  function signedOut(b, m) {
    b.innerHTML = ICON + '<span class="w">Account</span>'; b.setAttribute('aria-label', 'My account');
    m.innerHTML = '<ul>' + go('/sign-in/' + q(back()), 'Sign in') + go('/create-account/' + q(back()), 'Create an account') +
      '<li><button type="button" class="ffa-do" data-ffa="prefs" aria-haspopup="dialog">Preferences</button></li></ul>';
  }
  function signedIn(b, m, me) {
    const code = here(), mine = me.wheels.find(w => w.code === code);
    b.innerHTML = '<span class="ffa-ini" aria-hidden="true">' + esc(me.ini) + '</span><span class="w">' + esc(me.name.split(/\s+/)[0]) + '</span>';
    b.setAttribute('aria-label', 'My account, signed in as ' + me.name);
    let role = '';
    const inv = !mine && me.wheels.find(w => w.status === 'invited');
    if (mine && mine.status === 'active') role = (ROLE[mine.role] || '') + ' · ' + mine.name;
    else if (mine && mine.status === 'invited') role = 'Invitation waiting' + (mine.name !== 'A family invitation' ? ' · ' + mine.name : ': accept it in My account');
    else if (inv) role = 'Invitation waiting';
    else if (code && me.asked.indexOf(code) >= 0) role = 'Asked to join · waiting for the keeper';
    const wl = me.wheels.map(w => {
      const href = w.status === 'active' ? (PATHS[w.code] || '/account/#a/' + w.code) : '/account/#invitations';
      const sub = w.status === 'invited' ? 'Invitation waiting' : (ROLE[w.role] || '');
      return `<li><a href="${esc(href)}"${w.code && w.code === code ? ' aria-current="page"' : ''}>${esc(w.name)}<span>${esc(sub)}${w.code && w.code === code ? ' · you’re here' : ''}</span></a></li>`;
    }).join('');
    m.innerHTML = `<div class="ffa-who"><span class="ffa-av" aria-hidden="true">${esc(me.ini)}</span><span><b>${esc(me.name)}</b>${role ? `<span class="ffa-role">${esc(role)}</span>` : ''}</span></div>` +
      '<ul>' + go('/account/?from=' + encodeURIComponent(back()), 'My account') +
      (me.wheels.length ? '<li><button type="button" class="ffa-do" data-ffa="wheels" aria-expanded="false" aria-controls="ffa-wheels">My Wheels</button>' +
        `<ul class="ffa-wheels" id="ffa-wheels" hidden>${wl}</ul></li>` : go('/account/?from=' + encodeURIComponent(back()) + '#start', 'Find your family')) +
      (code && !mine && me.asked.indexOf(code) < 0 && !me.wheels.some(w => w.status === 'invited' && !w.code) ? go('/account/?from=' + encodeURIComponent(back()) + '#ask/' + code, 'Ask to join this Wheel') : '') +
      (mine && mine.keeper ? go('/account/?from=' + encodeURIComponent(back()) + '#a/' + mine.code + '/manage', 'Manage this Wheel') + go(PATHS[mine.code].replace('wheel.html', 'share-branches.html?share=off'), 'Share part of this Wheel') : '') +
      '<li><button type="button" class="ffa-do" data-ffa="prefs" aria-haspopup="dialog">Preferences</button></li></ul>' +
      '<div class="ffa-sep" role="presentation"></div><ul><li><button type="button" class="ffa-do" data-ffa="out">Sign out</button></li></ul>';
  }

  // ---------- preferences on the account ----------
  let ME = null, syncOn = false, gen = 0;
  function whenPrefs(fn, n) { if (window.FFPrefs) fn(window.FFPrefs); else if ((n || 0) < 40) setTimeout(() => whenPrefs(fn, (n || 0) + 1), 100); }
  function syncPrefs(me) {
    window.FFAccountSignedIn = true;
    const saved = me.prefs && me.prefs.ff;
    whenPrefs(P => { if (saved && typeof saved === 'object') P.set({ big: saved.big === true, calm: saved.calm === true }); });
    if (syncOn) return; syncOn = true;
    window.addEventListener('ff-prefs-change', async e => {
      if (!ME) return;
      const ff = { big: !!e.detail.big, calm: !!e.detail.calm };
      ME.prefs = Object.assign({}, ME.prefs, { ff });
      try { await ME.sb.from('account').update({ preferences: ME.prefs }).eq('user_id', ME.id); } catch (x) {}
    });
  }

  function announce(t) {
    let l = document.getElementById('ffa-live');
    if (!l) { l = document.createElement('p'); l.id = 'ffa-live'; l.className = 'ffa-sr'; l.setAttribute('role', 'status'); document.body.appendChild(l); }
    l.textContent = ''; setTimeout(() => { l.textContent = t; }, 50);
  }

  async function mount(b, m) {
    if (!b || !m || m.dataset.ffa) return; m.dataset.ffa = '1';
    style(); m.classList.add('ffa'); m.setAttribute('aria-label', 'My account');
    signedOut(b, m);
    m.addEventListener('click', async e => {
      const t = e.target.closest('[data-ffa]'); if (!t) return;
      const k = t.dataset.ffa;
      if (k === 'wheels') return;
      if (k === 'prefs') {
        setTimeout(() => { if (window.FFPrefs) window.FFPrefs.open(); else { const f = document.querySelector('.ffcf-set'); if (f) f.click(); } }, 0);
      } else if (k === 'out') {
        gen++; signedOut(b, m);
        try { const F = await ready(); await F.signOut('local'); } catch (x) {}
        ME = null; window.FFAccountSignedIn = false; signedOut(b, m); announce('You’re signed out.'); b.focus();
      }
    });
    // My Wheels opens in place, so the menu stays open: caught before the archive's "close on any button" listener
    m.addEventListener('click', e => {
      const t = e.target.closest('[data-ffa=wheels]'); if (!t) return;
      e.stopPropagation(); const l = document.getElementById('ffa-wheels'), on = l.hidden;
      l.hidden = !on; t.setAttribute('aria-expanded', String(on));
    }, true);
    if (!hasSession()) return;
    const g = gen, me = await who();
    if (!me || g !== gen) return;   // fail closed: the signed-out menu stays (also after a sign-out while loading)
    ME = me; signedIn(b, m, me); syncPrefs(me);
  }
  return { mount, who, _codes: CODES };
})();
