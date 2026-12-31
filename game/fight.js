// The game: one lamp, five waves, and what lives behind the glass.
import { TAU, R, cl, lerp, ease, turn, angle, app, cutPanes, rigid, com, mat, pane } from './geom.js';
import { PW, TOP, BOTTOM, view, wrapD, light, project } from './lamp.js';
import { fx, begin, drawPanes, contour, band as ribbon, line, streak, dot, lampAt, shadeAt, render } from './gfx.js';
import { figure, koiPart, koiWidth, word, HERO_TAIL } from './bugs.js';
import { play, band, setSlow } from './sound.js';

export const REACH = 440, BREATH = 3;
export const S = { mode: 'title', wave: 0, foes: [], shots: [], bits: [], marks: [], sparks: [], letters: [], koi: null, H: null, t: 0, slow: 1, stop: 0, chain: 0, chainT: 0, best: 0, hits: 0, time: 0, say: null, aim: null, move: [0, 0], deaths: 0, over: 0, big: 0, retry: null, night: 1 };
// Each night is faster and fuller than the last.
const pace = () => 1 + .13 * (S.night - 1);
const RAD = { wasp: 44, moth: 62, midge: 40, beetle: 52 }, GLOW = { wasp: [1, .42, .3], moth: [.5, .45, 1], midge: [.6, 1, .5], beetle: [.4, 1, .6] };
const WAVES = [
  [['wasp', .2], ['wasp', .9], ['wasp', 2.2], ['wasp', 2.6]],
  [['wasp', .1], ['wasp', .3], ['midge', .8], ['midge', 2.2], ['wasp', 2.6], ['wasp', 2.8], ['wasp', 4.4]],
  [['moth', .1], ['moth', .4], ['wasp', 1], ['wasp', 1.3], ['midge', 2.4], ['moth', 3.4], ['wasp', 4], ['wasp', 4.2]],
  [['beetle', .1], ['wasp', .8], ['wasp', 1], ['midge', 2], ['beetle', 3], ['wasp', 4], ['midge', 4.4], ['wasp', 5]],
  [['midge', .1], ['midge', .3], ['midge', .5], ['moth', 1.4], ['beetle', 2.4], ['wasp', 3], ['wasp', 3.2], ['moth', 4], ['midge', 5], ['wasp', 5.6]],
  [['wasp', .1], ['wasp', .2], ['wasp', .3], ['wasp', .4], ['beetle', 1.8], ['moth', 2.4], ['midge', 3], ['midge', 3.2], ['beetle', 4], ['wasp', 5], ['wasp', 5.2], ['moth', 5.6], ['wasp', 6.6], ['wasp', 6.8], ['wasp', 7]],
];
const TELL = { 0: 'Light the lamp', midge: 'You can cut what they shoot', moth: 'Moths eat the light, and spit it out when they are full', beetle: 'Its shell turns your blade. Go around it' };
let queue = [], told = {}, clearT = 0, wait = [];
const later = (t, fn) => wait.push({ t, fn });
const say = (s, d = 3.2) => S.say = { s, t: d };

const newHero = (x, y) => ({ k: 'hero', x, y, vx: 0, vy: 0, a: 0, s: 1, wings: [1, 1, 1, 1], life: 4, breath: BREATH, inv: 0, dash: null, aimK: 0, aimT: 0, tail: [...Array(HERO_TAIL + 1)].map((_, i) => [x - 20 - i * 12, y]), glow: 1 });
export function title(keep) { Object.assign(S, { mode: 'title', wave: 0, foes: [], shots: [], koi: null, aim: null, chain: 0, best: 0, hits: 0, time: 0, deaths: 0, over: 0, retry: null, stop: 0 }); told = {}; queue = []; wait = []; if (!keep) { S.H = newHero(675 - 440, 590); view.cam = 675; view.zoom = .56; view.cy = .6; light.reset(0); band('title'); } S.letters = word.map((panes, i) => ({ panes, x: 675 + (i - 1) * 262, y: 350, in: keep ? -i * .15 : 1 })); }
export function startWave(n) { S.mode = 'play'; S.wave = n; queue = WAVES[n].map(([k, t]) => ({ k, t: t / pace() })); for (let i = 1; i < S.night; i++) queue.push({ k: ['wasp', 'wasp', 'midge', n > 1 ? 'moth' : 'wasp', n > 2 ? 'beetle' : 'wasp'][Math.random() * 5 | 0], t: R(1, 6) }); clearT = 0; S.retry = { wave: n, lit: light.save(), boss: false }; band('play', .3 + n * .12); if (!n) say(TELL[0], 3); }

// ---- places ----
const darkSpot = () => { let b = null, m = 9; for (let i = 0; i < 14; i++) { const a = R(0, TAU), d = R(330, 560), x = S.H.x + Math.cos(a) * d * 1.15, y = cl(S.H.y + Math.sin(a) * d * .8, TOP + 30, BOTTOM - 30); if (Math.hypot(x - S.H.x, y - S.H.y) < 250) continue; const l = light.around(x, y, 130) + Math.random() * .25; if (l < m) { m = l; b = [x, y]; } } return b || [S.H.x + 400, 400]; };
const spawn = k => { const [x, y] = darkSpot(), a = Math.atan2(S.H.y - y, S.H.x - x); S.foes.push({ k, x, y, a, st: 'wake', t: 0, age: 0, ph: R(0, 6), vx: 0, vy: 0, s: k === 'wasp' ? 1.12 : 1.08, glow: 0, side: Math.random() < .5 ? 1 : -1, cool: R(.2, 1), open: 0, full: 0 }); play('wake'); light.flash(x, y, 90, .5); if (TELL[k] && !told[k]) { told[k] = 1; later(.7, () => say(TELL[k], 3.6)); } };

// ---- cutting ----
const distTo = (p, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], u = cl(((p.x - A[0]) * dx + (p.y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(A[0] + dx * u - p.x, A[1] + dy * u - p.y); };
const world = parts => parts.flatMap(q => q.legs ? [] : q[0].map(p => ({ ...p, pts: p.pts.map(v => app(q[1], v)), o: p.o, tri: null, glow: p.glow * (q[2].glow ?? 1) })));
// Panes in the world, split along the slash. The halves slide apart, then break up.
function sever(ps, x, y, r, A, B, d, o = {}) {
  let n = [-d[1], d[0]], off = (x - A[0]) * n[0] + (y - A[1]) * n[1]; off = cl(off, -r * .4, r * .4); const p0 = [x - n[0] * off, y - n[1] * off], halves = cutPanes(ps, p0, [p0[0] + d[0], p0[1] + d[1]]);
  halves.forEach((h, i) => { if (!h.length) return; const s = i ? -1 : 1, k = o.slow || 1; S.bits.push(rigid(h, { vx: d[0] * (i ? 60 : 150) + n[0] * s * 95 * k, vy: d[1] * (i ? 60 : 150) + n[1] * s * 95 * k, w: s * R(.4, 1.4), hot: 1, hold: (o.hold ?? .26) + i * .07, whole: 1 })); });
  streak([[p0[0] - d[0] * r, p0[1] - d[1] * r, 0], [p0[0], p0[1], 9], [p0[0] + d[0] * r, p0[1] + d[1] * r, 0]], [1, 1, 1], 2);
}
function crumble(b) { const c = Math.cos(b.a), s = Math.sin(b.a); if (S.bits.length < 420) for (const p of b.panes) { const q = rigid([{ ...p, pts: p.pts.map(v => [b.x + v[0] * c - v[1] * s, b.y + v[0] * s + v[1] * c]) }], {}); S.bits.push({ ...q, vx: b.vx * .8 + (q.x - b.x) * 2.4 + R(-50, 50), vy: b.vy * .8 + (q.y - b.y) * 2 - R(10, 170), w: R(-7, 7), hot: .25, t: 0 }); } if (Math.random() < .7) play('shards'); }
const spray = (x, y, n, c, v = 420, d = null) => { for (let i = 0; i < n && S.sparks.length < 260; i++) { const a = d ? Math.atan2(d[1], d[0]) + R(-.7, .7) : R(0, TAU), q = R(.15, 1) * v; S.sparks.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, d: R(.25, .8), c, w: R(1.2, 3.2) }); } };

export function slash(tx, ty) {
  const H = S.H; if (H.dash || S.over || S.mode === 'dead') return false; if (H.breath < 1) { play('empty'); H.dry = .3; return false; }
  const dx = tx - H.x, dy = ty - H.y, L = Math.hypot(dx, dy) || 1, k = cl(L, 130, REACH), e = [H.x + dx / L * k, cl(H.y + dy / L * k, TOP, BOTTOM)], len = Math.hypot(e[0] - H.x, e[1] - H.y) || 1;
  H.breath--; H.a = Math.atan2(dy, dx); H.dash = { a: [H.x, H.y], b: e, t: 0, d: Math.max(.045, len / 5200) }; S.aim = null; H.aimT = 0; play('dash'); return true;
}
function land(A, B) {
  const H = S.H, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], E = [B[0] + d[0] * 46, B[1] + d[1] * 46]; let n = 0, back = false;
  S.marks.push({ A, B: E, t: 0, k: [...Array(9)].map(() => R(-7, 7)) }); light.flashLine(A, E, .55);
  for (const e of S.foes) {
    if (e.dead || distTo(e, A, E) > RAD[e.k] * .92 + 12) continue;
    if (e.k === 'beetle' && e.open < .5 && d[0] * Math.cos(e.a) + d[1] * Math.sin(e.a) < -.35 && e.st !== 'wake') { back = true; e.vx += d[0] * 260; e.vy += d[1] * 260; spray(e.x - d[0] * 40, e.y - d[1] * 40, 22, [1, .9, .6], 700, [-d[0], -d[1]]); play('clang'); S.shake(9); continue; }
    e.dead = 1; n++; const g = e.glow; sever(world(figure({ ...e, glow: Math.max(.7, g) }, S.t)), e.x, e.y, RAD[e.k], A, E, d); spray(e.x, e.y, 16, GLOW[e.k], 520); light.flash(e.x, e.y, 200, .5);
  }
  const dead = S.foes.filter(e => e.dead); for (const e of dead) light.add(e.x, e.y, 158 + 24 * Math.min(6, S.chain + n) + (e.full || 0) * 90);
  for (const s of S.shots) if (!s.dead && distTo(s, A, E) < 34) { s.dead = 1; H.breath = Math.min(BREATH, H.breath + 1); spray(s.x, s.y, 10, [1, .95, .7]); play('shards'); light.add(s.x, s.y, 90); S.stop = Math.max(S.stop, .03); }
  if (S.koi) { const r = koiHit(A, E, d); if (r === 'clang') back = true; else n += r; }
  if (S.mode === 'title') n += cutTitle(A, E, d);
  S.foes = S.foes.filter(e => !e.dead);
  if (back) { H.vx = -d[0] * 760; H.vy = -d[1] * 760; H.x = lerp(A[0], B[0], .72); H.y = lerp(A[1], B[1], .72); H.inv = .5; }
  if (n) { H.breath = Math.min(BREATH, H.breath + n); S.chain += n; S.chainT = 2.2; if (Math.floor(S.chain / 8) > Math.floor((S.chain - n) / 8)) later(.3, heal); S.best = Math.max(S.best, S.chain); S.stop = Math.max(S.stop, Math.min(.14, .055 + n * .02)); fx.flash = 1; S.shake(4 + n * 2.5); play('cut', { n, chain: S.chain }); if (S.mode === 'play' && !S.foes.length && !queue.length) { S.stop = .12; S.big = .55; } }
}
S.shake = v => { fx.shake = Math.max(fx.shake, v * (S.calm ? .25 : 1)); };

function cutTitle(A, B, d) {
  const hit = S.letters.filter(l => l.in >= 1 && Math.abs((l.x - A[0]) * -d[1] + (l.y - A[1]) * d[0]) < 120 && distTo(l, A, B) < 150); if (!hit.length) return 0;
  const fall = (l, dd) => { if (l.gone) return; l.gone = 1; const m = mat(l.x, l.y), ps = l.panes.map(p => ({ ...p, pts: p.pts.map(v => app(m, v)), glow: 1.1 })); sever(ps, l.x, l.y, 110, A, B, dd, { hold: .45 }); light.add(l.x, l.y, 150); light.flash(l.x, l.y, 260, .8); };
  hit.forEach(l => fall(l, d)); S.letters.forEach((l, i) => later(.18 + i * .16, () => { if (!l.gone) { fall(l, d); play('cut', { n: 1, chain: i }); } })); S.mode = 'intro'; S.over = 0; later(1.0, () => { S.letters = []; if (S.finished) { S.finished = false; S.night = Math.min(9, S.night + 1); light.reset(0); S.H.life = 4; S.best = S.hits = S.time = S.deaths = 0; } startWave(0); if (S.night > 1) say('Night ' + S.night, 2.2); }); return hit.length;
}

// ---- being hit ----
function hurt(x, y) {
  const H = S.H; if (H.inv > 0 || H.dash || S.over || S.mode === 'dead' || S.god) return; H.life--; S.hits++; S.chain = 0; H.inv = 1.15; S.aim = null; const i = [3, 2, 1, 0][3 - H.life] ?? 0, a = Math.atan2(H.y - y, H.x - x); H.vx = Math.cos(a) * 620; H.vy = Math.sin(a) * 620;
  const wing = figure({ ...H, wings: H.wings.map((w, k) => k === i ? 1 : 0) }, S.t).filter(p => p[2]?.alpha); H.wings[i] = 0; H.grow = -1; if (wing.length) crumble(rigid(world(wing), { vx: H.vx * .4, vy: H.vy * .4 }));
  fx.hurt = 1; S.shake(16); S.stop = .1; play('hurt'); light.flash(H.x, H.y, 200, .6); if (H.life <= 0) die();
}
function die() {
  const H = S.H; S.mode = 'dead'; S.deaths++; S.koi && (S.koi.hold = 9); crumble(rigid(world(figure({ ...H, wings: [0, 0, 0, 0] }, S.t)), {})); H.gone = 1; band('hush'); const r = S.retry; S.big = .7;
  later(.5, () => { for (let i = 0; i < 5; i++) later(i * .12, () => light.eat(H.x, H.y, 300 + i * 420)); });
  later(2.1, () => { S.foes = []; S.shots = []; queue = []; S.koi = null; const x = H.x; S.H = newHero(x, 430); S.H.inv = 1.5; S.H.born = 0; light.load(r.lit); r.boss ? boss(true) : startWave(r.wave); });
}
const heal = () => { const H = S.H, i = H.wings.findIndex(w => w < .5); if (i < 0) return; H.life = Math.min(4, H.life + 1); H.grow = i; play('wing'); };

// ---- the carp ----
const GAP = 55, SEGS = 13;
function boss(again) { S.mode = 'boss'; S.retry = { wave: 6, lit: light.save(), boss: true }; const H = S.H; S.koi = { st: 'under', t: again ? .5 : 1, x: H.x + 700, y: 300, a: Math.PI, n: SEGS, hist: [], open: 0, hurt: 0, cuts: 0, ch: 0 }; band('boss'); }
function swallow() {
  S.mode = 'swallow'; const H = S.H, dir = Math.random() < .5 ? 1 : -1; band('hush'); say('Something is behind the glass', 3.2); S.koi = { st: 'swim', t: 0, dir, x0: H.x, x: H.x - dir * 1150, y: 420, a: dir > 0 ? 0 : Math.PI, n: SEGS, hist: [], open: 0, hurt: 0, cuts: 0, ch: 0 };
  later(.9, () => play('swallow')); later(3.9, () => { light.eat(H.x, 400, 9999); play('rumble'); }); later(5, () => boss());
}
function koiStep(dt) {
  const K = S.koi, H = S.H; if (K.st !== 'swim') dt *= pace(); K.t += dt; K.hurt = Math.max(0, K.hurt - dt * 2.5); if (K.hold > 0) K.hold -= dt; let sp = 0, out = false, want = K.a, tr = 3;
  if (K.st === 'swim') { sp = 640; want = (K.dir > 0 ? 0 : Math.PI) + Math.sin(K.t * 2.2) * .5 * K.dir; tr = 5; if ((K.eat = (K.eat || 0) - dt) < 0) { K.eat = .05; light.sweep(K.x0, K.dir, (K.x - K.x0) * K.dir - 700); } }
  else if (K.st === 'under') { sp = 520; const o = K.t * 1.1 + K.cuts, gx = H.x + Math.cos(o) * 330, gy = 430 + Math.sin(o) * 240; want = Math.atan2(gy - K.y, gx - K.x); tr = 4.5; if ((K.eat = (K.eat || 0) - dt) < 0) { K.eat = .16; if (light.eat(K.x, K.y, 62)) play('eat'); light.flash(K.x, K.y, 70, .13); } if (K.t > 1.7 && !(K.hold > 0)) { K.st = 'aim'; K.t = 0; const a = R(-.6, .6) + (Math.random() < .5 ? 0 : Math.PI); K.to = [H.x + Math.cos(a) * 270, cl(H.y + Math.sin(a) * 210, 190, 690)]; play('rumble'); } }
  else if (K.st === 'aim') { const d = Math.hypot(K.to[0] - K.x, K.to[1] - K.y); sp = Math.min(900, d * 7); want = Math.atan2(K.to[1] - K.y, K.to[0] - K.x); tr = 14; light.flash(K.to[0], K.to[1], 60 + K.t * 90, .35 + Math.random() * .4); S.shake(3 * K.t); if (K.t > .8) { K.st = 'out'; K.t = 0; K.ch = 1.3; K.x = K.to[0]; K.y = K.to[1]; K.a = Math.atan2(H.y - K.y, H.x - K.x) + R(-.35, .35); K.a0 = K.a; K.arc = Math.random() < .5 ? 1 : -1; K.hist = []; K.cracks = [...(K.cracks || []), { x: K.x, y: K.y, t: 0, k: [...Array(11)].map(() => R(.5, 1)) }]; play('burst'); play('roar'); S.shake(16); spray(K.x, K.y, 40, [1, .8, .5], 800); light.flash(K.x, K.y, 260, 1.4); for (let i = 0; i < 14; i++) { const c = [[1, .8, .5], [.5, .8, .9], [.8, .5, .9]][i % 3], q = pane([[-R(8, 18), -R(5, 14)], [R(8, 18), -R(3, 12)], [R(2, 12), R(8, 18)]], c); S.bits.push({ ...rigid([q], {}), x: K.x + R(-40, 40), y: K.y + R(-40, 40), vx: R(-420, 420), vy: R(-460, 120), w: R(-8, 8), hot: 1 }); } } }
  else if (K.st === 'out') {
    out = true; const last = K.n <= 0, d = Math.hypot(H.x - K.x, H.y - K.y), hx = Math.atan2(H.y - K.y, H.x - K.x); K.ch -= dt;
    if (K.t < 1.15 && !last) { sp = 760; want = K.a0 + Math.sin(K.t * 3.4) * 1.5 * K.arc; tr = 6; K.ch = 1.5; } else if (K.ch > .55) { sp = last ? 430 : 400 + (SEGS - K.n) * 9; want = hx + Math.sin(K.t * 3.2) * .55; tr = last ? 3.4 : 2.7; K.open = Math.max(0, K.open - dt * 4); K.rush = 0; } else if (K.ch > 0) { sp = 120; want = hx; tr = 5; K.open = Math.min(1, K.open + dt * 4); if (!K.rush) { K.rush = 1; K.spit = K.n < 11; play('wind'); } if (K.spit && K.ch < .18) { K.spit = false; const m = K.n < 7 ? 2 : 1; for (let i = -m; i <= m; i++) shoot(K.x, K.y, K.a + i * .27, 110, 560); play('shoot'); } } else { if (K.rush !== 2) { K.rush = 2; play('roar'); K.a = turn(K.a, hx, .8); } sp = 1080; want = hx; tr = 1; if (K.ch < -.42) { K.again = (K.again || 0) + 1; const more = last ? K.again % 3 : K.n < 8 ? K.again % 2 : 0; K.ch = more ? .62 : last ? .95 : 1.35; } }
    if (d < 80 + K.open * 12 && Math.abs(angle(K.a, hx)) < 1.5) hurt(K.x, K.y); if (K.t > .5 && !(K.leave > 0)) K.seg.forEach((q, i) => { if (i && q[3] && Math.hypot(q[0] - H.x, q[1] - H.y) < koiWidth(i) * .85) hurt(q[0], q[1]); }); if (K.leave > 0) K.leave -= dt; if (K.leave <= 0 || (K.leave === undefined && !last && K.t > 6.4 && K.ch > .6)) { K.leave = undefined; K.st = 'under'; K.t = 0; K.cuts++; K.cracks.push({ x: K.x, y: K.y, t: 0, k: [...Array(11)].map(() => R(.4, .8)) }); play('rumble'); if (K.n < 9 && K.n > 0) later(1.2, () => { if (S.koi === K && S.foes.length < 3) { spawn('wasp'); if (K.n < 8) spawn(K.n < 5 ? 'midge' : 'wasp'); } }); }
  }
  K.a = turn(K.a, want, Math.min(1, dt * tr)); if (K.st === 'out' || K.st === 'under') { if (K.y < TOP + 60) K.a = turn(K.a, Math.cos(K.a) > 0 ? .5 : 2.6, Math.min(1, dt * 9)); if (K.y > BOTTOM - 60) K.a = turn(K.a, Math.cos(K.a) > 0 ? -.5 : -2.6, Math.min(1, dt * 9)); }
  K.x += Math.cos(K.a) * sp * dt; K.y = cl(K.y + Math.sin(K.a) * sp * dt, TOP, BOTTOM); K.hist.unshift([K.x, K.y, K.a, out]); if (K.hist.length > 700) K.hist.pop();
  K.seg = [[K.x, K.y, K.a, out]]; let acc = 0, need = 35, l = K.hist[0]; for (const p of K.hist) { acc += Math.hypot(p[0] - l[0], p[1] - l[1]); if (acc >= need && K.seg.length <= K.n) { const q = K.seg[K.seg.length - 1]; K.seg.push([p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]), p[3]]); need += GAP; } l = p; if (K.seg.length > K.n) break; }
  for (const c of K.cracks || []) c.t += dt; K.cracks = (K.cracks || []).filter(c => c.t < 2.4);
}
function koiHit(A, E, d) {
  const K = S.koi; if (K.st !== 'out' || K.leave > 0) return 0; const g = 1; let h = -1; K.seg.forEach((q, i) => { if (h < 0 && i && q[3] && distTo({ x: q[0], y: q[1] }, A, E) < koiWidth(i) * 1.2 + 8) h = i; });
  if (h > 0) {
    const keep = K.n <= 4 ? 0 : Math.max(h - 1, K.n - 3), off = K.seg.slice(keep + 1).filter(q => q[3]); if (!off.length) off.push(K.seg[h]); let k = 1e9, near = 0; off.forEach((q, j) => { const v = distTo({ x: q[0], y: q[1] }, A, E); if (v < k) { k = v; near = j; } });
    off.forEach((q, j) => { const i = keep + 1 + j, ps = world(koiPart(q, i, i === K.n, S.t, 0, .7)); if (j === near) sever(ps, q[0], q[1], 40, A, E, d, { hold: .3 }); else S.bits.push(rigid(ps, { vx: d[0] * R(20, 160) + R(-60, 60), vy: d[1] * R(20, 160) + R(-60, 60), w: R(-1.5, 1.5), hot: .8, hold: .3 + j * .07, whole: 1 })); light.add(q[0], q[1], 230); light.flash(q[0], q[1], 200, .35); spray(q[0], q[1], 14, [1, .7, .3], 560); });
    K.n = keep; K.hurt = 1; S.stop = .16; S.shake(18); play('roar'); S.big = .35; K.leave = .45; if (!keep) say('Only the head is left', 2.6); return 2;
  }
  const q = K.seg[0]; if (distTo({ x: q[0] + Math.cos(q[2]) * 30, y: q[1] + Math.sin(q[2]) * 30 }, A, E) < 66) { if (K.n > 0) { play('clang'); S.shake(10); spray(q[0] + Math.cos(q[2]) * 60, q[1] + Math.sin(q[2]) * 60, 24, [1, .9, .6], 700, [-d[0], -d[1]]); if (!told.koi) { told.koi = 1; say('Its head is too hard. Cut the body', 3); } return 'clang'; } win(q, A, E, d); return 3; } return 0;
}
function win(q, A, E, d) {
  sever(world(koiPart(q, 0, false, S.t, .4, 1.2)), q[0] + Math.cos(q[2]) * 34, q[1] + Math.sin(q[2]) * 34, 60, A, E, d, { hold: .9 }); S.koi = null; S.foes.forEach(e => { S.bits.push(rigid(world(figure(e, S.t)), { hold: .5, hot: 1, whole: 1 })); }); S.foes = []; S.shots = []; S.mode = 'end'; S.over = 1; S.finished = true; S.stop = .3; S.big = 1.6; S.shake(26); play('final'); band('hush'); light.flash(q[0], q[1], 620, .9); later(.5, () => light.add(q[0], q[1], 9999, 620)); later(2.2, () => band('end')); S.H.life = 4; later(1.6, () => { S.H.grow = S.H.wings.findIndex(w => w < .5); });
  later(6.2, () => { const c = Math.round((S.H.x - 675) / PW) * PW + 675; S.over = 0; S.mode = 'title'; S.letters = word.map((panes, i) => ({ panes, x: c + (i - 1) * 262, y: 350, in: -i * .3 })); S.home = c; });
}

// ---- one step ----
export function step(rt) {
  const H = S.H; fx.t += rt; fx.flash *= Math.exp(-rt * 9); fx.shake *= Math.pow(.0015, rt); fx.hurt *= Math.exp(-rt * 3); if (S.say && (S.say.t -= rt) <= 0) S.say = null; if (S.stop > 0) { S.stop -= rt; return; }
  const aiming = S.aim && !H.dash && H.breath >= 1 && S.mode !== 'dead'; if (S.aim) H.aimT += rt; else H.aimT = 0; let want = aiming ? lerp(.075, 1, cl((H.aimT - .75) / .6, 0, 1)) : 1; if (S.big > 0) { S.big -= rt; want = Math.min(want, .14); }
  S.slow += (want - S.slow) * Math.min(1, rt * (want < S.slow ? 26 : 12)); fx.slow += ((aiming ? 1 - S.slow : 0) - fx.slow) * Math.min(1, rt * 9); setSlow(1 - S.slow); const dt = rt * S.slow; S.t += dt;
  { const fight = (S.mode === 'play' && clearT < .4) || S.mode === 'boss' || S.mode === 'dead', g = fight ? .37 : S.mode === 'title' && S.finished ? .55 : 1; fx.gain += (g - fx.gain) * Math.min(1, dt * 2.6); fx.calm += ((fight ? 1 : 0) - fx.calm) * Math.min(1, dt * 2.6); } if (S.mode === 'play' || S.mode === 'boss') S.time += rt; for (const w of wait.slice()) { w.t -= dt; if (w.t <= 0) { wait.splice(wait.indexOf(w), 1); w.fn(); } } if ((S.chainT -= dt) < 0) S.chain = 0;
  heroStep(dt, rt, aiming); for (const q of queue) q.t -= dt; const now = queue.filter(q => q.t <= 0); queue = queue.filter(q => q.t > 0); if (S.mode === 'play') now.forEach(q => spawn(q.k));
  S.foes.forEach(e => foeStep(e, dt)); for (const s of S.shots) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - H.x, s.y - H.y) < 24) { if (!H.dash) { s.dead = 1; hurt(s.x - s.vx, s.y - s.vy); } } if (s.t > 2.6 || s.y < 20 || s.y > 850) s.dead = 1; } S.shots = S.shots.filter(s => !s.dead); if (S.koi) koiStep(dt);
  for (const b of S.bits) { b.t += dt; b.hot = Math.max(0, b.hot - dt * 2.4); if (b.whole) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.vx *= Math.pow(.12, dt); b.vy *= Math.pow(.12, dt); if (b.t > b.hold) { b.gone = 1; crumble(b); } } else { b.vy += 1150 * dt; b.vx *= Math.pow(.5, dt); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; if (b.y > 1050) b.gone = 1; } } S.bits = S.bits.filter(b => !b.gone);
  for (const s of S.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= Math.pow(.05, dt); s.vy = s.vy * Math.pow(.05, dt) + 260 * dt; } S.sparks = S.sparks.filter(s => s.t < s.d); for (const m of S.marks) m.t += dt; S.marks = S.marks.filter(m => m.t < 1.1); for (const l of S.letters) if (l.in < 1) l.in = Math.min(1, l.in + rt * .9);
  light.step(dt);
  if (S.mode === 'play' && !S.foes.length && !queue.length) { if (!clearT) { clearT = .001; later(.35, () => play('clear')); if (S.wave === 2 || S.wave === 5) later(.8, heal); } if ((clearT += dt) > 1.7) { if (S.wave < WAVES.length - 1) startWave(S.wave + 1); else { S.mode = 'full'; band('hush'); light.add(H.x, H.y, 9999, 800); later(2.6, swallow); } } }
  camera(rt);
}
function camera(rt) {
  const H = S.H, far = S.mode === 'title' || S.mode === 'end', k = Math.min(1, rt * (far ? 1.1 : S.mode === 'intro' ? 1.4 : 4.2)), home = S.mode === 'title' ? (S.home ?? 675) : null;
  let tx = H.x + Math.cos(H.a) * 26; if (S.koi && S.koi.st !== 'under') tx = lerp(tx, S.koi.x, .16); view.cam += ((home ?? tx) - view.cam) * k; const z = far ? .56 : 1 + (S.aim ? .06 : 0) + (S.big > 0 ? .05 : 0); view.zoom += (z - view.zoom) * Math.min(1, rt * (far ? .9 : S.mode === 'intro' || view.zoom < .97 ? 1.7 : 6)); view.cy += ((far ? .6 : .5) - view.cy) * Math.min(1, rt * 1.7); view.cx = .5;
}
function heroStep(dt, rt, aiming) {
  const H = S.H; H.inv -= dt; H.dry = Math.max(0, (H.dry || 0) - rt); H.aimK += ((aiming ? 1 : 0) - H.aimK) * Math.min(1, rt * 14); if (!aiming) H.breath = Math.min(BREATH, H.breath + dt * .5); if (H.grow >= 0) { H.wings[H.grow] = Math.min(1, H.wings[H.grow] + dt * 1.6); if (H.wings[H.grow] >= 1) { H.grow = S.over ? H.wings.findIndex(w => w < .5) : -1; } }
  if (H.gone) return;
  if (H.dash) { const q = H.dash; q.t += rt; const u = Math.min(1, q.t / q.d); H.x = lerp(q.a[0], q.b[0], u); H.y = lerp(q.a[1], q.b[1], u); if (u >= 1) { H.dash = null; H.vx = Math.cos(H.a) * 300; H.vy = Math.sin(H.a) * 300; H.inv = Math.max(H.inv, .12); land(q.a, q.b); } }
  else { let [mx, my] = S.over ? [0, (430 - H.y) / 400] : S.move; const m = Math.max(1, Math.hypot(mx, my)); mx /= m; my /= m; const k = Math.min(1, dt * (mx || my ? 9 : 4.5)); H.vx += (mx * 400 - H.vx) * k; H.vy += (my * 400 - H.vy) * k; H.x += H.vx * dt; H.y = cl(H.y + H.vy * dt + Math.sin(S.t * 3) * 7 * dt, TOP, BOTTOM); if (S.mode === 'title') H.x = cl(H.x, (S.home ?? 675) - 620, (S.home ?? 675) + 620); if (aiming) H.a = turn(H.a, Math.atan2(S.aim[1] - H.y, S.aim[0] - H.x), Math.min(1, rt * 20)); else if (Math.hypot(mx, my) > .1) H.a = turn(H.a, Math.atan2(my, mx), Math.min(1, dt * 9)); }
  const T = H.tail; T[0] = [H.x - Math.cos(H.a) * 20, H.y - Math.sin(H.a) * 20]; for (let i = 1; i < T.length; i++) { const p = T[i - 1], ax = i === 1 ? -Math.cos(H.a) : T[i - 1][0] - T[i - 2][0], ay = i === 1 ? -Math.sin(H.a) : T[i - 1][1] - T[i - 2][1], l0 = Math.hypot(ax, ay) || 1, st = 1 - Math.pow(.0009, rt); let x = lerp(T[i][0], p[0] + ax / l0 * 12, st), y = lerp(T[i][1], p[1] + ay / l0 * 12, st); const dx = x - p[0], dy = y - p[1], l = Math.hypot(dx, dy) || 1; T[i] = [p[0] + dx / l * 12, p[1] + dy / l * 12]; }
}
const shoot = (x, y, a, r, v) => { v *= Math.sqrt(pace()); S.shots.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0 }); };
function foeStep(e, dt) {
  const H = S.H, P = pace(), dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, toH = Math.atan2(dy, dx), led = k => Math.atan2(dy + H.vy * k, dx + H.vx * k); dt *= P; e.t += dt; e.age += dt; e.cool -= dt; let vx = 0, vy = 0, k = 5; const face = (a, r) => e.a = turn(e.a, a, Math.min(1, dt * r)), go = (a, s) => { vx = Math.cos(a) * s; vy = Math.sin(a) * s; }, set = st => { e.st = st; e.t = 0; };
  if (S.mode === 'dead') { e.vx *= .95; e.vy *= .95; return; }
  if (e.st === 'wake') { e.glow = ease(cl(e.t / .65, 0, 1)); if (e.t > .65) set('go'); }
  else if (e.k === 'wasp') { const busy = S.foes.filter(o => o.k === 'wasp' && (o.st === 'wind' || o.st === 'hit')).length; if (e.st === 'go') { face(toH, 6); const w = Math.sin(e.age * 2.3 + e.ph) * .8; go(d > 230 ? toH + w * .5 : toH + (1.5 + w * .3) * e.side, d > 230 ? 330 : 190); if (d < 290 && e.cool < 0 && busy < 2 + (S.wave > 1) + (S.night > 2)) { set('wind'); play('wind'); } } else if (e.st === 'wind') { face(led(.16), e.t < .36 ? 10 : 1); go(toH + Math.PI, 70); if (e.t > .46) { set('hit'); e.vx = Math.cos(e.a) * 1220; e.vy = Math.sin(e.a) * 1220; } } else if (e.st === 'hit') { k = 1.6; go(e.a, 500); if (d < 42 && e.t < .34) hurt(e.x, e.y); if (e.t > .38) set('rest'); } else { k = 4; if (e.t > .38) { set('go'); e.cool = R(.25, .9); e.side *= -1; } } }
  else if (e.k === 'midge') { face(led(d / 1000), 7); if (e.st === 'go') { go(d < 300 ? toH + Math.PI : d > 430 ? toH : toH + 1.6 * e.side, 210); if (e.cool < 0 && e.age > 1.2 && d < 560) { set('wind'); play('wind'); } } else if (e.st === 'wind') { if (e.t > .52) { shoot(e.x, e.y, e.a, 60, 700); if (S.wave > 3 || S.night > 1) for (const k of [-.24, .24]) shoot(e.x, e.y, e.a + k, 60, 660); e.vx = -Math.cos(e.a) * 300; e.vy = -Math.sin(e.a) * 300; play('shoot'); set('go'); e.cool = R(1.0, 1.7); e.side *= -1; } } }
  else if (e.k === 'moth' && e.st === 'wind') { go(0, 0); if (e.t > .75) { for (let i = 0; i < 9; i++) shoot(e.x, e.y, i / 9 * TAU + e.ph, 40, 430); e.full = 0; set('go'); play('shoot'); play('shards'); } }
  else if (e.k === 'moth') { if (e.full >= 1) { set('wind'); play('wind'); } if ((e.look = (e.look || 0) - dt) < 0) { e.look = .4; e.goal = light.nearest(e.x, e.y); } const g = e.goal; if (g) { const gx = wrapD(g.x - e.x), gy = g.y - e.y, q = Math.hypot(gx, gy); face(Math.atan2(gy, gx), 3); go(Math.atan2(gy, gx) + Math.sin(e.age * 4 + e.ph) * .8, Math.min(290, q * 3 + 50)); if (q < 60 && (e.bite = (e.bite || 0) - dt) < 0) { e.bite = .32; if (light.eat(e.x, e.y, 74)) { play('eat'); e.full = Math.min(1, e.full + .15); } e.look = 0; } } else { face(toH, 2); go(toH + 1.3 + Math.sin(e.age * 3) * .6, 170); } if (d < 190) { vx -= dx / d * 130; vy -= dy / d * 130; } }
  else if (e.k === 'beetle') { e.open += ((e.st === 'rest' ? 1 : 0) - e.open) * Math.min(1, dt * 9); if (e.st === 'go') { face(toH, 2.6); go(e.a, 165); if (d < 430 && e.cool < 0 && Math.abs(angle(e.a, toH)) < .4) { set('wind'); play('wind'); } } else if (e.st === 'wind') { face(toH, e.t < .5 ? 3 : .3); go(e.a + Math.PI, 50); if (e.t > .58) { set('hit'); play('rumble'); } } else if (e.st === 'hit') { k = 9; face(toH, .9); go(e.a, 900); if (d < 56) hurt(e.x, e.y); if (e.t > .7) set('rest'); } else { k = 3; if (e.t > 1.1) { set('go'); e.cool = .7; } } }
  e.vx += (vx - e.vx) * Math.min(1, dt * k); e.vy += (vy - e.vy) * Math.min(1, dt * k); e.x += e.vx * dt; e.y = cl(e.y + e.vy * dt, TOP + 10, BOTTOM - 10); for (const o of S.foes) if (o !== e) { const u = e.x - o.x, v = e.y - o.y, q = Math.hypot(u, v) || 1; if (q < 96) { e.x += u / q * (96 - q) * dt * 3; e.y += v / q * (96 - q) * dt * 3; } } if (Math.abs(e.x - H.x) > 1100) e.x -= Math.sign(e.x - H.x) * 40 * dt * 60 * .2;
}

// ---- drawing ----
const DARK = [.010, .008, .016], FOE = [1, .20, .08], HERO = [.62, .95, 1];
// Every creature stands clear of the picture behind it: a dark edge, and inside it a bright rim.
const edge = (parts, c, power, lift = .02, alpha = 1) => { for (const [w, col, glow, soft] of [[17, DARK, 1, .42], [3.7, c, power, .62]]) for (const p of parts) { if (p.legs) { const f = q => app(p.m, q); for (const l of p.legs) for (let i = 0; i < l.length - 1; i++) { const a = f(l[i]), b = f(l[i + 1]); ribbon(a[0], a[1], b[0], b[1], w * (w > 9 ? .6 : .85), col, glow, soft, lift, alpha); } } else contour(p[0], p[1], w, col, glow, soft, lift, alpha); } };
const put = (parts, extra) => { for (const p of parts) { if (p.legs) { const f = q => app(p.m, q); for (const l of p.legs) for (let i = 0; i < l.length - 1; i++) { const a = f(l[i]), b = f(l[i + 1]); line(a[0], a[1], b[0], b[1], p.w || 2.6, .02, [1, .75, .4], p.glow * .6); } } else drawPanes(p[0], p[1], extra ? { ...p[2], ...extra } : p[2]); } };
export function draw() {
  const H = S.H, t = S.t; begin(); const lit = light.share;
  if (!H.gone) lampAt(H.x, H.y, 200, [.80, .98, 1.0], .40 + H.aimK * .3, .95); for (const e of S.foes) lampAt(e.x, e.y, 150 + e.full * 50, GLOW[e.k], e.glow * (e.st === 'wind' ? .45 + .5 * Math.sin(e.t * 40) ** 2 : .30) + e.full * .4, .97 * e.glow);
  if (S.koi) for (let i = 0; i < S.koi.seg?.length; i++) { const q = S.koi.seg[i]; if (q[3]) { if (i % 2 === 0) lampAt(q[0], q[1], 165, [1, .50, .18], .26 + S.koi.hurt * .5, .8); } else shadeAt(q[0], q[1], koiWidth(i) * 1.75 + (i ? 0 : 16), .95); }
  for (const l of S.letters) if (!l.gone && l.in > 0) lampAt(l.x, l.y, 250, [1, .72, .36], .30 * l.in * (1 - lit * .8), 1.15 * l.in); for (const b of S.bits) if (b.whole) lampAt(b.x, b.y, 170, [1, .8, .5], .3 * b.hot + .10, .5);
  for (const c of S.koi?.cracks || []) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + c.x, r = 190 * c.k[i] * Math.min(1, c.t * 7), u = 1 - c.t / 2.4, p = j => [c.x + Math.cos(a + (j % 2 ? .13 : -.08)) * r * j / 3, c.y + Math.sin(a + (j % 2 ? .13 : -.08)) * r * j / 3, 5 * u * (1 - j / 3) + .5, u]; streak([p(.3), p(1), p(2), p(3)], [1, .75, .4], 1.8); }
  for (const l of S.letters) if (!l.gone && l.in > 0) drawPanes(l.panes, mat(l.x, l.y + (1 - ease(Math.max(0, l.in))) * -14, 0, 1), { glow: ease(l.in) * (.98 + .05 * Math.sin(fx.t * 2 + l.x)), alpha: Math.min(1, l.in * 3), lead: 3 });
  for (const m of S.marks) { const u = 1 - m.t / 1.1, w = 13 * Math.pow(u, 5) + 2.2 * u, dx = m.B[0] - m.A[0], dy = m.B[1] - m.A[1], L = Math.hypot(dx, dy) || 1, pts = m.k.map((j, i) => { const s = i / 8, e = Math.sin(s * Math.PI); return [m.A[0] + dx * s - dy / L * j * e, m.A[1] + dy * s + dx / L * j * e, w * (e * .9 + .1) + .4, u]; }); streak(pts, [1, .82, .5], 2.6); }
  if (S.koi?.seg) { const K = S.koi, n = K.seg.length; const all = K.seg.flatMap((q, i) => q[3] ? koiPart(q, i, i === n - 1 && i > 0, t, K.open, 1) : []); edge(all, K.rush ? [1, .5, .3] : FOE, K.rush ? 2.4 : 1.3); for (let i = n - 1; i >= 0; i--) if (K.seg[i][3]) put(koiPart(K.seg[i], i, i === n - 1 && i > 0, t, K.open, .62 + .13 * Math.sin(t * 5 - i * .7) + K.hurt * .15), K.hurt > .5 ? { hot: K.hurt * .08 } : null); }
  for (const e of S.foes) { const wd = e.st === 'wind' ? cl(e.t / .6, 0, 1) : 0; if (e.st === 'wake' && e.t < .5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + e.ph, r = 26 + e.t * 130, u = 1 - e.t * 2; streak([[e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, .5, u], [e.x + Math.cos(a) * (r + 34), e.y + Math.sin(a) * (r + 34), 2.4, u]], GLOW[e.k], 1.4); } if (wd && e.k !== 'moth') { const L = e.k === 'midge' ? 520 : e.k === 'beetle' ? 480 : 300; streak([[e.x + Math.cos(e.a) * 50, e.y + Math.sin(e.a) * 50, 2.5, wd * .8], [e.x + Math.cos(e.a) * L, e.y + Math.sin(e.a) * L, 1, 0]], [1, .3, .2], 1.6); } const q = wd ? Math.sin(e.t * 70) * 1.8 * wd : 0; const fig = figure({ ...e, x: e.x + q, glow: e.glow * (1.12 + wd * .3) }, t), hot = wd ? .5 + .5 * Math.sin(e.t * 46) : 0; edge(fig, wd ? [1, .35 + .5 * hot, .2 + .5 * hot] : FOE, e.glow * (1.3 + wd * 1.9), .02 + e.glow * .01, Math.min(1, e.glow * 1.5)); put(fig, { lift: .02 + e.glow * .01 }); }
  for (const s of S.shots) { const a = Math.atan2(s.vy, s.vx), c = Math.cos(a), n = Math.sin(a); lampAt(s.x, s.y, 80, [1, .8, .5], .6); streak([[s.x - c * 90, s.y - n * 90, .5, 0], [s.x, s.y, 7, 1]], [1, .5, .3], 1.4); contour([NEEDLE], mat(s.x, s.y, a), 13, DARK, 1, .3, .02); contour([NEEDLE], mat(s.x, s.y, a), 5, FOE, 2.6, .7, .02); drawPanes([NEEDLE], mat(s.x, s.y, a), { glow: 1.8, lead: 1.4 }); }
  for (const b of S.bits) drawPanes(b.panes, mat(b.x, b.y, b.a), { glow: b.whole ? 1 : Math.max(.45, .95 - b.t * .4), hot: b.hot * .55, lift: .03, lead: 1.6 });
  if (!H.gone) { const blink = H.inv > .3 && !H.dash && Math.sin(H.inv * 34) > .3; if (H.dash) { const q = H.dash, u = Math.min(1, q.t / q.d); for (let i = 1; i < 5; i++) { const v = Math.max(0, u - i * .16); put(figure({ ...H, x: lerp(q.a[0], q.b[0], v), y: lerp(q.a[1], q.b[1], v), tail: H.tail.map(p => [p[0] - (H.x - lerp(q.a[0], q.b[0], v)), p[1] - (H.y - lerp(q.a[1], q.b[1], v))]), glow: .7 }, t), { alpha: .34 - i * .06, lead: 0 }); } streak([[q.a[0], q.a[1], 1, .2], [H.x, H.y, 12, 1]], [.8, .95, 1], 1.6); } const fig = figure(H, t); edge(fig, HERO, blink ? .5 : 1.0, .035, blink ? .35 : 1); put(fig, { ...(blink ? { alpha: .35 } : {}), lift: .035 }); }
  const A = S.aim; if (A && !H.dash && !H.gone) { const dx = A[0] - H.x, dy = A[1] - H.y, d = Math.hypot(dx, dy) || 1, L = cl(d, 130, REACH), c = H.breath >= 1 ? [.85, 1, 1] : [1, .25, .2], e = [H.x + dx / d * L, cl(H.y + dy / d * L, TOP, BOTTOM)], ex = e[0] - H.x, ey = e[1] - H.y, M = Math.hypot(ex, ey) || 1; for (let s = 90; s < M - 12; s += 24) { const o = (fx.t * 70) % 24, u = Math.min(M - 12, s + o), v = Math.min(M - 12, u + 13); streak([[H.x + ex / M * u, H.y + ey / M * u, 2.6, .9], [H.x + ex / M * v, H.y + ey / M * v, 2.6, .9]], c, 1.5); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; streak([[e[0] + Math.cos(a) * 12, e[1] + Math.sin(a) * 12, 2.4], [e[0] + Math.cos(b) * 12, e[1] + Math.sin(b) * 12, 2.4]], c, 1.5); } }
  if (S.mode === 'title' && !A && !S.finished) { const u = (fx.t * .55) % 1.7, c = Math.atan2(395 - H.y, 675 - H.x), k = cl((u - .15) / .5, 0, 1), al = .55 * Math.min(1, (1.7 - u) * 2); if (Math.abs(H.x - 675) > 200) for (let s = 110; s < 110 + 330 * k; s += 26) streak([[H.x + Math.cos(c) * s, H.y + Math.sin(c) * s, 3, al], [H.x + Math.cos(c) * (s + 13), H.y + Math.sin(c) * (s + 13), 3, al]], [.85, 1, 1], 1.4); }
  for (const s of S.sparks) { const u = 1 - s.t / s.d, l = Math.hypot(s.vx, s.vy) * .035 + 3, a = Math.atan2(s.vy, s.vx); streak([[s.x - Math.cos(a) * l, s.y - Math.sin(a) * l, .4, u], [s.x, s.y, s.w, u]], s.c, 2); }
  // those out of sight show as a glint at the edge
  if (S.mode === 'play') for (const e of S.foes) { const [u, v] = project(e.x, e.y); if (u < .02 || u > .98) { const th = Math.sign(e.x - H.x), x = view.cam + th * 840; dot(x, e.y, 26, GLOW[e.k], 1.2 * (e.st === 'wind' ? 1.6 : .8)); } }
  const h = project(H.x, H.y); render([cl(h[0], .25, .75), cl(h[1], .25, .75)]);
}
const NEEDLE = pane([[34, 0], [6, -6], [-22, 0], [6, 6]], [1, .85, .5]);
