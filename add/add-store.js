// Add something: the device-side queue (First Family Contributions, 15 Dec 2026).
// Keeps the draft and the picked files in this browser's IndexedDB, so a phone that sleeps, a closed tab or a lost
// connection never loses a picture. Only this browser can read it; it is cleared once the receipt says it arrived.
// Falls back to memory when IndexedDB is unavailable (private windows on some phones): the page still works, it just
// can't resume after a reload.
window.FFQ = (() => {
  const DB = 'ff-add', V = 1;
  let dbp = null, mem = { kv: new Map(), blobs: new Map() };
  function open() {
    if (dbp) return dbp;
    dbp = new Promise(res => {
      try {
        const r = indexedDB.open(DB, V);
        r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); if (!d.objectStoreNames.contains('blobs')) d.createObjectStore('blobs'); };
        r.onsuccess = () => res(r.result);
        r.onerror = r.onblocked = () => res(null);
      } catch { res(null); }
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    if (!d) return fn(null, mem[store]);
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store); let out;
      Promise.resolve(fn(s)).then(v => { out = v; });
      t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error);
    });
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  return {
    async get(k) { return tx('kv', 'readonly', (s, m) => m ? m.get(k) : req(s.get(k))); },
    async set(k, v) { return tx('kv', 'readwrite', (s, m) => m ? m.set(k, v) : req(s.put(v, k))); },
    async del(k) { return tx('kv', 'readwrite', (s, m) => m ? m.delete(k) : req(s.delete(k))); },
    async putBlob(id, b) { return tx('blobs', 'readwrite', (s, m) => m ? m.set(id, b) : req(s.put(b, id))); },
    async getBlob(id) { return tx('blobs', 'readonly', (s, m) => m ? m.get(id) : req(s.get(id))); },
    async delBlob(id) { return tx('blobs', 'readwrite', (s, m) => m ? m.delete(id) : req(s.delete(id))); },
    memoryOnly() { dbp = Promise.resolve(null); },
    async savePhoto(key, draft, file, blob) {
      const copy = structuredClone(draft);
      const db = await open();
      if (!db) { mem.kv.set(key,copy); mem.blobs.set(file,blob); return; }
      await new Promise((resolve,reject)=>{
        const t = db.transaction(['kv','blobs'],'readwrite');
        t.oncomplete=resolve; t.onabort=t.onerror=()=>reject(t.error);
        try { t.objectStore('kv').put(copy,key); t.objectStore('blobs').put(blob,file); }
        catch(e) { t.abort(); reject(e); }
      });
    },
    async complete(key, id, files) {
      const db = await open();
      if (!db) {
        if (mem.kv.get(key)?.id === id) mem.kv.delete(key);
        files.forEach(f=>mem.blobs.delete(f)); return;
      }
      await new Promise((resolve,reject)=>{
        const t = db.transaction(['kv','blobs'],'readwrite');
        const kv=t.objectStore('kv'), blobs=t.objectStore('blobs'), r=kv.get(key);
        r.onsuccess=()=>{
          if (r.result?.id === id) kv.delete(key);
          files.forEach(f=>blobs.delete(f));
        };
        t.oncomplete=resolve; t.onabort=t.onerror=()=>reject(t.error);
      });
    },
    // everything one person left here: their draft and every picture kept for it
    async wipe(key) {
      const db = await open();
      if (!db) { mem.kv.delete(key); [...mem.blobs.keys()].filter(k => k.startsWith(key + ':')).forEach(k => mem.blobs.delete(k)); return; }
      await new Promise((resolve, reject) => {
        const t = db.transaction(['kv', 'blobs'], 'readwrite');
        t.objectStore('kv').delete(key); t.objectStore('blobs').delete(IDBKeyRange.bound(key + ':', key + ':\uffff'));
        t.oncomplete = resolve; t.onabort = t.onerror = () => reject(t.error);
      });
    },
    // one person's draft and pictures, under a new key: all of it or none of it
    async move(from, to, change) {
      const db = await open();
      if (!db) {
        const d = mem.kv.get(from); if (!d) return; mem.kv.set(to, change(d)); mem.kv.delete(from);
        [...mem.blobs.keys()].filter(k => k.startsWith(from + ':')).forEach(k => { mem.blobs.set(to + k.slice(from.length), mem.blobs.get(k)); mem.blobs.delete(k); }); return;
      }
      await new Promise((resolve, reject) => {
        const t = db.transaction(['kv', 'blobs'], 'readwrite'), kv = t.objectStore('kv'), blobs = t.objectStore('blobs'), r = kv.get(from);
        r.onsuccess = () => { try { if (!r.result) return; kv.put(change(r.result), to); kv.delete(from);
          const c = blobs.openCursor(IDBKeyRange.bound(from + ':', from + ':\uffff'));
          c.onsuccess = () => { const x = c.result; if (!x) return; blobs.put(x.value, to + x.key.slice(from.length)); x.delete(); x.continue(); }; } catch { t.abort(); } };
        t.oncomplete = resolve; t.onabort = t.onerror = () => reject(t.error);
      });
    },
    async persistent() { return !!(await open()); },
  };
})();
