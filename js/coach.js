/* Coach's desk: the owner signs in here to follow invited learners and see anonymous totals. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const back = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return day(d); };
const sum = o => Object.values(o || {}).reduce((a, b) => a + (+b || 0), 0), desk = $('#desk'), BUILT = LESSONS.filter(l => l.steps);
const lname = id => { const l = LESSONS.find(x => x.id === id); return l ? l.name : id; };
const mins = s => s >= 3600 ? `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min` : `${Math.round(s / 60)} min`;
const ago = t => { if (!t) return 'never'; const m = (Date.now() - new Date(t)) / 60000; return m < 2 ? 'just now' : m < 60 ? `${Math.round(m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} day${Math.round(m / 1440) === 1 ? '' : 's'} ago`; };
const when = t => new Date(t).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function streak(days = {}) { let n = 0, i = days[back(0)] ? 0 : 1, since = 7; for (; i < 2000; i++) { if (days[back(i)]) { n++; since++; } else if (since >= 7 && n && days[back(i + 1)]) since = 0; else break; } return n; }
let toastT; const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); };

/* Sign-in: email and password go straight to the project's own sign-in service and are never stored here */
let ses = null, data = null, codes = {}, span = 30;
try { ses = JSON.parse(LS.get('bs-coach')); } catch (e) {}
const keep = s => { ses = s && { a: s.access_token, r: s.refresh_token, x: Date.now() + (s.expires_in - 60) * 1000 }; LS.set('bs-coach', ses && JSON.stringify(ses)); };
async function auth(kind, body) {
  const r = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=${kind}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLOUD.key }, body: JSON.stringify(body) });
  if (!r.ok) { const e = new Error('auth'); e.status = r.status; throw e; } keep(await r.json());
}
async function rpc(fn, body = {}) {
  if (Date.now() > ses.x) await auth('refresh_token', { refresh_token: ses.r });
  const r = await fetch(`${CLOUD.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CLOUD.key, Authorization: 'Bearer ' + ses.a }, body: JSON.stringify(body) });
  if (!r.ok) { const e = new Error(fn); e.status = r.status; throw e; } const t = await r.text(); return t ? JSON.parse(t) : null;
}
function signIn(msg = '') {
  desk.innerHTML = `<form class="box sign"><h1>Coach's desk</h1><p>Sign in to see your learners and the site's totals.</p><label class="lbl">Email<input type="email" id="em" autocomplete="username" required style="background:var(--well);box-shadow:var(--sunk);border:0;border-radius:var(--rc);padding:12px 14px;font:inherit;color:inherit"></label><label class="lbl">Password<input type="password" id="pw" autocomplete="current-password" required style="background:var(--well);box-shadow:var(--sunk);border:0;border-radius:var(--rc);padding:12px 14px;font:inherit;color:inherit"></label><p class="small" role="status" id="msg">${esc(msg)}</p><button class="btn">Sign in</button></form>`;
  $('form').onsubmit = async e => {
    e.preventDefault(); const b = $('.btn'); b.disabled = true; $('#msg').textContent = 'Signing in…';
    try { await auth('password', { email: $('#em').value.trim(), password: $('#pw').value }); LS.set('bs-nocount', '1'); load(); }
    catch (x) { b.disabled = false; $('#msg').textContent = x.status === 400 ? 'That email and password don\'t match.' : x.status ? `The server said no (${x.status}). Try again in a minute.` : 'Couldn\'t reach the server. If the project is paused, open it in Supabase and press Resume.'; }
  };
}
async function load() {
  try { data = await rpc('bs_dashboard'); data.rem = await rpc('bs_reminders').catch(() => null); draw(); }
  catch (e) {
    if (e.message === 'auth' || e.status === 401) { keep(null); return signIn('Please sign in again.'); }
    if (e.status === 403) { keep(null); return signIn('That account isn\'t the owner of this site.'); }
    desk.innerHTML = `<div class="box sign"><h2>Couldn't load</h2><p>${e.status === 404 ? 'The database hasn\'t been set up yet. Run server/setup.sql in the SQL editor.' : 'The server didn\'t answer. If the project is paused, open it in Supabase and press Resume.'}</p><button class="btn" id="again">Try again</button></div>`; $('#again').onclick = load;
  }
}

const STEP = { say: 'an explanation', find: 'finding a button', quiz: 'a quiz question', ear: 'a listening test', order: 'putting steps in order', tap: 'tapping the beat', build: 'building a beat', real: 'the MPC mission' };
const stepName = (id, i) => { const l = LESSONS.find(x => x.id === id), s = l && l.steps && l.steps[i]; return s ? STEP[s.t] : 'step ' + (+i + 1); };
function story(e) {
  const l = `<b>${esc(lname(e.lesson))}</b>`;
  if (e.kind === 'finish') return `Finished ${l} with ${e.stars} star${e.stars === 1 ? '' : 's'}${e.secs ? `, in ${mins(Math.max(60, e.secs))}` : ''}${e.wrong ? `, ${e.wrong} miss${e.wrong === 1 ? '' : 'es'}` : ''}`;
  if (e.kind === 'quit') return `Left ${l} at ${stepName(e.lesson, e.step)}`;
  if (e.kind === 'skip') return `Skipped ${stepName(e.lesson, e.step)} in ${l}`;
  if (e.kind === 'mission') return `Did the real MPC mission for ${l}`;
  return `Started ${l}`;
}
function learner(p) {
  const pr = p.progress || {}, done = pr.done || {}, days = pr.days || {}, t = p.time || {}, n = BUILT.filter(l => done[l.id]).length, wk = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (+t[back(i)] || 0), 0);
  const last = Array.from({ length: 14 }, (_, i) => back(13 - i)), top = Math.max(300, ...last.map(d => +t[d] || 0)), tough = {};
  p.events.forEach(e => { const add = (i, k) => { const key = e.lesson + ':' + i; tough[key] = (tough[key] || 0) + k; }; for (const i in e.misses || {}) add(i, +e.misses[i] || 0); if (e.kind === 'quit' || e.kind === 'skip') add(e.step, 2); });
  const hard = Object.entries(tough).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 5), code = p.waiting && codes[p.id];
  const invite = code ? `<div><p>On their iPad: open Beat School, go to <b>Crew</b>, scroll to <b>Share with your coach</b> and type this. It works once, for 7 days.</p><p class="code">${code}</p></div>` : '';
  const btns = `<div class="row"><button class="btn mini dim" data-code="${p.id}">${p.joined ? 'New code for a new device' : 'Get a new code'}</button><button class="btn mini dim" data-gone="${p.id}">Remove</button></div>`;
  if (!p.joined) return `<section class="box"><h2>${esc(p.name)}</h2>${invite || `<p>${p.waiting ? 'Waiting for the invite code to be used.' : 'The invite code ran out.'}</p>`}${btns}</section>`;
  return `<section class="box"><div class="top"><h2>${esc(p.name)}</h2><span class="small"><i class="dotl ${p.linked ? 'on' : ''}"></i>${p.linked ? `Last heard from ${ago(p.seen)}` : `Sharing was turned off${p.stopped ? ' ' + ago(p.stopped) : ''}`}</span></div>${data.rem && p.linked ? `<p class="small">Streak reminders: ${data.rem[p.id] ? `on, at ${data.rem[p.id].hour % 12 || 12} ${data.rem[p.id].hour < 12 ? 'AM' : 'PM'}${data.rem[p.id].sent ? `. Last one sent ${ago(data.rem[p.id].sent)}` : ''}${data.rem[p.id].status && data.rem[p.id].status > 299 ? '. The last one failed to send' : ''}` : 'off. They can turn them on under Crew in the app'}.</p>` : ''}${invite}
    <div class="nums"><div><b>${streak(days)}</b>day streak</div><div><b>${n} of ${BUILT.length}</b>lessons done</div><div><b>${mins(wk)}</b>this week</div><div><b>${BUILT.filter(l => done[l.id + '-real']).length}</b>MPC missions</div><div><b>${sum(days)}</b>XP in total</div></div>
    <div class="cols"><div><h3>Minutes practiced, last 14 days</h3><div class="bars" role="img" aria-label="${last.filter(d => t[d]).map(d => `${d}: ${mins(+t[d])}`).join(', ') || 'No practice in the last 14 days'}">${last.map(d => { const m = Math.round((+t[d] || 0) / 60); return `<div class="${m ? '' : 'none'}"><span>${m ? `<em>${m}</em>` : ''}<i style="height:${Math.round((+t[d] || 0) / top * 84)}%"></i></span>${+d.slice(8)}</div>`; }).join('')}</div>
      <h3>Where it gets tricky</h3>${hard.length ? `<ul class="act">${hard.map(([k]) => { const [l, i] = k.split(':'); return `<li><b>${esc(lname(l))}</b>: ${stepName(l, i)}</li>`; }).join('')}</ul>` : '<p class="small">Nothing stands out yet.</p>'}</div>
    <div><h3>What happened lately</h3>${p.events.length ? `<ul class="act" tabindex="0">${p.events.filter(e => e.kind !== 'start').slice(0, 40).map(e => `<li>${story(e)}<time>${when(e.at)}</time></li>`).join('') || '<li>Started a lesson. Nothing finished yet.</li>'}</ul>` : '<p class="small">Details show up from the day sharing started. Earlier lessons still count below.</p>'}</div></div>
    <div class="stack"><h3>Lessons</h3><div class="les">${BUILT.map(l => `<div class="${done[l.id] ? 'on' : ''}">${LESSONS.indexOf(l) + 1}. ${esc(l.name)}<small>${done[l.id] ? `${done[l.id]} of 3 stars${done[l.id + '-real'] ? ', mission done' : ''}` : 'Not yet'}</small></div>`).join('')}</div></div>${btns}</section>`;
}
function totals() {
  const from = back(span - 1), rows = data.totals.filter(t => t.day >= from), of = (k, l) => rows.filter(t => t.kind === k && (l == null || t.lesson === l)).reduce((a, t) => a + +t.n, 0);
  const ls = BUILT.map(l => { const q = {}; rows.filter(t => t.kind === 'quit' && t.lesson.split(':')[0] === l.id).forEach(t => { const i = t.lesson.split(':')[1]; q[i] = (q[i] || 0) + +t.n; }); return { l, s: of('start', l.id), f: of('finish', l.id), q: Object.entries(q).sort((a, b) => b[1] - a[1])[0] }; }).filter(x => x.s || x.f);
  const act = {}; rows.filter(t => t.kind === 'active').forEach(t => { act[t.day] = +t.n; }); const last = Array.from({ length: 14 }, (_, i) => back(13 - i)), top = Math.max(4, ...last.map(d => act[d] || 0));
  return `<section class="box"><div class="top"><h2>Everyone else</h2><div class="tabs">${[7, 30, 90].map(n => `<button class="chip" data-span="${n}" aria-pressed="${n === span}">${n} days</button>`).join('')}</div></div><p class="small">Anonymous totals. They count devices, not people, and leave out your invited learners and this browser.</p>
    <div class="nums"><div><b>${of('new')}</b>new devices</div><div><b>${of('account')}</b>accounts made</div><div><b>${of('start')}</b>lessons started</div><div><b>${of('finish')}</b>lessons finished</div><div><b>${of('mission')}</b>MPC missions</div><div><b>${+(data.ever.new || 0)}</b>devices, all time</div></div>
    <div class="stack"><h3>Devices per day, last 14 days</h3><div class="bars" role="img" aria-label="${last.filter(d => act[d]).map(d => `${d}: ${act[d]}`).join(', ') || 'No visits in the last 14 days'}">${last.map(d => `<div class="${act[d] ? '' : 'none'}"><span>${act[d] ? `<em>${act[d]}</em>` : ''}<i style="height:${Math.round((act[d] || 0) / top * 84)}%"></i></span>${+d.slice(8)}</div>`).join('')}</div></div>
    ${ls.length ? `<div class="wide"><table><thead><tr><th>Lesson</th><th>Started</th><th>Finished</th><th>Most common exit</th></tr></thead><tbody>${ls.map(x => `<tr><td>${esc(x.l.name)}</td><td>${x.s}</td><td>${x.f}</td><td>${x.q ? `${stepName(x.l.id, x.q[0])} (${x.q[1]})` : ''}</td></tr>`).join('')}</tbody></table></div>` : '<p class="small">No lessons counted in this window yet.</p>'}</section>`;
}
function draw() {
  desk.innerHTML = `<div class="top"><h1>Coach's desk</h1><div class="row"><button class="btn mini dim" id="re">Refresh</button><button class="btn mini dim" id="out">Sign out</button></div></div>${data.learners.map(learner).join('')}
    <section class="box"><h2>Invite a learner</h2><p>For someone in your family, or whose parent has said yes. You get a code to type on their device, and the app tells them what you can see.</p><form class="row" id="inv"><input type="text" id="nm" maxlength="40" required placeholder="Their name" aria-label="Their name" style="max-width:260px"><button class="btn mini">Make a code</button></form></section>${totals()}`;
  $('#re').onclick = async () => { await load(); toast('Up to date'); };
  $('#out').onclick = () => { fetch(`${CLOUD.url}/auth/v1/logout`, { method: 'POST', headers: { apikey: CLOUD.key, Authorization: 'Bearer ' + ses.a } }).catch(() => {}); keep(null); signIn(); };
  const make = async (name, id) => { try { const r = await rpc('bs_invite', id ? { name, learner: id } : { name }); codes[r.id] = r.code; await load(); } catch (e) { toast('That didn\'t work. Try again.'); } };
  $('#inv').onsubmit = e => { e.preventDefault(); const n = $('#nm').value.trim(); if (n) make(n); };
  $$('[data-code]').forEach(b => b.onclick = () => make('', b.dataset.code));
  $$('[data-gone]').forEach(b => b.onclick = async () => { if (b.dataset.sure) { try { await rpc('bs_remove', { learner: b.dataset.gone }); await load(); toast('Removed'); } catch (e) { toast('That didn\'t work. Try again.'); } } else { b.dataset.sure = 1; b.textContent = 'Press again to erase their history here'; } });
  $$('[data-span]').forEach(b => b.onclick = () => { span = +b.dataset.span; draw(); });
}
if (!CLOUD.url || !CLOUD.key) desk.innerHTML = '<div class="box sign"><h1>Coach\'s desk</h1><p>Not connected yet. Add your project\'s address and publishable key to <b>js/config.js</b>.</p></div>';
else if (ses) load(); else signIn();
