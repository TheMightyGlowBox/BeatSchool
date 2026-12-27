// Beat School: sends streak reminders. Deploy as a Supabase Edge Function named "remind".
// It holds no secrets: the database's timer passes the password, and the signing keys live in the database.
const API = 'https://zdnonespnlpkgdzugnzk.supabase.co', KEY = 'sb_publishable_2pVGLSIQA9U2gWtRgWGWTg_6IrDm3jw', SITE = 'https://themightyglowbox.github.io/BeatSchool/';
const te = new TextEncoder();
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const join = (...a: Uint8Array[]) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
async function rpc(fn: string, body: unknown) {
  const r = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${fn} ${r.status}`); const t = await r.text(); return t ? JSON.parse(t) : null;
}
async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, n * 8));
}
// Encrypts the message so only that device can read it (RFC 8291)
async function seal(text: string, p256dh: string, auth: string) {
  const them = un64(p256dh), me = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const mine = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey)), pub = await crypto.subtle.importKey('raw', them, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub }, me.privateKey, 256));
  const ikm = await hkdf(un64(auth), shared, join(te.encode('WebPush: info\0'), them, mine), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), iv = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, join(te.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, body);
}
// Proves to the push service who is sending (RFC 8292)
async function sign(endpoint: string, pub: string, priv: JsonWebKey) {
  const k = await crypto.subtle.importKey('jwk', priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const j = [{ typ: 'JWT', alg: 'ES256' }, { aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600 * 6, sub: SITE }].map((x) => b64(te.encode(JSON.stringify(x)))).join('.');
  return `vapid t=${j}.${b64(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(j))))}, k=${pub}`;
}
// Same rule as the app: one missed day a week is forgiven
function streak(days: Record<string, number>, today: string) {
  const back = (n: number) => { const d = new Date(today + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
  let n = 0, i = days[back(0)] ? 0 : 1, since = 7;
  for (; i < 2000; i++) { if (days[back(i)]) { n++; since++; } else if (since >= 7 && n && days[back(i + 1)]) since = 0; else break; }
  return n;
}
function words(n: number, today: string, test: boolean) {
  if (test) return { title: 'Reminders are working', body: 'The studio dog will find you here if you forget to practice.' };
  const s = `${n}-day streak`, pick = <T>(a: T[]) => a[Math.floor(Date.parse(today) / 864e5) % a.length];
  if (n > 1) return pick([
    { title: `Keep your ${s} going`, body: 'One short lesson does it. The pads are warm.' }, { title: `Your ${s} is waiting`, body: 'Five minutes and it lives another day.' },
    { title: 'The studio dog is staring at the door', body: `Come make a beat and keep your ${s}.` }, { title: `${n} days in a row. Make it ${n + 1}?`, body: 'Quick lesson, then back to your evening.' }]);
  return pick([{ title: 'Got five minutes for a beat?', body: 'A short lesson today gets a streak rolling.' }, { title: 'The pads miss you', body: 'Start a new streak with one quick lesson.' }]);
}
Deno.serve(async (req: Request) => {
  const pass = req.headers.get('x-beat-pass'); if (!pass) return new Response('no', { status: 403 });
  let job; try { job = await rpc('bs_due', { pass }); } catch (_) { return new Response('no', { status: 403 }); }
  if (!job.pub) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    await rpc('bs_keep_keys', { pass, pub: b64(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), priv: await crypto.subtle.exportKey('jwk', k.privateKey) });
    return new Response('keys made');
  }
  for (const d of job.due) {
    let status = 0;
    try {
      const body = await seal(JSON.stringify(words(streak(d.days, d.today), d.today, d.test)), d.p256dh, d.auth);
      const r = await fetch(d.endpoint, { method: 'POST', redirect: 'manual', headers: { Authorization: await sign(d.endpoint, job.pub, job.priv), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '10800', Urgency: 'normal', Topic: 'streak' }, body });
      status = r.status; if (!r.ok) console.log('push service said', status, (await r.text()).slice(0, 200));
    } catch (e) { console.log('could not send', String(e)); }
    await rpc('bs_sent', { pass, learner: d.learner, status }).catch(() => {});
  }
  return new Response('ok');
});
