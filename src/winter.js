// The winter lamp: here light gives you away. An owl strikes whatever stands in it, and your own cut leaves light behind.
import { TAU, R, cl, lerp, ease, turn, mat, rigid } from './geom.js';
import { TOP, BOTTOM, view, light, project, wrapD } from './lamp.js';
import { fx, band as ribbon, streak, dot, lampAt, shadeAt } from './gfx.js';
import { owlFig } from './bugs.js';
import { play, band } from './sound.js';
import { S, RAD, DARK, FOE, later, say, hurt, shoot, spawn, kill, score, spray, world, distTo, finale, edge, put, pace } from './fight.js';

export const N = { n: {}, gaze: 0, seen: 0, lit: 0, look: 0, cold: 0, rest: 0, owl: null, boss: null };
export const clearSnow = () => Object.assign(N, { gaze: 0, seen: 0, lit: 0, look: 0, cold: 0, rest: 3.2, owl: null, boss: null });
let told = {}; export const forgetSnow = () => { told = {}; };
const count = k => { N.n[k] = (N.n[k] || 0) + 1; }, AMBER = [1, .66, .16], SNOW = [.86, .94, 1];
const tell = (k, s, t = 3.4) => { if (!told[k]) { told[k] = 1; say(s, t); } };

// Your blade leaves a trail of light, short of where you end up. It fades after a while.
export const trail = (A, B) => { const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, u = Math.max(.1, (L - 95) / L); light.line(A, [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], 56, 5.5); };

// ---- the small ones ----
// On dark glass you see it well, on lit glass hardly. When it attacks you always do.
export function whiteStep(e, { dt, d, toH, go, face, set, k }) {
  if ((e.lookT = (e.lookT ?? R(0, .15)) - dt) < 0) { e.lookT = .15; e.lit = light.around(e.x, e.y, 60); }
  const hide = e.st === 'wind' || e.st === 'hit' ? 0 : cl((e.lit || 0) * 1.3 - .15, 0, 1) * .8; e.veil = (e.veil || 0) + (hide - (e.veil || 0)) * Math.min(1, dt * (hide ? 3 : 14));
  if (e.st === 'go') { const w = Math.sin(e.age * 3.1 + e.ph); face(toH + w * .7, 5); go(d > 280 ? toH + w * 1.1 : toH + 1.6 * e.side + w * .5, d > 280 ? 300 : 200); if (d < 360 && e.cool < 0) { set('wind'); play('wind'); } }
  else if (e.st === 'wind') { face(toH - .45 * e.side, e.t < .4 ? 10 : 1); go(toH + Math.PI, 90); if (e.t > .46) { set('hit'); play('swoop'); } }
  else if (e.st === 'hit') { k(14); e.a += e.side * 1.7 * dt; go(e.a, 980); if (d < 44) hurt(e.x, e.y, e.k); if (e.t > .62) set('rest'); }
  else { k(4); if (e.t > .4) { set('go'); e.cool = R(.1, .6); e.side *= -1; } }
}
// Sits still and grows. It closes the panes around it, and when it is full it bursts into needles.
export function frostStep(e, { dt, d, go, set, k }) {
  go(0, 0); k(9); if (e.st !== 'wind') { e.a += dt * .12 * e.side; e.grow = Math.min(1, (e.grow || 0) + dt / 3.6); }
  if ((e.bite = (e.bite || 0) - dt) < 0) { e.bite = .3; if (light.eat(e.x, e.y, 50 + 95 * (e.grow || 0))) play('eat'); }
  if (d < 60 + 70 * (e.grow || 0)) N.cold = .12;
  if (e.st === 'go' && e.grow >= 1) { set('wind'); play('frost'); } else if (e.st === 'wind' && e.t > .62) { for (let i = 0; i < 6; i++) shoot(e.x, e.y, e.a + i / 6 * TAU, 100, 520, e.k); spray(e.x, e.y, 18, SNOW, 460); play('shards'); play('shoot'); e.grow = .15; set('go'); }
}

// ---- the owl over the waves ----
const WARN = .95;
function watch(dt, rt) {
  const H = S.H; if ((N.look -= dt) < 0) { N.look = .08; N.lit = H.gone ? 0 : light.around(H.x, H.y, 82); }
  if (N.owl) { fly(N.owl, dt); return; } if (S.mode !== 'play' || S.over) { N.gaze = Math.max(0, N.gaze - dt * 2); return; } if ((N.rest -= dt) > 0) return;
  const was = N.gaze; N.gaze = cl(N.gaze + dt * (N.lit > .42 ? .66 * Math.sqrt(pace()) : -.9), 0, 1); for (const q of [.3, .6, .85]) if (was < q && N.gaze >= q) play('gaze', { n: q }); if (N.gaze > .35) tell('gaze', 'She sees you in the light. Get to the dark', 3.4);
  if (N.gaze >= 1) { N.owl = { st: 'aim', t: 0, to: [H.x, H.y], side: Math.random() < .5 ? 1 : -1, x: H.x, y: -400, s: 1.8, warn: 0 }; play('hoot'); count('owl strikes'); }
}
// The ring goes with you, a little ahead of where you fly, and then stays put.
const follow = (o, dt) => { const H = S.H, q = Math.min(1, dt * 9); o.to[0] += (H.x + H.vx * .05 - o.to[0]) * q; o.to[1] += (cl(H.y + H.vy * .05, 150, 700) - o.to[1]) * q; };
function fly(o, dt) {
  const H = S.H; o.t += dt * Math.sqrt(pace()); if (o.st === 'aim') { o.warn = Math.min(1, o.t / WARN); if (o.warn < .24) follow(o, dt); light.flash(o.to[0], o.to[1], 90, .12 + .2 * o.warn); if (o.t >= WARN) { o.st = 'dive'; o.t = 0; play('swoop'); } N.gaze = Math.max(0, 1 - o.warn * 2); }
  else if (o.st === 'dive') { const u = Math.min(1, o.t / .26); o.x = o.to[0] - o.side * 640 * (1 - u); o.y = o.to[1] - 560 * (1 - u) ** 1.4 - 20; o.s = lerp(1.7, 1.05, u); if (u >= 1) { o.st = 'off'; o.t = 0; const n = land(o.to, 128); if (n) { score(n, .5); count('taken by the owl'); tell('takes', 'She takes whatever stands there', 3); } light.eat(o.to[0], o.to[1], 235); } }
  else { const u = o.t / .55; o.x = o.to[0] + o.side * 900 * u; o.y = o.to[1] - 20 - 620 * u * u; o.s = 1.05 + u * .6; if (u >= 1) { N.owl = null; N.rest = S.wave > 2 ? .3 : .8; N.gaze = 0; } }
}
// Claws come down. Everything near is hit, not only you.
function land([x, y], r) {
  const H = S.H; let n = 0; play('burst'); S.shake(13); spray(x, y, 34, SNOW, 720); if (Math.hypot(H.x - x, H.y - y) < r) hurt(x, y + 20, 'owl');
  for (const e of S.foes) if (!e.dead && e.st !== 'wake' && Math.hypot(e.x - x, e.y - y) < r + RAD[e.k] * 1.2) { kill(e, [e.x - 60, e.y - 40], [e.x + 60, e.y + 40], [.83, .55], 1); n++; } S.foes = S.foes.filter(e => !e.dead); return n;
}

// ---- the owl from the picture ----
export function takeOff() {
  const H = S.H, c = Math.round((H.x - 675) / 1350) * 1350 + 675, own = light.who('bird').filter(p => Math.abs(wrapD(p.x - c)) < 470); S.mode = 'swallow'; band('hush'); N.owl = null; N.gaze = 0; say('The moon opens its eyes', 3.2);
  later(.7, () => play('hoot')); for (let i = 0; i < 4; i++) later(.7 + i * .5, () => { light.flash(c - 26, 266, 46, 1.6); light.flash(c + 26, 266, 46, 1.6); S.shake(2 + i); }); later(2.3, () => play('swallow')); for (let i = 0; i < 9; i++) later(2.4 + i * .13, () => light.eat(c, 310, 150 + i * 190));
  later(3.7, () => { for (const p of own) { p.hole = 1; p.want = 0; } play('burst'); play('screech'); S.shake(20); light.flash(c, 310, 420, 1.3); spray(c, 310, 60, SNOW, 900); S.mode = 'boss'; band('boss');
    N.boss = { st: 'lift', t: 0, x: c, y: 310, s: 1.1, hp: 8, lost: [0, 0], hurt: 0, took: 0, warn: 0, to: [c, 310], side: 1, o: R(0, 6), n: 0, dark: 0 }; later(.9, () => say('She strikes where it is brightest', 3.8)); });
}
// The brightest place around you, or nothing when it is dark everywhere.
function brightest() { const H = S.H; let b = null, m = .4; for (let i = 0; i < 18; i++) { const a = R(0, TAU), q = i ? R(0, 520) : 0, x = H.x + Math.cos(a) * q, y = cl(H.y + Math.sin(a) * q * .8, 190, 660), l = light.around(x, y, 95) + (i ? 0 : .12); if (l > m) { m = l; b = [x, y]; } } return b; }
function bossStep(dt) {
  const Q = N.boss, H = S.H, ph = Q.hp > 5 ? 0 : Q.hp > 2 ? 1 : 2, set = st => { Q.st = st; Q.t = 0; }; dt *= Math.sqrt(pace()); Q.t += dt; Q.hurt = Math.max(0, Q.hurt - dt * 2.6); if (S.mode === 'dead') return;
  if (Q.st === 'lift') { const u = Q.t / .6; Q.x += Q.side * 620 * dt; Q.y -= (400 + 900 * u) * dt; Q.s = 1.1 + u * .7; if (u >= 1) { set('circle'); Q.wait = [.7, .5, .35][ph]; if (S.foes.length < 3 + ph && Q.n) spawn(['white', 'frost', 'white'][Q.n % 3]); } }
  else if (Q.st === 'circle') { // no sound, only her eyes
    Q.o += dt * 1.5; const gx = H.x + Math.cos(Q.o) * 380, gy = 250 + Math.sin(Q.o * 1.7) * 90, k = Math.min(1, dt * 4); if (Q.t < .05) { Q.x = gx; Q.y = gy; } Q.x += (gx - Q.x) * k; Q.y += (gy - Q.y) * k; Q.s = 1.25;
    if (Q.t > Q.wait) { const b = brightest(); if (b) { Q.to = b; Q.warn = 0; Q.side = b[0] < Q.x ? -1 : 1; Q.n++; set('aim'); play('hoot'); } else if (Q.t > Q.wait + .9) { set('hoot'); play('hoot'); tell('lure', 'Your cut leaves light. Lure her with it', 3.6); } } }
  else if (Q.st === 'hoot') { if (Q.t > .7) { const a = Math.atan2(H.y - Q.y, H.x - Q.x), m = 1 + ph; for (let i = -m; i <= m; i++) shoot(Q.x, Q.y, a + i * .2, 80, 520, 'owl'); play('shoot'); set('circle'); Q.wait = .9; } }
  else if (Q.st === 'aim') { Q.warn = Math.min(1, Q.t / [.95, .85, .72][ph]); if (Q.feint && Q.warn < .55) follow(Q, dt); light.flash(Q.to[0], Q.to[1], 90, .12 + .2 * Q.warn); if (Q.warn >= 1) { set('dive'); play('swoop'); } }
  else if (Q.st === 'dive') { const u = Math.min(1, Q.t / .24); Q.x = Q.to[0] - Q.side * 560 * (1 - u); Q.y = Q.to[1] - 560 * (1 - u) ** 1.4 - 20; Q.s = lerp(1.7, 1.1, u); if (u >= 1) { const n = land(Q.to, 130); if (n) score(n, .5); { const m = 6 + 2 * ph, a0 = R(0, TAU); for (let i = 0; i < m; i++) shoot(Q.to[0], Q.to[1], a0 + i / m * TAU, 60, 430, 'owl'); play('shoot'); } if ((Q.feint || 0) < ph) { Q.feint = (Q.feint || 0) + 1; light.eat(Q.to[0], Q.to[1], 160); Q.to = [H.x + H.vx * .2, cl(H.y + H.vy * .2, 190, 660)]; Q.warn = 0; Q.side *= -1; set('aim'); play('hoot'); return; } Q.feint = 0; set('grip'); Q.took = 0; light.flash(Q.x, Q.y, 260, .8); tell('grip', 'Her claws are stuck. Cut her', 2.8); } }
  else if (Q.st === 'grip') { Q.x = Q.to[0] + Math.sin(Q.t * 34) * 3; if (Q.took >= 2 || Q.t > [1.8, 1.5, 1.35][ph]) { light.eat(Q.to[0], Q.to[1], 330); play('screech'); S.shake(10); spray(Q.x, Q.y, 26, SNOW, 700); if (Math.hypot(H.x - Q.x, H.y - Q.y) < 230 && !H.dash) { const a = Math.atan2(H.y - Q.y, H.x - Q.x); H.vx = Math.cos(a) * 900; H.vy = Math.sin(a) * 900; } set('lift'); } }
}
export function cutOwl(A, E, d) {
  const Q = N.boss; if (!Q || Q.st !== 'grip' || Q.took >= 2 || Q.hurt > .6 || distTo({ x: Q.x, y: Q.y + 10 }, A, E) > 108) return 0;
  if (--Q.hp <= 0) { N.boss = null; finale(Q.x, Q.y, world(owlFig({ ...Q, spread: 1, glow: 1.15 }, S.t)), A, E, d, 90); return 3; }
  const i = Q.hp % 2, before = owlFig({ ...Q, spread: 1, glow: .9 }, S.t).filter(p => p[3] === i && p[4] < Q.lost[i] + 3 - i && p[4] >= Q.lost[i]); Q.lost[i] += 3 - i; Q.took++; Q.hurt = 1; for (const p of before) S.bits.push(rigid(world([p]), { vx: d[0] * 200 + (i ? 1 : -1) * R(60, 260), vy: d[1] * 160 - R(80, 260), w: R(-4, 4), hot: .8, hold: .55, whole: 1 }));
  S.stop = .15; S.shake(18); S.big = .3; play('screech'); light.add(Q.x, Q.y, 260); light.flash(Q.x, Q.y, 300, .8); spray(Q.x, Q.y, 40, SNOW, 760); return 2;
}

// ---- one step ----
export function snowStep(dt, rt) { N.cold -= dt; if (S.still > 0) return; watch(dt, rt); if (N.boss) bossStep(dt); }

// ---- drawing ----
// An eye that opens around you.
function drawGaze(H, g, t) {
  if (g < .04) return; const u = ease(g), w = 185, h = 150 * u + 6, beat = g > .6 ? .7 + .3 * Math.sin(t * (10 + 16 * g)) : 1, al = Math.min(1, g * 3);
  for (const sd of [-1, 1]) { const p = [...Array(17)].map((_, i) => { const s = i / 16, k = Math.sin(s * Math.PI); return [H.x + (s - .5) * 2 * w, H.y + sd * h * Math.pow(k, .85), 1.2 + 4.2 * k, al]; }); for (let i = 0; i < 16; i++) ribbon(p[i][0], p[i][1], p[i + 1][0], p[i + 1][1], 13, DARK, 1, .4, .03, .85 * al); streak(p, AMBER, 1.3 + u * 1.2 * beat, .032); }
}
// Where she will come down: her shadow grows on the glass, and a ring closes.
function drawAim(o) {
  const [x, y] = o.to, w = o.warn, r = lerp(300, 128, ease(w)), beat = .75 + .25 * Math.sin(fx.t * (14 + 26 * w)); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, b = (i + 1) / 40 * TAU, q = [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r, y + Math.sin(b) * r]; ribbon(...q, 13, DARK, 1, .4, .03, .9); ribbon(...q, 5.5, FOE, 2.6 * beat, .55, .03, 1); }
  for (const sd of [-1, 1]) for (const k of [-1, 0, 1]) { const X = x + sd * 44 + k * 20, L = 26 + 30 * w; streak([[X - k * 6, y - 40 - L, .6, w], [X, y - 40, 6, w], [X + k * 5, y - 8, .8, w]], [1, .45, .2], 1.7); }
}
const shadow = (x, y, k, s) => { shadeAt(x, y, 120 * s, k); for (const sd of [-1, 1]) for (const [q, v, r] of [[110, -34, 95], [200, -20, 85], [280, 22, 66]]) shadeAt(x + sd * q * s, y + v * s, r * s, k); };
export function shadeSnow() { const o = N.owl?.st === 'aim' ? N.owl : N.boss?.st === 'aim' ? N.boss : null; if (o) shadow(o.to[0], o.to[1] - 30, .9 * o.warn, 1.7 - .6 * o.warn); const Q = N.boss; if (Q && (Q.st === 'circle' || Q.st === 'hoot')) shadow(Q.x, Q.y, .6, .9); }
export function drawSnow(t) {
  const H = S.H, Q = N.boss, o = N.owl; if (!H.gone && !Q) drawGaze(H, N.gaze, t); if (o?.st === 'aim') drawAim(o); if (Q?.st === 'aim') drawAim(Q);
  const bird = (q, al, soft) => { lampAt(q.x, q.y, 260 * q.s, soft ? AMBER : SNOW, .35 + (q.hurt || 0) * .5, .8 * al); const f = owlFig({ ...q, spread: q.st === 'grip' ? .86 + .14 * Math.sin(t * 19) : 1, flap: q.st === 'grip' ? Math.sin(t * 19) * .16 : q.st === 'dive' ? -.3 : Math.sin(t * 9) * .4, glow: .60 + (q.hurt || 0) * .3 }, t); edge(f, soft ? [1, .86, .5] : FOE, soft ? 2.3 : 1.5, .05, al); put(f, { lift: .05, ...(al < 1 ? { alpha: al } : {}), ...(q.hurt > .5 ? { hot: q.hurt * .1 } : {}) }); };
  if (o && o.st !== 'aim') bird(o, o.st === 'dive' ? Math.min(1, o.t * 9) : cl((.55 - o.t) * 4, 0, 1)); if (!Q) return;
  if (Q.st === 'dive' || Q.st === 'grip') bird(Q, Q.st === 'dive' ? Math.min(1, Q.t * 9) : 1, Q.st === 'grip'); else if (Q.st === 'lift') bird(Q, cl((.6 - Q.t) * 4, 0, 1));
  else { const hot = Q.st === 'hoot' ? Q.t / .7 : .25, al = Q.st === 'aim' ? 1 - Q.warn : 1; if (al > .05) for (const sd of [-1, 1]) { const x = Q.x + sd * 30, y = Q.y - 40; lampAt(x, y, 90, AMBER, .5 * al * (1 + hot), .3); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, b = (i + 1) / 14 * TAU; ribbon(x + Math.cos(a) * 15, y + Math.sin(a) * 15, x + Math.cos(b) * 15, y + Math.sin(b) * 15, 9, AMBER, (1.5 + hot) * al, .5, .03, al); } dot(x, y, 26, AMBER, (.9 + hot) * al, .03); } }
  if (Q.st === 'aim' || Q.st === 'grip') { const [x, y] = Q.to, [u] = project(x, y); if (u < .03 - view.side || u > .97 + view.side) { const sd = Math.sign(x - view.cam), X = view.cam + sd * (740 + view.side * 2600); for (const k of [0, 34]) { streak([[X - sd * (k + 26), y - 40, 1, .9], [X - sd * k, y, 9, .9]], FOE, 2.2); streak([[X - sd * (k + 26), y + 40, 1, .9], [X - sd * k, y, 9, .9]], FOE, 2.2); } } }
}
