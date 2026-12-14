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
    setStay(v) { try { localStorage.setItem(STAY, v ? '1' : '0'); } catch {} sb = client(v); return sb; },
    stay,
    async signOut(scope) { try { await sb.auth.signOut({ scope: scope || 'local' }); } catch {} try { sessionStorage.removeItem(STORE); localStorage.removeItem(STORE); } catch {} },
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
