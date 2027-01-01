// The autumn lamp: threads that hold you and that your blade goes through, what hangs from them, and the spiders.
import { TAU, R, cl, lerp, ease, turn, angle, app, rigid, pane, path, facet, pal, mat, circ } from './geom.js';
import { TOP, BOTTOM, view, light, project, wrapD } from './lamp.js';
import { fx, drawPanes, contour, band as ribbon, streak, dot, lampAt, flick } from './gfx.js';
import { figure, queenFig } from './bugs.js';
import { play, band } from './sound.js';
import { S, RAD, GLOW, DARK, FOE, later, say, hurt, shoot, spawn, kill, score, sever, crumble, spray, world, distTo, finale, edge, put, pace, nearest } from './fight.js';

export const W = { n: {}, threads: [], hang: [], whips: [], allies: [], queen: null, stuck: null, free: 0 };
export const clearWeb = () => { W.threads = []; W.hang = []; W.whips = []; W.allies = []; W.queen = null; W.stuck = null; W.free = 0; };
const SILK = [.80, .92, 1], GOLD = [1, .74, .30], GROUND = BOTTOM - 8;
const thread = (a, b, o = {}) => { const t = { a, b, g: 0, d: .5, sag: R(6, 16), ph: R(0, 6), ...o }; W.threads.push(t); return t; };
const crossing = (A, B, a, b) => { const rx = B[0] - A[0], ry = B[1] - A[1], sx = b[0] - a[0], sy = b[1] - a[1], q = rx * sy - ry * sx; if (Math.abs(q) < 1e-6) return -1; const t = ((a[0] - A[0]) * sy - (a[1] - A[1]) * sx) / q, u = ((a[0] - A[0]) * ry - (a[1] - A[1]) * rx) / q; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : -1; };
const tip = t => [lerp(t.a[0], t.b[0], ease(t.g)), lerp(t.a[1], t.b[1], ease(t.g))];

// ---- what is hung up before a wave ----
export function dress(n) {
  const H = S.H; W.threads = W.threads.filter(t => Math.abs(t.b[0] - H.x) < 1000); W.hang = W.hang.filter(h => Math.abs(h.p[0] - H.x) < 1000);
  const slots = [-560, -290, 250, 520, -120, 120].map(d => H.x + d + R(-50, 50)).filter(x => !W.hang.some(h => Math.abs(h.p[0] - x) < 150) && Math.abs(x - H.x) > 90), drops = W.hang.filter(h => h.k === 'dew').length;
  for (let i = drops; i < (n ? 3 : 2) && slots.length; i++) hang('dew', slots.shift(), R(210, 330), i * .15);
  if (n > 0 && !W.hang.some(h => h.k === 'cocoon') && slots.length) hang('cocoon', slots.shift(), R(260, 400), .5);
  for (let i = W.threads.filter(t => !t.hang).length; i < 1 + (n > 1); i++) { const x = H.x + (i ? -1 : 1) * R(180, 420), y = R(300, 560); thread([x - R(150, 230), y - R(60, 150)], [x + R(150, 230), y + R(60, 150)], { t: -i * .2 }); }
}
function hang(k, x, y, t = 0) { const p = [x, TOP], h = { k, p, x, len: y - 20, t: -t, ph: R(0, 6), a: 0, vy: 0, r: k === 'dew' ? 40 : 44 }; h.th = thread([x, 20], p, { hang: h, sag: 0 }); W.hang.push(h); }

// When the wave is over everything comes down.
const count = k => { W.n[k] = (W.n[k] || 0) + 1; };
export const strip = () => { for (const t of W.threads.slice()) snap(t, R(.2, .8), 0); for (const h of W.hang) h.fall = 1; };

// ---- cutting ----
export function snap(t, u = .5, gain = 1) {
  if (t.dead) return; t.dead = 1; const e = tip(t), c = [lerp(t.a[0], e[0], u), lerp(t.a[1], e[1], u)]; for (const [o, L] of [[t.a, u], [e, 1 - u]]) if (L > .08) W.whips.push({ t: 0, pts: [...Array(8)].map((_, i) => { const x = lerp(o[0], c[0], i / 7), y = lerp(o[1], c[1], i / 7); return [x, y, x + R(-5, 5), y + 3]; }), l: Math.hypot(c[0] - o[0], c[1] - o[1]) / 7, free: o === e && (t.hang || t.own) });
  if (W.stuck?.th === t) W.stuck = null; if (t.hang) { t.hang.fall = 1; t.hang.th = null; } if (t.own) { count('droppers cut loose'); t.own.st = 'falling'; t.own.t = 0; t.own.vy = 60; t.own.line = null; } if (t.spin) t.spin.job = null; if (t.web) { light.add(c[0], c[1], 150); S.H.breath = Math.min(3, S.H.breath + .5 * gain); }
  play('snap'); spray(c[0], c[1], 5, SILK, 260); light.flash(c[0], c[1], 90, .5);
}
// Everything of silk that the blade meets. Returns the number of enemies hit through it.
export function cutWeb(A, E, d, echo) {
  let n = 0; for (const t of W.threads) if (!t.dead && t.g > .25) { const u = crossing(A, E, t.a, tip(t)); if (u >= 0) { snap(t, u); n++; } } W.threads = W.threads.filter(t => !t.dead);
  for (const h of W.hang.slice()) if (h.t > .3 && distTo({ x: h.p[0], y: h.p[1] }, A, E) < h.r + 8) open(h, d); if (!echo && n) S.stop = Math.max(S.stop, .03);
  return W.queen ? queenHit(A, E, d, echo) : 0;
}
// A drop bursts and takes everything around it along. A cocoon lets out what was caught in it.
function open(h, d = [0, 1]) {
  if (h.dead) return; h.dead = 1; const [x, y] = h.p; if (h.th) { h.th.hang = null; snap(h.th, .98); } W.hang = W.hang.filter(o => o !== h);
  crumble(rigid(world([[h.k === 'dew' ? DEW : COCOON, mat(x, y, h.a, 1), { glow: 1.3 }]]), { vx: d[0] * 160, vy: h.vy * .2 })); spray(x, y, 26, h.k === 'dew' ? GOLD : SILK, 640); light.flash(x, y, 280, 1);
  if (h.k === 'dew') { play('burst'); S.shake(9); light.add(x, y, 230); W.whips.push({ ring: [x, y], t: 0 }); let n = 0; for (const e of S.foes) if (!e.dead && Math.hypot(e.x - x, e.y - y) < 150 + RAD[e.k] * .6) { const q = [e.x - x, e.y - y], L = Math.hypot(...q) || 1, c = [q[0] / L, q[1] / L]; count('killed by drops'); kill(e, [e.x - c[1] * 60, e.y + c[0] * 60], [e.x + c[1] * 60, e.y - c[0] * 60], [c[1], -c[0]], 1); n++; } S.foes = S.foes.filter(e => !e.dead); if (n) score(n, .5); const Q = W.queen; if (Q && Q.st === 'web' && Math.hypot(Q.p[0] - x, Q.p[1] - y) < 230) { const t = W.threads.find(o => o.web && !o.dead); if (t) snap(t, .3); } }
  else { play('free'); light.add(x, y, 130); W.allies.push({ x, y, vx: R(-120, 120), vy: -260, n: 3, t: 0, ph: R(0, 6), tail: [] }); if (!told.ally) { told.ally = 1; say('It fights for you now', 2.6); } }
}
let told = {}; export const forget = () => { told = {}; };

// ---- the small ones ----
// Walks the glass and leaves threads across your way. When you come near, it jumps.
export function spiderStep(e, { dt, d, toH, go, face, set, k }) {
  const H = S.H; if (e.st === 'go') {
    if (e.job) { const j = e.job, dx = j.to[0] - e.x, dy = j.to[1] - e.y, q = Math.hypot(dx, dy); face(Math.atan2(dy, dx), 9); go(Math.atan2(dy, dx), 330); k(9); if (q < 26 || e.t > 2.6) { if (j.th) { j.th.b = [e.x, e.y]; j.th.spin = null; j.th.g = 1; } e.job = null; e.t = 0; e.cool = R(.3, .8); } return; }
    face(toH, 5); go(d > 300 ? toH + Math.sin(e.age * 2 + e.ph) * .7 : toH + 1.7 * e.side, d > 300 ? 230 : 150);
    if (e.cool < 0) { if (d < 330 && Math.random() < .6) { set('wind'); play('wind'); } else if (W.threads.filter(t => !t.web && !t.hang && !t.own).length < 7) { const a = toH + R(-.35, .35), L = cl(d + R(170, 300), 300, 640), to = [e.x + Math.cos(a) * L, cl(e.y + Math.sin(a) * L, TOP + 20, BOTTOM - 20)]; e.t = 0; e.job = { to, th: thread([e.x, e.y], e.p, { spin: e, g: 1, sag: 10 }) }; play('silk'); } else e.cool = .6; }
  } else if (e.st === 'wind') { face(Math.atan2(H.y - e.y, H.x - e.x), e.t < .4 ? 10 : 1); go(toH + Math.PI, 60); if (e.t > .5) { set('hit'); e.vx = Math.cos(e.a) * 1080; e.vy = Math.sin(e.a) * 1080; } }
  else if (e.st === 'hit') { k(1.4); go(e.a, 420); if (d < 44) hurt(e.x, e.y, e.k); if (e.t > .36) set('rest'); } else { k(4); if (e.t > .5) { set('go'); e.cool = R(.5, 1.2); e.side *= -1; } }
}
// Hangs above you from its own thread, and lets itself drop.
export function dropperStep(e, { dt, go, set, k, vel }) {
  const H = S.H, dx = H.x - e.x; e.a = turn(e.a, Math.PI / 2, Math.min(1, dt * 8)); if (!e.line && e.st !== 'falling') { e.line = thread([e.x, 20], e.p, { own: e, g: 1, sag: 0 }); } if (e.line) e.line.a[0] += (e.x - e.line.a[0]) * Math.min(1, dt * 6);
  if (e.st === 'go') { k(6); vel(cl(dx * 3 + H.vx * .3, -380, 380), cl((TOP + 34 - e.y) * 4, -400, 200)); if (Math.abs(dx) < 44 && e.cool < 0 && e.y < TOP + 90) { set('wind'); play('wind'); } }
  else if (e.st === 'wind') { k(8); go(0, dx * 1.2); if (e.t > .46) { set('hit'); e.low = Math.min(BOTTOM - 24, H.y + 110); play('drop'); } }
  else if (e.st === 'hit') { k(30); go(Math.PI / 2, 1350); if (Math.abs(dx) < 46 && Math.abs(H.y - e.y) < 50) hurt(e.x, e.y, e.k); if (e.y >= e.low || e.t > .8) set('rest'); }
  else if (e.st === 'rest') { k(7); go(0, Math.sin(e.age * 5) * 60); if (Math.hypot(dx, H.y - e.y) < 40) hurt(e.x, e.y, e.k); if (e.t > 1.15) set('climb'); }
  else if (e.st === 'climb') { k(5); go(-Math.PI / 2, 330); if (e.y < TOP + 40) { set('go'); e.cool = R(.3, .9); } }
}

// ---- one step ----
export function webStep(dt, rt) {
  const H = S.H, fight = S.mode === 'play' || S.mode === 'boss'; W.free -= dt; for (const e of S.foes) { e.p ??= [0, 0]; e.p[0] = e.x; e.p[1] = e.y; }
  for (const t of W.threads) { t.t = (t.t || 0) + dt; if (t.t > 0 && t.g < 1) { if (!t.g) play('silk'); t.g = Math.min(1, t.g + dt / t.d); } if ((t.own && (t.own.dead || !S.foes.includes(t.own))) || (t.spin && (t.spin.dead || !S.foes.includes(t.spin)))) { t.own = t.spin = null; snap(t, .5); } }
  // falling
  for (const e of S.foes) if (e.st === 'falling') { e.vy += 2600 * dt; e.y += e.vy * dt; e.a += dt * 9; for (const o of S.foes) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) < 74) { kill(o, [o.x - 60, o.y], [o.x + 60, o.y], [1, 0], 1); score(1, .5); } if (e.y > GROUND) { e.y = GROUND; kill(e, [e.x - 60, e.y], [e.x + 60, e.y], [1, 0], 1); score(1, 1); play('burst'); } }
  for (const h of W.hang.slice()) {
    h.t += dt; if (h.fall) { h.vy += 2600 * dt; h.p[1] += h.vy * dt; h.a += dt * 1.5; const hit = S.foes.some(e => !e.dead && Math.hypot(e.x - h.p[0], e.y - h.p[1]) < h.r + RAD[e.k] * .8); if (hit || h.p[1] > GROUND) open(h); continue; }
    const g = h.th ? ease(h.th.g) : 1, sw = Math.sin(h.t * 1.3 + h.ph) * .07; h.p[0] = h.x + Math.sin(sw) * h.len * g; h.p[1] = 20 + Math.cos(sw) * h.len * g; h.a = -sw + (h.k === 'cocoon' ? Math.sin(h.t * 17) * .05 * (Math.sin(h.t * 1.7) > .3 ? 1 : .1) : 0);
  }
  W.threads = W.threads.filter(t => !t.dead);
  // flying into a thread
  if (W.stuck) { const s = W.stuck; s.t += dt * (S.move[0] || S.move[1] ? 1.5 : 1); H.vx *= Math.pow(.0004, dt); H.vy *= Math.pow(.0004, dt); if (H.dash || H.gone || s.th.dead) { W.stuck = null; W.free = .3; } else if (s.t > 1.5) { snap(s.th, s.u, 0); W.stuck = null; W.free = .6; } }
  else if (fight && !H.dash && !H.gone && W.free < 0 && H.inv < .1) for (const t of W.threads) if (t.g >= 1 && !t.own && !t.hang && !(t.spin && Math.hypot(t.spin.x - H.x, t.spin.y - H.y) < 90)) { const e = tip(t); if (distTo(H, t.a, e) < 13) { const L = Math.hypot(e[0] - t.a[0], e[1] - t.a[1]) || 1; W.stuck = { th: t, t: 0, u: cl(Math.hypot(H.x - t.a[0], H.y - t.a[1]) / L, .05, .95) }; H.vx *= .1; H.vy *= .1; play('stick'); count('you held'); if (!told.stick) { told.stick = 1; say('Threads hold you. Cut yourself loose', 3.2); } break; } }
  // wasps do not look where they are going either
  for (const e of S.foes) if (e.k === 'wasp' && e.st === 'hit') { const p = [e.x, e.y], q = [e.x - e.vx * dt * 1.5, e.y - e.vy * dt * 1.5]; for (const t of W.threads) if (!t.own && !t.web && !t.hang && t.g >= 1 && crossing(q, p, t.a, tip(t)) >= 0) { e.st = 'stuck'; count('wasps caught'); e.t = 0; e.th = t; e.vx = e.vy = 0; play('stick'); break; } } else if (e.st === 'stuck') { if (e.t > 2 || e.th.dead) { if (!e.th.dead) snap(e.th, .5, 0); e.st = 'rest'; e.t = 0; } }
  for (const w of W.whips) { w.t += dt; if (w.pts) w.pts.forEach((p, i) => { if (!i && !w.free) return; const x = p[0], y = p[1]; p[0] += (p[0] - p[2]) * .965; p[1] += (p[1] - p[3]) * .965 + 1900 * dt * dt; p[2] = x; p[3] = y; }); if (w.pts) for (let k = 0; k < 4; k++) for (let i = 1; i < w.pts.length; i++) { const a = w.pts[i - 1], b = w.pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, q = (L - w.l * (1 - Math.min(.5, w.t * .8))) / L; if (i > 1 || w.free) { a[0] += dx * q * .5; a[1] += dy * q * .5; b[0] -= dx * q * .5; b[1] -= dy * q * .5; } else { b[0] -= dx * q; b[1] -= dy * q; } } } W.whips = W.whips.filter(w => w.t < (w.ring ? .45 : 1.1));
  for (const a of W.allies) { a.t += dt; const e = nearest(a.x, a.y, 900, o => o.st !== 'wake'), t = !e && W.queen?.st === 'web' ? W.threads.find(o => o.web && o.g >= 1) : null, m = t && tip(t), g = e ? [e.x, e.y] : t ? [(t.a[0] + m[0]) / 2, (t.a[1] + m[1]) / 2] : [H.x + Math.cos(a.t * 2 + a.ph) * 110, H.y - 60 + Math.sin(a.t * 3) * 50], dx = g[0] - a.x, dy = g[1] - a.y, d = Math.hypot(dx, dy) || 1, v = e || t ? 560 : 260, q = Math.min(1, dt * 4.5); a.vx += (dx / d * v - a.vx) * q; a.vy += (dy / d * v - a.vy) * q; a.x += a.vx * dt; a.y += a.vy * dt; a.tail.unshift([a.x, a.y]); if (a.tail.length > 14) a.tail.pop(); if (e && d < RAD[e.k] + 6) { const c = [a.vx / v, a.vy / v]; kill(e, [e.x - c[0] * 60, e.y - c[1] * 60], [e.x + c[0] * 60, e.y + c[1] * 60], c, 1); score(1, .34); count('killed by allies'); a.n--; } else if (t && d < 24) { snap(t, .5, .3); a.n--; } if (a.n <= 0 || a.t > 16) { a.dead = 1; spray(a.x, a.y, 30, GOLD, 480); light.add(a.x, a.y, 190); play('free'); } } W.allies = W.allies.filter(a => !a.dead); S.foes = S.foes.filter(e => !e.dead);
  if (W.queen && !(S.still > 0)) queenStep(dt);
}
// Shards go through silk too.
export const shardWeb = (a, b) => { for (const t of W.threads) if (!t.dead && t.g > .3) { const u = crossing(a, b, t.a, tip(t)); if (u >= 0) snap(t, u, .3); } for (const h of W.hang.slice()) if (h.t > .5 && !h.fall && distTo({ x: h.p[0], y: h.p[1] }, a, b) < h.r) open(h); W.threads = W.threads.filter(t => !t.dead); };

// ---- the spider from the picture ----
const LEG = [.42, .95, 1.75, 2.45], CY = 345;
export function arrive() {
  const H = S.H, c = Math.round((H.x - 675) / 1350) * 1350 + 675, own = light.who('queen').filter(p => Math.abs(wrapD(p.x - c)) < 400); S.mode = 'swallow'; band('hush'); clearWeb(); say('Something in the picture moves', 3.4); for (let i = 0; i < 6; i++) later(.4 + i * .42, () => { light.flash(c, 320, 130, 1.2); play(i % 2 ? 'shards' : 'silk'); S.shake(3 + i); });
  later(2.2, () => play('swallow')); for (let i = 0; i < 9; i++) later(2.4 + i * .13, () => light.eat(c, 330, 150 + i * 190)); later(3.7, () => {
    for (const p of own) { p.hole = 1; p.want = 0; } play('burst'); play('roar'); S.shake(20); light.flash(c, 330, 340, 1.4); spray(c, 330, 50, [1, .5, .3], 900); S.mode = 'boss'; band('boss');
    const Q = W.queen = { p: [c, 330], c, a: Math.PI / 2, st: 'rise', t: 0, ph: 0, legs: Array(8).fill(1), feet: [], cool: 1.6, cuts: 0, hurt: 0, act: null, n: 0 }; for (let i = 0; i < 8; i++) Q.feet.push(rest(Q, i)); });
}
const rest = (Q, i) => { const sd = i < 4 ? 1 : -1, a = Q.a + LEG[i % 4] * sd, L = [205, 180, 175, 200][i % 4]; return [Q.p[0] + Math.cos(a) * L, Q.p[1] + Math.sin(a) * L]; };
function spinWeb(Q) { const n = [6, 8, 3][Q.ph], c = Q.c; Q.want = n; for (let i = 0; i < n; i++) strand(Q, i, i * .1); }
function strand(Q, i, delay = 0) { const n = Q.want, c = Q.c, a = Q.ph === 2 ? 0 : (i + .5) / n * TAU + .12, end = Q.ph === 2 ? [c + (i - 1) * 250, 20] : [c + Math.cos(a) * 430, cl(CY + Math.sin(a) * 400, 24, 838)]; thread(end, Q.p, { web: 1, i, t: -delay, sag: 4 }); }
function queenStep(dt) {
  const Q = W.queen, H = S.H; dt *= Math.sqrt(pace()); Q.t += dt; Q.hurt = Math.max(0, Q.hurt - dt * 2.4); Q.cool -= dt; const P = Q.p, dx = H.x - P[0], dy = H.y - P[1], d = Math.hypot(dx, dy) || 1, toH = Math.atan2(dy, dx), set = st => { Q.st = st; Q.t = 0; }, mine = W.threads.filter(t => t.web);
  if (Q.st === 'rise') { P[0] += (Q.c - P[0]) * Math.min(1, dt * 3); P[1] += ((Q.ph === 2 ? 330 : CY) - P[1]) * Math.min(1, dt * 3); Q.a = turn(Q.a, Math.PI / 2, Math.min(1, dt * 4)); if (Q.t > .9) { set('web'); spinWeb(Q); play('silk'); Q.cool = 1.1; Q.fix = 4; if (!told.queen) { told.queen = 1; say('Cut the threads that carry her', 3.6); } if (Q.ph) for (let i = 0; i < Q.ph; i++) spawn(i ? 'dropper' : 'spider'); } }
  else if (Q.st === 'web') {
    const swing = Q.ph === 2 ? Math.sin(Q.t * 1.5) * 300 * Math.min(1, Q.t / 2) : 0; let gx = Q.c + swing, gy = Q.ph === 2 ? 345 - Math.abs(swing) * .16 : CY; if (mine.length && Q.ph < 2) { let u = 0, v = 0; for (const t of mine) { const x = t.a[0] - Q.c, y = t.a[1] - CY, L = Math.hypot(x, y); u += x / L; v += y / L; } gx += u * 26; gy += v * 26 + (Q.want - mine.length) * 5; }
    P[0] += (gx - P[0]) * Math.min(1, dt * 6); P[1] += (gy + Math.sin(Q.t * 2) * 6 - P[1]) * Math.min(1, dt * 6); Q.a = turn(Q.a, toH, Math.min(1, dt * 1.6));
    if (Q.t > 1.4 && mine.length <= [1, 2, 0][Q.ph]) { set('fall'); Q.vy = -120; Q.act = null; for (const t of mine) snap(t, R(.2, .8), 0); play('roar'); S.big = .4; S.shake(10); return; }
    if ((Q.fix -= dt) < 0 && mine.length < Q.want && Q.ph < 2) { const i = [...Array(Q.want).keys()].find(k => !mine.some(t => t.i === k)); strand(Q, i); play('silk'); Q.fix = 3; }
    if (!Q.act && Q.cool < 0 && S.mode === 'boss') { Q.n++; Q.act = d < 380 && Q.ph < 2 && Q.n % 3 ? { k: 'stab', t: 0, to: [H.x + H.vx * .18, H.y + H.vy * .18], leg: Math.sin(angle(Q.a, toH)) > 0 ? 0 : 4 } : { k: 'spit', t: 0 }; play('wind'); if (Q.n % 5 === 4 && S.foes.length < 2 + Q.ph) spawn(Math.random() < .5 ? 'spider' : 'wasp'); if (Q.n % 4 === 2 && !W.hang.length) hang('dew', Q.c + (H.x < Q.c ? -1 : 1) * R(150, 210), R(170, 210)); }
  } else if (Q.st === 'fall') { Q.vy += 2300 * dt; P[1] += Q.vy * dt; Q.a = turn(Q.a, -Math.PI / 2, Math.min(1, dt * 7)); if (P[1] > 690) { P[1] = 690; set('stun'); Q.took = 0; play('burst'); S.shake(22); light.flash(P[0], 720, 320, 1); spray(P[0], 760, 40, GOLD, 700); for (const e of S.foes) if (Math.hypot(e.x - P[0], e.y - P[1]) < 130) { kill(e, [e.x - 60, e.y], [e.x + 60, e.y], [1, 0], 1); } if (!told.belly) { told.belly = 1; say('Now cut her', 2.4); } } }
  else if (Q.st === 'stun') { P[1] = 690 + Math.sin(Q.t * 30) * 3; if (Q.t > 3.1 || Q.took >= 2) { if (Q.took) Q.ph++; set(Q.ph === 2 || !Q.took ? 'rise' : 'hunt'); Q.lunges = 0; play('roar'); } }
  else if (Q.st === 'hunt') { // on foot
    if (!Q.act) { Q.a = turn(Q.a, toH, Math.min(1, dt * 5)); const v = d > 260 ? 300 : 0; P[0] += Math.cos(Q.a) * v * dt; P[1] += Math.sin(Q.a) * v * dt; if (Q.t > .8) { Q.act = { k: 'rush', t: 0 }; play('wind'); } } else { const a = Q.act; a.t += dt; if (a.t < .95) { if (a.t < .5) Q.a = turn(Q.a, toH, Math.min(1, dt * 7)); else if (!a.set) { a.set = 1; play('clang'); } P[0] -= Math.cos(Q.a) * 60 * dt; P[1] -= Math.sin(Q.a) * 60 * dt; } else if (a.t < 1.4) { if (!a.go) { a.go = 1; play('roar'); } P[0] += Math.cos(Q.a) * 1150 * dt; P[1] += Math.sin(Q.a) * 1150 * dt; if (d < 80) hurt(P[0], P[1], 'queen'); } else { Q.act = null; Q.t = .2; if (++Q.lunges > 1 + Q.ph) { Q.c = Math.round((P[0] - 675) / 675) * 675 + 675; set('rise'); } } }
    P[1] = cl(P[1], TOP + 40, BOTTOM - 40);
  }
  const a = Q.act; if (a && Q.st === 'web') { a.t += dt; if (a.k === 'spit') { if (a.t > .55) { const m = [1, 2, 2][Q.ph]; for (let i = -m; i <= m; i++) shoot(P[0], P[1], toH + i * .22, 90, 480, 'queen'); play('shoot'); Q.act = null; Q.cool = [1.0, .8, .7][Q.ph]; } } else { const from = rest(Q, a.leg); a.from ??= from; const L = Math.hypot(a.to[0] - P[0], a.to[1] - P[1]) || 1, r = Math.min(400, L + 40); a.hit = [P[0] + (a.to[0] - P[0]) / L * r, P[1] + (a.to[1] - P[1]) / L * r]; if (a.t > .58 && !a.done) { a.done = 1; play('dash'); if (distTo(H, P, a.hit) < 34) hurt(P[0], P[1], 'queen'); } if (a.t > .85) { Q.act = null; Q.cool = [.7, .5, .5][Q.ph]; } } }
  if (d < 82 && Q.st === 'web') hurt(P[0], P[1], 'queen');
  // feet: each stays where it is until it is too far behind
  for (let i = 0; i < 8; i++) { const f = Q.feet[i], g = rest(Q, i); let k = 7; if (Q.st === 'stun' || Q.st === 'fall') { const sd = i < 4 ? 1 : -1, b = Q.a + (LEG[i % 4] + Math.sin(Q.t * 9 + i * 2) * .14) * sd; g[0] = P[0] + Math.cos(b) * 135; g[1] = P[1] + Math.sin(b) * 135; k = 12; } else if (a?.k === 'stab' && i === a.leg) { if (a.t < .58) { const u = Math.min(1, a.t / .3), b = Math.atan2(a.to[1] - P[1], a.to[0] - P[0]) + (i < 4 ? .5 : -.5); g[0] = P[0] + Math.cos(b) * lerp(200, 150, u); g[1] = P[1] + Math.sin(b) * lerp(200, 150, u); k = 14; } else { g[0] = a.hit[0]; g[1] = a.hit[1]; k = 45; } } else { const m = Math.hypot(g[0] - f[0], g[1] - f[1]); Q.step ??= []; if (m > 62) Q.step[i] = 1; if (m < 9) Q.step[i] = 0; if (!Q.step[i] && m < 130) continue; k = 17; } f[0] += (g[0] - f[0]) * Math.min(1, dt * k); f[1] += (g[1] - f[1]) * Math.min(1, dt * k); }
}
function queenHit(A, E, d, echo) {
  const Q = W.queen, P = Q.p; if (distTo({ x: P[0], y: P[1] }, A, E) > 88) return 0;
  if (Q.st !== 'stun') { if (Q.st === 'rise' || Q.st === 'fall') return 0; play('clang'); S.shake(9); spray(P[0] - d[0] * 80, P[1] - d[1] * 80, 24, [1, .9, .6], 700, [-d[0], -d[1]]); if (!told.hard) { told.hard = 1; say('Too hard. Cut the threads that carry her', 3); } return 'clang'; }
  if (Q.took >= 2 || Q.hurt > .55) return 0; const on = Q.legs.map((v, i) => v ? i : -1).filter(i => i >= 0);
  if (!on.length) { W.queen = null; for (const t of W.threads) t.dead = 1; clearWeb(); finale(P[0], P[1], world(queenFig({ ...Q, x: P[0], y: P[1], glow: 1.2 }, S.t).filter(q => !q.legs)), A, E, d, 90); return 3; }
  Q.took++; Q.hurt = 1; const off = [on[0], on.find(i => i >= 4) ?? on[1]].filter(i => i !== undefined), all = queenFig({ ...Q, x: P[0], y: P[1], glow: .9 }, S.t); for (const i of new Set(off)) { Q.legs[i] = 0; const parts = all.filter(q => q[3] === i); if (parts.length) S.bits.push(rigid(world(parts), { vx: d[0] * 260 + R(-90, 90), vy: d[1] * 200 - R(120, 300), w: R(-4, 4), hot: .9, hold: .5, whole: 1 })); }
  S.stop = .15; S.shake(18); S.big = .3; play('roar'); light.add(P[0], P[1], 330); light.flash(P[0], P[1], 300, .8); spray(P[0], P[1], 34, [1, .45, .3], 760); return 2;
}

// ---- drawing ----
const AMB = pal('ffb838 ffd878 f09020 fff0b8'), WHITE = pal('f4ecd8 fff8e8 d8d8e4 e8dcc0');
const DEW = facet('M0 -44 C10 -30 38 -12 38 12 C38 34 20 46 0 46 C-20 46 -38 34 -38 12 C-38 -12 -10 -30 0 -44', 9, AMB, 5), COCOON = facet('M0 -46 C20 -40 32 -14 30 10 C28 36 12 50 0 54 C-12 50 -28 36 -30 10 C-32 -14 -20 -40 0 -46', 11, WHITE, 8), FLY = [...facet(circ(0, 0, 15, 12, 10), 3, AMB, 3), ...facet('M-2 -6 C-16 -34 -44 -34 -46 -20 C-44 -8 -20 -2 -2 -2', 3, WHITE, 4), ...facet('M-2 6 C-16 34 -44 34 -46 20 C-44 8 -20 2 -2 2', 3, WHITE, 6)];
const curve = (a, b, sag, sh = 0) => [...Array(9)].map((_, i) => { const s = i / 8, e = Math.sin(s * Math.PI); return [lerp(a[0], b[0], s), lerp(a[1], b[1], s) + e * (sag + sh)]; });
export function drawWeb(t) {
  const Q = W.queen;
  for (const h of W.threads) { if (h.g <= 0) continue; const e = tip(h), taut = h.web ? 1.5 : 1, held = W.stuck?.th === h, p = curve(h.a, e, h.sag * h.g, Math.sin(t * 2 + h.ph) * 2 + (held ? Math.sin(t * 60) * 4 : 0)), hot = h.web && Q?.st === 'web' ? .5 + .5 * Math.sin(t * 5 + h.i) : 0; for (let i = 0; i < 8; i++) ribbon(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], 11 * taut, DARK, 1, .4, .012, .9); streak(p.map(q => [q[0], q[1], (h.own ? 3 : 4.4) * taut, 1]), h.own ? [1, .62, .42] : h.web ? [1, .80 + .1 * hot, .56] : SILK, 1.25 + hot * .5 + (held ? 1 : 0), .014); if (!h.own && !h.hang) for (const i of [2, 4, 6]) dot(p[i][0], p[i][1], 9, SILK, 1.5, .015); }
  for (const w of W.whips) { const u = 1 - w.t / 1.1; if (w.ring) { const r = 40 + w.t * 330, v = 1 - w.t / .45; for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, b = (i + 1) / 28 * TAU; streak([[w.ring[0] + Math.cos(a) * r, w.ring[1] + Math.sin(a) * r, 9 * v, v], [w.ring[0] + Math.cos(b) * r, w.ring[1] + Math.sin(b) * r, 9 * v, v]], GOLD, 1.8); } } else streak(w.pts.map(p => [p[0], p[1], 2.6 * u + .4, u]), SILK, 1.5, .014); }
  for (const h of W.hang) { const g = h.th ? ease(h.th.g) : 1, m = mat(h.p[0], h.p[1], h.a, Math.max(.01, g)), dew = h.k === 'dew', c = dew ? GOLD : SILK, ps = dew ? DEW : COCOON; lampAt(h.p[0], h.p[1], dew ? 150 : 120, c, .5 * g, .8 * g); contour(ps, m, 15, DARK, 1, .4, .018, g); contour(ps, m, 3.4, c, 1.3, .62, .018, g); drawPanes(ps, m, { glow: dew ? 1.15 + .1 * Math.sin(t * 2 + h.ph) : .72, lead: 1.8, alpha: g }); if (!dew) for (const y of [-22, 0, 22]) streak([[h.p[0] - 27, h.p[1] + y, .6, .9], [h.p[0], h.p[1] + y + 7, 2.4, .9], [h.p[0] + 27, h.p[1] + y - 2, .6, .9]], SILK, 1.1); }
  for (const a of W.allies) { lampAt(a.x, a.y, 170, GOLD, .7, .5); if (a.tail.length > 2) streak(a.tail.map((p, i) => [p[0], p[1], 6 * (1 - i / 14), 1 - i / 14]), GOLD, 1.7); const m = mat(a.x, a.y, Math.atan2(a.vy, a.vx), 1.1, 1.1 * (.8 + .2 * flick(t * 50))); contour(FLY, m, 12, DARK, 1, .4, .03); contour(FLY, m, 3.2, GOLD, 1.6, .62, .03); drawPanes(FLY, m, { glow: 1.5, lead: 1.4, lift: .03 }); }
  if (Q) {
    const P = Q.p, a = Q.act, wd = a && a.t < (a.k === 'rush' ? .95 : .6) ? cl(a.t / .5, 0, 1) : 0, hot = .5 + .5 * flick(t * 46), soft = Q.st === 'stun'; lampAt(P[0], P[1], 250, soft ? GOLD : [1, .32, .2], .35 + wd * .4 + Q.hurt * .5, .92);
    if (a?.k === 'stab' && a.hit && a.t < .58) { const u = wd; ribbon(P[0], P[1], a.hit[0], a.hit[1], 30, [1, .25, .14], .5 * u, .1, .015, .5 * u); streak([[P[0], P[1], 3, u], [a.hit[0], a.hit[1], 5, u]], [1, .4, .25], 1.8); } if (a?.k === 'rush' && a.t < .95) { const b = [P[0] + Math.cos(Q.a) * 560, P[1] + Math.sin(Q.a) * 560]; ribbon(P[0], P[1], b[0], b[1], a.set ? 78 : 40, [1, .25, .14], a.set ? .8 : .4 * wd, .1, .015, a.set ? .55 : .3 * wd); streak([[P[0], P[1], 8, wd], [b[0], b[1], 1, 0]], [1, .35, .2], 1.7); }
    const f = queenFig({ ...Q, x: P[0], y: P[1], glow: .85 + wd * .2 + Q.hurt * .2, soft, open: a?.k === 'spit' ? wd : 0 }, t); edge(f, soft ? [1, .86, .5] : wd ? [1, .35 + .4 * hot, .2 + .4 * hot] : FOE, soft ? 2.4 : 1.3 + wd * 1.6, .024); put(f, { lift: .024, ...(Q.hurt > .5 ? { hot: Q.hurt * .1 } : {}) });
    const [u] = project(P[0], P[1]); if (u < .03 - view.side || u > .97 + view.side) { const sd = Math.sign(P[0] - view.cam), X = view.cam + sd * (740 + view.side * 2600); for (const o of [0, 34]) { streak([[X - sd * (o + 26), P[1] - 40, 1, .9], [X - sd * o, P[1], 9, .9]], [1, .34, .12], 2); streak([[X - sd * (o + 26), P[1] + 40, 1, .9], [X - sd * o, P[1], 9, .9]], [1, .34, .12], 2); } }
  }
}
