/* What leaves the device, and when:
   1. An account linked with an invite code sends its lessons, stars, XP and practice time to the person who invited it.
      Never recordings, beats, notes, login combos or the names of other accounts here.
      If they switch on reminders, also this device's notification address, time zone and chosen hour.
   2. Every other account only adds to anonymous totals, such as "lesson 3 was finished". No name, no ID, nothing about the device. */
const Reach = (() => {
  const on = !!(CLOUD.url && CLOUD.key) && !window.claude, J = (k, d) => { try { return JSON.parse(LS.get(k)) || d; } catch (e) { return d; } };
  const rpc = async (fn, body, keep) => {
    const r = await fetch(`${CLOUD.url}/rest/v1/rpc/${fn}`, { method: 'POST', keepalive: !!keep, headers: { 'Content-Type': 'application/json', apikey: CLOUD.key }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(fn + ' ' + r.status); const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  const link = id => LS.get('bs-link-' + id), quiet = () => !!LS.get('bs-nocount');
  let run = null, busy = {}, soon, secs = 0, touched = 0;

  /* Anonymous totals */
  function count(k, l = '') { if (!on || quiet()) return; const q = J('bs-totals', []); q.push(l ? { k, l } : { k }); LS.set('bs-totals', JSON.stringify(q.slice(-60))); later(); }
  /* A linked account's own history, kept here until it's safely sent */
  function log(kind, o = {}) { const q = J('bs-log-' + me, []); q.push({ eid: newId().replace(/[^a-z0-9]/g, ''), at: Date.now(), day: day(), kind, ...o }); LS.set('bs-log-' + me, JSON.stringify(q.slice(-400))); later(); }
  const note = (kind, lesson, o = {}) => { if (!on || !me) return; if (link(me)) log(kind, { lesson, ...o }); else if (kind !== 'skip') count(kind, kind === 'quit' ? `${lesson}:${o.step}` : lesson); };

  function later(ms = 2500) { clearTimeout(soon); soon = setTimeout(() => flush(), ms); }
  async function send(id, keep) {
    const token = link(id); if (!token || busy[id]) return; busy[id] = 1;
    try {
      const q = J('bs-log-' + id, []).slice(0, 60), p = prog(id);
      const r = await rpc('bs_report', { token, progress: { done: p.done, days: p.days }, events: q }, keep);
      if (r === 'gone') { drop(id); return; }
      const sent = new Set(q.map(x => x.eid)), left = J('bs-log-' + id, []).filter(x => !sent.has(x.eid)); LS.set('bs-log-' + id, left.length ? JSON.stringify(left) : null); LS.set('bs-dirty-' + id, null);
      if (left.length) later();
    } catch (e) { LS.set('bs-dirty-' + id, '1'); } finally { busy[id] = 0; }
  }
  async function flush(keep) {
    if (!on || navigator.onLine === false) return;
    crew().forEach(c => { if (link(c.id) && (c.id === me || LS.get('bs-dirty-' + c.id))) send(c.id, keep); });
    const q = J('bs-totals', []); if (q.length && !busy.t) { busy.t = 1; LS.set('bs-totals', null); try { await rpc('bs_count', { events: q }, keep); } catch (e) { LS.set('bs-totals', JSON.stringify([...q, ...J('bs-totals', [])].slice(-60))); } finally { busy.t = 0; } }
  }
  /* Streak reminders, only for linked accounts and only after a tap. iPads allow this in the Home Screen app. */
  let pushKey = null;
  const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  async function subscribe(hour) {
    const reg = await navigator.serviceWorker.ready; let s = await reg.pushManager.getSubscription();
    if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: u8(pushKey) });
    const j = s.toJSON(), r = await rpc('bs_remind', { token: link(me), sub: { endpoint: j.endpoint, p256dh: j.keys.p256dh.replace(/=+$/, ''), auth: j.keys.auth.replace(/=+$/, '') }, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', hour });
    if (r !== 'on') throw new Error(r); LS.set('bs-remind-' + me, String(hour));
  }
  const remind = {
    can: canPush, hour: () => +LS.get('bs-remind-' + me) || 0,
    ready: async () => { if (!pushKey) pushKey = await rpc('bs_push_key', {}); return !!pushKey; },
    async on(hour) { const p = await Notification.requestPermission(); if (p !== 'granted') return 'denied'; await subscribe(hour); return 'on'; },
    async off() { await rpc('bs_remind', { token: link(me), sub: null }); LS.set('bs-remind-' + me, null); },
    test: () => rpc('bs_remind_test', { token: link(me) }),
    // The iPad can quietly swap its delivery address or time zone, so check in when the app opens
    async refresh() { const h = remind.hour(); if (canPush && h && Notification.permission === 'granted' && await remind.ready()) await subscribe(h); }
  };
  const drop = id => ['bs-link-', 'bs-log-', 'bs-dirty-', 'bs-remind-'].forEach(k => LS.set(k + id, null));

  /* Practice time counts only while the app is on screen and being used */
  const bank = () => { if (secs >= 10 && me && link(me)) { log('time', { secs: Math.round(secs) }); } secs = 0; };
  if (on) {
    const touch = () => { touched = Date.now(); }; ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, touch, { passive: true, capture: true }));
    setInterval(() => { if (me && document.visibilityState === 'visible' && (Date.now() - touched < 90000 || AE.playing)) { secs += 5; if (secs >= 300) bank(); } }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { bank(); flush(true); } });
    addEventListener('online', () => later(500));
  }
  return {
    on, linked: () => !!(me && link(me)),
    start: l => { run = { l, t: Date.now(), m: {} }; note('start', l); },
    miss: i => { if (run) run.m[i] = (run.m[i] || 0) + 1; },
    skip: i => { if (run) note('skip', run.l, { step: i }); },
    quit: i => { if (run) note('quit', run.l, { step: i, secs: Math.round((Date.now() - run.t) / 1000), misses: run.m }); run = null; },
    finish: (stars, wrong) => { if (run) note('finish', run.l, { stars, wrong, secs: Math.round((Date.now() - run.t) / 1000), misses: run.m }); run = null; },
    mission: l => note('mission', l), account: () => count('account'),
    enter() { if (!on) return; touched = Date.now(); if (link(me)) { remind.refresh().catch(() => {}); return later(400); } if (!LS.get('bs-known')) { LS.set('bs-known', '1'); count('new'); } if (LS.get('bs-day') !== day()) { LS.set('bs-day', day()); count('active'); } },
    changed: () => { if (on && me && link(me)) later(); },
    async join(code) { const r = await rpc('bs_join', { code }); if (!r || !r.token) return false; LS.set('bs-link-' + me, r.token); LS.set('bs-dirty-' + me, '1'); await send(me); return true; },
    async leave(id = me) { const token = link(id); if (!token) return; await rpc('bs_leave', { token }); drop(id); },
    bank, flush, remind
  };
})();
