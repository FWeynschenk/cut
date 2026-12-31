// Between two lamps: a dark hallway with two doors. In each door hangs a piece of the picture behind it.
import { R, cl } from './geom.js';
import { hall, streak, lampAt } from './gfx.js';
import { view } from './lamp.js';
import { GLASS } from './glass.js';
import { play } from './sound.js';
import { S, spray, distTo } from './fight.js';

export const DOOR = 400;
const VIEW = { poppy: [[860, 395], [430, 420]], web: [[675, 372], [1130, 420]], owl: [[675, 350], [1200, 420]] };
// What a door says about the lamp behind it.
export const ABOUT = { poppy: ['Summer', 'Wind carries your cut'], web: ['Autumn', 'Cut threads, and things fall'], owl: ['Winter', 'Light gives you away'] };

export function open(doors, hour) {
  view.flat = 1; view.cam = 0; view.zoom = 1; view.cx = view.cy = .5; hall.hour = hour; const seen = {};
  hall.doors = doors.map(o => { const n = seen[o.pic] = (seen[o.pic] ?? -1) + 1; return { pic: o.pic, crop: VIEW[o.pic][n], x: o.x, lit: 0, hard: o.hard ? 1 : 0, cut: 0, P: [0, 330], N: [0, 1] }; });
}
export const close = () => { view.flat = 0; hall.doors = []; };
// Which door a cut goes through, if any.
export const hit = (A, E) => { let b = null, m = 150; for (const o of S.offers) for (const y of [220, 330, 440, 560, 655]) { const d = distTo({ x: o.x, y }, A, E); if (d < m) { m = d; b = o; } } return b; };
export function split(o, A, d) {
  const D = hall.doors[o.i], n = [-d[1], d[0]], s = cl((o.x - A[0]) * n[0] + (360 - A[1]) * n[1], -120, 120); D.P = [-n[0] * s, 360 - n[1] * s]; D.N = n; D.going = 1; D.lit = 1.6; const g = GLASS[o.k].light;
  spray(o.x, 330, 60, [1, .85, .55], 900); spray(o.x, 330, 30, g, 600); play('burst'); play('shards'); play('final'); S.shake(16); for (let i = 0; i < 3; i++) play('shards');
}
export function hallStep(dt) {
  hall.doors.forEach((D, i) => { const o = S.offers[i], near = Math.abs(S.H.x - D.x) < 230 ? .30 : 0, want = D.going ? 1.7 : S.into ? .05 : o?.on ? 1 : .42 + near; D.lit += (want - D.lit) * Math.min(1, dt * 6); if (D.going) D.cut = Math.min(1, D.cut + dt * 1.1); });
}
// Dust in the light of the doors.
const dust = [...Array(26)].map(() => [R(-250, 250), R(120, 800), R(.4, 1), R(0, 6)]);
export function drawHall(t) { hall.doors.forEach((D, i) => { lampAt(D.x, 340, 300, [1, .78, .5], .06 + .10 * D.lit); for (let k = i; k < dust.length; k += 2) { const [x, y, v, p] = dust[k], X = D.x + x + Math.sin(t * .3 * v + p) * 30, Y = 120 + ((y - t * 14 * v) % 680 + 680) % 680; streak([[X - 2, Y, 1.6, 0], [X, Y, 1.6, .35 * D.lit * v], [X + 2, Y, 1.6, 0]], [1, .85, .6], 1); } }); }
