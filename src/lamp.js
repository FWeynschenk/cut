// The lamp: its shape, the picture in its glass, and which panes are lit.
import { TAU, cl, lerp, seeded, path, circ, half, com, pal } from './geom.js';

export const PW = 2700, PH = 860, RAD = PW / Math.PI;          // the picture goes twice around the shade
export const TOP = 78, BOTTOM = 790;                            // where there is room to fly
const AK = 1.5, Y0 = -.035, SC = .885 / PH, KE = .062;          // atlas scale; height, ellipse of the rings
const wid = y => .5 + .17 * y;

// Everything is placed in a picture of 16 by 9. On a wider screen that picture gets more room on both sides: 'wide' is how much wider the screen is.
export const view = { cam: 0, zoom: 1, cx: .5, cy: .5, sx: 0, sy: 0, flat: 0, wide: 1, side: 0 };
export const setWide = aspect => { view.wide = Math.max(1, aspect * 9 / 16); view.side = Math.min(.06, (view.wide - 1) / 2); };
export const toScreen = u => (u - .5) / view.wide + .5, fromScreen = u => (u - .5) * view.wide + .5;
export const FLAT = .00106;                                       // in the hallway nothing is round: height of the screen per unit
export const wrapD = d => d - Math.round(d / PW) * PW;
// Surface to screen (0..1) and back.
export function project(x, y, lift = 0) {
  if (view.flat) return [(.5 + (x - view.cam) * FLAT * 9 / 16 - view.cx) * view.zoom + .5 + view.sx, (.02 + y * FLAT - view.cy) * view.zoom + .5 + view.sy];
  const th = cl((x - view.cam) / RAD, -1.55, 1.55), c = Math.cos(th), v = Y0 + y * SC + KE * c * (1 + lift), u = .5 + wid(v) * Math.sin(th) * (1 + lift);
  return [(u - view.cx) * view.zoom + .5 + view.sx, (v - view.cy) * view.zoom + .5 + view.sy];
}
export function unproject(u, v) {
  u = (u - .5 - view.sx) / view.zoom + view.cx; v = (v - .5 - view.sy) / view.zoom + view.cy;
  if (view.flat) return [view.cam + ((u - .5) / view.zoom + view.cx - .5) / FLAT * 16 / 9, ((v - .5) / view.zoom + view.cy - .02) / FLAT];
  const th = Math.asin(cl((u - .5) / wid(v), -.985, .985));
  return [view.cam + th * RAD, (v - Y0 - KE * Math.cos(th)) / SC];
}

export const HOLE = [1148, 300, -.42];                          // your own place in the water lily lamp
const O = {
  home: pal('70dcd8 a8ecf0 38b8c8 d8f4f0 f4f0e4'),
  dusk: pal('6a5aa8 8a78c4 5c66b0'), lav: pal('a48cc8 c0a0d8 8c7cc0'), rose: pal('e87890 dc8cb0 f0a0a0'), sky: pal('f8b880 f4a070 f8d49a'), sun: pal('fff0c0 ffe08a ffd070'),
  hill: pal('5a6aa0 7a78b0 4a7a98'), water: pal('2a90a0 3cae a8 1f7098'.replace('3cae a8', '3caea8')), deep: pal('164e78 1c6080 123f68 20708c'), glint: pal('f8c070 f0a080 ffe0a0'),
  leaf: pal('5a9a3a 8abc48 3c8040 b4cc58'), dark: pal('2c6440 1e5046 40783c'), petal: pal('fff2e8 ffdce0 f8b0c8 fff8f0'), gold: pal('f0b030 ffd070 e09024'),
  wist: pal('8a6ad8 b094f0 6a50c0 d4b8fc 7a80e0'), iris: pal('5a50d0 8468e8 4070d8'), ruby: pal('c8283c e84848 a01838'), amber: pal('d87818 f09828 b85810'), wood: pal('6a4028 804c30'),
};
const bez = (a, b, c, n) => [...Array(n + 1)].map((_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
const strip = (a, b, step) => { const o = []; for (let i = 0; i < a.length - 1; i += step) { const e = Math.min(a.length - 1, i + step); o.push(a.slice(i, e + 1).concat(b.slice(i, e + 1).reverse())); } return o; };
const blade = (x, y, tx, ty, bend, w) => { const m = [(x + tx) / 2 + bend, (y + ty) / 2]; return strip(bez([x - w, y], [m[0] - w, m[1]], [tx, ty], 15), bez([x + w, y], [m[0] + w, m[1]], [tx, ty], 15), 5); };

const disc = (add, x, y, rs, n, cols, pk) => { rs.forEach((R1, j) => { const R0 = j ? rs[j - 1] : 0, m = j ? n + j * 3 : 5; for (let k = 0; k < m; k++) { const a = k / m * TAU + j * .3, b = (k + 1) / m * TAU + j * .3, q = []; for (let i = 0; i <= 4; i++) { const t = lerp(a, b, i / 4); q.push([x + Math.cos(t) * R1, y + Math.sin(t) * R1]); } if (j) for (let i = 4; i >= 0; i--) { const t = lerp(a, b, i / 4); q.push([x + Math.cos(t) * R0, y + Math.sin(t) * R0]); } else q.push([x, y]); add(q, pk(cols[Math.min(j, cols.length - 1)]), 4); } }); };
const feathers = (add, at, x, y, a0, a1, n, L, w, col, pk, lw = 4) => { for (let k = 0; k < n; k++) { const a = lerp(a0, a1, k / (n - 1)), l = L * (.72 + .28 * Math.sin((k + .5) / n * Math.PI)); add(at([[0, 0], [l * .4, -w * .7], [l * .8, -w], [l, 0], [l * .8, w], [l * .4, w * .7]], x, y, a), pk(col), lw); } };
const petal = 'M0 0 C14 -40 52 -52 82 -30 C100 -12 100 12 82 30 C52 52 14 40 0 0';
const grid = (nx, ny, y0, dy, r) => { const S = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S.push([(i + (j % 2) * .5 + r() * .5) * PW / nx, y0 + j * dy + r() * dy * .5]); return S; };
// The pictures. Autumn has a spider in it that will not stay there.
const SCENES = {
  lily({ add, at, cells, pk, r, mark }) {
    const HZ = 452, suns = [675, 2025];
    const S = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 22; i++) S.push([(i + (j % 2) * .5 + r() * .5) * PW / 22, 36 + j * 64 + r() * 36]);
    const near = x => Math.min(...suns.map(s => { const d = Math.abs(x - s); return Math.min(d, PW - d); }));
    cells(S, -40, 520, .66, s => { const w = s[1] + 130 * Math.exp(-((near(s[0]) / 330) ** 2)) - 30; return pk(w < 120 ? O.dusk : w < 200 ? O.dusk.concat(O.lav) : w < 290 ? O.lav.concat(O.rose) : w < 380 ? O.rose.concat(O.sky) : O.sky); });
    // two suns, one on each side of the picture
    for (const x of suns) {
      for (let k = 0; k < 14; k++) { const a = Math.PI + (k + .5) / 14 * Math.PI, w = Math.PI / 28 * .98, r0 = 104, r1 = 168 + (k % 2) * 44; add([[a - w, r0], [a - w * .4, r1], [a, r1 + 12], [a + w * .4, r1], [a + w, r0]].map(([b, q]) => [x + Math.cos(b) * q, HZ + 6 + Math.sin(b) * q]), pk(k % 2 ? O.sun : O.sky), 4.2); }
      for (let k = 0; k < 9; k++) { const a = Math.PI + k / 9 * Math.PI, b = a + Math.PI / 9, q = []; for (let j = 0; j <= 4; j++) q.push([x + Math.cos(lerp(a, b, j / 4)) * 104, HZ + 6 + Math.sin(lerp(a, b, j / 4)) * 104]); for (let j = 4; j >= 0; j--) q.push([x + Math.cos(lerp(a, b, j / 4)) * 62, HZ + 6 + Math.sin(lerp(a, b, j / 4)) * 62]); add(q, pk(O.sun), 4.2); }
      for (let k = 0; k < 3; k++) { const a = Math.PI + k / 3 * Math.PI, q = [[x, HZ + 6]]; for (let j = 0; j <= 6; j++) q.push([x + Math.cos(a + j / 18 * Math.PI) * 62, HZ + 6 + Math.sin(a + j / 18 * Math.PI) * 62]); add(q, O.sun[k], 4.2); }
    }
    // far hills
    for (let i = 0; i < 26; i++) { const x0 = i * PW / 26, x1 = (i + 1) * PW / 26, h = x => (26 + 20 * Math.sin(x / PW * TAU * 5) + 13 * Math.sin(x / PW * TAU * 13 + 1)) * cl(near(x) / 190 - .35, .12, 1), q = []; for (let j = 0; j <= 6; j++) { const x = lerp(x0, x1, j / 6); q.push([x, HZ - h(x)]); } add([...q, [x1, HZ + 22], [x0, HZ + 22]], pk(O.hill), 4); }
    // water, lying in long flat pieces, with the sun in it
    const V = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) V.push([(i + (j % 2) * .5 + r() * .5) * PW / 15, 474 + j * 44 + r() * 20]);
    cells(V, HZ + 2, 905, .36, s => pk(near(s[0]) < 95 - (s[1] - HZ) * .06 && r() < .75 ? O.glint : s[1] < 540 && r() < .4 ? O.rose.concat(O.water) : s[1] < 650 ? O.water : O.deep));
    // reeds and irises
    for (let i = 0; i < 13; i++) {
      const x = i * PW / 13 + r() * 90, n = 2 + (r() * 3 | 0); if (near(x) < 120) continue;
      for (let k = 0; k < n; k++) { const h = 180 + r() * 250; for (const q of blade(x + k * 14, 590 + r() * 26, x + (k - n / 2) * 46 + r() * 30, 610 - h, (r() - .5) * 90, 9 + r() * 5)) add(q, pk(r() < .6 ? O.leaf : O.dark), 4.2); }
      if (i % 2) { const x2 = x + 54, y = 350 + r() * 90; for (const q of blade(x2 - 20, 604, x2, y, -20, 5)) add(q, pk(O.leaf), 4); for (const a of [-2.5, -.6, -1.55, 2.35, .8]) add(at(path('M0 0 C14 -27 48 -27 66 0 C48 25 14 23 0 0'), x2, y, a), pk(a > 0 ? O.iris : O.wist), 4.2); add(circ(x2, y, 9, 10), pk(O.gold), 4); }
    }
    // lily pads and lilies
    for (let i = 0; i < 17; i++) {
      const x = i * PW / 17 + r() * 60, y = 594 + (i % 3) * 78 + r() * 26, R0 = 72 + r() * 34, n = 9, a0 = r() * TAU;
      for (let k = 0; k < n - 1; k++) { const a = a0 + k / n * TAU, b = a0 + (k + 1) / n * TAU, q = [[x, y]]; for (let j = 0; j <= 5; j++) { const t = lerp(a, b, j / 5); q.push([x + Math.cos(t) * R0 * 1.2, y + Math.sin(t) * R0 * .43]); } add(q, pk(r() < .75 ? O.leaf : O.dark), 4.2); }
      if (i % 2 === 0) { const fy = y - 8; for (const [m, L, w] of [[7, 80, 21], [6, 60, 18], [4, 40, 14]]) for (let k = 0; k < m; k++) { const a = -Math.PI + (k + .5) / m * Math.PI; add(at([[0, 0], [L * .3, -w * .8], [L * .55, -w], [L * .82, -w * .65], [L, 0], [L * .82, w * .65], [L * .55, w], [L * .3, w * .8]], x, fy, a), pk(O.petal), 3.8); } add(circ(x, fy - 4, 11, 10), pk(O.gold), 4); }
    }
    // wisteria hanging from the top
    for (let i = 0; i < 12; i++) {
      const x = i * PW / 12 + r() * 110, L = 110 + r() * 130; if (near(x) < 150) continue;
      for (const q of blade(x, 20, x + 30 * (r() - .5), 74, 16, 6)) add(q, pk(O.wood), 4);
      for (let k = 0; k < 5; k++) add(at(path('M0 0 C10 -16 40 -16 58 0 C40 16 10 16 0 0'), x + (r() - .5) * 40, 44 + r() * 26, r() * Math.PI, 1), pk(O.leaf), 3.8);
      for (let y = 0; y < L; y += 19) { const w = 40 * Math.sin(Math.PI * Math.min(1, (y / L) * .8 + .22)) + 3, m = Math.max(1, Math.round(w / 12)); for (let k = 0; k < m; k++) add(at(path('M0 -13 C11 -12 14 4 0 14 C-14 4 -11 -12 0 -13'), x + (m > 1 ? (k / (m - 1) - .5) * 2 * w : 0) + (r() - .5) * 7, 72 + y + (r() - .5) * 8, (r() - .5) * .7, 1.05), pk(y > L * .72 ? O.wist.slice(9) : O.wist), 3.4); }
    }
    // Your place in it. It has been empty since you broke loose.
    mark('me', () => { const [x, y] = HOLE, a = HOLE[2], w = 'M4 -3 C24 -17 62 -21 86 -10 C94 -4 92 7 82 11 C58 18 26 12 4 5', c = Math.cos(a), s = Math.sin(a), L = (u, v) => [x + u * c - v * s, y + u * s + v * c]; for (const [f, u, k] of [[1.95, 0, .92], [-1.95, 0, .92], [1.22, 9, 1], [-1.22, 9, 1]]) { const p = L(u, 0); add(at(path(w), ...p, a + f, k), pk(O.home), 4); } for (let k = 0; k < 6; k++) { const u0 = -16 - k * 17, h = 7 - k * .6; add([L(u0, -h), L(u0 - 17, -h + .6), L(u0 - 17, h - .6), L(u0, h)], pk(O.home), 3.4); } add([L(-16, -9), L(18, -13), L(18, 13), L(-16, 9)], pk(O.home), 3.6); add(circ(...L(28, 0), 13, 10), pk(O.home), 3.6); });
  },
  poppy({ add, at, cells, pk, r, mark }) {
    const C = { top: pal('24383c 1c2c38 30484c'), mid: pal('4c6c64 5c7c6c 3c5c5c'), low: pal('a8b488 c4c890 90a87c'), glow: pal('f4ecb0 fff4c8 e8dc90'), wheat: pal('d8a838 e8c050 c08c28'), field: pal('4c7030 648838 3c5c2c'), deep: pal('24401c 1c3420 30502c'), stem: pal('6c9440 88ac50 4c7434'), red: pal('e02818 f04424 c81820 ff5c30'), dark: pal('a01018 7c0c18'), eye: pal('1c1420 2c1c2c'), pod: pal('98b478 b4c890'), pet: pal('ffb060 ffd890'), mant: pal('a8d048 88b838 c8e468 6c9c30'), gold: pal('ffd850 f0b030') };
    cells(grid(17, 7, 16, 60, r), -40, 470, .55, s => { const w = s[1] + 60 * Math.sin(s[0] / PW * TAU * 2 + 1.2) + 26 * Math.sin(s[0] / PW * TAU * 5); return pk(w < 130 ? C.top : w < 230 ? C.top.concat(C.mid) : w < 320 ? C.mid : w < 385 ? C.mid.concat(C.low) : C.glow); });
    // rain far away and one break in the clouds
    for (const x of [675, 2025]) for (let k = 0; k < 9; k++) { const a = Math.PI * (1.18 + k * .08), b = a + .105; add([[x, 430], [x + Math.cos(a) * 380, 430 + Math.sin(a) * 330], [x + Math.cos(b) * 380, 430 + Math.sin(b) * 330]], pk(k % 2 ? C.glow : C.low), 4); }
    for (let i = 0; i < 60; i++) { const x = i * PW / 60, h = 34 + r() * 26; add([[x - 4, 470], [x + 8, 430 - h * .4], [x + 26, 424 - h], [x + 40, 430 - h * .4], [x + 48, 470]], pk(C.wheat), 3.8); }
    cells(grid(16, 10, 450, 48, r), 440, 905, .5, s => pk(s[1] < 520 ? C.field.concat(C.wheat) : s[1] < 660 ? C.field : C.deep));
    const poppy = (x, y, s, tilt, shut) => { const n = shut ? 3 : 6; for (let k = 0; k < n; k++) { const a = shut ? -Math.PI / 2 + (k - 1) * .5 + tilt : k / n * TAU + tilt, sq = p => [x + (p[0] - x), y + (p[1] - y) * (shut ? 1 : .78)]; const base = at(path(petal), x, y, a, s).map(sq); add(base, pk(C.red), 4.4); add(at([[6, 0], [40, -16], [62, -4], [64, 8], [38, 14]], x, y, a, s).map(sq), pk(C.dark.concat(C.red)), 3.8); } if (!shut) { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, b = (k + 1) / 10 * TAU; add([[x + Math.cos(a) * 15 * s, y + Math.sin(a) * 12 * s], [x + Math.cos(a) * 29 * s, y + Math.sin(a) * 23 * s], [x + Math.cos(b) * 29 * s, y + Math.sin(b) * 23 * s], [x + Math.cos(b) * 15 * s, y + Math.sin(b) * 12 * s]], pk(C.eye), 3); } add(circ(x, y, 15 * s, 9, 12 * s), pk(C.pod), 3.6); } };
    for (let i = 0; i < 34; i++) { const x = i * PW / 34 + r() * 40, y = 480 + r() * 60; for (const q of blade(x, y + 80, x, y, 6, 3)) add(q, pk(C.stem), 3); for (let k = 0; k < 4; k++) add(at(path(petal), x, y, k * 1.57 + r(), .3).map(p => [p[0], y + (p[1] - y) * .6]), pk(C.red), 3.2); }
    // the mantis among the stems
    for (const x of [860, 2210]) mark('mantis', () => { const y = 330; for (const [ax, ay, bx, by, w] of [[x + 40, y + 120, x - 60, y + 300, 7], [x + 60, y + 130, x + 170, y + 310, 7], [x + 90, y + 150, x + 40, y + 330, 7]]) { const mx = (ax + bx) / 2 + (bx > ax ? 50 : -50), my = (ay + by) / 2 - 46; for (const q of blade(ax, ay, mx, my, 0, w)) add(q, pk(C.mant), 3.6); for (const q of blade(mx, my, bx, by, 0, w - 1)) add(q, pk(C.mant), 3.6); }
      feathers(add, at, x + 34, y + 96, .5, .95, 4, 250, 24, C.mant, pk); for (const q of strip(bez([x - 18, y - 10], [x - 4, y + 60], [x + 28, y + 128], 12), bez([x + 14, y - 14], [x + 34, y + 50], [x + 70, y + 112], 12), 3)) add(q, pk(C.mant), 4);
      for (const [dx, dy] of [[-16, 8], [10, 22]]) { const ex = x - 96 + dx, ey = y + 10 + dy, hx = x - 74 + dx, hy = y - 96 + dy; for (const q of blade(x + dx * .4, y + 44 + dy, ex, ey, -6, 11)) add(q, pk(C.mant), 3.8); for (const q of blade(ex, ey, hx, hy, -12, 13)) add(q, pk(C.mant), 3.8); for (const q of blade(hx, hy, hx - 58, hy + 72, -12, 9)) add(q, pk(C.gold), 3.6); }
      add([[x - 44, y - 44], [x - 8, y - 56], [x + 30, y - 46], [x + 6, y - 14], [x - 10, y + 2], [x - 26, y - 12]], pk(C.mant), 4); add(circ(x - 36, y - 46, 14, 9, 18), pk(C.gold), 3.6); add(circ(x + 24, y - 48, 14, 9, 18), pk(C.gold), 3.6); for (const sd of [-1, 1]) for (const q of blade(x - 6 + sd * 6, y - 54, x - 6 + sd * 70, y - 150, sd * 22, 3)) add(q, pk(C.mant), 3); });
    for (let i = 0; i < 15; i++) { const x = i * PW / 15 + r() * 70, big = i % 3 !== 1, y = big ? 570 + r() * 90 : 520 + r() * 60, s = big ? 1.0 + r() * .35 : .7; for (const q of blade(x + 20, 850, x, y, (r() - .5) * 60, 6)) add(q, pk(C.stem), 4); for (let k = 0; k < 3; k++) { const ly = 700 + k * 34, sd = k % 2 ? 1 : -1; add(at(path('M0 0 C20 -16 60 -18 96 0 C60 10 20 12 0 0'), x + 14, ly, sd > 0 ? -.6 : Math.PI + .6), pk(C.stem), 3.8); } poppy(x, y, s, r(), i % 5 === 4); }
  },
  web({ add, at, cells, pk, r, mark }) {
    const C = { top: pal('5c4a2c 74582c 4a4430'), mid: pal('b8862c d09c38 a87024'), low: pal('f0cc78 f8e0a0 e8b858'), pale: pal('fff0c8 f8e4b0'), rust: pal('a84818 c86820 8c3414 d88830'), deep: pal('5c2814 743418 4c2418'), bark: pal('d8ccb4 c4b8a4 e4d8c0 b0a898'), ink: pal('342824 48342c'), leaf: pal('f0a020 e87818 f8c840 d04c18 c83018'), silk: pal('a8bccc 8ca8bc c8b890 b89c6c 9cb0b8'), dew: pal('ffffff e0f8ff'), sp: pal('3c1c28 582434 281420'), red: pal('e03020 ff5838') };
    cells(grid(20, 10, 20, 62, r), -40, 660, .8, s => { const w = s[1] + 40 * Math.sin(s[0] / PW * TAU * 2); return pk(w < 130 ? C.top : w < 280 ? C.top.concat(C.mid) : w < 420 ? C.mid : w < 540 ? C.mid.concat(C.low) : C.low); });
    for (const x of [675, 2025]) disc(add, x, 330, [70, 130, 190], 12, [C.pale, C.pale, C.low], pk);
    // far trunks, then the ground
    for (let i = 0; i < 26; i++) { const x = i * PW / 26 + r() * 50, w = 9 + r() * 6; for (const q of blade(x, 640, x + (r() - .5) * 60, 20, 10, w)) add(q, pk(C.mid.concat(C.top)), 3.6); }
    cells(grid(17, 6, 590, 50, r), 580, 905, .45, s => pk(s[1] < 650 ? C.rust.concat(C.low) : s[1] < 740 ? C.rust : C.deep));
    // birches
    const trunks = [330, 1010, 1350, 1690, 2370, 60];
    for (const x of trunks) { const w = 26 + r() * 14, bend = 26 * (r() - .5), X = y => x + bend * Math.sin(y / 240); for (let y = -10; y < 720;) { const h = 46 + r() * 54, m = 4, q = []; for (let k = 0; k <= m; k++) q.push([X(y + h * k / m) - w * (1 + (y / 720) * .3), y + h * k / m + 6]); for (let k = m; k >= 0; k--) q.push([X(y + h * k / m) + w * (1 + (y / 720) * .3), y + h * k / m - 6]); add(q, pk(C.bark), 4.4); if (r() < .75) { const sd = r() < .5 ? -1 : 1; add([[X(y) + sd * w, y + h * .4], [X(y) + sd * w * .1, y + h * .5], [X(y) + sd * w, y + h * .62]], pk(C.ink), 3.6); } y += h; } }
    for (const x of trunks) for (let k = 0; k < 5; k++) { const y = 60 + r() * 230, sd = k % 2 ? 1 : -1, L = 110 + r() * 80, a = sd > 0 ? -.3 - r() * .5 : Math.PI + .3 + r() * .5, e = [x + Math.cos(a) * L, y + Math.sin(a) * L]; for (const q of blade(x, y, e[0], e[1], 8, 6)) add(q, pk(C.ink), 3.6); for (let j = 0; j < 6; j++) { const t = .35 + j * .13; add(at(path('M0 0 C10 -18 34 -16 46 0 C34 16 10 18 0 0'), lerp(x, e[0], t), lerp(y, e[1], t), a + (j % 2 ? .9 : -.9) + r() * .4, .9 + r() * .4), pk(C.leaf), 3.8); } }
    // the webs
    for (const [cx, cy, R1, n, m] of [[675, 345, 292, 16, 7], [2025, 345, 292, 16, 7], [1520, 470, 130, 11, 4], [180, 480, 130, 11, 4]]) {
      const rad = k => R1 * (.86 + .2 * Math.abs(Math.sin(k * 2.7 + cx))), pt = (k, j) => { const a = (k % n) / n * TAU + .1, q = j / m; return [cx + Math.cos(a) * rad(k % n) * q ** 1.15, cy + Math.sin(a) * rad(k % n) * q ** 1.15]; };
      for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const A = pt(k, j), B = pt(k + 1, j), D = pt(k + 1, j + 1), E = pt(k, j + 1), mid = (P, Q) => [lerp((P[0] + Q[0]) / 2, cx, .07), lerp((P[1] + Q[1]) / 2, cy, .07)]; if (r() < .07 && j > 2) continue; add(j ? [A, mid(A, B), B, D, mid(D, E), E] : [[cx, cy], D, mid(D, E), E], pk(r() < .72 ? C.silk : C.low.concat(C.mid)), 3); }
      for (let k = 0; k < n; k++) for (let j = 2; j <= m; j += 2) if (r() < .5) { const p = pt(k, j); add(circ(p[0], p[1] + 3, 6 + r() * 4, 9), pk(C.dew), 3); }
    }
    // what lives there
    for (const x of [675, 2025]) mark('queen', () => { const y = 318; for (const sd of [-1, 1]) for (let k = 0; k < 4; k++) { const a = [-1.05, -.45, .3, .9][k], kx = x + sd * Math.cos(a) * 92, ky = y + Math.sin(a) * 78 - 26, ex = x + sd * Math.cos(a * 1.25) * 160, ey = y + Math.sin(a * 1.25) * 150 + 18; for (const q of blade(x + sd * 14, y - 6, kx, ky, 0, 8)) add(q, pk(C.sp), 3.6); for (const q of blade(kx, ky, ex, ey, sd * 8, 7)) add(q, pk(k % 2 ? C.red : C.sp), 3.6); }
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, b = (k + 1) / 9 * TAU; add([[x, y + 52], [x + Math.cos(a) * 46, y + 52 + Math.sin(a) * 56], [x + Math.cos((a + b) / 2) * 48, y + 52 + Math.sin((a + b) / 2) * 58], [x + Math.cos(b) * 46, y + 52 + Math.sin(b) * 56]], pk(k % 3 ? C.sp : C.red), 4); } add([[x, y + 30], [x + 14, y + 52], [x, y + 78], [x - 14, y + 52]], pk(C.red), 4); add(circ(x, y - 14, 27, 12), pk(C.sp), 4); for (const [ex, ey] of [[-10, -24], [10, -24], [-18, -14], [18, -14]]) add(circ(x + ex, y + ey, 5.5, 8), pk(C.red), 2.6); });
    for (let i = 0; i < 46; i++) add(at(path('M0 0 C10 -18 34 -16 46 0 C34 16 10 18 0 0'), r() * PW, 660 + r() * 130, r() * TAU, .8 + r() * .6), pk(C.leaf), 3.8);
  },
  owl({ add, at, cells, pk, r, mark }) {
    const C = { top: pal('1c2458 141c48 2c3470'), mid: pal('34509c 4468b0 2c4488'), low: pal('7ca4d8 98bce4 6890cc'), ice: pal('c8dcf4 dcecfc b4ccec'), moon: pal('fffce8 fff4d0 f8f0e0'), halo: pal('d0dcf4 b0c4ec'), snow: pal('f0f6ff dce8fc c4d8f4 ffffff'), shade: pal('8ca4dc a4bce8 7088cc'), pine: pal('1c3c58 14304c 28506c'), wood: pal('3c2c4c 4c385c 2c2040'), bloom: pal('fff4f8 fcd8e4 f4b4cc ffffff'), berry: pal('e03048 ff5060'), owl: pal('e8dcc8 fff4e4 d0bca4 b89c84'), brown: pal('8c6c5c 74584c a88470'), eye: pal('ffb020 ffd040') };
    cells(grid(19, 10, 16, 62, r), -40, 660, .75, s => { const w = s[1] + 26 * Math.sin(s[0] / PW * TAU * 3); return pk(w < 150 ? C.top : w < 260 ? C.top.concat(C.mid) : w < 390 ? C.mid : w < 500 ? C.mid.concat(C.low) : C.low); });
    for (let i = 0; i < 44; i++) { const x = r() * PW, y = 60 + r() * 300, s = 6 + r() * 8; add([[x, y - s * 1.7], [x + s * .5, y - s * .5], [x + s * 1.3, y], [x + s * .5, y + s * .5], [x, y + s * 1.7], [x - s * .5, y + s * .5], [x - s * 1.3, y], [x - s * .5, y - s * .5]], pk(C.moon), 3); }
    for (const x of [675, 2025]) disc(add, x, 300, [80, 150, 205, 245], 11, [C.moon, C.moon, C.moon, C.halo], pk);
    const hill = (y0, amp, f, n, col, ph) => { for (let i = 0; i < n; i++) { const a = i / n * PW, b = (i + 1) / n * PW, h = x => y0 + amp * Math.sin(x / PW * TAU * f + ph), q = []; for (let j = 0; j <= 5; j++) { const x = lerp(a, b, j / 5); q.push([x, h(x)]); } add([...q, [b + 30, 900], [a + 30, 900]], pk(col), 4.2); } };
    hill(560, 26, 3, 20, C.ice.concat(C.shade), 1);
    const pine = (x, y, s) => { for (let k = 5; k >= 0; k--) { const t = y - 210 * s + k * 38 * s, w = (22 + k * 15) * s; for (const sd of [-1, 1]) { add([[x, t], [x + sd * w * .5, t + 30 * s], [x + sd * w, t + 58 * s], [x, t + 50 * s]], pk(C.pine), 3.8); add([[x, t], [x + sd * w * .5, t + 30 * s], [x + sd * w * .28, t + 30 * s], [x, t + 16 * s]], pk(C.snow), 3.2); } } };
    for (let i = 0; i < 22; i++) { const x = i * PW / 22 + r() * 60, d = Math.min(Math.abs(x - 675), Math.abs(x - 2025)); if (d < 150) continue; pine(x, 580 + r() * 30, .8 + r() * .5); }
    cells(grid(13, 6, 610, 48, r), 600, 905, .4, s => pk(s[1] < 680 ? C.snow : s[1] < 760 ? C.snow.concat(C.shade) : C.shade));
    // flowering branches under the snow
    const branch = (x, y, sd, L) => { const P = bez([x, y], [x + sd * L * .5, y + 60], [x + sd * L, y + 10], 16); for (const q of strip(P.map(p => [p[0], p[1] - 9]), P.map((p, i) => [p[0], p[1] + 9 - i * .4]), 4)) add(q, pk(C.wood), 4); for (const q of strip(P.slice(0, 13).map(p => [p[0], p[1] - 22]), P.slice(0, 13).map(p => [p[0], p[1] - 7]), 4)) add(q, pk(C.snow), 3.6); for (let j = 2; j < 16; j += 3) { const p = P[j], up = j % 2 ? -1 : 1, e = [p[0] + sd * 40, p[1] + up * (46 + r() * 30)]; for (const q of blade(p[0], p[1], e[0], e[1], 6, 4)) add(q, pk(C.wood), 3.4); if (r() < .7) { for (let k = 0; k < 6; k++) add(at(path('M0 0 C8 -18 36 -20 50 0 C36 20 8 18 0 0'), e[0], e[1], k / 6 * TAU + r() * .3, .82), pk(C.bloom), 3.6); add(circ(e[0], e[1], 8, 8), pk(C.eye), 3); } else for (const [a, b] of [[0, 0], [15, 9], [-4, 18]]) add(circ(e[0] + a, e[1] + b, 9, 9), pk(C.berry), 3); } };
    for (const [x, y, sd, L] of [[1350, 120, -1, 360], [1350, 170, 1, 340], [0, 130, 1, 330], [0, 190, -1, 350], [1200, 420, -1, 190], [170, 400, 1, 170]]) branch(x, y, sd, L);
    // the owl, coming out of the moon
    for (const x of [675, 2025]) mark('bird', () => { const y = 310; for (const sd of [-1, 1]) { const f = a => sd > 0 ? a : Math.PI - a; feathers(add, at, x + sd * 40, y - 6, f(-.62), f(.72), 10, 330, 25, C.brown.concat(C.owl), pk); feathers(add, at, x + sd * 34, y - 10, f(-.55), f(.72), 7, 195, 23, C.owl, pk); feathers(add, at, x + sd * 26, y - 10, f(-.45), f(.8), 5, 112, 20, C.owl.slice(3, 6).concat(C.owl.slice(0, 3)), pk); }
      feathers(add, at, x, y + 84, Math.PI / 2 - .42, Math.PI / 2 + .42, 5, 118, 17, C.brown.concat(C.owl), pk); for (let j = 0; j < 5; j++) { const n = [3, 4, 5, 4, 3][j]; for (let k = 0; k < n; k++) add(at(path('M0 -14 C16 -12 17 10 0 24 C-17 10 -16 -12 0 -14'), x + (k - (n - 1) / 2) * 25, y + 4 + j * 23, 0, 1.05), pk(j % 2 ? C.owl : C.brown.concat(C.owl)), 3.6); }
      for (const sd of [-1, 1]) { for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, b = (k + 1) / 9 * TAU, cx = x + sd * 27, cy = y - 44; add([[cx, cy], [cx + Math.cos(a) * 33, cy + Math.sin(a) * 35], [cx + Math.cos(b) * 33, cy + Math.sin(b) * 35]], pk(C.owl), 3.4); } add(circ(x + sd * 25, y - 44, 15, 12), pk(C.eye), 4); add(circ(x + sd * 25, y - 44, 7, 9), [.03, .02, .04], 2); add([[x + sd * 8, y - 72], [x + sd * 48, y - 106], [x + sd * 56, y - 66], [x + sd * 34, y - 78]], pk(C.brown), 3.6); }
      add([[x - 9, y - 42], [x + 9, y - 42], [x, y - 14]], pk(C.eye), 3.6); });
    hill(790, 10, 4, 18, C.snow, 0);
  },
};
const BORDER = { poppy: { dark: pal('2c4434 1e3428 3c5438'), gold: pal('d8c070 f0dc98'), ruby: pal('b81c20 d83828 881018'), amber: pal('b81c20 d83828') }, owl: { dark: pal('26305c 1c2448 34407c'), gold: pal('c8d4f0 e8eefc'), ruby: pal('3c4c90 5a70b8 2a3470'), amber: pal('3c4c90 5a70b8') }, web: { dark: pal('5a3018 7a4420 40240f'), gold: pal('e0a040 f0c060'), ruby: pal('a04818 c86820 803010'), amber: pal('a04818 c86820') } };

export let panes = [];                                        // {x, y, col, rnd, area, lit, want, at, hot}
export let picture;                                            // the one in use: {name, panes, id, lead}
const pictures = {};

export function paint(name) {
  const panes = [];
  const mk = () => { const c = document.createElement('canvas'); c.width = PW * AK; c.height = PH * AK; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(AK, AK); return g; };
  const id = mk(), ld = mk(), r = seeded(31), B = BORDER[name] || O, pk = a => a[r() * a.length | 0];
  ld.fillStyle = '#000'; ld.fillRect(0, 0, PW, PH); ld.lineJoin = 'round';
  const add = (pts, col, lw = 4.6) => {
    const n = panes.length, c = com(pts); let lo = 1e9, hi = -1e9;
    for (const p of pts) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); }
    panes.push({ x: ((c[0] % PW) + PW) % PW, y: c[1], col, rnd: r(), area: 0, lit: 0, want: 0, at: 0, hot: 0 });
    for (const o of [-PW, 0, PW]) {
      if (hi + o < -9 || lo + o > PW + 9) continue;
      const q = new Path2D(); pts.forEach((p, i) => i ? q.lineTo(p[0] + o, p[1]) : q.moveTo(p[0] + o, p[1])); q.closePath();
      id.fillStyle = `rgb(${n & 255},${n >> 8},0)`; id.fill(q); ld.fillStyle = '#000'; ld.fill(q); ld.strokeStyle = '#fff'; ld.lineWidth = lw; ld.stroke(q);
    }
  };
  const at = (pts, x, y, a = 0, s = 1) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; return pts.map(p => [x + p[0] * c - p[1] * n, y + p[0] * n + p[1] * c]); };
  // Irregular cells, stretched by sq, with flowing edges.
  const warp = p => { const a = p[0] / PW * TAU, y = p[1]; return [p[0] + 16 * Math.sin(y * .021 + Math.sin(a * 3)) + 8 * Math.sin(y * .05 + a * 5), y + 18 * Math.sin(a * 3 + y * .008) + 8 * Math.sin(a * 11 + y * .02)]; };
  const cells = (S, y0, y1, sq, col) => {
    for (const s of S) {
      let p = [[s[0] - 300, y0], [s[0] + 300, y0], [s[0] + 300, y1], [s[0] - 300, y1]];
      for (const q of S) for (const o of [-PW, 0, PW]) {
        const X = q[0] + o, dx = X - s[0], dy = q[1] - s[1]; if ((q === s && !o) || Math.abs(dx) > 460 || Math.abs(dy) > 260 || p.length < 3) continue;
        const k = sq * sq, m = [(X + s[0]) / 2, (q[1] + s[1]) / 2], e = [m[0] - dy, m[1] + dx * k], side = Math.sign((e[0] - m[0]) * (s[1] - m[1]) - (e[1] - m[1]) * (s[0] - m[0]));
        p = half(p, m, e, side);
      }
      if (p.length < 3) continue; const w = [];
      p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1]) / 13 | 0); for (let k = 0; k < n; k++) w.push(warp([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)])); });
      add(w, col(s));
    }
  };
  const mark = (who, fn) => { const n = panes.length; fn(); for (let i = n; i < panes.length; i++) panes[i].who = who; };
  SCENES[name]({ add, at, cells, pk, r, mark });
  // borders
  const row = (y, h, n, col, round) => { for (let i = 0; i < n; i++) { const a = i / n * PW, b = (i + 1) / n * PW; add(round ? circ((a + b) / 2, y + h / 2, h * .46, 16) : [[a, y], [b, y], [b, y + h], [a, y + h]], pk(col), 5); } };
  row(-6, 32, 42, B.dark); row(26, 20, 84, B.gold); row(802, 18, 84, B.gold); row(820, 44, 46, B.ruby.concat(B.amber)); row(824, 36, 23, B.gold, true);
  // how much of each pane is really visible
  const d = id.getImageData(0, 0, PW * AK, PH * AK).data, W = PW * AK, H = PH * AK, n = panes.length, sx = new Float64Array(n), sy = new Float64Array(n);
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const k = (y * W + x) * 4, i = d[k] + d[k + 1] * 256; if (i < n) { const p = panes[i], X = x / AK; p.area++; sx[i] += wrapD(X - p.x); sy[i] += y / AK; } }
  panes.forEach((p, i) => { if (p.area) { p.x = ((p.x + sx[i] / p.area) % PW + PW) % PW; p.y = sy[i] / p.area; } });
  return pictures[name] = { name, panes, id: id.canvas, lead: ld.canvas };
}
export const pictureOf = name => pictures[name] || paint(name);
export const use = name => { picture = pictures[name] || paint(name); panes = picture.panes; };

// ---- light ----
let total = 1, clock = 0;
export const light = {
  share: 0, onLit: null,
  reset(v = 0) { total = 0; for (const p of panes) { p.fade = 0; p.hole = p.who === 'me' ? 1 : 0; p.want = p.lit = p.hole ? 0 : v; p.hot = 0; p.at = 0; total += p.area; } this.share = v; },
  // Light everything within r of a point, pane by pane from the middle out.
  add(x, y, r, speed = 850) { let n = 0; for (const p of panes) { if (!p.area) continue; const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < r) p.fade = 0; if (d < r && !p.want) { p.want = 1; p.at = clock + d / speed + p.rnd * .13; n++; } } return n; },
  flash(x, y, r, v) { for (const p of panes) { const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < r) p.hot = Math.max(p.hot, v * (1 - d / r)); } },
  flashLine(A, B, v) { const dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1; for (const p of panes) { const px = wrapD(p.x - A[0]), py = p.y - A[1], u = cl((px * dx + py * dy) / L, 0, 1), d = Math.hypot(px - dx * u, py - dy * u); if (d < 70) p.hot = Math.max(p.hot, v * (1 - d / 70)); } },
  // Light along a line, that goes out by itself.
  line(A, B, r, life) { const dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1; for (const p of panes) { if (!p.area) continue; const px = wrapD(p.x - A[0]), py = p.y - A[1], u = cl((px * dx + py * dy) / L, 0, 1); if (Math.hypot(px - dx * u, py - dy * u) > r) continue; if (!p.want) { p.want = 1; p.at = clock + u * .12; p.fade = clock + life + p.rnd * .8; } else if (p.fade) p.fade = clock + life + p.rnd * .8; } },
  eat(x, y, r) { let n = 0; for (const p of panes) if (p.want && Math.hypot(wrapD(p.x - x), p.y - y) < r) { p.want = 0; p.at = clock; n++; } return n; },
  // The light goes out up to a line that moves around the lamp.
  sweep(x, dir, limit) { for (const p of panes) if (p.want && wrapD(p.x - x) * dir < limit + p.rnd * 90) { p.want = 0; p.at = clock; } },
  nearest(x, y) { let b = null, m = 1e9; for (const p of panes) if (p.want && p.area > 40 && p.y > TOP + 20 && p.y < BOTTOM - 20) { const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < m) { m = d; b = p; } } return b; },
  around(x, y, r) { let a = 0, l = 0; for (const p of panes) if (Math.hypot(wrapD(p.x - x), p.y - y) < r) { a += p.area; l += p.want * p.area; } return a ? l / a : 0; },
  who: w => panes.filter(p => p.who === w),
  save: () => panes.map(p => p.want), load(s) { panes.forEach((p, i) => { p.want = s[i]; p.at = clock + p.rnd * .5; }); },
  step(dt) { clock += dt; let l = 0; for (const p of panes) { if (p.hole) p.want = 0; if (p.fade && p.fade < clock) { p.fade = 0; p.want = 0; } if (p.at <= clock) { const up = p.want > p.lit; if (up && p.lit < .02) { p.hot = Math.max(p.hot, .8); this.onLit?.(p); } p.lit += (p.want - p.lit) * Math.min(1, dt * (up ? 11 : 5)); if (p.lit < .004) p.lit = 0; } p.hot *= Math.exp(-dt * 3.2); if (p.fade && p.hot < .16) p.hot = .16; l += p.lit * p.area; } this.share = l / total; },
};
