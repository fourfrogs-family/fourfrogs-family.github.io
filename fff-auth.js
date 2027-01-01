// Shared client for every real-database page on fourfrogs.family (sign-in, account, admin).
// One sign-in (founder card 13 Dec 2026, 8:23 pm PT). The publishable key is public by design:
// database rules decide access (0021 founder desk at aal2, 0029 keeper desk, archive RLS).
window.FFF = (() => {
  const URL_ = 'https://nxxbizvubhudwqahkgbg.supabase.co';
  const KEY = 'sb_publishable__l5J_qsoTzeSNX6CfrCviA_U_4ZDwq8';
  const STORE = 'fff-signin', STAY = 'fff-signin-stay';
  const safe = st => { try { st.setItem('_t', '1'); st.removeItem('_t'); return st; } catch { return undefined; } };
  const stay = () => { try { return localStorage.getItem(STAY) === '1'; } catch { return false; } };
  const client = s => { const storage = safe(s ? localStorage : sessionStorage);
    return supabase.createClient(URL_, KEY, { auth: { persistSession: !!storage, storage, autoRefreshToken: true, storageKey: STORE, detectSessionInUrl: false } }); };
  let sb = client(stay());
  return {
    get sb() { return sb; },
    url: URL_, key: KEY,
    // one edge function call with the signed-in person's session (contribute, invite-signup, ...). Returns { ok, status, data }.
    async fn(name, body, opts) {
      const { data: { session } } = await sb.auth.getSession();
      if (opts?.expectedUser && (session?.user?.id !== opts.expectedUser || !session.access_token))
        return { ok: false, status: 401, data: { error: 'not_signed_in' } };
      const h = { 'Content-Type': 'application/json', apikey: KEY, Authorization: 'Bearer ' + (session ? session.access_token : KEY) };
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), (opts && opts.timeout) || 30000);
      try {
        const r = await fetch(URL_ + '/functions/v1/' + name, { method: 'POST', headers: h, body: JSON.stringify(body || {}), signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
        let data = null; try { data = await r.json(); } catch {}
        return { ok: r.ok, status: r.status, data: data || {} };
      } catch (e) { return { ok: false, status: 0, data: { error: 'network' } }; } finally { clearTimeout(t); }
    },
    setStay(v) { try { localStorage.setItem(STAY, v ? '1' : '0'); } catch {} sb = client(v); return sb; },
    stay,
    async signOut(scope) { try { await sb.auth.signOut({ scope: scope || 'local' }); } catch {} try { sessionStorage.removeItem(STORE); localStorage.removeItem(STORE); } catch {} },
    // Terms of Use: the version this person still has to agree to, or '' when there is nothing to ask. Agreement ticked on
    // Create an account is recorded here at the first sign-in (there is no signed-in person before that). A failed check asks
    // nothing and is tried again next time, so a fault never keeps anyone out of their account.
    async terms() {
      try {
        const { data, error } = await sb.rpc('terms_mine'), t = Array.isArray(data) ? data[0] : data;
        if (error || !t || !t.current || t.agreed === t.current) return '';
        const { data: { session } } = await sb.auth.getSession();
        if (session?.user.user_metadata?.terms_version === t.current && !(await sb.rpc('terms_agree', { p_version: t.current, p_page: '/create-account/' })).error) return '';
        return t.current;
      } catch { return ''; }
    },
    // where a signed-in person goes: 'newpw' | 'mfa' | 'admin' | 'account'
    async where() {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return 'signin';
      if (session.user.user_metadata?.temp_password === true) return 'newpw';
      const { data: lv } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (lv && lv.nextLevel === 'aal2' && lv.currentLevel !== 'aal2') return 'mfa';
      if (lv && lv.currentLevel === 'aal2') { const { data } = await sb.from('desk_office').select('id').limit(1); if (data && data.length) return 'admin'; }
      return 'account';
    },
  };
})();
