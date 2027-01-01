// All sound is made here: a small band that plays in 6/8, and glass.
import { cl, seeded } from './geom.js';
let ac, master, music, sfxBus, wet, filt, on = true, timer = 0, next = 0, step = 0, sec = 'title', level = 0, slow = 0, shatter = []; const vol = { volume: 1, music: 1, effects: 1 };
const f = m => 440 * Math.pow(2, (m - 69) / 12);
const CH = { dm: [50, 57, 62, 65], bb: [46, 58, 62, 65], gm: [43, 58, 62, 67], a7: [45, 57, 61, 67], fa: [41, 57, 60, 65], ca: [48, 55, 60, 64], fs: [42, 57, 60, 62], ed: [40, 58, 61, 67], em: [40, 55, 59, 64], am: [45, 57, 60, 64], b7: [47, 57, 63, 66], cj: [48, 55, 59, 64], gj: [43, 55, 59, 62], dj: [50, 57, 62, 66], fd: [42, 57, 60, 63], cm: [48, 55, 60, 63], fm: [41, 56, 60, 65], af: [44, 56, 60, 63], g7: [43, 55, 59, 65], ef: [39, 55, 58, 63], bf: [46, 58, 62, 65], nd: [38, 56, 60, 65], aj: [45, 57, 61, 64], bm: [47, 59, 62, 66], ej: [40, 56, 59, 64], cn: [48, 60, 64, 67] };
let BARS = ['dm', 'dm', 'bb', 'a7', 'gm', 'dm', 'ed', 'a7', 'fa', 'ca', 'gm', 'fs', 'gm', 'dm', 'a7', 'dm'];
let TUNE = [[69, 74, 77, 81, 0, 77], [76, 77, 76, 74, 0, 69], [70, 74, 77, 82, 0, 81], [79, 77, 76, 73, 0, 0], [74, 79, 82, 86, 0, 82], [81, 0, 77, 74, 0, 77], [76, 0, 79, 76, 73, 70], [69, 0, 0, 73, 76, 79], [81, 84, 81, 77, 0, 81], [79, 0, 76, 72, 0, 76], [74, 79, 82, 79, 0, 74], [78, 81, 84, 81, 0, 78], [79, 82, 86, 87, 86, 82], [81, 86, 89, 86, 0, 81], [85, 88, 91, 88, 85, 82], [86, 0, 0, 74, 0, 0]];
// Every lamp has its own piece. Autumn walks on tiptoe.
const SONGS = { lily: [BARS, TUNE], web: [['em', 'em', 'cj', 'b7', 'am', 'em', 'fd', 'b7', 'gj', 'dj', 'am', 'em', 'cj', 'am', 'b7', 'em'], [[71, 0, 76, 0, 79, 78], [76, 0, 0, 71, 0, 67], [72, 0, 76, 0, 79, 83], [81, 78, 75, 0, 71, 0], [72, 0, 76, 0, 81, 79], [79, 0, 78, 76, 0, 71], [72, 0, 75, 78, 0, 81], [83, 0, 81, 78, 75, 71], [74, 0, 79, 0, 83, 81], [81, 0, 78, 74, 0, 69], [72, 0, 76, 81, 0, 84], [83, 0, 79, 76, 0, 71], [84, 0, 83, 79, 0, 76], [81, 0, 79, 76, 0, 72], [75, 0, 78, 81, 83, 87], [88, 0, 0, 76, 0, 0]]],
  poppy: [['dj', 'gj', 'dj', 'aj', 'bm', 'gj', 'ej', 'aj', 'cn', 'gj', 'dj', 'aj', 'gj', 'dj', 'aj', 'dj'], [[74, 76, 78, 81, 0, 78], [79, 0, 83, 81, 79, 76], [78, 0, 74, 78, 81, 86], [85, 0, 81, 76, 0, 0], [78, 79, 81, 83, 0, 81], [79, 0, 74, 71, 74, 79], [80, 0, 83, 88, 0, 83], [85, 83, 81, 79, 76, 73], [76, 0, 79, 84, 0, 79], [83, 0, 79, 74, 0, 71], [74, 78, 81, 86, 0, 81], [85, 0, 81, 76, 79, 81], [83, 81, 79, 74, 79, 83], [81, 0, 78, 74, 0, 78], [76, 79, 81, 85, 88, 85], [86, 0, 0, 74, 0, 0]]],
  dawn: [['dm', 'gm', 'dm', 'a7', 'bb', 'gm', 'ed', 'a7', 'dm', 'bb', 'fa', 'ca', 'gm', 'ed', 'a7', 'dj'], [[74, 0, 74, 81, 0, 77], [79, 0, 82, 79, 0, 74], [77, 0, 74, 69, 0, 74], [73, 76, 79, 82, 0, 81], [82, 0, 81, 77, 0, 74], [79, 0, 77, 74, 0, 70], [76, 79, 82, 85, 0, 82], [81, 0, 79, 76, 73, 69], [86, 0, 81, 77, 0, 81], [82, 0, 77, 74, 0, 77], [84, 0, 81, 77, 81, 84], [88, 0, 84, 79, 0, 76], [86, 82, 79, 74, 79, 82], [85, 82, 79, 76, 79, 82], [81, 85, 88, 91, 88, 85], [86, 0, 0, 78, 81, 86]]],
  owl: [['cm', 'af', 'cm', 'g7', 'fm', 'cm', 'nd', 'g7', 'ef', 'bf', 'fm', 'cm', 'af', 'nd', 'g7', 'cm'], [[72, 0, 0, 79, 0, 75], [80, 0, 79, 75, 0, 0], [72, 0, 0, 79, 0, 84], [83, 0, 79, 74, 0, 0], [77, 0, 80, 84, 0, 80], [79, 0, 0, 75, 0, 72], [74, 0, 77, 80, 0, 77], [79, 0, 74, 71, 0, 0], [87, 0, 82, 79, 0, 82], [86, 0, 82, 77, 0, 0], [84, 0, 80, 77, 0, 80], [79, 0, 75, 72, 0, 75], [80, 0, 84, 87, 0, 84], [86, 0, 84, 80, 0, 77], [79, 0, 83, 86, 89, 86], [84, 0, 0, 72, 0, 0]]] };
let song = 'lily'; export const tune = k => { song = k; [BARS, TUNE] = SONGS[k]; };
const major = m => { const p = m % 12; return m + (p === 5 || p === 0 || p === 10 ? 1 : 0); };

// A breaking pane, worked out once: a crack, then a scatter of small bells.
function makeShatter(seed, size) {
  const sr = 44100, n = sr * (1.1 + size * .5) | 0, d = new Float32Array(n), r = seeded(seed), N = 34 + size * 26 | 0;
  for (let k = 0; k < N; k++) { const at = Math.pow(r(), 2.2) * (.35 + size * .45) * sr | 0, fr = 1900 + Math.pow(r(), 1.4) * 7200, dec = (.03 + r() * .16) * sr, a = (.05 + r() * .13) * (1 - at / n), w = 2 * Math.PI * fr / sr, w2 = w * (1.47 + r() * .3); for (let i = at; i < Math.min(n, at + dec * 6 | 0); i++) { const e = Math.exp(-(i - at) / dec); d[i] += (Math.sin(w * i) + .5 * Math.sin(w2 * i) * e) * e * a; } }
  let lp = 0; for (let i = 0; i < sr * .12; i++) { const x = r() * 2 - 1; lp += (x - lp) * .35; d[i] += (x - lp) * Math.exp(-i / (sr * .014)) * .55; }
  let pk = 0; for (const v of d) pk = Math.max(pk, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= .8 / pk; return d;
}
const cooked = [];
export const prepare = () => { for (let i = 0; i < 5; i++) cooked.push(makeShatter(101 + i * 37, i / 4)); };

export function start(ctx) {
  if (ac && !ctx) { ac.resume?.(); return; }
  try { ac = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  if (!cooked.length) prepare();
  master = ac.createGain(); master.gain.value = on ? .85 * vol.volume : 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = .004; c.release.value = .16; master.connect(c); c.connect(ac.destination);
  music = ac.createGain(); music.gain.value = .5 * vol.music; filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 16000; filt.Q.value = .4; music.connect(filt); filt.connect(master); sfxBus = ac.createGain(); sfxBus.gain.value = .75 * vol.effects; sfxBus.connect(master);
  const L = ac.sampleRate * 2.4 | 0, ir = ac.createBuffer(2, L, ac.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch), r = seeded(9 + ch * 5); let lp = 0; for (let i = 0; i < L; i++) { const e = Math.pow(1 - i / L, 3.2); lp += ((r() * 2 - 1) - lp) * (.25 + .5 * e); d[i] = lp * e * .5; } } wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .5; wet.connect(wg); wg.connect(master);
  shatter = cooked.map(d => { const b = ac.createBuffer(1, d.length, 44100); b.copyToChannel(d, 0); return b; }); noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0), r = seeded(3); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  next = ac.currentTime + .1; if (!ctx) timer = setInterval(pump, 30);
}
let noise;
const env = (t, a, d, v, out, send = 0) => { const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0003, t + a + d); g.connect(out); if (send) { const s = ac.createGain(); s.gain.value = send; g.connect(s); s.connect(wet); } return g; };
const osc = (type, fr, t, d, to, bend) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + d); o.connect(to); o.start(t); o.stop(t + d + .05); };
const hiss = (t, d, f0, f1, v, q, out = sfxBus, send = 0, type = 'bandpass') => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(b); b.connect(env(t, .003, d, v, out, send)); s.start(t, Math.random() * .8); s.stop(t + d + .1); };
// the band
const pizz = (t, m, v) => { const g = env(t, .003, .22, v, music, .22), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.setValueAtTime(f(m) * 7, t); l.frequency.exponentialRampToValueAtTime(f(m) * 1.6, t + .16); l.connect(g); osc('sawtooth', f(m), t, .26, l); osc('triangle', f(m) * 1.003, t, .26, l); };
const bass = (t, m, v) => { const g = env(t, .004, .34, v, music, .08), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 520; l.connect(g); osc('sawtooth', f(m), t, .4, l); osc('sine', f(m), t, .4, g); };
const bell = (t, m, v, d = .9, out = music, send = .5) => { osc('sine', f(m), t, d, env(t, .002, d, v, out, send)); osc('sine', f(m) * 4.02, t, d * .3, env(t, .001, d * .28, v * .34, out, send)); osc('sine', f(m) * 2, t, d * .5, env(t, .002, d * .5, v * .18, out, 0)); };
const pad = (t, m, d, v) => { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900; const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(0, t + d * 1.15); g.connect(music); const s = ac.createGain(); s.gain.value = .5; g.connect(s); s.connect(wet); l.connect(g); for (const x of [.996, 1.004]) osc('sawtooth', f(m) * x, t, d * 1.2, l); };
const kick = (t, v) => osc('sine', 120, t, .22, env(t, .002, .2, v, music), 42), tick = (t, v, fr = 7800) => hiss(t, .045, fr, fr * .9, v, 1.2, music, .05, 'highpass'), clap = (t, v) => hiss(t, .1, 1900, 1400, v, .9, music, .25);
const chord = () => CH[BARS[(step / 6 | 0) % 16]];

function pump(until) {
  if (!ac) return; const lim = until ?? ac.currentTime + .14; if (until === undefined && next < ac.currentTime - .5) next = ac.currentTime + .05;
  while (next < lim) {
    const t = next, i = step % 6, bar = (step / 6 | 0) % 16, c = CH[BARS[bar]], n = TUNE[bar][i];
    if (sec === 'title' || sec === 'end') { const M = sec === 'end' ? major : x => x; if (n && (sec === 'end' || i % 3 === 0 || bar % 4 === 3)) bell(t, M(n), .26, 1.6); if (i === 0) { pad(t, M(c[1]), 2.1, .06); pad(t, M(c[3]), 2.1, .05); bell(t, M(c[0]) + 12, .18, 1.8); } if (sec === 'end' && i % 3 === 0) pizz(t, M(c[1 + (i / 3)]), .09); next += .29; }
    else if (sec === 'hush') { if (i === 0) { pad(t, 38, 1.8, .06); pad(t, 39, 1.8, .03); } next += .22; }
    else {
      const boss = sec === 'boss', L = boss ? 1 : level, dur = (boss ? .136 : .15) * (1 + slow * 1.1);
      if (i % 3 === 0) bass(t, c[0] + (i && bar % 2 ? 7 : 0), .26); else { pizz(t, c[1 + (i % 3 === 1 ? 0 : 1)], .085); pizz(t, c[3], .07); }
      if (n && L > .25 && song === 'web') { pizz(t, n, .10 + .05 * L); if (L > .6) bell(t, n + 12, .03, .4); } else if (n && L > .25 && song === 'poppy') { osc('triangle', f(n), t, .3, env(t, .02, .28, .10 + .05 * L, music, .3)); osc('sine', f(n) * 2, t, .2, env(t, .02, .18, .03, music, .3)); if (L > .6) pizz(t, n - 12, .06); } else if (n && L > .25 && song === 'owl') { bell(t, n + 12, .05 + .03 * L, 1.1); if (i === 0) pad(t, c[2], .9, .035); if (L > .65) bell(t, n, .05, .6); } else if (n && L > .25) { bell(t, n - (boss ? 12 : 0), .06 + .05 * L, .55); if (boss) pizz(t, n, .08); } if (boss) { pizz(t, c[0] + (i % 2 ? 12 : 13 - (bar % 2)), .06); if (i === 0) pad(t, c[0], .8, .06); }
      if (L > .1 && (i === 0 || (L > .7 && i === 3))) kick(t, .5); if (L > .4) tick(t, i % 3 ? .05 : .09); if (L > .55 && i === 3) clap(t, .16); if (L > .8 && bar % 4 === 3 && i > 2) clap(t, .08);
      next += dur;
    }
    step++;
  }
}
export const offline = (len, script) => { let t = 0; for (const [at, fn] of script) { pump(at); fn(at); t = at; } pump(len); };

let lastTick = 0, chain = 0;
const T = o => o?.t ?? ac.currentTime;
const buffer = (b, t, v, rate = 1, send = .35) => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxBus); const q = ac.createGain(); q.gain.value = send; g.connect(q); q.connect(wet); s.start(t); };
export const sfx = {
  aim(o) { const t = T(o); osc('sine', 340, t, .18, env(t, .04, .16, .07, sfxBus, .3), 520); hiss(t, .25, 5000, 1200, .05, 1.5); },
  dash(o) { const t = T(o); hiss(t, .16, 1400, 7600, .5, 1.6, sfxBus, .15); osc('triangle', 900, t, .1, env(t, .002, .1, .13, sfxBus), 2600); },
  empty(o) { const t = T(o); osc('triangle', 220, t, .1, env(t, .002, .1, .16, sfxBus), 150); },
  cut(o) { const t = T(o), n = o?.n || 1; osc('sine', 170, t, .2, env(t, .002, .2, .75, sfxBus), 46); hiss(t, .05, 3600, 1800, .5, .8); buffer(shatter[Math.min(4, 1 + n)], t + .015, .34 + n * .05, .92 + Math.random() * .2); chain = o?.chain || 1; const c = chord(); for (let k = 0; k < Math.min(4, n + 1); k++) bell(t + .02 + k * .055, c[1 + (chain + k) % 3] + 12 * (1 + ((chain + k) / 3 | 0) % 2), .2, 1.1, sfxBus, .6); },
  shards(o) { buffer(shatter[Math.random() * 2 | 0], T(o), .1, 1 + Math.random() * .5); },
  pane() { const t = ac.currentTime; if (t - lastTick < .055) return; lastTick = t; const c = chord(); bell(t, c[1 + (Math.random() * 3 | 0)] + 24, .035, .5, sfxBus, .7); },
  clang(o) { const t = T(o); for (const [m, v] of [[1, .22], [2.76, .15], [5.4, .09]]) osc('sine', 620 * m, t, .5, env(t, .001, .5 / m, v, sfxBus, .3)); hiss(t, .04, 6000, 4000, .4, 1); },
  eat(o) { const t = T(o); osc('sine', 700, t, .16, env(t, .01, .15, .07, sfxBus, .2), 240); },
  wind(o) { const t = T(o); osc('sawtooth', 190, t, .4, env(t, .15, .25, .035, sfxBus), 330); }, shoot(o) { const t = T(o); osc('triangle', 1500, t, .1, env(t, .002, .1, .12, sfxBus), 700); hiss(t, .08, 5000, 2500, .2, 2); },
  freeze(o) { const t = T(o), c = chord(); for (const k of [0, 1, 2]) bell(t + k * .04, c[1 + k] + 24, .07, 1.4, sfxBus, .8); hiss(t, .3, 7000, 3000, .1, 2); },
  bounce(o) { const t = T(o), c = chord(); osc('triangle', 300, t, .12, env(t, .002, .12, .25, sfxBus), 900); bell(t, c[2] + 12, .16, .9, sfxBus, .5); },
  still(o) { const t = T(o); osc('sine', 880, t, .9, env(t, .002, .9, .16, sfxBus, .6), 220); bell(t, 86, .16, 2, sfxBus, .9); },
  take(o) { const t = T(o); buffer(shatter[1], t, .25, 1.2); [74, 78, 81, 86, 90, 93].forEach((m, i) => bell(t + .12 + i * .055, m, .14, 1.4, sfxBus, .7)); },
  snap(o) { const t = T(o), m = 64 + (Math.random() * 5 | 0) * 3; osc('sawtooth', f(m), t, .22, env(t, .001, .2, .10, sfxBus, .3), f(m) * .45); hiss(t, .04, 5200, 3000, .22, 1.5); }, silk(o) { const t = T(o); hiss(t, .4, 2600, 6400, .06, 5, sfxBus, .4); osc('sine', 700, t, .35, env(t, .1, .25, .025, sfxBus, .5), 1300); },
  stick(o) { const t = T(o); osc('triangle', 420, t, .25, env(t, .002, .25, .22, sfxBus, .2), 170); osc('sine', 97, t, .18, env(t, .002, .18, .4, sfxBus), 60); }, drop(o) { const t = T(o); osc('sine', 1250, t, .3, env(t, .02, .28, .09, sfxBus, .2), 260); hiss(t, .3, 5200, 900, .12, 2); },
  free(o) { const t = T(o); [79, 83, 86, 91].forEach((m, i) => bell(t + i * .05, m, .12, 1.1, sfxBus, .6)); },
  hoot(o) { const t = T(o); for (const [d, l, v] of [[0, .16, .2], [.26, .5, .3]]) { osc('sine', 392, t + d, l, env(t + d, .04, l, v, sfxBus, .7), 330); osc('triangle', 784, t + d, l, env(t + d, .04, l, v * .12, sfxBus, .5), 660); hiss(t + d, l, 700, 500, v * .2, 3, sfxBus, .4); } },
  gaze(o) { const t = T(o), m = 67 + (o?.n || 0) * 14; bell(t, m, .12, .7, sfxBus, .5); bell(t + .09, m + 1, .09, .7, sfxBus, .5); }, swoop(o) { const t = T(o); hiss(t, .42, 3800, 420, .5, 1.1, sfxBus, .3); osc('sine', 300, t, .4, env(t, .1, .3, .16, sfxBus), 80); },
  frost(o) { const t = T(o); for (let i = 0; i < 6; i++) bell(t + i * .05, 84 + i * 2, .06, .6, sfxBus, .6); hiss(t, .5, 4000, 9000, .1, 3); },
  screech(o) { const t = T(o), l = ac.createBiquadFilter(); l.type = 'bandpass'; l.frequency.setValueAtTime(2600, t); l.frequency.exponentialRampToValueAtTime(1100, t + .6); l.Q.value = 3; l.connect(env(t, .03, .6, .3, sfxBus, .5)); osc('sawtooth', 1150, t, .65, l, 520); osc('sawtooth', 1190, t, .65, l, 560); hiss(t, .5, 3200, 1500, .22, 2, sfxBus, .4); },
  gust(o) { const t = T(o); hiss(t, 1.9, 260, 1500, .34, .7, sfxBus, .25); hiss(t + .5, 2.2, 900, 300, .22, .9, sfxBus, .25); }, hop(o) { const t = T(o); osc('triangle', 240, t, .16, env(t, .002, .16, .2, sfxBus, .1), 760); hiss(t, .05, 3000, 5000, .14, 1.5); },
  buzz(o) { const t = T(o); osc('sawtooth', 176, t, .4, env(t, .06, .34, .05, sfxBus), 224); osc('sawtooth', 181, t, .4, env(t, .06, .34, .05, sfxBus), 232); }, seeds(o) { const t = T(o); for (let i = 0; i < 9; i++) hiss(t + i * .028, .03, 5200 + i * 300, 4200, .16 * (1 - i / 11), 2); },
  catch(o) { const t = T(o); hiss(t, .06, 2400, 900, .5, 1); osc('square', 150, t, .1, env(t, .001, .1, .2, sfxBus, .1), 70); osc('triangle', 1300, t + .02, .1, env(t + .02, .001, .09, .12, sfxBus, .2), 500); },
  lock(o) { const t = T(o); osc('square', 620, t, .09, env(t, .001, .08, .10, sfxBus, .25), 540); osc('triangle', 207, t, .5, env(t, .002, .45, .34, sfxBus, .35), 196); },
  creak(o) { const t = T(o); osc('sawtooth', 92, t, .5, env(t, .08, .42, .06, sfxBus, .3), 138); hiss(t, .4, 500, 1300, .16, 5, sfxBus, .2); }, snuff(o) { const t = T(o); osc('sine', 150, t, .4, env(t, .002, .4, .5, sfxBus, .2), 38); hiss(t + .02, .7, 3800, 500, .3, .8, sfxBus, .3); osc('sine', 310, t, 1.1, env(t, .002, 1.1, .12, sfxBus, .5)); osc('sine', 853, t, .7, env(t, .001, .7, .06, sfxBus, .5)); },
  hush(o) { const t = T(o); hiss(t, .3, 1400, 400, .22, 1, sfxBus, .3); }, groan(o) { const t = T(o); osc('sawtooth', 130, t, .8, env(t, .03, .75, .16, sfxBus, .5), 58); osc('triangle', 98, t, .8, env(t, .02, .75, .3, sfxBus, .3), 44); buffer(shatter[3], t, .4, .7); },
  hurt(o) { const t = T(o); osc('triangle', 260, t, .5, env(t, .003, .5, .5, sfxBus, .3), 55); buffer(shatter[2], t, .4, .7); hiss(t, .2, 900, 300, .4, .8); },
  wake(o) { const t = T(o); bell(t, 57 + (Math.random() * 3 | 0) * 3, .05, .8, sfxBus, .8); }, wing(o) { const t = T(o); [74, 78, 81, 86].forEach((m, i) => bell(t + i * .07, m, .13, 1, sfxBus, .6)); },
  clear(o) { const t = T(o); [62, 69, 74, 78, 81, 86].forEach((m, i) => bell(t + i * .06, m, .13, 1.5, sfxBus, .7)); },
  swallow(o) { const t = T(o); osc('sine', 210, t, 3.6, env(t, .6, 3, .4, sfxBus, .3), 32); hiss(t, 3.4, 1800, 90, .25, .8, sfxBus, .4); },
  rumble(o) { const t = T(o); osc('sine', 52, t, .8, env(t, .3, .5, .5, sfxBus), 70); hiss(t, .8, 240, 600, .2, 1.4); }, burst(o) { const t = T(o); osc('sine', 130, t, .5, env(t, .002, .5, .7, sfxBus, .2), 34); buffer(shatter[4], t, .5, .74); hiss(t, .3, 2600, 500, .4, .7); },
  roar(o) { const t = T(o), l = ac.createBiquadFilter(); l.type = 'bandpass'; l.frequency.setValueAtTime(420, t); l.frequency.exponentialRampToValueAtTime(140, t + .7); l.Q.value = 2; l.connect(env(t, .05, .75, .5, sfxBus, .4)); osc('sawtooth', 96, t, .8, l, 48); osc('sawtooth', 101, t, .8, l, 52); },
  final(o) { const t = T(o); osc('sine', 150, t, 1.6, env(t, .002, 1.6, .8, sfxBus, .3), 28); buffer(shatter[4], t, .6, .6); buffer(shatter[3], t + .5, .5, .8); [50, 62, 66, 69, 74, 78, 81, 86, 90].forEach((m, i) => bell(t + .9 + i * .09, m, .17, 2.6, sfxBus, .8)); },
};
export const play = (name, o) => { if (ac && on) sfx[name](o); };
export const band = (s, l) => { if (s && s !== sec) { sec = s; step = 0; if (ac) next = Math.max(next, ac.currentTime + (s === 'hush' ? 0 : .05)); } if (l !== undefined) level = l; };
export const setSlow = k => { slow = k; if (filt) filt.frequency.setTargetAtTime(k > .3 ? 620 : 16000, ac.currentTime, .05); };
export const mute = v => { on = !v; if (master) master.gain.setTargetAtTime(on ? .85 * vol.volume : 0, ac.currentTime, .03); };
// Each from 0 to 1, as the ear hears it.
export const volumes = o => { for (const k in vol) vol[k] = Math.pow(o[k] / 10, 1.7); if (!ac) return; const t = ac.currentTime; master.gain.setTargetAtTime(on ? .85 * vol.volume : 0, t, .03); music.gain.setTargetAtTime(.5 * vol.music, t, .03); sfxBus.gain.setTargetAtTime(.75 * vol.effects, t, .03); };
export const hold = p => { if (ac && !ac.startRendering) p ? ac.suspend() : ac.resume(); };
