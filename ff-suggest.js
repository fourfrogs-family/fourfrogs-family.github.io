// Signed-in suggestions from archive pages (Mysteries answers today; tags, dates, relatives later).
// Brief §8a, 15 Dec 2026. A visitor who is NOT signed in is untouched: this file loads nothing and
// makes no network call unless this browser already holds a Four Frogs sign-in.
// Signed in AND allowed to add to THIS archive -> the answer goes to the archive's private review list
// (contribute op "suggest") and the reference shown comes back from the server. Otherwise the page keeps
// its usual way of sending.
window.FFSuggest = (() => {
  // archive pages live at fourfrogs.family/<repo>/; each maps to one archive code in the database
  const CODES = { 'georgeson-hiam': 'GH', 'harris-ledford-archive': 'HLA', 'mustermann-vandersample': 'MV' };
  const here = () => CODES[(location.pathname.split('/')[1] || '').toLowerCase()] || null;
  const hasSession = () => { try { return !!(localStorage.getItem('fff-signin') || sessionStorage.getItem('fff-signin')); } catch (e) { return false; } };
  const load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let boot = null, tgt;
  function ready() {
    if (!boot) boot = (async () => {
      if (!window.supabase) await load('/keeper/vendor/supabase-2.45.4.js');
      if (!window.FFF) await load('/fff-auth.js');
      return window.FFF;
    })();
    return boot;
  }
  // -> { archive_id, name } when this person can add to the archive of this page, else null
  async function target() {
    if (tgt !== undefined) return tgt;
    const code = here();
    if (!code || !hasSession()) return (tgt = null);
    try {
      const F = await ready();
      const { data: { session } } = await F.sb.auth.getSession();
      if (!session) return (tgt = null);
      const r = await F.fn('contribute', { op: 'targets' }, { timeout: 12000 });
      const list = (r.ok && r.data.archives) || [];
      let a = list.find(x => x.code === code);
      if (!a && list.length && list.every(x => !('code' in x))) {   // older function without codes: look the code up
        const { data } = await F.sb.from('archive').select('id, code').in('id', list.map(x => x.id));
        const hit = (data || []).find(x => x.code === code); a = hit && list.find(x => x.id === hit.id);
      }
      return (tgt = a ? { archive_id: a.id, name: a.name } : null);
    } catch (e) { return (tgt = null); }
  }
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
  // one suggestion; the same client_id sent again returns the same stored item (safe to retry)
  async function send(kind, payload, clientId) {
    const t = await target(); if (!t) return { ok: false, error: 'not_signed_in' };
    const F = await ready(); const id = clientId || newId();
    for (let i = 0; i < 3; i++) {
      const r = await F.fn('contribute', { op: 'suggest', archive_id: t.archive_id, client_id: id, kind, payload }, { timeout: 20000 });
      if (r.ok && r.data.receipt_code) return { ok: true, receipt: r.data.receipt_code, batch_id: r.data.batch_id, archive: t.name, client_id: id };
      if (r.status && r.status < 500 && r.status !== 429) return { ok: false, error: r.data.error || 'not_allowed', client_id: id };
      await new Promise(ok => setTimeout(ok, [1500, 4000, 0][i]));
    }
    return { ok: false, error: 'network', client_id: id };
  }
  // the server's own receipt for one of this person's earlier suggestions
  async function receipt(batchId) {
    if (!hasSession()) return null;
    const F = await ready(); const r = await F.fn('contribute', { op: 'receipt', batch_id: batchId }, { timeout: 12000 });
    return r.ok ? r.data : null;
  }
  return { target, send, receipt, newId };
})();
