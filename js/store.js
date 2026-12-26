/* Storage: everything is saved on this device first (IndexedDB).
   When the page runs inside Claude with its database available, it also syncs,
   so accounts look the same on every device signed in there. */
const Store = (() => {
  const COLS = ['profiles', 'progress', 'notes', 'samples', 'beats'];
  const mem = new Map();            // path -> {data, dirty, gone}
  const subs = new Set();
  let idb, cloud = null, progReady = false, state = 'local', chain = Promise.resolve();
  const tell = () => subs.forEach(f => f());

  const openIDB = () => new Promise(y => {
    setTimeout(() => y(null), 4000);   // some browsers never answer; don't leave people on the loading screen
    try {
      const r = indexedDB.open('beat-school', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs');
      r.onsuccess = () => y(r.result); r.onerror = r.onblocked = () => y(null);
    } catch (e) { y(null); }
  });
  const tx = (mode, fn) => new Promise(y => {
    if (!idb) return y();
    try { const t = idb.transaction('docs', mode), q = fn(t.objectStore('docs')); t.oncomplete = () => y(q && q.result); t.onerror = t.onabort = () => y(); } catch (e) { y(); }
  });
  const keep = (p, rec) => tx('readwrite', s => rec ? s.put(rec, p) : s.delete(p));

  /* Progress is stored so two devices can never overwrite each other: merging takes the best of both. */
  function mergeProgress(a = {}, b = {}) {
    const best = (x = {}, y = {}) => { const r = { ...x }; for (const k in y) r[k] = Math.max(r[k] || 0, y[k]); return r; };
    const newer = (b.wearAt || 0) > (a.wearAt || 0) ? b : a;
    return { done: best(a.done, b.done), days: best(a.days, b.days), owned: best(a.owned, b.owned), bones: best(a.bones, b.bones), wear: newer.wear || {}, wearAt: newer.wearAt || 0 };
  }

  // Compare without caring about key order
  const flat = o => o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(k => k + ':' + flat(o[k])).join() + '}' : String(o);

  function push(p) {
    if (!cloud || (p.startsWith('progress/') && !progReady)) return;
    chain = chain.then(async () => {
      const r = mem.get(p) || await tx('readonly', s => s.get(p));
      if (!r || !r.dirty) return;
      const sent = r.data;
      try {
        if (r.gone) { await cloud.doc(p).delete(); if (mem.get(p) === r) mem.delete(p); await keep(p, null); return; }
        await cloud.doc(p).set(sent);
        if (r.data === sent) { r.dirty = false; await keep(p, r); }
        if (state !== 'synced') { state = 'synced'; tell(); }
      } catch (e) {
        state = e && e.code === 'quota_exceeded' ? 'full' : 'paused'; tell();
      }
    });
    return chain;
  }

  async function set(p, data) { const r = { data, dirty: true }; mem.set(p, r); await keep(p, r); push(p); tell(); }
  async function del(p) { const r = { data: null, dirty: true, gone: true }; mem.set(p, r); await keep(p, r); if (cloud) push(p); tell(); }
  const get = p => { const r = mem.get(p); return r && !r.gone ? r.data : undefined; };
  const list = c => [...mem].filter(([p, r]) => p.startsWith(c + '/') && !r.gone).map(([p, r]) => ({ id: p.slice(c.length + 1), ...r.data }));

  function absorb(col, snap) {
    const seen = new Set(); let changed = false;
    snap.docs.forEach(d => {
      const p = col + '/' + d.id, mine = mem.get(p); let data = JSON.parse(JSON.stringify(d.data())); seen.add(p);
      if (mine && mine.gone) return;
      if (col === 'progress') {
        const m = mergeProgress(mine && mine.data, data), extra = flat(m) !== flat(mergeProgress({}, data));
        const r = { data: m, dirty: extra }; mem.set(p, r); keep(p, r); changed = true; return;
      }
      if (mine && mine.dirty) return;
      const r = { data, dirty: false }; mem.set(p, r); keep(p, r); changed = true;
    });
    // Gone from the shared copy means it was deleted on another device
    if (!snap.metadata.fromCache) for (const [p, r] of mem) if (p.startsWith(col + '/') && !seen.has(p) && !r.dirty) { mem.delete(p); keep(p, null); changed = true; }
    // Progress goes up only once the shared copy has been read and merged
    if (col === 'progress' && !snap.metadata.fromCache && !snap.metadata.hasPendingWrites) { progReady = true; for (const [p, r] of mem) if (p.startsWith('progress/') && r.dirty) push(p); }
    if (changed) tell();
  }

  async function connect() {
    if (!window.claude || !claude.use) return;
    state = 'connecting'; tell();
    const db = await claude.use('db').catch(() => null);
    if (!db) { state = 'local'; tell(); return; }
    cloud = db;
    const late = setTimeout(() => { if (state === 'connecting') { state = 'paused'; tell(); } }, 10000);
    COLS.forEach(c => db.collection(c).onSnapshot(s => {
      absorb(c, s);
      if (!s.metadata.fromCache) { clearTimeout(late); if (state !== 'synced' && state !== 'full') { state = 'synced'; tell(); } }
    }, () => { clearTimeout(late); state = 'paused'; tell(); }));
    const keys = await tx('readonly', s => s.getAllKeys()) || [];
    for (const k of keys) if (!k.startsWith('progress/')) push(k);
  }

  async function boot() {
    idb = await openIDB();
    const keys = await tx('readonly', s => s.getAllKeys()) || [], vals = await tx('readonly', s => s.getAll()) || [];
    keys.forEach((k, i) => { if (!k.startsWith('chunks/')) mem.set(k, vals[i]); });
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  }

  /* Audio is split into pieces small enough for one database document each */
  const CH = 170000;
  const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
  const un64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
  async function saveAudio(id, int16) {
    const u = new Uint8Array(int16.buffer), n = Math.ceil(u.length / CH);
    for (let i = 0; i < n; i++) { const p = `chunks/${id}-${i}`; await keep(p, { data: { d: b64(u.subarray(i * CH, (i + 1) * CH)) }, dirty: true }); }
    for (let i = 0; i < n; i++) push(`chunks/${id}-${i}`);
    return n;
  }
  async function loadAudio(id, n) {
    const parts = [];
    for (let i = 0; i < n; i++) {
      const p = `chunks/${id}-${i}`; let r = await tx('readonly', s => s.get(p));
      if (!r && cloud) { const s = await cloud.doc(p).get(); if (s.exists) { r = { data: { ...s.data() }, dirty: false }; keep(p, r); } }
      if (!r || !r.data) throw new Error('missing');
      parts.push(un64(r.data.d));
    }
    const u = new Uint8Array(parts.reduce((a, x) => a + x.length, 0)); let o = 0; parts.forEach(x => { u.set(x, o); o += x.length; });
    return new Int16Array(u.buffer);
  }
  async function dropAudio(id, n) { for (let i = 0; i < n; i++) { const p = `chunks/${id}-${i}`; await keep(p, { data: null, dirty: true, gone: true }); push(p); if (!cloud) await keep(p, null); } }

  async function backup() {
    const keys = await tx('readonly', s => s.getAllKeys()) || [], vals = await tx('readonly', s => s.getAll()) || [], o = {};
    keys.forEach((k, i) => { if (!vals[i].gone) o[k] = vals[i].data; });
    return JSON.stringify({ app: 'beat-school', v: 1, docs: o });
  }
  async function restore(text) {
    const j = JSON.parse(text); if (j.app !== 'beat-school' || !j.docs) throw new Error('Not a Beat School backup');
    for (const p in j.docs) {
      if (!/^(profiles|progress|notes|samples|beats|chunks)\/[\w-]+$/.test(p) || !j.docs[p] || typeof j.docs[p] !== 'object') continue;
      const data = p.startsWith('progress/') ? mergeProgress(get(p), j.docs[p]) : j.docs[p], r = { data, dirty: true };
      if (!p.startsWith('chunks/')) mem.set(p, r); await keep(p, r); push(p);
    }
    tell();
  }
  // Waits briefly for deletes to reach the shared copy
  const settle = () => Promise.race([chain, new Promise(y => setTimeout(y, 4000))]);
  return { settle, boot, connect, get, set, del, list, saveAudio, loadAudio, dropAudio, backup, restore, mergeProgress, on: f => subs.add(f), get state() { return state; }, get durable() { return !!idb; } };
})();
