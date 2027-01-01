// The poppy lamp: wind. It pushes everything one way, and carries your cut far or hardly at all.
import { TAU, R, cl, lerp, ease, mat, rigid, pane, path, pal } from './geom.js';
import { TOP, BOTTOM, view, light, project, wrapD } from './lamp.js';
import { fx, drawPanes, contour, band as ribbon, streak, lampAt, shadeAt, flick } from './gfx.js';
import { mantisFig, POD } from './bugs.js';
import { play, band } from './sound.js';
import { S, RAD, DARK, FOE, later, say, hurt, spawn, frag, spray, world, distTo, finale, crumble, edge, put, pace } from './fight.js';

export const G = { n: {}, wind: 0, dir: 1, st: 'calm', t: 0, force: 0, pods: [], petals: [], boss: null };
export const clearField = () => Object.assign(G, { wind: 0, dir: Math.random() < .5 ? 1 : -1, st: 'calm', t: 1.6, force: 0, pods: [], boss: null });
let told = {}; export const forgetField = () => { told = {}; };
const count = k => { G.n[k] = (G.n[k] || 0) + 1; }, tell = (k, s, t = 3.2) => { if (!told[k]) { told[k] = 1; say(s, t); } }, STEM = [.42, .62, .24], GROUND = 782;
// How far a cut goes in this direction, compared to still air.
export const windReach = (dx, dy) => { const c = dx / (Math.hypot(dx, dy) || 1) * G.wind; return 1 + c * (c > 0 ? .8 : .5); };
const PUSH = { hornet: 210, moth: 170, midge: 130, wasp: 90, hopper: 40, beetle: 12, nest: 0 };

export function windStep(dt) {
  G.t += dt; const on = (S.mode === 'play' || S.mode === 'boss') && !S.over;
  if (G.force > 0) { G.force -= dt; G.st = 'blow'; G.t = 1.6; } else if (!on) { G.st = 'calm'; G.t = 0; }
  else if (G.st === 'calm' && G.t > 3.4) { G.st = 'tell'; G.t = 0; G.dir = Math.random() < .7 ? -G.dir : G.dir; play('gust'); }
  else if (G.st === 'tell' && G.t > .9) { G.st = 'blow'; G.t = 0; count('gusts'); tell('wind', 'With the wind your cut goes much further', 3.4); }
  else if (G.st === 'blow' && G.t > 3.4) { G.st = 'calm'; G.t = 0; }
  G.wind += ((G.st === 'blow' ? G.dir : G.st === 'tell' ? G.dir * .16 : 0) - G.wind) * Math.min(1, dt * 3.4); const w = G.wind, H = S.H;
  if (!H.gone && !H.dash && on) H.x += w * 150 * dt; for (const e of S.foes) if (e.st !== 'wake') e.x += w * (PUSH[e.k] ?? 60) * dt; for (const s of S.shots) s.vx += w * 520 * dt; for (const s of S.sparks) s.vx += w * 1500 * dt; for (const b of S.bits) if (!b.whole) b.vx += w * 900 * dt;
  while (G.petals.length < 30) G.petals.push({ x: view.cam + R(-900, 900), y: R(60, 800), a: R(0, 6), w: R(-1.5, 1.5), v: R(.7, 1.3), s: R(.6, 1.15), p: R(0, 6) });
  for (const p of G.petals) { p.x += (w * 880 * p.v + Math.sin(S.t * 1.3 + p.p) * 26) * dt; p.y += (26 * p.v + Math.sin(S.t * 2.1 + p.p * 3) * (20 + 90 * Math.abs(w))) * dt; p.a += (p.w + w * 7 * p.v) * dt; if (p.x > view.cam + 940) p.x -= 1880; if (p.x < view.cam - 940) p.x += 1880; if (p.y > 850) p.y = 40; if (p.y < 30) p.y = 840; }
}

// ---- pods: their seeds go where the wind goes ----
const head = p => [p.x + G.wind * 46 + Math.sin(S.t * 1.7 + p.ph) * 7, p.y + Math.abs(G.wind) * 14];
export function sow(n) { const H = S.H; G.pods = G.pods.filter(p => Math.abs(p.x - H.x) < 1000); const at = [-540, -260, 240, 510, -400, 380].map(d => H.x + d + R(-50, 50)).filter(x => !G.pods.some(p => Math.abs(p.x - x) < 140)); while (G.pods.length < 3 && at.length) G.pods.push({ x: at.shift(), y: R(500, 640), t: -G.pods.length * .15, ph: R(0, 6), s: R(.95, 1.15) }); }
function openPod(p, d) {
  if (p.dead) return; p.dead = 1; const [x, y] = head(p), w = G.wind; G.pods = G.pods.filter(o => o !== p); crumble(rigid(world([[POD, mat(x, y, w * .3, p.s), { glow: 1.1 }]]), { vx: d[0] * 160, vy: -80 })); play('burst'); play('seeds'); S.shake(7); light.add(x, y, 170); light.flash(x, y, 220, .8); count(Math.abs(w) > .4 ? 'pods in wind' : 'pods in still air');
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + R(-.15, .15), vx = Math.cos(a) * 560 * (1 - .55 * Math.abs(w)) + w * R(900, 1350), vy = Math.sin(a) * 560 * (1 - .4 * Math.abs(w)) - 60; frag(x, y, Math.atan2(vy, vx), Math.hypot(vx, vy), 'amber', { d: .36 + .5 * Math.abs(w), gen: 1, size: R(.6, .9) }); }
  tell('pod', 'Its seeds fly with the wind', 2.8);
}

// ---- the small ones ----
const hop = (e, x, y, d, h, st) => { e.hop = { x0: e.x, y0: e.y, x1: x, y1: cl(y, TOP + 30, BOTTOM - 26), t: 0, d, h }; e.st = st; e.t = 0; e.a = Math.atan2(e.hop.y1 - e.y, x - e.x); play('hop'); };
// Your cut does not get it while it sits ready: it jumps over, and then stands badly for a moment.
export function dodge(e, d) { if (e.k !== 'hopper' || e.st !== 'go' || S.still > 0) return false; const s = (S.H.y - e.y) * d[0] - (S.H.x - e.x) * d[1] > 0 ? -1 : 1; hop(e, e.x - d[1] * s * 210 + d[0] * 40, e.y + d[0] * s * 210 + d[1] * 40, .36, 70, 'dodge'); count('jumped over your cut'); return true; }
export function hopperStep(e, { dt, d, toH, go, face, set, k }) {
  const H = S.H; go(0, 0); k(12);
  if (e.hop) { const h = e.hop; h.t += dt; h.x1 += G.wind * 230 * dt; const u = Math.min(1, h.t / h.d); e.x = lerp(h.x0, h.x1, u); e.y = lerp(h.y0, h.y1, u) - Math.sin(u * Math.PI) * h.h; e.lift = Math.sin(u * Math.PI); if (e.st === 'hit' && d < 46) hurt(e.x, e.y, e.k); if (u >= 1) { e.hop = null; e.lift = 0; spray(e.x, e.y + 14, 6, [.8, .9, .5], 200); set('rest'); } return; }
  if (e.st === 'go') { face(toH, 5); go(toH, d > 420 ? 210 : 40); if (e.cool < 0 && d < 520) { set('wind'); play('wind'); } }
  else if (e.st === 'wind') { face(toH, 8); if (e.t > .52) hop(e, H.x + H.vx * .22, H.y + H.vy * .22, .4, 90, 'hit'); }
  else if (e.t > .85) { set('go'); e.cool = R(.5, 1.2); }
}
export function hornetStep(e, { d, toH, go, face, set, k }) {
  const busy = S.foes.filter(o => o.k === 'hornet' && (o.st === 'wind' || o.st === 'hit')).length;
  if (e.st === 'go') { const w = Math.sin(e.age * 5 + e.ph); face(toH, 9); go(d > 200 ? toH + w * .8 : toH + 1.6 * e.side, 330); if (d < 250 && e.cool < 0 && busy < 2) { set('wind'); play('wind'); } }
  else if (e.st === 'wind') { face(toH, e.t < .26 ? 12 : 1); go(toH + Math.PI, 60); if (e.t > .38) { set('hit'); e.vx = Math.cos(e.a) * 1080; e.vy = Math.sin(e.a) * 1080; } }
  else if (e.st === 'hit') { k(1.8); go(e.a, 420); if (d < 36) hurt(e.x, e.y, e.k); if (e.t > .32) set('rest'); } else { k(4); if (e.t > .3) { set('go'); e.cool = R(.5, 1.3); e.side *= -1; } }
}
export function nestStep(e, { dt, go, k }) {
  go(0, 0); k(12); e.a = -G.wind * .34 + Math.sin(e.age * 1.4) * .05; e.x0 ??= e.x; e.x = e.x0; e.buzz = Math.max(0, (e.buzz || 0) - dt * 2); if (e.cool < 0) { e.cool = 2.3; if (S.foes.filter(o => o.nest === e).length < 3) { e.buzz = 1; play('buzz'); S.foes.push({ k: 'hornet', nest: e, x: e.x, y: e.y + 52, a: Math.PI / 2, st: 'wake', t: .3, age: 0, ph: R(0, 6), vx: 0, vy: 300, s: 1, glow: 0, side: Math.random() < .5 ? 1 : -1, cool: R(.2, .8), open: 0, full: 0 }); } }
}

// ---- the mantis ----
const HIP = 548, sho = Q => [Q.x + Q.dir * 52, Q.y - 112], left = Q => Q.arms.filter(a => a < 2).length;
export function awake() {
  const H = S.H, c = Math.round((H.x - 860) / 1350) * 1350 + 860, own = light.who('mantis').filter(p => Math.abs(wrapD(p.x - c)) < 420); S.mode = 'swallow'; band('hush'); G.pods = []; say('One of the stems turns its head', 3.4); for (let i = 0; i < 5; i++) later(.5 + i * .5, () => { light.flash(c, 300, 120, 1.2); play('hop'); S.shake(2 + i); });
  later(2.2, () => play('swallow')); for (let i = 0; i < 9; i++) later(2.4 + i * .13, () => light.eat(c, 340, 150 + i * 190));
  later(3.7, () => { for (const p of own) { p.hole = 1; p.want = 0; } play('burst'); play('roar'); S.shake(20); light.flash(c, 340, 420, 1.3); spray(c, 340, 50, [.8, 1, .4], 900); S.mode = 'boss'; band('boss');
    const Q = G.boss = { st: 'stand', t: 0, x: c, y: HIP, dir: H.x < c ? -1 : 1, arms: [0, 0], hp: 6, hurt: 0, cool: 1.3, n: 0, turn: 0, wings: 0, low: 0, feet: [], ext: null, leapN: 0 }; for (let i = 0; i < 4; i++) Q.feet.push(foot(Q, i)); });
  later(5.4, () => tell('arms', 'Do not come at her from the front. Let her strike first', 4));
}
const foot = (Q, i) => [Q.x + Q.dir * [142, 74, -104, -206][i], GROUND - (i % 2) * 12 + (Q.y - HIP) * (Q.st === 'air' ? 1 : 0)];
function bossStep(dt) {
  const Q = G.boss, H = S.H; dt *= Math.sqrt(pace()); if (S.mode === 'dead') return; Q.t += dt; Q.hurt = Math.max(0, Q.hurt - dt * 2.6); Q.cool -= dt; const set = st => { Q.st = st; Q.t = 0; }, dx = H.x - Q.x, ph = 2 - left(Q), S0 = sho(Q), ds = Math.hypot(H.x - S0[0], H.y - S0[1]); let low = 0, wings = 0;
  if (Q.st === 'stand') {
    if (dx * Q.dir < -20) { if ((Q.turn += dt) > [.5, .42, .34][ph]) { Q.dir *= -1; Q.turn = 0; } } else { Q.turn = 0; const a = Math.abs(dx); Q.x += Q.dir * (a > 280 ? 210 : a < 150 ? -110 : 0) * dt; }
    if (Q.cool < 0 && S.mode === 'boss') { Q.n++; if (Q.n % 3 === 0 && S.foes.length < 1 + ph) spawn(ph ? 'hopper' : 'hornet'); if (Q.n % 4 === 1 && G.pods.length < 2) sow(); if (ph === 2 || Q.n % 3 === 2 || ds > 460) { set('crouch'); Q.to = [H.x, 0]; play('wind'); } else if (ph === 1 && Q.n % 4 === 3) { set('gale'); G.dir = Q.dir; G.force = 2.3; play('gust'); } else { set('cock'); Q.ext = { i: Q.arms[Q.n % 2] < 2 ? Q.n % 2 : 1 - Q.n % 2, u: 0, to: [H.x, H.y] }; play('wind'); } }
  } else if (Q.st === 'cock') { const e = Q.ext, D = [.62, .52, .5][ph]; if (Q.t < D * .66) { e.to[0] = H.x + H.vx * .1; e.to[1] = H.y + H.vy * .1; if (dx * Q.dir < -40) { Q.ext = null; set('stand'); Q.cool = .25; return; } } const L = Math.hypot(e.to[0] - S0[0], e.to[1] - S0[1]) || 1, r = Math.min(360, L + 50); e.tip = [S0[0] + (e.to[0] - S0[0]) / L * r, S0[1] + (e.to[1] - S0[1]) / L * r]; if (Q.t > D) { set('stuck'); play('swoop'); play('catch'); S.shake(8); if (distTo(H, S0, e.tip) < 40) hurt(...S0, 'mantis'); spray(...e.tip, 12, [1, .85, .4], 420); } }
  else if (Q.st === 'stuck') { Q.ext.u = Math.min(1, Q.ext.u + dt * 14); tell('arm', 'Her arm is out. Cut it', 2.6); if (Q.t > [1.1, .9, .8][ph]) { Q.ext = null; set('stand'); Q.cool = [.7, .45, .3][ph]; } }
  else if (Q.st === 'crouch') { low = 1; if (Q.t < .42) Q.to[0] = H.x + H.vx * .15; Q.warn = Math.min(1, Q.t / .68); if (Q.t > .68) { set('air'); Q.from = Q.x; if ((Q.to[0] - Q.x) * Q.dir < 0) Q.dir *= -1; play('hop'); play('swoop'); } }
  else if (Q.st === 'air') { wings = 1; const u = Math.min(1, Q.t / .5); Q.x = lerp(Q.from, Q.to[0], u); Q.y = HIP - Math.sin(u * Math.PI) * 300; if (u >= 1) { Q.y = HIP; play('burst'); S.shake(16); spray(Q.x, GROUND - 20, 30, [1, .8, .4], 620); light.flash(Q.x, 700, 240, .8); if (Math.hypot(H.x - Q.x, (H.y - (HIP + 40)) * .7) < 150) hurt(Q.x, Q.y, 'mantis'); if (ph === 2 && Q.leapN++ % 3 < 1) { set('crouch'); Q.t = .22; Q.to = [H.x, 0]; } else set('stun'); } }
  else if (Q.st === 'stun') { low = .8; if (Q.t > [.75, .8, 1.1][ph]) { set('stand'); Q.cool = [.4, .3, .15][ph]; } }
  else if (Q.st === 'gale') { wings = 1; if (Q.t > 2.3) { set('stand'); Q.cool = .4; } }
  Q.low += (low - Q.low) * Math.min(1, dt * 11); if (Q.st !== 'air') Q.y = HIP + Q.low * 62; Q.wings += (wings - Q.wings) * Math.min(1, dt * 10);
  Q.step ??= []; for (let i = 0; i < 4; i++) { const f = Q.feet[i], g = foot(Q, i), m = Math.hypot(g[0] - f[0], g[1] - f[1]); if (Q.st === 'air') Q.step[i] = 1; else { if (m > 58) Q.step[i] = 1; if (m < 8) Q.step[i] = 0; if (!Q.step[i]) continue; } const k = Math.min(1, dt * (Q.st === 'air' ? 24 : 15)); f[0] += (g[0] - f[0]) * k; f[1] += (g[1] - f[1]) * k; }
}
const near = (A, E, p, q) => { let m = 1e9; for (let i = 0; i <= 12; i++) m = Math.min(m, distTo({ x: lerp(A[0], E[0], i / 12), y: lerp(A[1], E[1], i / 12) }, p, q)); return m; };
export function cutField(A, E, d, echo) {
  for (const p of G.pods.slice()) { const [x, y] = head(p); if (p.t > .3 && distTo({ x, y }, A, E) < 44) openPod(p, d); }
  const Q = G.boss; if (!Q || Q.st === 'air' || Q.hurt > .55) return 0; const ph = 2 - left(Q), front = d[0] * Q.dir < -.25, open = Q.st === 'stuck' || Q.st === 'stun' || Q.st === 'gale';
  const arm = Q.st === 'stuck' && Q.ext && near(A, E, sho(Q), Q.ext.tip) < 44, body = near(A, E, [Q.x - Q.dir * 120, Q.y + 26], [Q.x + Q.dir * 66, Q.y - 150]) < 66; if (!arm && !body) return 0;
  if (ph < 2 && (arm || open)) { lop(Q, d, arm ? Q.ext.i : Q.arms.findIndex(a => a < 2)); return 2; }
  if (ph === 2 && (open || !front)) { if (--Q.hp <= 0) { G.boss = null; G.force = 0; finale(Q.x, Q.y - 40, world(mantisFig({ ...Q, glow: 1.15 }, S.t)), A, E, d, 110); return 3; } strike(Q, d); spray(Q.x, Q.y - 60, 40, [.8, 1, .4], 760); const run = Q.x + d[0] * 420; Q.st = 'crouch'; Q.t = .3; Q.to = [run, 0]; return 2; }
  if (!front) { Q.st = 'stun'; Q.t = 0; Q.ext = null; Q.hurt = .5; play('clang'); S.shake(10); spray(Q.x, Q.y - 40, 20, [.8, 1, .4], 560); return 1; }
  if (echo) return 0; const H = S.H; play('catch'); S.stop = .16; S.shake(14); H.inv = 0; if (ph < 2) hurt(Q.x + Q.dir * 60, Q.y - 100, 'mantis'); else play('clang'); count('caught from the front'); tell('front', 'She catches you from the front. Go around, or let her strike', 3.6); return 'clang';
}
const strike = (Q) => { Q.hurt = 1; Q.ext = null; S.stop = .15; S.shake(18); S.big = .3; play('roar'); light.add(Q.x, Q.y - 60, 300); light.flash(Q.x, Q.y - 60, 300, .8); };
// First the claw, then the whole arm.
function lop(Q, d, i) {
  const off = mantisFig({ ...Q, glow: 1 }, S.t).filter(p => p[3] === i && (Q.arms[i] ? 1 : p[4] > 1)); for (const p of off) S.bits.push(rigid(world([p]), { vx: d[0] * 220 + R(-90, 90), vy: d[1] * 160 - R(140, 300), w: R(-5, 5), hot: .9, hold: .5, whole: 1 }));
  Q.arms[i]++; Q.hp--; strike(Q); const t = Q.x + (S.H.x > Q.x ? -1 : 1) * 260; Q.st = 'crouch'; Q.t = .36; Q.to = [t, 0]; if (!left(Q)) later(.7, () => say('No arms left. Cut her from behind, or when she lands', 3.4));
}

// ---- one step ----
export function fieldStep(dt) { if (S.still > 0) return; windStep(dt); for (const p of G.pods) p.t += dt; if (G.boss) bossStep(dt); }

// ---- drawing ----
const PETAL = [0, 1, 2].map(i => [pane(path('M-13 2 C-12 -9 -3 -15 5 -13 L8 -8 L13 -9 C18 -2 15 8 8 12 C0 15 -10 11 -13 2'), pal('b01c1c c42420 98141c')[i * 3 + 1])]);
export function shadeField() { const Q = G.boss; if (Q?.st === 'crouch') { shadeAt(Q.to[0], 640, 190 * (.5 + .5 * Q.warn || .5), .8); } }
export function drawGust(t) { const w = G.wind, a = Math.abs(w);
  if (a > .08) for (let i = 0; i < 16; i++) { const v = 1500 + (i * 137) % 500, x = ((t * v * Math.sign(w) + i * 431) % 1900 + 1900) % 1900 - 950 + view.cam, y = 90 + (i * 197) % 690, L = (190 + (i * 53) % 160) * Math.sign(w), b = Math.sin(t * 3 + i) * 12; streak([[x - L, y, .4, 0], [x - L * .5, y + b, 2.8, a * .7], [x, y, .5, a * .7]], [.92, 1, .82], 1.1); }
}
export function drawField(t) {
  const w = G.wind, a = Math.abs(w); G.petals.forEach((p, i) => { const m = mat(p.x, p.y, p.a, p.s, p.s * (.45 + .55 * Math.abs(Math.sin(t * 2.2 * p.v + p.p)))); drawPanes(PETAL[i % 3], m, { glow: .3 + .22 * a, alpha: .85, lead: 1.4, lift: .03 }); });
  drawGust(t);
  for (const p of G.pods) { const u = ease(cl(p.t * 2, 0, 1)); if (u <= 0) continue; const [x, y0] = head(p), y = lerp(860, y0, u), q = [...Array(8)].map((_, i) => { const s = i / 7; return [lerp(p.x, x, s * s), lerp(860, y + 30, s)]; }); for (const [wd, c, g] of [[13, DARK, 1], [5, STEM, 1]]) for (let i = 0; i < 7; i++) ribbon(...q[i], ...q[i + 1], wd, c, g, .4, .014, .95); lampAt(x, y, 120, [1, .84, .4], .4, .8); const m = mat(x, y, w * .3, p.s * u); contour(POD, m, 15, DARK, 1, .4, .02); contour(POD, m, 3.4, [1, .84, .4], 1.3, .62, .02); drawPanes(POD, m, { glow: .95, lead: 1.8 }); }
  const Q = G.boss; if (!Q) return; const wd = Q.st === 'cock' ? cl(Q.t / .5, 0, 1) : Q.st === 'crouch' ? Q.warn : 0, hot = .5 + .5 * flick(t * 46), soft = Q.st === 'stuck' || Q.st === 'stun' || Q.st === 'gale';
  lampAt(Q.x, Q.y - 70, 270, soft ? [1, .8, .4] : [1, .4, .2], .3 + wd * .3 + Q.hurt * .5, .85);
  if (Q.st === 'cock' && Q.ext.tip) { const s = sho(Q), e = Q.ext.tip; ribbon(...s, ...e, 34, [1, .25, .14], .5 * wd, .1, .015, .5 * wd); streak([[...s, 3, wd], [...e, 5, wd]], [1, .4, .25], 1.8); }
  if (Q.st === 'crouch') { const r = lerp(260, 140, ease(Q.warn || 0)), x = Q.to[0], y = 650; for (let i = 0; i < 40; i++) { const p = i / 40 * TAU, v = (i + 1) / 40 * TAU, q = [x + Math.cos(p) * r, y + Math.sin(p) * r * .62, x + Math.cos(v) * r, y + Math.sin(v) * r * .62]; ribbon(...q, 13, DARK, 1, .4, .03, .9); ribbon(...q, 5.5, FOE, 2.4, .55, .03, 1); } }
  const f = mantisFig({ ...Q, cock: Q.st === 'cock' ? wd : 0, glow: .66 + wd * .15 + Q.hurt * .25 }, t); edge(f, soft ? [1, .86, .5] : wd ? [1, .35 + .4 * hot, .2 + .4 * hot] : FOE, soft ? 2.2 : 1.35 + wd * 1.4, .03); put(f, { lift: .03, ...(Q.hurt > .6 ? { hot: Q.hurt * .1 } : {}) });
  const [u] = project(Q.x, Q.y); if (u < .02 - view.side || u > .98 + view.side) { const sd = Math.sign(Q.x - view.cam), X = view.cam + sd * (740 + view.side * 2600); for (const k of [0, 34]) for (const v of [-40, 40]) streak([[X - sd * (k + 26), Q.y - 60 + v, 1, .9], [X - sd * k, Q.y - 60, 9, .9]], FOE, 2.1); }
}
