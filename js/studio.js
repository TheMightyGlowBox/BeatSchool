/* Step grid, Pad lab and Crate (recording) */
const NAMES = { kick: 'Kick', snare: 'Snare', hat: 'Hat', ohat: 'Open hat', rim: 'Rim', clap: 'Clap', shaker: 'Shaker', s1: 'Sample 1', s2: 'Sample 2', s3: 'Sample 3', s4: 'Sample 4', bass: 'Bass', keys: 'Keys', lead: 'Melody' };
const TONAL = { bass: 1, keys: 1, lead: 1 };
const cellCls = v => !v ? '' : typeof v === 'string' ? 'm' : v < 1 ? 'o' : 'x';
/* o: {tracks, data, off, brush(track), onPick(track), onEdit()} */
function drawGrid(el, o) {
  const off = o.off || 0;
  el.innerHTML = `<div class="scroll"><div class="grid"><div class="gr head"><span></span>${Array.from({ length: 16 }, (_, i) => `<div>${i % 4 ? '' : i / 4 + 1}</div>`).join('')}</div>${o.tracks.map(t => `<div class="gr" data-t="${t}">${o.onPick ? `<button class="lab" data-pick="${t}">${NAMES[t]}</button>` : `<span>${NAMES[t]}</span>`}${Array.from({ length: 16 }, (_, i) => { const v = o.data[t][i + off]; return `<button class="c ${(i >> 2) % 2 ? '' : 'b'} ${cellCls(v)}" data-i="${i + off}" aria-label="${NAMES[t]} step ${i + 1}">${typeof v === 'string' ? esc(v) : ''}</button>`; }).join('')}</div>`).join('')}</div></div>`;
  el.onclick = e => {
    const p = e.target.closest('[data-pick]'); if (p) return o.onPick(p.dataset.pick);
    const c = e.target.closest('.c'); if (!c) return; const t = c.parentNode.dataset.t, i = +c.dataset.i, v = o.data[t][i];
    if (o.before) o.before();
    const n = TONAL[t] ? (v === o.brush(t) ? 0 : o.brush(t)) : !v ? 1 : v === 1 && !/^s\d/.test(t) ? .35 : 0;
    o.data[t][i] = n; c.className = `c ${((i % 16) >> 2) % 2 ? '' : 'b'} ${cellCls(n)}`; c.textContent = typeof n === 'string' ? n : '';
    if (n && !AE.playing) AE.hit(t, n, 0, o.slots && o.slots());
    if (o.onEdit) o.onEdit();
  };
}
const lightStep = (el, i) => { $$('.c.now', el).forEach(c => c.classList.remove('now')); if (i >= 0) $$(`.c[data-i="${i}"]`, el).forEach(c => c.classList.add('now')); };

/* Pad lab */
const ROWS = ['lead', 'keys', 'bass', 's4', 's3', 's2', 's1', 'shaker', 'clap', 'rim', 'ohat', 'hat', 'snare', 'kick'];
const SCALE = { bass: ['C1', 'Eb1', 'F1', 'G1', 'Bb1', 'C2', 'Eb2', 'F2', 'G2', 'Bb2', 'C3', 'Eb3', 'F3', 'G3', 'Bb3', 'C4'], lead: ['C3', 'Eb3', 'F3', 'G3', 'Bb3', 'C4', 'Eb4', 'F4', 'G4', 'Bb4', 'C5', 'Eb5', 'F5', 'G5', 'Bb5', 'C6'], keys: ['Cm7', 'Fm7', 'Gm7', 'Bb7', 'Ebmaj7', 'Abmaj7', 'Bbm7', 'G7', 'Cm9', 'Fm9', 'Gm9', 'Dbmaj7', 'Ebmaj9', 'Abmaj9', 'Dm7', 'Bb'] };
const DRUMPADS = ['kick', 'snare', 'hat', 'ohat', 'rim', 'clap', 'shaker', 'kick', 's1', 's2', 's3', 's4', 'snare', 'hat', 'clap', 'ohat'];
const blank = () => ({ name: '', bpm: 90, swing: 58, kit: 'dusty', bars: 2, slots: {}, tracks: Object.fromEntries(ROWS.map(r => [r, Array(32).fill(0)])) });
const START = { ...blank(), tracks: { ...blank().tracks } };
['kick', 'snare', 'hat'].forEach(k => { const a = AE.parse({ [k]: BOOM[k] })[k]; START.tracks[k] = [...a, ...a]; });
let lab = null, labUndo = [], labRedo = [], labMode = 'drums', labBar = 0, labRec = false, brush = { bass: 'C2', lead: 'G4', keys: 'Cm7' }, pos = null;
const bufs = new Map();
const clone = o => JSON.parse(JSON.stringify(o));
async function bufOf(s) { if (!bufs.has(s.id)) bufs.set(s.id, AE.fromInt16(await Store.loadAudio(s.id, s.n))); return { buf: bufs.get(s.id), start: s.start, end: s.end }; }
let slotBuf = {};
async function loadSlots() { slotBuf = {}; for (const k in lab.slots) { const s = Store.get('samples/' + lab.slots[k]); if (s) try { slotBuf[k] = await bufOf({ ...s, id: lab.slots[k] }); } catch (e) { toast(`"${s.name}" isn't on this device yet.`); } } }
const keepLab = () => LS.set('bs-lab-' + me, JSON.stringify(lab));
const mark = () => { labUndo.push(clone(lab)); if (labUndo.length > 60) labUndo.shift(); labRedo = []; };
const labState = () => ({ bpm: lab.bpm, swing: lab.swing, len: lab.bars * 16, tracks: lab.tracks, slots: slotBuf });
function viewLab() {
  if (!lab || lab.who !== me) { let d; try { d = JSON.parse(LS.get('bs-lab-' + me)); } catch (e) {} lab = d && d.tracks ? d : clone(START); lab.who = me; labUndo = []; labRedo = []; }
  AE.setKit(lab.kit); refresh = () => {};
  const beats = Store.list('beats').sort((a, b) => b.at - a.at), smp = Store.list('samples').sort((a, b) => b.at - a.at);
  $('#view').innerHTML = `<section class="band"><div class="in stack">
    <div class="row" style="justify-content:space-between"><h1>Pad lab</h1><div class="row"><button class="btn teal" id="lab-play">Play</button><button class="btn dim" id="lab-rec" aria-pressed="false">Record pads</button><button class="btn mini dim" id="lab-undo">Undo</button><button class="btn mini dim" id="lab-redo">Redo</button><button class="btn mini dim" id="lab-clear">Clear</button></div></div>
    <div class="lab"><div class="side"><div class="chips" id="lab-modes">${['drums', 'bass', 'keys', 'lead'].map(m => `<button class="chip" data-mode="${m}" aria-pressed="${m === labMode}">${m === 'drums' ? 'Drums' : NAMES[m]}</button>`).join('')}</div><div class="pads slab" id="lab-pads"></div></div>
    <div class="side"><div class="two"><label class="lbl"><span>Tempo: <b id="bpm-v">${lab.bpm}</b> BPM</span><input type="range" id="lab-bpm" min="60" max="150" value="${lab.bpm}"></label><label class="lbl"><span>Swing: <b id="sw-v">${lab.swing}</b>%</span><input type="range" id="lab-swing" min="50" max="72" value="${lab.swing}"></label></div>
      <div class="two"><label class="lbl">Drum kit<select id="lab-kit">${Object.entries(AE.KITS).map(([k, v]) => `<option value="${k}" ${k === lab.kit ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label><label class="lbl">Length<select id="lab-bars"><option value="1" ${lab.bars === 1 ? 'selected' : ''}>1 bar</option><option value="2" ${lab.bars === 2 ? 'selected' : ''}>2 bars</option></select></label></div>
      <details ${smp.length ? 'open' : ''}><summary>My samples on pads 9 to 12</summary><div class="two">${['s1', 's2', 's3', 's4'].map(k => `<label class="lbl">${NAMES[k]}<select data-slot="${k}"><option value="">Empty</option>${smp.map(s => `<option value="${esc(s.id)}" ${lab.slots[k] === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>`).join('')}</div>${smp.length ? '' : '<p class="small">Record something in the Crate and it shows up here.</p>'}</details>
      <div class="row"><input type="text" id="lab-name" class="grow" placeholder="Name this beat" aria-label="Beat name" maxlength="40" value="${esc(lab.name)}"><button class="btn mini" id="lab-save">Save beat</button></div></div>
    <div style="grid-column:1/-1"><div class="chips" id="lab-bar"></div><div id="lab-grid"></div><p class="small">Tap a drum box once for a hit, twice for a quiet hit, three times to clear. For bass, keys and melody, tap a row name, pick a note on the pads, then paint it in.</p></div></div>
    <h2>Saved beats</h2><div>${beats.map(b => `<div class="smp"><button class="round" data-load="${esc(b.id)}" aria-label="Open ${esc(b.name)}">${I.play}</button><div><b>${esc(b.name)}</b><p class="small">${esc(prof(b.by).name)}, ${b.d.bpm} BPM, ${when(b.at)}</p></div>${b.by === me ? `<button class="btn mini dim" data-kill="${esc(b.id)}">Delete</button>` : ''}</div>`).join('') || '<p>Nothing saved yet. Name a beat and press Save.</p>'}</div></div></section>`;
  loadSlots(); labPads(); labGrid(); labWire();
}
function labPads() {
  const n = i => labMode === 'drums' ? NAMES[DRUMPADS[i]] : SCALE[labMode][i];
  $('#lab-pads').innerHTML = padOrder.map(i => `<button class="pad ${labMode !== 'drums' && brush[labMode] === SCALE[labMode][i] ? 'next' : ''}" style="animation:none" data-p="${i}"><span class="n">${i + 1}</span><span>${n(i)}</span></button>`).join('');
}
function labGrid() {
  $('#lab-bar').innerHTML = lab.bars === 2 ? [0, 1].map(b => `<button class="chip" data-bar="${b}" aria-pressed="${b === labBar}">Bar ${b + 1}</button>`).join('') + '<button class="chip" data-copybar>Copy bar 1 to bar 2</button>' : '';
  if (lab.bars === 1) labBar = 0;
  drawGrid($('#lab-grid'), { tracks: ROWS, data: lab.tracks, off: labBar * 16, brush: t => brush[t], slots: () => slotBuf, before: mark, onEdit: keepLab, onPick: t => labSet(TONAL[t] ? t : 'drums') });
}
function labSet(m) { labMode = m; $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); labPads(); }
function labHit(i, b) {
  AE.init(); const t = labMode === 'drums' ? DRUMPADS[i] : labMode, v = labMode === 'drums' ? 1 : SCALE[labMode][i];
  AE.hit(t, v, 0, slotBuf); if (labMode !== 'drums') { brush[labMode] = v; $$('#lab-pads .pad').forEach(x => x.classList.toggle('next', x === b)); }
  b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 110);
  if (labRec && AE.playing && pos) { const len = lab.bars * 16, s = 60 / lab.bpm / 4, k = ((pos.step + Math.round((AE.ctx.currentTime - pos.t - (AE.ctx.outputLatency || .02)) / s)) % len + len) % len; mark(); lab.tracks[t][k] = v; keepLab(); labGrid(); }
}
function labWire() {
  const v = $('#view'), stopUI = () => { const b = $('#lab-play'); if (b) { b.textContent = 'Play'; lightStep($('#lab-grid'), -1); } pos = null; };
  const start = () => { AE.setKit(lab.kit); AE.play(labState, (s, q) => { pos = q; lightStep($('#lab-grid'), s); }, { onStop: stopUI }); $('#lab-play').textContent = 'Stop'; };
  $('#lab-play').onclick = () => AE.playing ? AE.stop() : start();
  $('#lab-rec').onclick = e => { labRec = !labRec; e.target.classList.toggle('live', labRec); e.target.setAttribute('aria-pressed', labRec); e.target.textContent = labRec ? 'Recording pads' : 'Record pads'; if (labRec && !AE.playing) start(); };
  labRec = false;
  $('#lab-pads').onpointerdown = e => { const b = e.target.closest('[data-p]'); if (b) { e.preventDefault(); labHit(+b.dataset.p, b); } };
  $('#lab-pads').onclick = e => { const b = e.target.closest('[data-p]'); if (b && e.detail === 0) labHit(+b.dataset.p, b); };
  const step = (from, to) => { if (!from.length) return toast('Nothing more there'); to.push(clone(lab)); lab = from.pop(); keepLab(); const play = AE.playing; AE.stop(); viewLab(); if (play) $('#lab-play').click(); };
  $('#lab-undo').onclick = () => step(labUndo, labRedo); $('#lab-redo').onclick = () => step(labRedo, labUndo);
  $('#lab-clear').onclick = () => { mark(); lab.tracks = blank().tracks; keepLab(); labGrid(); toast('Cleared. Undo brings it back.'); };
  $('#lab-bpm').oninput = e => { lab.bpm = +e.target.value; $('#bpm-v').textContent = lab.bpm; keepLab(); }; $('#lab-swing').oninput = e => { lab.swing = +e.target.value; $('#sw-v').textContent = lab.swing; keepLab(); };
  $('#lab-kit').onchange = e => { lab.kit = e.target.value; AE.setKit(lab.kit); keepLab(); }; $('#lab-bars').onchange = e => { lab.bars = +e.target.value; keepLab(); labGrid(); };
  $('#lab-name').oninput = e => { lab.name = e.target.value; keepLab(); };
  $$('[data-slot]').forEach(s => s.onchange = async () => { if (s.value) lab.slots[s.dataset.slot] = s.value; else delete lab.slots[s.dataset.slot]; keepLab(); await loadSlots(); if (slotBuf[s.dataset.slot]) AE.hit(s.dataset.slot, 1, 0, slotBuf); });
  $('#lab-save').onclick = async () => { const name = lab.name.trim() || 'Untitled beat', first = !Store.list('beats').some(b => b.by === me), d = clone(lab); delete d.who; await Store.set('beats/' + newId(), { by: me, name, at: Date.now(), d }); await earn(5, first ? 5 : 2, 'beat-' + day()); toast('Beat saved. +5 XP'); AE.stop(); viewLab(); };
  v.onclick = e => {
    const m = e.target.closest('[data-mode]'), b = e.target.closest('[data-bar]'), l = e.target.closest('[data-load]'), k = e.target.closest('[data-kill]');
    if (m) labSet(m.dataset.mode); if (b) { labBar = +b.dataset.bar; labGrid(); }
    if (e.target.closest('[data-copybar]')) { mark(); for (const t in lab.tracks) for (let i = 0; i < 16; i++) lab.tracks[t][16 + i] = lab.tracks[t][i]; labBar = 1; keepLab(); labGrid(); }
    if (l) { mark(); const x = Store.get('beats/' + l.dataset.load); lab = { ...blank(), ...clone(x.d), who: me }; keepLab(); AE.stop(); viewLab(); loadSlots().then(() => $('#lab-play') && !AE.playing && $('#lab-play').click()); scrollTo(0, 0); }
    if (k) ask('Delete this beat for good?', 'Delete', async () => { await Store.del('beats/' + k.dataset.kill); viewLab(); });
  };
}

/* Crate: record, upload, trim, note */
let mic = null;
function leaveStudio() { if (mic) mic.cancel(); }
function drawWave(cv, buf, a = 0, b = buf.duration, color = '#F8994F') {
  const r = devicePixelRatio || 1, w = cv.width = cv.clientWidth * r, h = cv.height = cv.clientHeight * r, g = cv.getContext('2d'), d = buf.getChannelData(0), st = Math.max(1, Math.floor(d.length / w * 3)), hop = Math.max(1, st >> 5);
  let top = .05; for (let i = 0; i < d.length; i += 40) top = Math.max(top, Math.abs(d[i]));
  for (let x = 0; x < w; x += 3) { const o = Math.floor(x / w * d.length); let m = 0; for (let i = 0; i < st; i += hop) m = Math.max(m, Math.abs(d[o + i] || 0)); const t = x / w * buf.duration, y = Math.max(2, m / top * h * .9); g.fillStyle = t >= a && t <= b ? color : 'rgba(150,140,185,.35)'; g.fillRect(x, (h - y) / 2, 2, y); }
}
async function addSample(buf, name, src) {
  const id = newId(), n = await Store.saveAudio(id, AE.toInt16(buf)); bufs.set(id, buf);
  await Store.set('samples/' + id, { by: me, name, src, at: Date.now(), n, dur: buf.duration, start: 0, end: buf.duration });
  const k = 'smp-' + day(); await earn(5, prog(me).bones[k] ? 0 : 3, k); return id;
}
function recorderHTML(small) {
  return `<div class="rec"><button class="big" data-rec>Record</button><div class="stack" style="gap:12px">${small ? '' : '<div><h2>Catch a sound</h2><p>Up to 30 seconds, from the microphone or anything you plug in.</p></div>'}<div class="meter" role="meter" aria-label="Input level"><i></i></div><div class="row"><select data-dev aria-label="Input" class="grow"><option value="">Default microphone</option></select><label class="btn mini dim" style="display:inline-flex;align-items:center;cursor:pointer">Upload audio<input type="file" data-up accept="audio/*,.wav,.mp3,.m4a,.aif,.aiff,.mp4" hidden></label></div><p data-msg role="status">Ready.</p></div></div>`;
}
function wireRecorder(root, onDone) {
  const btn = $('[data-rec]', root), msg = $('[data-msg]', root), bar = $('.meter i', root), dev = $('[data-dev]', root);
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };
  const devices = async () => { try { const l = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.label); if (l.length) { const v = dev.value; dev.innerHTML = '<option value="">Default input</option>' + l.map(d => `<option value="${esc(d.deviceId)}">${esc(d.label)}</option>`).join(''); dev.value = v; if (dev.selectedIndex < 0) dev.value = ''; } } catch (e) {} };
  devices();
  const finish = async (arr, name, src) => { msg.textContent = 'Developing…'; try { const { buf, cut } = await AE.decode(arr); const id = await addSample(buf, name, src); msg.textContent = cut ? 'Saved the first 30 seconds.' : 'Saved to the Crate.'; onDone(id); } catch (e) { msg.textContent = 'That audio couldn\'t be read. Try a WAV, MP3 or M4A file.'; } };
  btn.onclick = async () => {
    if (mic) return mic.stop();
    AE.stop(); AE.stopSamples(); AE.init();
    if (!navigator.mediaDevices || !window.MediaRecorder) { msg.textContent = 'This browser can\'t record here. Use Upload audio, or open the page in Safari.'; return; }
    msg.textContent = 'Asking for the microphone…'; session('play-and-record');
    let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...(dev.value ? { deviceId: { exact: dev.value } } : {}) } }); }
    catch (e) { session('playback'); msg.textContent = e.name === 'NotFoundError' ? 'No microphone found. Plug one in or upload a file.' : 'The microphone is blocked here. In the Claude app, open this page in Safari or Chrome instead, or use Upload audio.'; return; }
    if (!btn.isConnected) { st.getTracks().forEach(t => t.stop()); session('playback'); return; }
    devices();
    const mr = new MediaRecorder(st), chunks = [], src = AE.ctx.createMediaStreamSource(st), an = AE.ctx.createAnalyser(), d = new Float32Array(1024); an.fftSize = 1024; src.connect(an);
    const t0 = performance.now(); let raf, dead = false, loud = false;
    const clean = () => { cancelAnimationFrame(raf); src.disconnect(); st.getTracks().forEach(t => t.stop()); mic = null; session('playback'); btn.textContent = 'Record'; btn.classList.remove('live'); bar.style.width = 0; };
    mic = { stop: () => mr.state !== 'inactive' && mr.stop(), cancel: () => { dead = true; mic.stop(); } };
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = async () => { clean(); if (dead) return; const label = dev.selectedOptions[0]; finish(await new Blob(chunks, { type: mr.mimeType }).arrayBuffer(), 'Sound ' + (Store.list('samples').length + 1), label && dev.value ? label.textContent : 'Microphone'); };
    const tick = () => { an.getFloatTimeDomainData(d); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m > .98) loud = true; bar.style.width = Math.min(100, m * 100) + '%'; bar.classList.toggle('hot', m > .85); const s = (performance.now() - t0) / 1000; msg.textContent = `Recording ${s.toFixed(1)} of 30 seconds.${loud ? ' Too loud! Back up a little.' : ''}`; if (s >= 30) return mic.stop(); raf = requestAnimationFrame(tick); };
    mr.start(); btn.textContent = 'Stop'; btn.classList.add('live'); tick();
  };
  $('[data-up]', root).onchange = async e => { const f = e.target.files[0]; if (!f) return; AE.init(); await finish(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '').slice(0, 40), 'Upload'); e.target.value = ''; };
}
function viewCrate() {
  const all = Store.list('samples').sort((a, b) => b.at - a.at);
  $('#view').innerHTML = `<section class="band"><div class="in stack"><h1>The Crate</h1>${recorderHTML()}
    <details><summary>How to plug in the MPC</summary><div class="stack"><p><b>USB-C (best):</b> connect the MPC Sample to the iPad or computer with a USB-C cable, then pick it in the input list above. If it isn't listed, press Record once to allow the microphone and look again.</p><p><b>Audio cable:</b> run AUDIO OUT or PHONES on the MPC into an audio interface or a mic-input adapter, then pick that input. Start with MAIN VOLUME low and bring it up until the meter is about three quarters full.</p><p><b>From the Crate to the MPC:</b> open a sample, save the WAV, and copy it to the MPC's microSD card: [SHIFT + PAD 16], SD Card Access.</p></div></details>
    <h2>${all.length ? `${all.length} sound${all.length === 1 ? '' : 's'}` : 'Your crate is empty'}</h2><div id="smps">${all.map(s => `<div class="smp"><button class="round" data-ps="${esc(s.id)}" aria-label="Play ${esc(s.name)}">${I.play}</button><div><b>${esc(s.name)}</b><p class="small">${esc(prof(s.by).name)}, ${(s.end - s.start).toFixed(1)} s, ${Store.list('notes').filter(n => n.where === 'sample-' + s.id).length} notes</p></div><button class="btn mini dim" data-ed="${esc(s.id)}">Open</button></div>`).join('') || '<p>Record a clap, a door or the dog. Your first sound earns 5 XP.</p>'}</div></div></section>`;
  wireRecorder($('#view'), id => { viewCrate(); editSample(id); });
  $('#smps').onclick = async e => { const p = e.target.closest('[data-ps]'), d = e.target.closest('[data-ed]'); if (d) editSample(d.dataset.ed); if (p) { AE.init(); AE.stopSamples(); try { AE.sample(await bufOf({ ...Store.get('samples/' + p.dataset.ps), id: p.dataset.ps }), 0); } catch (x) { toast('That sound hasn\'t reached this device yet.'); } } };
  refresh = () => { if (!mic) viewCrate(); };
}
async function editSample(id) {
  let s = Store.get('samples/' + id), b; try { b = (await bufOf({ ...s, id })).buf; } catch (e) { return toast('That sound hasn\'t reached this device yet.'); }
  const own = s.by === me, c = sheet(`<label class="lbl" style="padding-right:46px">Name<input type="text" id="s-name" maxlength="40" value="${esc(s.name)}" ${own ? '' : 'readonly'}></label><canvas class="wave"></canvas>
    ${own ? `<div class="two"><label class="lbl">Start<input type="range" id="s-a" min="0" max="1000" value="${s.start / b.duration * 1000}"></label><label class="lbl">End<input type="range" id="s-b" min="0" max="1000" value="${s.end / b.duration * 1000}"></label></div>` : ''}
    <div class="row"><button class="btn mini" id="s-play">Play</button><button class="btn mini teal" id="s-loop">Loop</button><button class="btn mini dim" id="s-low">Play low</button><button class="btn mini dim" id="s-lab">Send to Pad lab</button><button class="btn mini dim" id="s-wav">Save WAV</button>${own ? '<button class="btn mini dim" id="s-del">Delete</button>' : ''}</div><h3>Notes</h3>${notesBox('sample-' + id, 'What is it? Where did you find it?')}`);
  const cv = $('canvas', c), cur = () => ({ buf: b, start: s.start, end: s.end }), put = x => { s = { ...s, ...x }; return Store.set('samples/' + id, s); };
  let looping = null; const quiet = () => { AE.stopSamples(); looping = null; $('#s-loop', c).textContent = 'Loop'; };
  const paint = () => drawWave(cv, b, s.start, s.end); paint();
  $('#s-play', c).onclick = () => { quiet(); AE.sample(cur(), 0); }; $('#s-low', c).onclick = () => { quiet(); AE.sample(cur(), 0, 1, { rate: .6 }); };
  $('#s-loop', c).onclick = e => { if (looping) return quiet(); quiet(); looping = AE.sample(cur(), 0, 1, { loop: true }); e.target.textContent = 'Stop loop'; };
  if (own) {
    $('#s-name', c).onchange = e => put({ name: e.target.value.trim() || 'Untitled' });
    const trim = () => { const A = $('#s-a', c), B = $('#s-b', c), gap = Math.max(5, 20 / b.duration); if (+B.value - A.value < gap) { if (document.activeElement === A) A.value = B.value - gap; else B.value = +A.value + gap; } s = { ...s, start: A.value / 1000 * b.duration, end: B.value / 1000 * b.duration }; paint(); if (looping) { looping.loopStart = s.start; looping.loopEnd = s.end; } };
    ['#s-a', '#s-b'].forEach(k => { $(k, c).oninput = trim; $(k, c).onchange = () => put({}); });
    $('#s-del', c).onclick = () => { quiet(); ask(`Delete "${s.name}" for good?`, 'Delete', async () => { await Store.dropAudio(id, s.n); await Store.del('samples/' + id); bufs.delete(id); go('crate'); }); };
  }
  $('#s-wav', c).onclick = () => saveFile((s.name.replace(/[^\w -]/g, '').trim() || 'sample') + '.wav', AE.wav(b, s.start, s.end));
  $('#s-lab', c).onclick = () => { closeSheet(); go('lab'); const k = ['s1', 's2', 's3', 's4'].find(x => !lab.slots[x]) || 's4'; lab.slots[k] = id; keepLab(); viewLab(); toast(`On ${NAMES[k]}, pad ${8 + +k[1]}`); };
  const ob = new MutationObserver(() => { if (!c.isConnected) { AE.stopSamples(); ob.disconnect(); } }); ob.observe($('#sheet'), { childList: true });
}
