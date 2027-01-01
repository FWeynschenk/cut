// The end of the night: your own lamp, and the hand that put out all the others.
// It is a shadow. Your blade only catches it where there is light behind it.
import { TAU, R, cl, lerp, ease, mat, rigid } from './geom.js';
import { PW, TOP, view, light, project, wrapD, HOLE } from './lamp.js';
import { fx, band as ribbon, streak, dot, lampAt, shadeAt, flick } from './gfx.js';
import { handFig, bellFig, pinchFig } from './bugs.js';
import { play, band } from './sound.js';
import { S, RAD, DARK, FOE, HERO, later, say, hurt, spawn, kill, score, spray, world, distTo, finale, crumble, edge, put, pace } from './fight.js';

export const Z = { n: {}, boss: null };
export const clearDawn = () => { Z.boss = null; S.nest = 0; };
let told = {}; export const forgetDawn = () => { told = {}; };
const count = k => { Z.n[k] = (Z.n[k] || 0) + 1; }, tell = (k, s, t = 3.2) => { if (!told[k]) { told[k] = 1; say(s, t); } }, LOW = 640, HIGH = 70, VIOLET = [.55, .45, 1], GOLD = [1, .86, .5], HOT = [1, .55, .28];
const crown = B => [B.x + Math.sin(B.a) * 196, B.y - Math.cos(B.a) * 196];
export const grip = B => { const c = crown(B), a = -Math.PI / 2 + B.side * .42 + B.a; return [c[0] + Math.cos(a) * 146, c[1] + Math.sin(a) * 146, a]; };
const LIT = .36;
// Seconds between the moment its target stands still and the blow, by fingers left. Never shortened by the pace of the night: this is what you need to see it and fly clear.
const ESCAPE = { bell: [.74, .78, .82, .88, .95], sweep: [.52, .54, .56, .60, .64], pinch: [.64, .67, .70, .76, .76] }, escape = (B, k) => step5(B, ESCAPE[k]) * (S.easy ? 1.25 : 1);
// The warning runs to one half while it still follows you, and from there to one once it stands still. True when the blow falls.
function warnOf(B, o, follow, k, dt) { if (!o.held) { o.warn = .5 * Math.min(1, B.t / follow); if (B.t >= follow) { o.held = 1; o.left = escape(B, k) * (o.quick || 1); o.full = o.left; play('lock'); } return false; } o.left -= dt; o.warn = 1 - .5 * Math.max(0, o.left / o.full); return o.left <= 0; }

// ---- it comes ----
export function arriveHome() {
  const H = S.H, c = H.x + 330; S.mode = 'swallow'; band('hush'); say('Your own lamp. Your place in it is still empty', 3.6);
  later(2.6, () => { play('creak'); Z.boss = { st: 'come', t: 0, x: c, y: -260, a: 0, side: 1, fing: [1, 1, 1, 1, 1], f: 5, cool: .8, n: 0, more: 0, hurt: 0, warn: 0, to: c }; });
  later(4.7, () => { slamDown(Z.boss, 255); say('It puts out every light it finds', 3); }); later(5.6, () => { S.mode = 'boss'; band('boss'); lift(Z.boss); });
}
const set = (B, st) => { B.st = st; B.t = 0; }, lift = B => { B.y0 = B.y; B.a0 = B.a; set(B, 'lift'); };
// The bell lands. Everything under it goes out, and is hit.
function slamDown(B, r) {
  const H = S.H; B.y = LOW; play('snuff'); S.shake(15); light.eat(B.x, LOW - 30, r); spray(B.x, LOW + 10, 34, [.7, .6, 1], 620); count('bells');
  if (Math.abs(H.x - B.x) < 92) hurt(B.x, H.y - 20, 'bell'); let n = 0; for (const e of S.foes) if (!e.dead && e.st !== 'wake' && Math.abs(e.x - B.x) < 96) { kill(e, [e.x - 60, e.y - 30], [e.x + 60, e.y + 30], [.9, .44], 1); n++; } S.foes = S.foes.filter(e => !e.dead); if (n) { score(n, .5); count('caught under the bell'); }
}
const step5 = (B, a) => a[B.f - 1] ?? a[4];

function handStep(dt) {
  const B = Z.boss, H = S.H, real = dt; dt *= Math.sqrt(pace()); if (S.mode === 'dead') return; B.t += dt; B.hurt = Math.max(0, B.hurt - dt * 2.4); B.cool -= dt; const live = S.mode === 'boss', near = Math.min(1, dt * 5);
  if ((B.look = (B.look || 0) - dt) < 0) { B.look = .06; const g = grip(B); B.lit = light.around(g[0], g[1], 88) > LIT; }
  if (B.st === 'come') { const u = ease(cl(B.t / 1.7, 0, 1)); B.y = lerp(-260, 250, u); B.a = Math.sin(B.t * 2.2) * .07; if (B.t > 1.95) B.y = lerp(250, LOW, cl((B.t - 1.95) / .15, 0, 1)); if (B.y >= LOW) set(B, 'rest'); }
  else if (B.st === 'lift') { const u = ease(cl(B.t / .42, 0, 1)); B.y = lerp(B.y0, HIGH, u); B.a = lerp(B.a0, 0, u); if (u >= 1) set(B, 'hover'); }
  else if (B.st === 'hover') {
    B.x += (H.x - B.x) * Math.min(1, dt * 2.6); B.y = HIGH + Math.sin(B.t * 2.4) * 10; B.a = Math.sin(B.t * 1.9) * .08;
    if (B.cool < 0 && live) { B.n++; B.side = Math.random() < .5 ? -1 : 1; if (B.n % 4 === 0 && !S.foes.length) spawn(['wasp', 'hopper', 'white'][B.n / 4 % 3]); const k = B.n % 4; if (B.f < 5 && k === 3) { set(B, 'pinch'); B.pin = { to: [H.x, H.y], gap: 1 }; play('creak'); } else if (k === 2) { set(B, 'swing'); B.held = 0; B.quick = 1; B.dir = Math.random() < .5 ? -1 : 1; B.lane = cl(H.y + 80, 380, 720); B.x0 = B.x; play('creak'); } else { B.more = B.f > 4 ? 0 : B.f === 4 ? B.n % 2 : B.f === 3 ? 1 : 1 + B.n % 2; aim(B, 1); } }
  } else if (B.st === 'aim') {
    const now = warnOf(B, B, .42, 'bell', real); if (!B.held) B.to = H.x + H.vx * .05; else tell('held', 'When the ring stands still, get out from under it', 3.2); B.x += (B.to - B.x) * Math.min(1, dt * 16); B.y = lerp(HIGH, HIGH - 60, ease(B.warn)); B.a = B.held ? Math.sin(B.t * 44) * .035 : 0; if (now) { set(B, 'drop'); play('swoop'); B.x = B.to; }
  } else if (B.st === 'drop') { B.y = lerp(HIGH - 60, LOW, Math.min(1, B.t / .13) ** 2); if (B.t >= .13) { slamDown(B, B.f > 3 ? 255 : 420); if (B.more > 0) { B.more--; set(B, 'again'); } else rest(B, 0); } }
  else if (B.st === 'again') { if (B.t > .16) B.y = lerp(LOW, HIGH, ease(cl((B.t - .16) / .22, 0, 1))); if (B.t > .4) aim(B, .92); }
  else if (B.st === 'swing') { const u = ease(cl(B.t / .5, 0, 1)), now = warnOf(B, B, .42, 'sweep', real); if (!B.held) B.lane = lerp(B.lane, cl(H.y + 80, 380, 720), near); B.from = H.x - B.dir * 640; if (!B.held) B.fx = B.from; B.x = lerp(B.x0, B.fx ?? B.from, u); B.y = lerp(HIGH, B.lane, u); B.a = -B.dir * .5 * u; if (now) { set(B, 'sweep'); play('swoop'); count('sweeps'); } }
  else if (B.st === 'sweep') { B.x = B.fx + B.dir * 1420 * ease(cl(B.t / .82, 0, 1)); B.a = lerp(-B.dir * .5, B.dir * .4, cl(B.t / .82, 0, 1)); if ((B.eat = (B.eat || 0) - dt) < 0) { B.eat = .04; light.eat(B.x, B.y - 60, 130); } if (Math.abs(H.x - B.x) < 96 && H.y > B.y - 205 && H.y < B.y + 34) hurt(B.x, B.y - 80, 'bell'); if (B.t > .86) { B.y0 = B.y; B.a0 = B.a; set(B, 'sink'); } }
  else if (B.st === 'sink') { const u = ease(cl(B.t / .3, 0, 1)); B.y = lerp(B.y0, LOW, u); B.a = lerp(B.a0, 0, u); if (u >= 1) { play('clang'); rest(B, .1); } }
  else if (B.st === 'rest') { B.a = Math.sin(B.t * 26) * .05 * Math.exp(-B.t * 5); if (live && B.t > B.stay) { lift(B); B.cool = step5(B, [.1, .15, .25, .35, .5]); } if (live) tell('hand', 'It has let the bell down. Cut the fingers', 3); }
  else if (B.st === 'pinch') {
    const P = B.pin; if (!P.done && warnOf(B, P, .42, 'pinch', real)) { P.done = 1; B.t = 0; } B.x += (H.x + 330 * B.side - B.x) * Math.min(1, dt * 2); B.y = HIGH - 20; B.a = 0; if (!P.held) { P.to[0] += (H.x + H.vx * .05 - P.to[0]) * Math.min(1, dt * 9); P.to[1] += (cl(H.y + H.vy * .05, 170, 730) - P.to[1]) * Math.min(1, dt * 9); }
    P.gap = !P.done ? 1 - .25 * ease(P.warn || 0) : Math.max(0, .75 * (1 - B.t / .09)); if (!P.shut && P.gap <= 0) { P.shut = 1; play('snuff'); play('catch'); S.shake(10); light.eat(...P.to, 220); if (Math.hypot(H.x - P.to[0], H.y - P.to[1]) < 78) hurt(...P.to, 'fingers'); count('pinches'); tell('pinch', 'Cut those two fingers and it drops the bell', 3); }
    if (P.done && B.t > 1.05) { B.pin = null; set(B, 'hover'); B.cool = step5(B, [.1, .15, .2, .3, .4]); }
  } else if (B.st === 'slip') { const u = cl(B.t / .3, 0, 1); B.y = lerp(B.y0, LOW, u * u); if (u >= 1) { play('clang'); S.shake(8); rest(B, .45); } }
  else if (B.st === 'free') { const u = cl(B.t / .5, 0, 1); B.up = ease(cl((B.t - .15) / 1.2, 0, 1)); B.y = B.y0 + (LOW + 46 - B.y0) * u * u; B.a = B.roll * (1.32 * ease(cl((B.t - .4) / .5, 0, 1)) + .10 * Math.sin(B.t * 2.6) * Math.min(1, B.t)); B.x = B.x1 + B.roll * 70 * Math.sin(Math.max(0, B.t - .5) * 1.3); if (B.t > .5 && !B.rang) { B.rang = 1; play('clang'); play('snuff'); S.shake(16); } }
}
function aim(B, k) { set(B, 'aim'); B.held = 0; B.quick = k; B.warn = 0; B.to = S.H.x; if (k === 1) play('creak'); }
function rest(B, more) { set(B, 'rest'); B.stay = step5(B, [1.68, 1.6, 1.55, 1.4, 1.35]) + more; }

// ---- cutting it ----
export function cutHand(A, E, d, echo) {
  const B = Z.boss; if (!B) return 0; const T = crown(B), bell = distTo({ x: (B.x + T[0]) / 2, y: (B.y + T[1]) / 2 }, A, E) < 88;
  if (B.st === 'free') { if (!bell || B.t < .55) { leave(A, E); return 0; } Z.boss = null; S.dawn = 1; light.load(light.save()); finale((B.x + T[0]) / 2, (B.y + T[1]) / 2, world(bellFig(B, 1.2)), A, E, d, 110); return 3; }
  const g = grip(B), hand = B.st === 'rest' && S.mode === 'boss' && B.hurt < .4 && distTo({ x: g[0], y: g[1] }, A, E) < 74, lit = hand && light.around(g[0], g[1], 88) > LIT; leave(A, E);
  if (B.pin?.shut && distTo({ x: B.pin.to[0], y: B.pin.to[1] - 50 }, A, E) < 78) { spray(...B.pin.to, 26, [.7, .6, 1], 560); B.pin = null; B.hurt = .5; B.y0 = B.y; set(B, 'slip'); play('hush'); S.shake(8); light.add(S.H.x, S.H.y, 150); count('pinches cut'); return 1; }
  if (hand && lit) { lose(B, g, A, E, d); return 2; }
  if (hand) { count('cut in the dark'); play('hush'); spray(g[0], g[1], 12, VIOLET, 300); tell('dark', 'You cannot cut a shadow in the dark. Your blade leaves light: cut again', 3.8); return 0; }
  if (bell && B.st !== 'come') { play('clang'); S.shake(9); spray(B.x, B.y - 90, 22, [1, .8, .4], 640, [-d[0], -d[1]]); tell('brass', 'The brass turns your blade', 2.6); return 'clang'; } return 0;
}
// Here your blade leaves light behind it, for a while.
const leave = (A, E) => light.line(A, E, 88, 9);
function lose(B, g, A, E, d) {
  const i = B.fing.indexOf(1), off = handFig(B, g, S.t, 1).filter(p => p[3] === i); for (const p of off) S.bits.push(rigid(world([p]), { vx: d[0] * 260 + R(-80, 80), vy: d[1] * 200 - R(140, 300), w: R(-6, 6), hot: 1, hold: .45, whole: 1 }));
  B.fing[i] = 0; B.f--; B.hurt = 1; S.stop = .15; S.shake(18); S.big = .3; play('groan'); spray(g[0], g[1], 40, [.75, .65, 1], 760); light.flash(g[0], g[1], 320, 1); light.add(g[0], g[1], B.f > 2 ? 280 : 170); count('fingers');
  if (!B.f) { B.st = 'free'; B.t = 0; B.y0 = B.y; B.x1 = B.x; B.roll = d[0] > 0 ? 1 : -1; S.foes.forEach(e => crumble(rigid(world(figureOf(e)), {}))); S.foes = []; later(1.1, () => say('Nobody is holding it now. Cut the bell', 5)); return; }
  lift(B); B.cool = .9; later(.8, () => { if (S.mode === 'boss' && S.foes.length < 3) for (const k of [[], ['white', 'wasp', 'white'], ['wasp', 'midge', 'hopper'], ['hopper', 'white', 'wasp'], ['wasp', 'wasp', 'midge']][B.f] || []) spawn(k); });
  if (B.f === 3) { say('It puts out everything. Your cuts still leave light', 3.6); play('swallow'); for (let k = 0; k < 9; k++) later(.4 + k * .09, () => light.eat(g[0], 400, 200 + k * 170)); }
}
let figureOf = () => []; export const useFigure = f => { figureOf = e => f(e, S.t); };

// ---- the way back ----
// After the last fight your place in the picture is open. Fly in and the lamp is whole.
export const holeAt = () => [HOLE[0] + Math.round((view.cam - HOLE[0]) / PW) * PW, HOLE[1]];
export function nestStep2(dt) {
  if (!(S.finished && S.mode === 'title' && S.dawn) || S.nest) return; const H = S.H, h = holeAt(); if (H.dash || S.aim || Math.hypot(H.x - h[0], H.y - h[1]) > 46) return;
  S.nest = 1; H.gone = 1; for (const p of light.who('me')) { p.hole = 0; p.want = 1; p.at = 0; p.hot = 1.4; } light.flash(h[0], h[1], 420, .9); play('take'); play('clear'); spray(h[0], h[1], 40, HERO, 520); S.home = h[0] - (HOLE[0] - 675); count('home');
}
export function breakLoose() { if (!S.nest) return; const h = holeAt(); S.nest = 0; S.H.gone = 0; S.H.x = h[0]; S.H.y = h[1]; S.H.tail = S.H.tail.map((q, i) => [h[0] - 20 - i * 12, h[1]]); for (const p of light.who('me')) { p.hole = 1; p.lit = p.want = 0; } play('burst'); S.shake(8); spray(h[0], h[1], 30, HERO, 620); }

export function dawnStep(dt) { if (Z.boss && !(S.still > 0)) handStep(dt); nestStep2(dt); }

// ---- drawing ----
export function shadeDawn() { const B = Z.boss; if (!B) return; const g = grip(B); if (B.st === 'aim' || B.st === 'drop') for (const y of [210, 420, 630]) shadeAt(B.to, y, 122, .35 + .5 * B.warn); else if (B.st === 'rest' && !B.lit) shadeAt(g[0], g[1], 120, .4); if (B.pin) shadeAt(...B.pin.to, 150, .5); }
export function drawDawn(t) {
  if (S.finished && S.mode === 'title' && S.dawn && !S.nest) { const h = holeAt(), u = .6 + .4 * Math.sin(fx.t * 2.6); lampAt(h[0], h[1], 190, HERO, .35 * u); for (let i = 0; i < 28; i += 2) { const a = i / 28 * TAU + fx.t * .25, b = a + TAU / 28, r = 118 + 5 * u; streak([[h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r, 4, .95], [h[0] + Math.cos(b) * r, h[1] + Math.sin(b) * r, 4, .95]], HERO, 2.2); } }
  const B = Z.boss; if (!B) return; const g = grip(B), open = B.st === 'rest' && S.mode === 'boss', wd = B.st === 'aim' || B.st === 'swing' ? B.warn : 0, hot = .5 + .5 * flick(t * 46), free = B.st === 'free';
  // where it will come down, and which way it will swing
  if (B.st === 'aim') { const x = B.to, w = lerp(180, 106, ease(Math.min(1, B.warn * 2))), on = B.held ? .75 + .25 * flick(t * 40) : 0; for (const s of [-1, 1]) for (const [k, c, gl] of [[13, DARK, 1], [B.held ? 8 : 4, B.held ? HOT : FOE, B.held ? 2.2 + on : 1.1]]) ribbon(x + s * w, 60, x + s * w, LOW, k, c, gl, .4, .015, B.held ? 1 : .45); ring(x, LOW + 6, w, w * .26, B.held ? 1 : .2); if (B.held) for (const s of [-1, 1]) for (const y of [200, 350, 500]) for (const k of [0, 30]) { const q = x + s * (w + 34 + k + 26 * ((t * 2.2) % 1)); for (const v of [-26, 26]) streak([[q - s * 20, y + v, 1, .8], [q, y, 7, .9]], HOT, 1.9); } }
  if (B.st === 'swing') { const y = B.lane - 86, o = (t * 900) % 170; for (const s of [-1, 1]) for (const [k, c, gl] of [[12, DARK, 1], [4.5, FOE, 1.2 + 1.6 * wd]]) ribbon(view.cam - 900, y + s * 122, view.cam + 900, y + s * 122, k, c, gl, .4, .015, .3 + .6 * wd); for (let i = -5; i < 6; i++) { const x = view.cam + i * 170 + o * B.dir; for (const v of [-46, 46]) streak([[x - B.dir * 40, y + v, 1, wd * .7], [x, y, 8, wd * .9]], FOE, 1.8); } }
  if (B.pin) { const P = B.pin; if (!P.shut) ring(P.to[0], P.to[1], lerp(150, 78, ease(P.warn || 0)), 0, P.warn || 0); const f = pinchFig(P, t, .85); edge(f, P.shut ? GOLD : FOE, P.shut ? 2 : 1.2 + 1.3 * (P.warn || 0), .03); put(f, { lift: .03 }); lampAt(P.to[0], P.to[1] - 60, 190, P.shut ? [1, .8, .4] : [.6, .4, 1], .35); }
  lampAt(g[0], g[1], 210, open && B.lit ? [1, .8, .4] : [.5, .4, 1], .22 + B.hurt * .7); lampAt(B.x, B.y - 90, 210, [1, .7, .3], free ? .5 + .3 * hot : .2, .6);
  const b = bellFig(B, .74 + wd * .2 + (free ? .3 : 0)), ec = free ? GOLD : wd ? [1, .35 + .4 * hot, .2 + .4 * hot] : FOE;
  if (!free || B.up < 1) { const q = free ? [g[0], B.y0 - 340 - B.up * 620, g[2]] : g, f = handFig(B, q, t, .78 + B.hurt * .5, free), ghost = open && !B.lit; edge(f.filter(p => p[4] !== 'far'), open ? (B.lit ? GOLD : VIOLET) : FOE, open ? (B.lit ? 2.3 : .8) : 1.1, .03, ghost ? .6 : 1); put(f, { lift: .03, ...(ghost ? { alpha: .55 } : {}), ...(B.hurt > .6 ? { hot: B.hurt * .1 } : {}) }); }
  edge(b, ec, free ? 2.4 : 1.25 + wd * 1.3, .035); put(b, { lift: .035 });
  const [u] = project(B.x, 400); if ((u < .02 - view.side || u > .98 + view.side) && B.st !== 'come' && B.st !== 'hover') { const sd = Math.sign(B.x - view.cam), X = view.cam + sd * (740 + view.side * 2600); for (const k of [0, 34]) for (const v of [-40, 40]) streak([[X - sd * (k + 26), 420 + v, 1, .9], [X - sd * k, 420, 9, .9]], free ? GOLD : FOE, 2.1); }
}
export const ring = (x, y, r, ry, w) => { ry ||= r; for (let i = 0; i < 36; i++) { const p = i / 36 * TAU, v = (i + 1) / 36 * TAU, q = [x + Math.cos(p) * r, y + Math.sin(p) * ry, x + Math.cos(v) * r, y + Math.sin(v) * ry]; ribbon(...q, 13, DARK, 1, .4, .02, .4 + .5 * w); ribbon(...q, 5, FOE, 1.3 + 1.6 * w, .55, .02, .5 + .5 * w); } };
