// The game: four lamps, one for each season, and your own at dawn, their waves, and what lives in the glass.
import { TAU, R, cl, lerp, ease, turn, angle, app, cutPanes, rigid, com, mat, pane } from './geom.js';
import { PW, TOP, BOTTOM, view, wrapD, light, project, use, toScreen } from './lamp.js';
import { fx, show, begin, drawPanes, contour, band as ribbon, line, streak, dot, lampAt, shadeAt, render, flick } from './gfx.js';
import { GLASS, ORDER, level, offer, gift } from './glass.js';
import { DOOR, ABOUT, open, close, hit, split, hallStep, drawHall } from './hall.js';
import { F, rule, nightName, nightSays, clearNight, forgetNight, dressUp, brassTurns, afterKill, nightStep, cutFingers, plate, shadeNight, drawPairs, drawFingers } from './nights.js';
import { P, WIDE, deed, charged, clearPowers, leaveImage, popImage, fooled, stroke, sees, ring, chained, powersStep, drawPowers } from './powers.js';
import { record, relit, setNight, arrive as atHouse, goIn, houseStep, houseCamera, drawHouse } from './house.js';
import { figure, koiPart, koiWidth, word, HERO_TAIL } from './bugs.js';
import { play, band, setSlow, tune } from './sound.js';
import { W, clearWeb, forget, dress, strip, cutWeb, shardWeb, spiderStep, dropperStep, webStep, drawWeb, arrive } from './autumn.js';
import { N, clearSnow, forgetSnow, trail, whiteStep, frostStep, snowStep, cutOwl, shadeSnow, drawSnow, takeOff } from './winter.js';
import { G, clearField, forgetField, windReach, sow, dodge, hopperStep, hornetStep, nestStep, cutField, fieldStep, shadeField, drawField, awake, windStep, drawGust } from './summer.js';
import { Z, clearDawn, forgetDawn, arriveHome, cutHand, dawnStep, shadeDawn, drawDawn, breakLoose, useFigure } from './dawn.js';

export const REACH = 440, BREATH = 3, reach = () => S.mode === 'doors' ? 900 : S.mode === 'choose' ? 600 : REACH;
// How far you can cut that way: wind helps or hinders.
export const reachTo = (dx, dy) => reach() * (gusty() ? windReach(dx, dy) : 1) * (S.H.dim && !view.flat && S.mode !== 'choose' ? 1 + .5 * has('turquoise') : 1);
export const S = { mode: 'title', wave: 0, foes: [], shots: [], bits: [], marks: [], sparks: [], letters: [], koi: null, H: null, t: 0, slow: 1, stop: 0, chain: 0, chainT: 0, best: 0, hits: 0, time: 0, say: null, aim: null, move: [0, 0], deaths: 0, over: 0, big: 0, night: 1, frags: [], lines: [], ghosts: [], offers: [], still: 0, lost: null, finished: false, lamp: 0, dark: 0, stage: 0, route: ['lily'], hard: 0, into: null, ties: [], sky: 0, got: [], fresh: [], skip: 0, easy: false, fails: 0 };
const has = k => level(S.H, k);
// Each night is faster and fuller than the last, and so is each lamp in it, whichever it is.
const STAGE = [0, .16, .28, .40, .38];
export const pace = () => (1 + .025 * (S.night - 1) + STAGE[S.stage] + (S.hard ? .10 : 0) + LAMPS[S.lamp].speed(S.wave)) * (S.easy ? .72 : 1);
const on = k => !view.flat && LAMPS[S.lamp].name === k, web = () => on('web'), snow = () => on('owl'), field = () => on('poppy'), dawn = () => on('dawn'), gusty = () => field() || (rule('wind') && !view.flat && S.lamp < 4), late = n => S.lamp > 0 || S.wave > n;
export const RAD = { wasp: 44, moth: 62, midge: 40, beetle: 52, spider: 46, dropper: 46, white: 54, frost: 46, hopper: 48, hornet: 32, nest: 62 }, GLOW = { hopper: [.7, 1, .3], hornet: [1, .6, .2], nest: [1, .75, .4], white: [.8, .9, 1], frost: [.4, .75, 1], spider: [.85, .35, 1], dropper: [.3, .9, 1], wasp: [1, .42, .3], moth: [.5, .45, 1], midge: [.6, 1, .5], beetle: [.4, 1, .6] };
const LILY = [
  [['wasp', .2], ['wasp', .9], ['wasp', 2.2], ['wasp', 2.6]],
  [['wasp', .1], ['wasp', .3], ['midge', .8], ['midge', 2.2], ['wasp', 2.6], ['wasp', 2.8], ['wasp', 4.4]],
  [['moth', .1], ['moth', .4], ['wasp', 1], ['wasp', 1.3], ['midge', 2.4], ['moth', 3.4], ['wasp', 4], ['wasp', 4.2], ['midge', 5]],
  [['beetle', .1], ['wasp', .8], ['wasp', 1], ['midge', 2], ['beetle', 3], ['wasp', 3.6], ['midge', 4], ['wasp', 4.6], ['moth', 5.2], ['beetle', 6], ['wasp', 6.4]],
  [['midge', .1], ['midge', .3], ['midge', .5], ['moth', 1.2], ['beetle', 2], ['wasp', 2.6], ['wasp', 2.8], ['moth', 3.4], ['midge', 4], ['wasp', 4.6], ['wasp', 4.8], ['beetle', 5.6], ['midge', 6.4], ['midge', 6.6], ['wasp', 7.4], ['moth', 7.8]],
  [['wasp', .1], ['wasp', .2], ['wasp', .3], ['wasp', .4], ['beetle', 1.6], ['moth', 2], ['midge', 2.6], ['midge', 2.8], ['beetle', 3.6], ['wasp', 4.2], ['wasp', 4.4], ['moth', 4.8], ['wasp', 5.6], ['wasp', 5.8], ['wasp', 6], ['beetle', 7], ['beetle', 7.2], ['midge', 8], ['midge', 8.2], ['midge', 8.4], ['wasp', 9.2], ['wasp', 9.4], ['wasp', 9.6], ['moth', 10]],
];
const AUTUMN = [
  [['spider', .1], ['spider', .8], ['wasp', 2], ['wasp', 2.2], ['spider', 3.4], ['wasp', 4], ['wasp', 4.2]],
  [['dropper', .1], ['wasp', .8], ['wasp', 1], ['spider', 1.8], ['dropper', 2.8], ['wasp', 3.6], ['wasp', 3.8], ['dropper', 5], ['spider', 5.4]],
  [['moth', .1], ['spider', .4], ['dropper', 1], ['dropper', 1.8], ['wasp', 2.8], ['wasp', 3], ['wasp', 3.2], ['spider', 4], ['moth', 4.6], ['dropper', 5.4], ['wasp', 6], ['wasp', 6.2]],
  [['midge', .1], ['midge', .3], ['spider', 1], ['dropper', 1.8], ['spider', 2.4], ['wasp', 3.2], ['wasp', 3.4], ['midge', 4], ['dropper', 4.6], ['dropper', 5.2], ['beetle', 6], ['wasp', 6.6], ['wasp', 6.8], ['spider', 7.4]],
  [['spider', .1], ['spider', .2], ['spider', .3], ['wasp', 1.4], ['wasp', 1.6], ['dropper', 2.2], ['dropper', 2.6], ['midge', 3.2], ['wasp', 4], ['wasp', 4.2], ['wasp', 4.4], ['moth', 5], ['dropper', 5.6], ['dropper', 6], ['spider', 6.6], ['spider', 6.8], ['beetle', 7.6], ['wasp', 8.2], ['wasp', 8.4], ['wasp', 8.6], ['dropper', 9.2], ['midge', 9.4], ['midge', 9.6]],
];
const WINTER = [
  [['white', .1], ['wasp', .8], ['white', 1.2], ['wasp', 2], ['white', 2.6], ['wasp', 3.2], ['wasp', 3.4], ['white', 4.2], ['white', 4.4]],
  [['frost', .1], ['white', .6], ['white', .9], ['wasp', 2], ['frost', 2.8], ['wasp', 3.6], ['white', 4.2], ['wasp', 5], ['white', 5.4]],
  [['white', .1], ['white', .3], ['midge', 1], ['frost', 1.8], ['wasp', 2.8], ['wasp', 3], ['moth', 3.6], ['white', 4.4], ['frost', 5], ['wasp', 5.6], ['wasp', 5.8], ['wasp', 6], ['white', 6.4], ['midge', 6.8], ['white', 7]],
  [['frost', .1], ['frost', .4], ['wasp', 1.2], ['wasp', 1.4], ['white', 2.2], ['white', 2.4], ['beetle', 3.2], ['midge', 4], ['midge', 4.2], ['frost', 5], ['white', 5.6], ['white', 5.8], ['wasp', 6.4], ['wasp', 6.6], ['wasp', 6.8], ['white', 7.2], ['beetle', 7.6], ['midge', 8.2], ['white', 8.4]],
  [['white', .1], ['white', .2], ['white', .3], ['frost', 1.2], ['wasp', 2], ['wasp', 2.2], ['wasp', 2.4], ['midge', 3.2], ['frost', 3.8], ['white', 4.6], ['white', 4.8], ['beetle', 5.4], ['wasp', 6.2], ['wasp', 6.4], ['frost', 7], ['frost', 7.2], ['midge', 7.8], ['white', 8.4], ['white', 8.6], ['wasp', 9.2], ['wasp', 9.4], ['white', 9.8]],
];
const SUMMER = [
  [['hopper', .1], ['wasp', .9], ['hopper', 1.8], ['wasp', 2.8], ['hopper', 3.6], ['wasp', 4.2], ['wasp', 4.4]],
  [['nest', .1], ['wasp', 1.4], ['hopper', 2.2], ['wasp', 3], ['hopper', 4], ['midge', 4.6], ['hopper', 5.2]],
  [['moth', .1], ['hopper', .4], ['nest', 1.2], ['wasp', 2.2], ['wasp', 2.4], ['hopper', 3.2], ['midge', 4], ['midge', 4.2], ['hopper', 5], ['wasp', 5.6], ['wasp', 5.8]],
  [['nest', .1], ['nest', .6], ['hopper', 1.6], ['hopper', 1.8], ['beetle', 2.8], ['wasp', 3.6], ['wasp', 3.8], ['hopper', 4.6], ['midge', 5.2], ['moth', 5.8], ['wasp', 6.4], ['hopper', 7]],
  [['hopper', .1], ['hopper', .2], ['hopper', .3], ['nest', 1.4], ['wasp', 2.4], ['wasp', 2.6], ['midge', 3.4], ['midge', 3.6], ['nest', 4.2], ['hopper', 5], ['hopper', 5.2], ['wasp', 6], ['wasp', 6.2], ['wasp', 6.4], ['beetle', 7.2], ['moth', 7.6], ['hopper', 8.4], ['hopper', 8.6], ['wasp', 9.2], ['wasp', 9.4]],
];
const LAMPS = [
  { name: 'lily', gain: .37, speed: w => .06 * Math.max(0, w - 1), waves: LILY, extra: ['wasp', 'wasp', 'midge', 'moth', 'beetle'], hello: 'Light the lamp', glass: () => true, boss: () => swallow() },
  { name: 'poppy', season: 'Summer', gain: .36, speed: w => .06 * w, waves: SUMMER, extra: ['wasp', 'hopper', 'midge', 'hopper', 'wasp'], hello: 'Mind the wind', glass: n => n % 2 === 1, boss: () => awake() },
  { name: 'web', season: 'Autumn', gain: .31, speed: w => .07 * w - .04, waves: AUTUMN, extra: ['wasp', 'spider', 'dropper', 'wasp', 'midge'], hello: 'Cut a thread, and what hangs from it falls', glass: n => n % 2 === 1, boss: () => arrive() },
  { name: 'owl', season: 'Winter', gain: .48, speed: w => .07 * w + .08, waves: WINTER, extra: ['wasp', 'white', 'frost', 'white', 'midge'], hello: 'Light gives you away. Keep to the dark', glass: n => n % 2 === 1, boss: () => takeOff() },
  { name: 'dawn', pic: 'lily', gain: .40, speed: () => 0, waves: [], extra: ['wasp'], full: 1, start: () => arriveHome() },
];
export const waves = () => LAMPS[S.lamp].waves.length;
function setLamp(n) { S.lamp = n; close(); S.into = null; const L = LAMPS[n]; use(L.pic || L.name); show(); tune(L.name); clearWeb(); clearSnow(); clearField(); clearDawn(); clearNight(); clearPowers(); S.unhurt = S.hits; light.reset(L.full || 0); }
const TELL = { hopper: 'Grasshoppers jump over your cut. Get them as they land', nest: 'Hornets keep coming until you split the nest', white: 'White moths hide in the light', frost: 'Frost grows until it bursts', spider: 'Spiders spin threads across your way', dropper: 'Cut the thread it hangs from', midge: 'You can cut what they shoot', moth: 'Moths eat the light, and spit it out when they are full', beetle: 'Its shell turns your blade. Go around it' };
let queue = [], told = {}, clearT = 0, wait = [];
export const later = (t, fn) => wait.push({ t, fn });
// A lesson stays until it has been read: what is said meanwhile waits its turn.
export const say = (s, d = 3.2, keep = 0) => { if (S.say?.keep && !keep) S.after = { s, t: d }; else S.say = { s, t: d, keep }; };
// What a new player cannot guess, said at the moment it happens, in the first two nights only. A ring shows what it is about.
S.taught = {};
// For whoever counts how runs go. See count.js.
const note = (...a) => S.note?.(...a);
const teach = (k, s, d, ring) => { if (told[k] || (S.taught[k] || 0) > 1) return false; told[k] = 1; S.taught[k] = (S.taught[k] || 0) + 1; S.learn?.(); say(s, d, 1); S.ring = ring ? { k: ring, t: 0 } : null; return true; };
const spent = () => teach('tail', 'Out of cuts. The gold in your tail shows how many you have\nEverything you cut gives one back', 4.6, 'tail');

const evening = () => { S.stage = 0; S.needles = 0; S.route = ['lily']; S.hard = 0; S.into = null; close(); };
const newHero = (x, y) => ({ k: 'hero', x, y, vx: 0, vy: 0, a: 0, s: 1, wings: [1, 1, 1, 1], whole: [1, 1, 1, 1], glass: [null, null, null, null], life: 4, breath: BREATH, inv: 0, dash: null, aimK: 0, aimT: 0, tail: [...Array(HERO_TAIL + 1)].map((_, i) => [x - 20 - i * 12, y]), glow: 1 });
export function title(keep) { note('title'); if (S.lamp) setLamp(0); S.dawn = 0; clearDawn(); forgetDawn(); evening(); S.dark = 0; forget(); forgetSnow(); forgetField(); forgetNight(); Object.assign(S, { mode: 'title', wave: 0, foes: [], shots: [], koi: null, aim: null, chain: 0, best: 0, hits: 0, time: 0, deaths: 0, over: 0, stop: 0, frags: [], lines: [], ghosts: [], offers: [], still: 0, lost: null, after: null, ring: null }); told = {}; queue = []; wait = []; S.home = undefined; S.bits = []; S.sparks = []; S.marks = []; S.ties = []; S.skip = 0; S.sky = S.finished ? 1 : 0; clearPowers(); S.finished = false; S.nest = 0; S.H = newHero(-668, 590); light.reset(0); atHouse(); band('title'); S.letters = word.map((panes, i) => ({ panes, x: -448 + (i - 1) * 250, y: 300, in: 1 - (keep ? .7 + i * .15 : 0) })); }
// A gentle night: everything is slower, wings grow back after every wave, and lead takes the first hits at every lamp.
const soften = n => { const H = S.H; if (!S.easy) return; if (n) later(.3, heal); else H.lead = Math.max(H.lead || 0, 2); };
export function startWave(n) { S.wave = n; soften(n); if (LAMPS[S.lamp].start) { LAMPS[S.lamp].start(); return; } S.mode = 'play'; queue = LAMPS[S.lamp].waves[n].map(([k, t]) => ({ k, t: t / pace() })); for (let i = 1; i <= (S.night === 6) + (S.hard ? rule('barred') ? 1 : 2 : 0); i++) queue.push({ k: S.lamp || n > 2 ? LAMPS[S.lamp].extra[Math.random() * 5 | 0] : ['wasp', 'wasp', 'midge'][Math.random() * 3 | 0], t: R(1, 6) }); clearT = 0; band('play', (S.lamp ? .5 : .3) + n * .12); if (n === 1 && !S.lamp && S.night === 1) teach('goal', `Wave 2 of ${waves()}. Light the whole lamp`, 3.2); if (!n && (S.lamp || S.night > 1 || !teach('lamp', 'You are on a lamp. Everything you cut lights it up', 4.4))) say(LAMPS[S.lamp].hello, 3.4); if (web()) dress(n); if (field()) sow(n); if (snow()) N.rest = n ? 1.2 : 3.4; }

// ---- places ----
const darkSpot = () => { let b = null, m = 9; for (let i = 0; i < 14; i++) { const a = R(0, TAU), d = R(330, 560), x = S.H.x + Math.cos(a) * d * 1.15, y = cl(S.H.y + Math.sin(a) * d * .8, TOP + 30, BOTTOM - 30); if (Math.hypot(x - S.H.x, y - S.H.y) < 250) continue; const l = light.around(x, y, 130) + Math.random() * .25; if (l < m) { m = l; b = [x, y]; } } return b || [S.H.x + 400, 400]; };
export const spawn = k => { const [x, y] = k === 'nest' ? [S.H.x + R(330, 540) * (Math.random() < .5 ? 1 : -1), R(170, 270)] : k === 'dropper' ? [S.H.x + R(160, 420) * (Math.random() < .5 ? 1 : -1), TOP + 14] : darkSpot(), a = Math.atan2(S.H.y - y, S.H.x - x); S.foes.push({ k, x, y, a, st: 'wake', t: 0, age: 0, ph: R(0, 6), vx: 0, vy: 0, s: k === 'wasp' ? 1.12 : 1.08, glow: 0, side: Math.random() < .5 ? 1 : -1, cool: R(.2, 1), open: 0, full: 0 }); dressUp(S.foes[S.foes.length - 1]); play('wake'); light.flash(x, y, 90, .5); if (TELL[k] && !told[k]) { told[k] = 1; later(.7, () => say(TELL[k], 3.6)); } };

// ---- cutting ----
export const distTo = (p, A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], u = cl(((p.x - A[0]) * dx + (p.y - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(A[0] + dx * u - p.x, A[1] + dy * u - p.y); };
export const world = parts => parts.flatMap(q => q.legs ? [] : q[0].map(p => ({ ...p, pts: p.pts.map(v => app(q[1], v)), o: p.o, tri: null, glow: p.glow * (q[2].glow ?? 1) })));
// Panes in the world, split along the slash. The halves slide apart, then break up.
export function sever(ps, x, y, r, A, B, d, o = {}) {
  let n = [-d[1], d[0]], off = (x - A[0]) * n[0] + (y - A[1]) * n[1]; off = cl(off, -r * .4, r * .4); const p0 = [x - n[0] * off, y - n[1] * off], halves = cutPanes(ps, p0, [p0[0] + d[0], p0[1] + d[1]]);
  halves.forEach((h, i) => { if (!h.length) return; const s = i ? -1 : 1, k = o.slow || 1; S.bits.push(rigid(h, { vx: d[0] * (i ? 60 : 150) + n[0] * s * 95 * k, vy: d[1] * (i ? 60 : 150) + n[1] * s * 95 * k, w: s * R(.4, 1.4), hot: 1, hold: (o.hold ?? .26) + i * .07, whole: 1 })); });
  streak([[p0[0] - d[0] * r, p0[1] - d[1] * r, 0], [p0[0], p0[1], 9], [p0[0] + d[0] * r, p0[1] + d[1] * r, 0]], [1, 1, 1], 2);
}
export function crumble(b) { const c = Math.cos(b.a), s = Math.sin(b.a); if (S.bits.length < 420) for (const p of b.panes) { const q = rigid([{ ...p, pts: p.pts.map(v => [b.x + v[0] * c - v[1] * s, b.y + v[0] * s + v[1] * c]) }], {}); S.bits.push({ ...q, vx: b.vx * .8 + (q.x - b.x) * 2.4 + R(-50, 50), vy: b.vy * .8 + (q.y - b.y) * 2 - R(10, 170), w: R(-7, 7), hot: .25, t: 0 }); } if (Math.random() < .7) play('shards'); }
export const spray = (x, y, n, c, v = 420, d = null) => { for (let i = 0; i < n && S.sparks.length < 260; i++) { const a = d ? Math.atan2(d[1], d[0]) + R(-.7, .7) : R(0, TAU), q = R(.15, 1) * v; S.sparks.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, d: R(.25, .8), c, w: R(1.2, 3.2) }); } };

// From the edge of the lamp a cut goes on, mirrored.
const atRim = y => y <= TOP + 14 || y >= BOTTOM - 14;
const bounceTo = (b, d, lv) => { const up = b[1] > 400 ? -1 : 1, dy = up * Math.max(.42, Math.abs(d[1])), L = Math.hypot(d[0], dy), k = 230 + 90 * lv; return [b[0] + d[0] / L * k, cl(b[1] + dy / L * k, TOP, BOTTOM)]; };
const legTo = (a, b, o) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { a, b, t: 0, d: Math.max(.045, len / 5200), dir: [(b[0] - a[0]) / len, (b[1] - a[1]) / len], ...o }; };
export function slash(tx, ty) {
  const H = S.H; if (H.dash || S.over || S.mode === 'dead') return false; breakLoose(); if (S.mode === 'choose' || S.mode === 'doors') H.breath = BREATH; if (H.breath < 1) { play('empty'); H.dry = .3; note('dry'); spent(); return false; }
  const dx = tx - H.x, dy = ty - H.y, L = Math.hypot(dx, dy) || 1, k = cl(L, 130, reachTo(dx, dy)), e = [H.x + dx / L * k, cl(H.y + dy / L * k, TOP, BOTTOM)];
  const wide = charged() ? WIDE : 0; leaveImage(); H.breath--; H.a = Math.atan2(dy, dx); H.dash = legTo([H.x, H.y], e, { wide, dir: [dx / L, dy / L], bounce: has('emerald'), turns: has('opal'), hit: 0 }); S.aim = null; H.aimT = 0; play('dash'); return true;
}
// One enemy falls apart along a cut from A to B. gen counts how far it is from your own blade.
export function kill(e, A, B, d, gen = 0) {
  if (brassTurns(e, d)) return 0; e.dead = 1; const g = e.glow; sever(world(figure({ ...e, glow: Math.max(.7, g) }, S.t)), e.x, e.y, RAD[e.k], A, B, d); spray(e.x, e.y, 16, GLOW[e.k], 520); light.flash(e.x, e.y, 200, .5); light.add(e.x, e.y, 158 + 24 * Math.min(6, S.chain) + (e.full || 0) * 90); if (gen < 2) burst(e.x, e.y, gen); afterKill(e, gen); return 1;
}
// What a kill gives you. Only your own blade gives a whole cut back.
export function score(n, back = 1) {
  const H = S.H; H.breath = Math.min(BREATH, H.breath + n * back); S.chain += n; S.chainT = 2.2; if (Math.floor(S.chain / 12) > Math.floor((S.chain - n) / 12)) later(.3, heal); S.best = Math.max(S.best, S.chain); chained(n); S.stop = Math.max(S.stop, back < 1 ? .03 : Math.min(.14, .055 + n * .02)); fx.flash = Math.max(fx.flash, back); S.shake((4 + n * 2.5) * (back < 1 ? .5 : 1)); play('cut', { n, chain: S.chain }); if (S.mode === 'play' && !S.foes.some(e => !e.dead) && !queue.length) { S.stop = .12; S.big = .55; }
}
// Returns how many it hit, or -1 when it was turned away. An echo cuts like you do, but does not push you back.
export function land(A, B, echo, wide = 0) {
  const H = S.H, L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], E = [B[0] + d[0] * 46, B[1] + d[1] * 46]; let n = 0, back = false;
  S.marks.push({ A, B: E, t: 0, c: echo ? GLASS[echo === true ? 'violet' : echo].light : wide ? GLASS.jade.light : null, k: [...Array(9)].map(() => R(-7, 7)) }); light.flashLine(A, E, .55); if (snow()) trail(A, B);
  if (S.mode === 'choose') { if (!echo) take(A, E, d); return 0; } if (S.mode === 'doors') { if (!echo) enter(A, E, d); return 0; }
  if (has('cobalt') && S.mode !== 'title' && (!echo || (echo === true && has('violet')))) { for (const o of wide ? [-WIDE, 0, WIDE] : [0]) { S.lines.push({ A: [A[0] - d[1] * o, A[1] + d[0] * o], B: [E[0] - d[1] * o, E[1] + d[0] * o], t: 0, d: 2.4 * has('cobalt'), k: [...Array(12)].map(() => R(-1, 1)) }); if (S.lines.length > 6) S.lines.shift(); } play('freeze'); }
  for (const e of S.foes) {
    if (e.dead || distTo(e, A, E) > RAD[e.k] * .92 + 12 + wide) continue; if (!echo) sees(e);
    if (e.st === 'falling' || dodge(e, d)) continue; if (e.k === 'beetle' && e.open < .5 && !(e.tied > 0) && d[0] * Math.cos(e.a) + d[1] * Math.sin(e.a) < -.35 && e.st !== 'wake' && !(S.still > 0)) { back = !echo; e.vx += d[0] * 260; e.vy += d[1] * 260; spray(e.x - d[0] * 40, e.y - d[1] * 40, 22, [1, .9, .6], 700, [-d[0], -d[1]]); play('clang'); S.shake(9); continue; }
    if (!echo && has('onyx') && (e.st === 'wind' || e.st === 'hit') && !(S.still > 0)) { S.still = 1.3 * has('onyx'); later(.02, () => play('still')); fx.flash = 1; }
    const had = e.brass; if (kill(e, A, E, d)) n++; else if (!echo && had) H.breath = Math.min(BREATH, H.breath + 1);
  }
  for (const s of S.shots) if (!s.dead && distTo(s, A, E) < (has('rose') ? 64 : 34)) { s.dead = 1; H.breath = Math.min(BREATH, H.breath + 1); if (!echo && ++S.needles >= 15) deed('pearl'); spray(s.x, s.y, 10, [1, .95, .7]); play('shards'); light.add(s.x, s.y, 90); S.stop = Math.max(S.stop, .03); const lv = has('rose'); if (lv) for (const o of lv > 1 ? [-.5, 0, .5] : [0]) frag(s.x, s.y, Math.atan2(-s.vy, -s.vx) + o, 1050, 'rose', { d: 1.1, home: 1, gen: 1 }); }
  if (S.koi) { const r = koiHit(A, E, d); if (r === 'clang') back = !echo; else n += r; }
  n += cutFingers(A, E); if (snow()) n += cutOwl(A, E, d); if (field()) { const r = cutField(A, E, d, echo); if (r === 'clang') back = !echo; else n += r; } if (dawn()) { const r = cutHand(A, E, d, echo); if (r === 'clang') back = !echo; else n += r; } if (web()) { const r = cutWeb(A, E, d, echo); if (r === 'clang') back = !echo; else n += r; }
  if (S.mode === 'title' && !echo) n += cutTitle(A, E, d);
  if (!S.over) { if (n && has('copper') && !echo) tie(A, E, d); if (has('peridot')) draught(A, E, d); }
  if (!echo) stroke(A, E, d, S.foes.filter(e => e.dead), wide);
  S.foes = S.foes.filter(e => !e.dead);
  if (back) { H.vx = -d[0] * 760; H.vy = -d[1] * 760; H.x = lerp(A[0], B[0], .72); H.y = lerp(A[1], B[1], .72); H.inv = .5; }
  if (n) score(n, echo ? echo === true ? .5 : .34 : 1); return back ? -1 : n;
}

// ---- what the glass in your wings does ----
// Copper: a thread from what you cut to the next enemy, which hangs there for a while.
function tie(A, E, d) {
  const lv = has('copper'), dead = S.foes.filter(e => e.dead), o = dead[dead.length - 1]; if (!o) return; for (let i = 0; i < lv; i++) { const e = nearest(o.x, o.y, 470, q => q.st !== 'wake' && q.st !== 'falling' && q.k !== 'nest' && !(q.tied > 0)); if (!e) break; e.tied = 1.1 + .7 * lv; e.st = 'go'; e.t = 0; S.ties.push({ x: o.x, y: o.y, e }); play('silk'); spray(e.x, e.y, 12, GLASS.copper.light, 360); }
}
// Peridot: the wind of your cut draws in whatever is near.
function draught(A, E, d) {
  const r = 120 + 130 * has('peridot'); let any = 0; for (const e of S.foes) { if (e.dead || ['wake', 'hit', 'falling', 'stuck'].includes(e.st) || e.k === 'nest' || e.k === 'dropper' || e.tied > 0) continue; const u = cl((e.x - A[0]) * d[0] + (e.y - A[1]) * d[1], 0, Math.hypot(E[0] - A[0], E[1] - A[1])), dx = A[0] + d[0] * u - e.x, dy = A[1] + d[1] * u - e.y, q = Math.hypot(dx, dy); if (q > r || q < 12) continue; any = 1; e.vx = dx * 5.2; e.vy = dy * 5.2; e.cool = Math.max(e.cool, .35); if (e.st === 'wind') { e.st = 'go'; e.t = 0; } streak([[e.x - dx * .5, e.y - dy * .5, 1, 0], [e.x, e.y, 8, .8]], GLASS.peridot.light, 1.5); spray(e.x, e.y, 9, GLASS.peridot.light, 420, [dx, dy]); } if (any) play('hop');
  for (let i = 0; i < 14; i++) { const u = Math.random(), s = Math.random() < .5 ? 1 : -1, w = R(.5, 1) * r; S.sparks.push({ x: lerp(A[0], E[0], u) - d[1] * s * w, y: lerp(A[1], E[1], u) + d[0] * s * w, vx: d[1] * s * w * 4.6, vy: -d[0] * s * w * 4.6, t: 0, d: R(.25, .5), c: GLASS.peridot.light, w: 2.4 }); }
}
// Sunstone: the light of a breaking wing.
function flare(lv) {
  const H = S.H, r = 140 + 170 * lv; light.add(H.x, H.y, r); light.flash(H.x, H.y, r, 1.2); play('final'); fx.flash = 1; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; S.sparks.push({ x: H.x + Math.cos(a) * 40, y: H.y + Math.sin(a) * 40, vx: Math.cos(a) * r * 3.4, vy: Math.sin(a) * r * 3.4, t: 0, d: .55, c: GLASS.sunstone.light, w: 4 }); }
  nova(H.x, H.y, r);
}
export function nova(x, y, r) {
  let n = 0; for (const e of S.foes) { const dx = e.x - x, dy = e.y - y, q = Math.hypot(dx, dy) || 1; if (e.dead || q > r + RAD[e.k] || e.st === 'falling') continue; if (kill(e, [e.x - dx / q * 80, e.y - dy / q * 80], [e.x + dx / q * 80, e.y + dy / q * 80], [dx / q, dy / q], 2)) n++; } S.foes = S.foes.filter(e => !e.dead); for (const s of S.shots) if (Math.hypot(s.x - x, s.y - y) < r) s.dead = 1; if (S.koi?.st === 'out') nick(); if (n) score(n, .34);
}
export const nearest = (x, y, r, ok = () => true) => { let b = null; for (const e of S.foes) { const q = Math.hypot(e.x - x, e.y - y); if (!e.dead && q < r && ok(e)) { r = q; b = e; } } return b; };
export function frag(x, y, a, v, k, o) { if (S.frags.length < 70) S.frags.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: .42, k, gen: 0, w: R(-14, 14), rot: R(0, 6), size: R(.8, 1.3), ...o }); }
function burst(x, y, gen) { const lv = has('ruby'); if (!lv || S.mode === 'title') return; const n = (gen ? 3 : 6) * lv, a = R(0, TAU); for (let i = 0; i < n; i++) frag(x, y, a + (i + R(-.25, .25)) / n * TAU, R(760, 1000), 'ruby', { gen: gen + 1, through: lv > 1, home: has('opal') ? .6 : has('copper') ? .9 : 0 }); }
// The leg after this one: off the edge with emerald, on to the next enemy with opal.
function onward(q, n) {
  const H = S.H, x = q.b[0], y = q.b[1]; if (n < 0 || S.over || S.mode === 'title' || S.mode === 'intro' || S.mode === 'choose' || S.mode === 'doors') return null;
  if (q.bounce > 0 && atRim(y)) { const b = bounceTo(q.b, q.dir, has('emerald')); play('bounce'); S.shake(6); spray(x, y, 14, GLASS.emerald.light, 500); if (has('amber')) { H.breath = Math.min(BREATH, H.breath + 1); light.add(x, y, 210); } return legTo(q.b, b, { wide: q.wide, bounce: q.bounce - 1, turns: q.turns }); }
  if (q.turns > 0 && n > 0) { const e = nearest(x, y, 430, o => o.st !== 'wake'); if (e) { const a = Math.atan2(e.y - y, e.x - x), k = Math.hypot(e.x - x, e.y - y) + 70; return legTo(q.b, [x + Math.cos(a) * k, cl(y + Math.sin(a) * k, TOP, BOTTOM)], { wide: q.wide, bounce: q.bounce, turns: q.turns - 1 }); } } return null;
}
function echoes(A, B) {
  const lv = has('violet'); if (!lv || S.mode === 'title' || S.mode === 'intro' || S.mode === 'choose' || S.mode === 'doors') return; let P = A, Q = B; if (has('cobalt')) { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = (B[0] - A[0]) / 2, dy = (B[1] - A[1]) / 2; P = [mx + dy, cl(my - dx, TOP, BOTTOM)]; Q = [mx - dy, cl(my + dx, TOP, BOTTOM)]; }
  for (let i = 0; i < lv; i++) later(.5 + i * .45, () => { if (S.mode === 'play' || S.mode === 'boss') S.ghosts.push({ A: P, B: Q, t: 0, d: .11 }); });
}
function glassStep(dt) {
  powersStep(dt);
  const H = S.H; if ((H.lookT = (H.lookT || 0) - dt) < 0) { H.lookT = .1; H.lit = has('amber') && light.around(H.x, H.y, 70) > .5; H.dim = has('turquoise') && light.around(H.x, H.y, 90) < .34; }
  S.ties = S.ties.filter(q => q.e.tied > 0 && !q.e.dead);
  for (const g of S.ghosts) { g.t += dt; if (g.t >= g.d && !g.done) { g.done = 1; play('dash'); land(g.A, g.B, true); } } S.ghosts = S.ghosts.filter(g => g.t < g.d + .12);
  for (const l of S.lines) { l.t += dt; if (l.t > l.d) continue; const L = Math.hypot(l.B[0] - l.A[0], l.B[1] - l.A[1]) || 1, d = [(l.B[0] - l.A[0]) / L, (l.B[1] - l.A[1]) / L]; let n = 0; for (const e of S.foes) if (!e.dead && e.st !== 'wake' && distTo(e, l.A, l.B) < RAD[e.k] * .55) { if (kill(e, l.A, l.B, d, 1)) n++; } for (const s of S.shots) if (distTo(s, l.A, l.B) < 16) { s.dead = 1; spray(s.x, s.y, 8, GLASS.cobalt.light); } if (S.koi?.st === 'out') for (let i = 1; i < S.koi.seg.length; i++) if (distTo({ x: S.koi.seg[i][0], y: S.koi.seg[i][1] }, l.A, l.B) < 30) { nick(); break; } if (n) score(n, .34); } S.lines = S.lines.filter(l => l.t < l.d);
  for (const f of S.frags.slice()) {
    f.t += dt; f.rot += f.w * dt; if (f.home) { const e = nearest(f.x, f.y, 520, f.k !== 'ruby' || has('opal') ? undefined : q => q.tied > 0); if (e) { const v = Math.hypot(f.vx, f.vy), a = turn(Math.atan2(f.vy, f.vx), Math.atan2(e.y - f.y, e.x - f.x), Math.min(1, dt * 16 * f.home)); f.vx = Math.cos(a) * v; f.vy = Math.sin(a) * v; } }
    const x0 = f.x, y0 = f.y; f.x += f.vx * dt; f.y += f.vy * dt; const v = Math.hypot(f.vx, f.vy) || 1, d = [f.vx / v, f.vy / v]; if (f.y < TOP - 40 || f.y > BOTTOM + 40 || f.t > f.d) { f.dead = 1; continue; }
    if (f.k === 'ruby' && !f.split) for (const l of S.lines) if (l.t > .02 && distTo(f, l.A, l.B) < 10 + v * dt) { f.split = 1; f.t = 0; for (const o of [-.4, .4]) frag(f.x, f.y, Math.atan2(f.vy, f.vx) + o, v, 'ruby', { split: 1, gen: f.gen, through: f.through, home: f.home, ice: 1 }); f.ice = 1; break; }
    if (web()) shardWeb([x0, y0], [f.x, f.y]);
    const e = S.foes.find(o => !o.dead && o !== f.last && distTo(o, [x0, y0], [f.x, f.y]) < RAD[o.k] * .8 + 6); if (e) { if (kill(e, [f.x - d[0] * 60, f.y - d[1] * 60], [f.x + d[0] * 60, f.y + d[1] * 60], d, f.gen)) score(1, .34); if (f.through) f.last = e; else f.dead = 1; }
    if (S.koi?.st === 'out' && !f.dead && S.koi.seg.some((q, i) => i && q[3] && Math.hypot(q[0] - f.x, q[1] - f.y) < koiWidth(i))) { f.dead = 1; nick(); }
  } S.frags = S.frags.filter(f => !f.dead); S.foes = S.foes.filter(e => !e.dead); S.shots = S.shots.filter(s => !s.dead);
}
// Shards and frozen cuts take the carp apart from the tail, one joint at a time.
function nick() {
  const K = S.koi; if (K.leave > 0 || K.n <= 0 || K.nick > 0) return; const q = K.seg[K.n]; if (!q || !q[3]) return; K.nick = .55; S.bits.push(rigid(world(koiPart(q, K.n, true, S.t, 0, .7)), { vx: R(-120, 120), vy: R(-120, 40), w: R(-2, 2), hot: .8, hold: .25, whole: 1 })); K.seg.pop(); K.n--; K.hurt = .6; light.add(q[0], q[1], 190); spray(q[0], q[1], 14, [1, .7, .3], 520); score(1, .34); if (!K.n) { K.leave = .45; say('Only the head is left', 2.6); }
}

// ---- choosing glass: cut the piece you want ----
function choose(then) {
  const H = S.H; S.mode = 'choose'; S.lines = []; S.frags = []; S.ghosts = []; S.then = then; const y = 226, x = H.x; const nw = S.fresh.shift(); S.offers = offer(H, nw).map(o => o.k === nw ? { ...o, name: o.name + ', new' } : o).map((o, i) => ({ ...o, x: x + (i - 1) * 296, y, t: -i * .12, i })); S.ox = x; note('offer', S.offers.map(o => o.k)); play('wing'); if (!told.glass) { told.glass = 1; say('Cut through the glass you want. It goes into your wing', 5); } S.miss = 0;
}
// ---- between two lamps ----
function doors() {
  const H = S.H, left = LAMPS.filter(l => l.waves.length && !S.route.includes(l.name)).map(l => l.name).sort(() => Math.random() - .5), pics = [left[0], left[1] ?? left[0]], risky = left.length < 2 ? Math.random() * 2 | 0 : S.stage > 0 && Math.random() < .6 ? Math.random() * 2 | 0 : -1; let not = null;
  S.mode = 'doors'; S.over = 0; S.dark = 0; S.bits = []; S.sparks = []; S.marks = []; S.shots = []; H.dash = null; H.x = 0; H.y = 640; H.vx = H.vy = 0; H.a = -Math.PI / 2; H.tail = H.tail.map((q, i) => [0, 660 + i * 12]);
  S.offers = pics.map((pic, i) => { const hard = i === risky || rule('barred'), nw = i ? null : S.fresh[0], g = gift(H, hard, not, nw); not = g.k; if (nw && g.k === nw) { S.fresh.shift(); g.name += ', new'; } return { ...g, i, x: i ? DOOR : -DOOR, y: 330, gy: 596, ly: 650, r: 150, t: -.5 - i * .15, pic, hard, name: ABOUT[pic][0], text: ABOUT[pic][1], pair: `${g.name}: ${g.text[0].toLowerCase()}${g.text.slice(1)}${g.pair ? `. Fits your ${g.pair.slice(5).split(',')[0]}` : ''}`, over: [hard && 'This lamp is fuller and faster', g.over].filter(Boolean).join('. ') }; });
  open(S.offers, S.stage * 2 + 12); band('title'); play('creak'); say('Cut the door you want', 4.5);
}
function enter(A, E, d) {
  const o = hit(A, E); if (!o || o.t < .2) return; const H = S.H; S.hard = o.hard ? 1 : 0; note('door', S.offers.map(q => q.pic), o.pic, S.hard, o.k); split(o, A, d); S.into = [o.x, 350]; S.say = S.after = null; S.over = 1; S.stop = .1; S.big = .5; fx.flash = 1; band('hush'); give(o); S.offers = []; later(1.0, () => S.dark = 1); later(1.75, () => nextLamp(LAMPS.findIndex(l => l.name === o.pic)));
}
const give = b => { const H = S.H, g = GLASS[b.k]; later(.32, () => { if (b.k === 'clear') H.whole.fill(1); else if (b.k === 'lead') H.lead = (H.lead || 0) + b.lv; else { H.glass[b.slot] = { k: b.k, lv: b.lv }; if (b.lv > 1) deed('citrine'); H.whole[b.slot] = 1; H.wings[b.slot] = 0; } H.life = H.whole.filter(Boolean).length; play('take'); spray(H.x, H.y, 26, g.light, 420); }); };
function take(A, E, d) {
  let b = null, m = 74; for (const o of S.offers) { const v = distTo(o, A, E); if (o.t > .25 && v < m) { m = v; b = o; } } if (!b) { if (++S.miss === 2) say('Your cut starts at the dragonfly. Aim from there through the glass', 5); return; } const H = S.H, g = GLASS[b.k], M = o => mat(o.x, o.y), ps = o => GLASS[o.k].gem.map(p => ({ ...p, tri: null, pts: p.pts.map(v => app(M(o), v)), glow: 1 }));
  note('pick', b.k); sever(ps(b), b.x, b.y, 54, A, E, d, { hold: .3 }); spray(b.x, b.y, 40, g.light, 700); light.flash(b.x, b.y, 320, .7); S.stop = .08; S.big = .3; S.shake(7); fx.flash = 1; play('cut', { n: 1, chain: H.glass.filter(Boolean).length + 1 }); for (const o of S.offers) if (o !== b) later(.12 + Math.abs(o.i - b.i) * .08, () => crumble(rigid(ps(o), { vy: 60 })));
  S.offers = []; H.breath = BREATH; give(b); const then = S.then; later(1.15, () => { S.mode = 'play'; then(); });
}
S.shake = v => { fx.shake = Math.max(fx.shake, v * (S.shaky ?? 1)); S.buzz?.(v); };

// In through the window: the first lamp stands in the dark, and you are at it at once.
function indoors() {
  const night = S.night; note('start', 'house', night); evening(); setLamp(0); S.sky = 0; fx.dawn = 0; const H = S.H = newHero(675 - 330, 500); H.a = 0; H.vx = 420; H.inv = 1; S.lost = null; S.best = S.hits = S.time = S.unhurt = 0; S.got = []; told.glass = 0; S.bits = []; S.sparks = []; S.marks = []; view.cam = 675 - 120; view.zoom = .7; view.cy = .54; S.dark = 0; S.over = 0; light.add(H.x, H.y, 190); startWave(0); if (night > 3) S.H.lead = night > 6 ? 3 : 1; if (night > 1) say(`Night ${night}: ${nightName(night)}\n${nightSays(night)}`, 4.6);
}
function cutTitle(A, B, d) {
  const hit = S.letters.filter(l => l.in >= 1 && Math.abs((l.x - A[0]) * -d[1] + (l.y - A[1]) * d[0]) < 120 && distTo(l, A, B) < 150); if (!hit.length) return 0;
  const fall = (l, dd) => { if (l.gone) return; l.gone = 1; const m = mat(l.x, l.y), ps = l.panes.map(p => ({ ...p, pts: p.pts.map(v => app(m, v)), glow: 1.1 })); sever(ps, l.x, l.y, 110, A, B, dd, { hold: .45 }); light.add(l.x, l.y, 150); light.flash(l.x, l.y, 260, .8); };
  hit.forEach(l => fall(l, d)); S.letters.forEach((l, i) => later(.18 + i * .16, () => { if (!l.gone) { fall(l, d); play('cut', { n: 1, chain: i }); } })); S.mode = 'intro'; S.over = 1; S.say = S.after = null;
  if (S.finished) { later(1.1, () => S.dark = 1); later(1.8, () => { S.night = Math.min(9, S.night + 1); setNight(Math.min(S.night, record.nights + 1)); S.letters = []; title(true); }); return hit.length; }
  band('hush'); goIn(d); later(.95, () => S.dark = 1); later(1.4, () => { S.letters = []; indoors(); }); return hit.length;
}

// ---- being hit ----
export function hurt(x, y, by) {
  const H = S.H; if (H.image) { popImage(); return; } if (H.inv > 0 || H.dash || S.over || S.mode === 'dead' || S.god) return; if (H.lead > 0) { H.lead--; const a = Math.atan2(H.y - y, H.x - x); H.inv = 1.15; S.aim = null; H.vx = Math.cos(a) * 620; H.vy = Math.sin(a) * 620; S.shake(9); S.stop = .06; play('clang'); spray(H.x, H.y, 30, GLASS.lead.light, 600); say('The lead held', 1.8); return; } const sun = has('sunstone'), i = ORDER.findLast(k => H.whole[k]), a = Math.atan2(H.y - y, H.x - x); H.whole[i] = 0; H.life--; S.hits++; note('hit', by, H.life); S.chain = 0; H.inv = 1.15; S.aim = null; H.vx = Math.cos(a) * 620; H.vy = Math.sin(a) * 620;
  const wing = figure({ ...H, wings: H.wings.map((w, k) => k === i ? 1 : 0) }, S.t).filter(p => p[2]?.alpha); H.wings[i] = 0; if (wing.length) crumble(rigid(world(wing), { vx: H.vx * .4, vy: H.vy * .4 }));
  fx.hurt = 1; S.shake(16); S.stop = .1; play('hurt'); light.flash(H.x, H.y, 200, .6); if (sun) later(.02, () => flare(sun)); if (H.life <= 0) die(); else if (!teach('wings', 'You lost a wing. Every wing is a life', 4, 'wings') && H.life === 1) say('One wing left', 2.2);
}
function die() {
  note('end', 'lost');
  const H = S.H, lit = light.share, K = S.koi; S.lost = { wave: S.wave + 1, of: waves(), lamp: S.lamp, boss: K ? K.n + 1 : W.queen ? 1 + W.queen.legs.filter(Boolean).length : N.boss ? N.boss.hp : G.boss ? G.boss.hp : dawn() ? 1 + (Z.boss ? Z.boss.f : 5) : 0, name: LAMPS[S.lamp].name, season: LAMPS[S.lamp].season, lit }; W.stuck = null; later(1.0, () => S.dark = 1); S.mode = 'dead'; S.deaths++; S.fails++; if (K) K.hold = 9; crumble(rigid(world(figure({ ...H, wings: [0, 0, 0, 0] }, S.t)), {})); H.gone = 1; band('hush'); S.big = .5;
  later(.3, () => { for (let i = 0; i < 5; i++) later(i * .1, () => light.eat(H.x, H.y, 300 + i * 420)); });
  later(1.55, () => { const { lost, best, time, hits, deaths, got } = S; title(true); Object.assign(S, { lost, best, time, hits, deaths, got }); });
}
const heal = () => { const H = S.H, i = ORDER.find(k => !H.whole[k]); if (i === undefined || H.gone) return; H.whole[i] = 1; H.life++; play('wing'); };

// ---- the carp ----
const GAP = 55, SEGS = 13, WARN = 1.25;                        // seconds of warning before it bursts out, the same in every wave and night
function boss() { S.mode = 'boss'; const H = S.H; S.koi = { st: 'under', t: 1, x: H.x + 700, y: 300, a: Math.PI, n: SEGS, hist: [], open: 0, hurt: 0, cuts: 0, ch: 0 }; band('boss'); }
function swallow() {
  S.mode = 'swallow'; const H = S.H, dir = Math.random() < .5 ? 1 : -1; band('hush'); say('Something is behind the glass', 3.2); S.koi = { st: 'swim', t: 0, dir, x0: H.x, x: H.x - dir * 1150, y: 420, a: dir > 0 ? 0 : Math.PI, n: SEGS, hist: [], open: 0, hurt: 0, cuts: 0, ch: 0 };
  later(.9, () => play('swallow')); later(3.9, () => { light.eat(H.x, 400, 9999); play('rumble'); }); later(5, () => boss());
}
function koiStep(dt) {
  const K = S.koi, H = S.H; if (K.st !== 'swim') dt *= pace(); K.t += dt; K.hurt = Math.max(0, K.hurt - dt * 2.5); K.nick = (K.nick || 0) - dt; if (K.hold > 0) K.hold -= dt; let sp = 0, out = false, want = K.a, tr = 3;
  if (K.st === 'swim') { sp = 640; want = (K.dir > 0 ? 0 : Math.PI) + Math.sin(K.t * 2.2) * .5 * K.dir; tr = 5; if ((K.eat = (K.eat || 0) - dt) < 0) { K.eat = .05; light.sweep(K.x0, K.dir, (K.x - K.x0) * K.dir - 700); } }
  else if (K.st === 'under') { sp = 520; const o = K.t * 1.1 + K.cuts, gx = H.x + Math.cos(o) * 330, gy = 430 + Math.sin(o) * 240; want = Math.atan2(gy - K.y, gx - K.x); tr = 4.5; if ((K.eat = (K.eat || 0) - dt) < 0) { K.eat = .16; if (light.eat(K.x, K.y, 62)) play('eat'); light.flash(K.x, K.y, 70, .13); } if (K.t > 1.7 && !(K.hold > 0)) { K.st = 'aim'; K.t = 0; const a = R(-.6, .6) + (Math.random() < .5 ? 0 : Math.PI); K.to = [H.x + Math.cos(a) * 270, cl(H.y + Math.sin(a) * 210, 190, 690)]; K.star = [...Array(13)].map(() => R(.55, 1)); K.tick = 0; play('rumble'); } }
  else if (K.st === 'aim') { const d = Math.hypot(K.to[0] - K.x, K.to[1] - K.y); sp = Math.min(900, d * 7); want = Math.atan2(K.to[1] - K.y, K.to[0] - K.x); tr = 14; K.warn = Math.min(1, K.t / WARN / pace()); if (K.warn > K.tick) { K.tick += .2; play('shards'); spray(K.to[0], K.to[1], 7, [1, .6, .35], 360); } light.flash(K.to[0], K.to[1], 70 + K.warn * 110, .3 + Math.random() * .3); S.shake(3 * K.warn); if (K.warn >= 1) { K.st = 'out'; K.t = 0; K.ch = 1.3; K.x = K.to[0]; K.y = K.to[1]; K.a = Math.atan2(H.y - K.y, H.x - K.x) + R(-.35, .35); K.a0 = K.a; K.arc = Math.random() < .5 ? 1 : -1; K.hist = []; K.cracks = [...(K.cracks || []), { x: K.x, y: K.y, t: 0, k: [...Array(11)].map(() => R(.5, 1)) }]; play('burst'); play('roar'); S.shake(16); spray(K.x, K.y, 40, [1, .8, .5], 800); light.flash(K.x, K.y, 260, 1.4); for (let i = 0; i < 14; i++) { const c = [[1, .8, .5], [.5, .8, .9], [.8, .5, .9]][i % 3], q = pane([[-R(8, 18), -R(5, 14)], [R(8, 18), -R(3, 12)], [R(2, 12), R(8, 18)]], c); S.bits.push({ ...rigid([q], {}), x: K.x + R(-40, 40), y: K.y + R(-40, 40), vx: R(-420, 420), vy: R(-460, 120), w: R(-8, 8), hot: 1 }); } } }
  else if (K.st === 'out') {
    out = true; const last = K.n <= 0, d = Math.hypot(H.x - K.x, H.y - K.y), hx = Math.atan2(H.y - K.y, H.x - K.x); K.ch -= dt;
    if (K.t < 1.15 && !last) { sp = 760; want = K.a0 + Math.sin(K.t * 3.4) * 1.5 * K.arc; tr = 6; K.ch = 1.5; } else if (K.ch > .55) { sp = last ? 430 : 400 + (SEGS - K.n) * 9; want = hx + Math.sin(K.t * 3.2) * .55; tr = last ? 3.4 : 2.7; K.open = Math.max(0, K.open - dt * 4); K.rush = 0; } else if (K.ch > 0) { sp = 120; want = hx; tr = 5; K.open = Math.min(1, K.open + dt * 4); if (!K.rush) { K.rush = 1; K.spit = K.n < 11; play('wind'); } if (K.spit && K.ch < .18) { K.spit = false; const m = K.n < 7 ? 2 : 1; for (let i = -m; i <= m; i++) shoot(K.x, K.y, K.a + i * .27, 110, 560, 'carp'); play('shoot'); } } else { if (K.rush !== 2) { K.rush = 2; play('roar'); K.a = turn(K.a, hx, .8); } sp = 1080; want = hx; tr = 1; if (K.ch < -.42) { K.again = (K.again || 0) + 1; const more = last ? K.again % 3 : K.n < 8 ? K.again % 2 : 0; K.ch = more ? .62 : last ? .95 : 1.35; } }
    if (d < 80 + K.open * 12 && Math.abs(angle(K.a, hx)) < 1.5) hurt(K.x, K.y, 'carp'); if (K.t > .5 && !(K.leave > 0)) K.seg.forEach((q, i) => { if (i && q[3] && Math.hypot(q[0] - H.x, q[1] - H.y) < koiWidth(i) * .85) hurt(q[0], q[1], 'carp'); }); if (K.leave > 0) K.leave -= dt; if (K.leave <= 0 || (K.leave === undefined && !last && K.t > 6.4 && K.ch > .6)) { K.leave = undefined; K.st = 'under'; K.t = 0; K.cuts++; K.cracks.push({ x: K.x, y: K.y, t: 0, k: [...Array(11)].map(() => R(.4, .8)) }); play('rumble'); if (K.n < 9 && K.n > 0) later(1.2, () => { if (S.koi === K && S.foes.length < 3) { spawn('wasp'); if (K.n < 8) spawn(K.n < 5 ? 'midge' : 'wasp'); } }); }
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
    burst(K.seg[h][0], K.seg[h][1], 1); K.n = keep; K.hurt = 1; S.stop = .16; S.shake(18); play('roar'); S.big = .35; K.leave = .45; if (!keep) say('Only the head is left', 2.6); return 2;
  }
  const q = K.seg[0]; if (distTo({ x: q[0] + Math.cos(q[2]) * 30, y: q[1] + Math.sin(q[2]) * 30 }, A, E) < 66) { if (K.n > 0) { play('clang'); S.shake(10); spray(q[0] + Math.cos(q[2]) * 60, q[1] + Math.sin(q[2]) * 60, 24, [1, .9, .6], 700, [-d[0], -d[1]]); if (!told.koi) { told.koi = 1; say('Its head is too hard. Cut the body', 3); } return 'clang'; } win(q, A, E, d); return 3; } return 0;
}
function win(q, A, E, d) { S.koi = null; finale(q[0], q[1], world(koiPart(q, 0, false, S.t, .4, 1.2)), A, E, d, 60); }
// The lamp is yours. Then on to the next one, or back to the word.
export function finale(x, y, ps, A, E, d, r) {
  if (S.lamp === LAMPS.length - 1) note('end', 'won');
  { const L = LAMPS[S.lamp], g = relit(L.name, L.start && !S.skip ? S.night : 0); S.fails = 0; if (g) { S.fresh.push(g); S.got.push(g); later(2.6, () => { say(`New glass found: ${GLASS[g].name}`, 3.4); play('take'); }); } if (S.hard) deed('aquamarine'); if (S.hits === S.unhurt) deed('moonstone'); if (record.nights > 1) deed('topaz'); }
  sever(ps, x, y, r, A, E, d, { hold: .9 }); S.foes.forEach(e => { S.bits.push(rigid(world(figure(e, S.t)), { hold: .5, hot: 1, whole: 1 })); }); S.foes = []; S.shots = []; S.mode = 'end'; S.over = 1; S.stop = .3; S.big = 1.6; S.shake(26); play('final'); band('hush'); light.flash(x, y, 620, .9); later(.5, () => light.add(x, y, 9999, 620)); later(2.2, () => band('end')); S.lines = []; S.frags = []; S.ghosts = []; later(1.6, () => { S.H.whole.fill(1); S.H.life = 4; });
  if (S.lamp < LAMPS.length - 1) { later(5.4, () => S.dark = 1); later(6.3, () => S.stage < 3 && S.route.length < 4 ? doors() : nextLamp(LAMPS.length - 1)); return; } S.finished = true;
  later(6.2, () => { const c = Math.round((S.H.x - 675) / PW) * PW + 675; S.over = 0; S.mode = 'title'; S.letters = word.map((panes, i) => ({ panes, x: c + (i - 1) * 262, y: 350, in: -i * .3 })); S.home = c; });
}
// The next lamp stands in the dark. You see it whole for a moment before you fly in.
function nextLamp(n) {
  setLamp(n); S.stage = LAMPS[n].start ? 4 : S.stage + 1; if (LAMPS[n].start) S.hard = 0; S.route.push(LAMPS[n].name); const H = S.H, x = 675 - 520, dx = x - H.x, dy = 470 - H.y; H.x = x; H.y = 470; H.vx = H.vy = 0; H.a = 0; H.tail = H.tail.map((q, i) => [x - 20 - i * 12, 470]); S.bits = []; S.sparks = []; S.marks = []; view.cam = 675; view.zoom = .56; view.cy = .6; S.dark = 0; S.home = undefined; S.shots = []; band('hush'); light.add(x, 470, 210);
  later(LAMPS[n].start ? 2.8 : 1.9, () => { S.mode = 'play'; S.over = 0; light.add(H.x, H.y, 330); startWave(0); });
}
// Straight to a later lamp, with glass for every wing.
export function startAt(n) { if (typeof n === 'string') n = LAMPS.findIndex(l => l.name === n); title(); S.letters = []; S.night = 1; S.skip = 1; note('start', LAMPS[n].name, 1); S.sky = 0; fx.dawn = 0; S.lost = null; S.got = []; S.fresh = []; setLamp(n); S.H = newHero(675 - 440, 590); view.cam = 675; view.zoom = .56; view.cy = .6; S.stage = n; S.route = LAMPS.slice(0, n + 1).map(l => l.name); S.mode = 'play'; light.add(S.H.x, S.H.y, 260); let k = 4; const more = () => k-- ? choose(more) : startWave(0); more(); }

// ---- one step ----
export function step(rt) {
  const H = S.H; fx.t += rt; fx.flash *= Math.exp(-rt * 9); fx.shake *= Math.pow(.0015, rt); fx.hurt *= Math.exp(-rt * 3); fx.dawn += ((S.dawn || S.sky ? 1 : 0) - fx.dawn) * Math.min(1, rt * (S.dawn ? .7 : 2)); if (S.say && (S.say.t -= rt) <= 0) { S.say = S.after; S.after = null; } if (S.ring && (S.ring.t += rt) > 3.6) S.ring = null; fx.exposure += ((S.dark ? 0 : 1) - fx.exposure) * Math.min(1, rt * (S.dark ? 5 : 2.2)); if (S.stop > 0) { S.stop -= rt; return; } if (S.still > 0) S.still -= rt;
  const aiming = S.aim && !H.dash && H.breath >= 1 && S.mode !== 'dead'; if (S.aim && !H.dash && H.breath < 1 && (S.mode === 'play' || S.mode === 'boss')) spent(); if (S.aim) H.aimT += rt; else H.aimT = 0; let want = aiming ? lerp(.075, 1, cl((H.aimT - (S.easy ? 1.5 : .75)) / .6, 0, 1)) : 1; if (S.big > 0) { S.big -= rt; want = Math.min(want, .14); }
  S.slow += (want - S.slow) * Math.min(1, rt * (want < S.slow ? 26 : 12)); fx.slow += ((aiming ? 1 - S.slow : 0) - fx.slow) * Math.min(1, rt * 9); setSlow(1 - S.slow); const dt = rt * S.slow; S.t += dt;
  { const fight = (S.mode === 'play' && clearT < .4) || S.mode === 'boss' || S.mode === 'dead', g = fight ? LAMPS[S.lamp].gain : S.mode === 'title' && S.finished ? .55 : S.mode === 'choose' ? .24 : 1; fx.gain += (g - fx.gain) * Math.min(1, dt * 2.6); fx.calm += ((fight || S.mode === 'choose' ? 1 : 0) - fx.calm) * Math.min(1, dt * 2.6); } if (S.mode === 'play' || S.mode === 'boss') S.time += rt; for (const w of wait.slice()) { if (!wait.includes(w)) continue; w.t -= dt; if (w.t <= 0) { wait.splice(wait.indexOf(w), 1); w.fn(); } } if ((S.chainT -= dt) < 0) S.chain = 0;
  heroStep(dt, rt, aiming); for (const q of queue) q.t -= dt; const now = queue.filter(q => q.t <= 0); queue = queue.filter(q => q.t > 0); if (S.mode === 'play') now.forEach(q => spawn(q.k));
  if (!(S.still > 0)) S.foes.forEach(e => fooled(e, () => foeStep(e, dt))); if (!(S.still > 0)) for (const s of S.shots) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - H.x, s.y - H.y) < 24) { if (!H.dash) { s.dead = 1; hurt(s.x - s.vx, s.y - s.vy, s.by); } } if (s.t > 2.6 || s.y < 20 || s.y > 850) s.dead = 1; } S.shots = S.shots.filter(s => !s.dead); if (S.koi && !(S.still > 0)) koiStep(dt); glassStep(dt); if (web()) webStep(dt, rt); if (snow()) snowStep(dt, rt); if (field()) fieldStep(dt); else if (gusty() && !(S.still > 0)) { const x = H.x; windStep(dt); if (W.stuck) H.x = x; } if (!view.flat && !(S.still > 0)) nightStep(dt); if (dawn()) dawnStep(dt); if (view.flat === 1) hallStep(dt); if (view.flat === 2) houseStep(dt); for (const o of S.offers) o.t += dt;
  for (const b of S.bits) { b.t += dt; b.hot = Math.max(0, b.hot - dt * 2.4); if (b.whole) { b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.vx *= Math.pow(.12, dt); b.vy *= Math.pow(.12, dt); if (b.t > b.hold) { b.gone = 1; crumble(b); } } else { b.vy += 1150 * dt; b.vx *= Math.pow(.5, dt); b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; if (b.y > 1050) b.gone = 1; } } S.bits = S.bits.filter(b => !b.gone);
  for (const s of S.sparks) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= Math.pow(.05, dt); s.vy = s.vy * Math.pow(.05, dt) + 260 * dt; } S.sparks = S.sparks.filter(s => s.t < s.d); for (const m of S.marks) m.t += dt; S.marks = S.marks.filter(m => m.t < 1.1); for (const l of S.letters) if (l.in < 1) l.in = Math.min(1, l.in + rt * .9);
  light.step(dt);
  if (S.mode === 'play' && !S.foes.length && !queue.length) { if (!clearT) { clearT = .001; later(.35, () => play('clear')); S.shots = []; if (web()) strip(); } if ((clearT += dt) > 1.7) { const L = LAMPS[S.lamp], then = S.wave < L.waves.length - 1 ? () => startWave(S.wave + 1) : () => { S.mode = 'full'; band('hush'); light.add(H.x, H.y, 9999, 800); later(2.6, L.boss); }; if (L.glass(S.wave)) choose(then); else then(); } }
  camera(rt);
}
function camera(rt) {
  if (view.flat === 2) { houseCamera(rt); return; }
  if (view.flat) { view.cam += ((S.into ? S.into[0] * .25 : S.H.x * .05) - view.cam) * Math.min(1, rt * 3); view.zoom += ((S.into ? 1.22 : 1) - view.zoom) * Math.min(1, rt * 2); view.cx = view.cy = .5; return; }
  const H = S.H, far = S.mode === 'title' || S.mode === 'end', k = Math.min(1, rt * (far ? 1.1 : S.mode === 'intro' ? 1.4 : 4.2)), home = S.mode === 'title' ? (S.home ?? 675) : null;
  let tx = H.x + Math.cos(H.a) * 26; if (S.koi && S.koi.st !== 'under') tx = lerp(tx, S.koi.x, .16); if (W.queen) tx = lerp(tx, W.queen.p[0], .2); if (N.boss && (N.boss.st === 'aim' || N.boss.st === 'grip')) tx = lerp(tx, N.boss.to[0], .25); if (G.boss) tx = lerp(tx, G.boss.x, .22); if (Z.boss) tx = lerp(tx, Z.boss.x, .18); view.cam += ((home ?? tx) - view.cam) * k; const z = far ? .56 : 1 + (S.aim ? .06 : 0) + (S.big > 0 ? .05 : 0); view.zoom += (z - view.zoom) * Math.min(1, rt * (far ? .9 : S.mode === 'intro' || view.zoom < .97 ? 1.7 : 6)); view.cy += ((far ? .6 : .5) - view.cy) * Math.min(1, rt * 1.7); view.cx = .5;
}
function heroStep(dt, rt, aiming) {
  const H = S.H; H.inv -= dt; H.dry = Math.max(0, (H.dry || 0) - rt); H.aimK += ((aiming ? 1 : 0) - H.aimK) * Math.min(1, rt * 14); if (!aiming) H.breath = Math.min(BREATH, H.breath + dt * (S.easy ? .8 : .5) * (H.lit && has('amber') ? 1 + 2 * has('amber') : 1)); for (let i = 0; i < 4; i++) if (H.whole[i] && H.wings[i] < 1) H.wings[i] = Math.min(1, H.wings[i] + dt * 1.8);
  if (H.gone) return;
  if (H.dash) { const q = H.dash; q.t += rt; const u = Math.min(1, q.t / q.d); H.x = lerp(q.a[0], q.b[0], u); H.y = lerp(q.a[1], q.b[1], u); if (u >= 1) { H.dash = null; H.vx = Math.cos(H.a) * 300; H.vy = Math.sin(H.a) * 300; H.inv = Math.max(H.inv, .12); const n = land(q.a, q.b, 0, q.wide); note('cut', n); echoes(q.a, q.b); const next = onward(q, n); if (next) { H.dash = next; H.a = Math.atan2(next.b[1] - next.a[1], next.b[0] - next.a[0]); } } }
  else { let [mx, my] = S.into ? [(S.into[0] - H.x) / 160, (S.into[1] - H.y) / 160] : S.over ? [cl((Math.round((H.x - 235) / (dawn() ? PW : 1350)) * (dawn() ? PW : 1350) + 235 - H.x) / 260, -.8, .8), (520 - H.y) / 400] : W.stuck ? [S.move[0] * .16, S.move[1] * .16] : N.cold > 0 ? [S.move[0] * .5, S.move[1] * .5] : S.move; const m = Math.max(1, Math.hypot(mx, my)); mx /= m; my /= m; const k = Math.min(1, dt * (mx || my ? 9 : 4.5)); const sp = S.into && view.flat === 2 ? 1100 : 400; H.vx += (mx * sp - H.vx) * k; H.vy += (my * sp - H.vy) * k; H.x += H.vx * dt; H.y = cl(H.y + H.vy * dt + Math.sin(S.t * 3) * 7 * dt, TOP, BOTTOM); if (S.mode === 'choose' && !aiming) { if (H.y < 640) H.y += (660 - H.y) * Math.min(1, dt * 4.5); H.x = cl(H.x, S.ox - 330, S.ox + 330); } if (S.mode === 'doors') { H.x = cl(H.x, -740, 740); H.y = cl(H.y, 120, 720); } if (view.flat === 2) H.x = cl(H.x, -780, 780); else if (S.mode === 'title') H.x = cl(H.x, (S.home ?? 675) - 620, (S.home ?? 675) + 620); if (aiming) H.a = turn(H.a, Math.atan2(S.aim[1] - H.y, S.aim[0] - H.x), Math.min(1, rt * 20)); else if (Math.hypot(mx, my) > .1) H.a = turn(H.a, Math.atan2(my, mx), Math.min(1, dt * 9)); }
  const T = H.tail; T[0] = [H.x - Math.cos(H.a) * 20, H.y - Math.sin(H.a) * 20]; for (let i = 1; i < T.length; i++) { const p = T[i - 1], ax = i === 1 ? -Math.cos(H.a) : T[i - 1][0] - T[i - 2][0], ay = i === 1 ? -Math.sin(H.a) : T[i - 1][1] - T[i - 2][1], l0 = Math.hypot(ax, ay) || 1, st = 1 - Math.pow(.0009, rt); let x = lerp(T[i][0], p[0] + ax / l0 * 12, st), y = lerp(T[i][1], p[1] + ay / l0 * 12, st); const dx = x - p[0], dy = y - p[1], l = Math.hypot(dx, dy) || 1; T[i] = [p[0] + dx / l * 12, p[1] + dy / l * 12]; }
}
export const shoot = (x, y, a, r, v, by) => { v *= Math.sqrt(pace()); S.shots.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, by }); };
function foeStep(e, dt) {
  const H = S.H, P = pace(), dx = H.x - e.x, dy = H.y - e.y, d = Math.hypot(dx, dy) || 1, toH = Math.atan2(dy, dx), led = k => Math.atan2(dy + H.vy * k, dx + H.vx * k); dt *= P; e.t += dt; e.age += dt; e.cool -= dt; let vx = 0, vy = 0, k = 5; const face = (a, r) => e.a = turn(e.a, a, Math.min(1, dt * r)), go = (a, s) => { vx = Math.cos(a) * s; vy = Math.sin(a) * s; }, set = st => { e.st = st; e.t = 0; };
  if (e.guard > 0) e.guard -= dt; if (S.mode === 'dead') { e.vx *= .95; e.vy *= .95; return; } if (e.tied > 0) { e.tied -= dt; e.vx *= Math.exp(-dt * 7); e.vy *= Math.exp(-dt * 7); e.x += (e.vx + Math.sin(e.tied * 9) * 26) * dt; e.y += e.vy * dt; e.glow = 1; if (e.tied <= 0) { play('snap'); e.cool = Math.max(e.cool, .4); } return; } if (e.st === 'falling' || e.st === 'stuck') return;
  if (e.st === 'wake') { e.glow = ease(cl(e.t / .65, 0, 1)); if (e.t > .65) set('go'); }
  else if (e.k === 'hopper' || e.k === 'hornet' || e.k === 'nest') ({ hopper: hopperStep, hornet: hornetStep, nest: nestStep })[e.k](e, { dt, d, toH, go, face, set, k: v => k = v });
  else if (e.k === 'white' || e.k === 'frost') (e.k === 'white' ? whiteStep : frostStep)(e, { dt, d, toH, go, face, set, k: v => k = v });
  else if (e.k === 'spider' || e.k === 'dropper') (e.p ??= [e.x, e.y], e.k === 'spider' ? spiderStep : dropperStep)(e, { dt, d, toH, go, face, set, k: v => k = v, vel: (a, b) => { vx = a; vy = b; } });
  else if (e.k === 'wasp') { const busy = S.foes.filter(o => o.k === 'wasp' && (o.st === 'wind' || o.st === 'hit')).length; if (e.st === 'go') { face(toH, 6); const w = Math.sin(e.age * 2.3 + e.ph) * .8; go(d > 230 ? toH + w * .5 : toH + (1.5 + w * .3) * e.side, d > 230 ? 330 : 190); if (d < 290 && e.cool < 0 && busy < (S.easy ? 1 : 2) + late(1) + (S.night > 5)) { set('wind'); play('wind'); } } else if (e.st === 'wind') { face(led(.16), e.t < .36 ? 10 : 1); go(toH + Math.PI, 70); if (e.t > .46) { set('hit'); e.vx = Math.cos(e.a) * 1220; e.vy = Math.sin(e.a) * 1220; } } else if (e.st === 'hit') { k = 1.6; go(e.a, 500); if (d < 42 && e.t < .34) hurt(e.x, e.y, e.k); if (e.t > .38) set('rest'); } else { k = 4; if (e.t > .38) { set('go'); e.cool = R(.25, .9); e.side *= -1; } } }
  else if (e.k === 'midge') { face(led(d / 1000), 7); if (e.st === 'go') { go(d < 300 ? toH + Math.PI : d > 430 ? toH : toH + 1.6 * e.side, 210); if (e.cool < 0 && e.age > 1.2 && d < 560) { set('wind'); play('wind'); } } else if (e.st === 'wind') { if (e.t > .52) { shoot(e.x, e.y, e.a, 60, 700, e.k); if (late(3) || S.night > 3) for (const k of [-.24, .24]) shoot(e.x, e.y, e.a + k, 60, 660, e.k); e.vx = -Math.cos(e.a) * 300; e.vy = -Math.sin(e.a) * 300; play('shoot'); set('go'); e.cool = R(1.0, 1.7); e.side *= -1; } } }
  else if (e.k === 'moth' && e.st === 'wind') { go(0, 0); if (e.t > .75) { for (let i = 0; i < 9; i++) shoot(e.x, e.y, i / 9 * TAU + e.ph, 40, 430, e.k); e.full = 0; set('go'); play('shoot'); play('shards'); } }
  else if (e.k === 'moth') { if (e.full >= 1) { set('wind'); play('wind'); } if ((e.look = (e.look || 0) - dt) < 0) { e.look = .4; e.goal = light.nearest(e.x, e.y); } const g = e.goal; if (g) { const gx = wrapD(g.x - e.x), gy = g.y - e.y, q = Math.hypot(gx, gy); face(Math.atan2(gy, gx), 3); go(Math.atan2(gy, gx) + Math.sin(e.age * 4 + e.ph) * .8, Math.min(290, q * 3 + 50)); if (q < 60 && (e.bite = (e.bite || 0) - dt) < 0) { e.bite = .32; if (light.eat(e.x, e.y, 74)) { play('eat'); e.full = Math.min(1, e.full + .15); } e.look = 0; } } else { face(toH, 2); go(toH + 1.3 + Math.sin(e.age * 3) * .6, 170); } if (d < 190) { vx -= dx / d * 130; vy -= dy / d * 130; } }
  else if (e.k === 'beetle') { e.open += ((e.st === 'rest' ? 1 : 0) - e.open) * Math.min(1, dt * 9); if (e.st === 'go') { face(toH, 2.6); go(e.a, 165); if (d < 430 && e.cool < 0 && Math.abs(angle(e.a, toH)) < .4) { set('wind'); play('wind'); } } else if (e.st === 'wind') { face(toH, e.t < .5 ? 3 : .3); go(e.a + Math.PI, 50); if (e.t > .58) { set('hit'); play('rumble'); } } else if (e.st === 'hit') { k = 9; face(toH, .9); go(e.a, 900); if (d < 56) hurt(e.x, e.y, e.k); if (e.t > .7) set('rest'); } else { k = 3; if (e.t > 1.1) { set('go'); e.cool = .7; } } }
  e.vx += (vx - e.vx) * Math.min(1, dt * k); e.vy += (vy - e.vy) * Math.min(1, dt * k); e.x += e.vx * dt; e.y = cl(e.y + e.vy * dt, TOP + 10, BOTTOM - 10); for (const o of S.foes) if (o !== e) { const u = e.x - o.x, v = e.y - o.y, q = Math.hypot(u, v) || 1; if (q < 96) { e.x += u / q * (96 - q) * dt * 3; e.y += v / q * (96 - q) * dt * 3; } } if (Math.abs(e.x - H.x) > 1100) e.x -= Math.sign(e.x - H.x) * 40 * dt * 60 * .2;
}

// ---- drawing ----
export const DARK = [.010, .008, .016], FOE = [1, .20, .08], HERO = [.62, .95, 1];
// Every creature stands clear of the picture behind it: a dark edge, and inside it a bright rim.
export const edge = (parts, c, power, lift = .02, alpha = 1) => { for (const [w, col, glow, soft] of [[17, DARK, 1, .42], [3.7, c, power, .62]]) for (const p of parts) { if (p.legs) { const f = q => app(p.m, q); for (const l of p.legs) for (let i = 0; i < l.length - 1; i++) { const a = f(l[i]), b = f(l[i + 1]); ribbon(a[0], a[1], b[0], b[1], w * (w > 9 ? .6 : .85), col, glow, soft, lift, alpha); } } else contour(p[0], p[1], w, col, glow, soft, lift, alpha); } };
export const put = (parts, extra) => { for (const p of parts) { if (p.legs) { const f = q => app(p.m, q); for (const l of p.legs) for (let i = 0; i < l.length - 1; i++) { const a = f(l[i]), b = f(l[i + 1]); line(a[0], a[1], b[0], b[1], p.w || 2.6, .02, [1, .75, .4], p.glow * .6); } } else drawPanes(p[0], p[1], extra ? { ...p[2], ...extra } : p[2]); } };
export function draw() {
  const H = S.H, t = S.t; begin(); if (view.flat === 1) drawHall(t); if (view.flat === 2) drawHouse(); const lit = light.share;
  if (!H.gone) lampAt(H.x, H.y, 200, [.80, .98, 1.0], .40 + H.aimK * .3, .95); for (const e of S.foes) lampAt(e.x, e.y, 150 + e.full * 50, GLOW[e.k], e.glow * (e.st === 'wind' ? .45 + .5 * flick(e.t * 40) ** 2 : .30) + e.full * .4, .97 * e.glow);
  if (snow()) shadeSnow(); if (field()) shadeField(); if (dawn()) shadeDawn(); shadeNight();
  if (S.koi?.st === 'aim' && S.koi.star) lampAt(S.koi.to[0], S.koi.to[1], 240, WARM, .35 + .75 * (S.koi.warn || 0), 1);
  if (S.koi) for (let i = 0; i < S.koi.seg?.length; i++) { const q = S.koi.seg[i]; if (q[3]) { if (i % 2 === 0) lampAt(q[0], q[1], 165, [1, .50, .18], .26 + S.koi.hurt * .5, .8); } else shadeAt(q[0], q[1], koiWidth(i) * 1.75 + (i ? 0 : 16), .95); }
  for (const l of S.letters) if (!l.gone && l.in > 0) lampAt(l.x, l.y, 250, [1, .72, .36], .30 * l.in * (1 - lit * .8), 1.15 * l.in); for (const b of S.bits) if (b.whole) lampAt(b.x, b.y, 170, [1, .8, .5], .3 * b.hot + .10, .5);
  for (const c of S.koi?.cracks || []) for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + c.x, r = 190 * c.k[i] * Math.min(1, c.t * 7), u = 1 - c.t / 2.4, p = j => [c.x + Math.cos(a + (j % 2 ? .13 : -.08)) * r * j / 3, c.y + Math.sin(a + (j % 2 ? .13 : -.08)) * r * j / 3, 5 * u * (1 - j / 3) + .5, u]; streak([p(.3), p(1), p(2), p(3)], [1, .75, .4], 1.8); }
  if (S.koi?.st === 'aim' && S.koi.star) drawWarning(S.koi);
  for (const l of S.letters) if (!l.gone && l.in > 0) drawPanes(l.panes, mat(l.x, l.y + (1 - ease(Math.max(0, l.in))) * -14, 0, 1), { glow: ease(l.in) * (.98 + .05 * Math.sin(fx.t * 2 + l.x)), alpha: Math.min(1, l.in * 3), lead: 3 });
  for (const m of S.marks) { const u = 1 - m.t / 1.1, w = 13 * Math.pow(u, 5) + 2.2 * u, dx = m.B[0] - m.A[0], dy = m.B[1] - m.A[1], L = Math.hypot(dx, dy) || 1, pts = m.k.map((j, i) => { const s = i / 8, e = Math.sin(s * Math.PI); return [m.A[0] + dx * s - dy / L * j * e, m.A[1] + dy * s + dx / L * j * e, w * (e * .9 + .1) + .4, u]; }); streak(pts, m.c || [1, .82, .5], 2.6); }
  if (web()) drawWeb(t); if (snow()) drawSnow(t); if (field()) drawField(t); else if (gusty()) drawGust(t); if (dawn()) drawDawn(t); drawPairs(t);
  drawGlass(t); drawPowers(t);
  if (S.koi?.seg) { const K = S.koi, n = K.seg.length; const all = K.seg.flatMap((q, i) => q[3] ? koiPart(q, i, i === n - 1 && i > 0, t, K.open, 1) : []); edge(all, K.rush ? [1, .5, .3] : FOE, K.rush ? 2.4 : 1.3); for (let i = n - 1; i >= 0; i--) if (K.seg[i][3]) put(koiPart(K.seg[i], i, i === n - 1 && i > 0, t, K.open, .62 + .13 * Math.sin(t * 5 - i * .7) + K.hurt * .15), K.hurt > .5 ? { hot: K.hurt * .08 } : null); }
  for (let e of S.foes) { if (e.veil) e = { ...e, glow: e.glow * (1 - e.veil) }; const wd = e.st === 'wind' ? cl(e.t / .6, 0, 1) : 0; if (e.st === 'wake' && e.t < .5) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + e.ph, r = 26 + e.t * 130, u = 1 - e.t * 2; streak([[e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, .5, u], [e.x + Math.cos(a) * (r + 34), e.y + Math.sin(a) * (r + 34), 2.4, u]], GLOW[e.k], 1.4); } if (wd && e.k === 'frost') for (let i = 0; i < 6; i++) { const a = e.a + i / 6 * TAU, c = Math.cos(a), n = Math.sin(a); streak([[e.x + c * 100, e.y + n * 100, 2.5, wd * .8], [e.x + c * 330, e.y + n * 330, 1, 0]], [1, .3, .2], 1.6); } else if (wd && e.k !== 'moth') { const L = e.k === 'midge' ? 520 : e.k === 'dropper' ? 620 : e.k === 'beetle' ? 480 : 300; streak([[e.x + Math.cos(e.a) * 50, e.y + Math.sin(e.a) * 50, 2.5, wd * .8], [e.x + Math.cos(e.a) * L, e.y + Math.sin(e.a) * L, 1, 0]], [1, .3, .2], 1.6); } const q = wd || e.st === 'stuck' ? Math.sin(e.t * 70) * 1.8 * (wd || 1.4) : 0; const fig = plate(e, figure({ ...e, x: e.x + q, glow: e.glow * (1.12 + wd * .3) }, t)), hot = wd ? .5 + .5 * flick(e.t * 46) : 0; edge(fig, S.still > 0 ? [.75, .85, 1] : wd ? [1, .35 + .5 * hot, .2 + .5 * hot] : FOE, e.glow * (1.3 + wd * 1.9), .02 + e.glow * .01, Math.min(1, e.glow * 1.5)); put(fig, { lift: .02 + e.glow * .01 }); }
  drawTies(); drawFingers(t);
  for (const s of S.shots) { const a = Math.atan2(s.vy, s.vx), c = Math.cos(a), n = Math.sin(a); lampAt(s.x, s.y, 80, [1, .8, .5], .6); streak([[s.x - c * 90, s.y - n * 90, .5, 0], [s.x, s.y, 7, 1]], [1, .5, .3], 1.4); contour([NEEDLE], mat(s.x, s.y, a), 13, DARK, 1, .3, .02); contour([NEEDLE], mat(s.x, s.y, a), 5, FOE, 2.6, .7, .02); drawPanes([NEEDLE], mat(s.x, s.y, a), { glow: 1.8, lead: 1.4 }); }
  for (const b of S.bits) drawPanes(b.panes, mat(b.x, b.y, b.a), { glow: b.whole ? 1 : Math.max(.45, .95 - b.t * .4), hot: b.hot * .55, lift: .03, lead: 1.6 });
  if (!H.gone) { const blink = H.inv > .3 && !H.dash && flick(H.inv * 34) > .3; if (H.dash) { const q = H.dash, u = Math.min(1, q.t / q.d); for (let i = 1; i < 5; i++) { const v = Math.max(0, u - i * .16); put(figure({ ...H, x: lerp(q.a[0], q.b[0], v), y: lerp(q.a[1], q.b[1], v), tail: H.tail.map(p => [p[0] - (H.x - lerp(q.a[0], q.b[0], v)), p[1] - (H.y - lerp(q.a[1], q.b[1], v))]), glow: .7 }, t), { alpha: .34 - i * .06, lead: 0 }); } streak([[q.a[0], q.a[1], 1, .2], [H.x, H.y, 12, 1]], [.8, .95, 1], 1.6); } const fig = figure(H, t); edge(fig, HERO, blink ? .5 : 1.0, .035, blink ? .35 : 1); put(fig, { ...(blink ? { alpha: .35 } : {}), lift: .035 }); }
  if (H.lead && !H.gone) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + t * .5, b = a + .3, r = 104; streak([[H.x + Math.cos(a) * r, H.y + Math.sin(a) * r, 2.6, .8], [H.x + Math.cos(b) * r, H.y + Math.sin(b) * r, 2.6, .8]], GLASS.lead.light, H.lead > 1 ? 1.5 : 1); }
  if (S.ring && !H.gone) { const g = S.ring, tl = g.k === 'tail', m = H.tail[HERO_TAIL >> 1], u = cl(g.t / .35, 0, 1), al = Math.min(1, (3.6 - g.t) * 2) * (.75 + .25 * Math.cos(g.t * 5)), r = (tl ? 74 : 122) + (1 - u) * 90, [x, y] = tl ? m : [H.x, H.y]; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, b = (i + 1) / 32 * TAU; streak([[x + Math.cos(a) * r, y + Math.sin(a) * r, 3.2, al * u], [x + Math.cos(b) * r, y + Math.sin(b) * r, 3.2, al * u]], [1, .84, .42], 1.7, .04); } }
  const A = S.aim; if (A && !H.dash && (!H.gone || S.nest)) { if (has('emerald') && S.mode !== 'choose' && S.mode !== 'doors') { const dx = A[0] - H.x, dy = A[1] - H.y, d = Math.hypot(dx, dy) || 1, L = cl(d, 130, reachTo(dx, dy)), e = [H.x + dx / d * L, cl(H.y + dy / d * L, TOP, BOTTOM)]; if (atRim(e[1])) { const b = bounceTo(e, [dx / d, dy / d], has('emerald')); for (let i = 0; i < 9; i++) { const u = i / 9, v = u + .06; streak([[lerp(e[0], b[0], u), lerp(e[1], b[1], u), 2.2, .8 - u * .5], [lerp(e[0], b[0], v), lerp(e[1], b[1], v), 2.2, .8 - u * .5]], GLASS.emerald.light, 1.5); } } } const dx = A[0] - H.x, dy = A[1] - H.y, d = Math.hypot(dx, dy) || 1, L = cl(d, 130, reachTo(dx, dy)), c = H.breath >= 1 ? [.85, 1, 1] : [1, .25, .2], e = [H.x + dx / d * L, cl(H.y + dy / d * L, TOP, BOTTOM)], ex = e[0] - H.x, ey = e[1] - H.y, M = Math.hypot(ex, ey) || 1; for (let s = 90; s < M - 12; s += 24) { const o = (fx.t * 70) % 24, u = Math.min(M - 12, s + o), v = Math.min(M - 12, u + 13); streak([[H.x + ex / M * u, H.y + ey / M * u, 2.6, .9], [H.x + ex / M * v, H.y + ey / M * v, 2.6, .9]], c, 1.5); } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU; streak([[e[0] + Math.cos(a) * 12, e[1] + Math.sin(a) * 12, 2.4], [e[0] + Math.cos(b) * 12, e[1] + Math.sin(b) * 12, 2.4]], c, 1.5); } }
  if (S.mode === 'title' && !A && !S.finished) { const u = (fx.t * .55) % 1.7, q = S.letters[1] || { x: 0, y: 0 }, c = Math.atan2(q.y + 20 - H.y, q.x - 40 - H.x), k = cl((u - .15) / .5, 0, 1), al = .55 * Math.min(1, (1.7 - u) * 2); if (S.letters.length && Math.hypot(H.x - q.x, H.y - q.y) > 210) for (let s = 110; s < 110 + 330 * k; s += 26) streak([[H.x + Math.cos(c) * s, H.y + Math.sin(c) * s, 3, al], [H.x + Math.cos(c) * (s + 13), H.y + Math.sin(c) * (s + 13), 3, al]], [.85, 1, 1], 1.4); }
  for (const s of S.sparks) { const u = 1 - s.t / s.d, l = Math.hypot(s.vx, s.vy) * .035 + 3, a = Math.atan2(s.vy, s.vx); streak([[s.x - Math.cos(a) * l, s.y - Math.sin(a) * l, .4, u], [s.x, s.y, s.w, u]], s.c, 2); }
  if (S.koi?.st === 'aim' && S.koi.star) { const [x, y] = S.koi.to, [u] = project(x, y); if (u < .05 - view.side || u > .95 + view.side) { const sd = Math.sign(x - view.cam), X = view.cam + sd * (740 + view.side * 2600), p = .6 + .4 * flick(fx.t * 26); for (const o of [0, 34, 68]) { const q = X - sd * o; streak([[q - sd * 26, y - 40, 1, p], [q, y, 9, p]], WARM, 2.2); streak([[q - sd * 26, y + 40, 1, p], [q, y, 9, p]], WARM, 2.2); } } }
  // those out of sight show as a glint at the edge
  if (S.mode === 'play') for (const e of S.foes) { const [u, v] = project(e.x, e.y); if (u < .02 - view.side || u > .98 + view.side) { const th = Math.sign(e.x - H.x), x = view.cam + th * (840 + view.side * 2600); dot(x, e.y, 26, GLOW[e.k], 1.2 * (e.st === 'wind' ? 1.6 : .8)); } }
  const h = project(H.x, H.y); render([cl(toScreen(h[0]), .25, .75), cl(h[1], .25, .75)]);
}
const NEEDLE = pane([[34, 0], [6, -6], [-22, 0], [6, 6]], [1, .85, .5]);
const SHARD = pane([[17, 0], [-7, -9], [-12, 5]], [1, .3, .25]), shardOf = {}; for (const k in GLASS) shardOf[k] = { ...SHARD, tri: null, col: GLASS[k].pal[4] };
// Copper thread: from where you cut, around whatever it caught.
function drawTies() {
  const c = GLASS.copper.light; for (const q of S.ties) { const e = q.e, u = Math.min(1, e.tied * 4), mx = (q.x + e.x) / 2, my = (q.y + e.y) / 2 + 30; ribbon(q.x, q.y, mx, my, 15, DARK, 1, .4, .035, .85 * u); ribbon(mx, my, e.x, e.y, 15, DARK, 1, .4, .035, .85 * u); streak([[q.x, q.y, 9, u], [mx, my, 5, u], [e.x, e.y, 6, u]], c, 2.1); lampAt(e.x, e.y, 130, c, .4 * u);
    for (let i = 0; i < 3; i++) { const w = RAD[e.k] * (1 - Math.abs(i - 1) * .22), y = e.y + (i - 1) * 19; ribbon(e.x - w, y - 9, e.x + w, y + 7, 13, DARK, 1, .4, .04, .8 * u); streak([[e.x - w, y - 9, 3, u], [e.x, y + 4, 6.5, u], [e.x + w, y + 7, 3, u]], c, 2.2); } }
}
function drawGlass(t) {
  const H = S.H, ice = GLASS.cobalt.light;
  for (const l of S.lines) { const u = Math.min(1, l.t * 9) * Math.min(1, (l.d - l.t) * 2.2), dx = l.B[0] - l.A[0], dy = l.B[1] - l.A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, p = (s, w) => [l.A[0] + dx * s, l.A[1] + dy * s, w, u]; ribbon(l.A[0], l.A[1], l.B[0], l.B[1], 21, DARK, 1, .4, .02, u * .85); streak([p(0, 1), p(.12, 10), p(.5, 13), p(.88, 10), p(1, 1)], ice, 1.7); streak([p(.02, 1), p(.5, 4.5), p(.98, 1)], [.9, .97, 1], 2.2);
    l.k.forEach((k, i) => { const s = (i + .7) / 12.4, x = l.A[0] + dx * s, y = l.A[1] + dy * s, h = (22 + 20 * Math.abs(k)) * u * Math.sign(k || 1), g = dx / L * 9, j = dy / L * 9; streak([[x, y, 4.5, u], [x + nx * h + g, y + ny * h + j, .4, u]], ice, 1.6); }); if (S.lines.indexOf(l) > S.lines.length - 4) lampAt(l.A[0] + dx / 2, l.A[1] + dy / 2, 210, ice, .3 * u, .5); }
  for (const g of S.ghosts) { const u = Math.min(1, g.t / g.d), x = lerp(g.A[0], g.B[0], u), y = lerp(g.A[1], g.B[1], u), a = Math.atan2(g.B[1] - g.A[1], g.B[0] - g.A[0]), al = g.t > g.d ? 1 - (g.t - g.d) / .12 : 1; streak([[g.A[0], g.A[1], 1, .1], [x, y, 12, al]], GLASS.violet.light, 1.8); put(figure({ ...H, glass: Array(4).fill({ k: 'violet', lv: 1 }), wings: [1, 1, 1, 1], dash: 1, x, y, a, tail: H.tail.map((_, i) => [x - Math.cos(a) * (20 + i * 12), y - Math.sin(a) * (20 + i * 12)]) }, t), { alpha: .6 * al }); }
  for (const f of S.frags) { const v = Math.hypot(f.vx, f.vy) || 1, c = f.ice ? ice : GLASS[f.k].light, m = mat(f.x, f.y, f.k === 'rose' ? Math.atan2(f.vy, f.vx) : f.rot, f.size), P = [f.k === 'rose' ? NEEDLE_R : f.ice ? shardOf.cobalt : shardOf[f.k]]; streak([[f.x - f.vx / v * 58, f.y - f.vy / v * 58, .4, 0], [f.x, f.y, 5, .9]], c, 1.6); contour(P, m, 11, DARK, 1, .35, .03); drawPanes(P, m, { glow: 1.7, lead: 1.2, lift: .03 }); }
  for (const o of S.offers) { const u = ease(cl(o.t / .35, 0, 1)); if (u <= 0) continue; const g = GLASS[o.k], on = o.on ? 1 : 0, y = (o.gy ?? o.y) + Math.sin(t * 2 + o.i) * 6 + (1 - u) * 40, s = u * (1 + on * .14), a = Math.sin(t * .9 + o.i * 2) * .1; lampAt(o.x, y, 230, g.light, (.55 + on * .35) * u, .9); if (o.lv > 1) { const m = mat(o.x + 15, y - 13, a + .5, s * .94); contour(g.gem, m, 15, DARK, 1, .4, .02, u); drawPanes(g.gem, m, { glow: .7, alpha: u, lead: 2.2 }); } const m = mat(o.x, y, a, s); contour(g.gem, m, 18, DARK, 1, .4, .025, u); contour(g.gem, m, 4, on ? [1, 1, 1] : g.light, 1.5 + on, .62, .025, u); drawPanes(g.gem, m, { glow: 1.05 + on * .3, alpha: u, lead: 2.4, lift: .025 }); }
  if (S.still > 0) { const r = 210 + 60 * Math.sin(t * 3), u = Math.min(1, S.still * 2); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + t * .4, b = a + .16; streak([[H.x + Math.cos(a) * r, H.y + Math.sin(a) * r, 2, u * .7], [H.x + Math.cos(b) * r, H.y + Math.sin(b) * r, 2, u * .7]], [.8, .88, 1], 1.3); } }
}
const NEEDLE_R = { ...NEEDLE, tri: null, col: GLASS.rose.pal[4] };
// Where the carp is about to come through: cracks run outwards while a ring closes on the spot.
const WARM = [1, .34, .12];
function drawWarning(K) {
  const [x, y] = K.to, w = K.warn || 0, r = lerp(250, 74, ease(w)), beat = .75 + .25 * flick(fx.t * (14 + 26 * w)), arc = (q, wd, c, g, a = 1) => { for (let i = 0; i < 40; i++) { const u = i / 40 * TAU, v = (i + 1) / 40 * TAU; ribbon(x + Math.cos(u) * q, y + Math.sin(u) * q, x + Math.cos(v) * q, y + Math.sin(v) * q, wd, c, g, .55, .03, a); } };
  K.star.forEach((k, i) => { const a = i / 13 * TAU + x, L = 270 * k * Math.min(1, w * 1.1 + .25), p = (j, wd) => [x + Math.cos(a + (j % 2 ? .12 : -.07)) * L * j / 3, y + Math.sin(a + (j % 2 ? .12 : -.07)) * L * j / 3, wd, 1]; const P = [p(.1, 7), p(1, 7), p(2, 5), p(3, 1.5)]; for (let j = 0; j < 3; j++) ribbon(P[j][0], P[j][1], P[j + 1][0], P[j + 1][1], 11 - j * 2.5, DARK, 1, .4, .025); streak(P, [1, .62, .32], 2 + w); });
  arc(r, 13, DARK, 1, .9); arc(r, 5.5, WARM, 2.6 * beat);
}
useFigure(figure);
