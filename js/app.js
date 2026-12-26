/* App shell: login, progress, home, crew */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replaceAll('{dog}', esc(dogName())).replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').split('\n\n').map(p => `<p>${p}</p>`).join('');
const inl = s => esc(s).replaceAll('{dog}', esc(dogName())).replace(/\[\[(.+?)\]\]/g, '<kbd>$1</kbd>').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };
/* Accounts: anyone can make one. They live on this device; nothing is built in and nothing is sent anywhere. */
const COLORS = ['#9ACD52', '#6EA2F2', '#EE84AD', '#B094F2', '#F2AE45', '#5CC9C0', '#F08A7B', '#C9C46A'];
const DOG = 'Bap';
const crew = () => { const ids = [...new Set([...Store.list('profiles'), ...Store.list('progress')].map(x => x.id))].filter(id => Store.get('profiles/' + id) || Object.keys((Store.get('progress/' + id) || {}).days || {}).length); return ids.map(prof).sort((a, b) => (a.made || 0) - (b.made || 0)); };
const GOAL = 20;
const app = $('#app');
let me = null, tab = 'learn', refresh = () => {};

const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const back = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - n); return day(d); };
const prof = id => {
  const p = Store.get('profiles/' + id) || {}, n = [...String(id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return { ...p, id, name: p.name || String(id).replace(/^./, c => c.toUpperCase()), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : COLORS[n % COLORS.length], dog: p.dog || DOG };
};
const dogName = () => me ? prof(me).dog : DOG;
const prog = id => Store.mergeProgress({}, Store.get('progress/' + id));
const lookOf = id => prog(id).wear.look || prof(id).look || 'face';
const colorOf = id => prof(id).color;
/* Light and dark looks */
function setLook(m) { document.documentElement.dataset.look = m; LS.set('bs-clay', m); const t = $('meta[name=theme-color]'); if (t) t.content = m === 'light' ? '#7A98E8' : '#25245E'; const b = $('#look'); if (b) { b.innerHTML = m === 'light' ? I.moon : I.sun; b.setAttribute('aria-label', m === 'light' ? 'Switch to dark' : 'Switch to light'); } }
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
const bonesOf = p => sum(p.bones) - sum(p.owned);
/* One missed day a week is forgiven, so a busy day doesn't end a streak */
function streak(days) {
  let n = 0, i = days[back(0)] ? 0 : 1, since = 7;
  for (; i < 2000; i++) { if (days[back(i)]) { n++; since++; } else if (since >= 7 && n && days[back(i + 1)]) since = 0; else break; }
  return n;
}
/* A crew day is any day when two or more producers practiced */
const crewDays = () => { const n = {}, r = {}; crew().forEach(c => { for (const d in prog(c.id).days) n[d] = (n[d] || 0) + 1; }); for (const d in n) if (n[d] > 1) r[d] = 1; return r; };

async function save(id, fn) { const p = prog(id); fn(p); await Store.set('progress/' + id, p); }
function earn(xp, bones, key) {
  const was = streak(prog(me).days);
  return save(me, p => { const d = day(); p.days[d] = (p.days[d] || 0) + xp; if (bones && !p.bones[key]) p.bones[key] = bones; const now = streak(p.days); if (now > was && now % 7 === 0) p.bones['streak-' + d] = 20; });
}
let toastT; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
function sheet(html) { const s = $('#sheet'); s.innerHTML = `<div class="card" role="dialog" aria-modal="true"><button class="x" data-x aria-label="Close">×</button>${html}</div>`; s.hidden = false; return s.firstChild; }
function closeSheet() { $('#sheet').hidden = true; $('#sheet').innerHTML = ''; AE.stop(); }
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet' || e.target.closest('[data-x]')) closeSheet(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });
addEventListener('pointerdown', () => AE.init(), { once: true });
function ask(q, yes, fn) { const c = sheet(`<h2>${esc(q)}</h2><div class="row"><button class="btn red" id="ask-yes">${esc(yes)}</button><button class="btn dim" data-x>Cancel</button></div>`); $('#ask-yes', c).onclick = () => { closeSheet(); fn(); }; }

/* Notes: used on lessons, samples, beats and the crew wall */
const when = t => new Date(t).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
function notesList(where) {
  const n = Store.list('notes').filter(x => x.where === where).sort((a, b) => b.at - a.at);
  return n.map(x => `<div class="note"><p>${esc(x.text)}</p><div class="small"><span>${esc(prof(x.by).name || 'Someone')}, ${when(x.at)}</span>${x.by === me ? `<button data-del-note="${esc(x.id)}">Delete</button>` : ''}</div></div>`).join('') || '<p class="small">No notes yet. Say something first.</p>';
}
const notesBox = (where, ph) => `<div class="stack"><textarea id="note-${where}" data-note="${where}" placeholder="${esc(ph)}" aria-label="Write a note" maxlength="1000">${esc(drafts[where] || '')}</textarea><div><button class="btn mini" data-post="${where}">Post note</button></div><div class="stack" data-notes="${where}">${notesList(where)}</div></div>`;
const drafts = {};
document.addEventListener('input', e => { const w = e.target.dataset && e.target.dataset.note; if (w) drafts[w] = e.target.value; });
document.addEventListener('click', async e => {
  const p = e.target.closest('[data-post]'), d = e.target.closest('[data-del-note]');
  if (p) {
    const w = p.dataset.post, t = $(`[data-note="${w}"]`), text = t.value.trim(); if (!text) return t.focus();
    t.value = ''; delete drafts[w];
    await Store.set('notes/' + newId(), { by: me, where: w, text, at: Date.now() });
    const k = 'note-' + day(); if (!prog(me).bones[k]) { await earn(2, 1, k); toast('Note posted. +1 bone'); }
  }
  if (d) Store.del('notes/' + d.dataset.delNote);
});
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* Login: a secret combo of four pads */
async function hash(id, combo) {
  const s = `beat-school:${id}:${combo.join('-')}`;
  try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'p' + h; }
}
const COMBO = ['kick', 'snare', 'hat', 'ohat', 'rim', 'clap', 'shaker', 'C4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5', 'Eb5', 'F5', 'G5'];
const padOrder = [12, 13, 14, 15, 8, 9, 10, 11, 4, 5, 6, 7, 0, 1, 2, 3];
const hitPad = i => i < 7 ? AE.hit(COMBO[i]) : AE.hit('lead', COMBO[i]);
function comboPad(title, sub, done) {
  const c = sheet(`<h2>${esc(title)}</h2><p>${esc(sub)}</p><div class="dots">${'<i></i>'.repeat(4)}</div><div class="combo slab">${padOrder.map(i => `<button class="pad" data-c="${i}" aria-label="Pad ${i + 1}"><span class="n">${i + 1}</span></button>`).join('')}</div><p class="small" id="combo-msg"></p>`);
  let seq = [], busy = false;
  c.addEventListener('pointerdown', async e => {
    const b = e.target.closest('[data-c]'); if (!b || busy) return;
    hitPad(+b.dataset.c); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110);
    seq.push(+b.dataset.c); $$('.dots i', c).forEach((d, i) => d.classList.toggle('on', i < seq.length));
    if (seq.length === 4) { busy = true; const msg = await done(seq); if (msg) { $('#combo-msg', c).textContent = msg; AE.chime(false); } setTimeout(() => { seq = []; busy = false; $$('.dots i', c).forEach(d => d.classList.remove('on')); }, 350); }
  });
  // Keyboard and switch users
  c.addEventListener('click', e => { if (e.detail === 0 && e.target.closest('[data-c]')) e.target.closest('[data-c]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
}
function renderLogin() {
  if (!$('.login')) { location.reload(); return; }
  const all = crew();
  $('#login-lead').textContent = all.length ? 'The studio dog is at the desk and the pads are warm. Who\'s making beats?' : 'Learn to make beats, one short lesson at a time. Make a producer account to start.';
  $('#who').innerHTML = all.map(c => { const p = prof(c.id), s = streak(prog(c.id).days); return `<button data-who="${c.id}" style="--me:${c.color}">${port(lookOf(c.id))}<span><b>${esc(p.name)}</b>${s ? `${s} day streak` : 'Ready to start'}${p.pin ? ', locked with a pad combo' : ''}</span></button>`; }).join('') + `<button class="new" data-new><span class="plus" aria-hidden="true">+</span><span><b>${all.length ? 'New producer' : 'Create account'}</b>Pick a name, a color and a look</span></button>`;
  $('#login-note').textContent = Store.durable ? 'Turn your sound on. Headphones make the bass better.' : 'This browser is blocking storage, so nothing will be saved here. Try a normal, non-private tab.';
  $('#who').onclick = e => { if (e.target.closest('[data-new]')) return register(); const b = e.target.closest('[data-who]'); if (b) login(b.dataset.who); };
}
/* Sign-up. No email or password: a nickname is enough, and it stays on this device. */
function register() {
  const used = crew().map(c => c.color), first = COLORS.find(c => !used.includes(c)) || COLORS[0]; let color = first, look = 'face';
  const c = sheet(`<h2>New producer</h2><label class="lbl">Your producer name<input type="text" id="reg-name" maxlength="24" autocomplete="off" placeholder="A nickname is perfect"></label>
    <label class="lbl">Name your studio dog<input type="text" id="reg-dog" maxlength="18" autocomplete="off" placeholder="${DOG}"></label>
    <div class="lbl">Your color<div class="chips" id="reg-colors">${COLORS.map((x, i) => `<button class="swatch" style="--me:${x}" data-color="${x}" aria-label="Color ${i + 1}" aria-pressed="${x === color}"></button>`).join('')}</div></div>
    <div class="lbl">Your first look<div class="chips" id="reg-looks">${LOOKS.filter(l => !l.cost).map(l => `<button class="pick" data-look="${l.id}" aria-label="${l.name}" aria-pressed="${l.id === look}">${port(l.id)}</button>`).join('')}</div></div>
    <p class="small" id="reg-msg" role="status">No email needed. Your account, beats and recordings stay on this device.</p><button class="btn" id="reg-go">Create account</button>`);
  c.addEventListener('click', e => { const s = e.target.closest('[data-color]'), l = e.target.closest('[data-look]'); if (s) color = s.dataset.color; if (l) look = l.dataset.look; $$('[data-color]', c).forEach(x => x.setAttribute('aria-pressed', x.dataset.color === color)); $$('[data-look]', c).forEach(x => x.setAttribute('aria-pressed', x.dataset.look === look)); });
  const go = async () => {
    const name = $('#reg-name', c).value.trim(), dog = $('#reg-dog', c).value.trim();
    if (!name) { $('#reg-msg', c).textContent = 'Every producer needs a name.'; return $('#reg-name', c).focus(); }
    if (crew().some(x => x.name.toLowerCase() === name.toLowerCase())) { $('#reg-msg', c).textContent = 'That name is taken on this device. Try another.'; return $('#reg-name', c).focus(); }
    const id = 'p' + newId(); await Store.set('profiles/' + id, { name, color, look, made: Date.now(), ...(dog ? { dog } : {}) }); closeSheet(); AE.chime(true); enter(id, true);
  };
  $('#reg-go', c).onclick = go; $$('input', c).forEach(i => { i.onkeydown = e => { if (e.key === 'Enter') go(); }; }); $('#reg-name', c).focus();
}
/* Removes a producer and everything they made from this device (and from sync, where there is any) */
async function erase(id) {
  for (const s of Store.list('samples').filter(x => x.by === id)) { await Store.dropAudio(s.id, s.n); await Store.del('samples/' + s.id); }
  for (const col of ['beats', 'notes']) for (const x of Store.list(col).filter(y => y.by === id)) await Store.del(col + '/' + x.id);
  await Store.del('progress/' + id); await Store.del('profiles/' + id); await Store.settle();
  ['bs-pin-', 'bs-lab-'].forEach(k => LS.set(k + id, null)); LS.set('bs-me', null); LS.set('bs-tab', null); location.reload();
}
function login(id) {
  const p = prof(id);
  if (!p.pin) return enter(id, true);
  comboPad(`Hey ${p.name}`, 'Play your secret four-pad combo.', async s => { if (await hash(id, s) === prof(id).pin) { closeSheet(); enter(id); } else return 'Not quite. Try again, or another producer on this device can reset it from their Crew page.'; });
}
function enter(id, first) {
  me = id; LS.set('bs-me', id); shell(tab);
  if (first && !LS.get('bs-pin-' + id)) {
    LS.set('bs-pin-' + id, '1');
    const c = sheet(`<h2>Want a secret combo?</h2><p>Pick four pads and you'll play them to log in. It keeps everyone else out of your streak.</p><div class="row"><button class="btn" id="pin-yes">Make my combo</button><button class="btn dim" data-x>Not now</button></div>`);
    $('#pin-yes', c).onclick = setPin;
  }
}
function setPin() {
  let one; comboPad('Make your combo', 'Play any four pads.', async s => {
    const h = await hash(me, s);
    if (!one) { one = h; $('#sheet h2').textContent = 'One more time'; return 'Play it again to lock it in.'; }
    if (one !== h) { one = null; $('#sheet h2').textContent = 'Make your combo'; return 'Those didn\'t match. Start over.'; }
    await Store.set('profiles/' + me, { ...(Store.get('profiles/' + me) || {}), pin: h }); closeSheet(); toast('Combo saved');
  });
}

/* Shell */
const TABS = { learn: ['Learn', I.learn], lab: ['Pad lab', I.lab], crate: ['Crate', I.crate], crew: ['Crew', I.crew] };
function shell(t) {
  document.body.style.overflow = ''; AE.stop();
  app.innerHTML = `<div class="shell" style="--me:${colorOf(me)}"><nav class="nav" aria-label="Main">${Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}">${v[1]}${v[0]}</button>`).join('')}<button id="look"></button><button class="me" data-tab="out" aria-label="Switch producer">${port(lookOf(me))}<span>${esc(prof(me).name)}</span></button></nav><div id="view"></div></div>`;
  setLook(document.documentElement.dataset.look);
  $('.nav').onclick = e => { if (e.target.closest('#look')) return setLook(document.documentElement.dataset.look === 'light' ? 'dark' : 'light'); const b = e.target.closest('[data-tab]'); if (!b) return; if (b.dataset.tab === 'out') { LS.set('bs-me', null); LS.set('bs-tab', null); location.reload(); } else go(b.dataset.tab); };
  go(t);
}
function go(t) {
  if (!TABS[t]) t = 'learn';
  if (typeof leaveStudio === 'function') leaveStudio(); AE.stop(); AE.stopSamples(); tab = t; LS.set('bs-tab', t); scrollTo(0, 0);
  $$('[data-tab]').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  ({ learn: viewLearn, lab: viewLab, crate: viewCrate, crew: viewCrew })[t]();
  const n = t === 'learn' && $('.stop.now'); if (n && n.getBoundingClientRect().top > innerHeight * .75) scrollTo(0, n.getBoundingClientRect().top - innerHeight * .4);
}
Store.on(() => {
  $$('[data-notes]').forEach(n => { n.innerHTML = notesList(n.dataset.notes); });
  const f = document.activeElement, busy = f && /INPUT|TEXTAREA|SELECT/.test(f.tagName);
  if (!me) { if ($('#who') && $('#who').innerHTML) renderLogin(); } else if (!busy && !$('.play') && $('#sheet').hidden && !AE.playing) refresh();
  const s = $('#sync'); if (s) s.textContent = syncText();
});

/* Home */
const isOpen = (l, p, free) => { if (!l.steps) return false; const i = LESSONS.indexOf(l); return free || i === 0 || p.done[l.id] || p.done[LESSONS[i - 1].id]; };
function viewLearn() {
  const p = prog(me), pr = prof(me), today = p.days[day()] || 0, next = LESSONS.find(l => l.steps && !p.done[l.id]), s = streak(p.days);
  const mission = LESSONS.find(l => p.done[l.id] && !p.done[l.id + '-real']);
  const sway = [0, .8, .45, -.55, -.9, -.2], at = k => sway[k % 6];
  const PROPS = [['record1', 118], ['cactus1', 104], ['speaker1', 112], ['note1', 92], ['record2', 124], ['cactus2', 126], ['speaker2', 118], ['record3', 120], ['blob', 74], ['note2', 100]];
  $('#view').innerHTML = `<section class="band" style="padding-bottom:0"><div class="in top"><div class="txt"><h1>${next ? (p.done.l1 ? `Next up: ${esc(next.name)}` : `Let's make some noise, ${esc(pr.name)}`) : 'You finished every lesson so far'}</h1>
    <p>${next ? esc(next.about) + '. About 5 minutes, then a mission on your MPC.' : 'Go make beats in the Pad lab, and ask for the next lesson below.'}</p>
    <div class="row">${next ? `<button class="btn mini" data-go="${next.id}">Start lesson</button>` : '<button class="btn mini" data-lab>Open the Pad lab</button>'}${mission ? `<button class="btn mini dim" data-open="${mission.id}">MPC mission waiting</button>` : ''}</div></div>
    <div class="stack"><div class="stats"><span title="Streak">${I.fire}${s} day${s === 1 ? '' : 's'}</span><span title="XP">${I.star}${sum(p.days)}</span><span title="Bones">${I.bone}${bonesOf(p)}</span></div>
    <div class="goal"><div class="row small" style="justify-content:space-between"><span>Today's goal</span><span>${Math.min(today, GOAL)} of ${GOAL} XP</span></div><div class="bar"><i style="width:${Math.min(100, today / GOAL * 100)}%"></i></div></div></div></div></section><div class="trail">` +
    UNITS.map((u, ui) => {
      const got = u.lessons.filter(l => p.done[l.id]).length, here = u.lessons.indexOf(next);
      /* Clay scenery down both sides, skipping the spot where the dog is standing */
      const side = here >= 0 ? (at(LESSONS.indexOf(next)) > 0 ? 0 : 1) : -1;
      const props = [0, 1, 2, 3].map(k => { const [n, w] = PROPS[(ui * 4 + k * 3 + (k > 1 ? 1 : 0)) % PROPS.length], right = k % 2, y = 4 + k * 24; if (right === side && Math.abs(y / 100 * u.lessons.length - here - .5) < 1.5) return ''; return `<img class="prop ${k > 1 ? 'x2' : ''}" src="art/clay/${n}.webp" alt="" loading="lazy" style="--w:${w}px;top:${y}%;${right ? 'right' : 'left'}:${[2, 1, 6, 5][k]}%">`; }).join('');
      return `<section class="unit"><div class="uhead"><div class="uart ${/^s-/.test(UNIT_ART[u.id]) ? 'full' : ''}">${pic(UNIT_ART[u.id])}</div><div class="info"><span class="small">Unit ${ui + 1}. ${esc(u.goal)}</span><h2>${esc(u.name)}</h2><div class="prg"><div class="bar"><i style="width:${got / u.lessons.length * 100}%"></i></div>${got} of ${u.lessons.length}</div></div><details><summary>Listen like a producer</summary><p class="dig"><b>${esc(u.who)}.</b> ${esc(u.dig)}</p></details></div>
      <div class="way">${props}${u.lessons.map(l => {
        const k = LESSONS.indexOf(l), d = p.done[l.id], x = at(k), cls = !l.steps ? 'plan' : d ? 'done' : l === next ? 'next' : isOpen(l, p, pr.free) ? 'open' : 'lock';
        return `<div class="stop ${cls} ${l === next ? 'now' : ''}" style="--x:${x};--hs:${x > 0 ? -1 : 1}">${l === next ? `<div class="pop"><div><b>${esc(l.name)}</b><span class="small">Lesson ${k + 1}, 5 min</span></div><button class="btn mini" data-go="${l.id}">Start</button></div><div class="host">${onStage(today >= GOAL ? 'disco' : p.done.l1 ? POSE[l.id] : 'dougie')}</div>` : `<span class="tn ${x > 0 ? 'l' : ''}" aria-hidden="true">${esc(l.name)}</span>`}
        <button class="tp ${cls}" data-open="${l.id}" aria-label="Lesson ${k + 1}: ${esc(l.name)}${d ? `, done, ${d} of 3 stars` : cls === 'lock' ? ', locked' : cls === 'plan' ? ', coming later' : ''}"><span class="n">${k + 1}</span><span class="st">${d ? I.star.repeat(d) : cls === 'lock' ? I.lock : ''}</span></button></div>`;
      }).join('')}</div></section>`; }).join('') + '</div>';
  $('#view').onclick = e => { const g = e.target.closest('[data-go]'), o = e.target.closest('[data-open]'); if (e.target.closest('[data-lab]')) go('lab'); if (g) startLesson(g.dataset.go); if (o) openLesson(o.dataset.open); };
  refresh = viewLearn;
}
function openLesson(id) {
  const l = LESSONS.find(x => x.id === id), p = prog(me), open = isOpen(l, p, prof(me).free), real = l.steps && l.steps.find(s => s.t === 'real');
  const vid = l.vid ? `<a class="btn mini dim" href="${YT(l.vid)}" target="_blank" rel="noopener">Watch Akai's video</a>` : '';
  if (!l.steps) {
    const c = sheet(`<h2>${esc(l.name)}</h2><p>${esc(l.about)}. This one isn't built yet.</p><div class="row"><button class="btn" id="want">I want this one next</button>${vid}</div><h3>Notes</h3>${notesBox('lesson-' + id, 'What do you want to learn here?')}`);
    $('#want', c).onclick = async e => { e.target.disabled = true; await Store.set(`notes/want-${id}-${me}`, { by: me, where: 'lesson-' + id, text: 'I want this one next!', at: Date.now() }); toast('Request posted'); };
    return;
  }
  const c = sheet(`<h2>${esc(l.name)}</h2><p>${esc(l.about)}</p><div class="row">${open ? `<button class="btn" id="go">${p.done[id] ? 'Play again' : 'Start lesson'}</button>` : '<p><b>Locked.</b> Finish the lesson before it first, or turn on "Let me jump around" on the Crew page.</p>'}${vid}</div>
    ${p.done[id] && real ? `<h3>${esc(real.h)}</h3>${missionHTML(real, id)}` : ''}<h3>Notes</h3>${notesBox('lesson-' + id, 'What did you figure out?')}`);
  if (open) $('#go', c).onclick = () => { closeSheet(); startLesson(id); };
  if (p.done[id] && real) wireMission(c, id);
}

/* Crew */
const BADGES = [
  ['First lesson', p => p.done.l1], ['First sample', (p, i) => i.samples], ['First saved beat', (p, i) => i.beats], ['3 day streak', p => streak(p.days) >= 3], ['7 day streak', p => streak(p.days) >= 7],
  ['Knows the machine', p => ['l1', 'l2', 'l3', 'l4'].every(x => p.done[x])], ['Drummer', p => ['l5', 'l6', 'l7', 'l8'].every(x => p.done[x])], ['In the pocket', p => ['l9', 'l10', 'l11'].every(x => p.done[x])],
  ['Sound thief', p => ['l12', 'l13', 'l14'].every(x => p.done[x])], ['Melody maker', p => ['l15', 'l16'].every(x => p.done[x])], ['5 perfect lessons', p => LESSONS.filter(l => p.done[l.id] === 3).length >= 5], ['10 MPC missions', p => Object.keys(p.done).filter(k => k.endsWith('-real')).length >= 10], ['10 samples', (p, i) => i.samples >= 10]
];
const syncText = () => ({ synced: 'Saved here and synced through this Claude account.', connecting: 'Saved here. Connecting to sync…', paused: 'Saved on this device. Sync is paused and will catch up later.', full: 'Shared storage is full. Delete some samples to keep syncing.', local: 'Saved on this device only. Make a backup now and then.' }[Store.state]);
function viewCrew() {
  const mine = Store.list('samples'), beats = Store.list('beats'), p = prog(me), cs = streak(crewDays()), w = lookOf(me);
  const card = c => { const q = prog(c.id), s = streak(q.days), info = { samples: mine.filter(x => x.by === c.id).length, beats: beats.filter(x => x.by === c.id).length };
    return `<div class="card" style="--me:${c.color}"><div class="prof">${port(lookOf(c.id))}<div class="stack" style="gap:8px"><h3>${esc(prof(c.id).name)}</h3><div class="stats"><span>${I.fire}${s}</span><span>${I.star}${sum(q.days)}</span><span>${I.bone}${bonesOf(q)}</span></div><p class="small">${LESSONS.filter(l => q.done[l.id]).length} lessons done, samples: ${info.samples}, beats: ${info.beats}</p></div></div>
    <div class="week" aria-label="Last 7 days">${[6, 5, 4, 3, 2, 1, 0].map(n => { const d = new Date(); d.setDate(d.getDate() - n); return `<i class="${q.days[back(n)] ? 'on' : ''}">${'SMTWTFS'[d.getDay()]}</i>`; }).join('')}</div>
    <div class="badges">${BADGES.filter(b => c.id === me || b[1](q, info)).map(b => `<span class="badge ${b[1](q, info) ? 'on' : ''}">${b[0]}</span>`).join('') || '<span class="small">No badges yet</span>'}</div></div>`; };
  $('#view').innerHTML = `<section class="band"><div class="in stack"><h1>${cs ? `Crew streak: ${cs} day${cs === 1 ? '' : 's'}` : 'The crew'}</h1><p>${cs ? 'Two or more of you showed up. Keep it alive.' : 'The crew streak grows on days when two or more producers practice here.'}</p><div class="crew">${crew().sort((a, b) => (b.id === me) - (a.id === me)).map(card).join('')}</div></div></section>
  <section class="band"><div class="in stack card"><h2>Studio wall</h2>${notesBox('wall', 'Leave a note for the crew')}</div></section>
  <section class="band"><div class="in stack"><div class="row" style="justify-content:space-between"><h2>${esc(dogName())}'s looks</h2><div class="stats"><span>${I.bone}${bonesOf(p)} bones to spend</span></div></div>
    <div class="gear">${LOOKS.map(g => { const own = !g.cost || p.owned[g.id], on = w === g.id; return `<button data-gear="${g.id}" aria-pressed="${on}" class="${own ? '' : 'locked'}">${port(g.id)}${g.name}<span class="price">${on ? 'On now' : own ? 'Yours' : I.bone + g.cost}</span></button>`; }).join('')}</div>
    <p class="small">Lessons pay 5 bones, a perfect one pays 8, MPC missions pay 5, and every 7 days of streak pays 20.</p></div></section>
  <section class="band"><div class="in stack card"><h2>Settings</h2>
    <label class="lbl" style="max-width:340px">Producer name<input type="text" id="set-name" maxlength="24" value="${esc(prof(me).name)}"></label>
    <label class="lbl" style="max-width:340px">Studio dog's name<input type="text" id="set-dog" maxlength="18" value="${esc(dogName())}"></label>
    <label class="check"><input type="checkbox" id="set-free" ${prof(me).free ? 'checked' : ''}><span>Let me jump around (unlocks every built lesson)</span></label>
    <div class="row"><button class="btn mini dim" id="set-pin">${prof(me).pin ? 'Change my combo' : 'Set a login combo'}</button>${crew().filter(c => c.id !== me && prof(c.id).pin).map(c => `<button class="btn mini dim" data-reset="${c.id}">Reset ${esc(prof(c.id).name)}'s combo</button>`).join('')}<claude-share></claude-share></div>
    <p class="small" id="sync">${syncText()}</p><div class="row"><button class="btn mini dim" id="bk">Save a backup file</button><label class="btn mini dim" style="display:inline-flex;align-items:center;cursor:pointer">Load a backup<input type="file" id="rs" accept=".json,application/json" hidden></label><button class="btn mini dim" id="gone">Delete my account</button></div>
    <p class="small">Lesson facts come from Akai's <a href="https://www.akaipro.com/guides/mpc-sample/tutorial.htm" target="_blank" rel="noopener">MPC Sample guide</a>. Beat School is an independent project and isn't made by Akai. All built-in sounds are made by the app itself.</p></div></section>`;
  const v = $('#view'), setP = o => Store.set('profiles/' + me, { ...(Store.get('profiles/' + me) || {}), ...o });
  v.onclick = e => {
    const b = e.target.closest('[data-gear]'); if (!b) return; const g = LOOKS.find(x => x.id === b.dataset.gear), q = prog(me), buy = g.cost && !q.owned[g.id];
    if (buy && bonesOf(q) < g.cost) return toast(`${g.cost - bonesOf(q)} more bones and it's yours`);
    save(me, x => { if (buy) x.owned[g.id] = g.cost; x.wear = { look: g.id }; x.wearAt = Date.now(); }).then(() => { if (buy) AE.chime(true); const n = $('.nav .me .port'); if (n) n.outerHTML = port(g.id); });
  };
  $('#set-name').onchange = async e => { await setP({ name: e.target.value.trim() || prof(me).name }); $('.nav .me span').textContent = prof(me).name; };
  $('#set-free').onchange = e => setP({ free: e.target.checked }); $('#set-pin').onclick = setPin;
  $('#set-dog').onchange = async e => { await setP({ dog: e.target.value.trim() || DOG }); viewCrew(); };
  $('#gone').onclick = () => ask(`Delete ${prof(me).name} and everything they made? This can't be undone.`, 'Delete account', () => erase(me));
  $$('[data-reset]').forEach(b => b.onclick = e => { const id = e.target.dataset.reset; ask(`Reset ${prof(id).name}'s combo?`, 'Reset it', async () => { await Store.set('profiles/' + id, { ...(Store.get('profiles/' + id) || {}), pin: null }); toast('Combo cleared'); viewCrew(); }); });
  $('#bk').onclick = async () => saveFile('beat-school-backup.json', new Blob([await Store.backup()], { type: 'application/json' }));
  $('#rs').onchange = async e => { try { await Store.restore(await e.target.files[0].text()); toast('Backup loaded'); shell('crew'); } catch (x) { toast('That file isn\'t a Beat School backup.'); } };
  refresh = viewCrew;
}
async function saveFile(filename, data) {
  if (window.claude && claude.use) {
    const d = await claude.use('downloads').catch(() => null); if (!d) return toast('Saving files isn\'t available in this view.');
    try { await d.save({ filename, data }); } catch (e) { if (!e || e.code !== 'declined') toast('That file wasn\'t saved.'); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
async function boot() {
  setLook(LS.get('bs-clay') || 'light');
  await Store.boot(); renderLogin(); Store.connect();
  tab = LS.get('bs-tab') || 'learn';
  const start = d => { if (d && d.drafts) Object.assign(drafts, d.drafts); const who = LS.get('bs-me'); if (crew().some(c => c.id === who)) { me = who; shell(tab); if (d && d.lesson) startLesson(d.lesson, d.step); } };
  const hot = window.claude && claude.hot;
  if (hot) { hot.snapshot && hot.snapshot(() => ({ drafts, lesson: typeof L !== 'undefined' && L ? L.l.id : null, step: typeof L !== 'undefined' && L ? L.i : 0 })); hot.ready ? hot.ready(start) : start(hot.data || {}); } else start({});
}
