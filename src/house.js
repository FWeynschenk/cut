// The house from outside, in the rain: where a night begins and ends. What you relight stays lit here.
import { cl, TAU } from './geom.js';
import { house, streak, lampAt } from './gfx.js';
import { view, FLAT } from './lamp.js';
import { GLASS, known, BASE, DEEDS } from './glass.js';
import { play } from './sound.js';
import { S, spray, later } from './fight.js';

// Windows: the lamp behind each, where it is, the part of the picture you see, and its glow.
const X = 348;
export const WINDOWS = [
  { name: 'lily', x: X - 226, y: 660, crop: [2010, 470], glow: [.42, .85, .80] },
  { name: 'poppy', x: X - 226, y: 404, crop: [600, 440], glow: [1, .42, .20] },
  { name: 'web', x: X + 226, y: 404, crop: [675, 372], glow: [1, .66, .24] },
  { name: 'owl', x: X + 226, y: 660, crop: [675, 360], glow: [.62, .74, 1] },
  { name: 'dawn', x: X, y: 372, crop: [1148, 300], glow: [1, .62, .50] },
];
// Glass you find by relighting a lamp for the first time.
export const FIND = { poppy: 'peridot', web: 'copper', owl: 'turquoise', dawn: 'sunstone' };
export const record = { lit: [], nights: 0, night: 1, glass: [] };
try { const r = JSON.parse(localStorage.getItem('cutHouse')); if (r) { record.lit = WINDOWS.map(w => w.name).filter(n => r.lit?.includes(n)); record.glass = Object.keys(DEEDS).filter(k => r.glass?.includes(k)); record.nights = cl(r.nights | 0, 0, 9); record.night = cl(r.night | 0, 1, Math.min(9, record.nights + 1)); } } catch { /* no memory: the house starts dark */ }
const keep = () => { try { localStorage.setItem('cutHouse', JSON.stringify(record)); } catch { /* storage is off */ } };
for (const n of record.lit) if (FIND[n]) known.add(FIND[n]);
for (const k of record.glass) known.add(k);
let seen = new Set(record.lit), rays = record.nights;

// A lamp burns again. Returns the glass it hid, the first time.
export function relit(name, night) {
  if (night) { record.nights = Math.max(record.nights, night); } if (record.lit.includes(name)) { keep(); return null; }
  record.lit.push(name); keep(); const g = FIND[name]; if (!g) return null; known.add(g); return g;
}
// You did something that uncovers a piece. True the first time.
export function discover(k) { if (known.has(k)) return false; record.glass.push(k); known.add(k); keep(); return true; }
export const hints = () => Object.keys(DEEDS).filter(k => !known.has(k)).map(k => DEEDS[k]);
export const setNight = n => { record.night = n; keep(); };

export function arrive() {
  view.flat = 2; view.cam = 0; view.zoom = 1.06; view.cx = .5; view.cy = .5; house.cut = 0; house.rays = rays; house.want = WINDOWS.map(w => seen.has(w.name) ? 1 : 0); house.lit = house.want.slice(); house.hot = WINDOWS.map(() => 0); house.win = WINDOWS; let t = 1;
  WINDOWS.forEach((w, i) => { if (seen.has(w.name) || !record.lit.includes(w.name)) return; seen.add(w.name); later(t, () => { house.want[i] = 1; house.hot[i] = 1; if (view.flat !== 2) return; play('clear'); spray(w.x, w.y, 34, w.glow, 460); }); t += .5; });
  if (record.nights > rays) { rays = record.nights; later(t + .2, () => { house.rays = rays; house.rayHot = 1; if (view.flat === 2) { play('wing'); spray(X, 560, 24, [1, .7, .4], 360); } }); }
}
// Your cut took the word down. In through the first window.
export function goIn(d) { const w = WINDOWS[0]; S.into = [w.x, w.y]; later(.36, () => { if (view.flat !== 2) return; house.cut = .001; house.N = [-d[1], d[0]]; play('burst'); play('shards'); S.shake(12); spray(w.x, w.y, 50, [1, .85, .55], 800); }); }
export function houseStep(dt) { house.lit.forEach((v, i) => { house.lit[i] += (house.want[i] - v) * Math.min(1, dt * 3); house.hot[i] *= Math.exp(-dt * 1.6); }); house.rayHot = (house.rayHot || 0) * Math.exp(-dt * 1.5); if (house.cut) house.cut = Math.min(1, house.cut + dt * 1.7); }
export function houseCamera(rt) {
  const to = S.into, k = Math.min(1, rt * (to ? 4.2 : 1.6)); view.cam += ((to ? to[0] : S.H.x * .02) - view.cam) * k; view.cy += ((to ? .02 + to[1] * FLAT : .5) - view.cy) * k; view.zoom += ((to ? 3.1 : 1) - view.zoom) * Math.min(1, rt * (to ? 2.6 : 1.6)); view.cx = .5;
}
export function drawHouse() { WINDOWS.forEach((w, i) => { const v = house.lit[i] + house.hot[i] * 1.5; if (v > .02) lampAt(w.x, w.y, 210, w.glow, .10 * v); }); }

// For the menu: which glass you know, and where the rest is.
export const collection = () => ({ have: Object.keys(GLASS).filter(k => known.has(k)), miss: Object.entries(FIND).filter(([, k]) => !known.has(k)).map(([n]) => ({ poppy: 'summer', web: 'autumn', owl: 'winter', dawn: 'dawn' })[n]) });
