/* Sound engine: every drum, bass and key sound is synthesised here with Web Audio.
   No recordings of anyone's music are used. */
const AE = (() => {
  let ctx, out, noiseBuf;
  const KITS = {
    dusty: { name: 'Dusty', kick: [150, 46, .34], snare: [185, 1700, .19], hat: [7000, .045], drive: 1 },
    jazz:  { name: 'Jazz club', kick: [110, 55, .22], snare: [230, 3200, .13], hat: [9000, .09], drive: .8 },
    robot: { name: 'Robot disco', kick: [210, 50, .28], snare: [160, 1300, .24], hat: [8200, .03], drive: 1.15 },
    dub:   { name: 'Dub shed', kick: [120, 38, .55], snare: [260, 2300, .3], hat: [6000, .06], drive: 1 }
  };
  let kit = KITS.dusty;

  function init() {
    if (ctx) { if (ctx.state !== 'running') ctx.resume(); return ctx; }
    // Lets sound play on iPad even when the mute switch is on, where supported
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.release.value = .12;
    out = ctx.createGain(); out.gain.value = .85;
    out.connect(comp).connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    ctx.resume();
    return ctx;
  }

  const env = (t, peak, dec, att = .001) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + att);
    g.gain.exponentialRampToValueAtTime(.0001, t + att + dec);
    g.connect(out); return g;
  };
  const osc = (type, f, t, dur, dest) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
    o.connect(dest); o.start(t); o.stop(t + dur + .05); return o;
  };
  const noise = (t, dur, type, f, q, dest) => {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    s.connect(fl).connect(dest); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  };

  const DRUMS = {
    kick(t, v) { const [a, b, d] = kit.kick, o = osc('sine', a, t, d, env(t, v * kit.drive, d)); o.frequency.exponentialRampToValueAtTime(b, t + .07); noise(t, .012, 'lowpass', 2500, 1, env(t, v * .25, .015)); },
    snare(t, v) { const [a, n, d] = kit.snare; osc('triangle', a, t, .1, env(t, v * .45, .1)); noise(t, d, 'bandpass', n, .6, env(t, v * .85, d)); },
    hat(t, v) { const [f, d] = kit.hat; noise(t, d, 'highpass', f, .8, env(t, v * .38, d)); },
    ohat(t, v) { noise(t, .28, 'highpass', kit.hat[0] - 500, .8, env(t, v * .34, .28)); },
    rim(t, v) { osc('square', 820, t, .03, env(t, v * .22, .03)); osc('triangle', 1650, t, .02, env(t, v * .3, .025)); },
    clap(t, v) { [0, .012, .026].forEach((x, i) => noise(t + x, i === 2 ? .15 : .012, 'bandpass', 1500, 1.1, env(t + x, v * .6, i === 2 ? .15 : .012))); },
    shaker(t, v) { noise(t, .06, 'bandpass', 5500, 1.4, env(t, v * .3, .06, .02)); }
  };

  const NOTE = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const midi = n => { const m = /^([A-G][b#]?)(\d)$/.exec(n); return m ? NOTE[m[1]] + 12 * (+m[2] + 1) : 60; };
  const hz = m => 440 * 2 ** ((m - 69) / 12);
  const QUAL = { m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], 7: [0, 4, 7, 10], m: [0, 3, 7], '': [0, 4, 7] };
  const notesOf = n => {
    if (/\d$/.test(n) && /^[A-G][b#]?\d$/.test(n) && n.slice(-1) !== '7') return [midi(n)];
    const m = /^([A-G][b#]?)(m7|m9|maj7|maj9|7|m|)$/.exec(n);
    if (!m) return [midi(n)];
    const root = NOTE[m[1]] + 48;
    return QUAL[m[2]].map(x => root + x + (root + x < 53 ? 12 : 0));
  };

  const TONES = {
    bass(t, v, n, len = .3) {
      const g = env(t, v * .7, len + .12, .006), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(260, t + .2); f.connect(g);
      const h = hz(midi(n)); osc('triangle', h, t, len + .15, f); osc('sine', h, t, len + .15, f);
    },
    keys(t, v, n, len = .7) {
      notesOf(n).forEach((m, i) => {
        const h = hz(m), T = t + i * .006;
        osc('sine', h, T, len + .5, env(T, v * .17, len + .5, .004));
        osc('sine', h * 2, T, len, env(T, v * .05, len, .004));
        osc('sine', h * 7, T, .08, env(T, v * .035, .08));
      });
    },
    lead(t, v, n, len = .28) {
      const g = env(t, v * .2, len + .2, .025), f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 2100; f.Q.value = 1; f.connect(g);
      const h = hz(midi(n)), a = osc('square', h, t, len + .25, f), b = osc('sawtooth', h * 1.004, t, len + .25, f);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = h * .006;
      l.connect(lg); lg.connect(a.frequency); lg.connect(b.frequency); l.start(t); l.stop(t + len + .3);
    }
  };

  // Recorded samples: {buf,start,end,loop,rate}
  const live = new Set();
  function sample(s, t, v = 1, opt = {}) {
    if (!s || !s.buf) return null;
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = s.buf; g.gain.value = v; n.playbackRate.value = opt.rate || 1;
    n.connect(g).connect(out);
    const a = s.start || 0, b = s.end || s.buf.duration;
    if (opt.loop) { n.loop = true; n.loopStart = a; n.loopEnd = b; n.start(t, a); }
    else n.start(t, a, Math.max(.02, b - a));
    live.add(n); n.onended = () => live.delete(n);
    return n;
  }
  const stopSamples = () => { live.forEach(n => { try { n.stop(); } catch (e) {} }); live.clear(); };

  function hit(track, val = 1, t, slots) {
    init(); t = Math.max(t || 0, ctx.currentTime);
    if (DRUMS[track]) return DRUMS[track](t, typeof val === 'number' ? val : 1);
    if (TONES[track]) return TONES[track](t, 1, val);
    if (slots && slots[track]) return sample(slots[track], t, .9);
  }

  /* Demo patterns are written as text: 'x...o...' for drums (o = quiet ghost hit),
     and space-separated notes or chords for bass, keys and lead ('C2 . . Eb2'). */
  function parse(p) {
    const r = {};
    for (const k in p) {
      if (typeof p[k] !== 'string') { r[k] = p[k]; continue; }
      r[k] = DRUMS[k] ? [...p[k].replace(/[\s|]/g, '')].map(c => c === 'x' ? 1 : c === 'o' ? .35 : 0)
                      : p[k].trim().split(/\s+/).map(c => c === '.' ? 0 : c);
    }
    return r;
  }

  let timer, raf, queue = [], cur;
  function stop() { clearInterval(timer); cancelAnimationFrame(raf); const c = cur; cur = null; queue = []; if (c && c.onStop) c.onStop(); }
  /* get() returns {bpm, swing, len, tracks, slots}; it is read on every step so edits are heard live. */
  function play(get, onStep, opt = {}) {
    stop(); init();
    const me = cur = { onStop: opt.onStop }; let step = opt.from || 0, next = ctx.currentTime + .08, loops = 0;
    me.t0 = next;
    const tick = () => {
      while (cur === me && next < ctx.currentTime + .12) {
        const p = get(), len = p.len || 16, s16 = 60 / p.bpm / 4, sw = ((p.swing || 50) / 50 - 1) * s16;
        const t = next + (step % 2 ? sw : 0);
        if (step >= 0) for (const k in p.tracks) { const v = p.tracks[k][step % p.tracks[k].length]; if (v) hit(k, v, t, p.slots); }
        else if (step % 4 === 0) DRUMS.rim(t, 1);
        if (opt.click && step >= 0 && step % 4 === 0) DRUMS.rim(t, .4);
        queue.push({ step, t, loop: loops });
        next += s16; step++;
        if (step >= len) { step = 0; loops++; if (opt.loops && loops >= opt.loops) { clearInterval(timer); setTimeout(() => cur === me && stop(), (next - ctx.currentTime) * 1000 + 60); return; } }
      }
    };
    tick(); timer = setInterval(tick, 25);
    const draw = () => { if (cur !== me) return; let q; while (queue.length && queue[0].t <= ctx.currentTime + .01) q = queue.shift(); if (q && onStep) onStep(q.step, q); raf = requestAnimationFrame(draw); };
    draw(); return me;
  }

  const DEMO = d => { const t = parse(d.t); return { bpm: d.bpm || 90, swing: d.swing || 50, len: d.len || Math.max(16, ...Object.values(t).map(a => a.length)), tracks: t }; };

  /* Turn any audio file or recording into small mono 32 kHz audio */
  const RATE = 32000;
  async function decode(arr, max = 30) {
    init();
    const b = await new Promise((y, n) => { const p = ctx.decodeAudioData(arr, y, n); if (p && p.catch) p.catch(n); });
    const dur = Math.min(b.duration, max), oc = new OfflineAudioContext(1, Math.max(1, Math.ceil(dur * RATE)), RATE), s = oc.createBufferSource();
    s.buffer = b; s.connect(oc.destination); s.start(0);
    return { buf: await oc.startRendering(), cut: b.duration > max };
  }
  function toInt16(buf) { const f = buf.getChannelData(0), o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) o[i] = Math.max(-1, Math.min(1, f[i])) * 32767; return o; }
  function fromInt16(a) { init(); const b = ctx.createBuffer(1, Math.max(1, a.length), RATE), f = b.getChannelData(0); for (let i = 0; i < a.length; i++) f[i] = a[i] / 32768; return b; }
  function wav(buf, a = 0, b = buf.duration) {
    const pcm = toInt16(buf).slice(Math.floor(a * buf.sampleRate), Math.ceil(b * buf.sampleRate)), v = new DataView(new ArrayBuffer(44 + pcm.length * 2));
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length * 2, true);
    pcm.forEach((x, i) => v.setInt16(44 + i * 2, x, true));
    return new Blob([v], { type: 'audio/wav' });
  }

  return { init, hit, play, stop, parse, DEMO, sample, stopSamples, decode, toInt16, fromInt16, wav, KITS, RATE,
    setKit: k => { kit = KITS[k] || KITS.dusty; }, get ctx() { return ctx; }, get playing() { return !!cur; },
    chime(ok) { init(); const t = ctx.currentTime; (ok ? ['C5', 'E5', 'G5'] : ['Eb4', 'C4']).forEach((n, i) => TONES.keys(t + i * .08, 1.1, n, .15)); } };
})();
