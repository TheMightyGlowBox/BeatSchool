/* Lesson player: one function per step kind */
let L = null;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function playDemo(d, el) { AE.setKit(d.kit || 'dusty'); const p = AE.DEMO(d); AE.play(() => p, el && el.step, { onStop: el && el.stop }); }
function startLesson(id, at = 0) {
  const l = LESSONS.find(x => x.id === id); if (!l || !l.steps) return;
  if (typeof leaveStudio === 'function') leaveStudio(); AE.stop(); L = { l, i: Math.min(at, l.steps.length - 1), wrong: 0 };
  const el = document.createElement('div'); el.className = 'play'; $$('.play').forEach(x => x.remove());
  el.innerHTML = `<header><button id="quit" aria-label="Leave lesson">×</button><div class="bar"><i></i></div></header><div class="stage"></div><div class="foot"><div class="in"><div class="say" role="status"></div><button class="btn" id="cta">Continue</button></div></div>`;
  app.append(el); document.body.style.overflow = 'hidden'; L.el = el;
  $('#quit', el).onclick = () => { if (L.i < 1) return endLesson(); ask('Leave this lesson? You\'ll start it again next time.', 'Leave', endLesson); };
  showStep();
}
function endLesson() { leaveStudio(); AE.stop(); if (L) L.el.remove(); L = null; document.body.style.overflow = ''; go(tab); }
const foot = (msg, cls = '') => { const f = $('.foot', L.el); f.className = 'foot ' + cls; $('.say', f).innerHTML = msg ? inl(msg) : ''; };
function cta(text, fn, on = true) { const b = $('#cta', L.el); b.textContent = text; b.disabled = !on; b.hidden = !text; b.onclick = fn; return b; }
const nextStep = () => { AE.stop(); L.i++; L.i < L.l.steps.length ? showStep() : finish(); };
function good(msg) { AE.stop(); AE.chime(true); foot(msg, 'good'); cta('Continue', nextStep); }
function bad(msg) { L.wrong++; AE.chime(false); foot(msg, 'bad'); }
function showStep() {
  const s = L.l.steps[L.i], st = $('.stage', L.el); $('.bar i', L.el).style.width = (L.i / L.l.steps.length * 100) + '%';
  foot(''); st.scrollTop = 0; st.innerHTML = `<div class="step"><div${s.t === 'say' ? '' : ' class="panel"'}></div></div>`; STEP[s.t](s, st.firstChild.firstChild);
}
const head = (h, p) => `<div class="stack" style="gap:8px"><h2>${inl(h)}</h2>${p ? `<div class="lead">${md(p)}</div>` : ''}</div>`;
const eq = n => `<div class="eq">${Array.from({ length: n || 16 }, (_, i) => `<i style="--h:${i % 4 ? 14 : 30}%"></i>`).join('')}</div>`;
const eqStep = el => ({ step: s => $$('.eq i', el).forEach((x, i) => x.classList.toggle('on', i === s % 16)), stop: () => $$('.eq i', el).forEach(x => x.classList.remove('on')) });

/* A clay sampler of our own: real MPC Sample button names, grouped by job (not a copy of the layout) */
const KEYS = [['Choose what the pads do', [['SAMPLE', 'INPUT CONFIG'], ['SEQ', 'STEP EDIT'], ['SAMPLE SELECT', 'SAVE SAMPLE'], ['PAD FX', 'FLEX BEAT'], ['KNOB FX', 'FX SELECT'], ['PAD BANK', '']]],
  ['Change how pads play', [['CHOP', 'NOTE ON'], ['LOOP', 'REVERSE'], ['MUTE', 'UNMUTE ALL'], ['16 LEVELS', 'TYPE'], ['NOTE REPEAT', 'TRIPLET'], ['ERASE', 'COPY']]],
  ['Record and play', [['SAMPLE RECORD', 'RECALL', 'r'], ['SEQ RECORD', 'RECALL', 'r'], ['TAP TEMPO', 'METRO'], ['PLAY', 'CONTINUE', 'g'], ['STOP', ''], ['SHIFT', '', 'sh'], ['-', 'UNDO'], ['+', 'REDO']]]];
const PADS2 = ['FULL LEVEL', 'HALF SEQ', 'DOUBLE SEQ', 'COUNT-IN', 'COMPRESSOR', 'HALF SPEED', 'DOUBLE SPEED', 'MIDI CONFIG', 'FADER', 'REC QUANTIZE', 'RESAMPLE', 'SONG', 'TRIM SAMPLE', 'TIME CORRECT', 'WARP', 'PROJECT'];
const machine = () => `<div class="mpc slab"><div class="dash"><div class="lcd" id="lcd">Tap a button. The pink words are its SHIFT job.</div><div class="knobs" aria-hidden="true">${'<img src="art/clay/m-knob.webp" alt="">'.repeat(3)}</div></div><div class="ks">${KEYS.map(([h, k]) => `<h4>${h}</h4>${k.map(b => `<button class="k ${b[2] || ''}" data-k="${b[0]}">${b[0]}${b[1] ? `<small>${b[1]}</small>` : ''}</button>`).join('')}`).join('')}</div><div class="mpads">${padOrder.map(i => `<button class="pd" data-k="PAD ${i + 1}">${i + 1}<small>${PADS2[i]}</small></button>`).join('')}</div></div>`;

/* The dog on a little clay stage */
const guide = n => `<div class="guide">${onStage(n)}</div>`;
const STEP = {
  say(s, el) {
    el.innerHTML = `<div class="talk">${guide(POSE[L.l.id] || 'face')}<div class="bub">${head(s.h, s.p)}${s.demo ? `<div style="width:100%;max-width:420px">${eq()}</div><button class="btn teal" id="demo">Hear it</button>` : ''}</div></div>`;
    if (s.demo) { const b = $('#demo', el), e = eqStep(el); b.onclick = () => AE.playing ? AE.stop() : (b.textContent = 'Stop', playDemo(s.demo, { step: e.step, stop: () => { e.stop(); b.textContent = 'Hear it again'; } })); }
    cta('Continue', nextStep);
  },
  find(s, el) {
    el.innerHTML = head(s.q) + machine(); cta('', null); let got = 0, miss = 0, done = false;
    el.onclick = e => {
      const b = e.target.closest('[data-k]'); if (!b || done) return; const k = b.dataset.k, lcd = $('#lcd', el), sm = $('small', b);
      if (/^PAD \d/.test(k)) hitPad(+k.slice(4) - 1); else AE.hit('rim');
      if (k === s.want[got]) { b.classList.add('on'); got++; lcd.textContent = got < s.want.length ? 'Holding ' + k + '. Now the second one.' : k; if (got === s.want.length) { done = true; good(s.done); } }
      else { lcd.textContent = k + (sm ? ` (with SHIFT: ${sm.textContent})` : ''); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); miss++; bad(miss > 1 ? 'Look for the glowing one.' : `That's ${k}. Have another look.`); if (miss > 1) $$('[data-k]', el).find(x => x.dataset.k === s.want[got]).classList.add('hint'); }
    };
  },
  quiz(s, el) {
    const o = shuffle(s.o); let pick = null;
    el.innerHTML = head(s.q) + `<div class="opts">${o.map((x, i) => `<button class="opt" data-o="${i}" aria-pressed="false">${esc(x)}</button>`).join('')}</div>`;
    const b = $$('.opt', el); cta('Check', null, false);
    el.onclick = e => { const x = e.target.closest('.opt'); if (!x || x.disabled) return; pick = +x.dataset.o; b.forEach(y => y.setAttribute('aria-pressed', y === x)); foot('');
      cta('Check', () => { if (o[pick] === s.o[0]) { b.forEach(y => { y.disabled = true; }); b[pick].classList.add('right'); good(s.why); } else { b[pick].classList.add('wrong'); b[pick].disabled = true; bad('Not that one. Try another.'); cta('Check', null, false); } }); };
  },
  ear(s, el) {
    let pick = null; el.innerHTML = head(s.q) + `<div class="ears">${s.a.map((_, i) => `<div class="ear" data-e="${i}">${eq()}<button class="btn teal" data-l="${i}">Play ${'AB'[i]}</button><button class="btn dim" data-s="${i}">Pick ${'AB'[i]}</button></div>`).join('')}</div>`;
    const c = $$('.ear', el), reset = () => $$('[data-l]', el).forEach((b, i) => { b.textContent = 'Play ' + 'AB'[i]; }); cta('Check', null, false); let done = false;
    el.onclick = e => {
      const l = e.target.closest('[data-l]'), p = e.target.closest('[data-s]');
      if (l) { const i = +l.dataset.l, on = l.textContent === 'Stop'; AE.stop(); if (!on) { const q = eqStep(c[i]); playDemo(s.a[i], { step: q.step, stop: () => { q.stop(); reset(); } }); l.textContent = 'Stop'; } }
      if (p && !done) { pick = +p.dataset.s; c.forEach((x, i) => { x.classList.toggle('sel', i === pick); x.classList.remove('wrong'); }); foot(''); cta('Check', () => { if (pick === s.right) { done = true; c[pick].classList.add('right'); good(s.why); } else { c[pick].classList.add('wrong'); bad('Listen to both one more time.'); cta('Check', null, false); } }); }
    };
  },
  order(s, el) {
    let o = shuffle(s.o); if (o.join() === s.o.join()) o.reverse(); let n = 0;
    el.innerHTML = head(s.q, 'Tap them in the right order.') + `<div class="opts">${o.map((x, i) => `<button class="opt" data-o="${i}">${esc(x)}</button>`).join('')}</div>`; cta('', null);
    el.onclick = e => { const b = e.target.closest('.opt'); if (!b || b.disabled) return; if (o[b.dataset.o] === s.o[n]) { n++; b.disabled = true; b.classList.remove('wrong'); b.classList.add('right'); b.insertAdjacentHTML('afterbegin', `<span class="num">${n}</span>`); AE.hit('lead', ['C4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5'][n - 1]); foot(''); if (n === o.length) good('That\'s the move. Say it once out loud and it\'ll stick.'); } else { b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 500); bad(n ? `What comes after "${s.o[n - 1]}"?` : 'What has to happen first?'); } };
  },
  tap(s, el) {
    const lanes = AE.parse(s.lanes), names = Object.keys(lanes), bed = s.bed ? AE.parse(s.bed) : {}, s16 = 60 / s.bpm / 4; let run = null, hits = [], passed = false, warm = 0;
    el.innerHTML = head(s.h, s.p) + `<div class="scroll"><div class="grid lane">${names.map(n => `<div class="gr" data-t="${n}"><span>${NAMES[n]}</span>${lanes[n].map((v, i) => `<div class="c ${(i >> 2) % 2 ? '' : 'b'} ${cellCls(v)}" data-i="${i}"></div>`).join('')}</div>`).join('')}</div></div><div class="count" id="cnt"></div><div class="taps slab">${[...names].reverse().map(n => `<button class="pad" data-n="${n}"><span class="n"> </span><span>${NAMES[n]}</span></button>`).join('')}</div><div class="row" style="justify-content:center"><button class="btn teal" id="hear">Hear it first</button><button class="btn dim" id="skip">Skip for now</button></div>`;
    const cnt = $('#cnt', el), light = i => lightStep(el, i), idle = t => { if (!passed) cta(t, () => go(-16)); };
    AE.setKit('dusty');
    const press = b => {
      const n = b.dataset.n; AE.hit(n); b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 90);
      if (run) hits.push([n, AE.ctx.currentTime - .01]); else if (!passed && ++warm === 3) foot('Good warm-up! Press the pink button when you want it to count.');
    };
    $('.taps', el).onpointerdown = e => { const b = e.target.closest('.pad'); if (b) { e.preventDefault(); press(b); } };
    el.tabIndex = -1; el.style.outline = 'none'; el.focus(); el.onkeydown = e => { if (e.repeat) return; const i = { f: 0, j: 1 }[e.key.toLowerCase()], b = $$('.taps .pad', el)[i]; if (b) { e.preventDefault(); press(b); } };
    /* Speakers and Bluetooth headphones play late by a fixed amount, so everyone's taps shift together.
       Try each possible delay and keep the one that fits best: steady playing passes, random tapping doesn't. */
    const score = r => {
      const want = []; for (let bar = 0; bar < 2; bar++) for (const n of names) lanes[n].forEach((v, i) => { if (v) want.push([n, r.t0 + (r.lead + bar * 16 + i) * s16]); });
      let top = { ok: -1, sc: 0 };
      for (let d = -.08; d <= .34; d += .01) {
        const used = new Set(); let ok = 0, off = 0;
        for (const [n, t] of want) { let best = -1, near = .12; hits.forEach((h, k) => { const x = Math.abs(h[1] - d - t); if (h[0] === n && !used.has(k) && x < near) { near = x; best = k; } }); if (best >= 0) { used.add(best); ok++; off += near; } }
        const extra = hits.filter((h, k) => !used.has(k) && h[1] - d > r.t0 + (r.lead - 2) * s16).length, sc = Math.max(0, (ok - extra * .4) / want.length);
        if (ok > top.ok || (ok === top.ok && off < top.off)) top = { ok, off, sc, all: want.length };
      }
      return top;
    };
    const over = r => {
      light(-1); if (run !== r || !el.isConnected) return; run = null;
      if (!r.lead && hits.length < 3) { cnt.textContent = ''; foot('Now you try. Press the pink button.'); return idle('I\'m ready'); }
      const { ok, sc, all } = score(r); cnt.textContent = sc < .6 && ok / all >= .6 ? '' : `${ok} of ${all}`;
      if (sc >= .6) { passed = true; $('#skip', el).hidden = true; good(sc > .95 ? 'Locked in. That was seriously tight.' : 'Nice pocket. That\'s a groove.'); }
      else { bad(!hits.length ? 'I didn\'t catch any taps. Tap the big pad when the light hits a mark.' : ok / all >= .6 ? 'Lots of extra taps in there. Only play when the light hits a mark.' : ok < all / 2 ? 'Listen first, then count out loud: 1, 2, 3, 4.' : 'So close. Relax your shoulders and go again.'); idle('Try again'); }
    };
    /* from -16: four clicks, then the student plays. from 0: listen, but tapping along counts too. */
    const go = from => {
      run = null; AE.stop(); hits = []; const lead = -from; cnt.textContent = '';
      foot(lead ? 'Wait for four clicks, then play it twice. On a keyboard: F and J.' : 'Listen. You can tap along, and it counts.');
      const r = AE.play(() => ({ bpm: s.bpm, tracks: lead ? bed : { ...bed, ...lanes } }), i => { if (i < 0) cnt.textContent = 5 + Math.floor(i / 4); else { if (run === r) cnt.textContent = ''; light(i); } }, { from, loops: 2, click: !!lead, onStop: () => over(r) });
      r.lead = lead; run = r; if (!passed) cta('Stop', () => { run = null; AE.stop(); cnt.textContent = ''; foot(''); idle('I\'m ready'); });
    };
    $('#hear', el).onclick = () => { if (!passed) go(0); else AE.play(() => ({ bpm: s.bpm, tracks: { ...bed, ...lanes } }), light, { loops: 2, onStop: () => light(-1) }); };
    $('#skip', el).onclick = () => { run = null; L.wrong++; nextStep(); };
    idle('I\'m ready');
  },
  build(s, el) {
    const data = {}, st = s.start ? AE.parse(s.start) : {}, bed = s.bed ? AE.parse(s.bed) : {}; s.tracks.forEach(t => { data[t] = [...(st[t] || Array(16).fill(0))]; });
    const br = {}; for (const t in s.notes || {}) br[t] = s.notes[t][0];
    el.innerHTML = head(s.h, s.p) + (s.notes ? s.tracks.filter(t => s.notes[t]).map(t => `<div class="row"><b>${NAMES[t]} note</b><div class="chips">${s.notes[t].map((n, i) => `<button class="chip" data-t="${t}" data-n="${n}" aria-pressed="${!i}">${n}</button>`).join('')}</div></div>`).join('') : '') + '<div id="g"></div><div class="row"><button class="btn teal" id="bp">Play my beat</button><button class="btn dim mini" id="br">Start over</button></div>';
    const g = $('#g', el), draw = () => drawGrid(g, { tracks: s.tracks, data, brush: t => br[t], onEdit: () => { if (!done) foot(''); } }); let done = false; draw(); AE.setKit(s.kit || 'dusty');
    $$('.chip', el).forEach(c => c.onclick = () => { br[c.dataset.t] = c.dataset.n; $$(`.chip[data-t="${c.dataset.t}"]`, el).forEach(x => x.setAttribute('aria-pressed', x === c)); AE.hit(c.dataset.t, c.dataset.n); });
    const bp = $('#bp', el); bp.onclick = () => AE.playing ? AE.stop() : (bp.textContent = 'Stop', AE.play(() => ({ bpm: s.bpm, swing: s.swing, tracks: { ...bed, ...data } }), i => lightStep(g, i), { onStop: () => { bp.textContent = 'Play my beat'; lightStep(g, -1); } }));
    $('#br', el).onclick = () => { s.tracks.forEach(t => { data[t].splice(0, 16, ...(st[t] || Array(16).fill(0))); }); draw(); };
    const check = () => {
      const on = t => data[t].map((v, i) => v ? i : -1).filter(i => i >= 0), full = t => data[t].filter(v => v === 1).length;
      for (const t in s.need || {}) for (const i of s.need[t]) if (!data[t][i] || (s.ghosts && data[t][i] !== 1)) { const c = $(`[data-t="${t}"] [data-i="${i}"]`, g); c.classList.add('bad'); setTimeout(() => c.classList.remove('bad'), 2500); return bad(`The ${NAMES[t].toLowerCase()} needs a ${s.ghosts ? 'full ' : ''}hit on step ${i + 1}. It's glowing.`); }
      if (s.exact) for (const t in s.need) { const x = on(t).find(i => !s.need[t].includes(i)); if (x != null) return bad(`There's an extra ${NAMES[t].toLowerCase()} on step ${x + 1}.`); }
      for (const t in s.min || {}) if (on(t).length < s.min[t]) return bad(`Add ${s.min[t] - on(t).length} more to the ${NAMES[t].toLowerCase()} row.`);
      for (const t in s.max || {}) if (on(t).length > s.max[t]) return bad('Great notes, but give them room. Take a few out.');
      for (const t in s.vary || {}) if (new Set(data[t].filter(Boolean)).size < s.vary[t]) return bad(`Use at least ${s.vary[t]} different notes.`);
      if (s.ghosts && data.snare.filter(v => v && v < 1).length < s.ghosts) return bad('Tap a snare box twice to make it a quiet ghost hit. You need two.');
      done = true; AE.chime(true); foot('That\'s yours. Keep playing with it, or take it to the Pad lab.', 'good'); cta('Continue', nextStep);
      const b = document.createElement('button'); b.className = 'btn dim mini'; b.textContent = 'Save to my beats'; b.onclick = async () => { b.disabled = true; const d = blank(); Object.assign(d, { bpm: s.bpm, swing: s.swing || 50, kit: s.kit || 'dusty', bars: 1 }); const src = { ...bed, ...data }; for (const t in src) d.tracks[t] = [...src[t], ...src[t]]; await Store.set('beats/' + newId(), { by: me, name: `${L.l.name}: ${s.h}`.slice(0, 40), at: Date.now(), d }); b.textContent = 'Saved'; }; bp.after(b);
      if (!AE.playing) bp.click();
    };
    cta('Check', check);
  },
  real(s, el) {
    L.real = true; el.innerHTML = `<div class="talk">${guide('thumbs')}<div class="bub">${head(s.h, 'Time to put the iPad down and pick up the MPC. Tick things off as you go.')}</div></div>${missionHTML(s, L.l.id)}<h3>Write it down</h3>${notesBox('lesson-' + L.l.id, 'What worked? What sounded weird?')}`;
    wireMission(el, L.l.id, () => { L.mission = true; }); foot('No MPC nearby? Finish now and the mission waits on your home screen.'); cta('Finish lesson', nextStep);
  }
};
const missionHTML = (s, id) => `<div class="opts">${s.list.map((x, i) => `<label class="check"><input type="checkbox" data-m="${i}" ${prog(me).done[id + '-real'] ? 'checked' : ''}><span>${inl(x)}</span></label>`).join('')}</div>${s.rec ? `<h3>${esc(s.rec)}</h3><div data-recbox>${recorderHTML(true)}</div>` : ''}`;
function wireMission(el, id, cb) {
  const b = $$('[data-m]', el); b.forEach(x => x.onchange = async () => { if (!b.every(y => y.checked) || prog(me).done[id + '-real']) return; await save(me, p => { p.done[id + '-real'] = 1; }); await earn(10, 5, id + '-real'); AE.chime(true); toast('Mission complete. +10 XP, +5 bones'); if (cb) cb(); });
  const r = $('[data-recbox]', el); if (r) wireRecorder(r, async i => { const s = Store.get('samples/' + i), l = LESSONS.find(x => x.id === id); await Store.set('samples/' + i, { ...s, name: `${l.name} take` }); toast('Saved to the Crate. +5 XP'); });
}
async function finish() {
  leaveStudio(); const { l, wrong } = L, stars = wrong === 0 ? 3 : wrong <= 2 ? 2 : 1, first = !prog(me).done[l.id], xp = first ? 20 + (stars === 3 ? 10 : 0) : 10, before = streak(prog(me).days), hadToday = prog(me).days[day()];
  await save(me, p => { p.done[l.id] = Math.max(p.done[l.id] || 0, stars); }); await earn(xp, stars === 3 ? 8 : 5, l.id);
  const now = streak(prog(me).days), nx = LESSONS[LESSONS.indexOf(l) + 1], el = L.el;
  $('.bar i', el).style.width = '100%'; $('.stage', el).innerHTML = `<div class="step"><div class="talk">${guide(stars > 1 ? DANCES[Math.random() * 3 | 0] : 'thumbs')}<div class="bub"><h1>${stars === 3 ? 'Flawless.' : stars === 2 ? 'Nice work.' : 'You got there.'}</h1><div class="stats"><span>${I.star.repeat(stars)}</span><span>+${xp} XP</span>${first ? `<span>${I.bone}+${stars === 3 ? 8 : 5}</span>` : ''}</div><p class="lead">${!hadToday || now > before ? `${now} day streak. ` : ''}${nx && nx.steps ? `Next time: ${esc(nx.name)}.` : 'That\'s the last lesson built so far. Ask for the next one on the home screen.'}</p></div></div></div>`;
  foot(''); cta('Done', endLesson); AE.setKit('dusty'); AE.play(() => ({ bpm: 92, swing: 60, tracks: AE.parse({ ...BOOM, clap: '....x.......x.x.', lead: 'C4 . Eb4 . G4 . . C5 . . Bb4 . G4 . C5 .' }) }), null, { loops: 1 });
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const c = document.createElement('div'); c.className = 'confetti'; c.innerHTML = Array.from({ length: 50 }, () => `<i style="left:${Math.random() * 100}%;background:${['#FFC93C', '#FF7A59', '#EF5DA8', '#35C6B0'][Math.random() * 4 | 0]};animation-delay:${Math.random() * .7}s"></i>`).join(''); el.append(c); setTimeout(() => c.remove(), 3400); }
}
