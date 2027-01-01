// What makes one night different from another. Every night after the first has a rule of its own.
import { TAU, R, cl, lerp, ease } from './geom.js';
import { TOP, BOTTOM, light } from './lamp.js';
import { band as ribbon, streak, lampAt, shadeAt } from './gfx.js';
import { pinchFig } from './bugs.js';
import { play } from './sound.js';
import { ring } from './dawn.js';
import { S, RAD, DARK, FOE, later, say, hurt, kill, score, spray, distTo, edge, put, pace } from './fight.js';

const RULES = {
  hornets: ['Hornets', 'Some wasps carry a hornet inside'],
  brass: ['Brass', 'Some wear brass. The first cut only breaks it open'],
  fingers: ['Fingers', 'The Snuffer does not wait for dawn. Get away from its fingers'],
  twins: ['Twins', 'Some are tied in pairs. Cut both, or the other comes back'],
  wind: ['Open windows', 'The wind blows at every lamp'],
  barred: ['Iron doors', 'Every door is barred, and every gift is stronger'],
};
const NIGHT = [[], [], ['hornets'], ['brass'], ['fingers'], ['twins'], ['wind'], ['barred', 'hornets'], ['brass', 'twins'], Object.keys(RULES)];
export const rule = k => NIGHT[S.night].includes(k);
export const nightName = n => n === 9 ? 'Everything' : NIGHT[n].map((k, i) => i ? RULES[k][0].toLowerCase() : RULES[k][0]).join(' and ');
export const nightSays = n => n === 9 ? 'Everything from the nights before' : NIGHT[n].length > 1 ? 'You know them. Now both at once' : NIGHT[n].map(k => RULES[k][1]).join('. ');

export const F = { pin: null, cool: 6, woven: [], n: {} };
let told = {}; const tell = (k, s, t = 3.2) => { if (!told[k]) { told[k] = 1; say(s, t); } }, count = k => { F.n[k] = (F.n[k] || 0) + 1; };
export const clearNight = () => { F.pin = null; F.cool = S.night > 8 ? 14 : 6; F.woven = []; };
export const forgetNight = () => { clearNight(); told = {}; };
const often = p => Math.random() < p * (S.easy ? .7 : 1) * [1, .7, .5][(S.night > 6) + (S.night > 8)];

// ---- who comes in ----
const WEARS = ['wasp', 'midge', 'moth', 'hopper', 'white', 'spider'], PAIRS = ['wasp', 'midge', 'moth', 'hopper', 'white'];
export function dressUp(e) {
  if (S.mode !== 'play') return; if (rule('brass') && WEARS.includes(e.k) && often(.28)) { e.brass = 1; later(.8, () => tell('brass', RULES.brass[1])); return; }
  if (rule('twins') && PAIRS.includes(e.k) && often(.21)) { const m = twin(e, 1); later(.9, () => { if (!m.dead) tell('twins', RULES.twins[1], 3.8); }); }
}
const twin = (e, side) => { const m = { ...e, x: e.x + 130 * side, y: cl(e.y + 60, TOP + 20, BOTTOM - 20), ph: R(0, 6), side: -e.side, cool: R(.5, 1.4), st: 'wake', t: 0, vx: 0, vy: 0, hop: null, goal: null, full: 0, dead: 0, brass: 0, tied: 0, veil: 0, mate: e }; e.mate = m; S.foes.push(m); return m; };

// ---- what happens when you cut one ----
// Brass breaks first. Returns true when that was all.
export function brassTurns(e, d) {
  if (e.guard > 0) return true; if (!e.brass) return false; e.brass = 0; e.guard = .22; e.vx += d[0] * 420; e.vy += d[1] * 420; if (e.st !== 'wake') { e.st = 'go'; e.t = 0; } e.cool = Math.max(e.cool, .7); play('clang'); play('shards'); spray(e.x, e.y, 26, [1, .7, .28], 620, d); light.flash(e.x, e.y, 150, .6); S.shake(5); count('brass broken'); return true;
}
export function afterKill(e, gen) {
  if (S.mode !== 'play') return; if (e.mate) { if (e.mate.dead) { count('pairs cut'); play('snap'); } else { F.woven.push({ t: 0, d: S.easy ? 4 : 3, k: e.k, mate: e.mate }); play('silk'); count('halves cut'); } }
  else if (rule('hornets') && e.k === 'wasp' && gen === 0 && often(.45)) { const { x, y } = e; S.foes.push({ k: 'hornet', guard: .2, x, y, a: R(0, TAU), st: 'wake', t: .15, age: 0, ph: R(0, 6), vx: R(-200, 200), vy: -260, s: 1, glow: 0, side: Math.random() < .5 ? 1 : -1, cool: R(.5, 1), open: 0, full: 0 }); play('buzz'); count('hornets'); tell('hornets', 'There was a hornet inside', 2.6); }
}

// ---- time passes ----
export function nightStep(dt) {
  if (S.mode === 'dead') return;
  for (const w of F.woven) { w.t += dt; if (w.mate.dead || S.mode !== 'play') w.done = 1; else if (w.t > w.d) { w.done = 1; const m = twin(w.mate, Math.random() < .5 ? 1 : -1); m.k = w.k; play('wake'); count('came back'); } } F.woven = F.woven.filter(w => !w.done);
  if (!rule('fingers') || S.lamp > 3) return; const H = S.H, P = F.pin, on = S.mode === 'play' && !S.over && S.foes.length > 0; dt *= Math.sqrt(pace());
  if (!P) { if (on && (F.cool -= dt) < 0) { F.pin = { to: [H.x, H.y], gap: 1, t: 0, warn: 0 }; play('creak'); tell('fingers', RULES.fingers[1], 3.6); } return; }
  const D = 1.02; P.t += dt; P.warn = Math.min(1, P.t / D); if (P.warn < .34) { P.to[0] += (H.x + H.vx * .05 - P.to[0]) * Math.min(1, dt * 9); P.to[1] += (cl(H.y + H.vy * .05, 170, 730) - P.to[1]) * Math.min(1, dt * 9); }
  P.gap = P.t < D ? 1 - .25 * ease(P.warn) : Math.max(0, .75 * (1 - (P.t - D) / .09));
  if (!P.shut && P.gap <= 0) {
    P.shut = 1; play('snuff'); play('catch'); S.shake(9); light.eat(...P.to, 200); count('pinches'); if (Math.hypot(H.x - P.to[0], H.y - P.to[1]) < 76) hurt(...P.to, 'fingers');
    let n = 0; for (const e of S.foes) if (!e.dead && e.st !== 'wake' && Math.hypot(e.x - P.to[0], e.y - P.to[1]) < 40 + RAD[e.k]) { if (kill(e, [e.x - 60, e.y], [e.x + 60, e.y], [1, 0], 1)) n++; } S.foes = S.foes.filter(e => !e.dead); if (n) { score(n, .5); count('caught in the fingers'); }
    later(.1, () => tell('snip', 'Cut them now, while they are shut', 2.4));
  }
  if (P.t > D + 1.15) { F.pin = null; F.cool = R(6, 9) + (S.night > 8 ? 6 : 0); }
}
// Cut the shut fingers and they stay away for a while, and leave their light to you.
export function cutFingers(A, E) {
  const P = F.pin; if (!P?.shut || distTo({ x: P.to[0], y: P.to[1] - 50 }, A, E) > 78) return 0; F.pin = null; F.cool = 14; spray(...P.to, 34, [.7, .6, 1], 640); play('groan'); S.shake(10); light.add(P.to[0], P.to[1], 330); light.flash(...P.to, 300, 1); S.H.breath = 3; count('fingers cut'); return 1;
}

// ---- drawing ----
const SILVER = [.82, .80, 1], BRASS = [[.62, .40, .13], [.80, .55, .20], [.48, .30, .10], [.92, .70, .32]], plated = new WeakMap();
export const plate = (e, parts) => e.brass ? parts.map(p => { if (p.legs) return p; if (!plated.has(p[0])) plated.set(p[0], p[0].map((q, i) => ({ ...q, col: BRASS[i % 4] }))); return [plated.get(p[0]), p[1], { ...p[2], lead: 3.4 }]; }) : parts;
export function shadeNight() { if (F.pin) shadeAt(...F.pin.to, 150, .5); }
export function drawPairs(t) {
  for (const e of S.foes) { const m = e.mate; if (!m || e.dead || m.dead || e.x > m.x) continue; const u = Math.min(e.glow, m.glow), q = [...Array(7)].map((_, i) => { const s = i / 6; return [lerp(e.x, m.x, s), lerp(e.y, m.y, s) + Math.sin(s * Math.PI) * 26 + Math.sin(t * 9 + i * 1.9) * 4 * Math.sin(s * Math.PI)]; }); for (let i = 0; i < 6; i++) ribbon(...q[i], ...q[i + 1], 14, DARK, 1, .4, .02, .85 * u); streak(q.map(p => [...p, 5, u]), SILVER, 1.9); }
  // the other half on its way back
  for (const w of F.woven) { const m = w.mate, u = w.t / w.d, n = 30, r = RAD[m.k] + 26; for (let i = 0; i < n * u; i++) { const a = -Math.PI / 2 + i / n * TAU, b = a + TAU / n; ribbon(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, m.x + Math.cos(b) * r, m.y + Math.sin(b) * r, 13, DARK, 1, .4, .02, .8); streak([[m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, 5, 1], [m.x + Math.cos(b) * r, m.y + Math.sin(b) * r, 5, 1]], SILVER, 1.6 + u * 1.2); } }
}
export function drawFingers(t) {
  const P = F.pin; if (!P) return; if (!P.shut) ring(P.to[0], P.to[1], lerp(150, 78, ease(P.warn)), 0, P.warn); const u = Math.min(1, P.t * 4), f = pinchFig(P, t, .85); edge(f, P.shut ? [1, .86, .5] : FOE, P.shut ? 2 : 1.2 + 1.3 * P.warn, .03, u); put(f, { lift: .03, alpha: u }); lampAt(P.to[0], P.to[1] - 60, 190, P.shut ? [1, .8, .4] : [.6, .4, 1], .35);
}
