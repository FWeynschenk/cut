// The lamp: its shape, the picture in its glass, and which panes are lit.
import { TAU, cl, lerp, seeded, path, circ, half, com, pal } from './geom.js';

export const PW = 2700, PH = 860, RAD = PW / Math.PI;          // the picture goes twice around the shade
export const TOP = 78, BOTTOM = 790;                            // where there is room to fly
const AK = 1.5, Y0 = -.035, SC = .885 / PH, KE = .062;          // atlas scale; height, ellipse of the rings
const wid = y => .5 + .17 * y;

export const view = { cam: 0, zoom: 1, cx: .5, cy: .5, sx: 0, sy: 0 };
export const wrapD = d => d - Math.round(d / PW) * PW;
// Surface to screen (0..1) and back.
export function project(x, y, lift = 0) {
  const th = cl((x - view.cam) / RAD, -1.55, 1.55), c = Math.cos(th), v = Y0 + y * SC + KE * c * (1 + lift), u = .5 + wid(v) * Math.sin(th) * (1 + lift);
  return [(u - view.cx) * view.zoom + .5 + view.sx, (v - view.cy) * view.zoom + .5 + view.sy];
}
export function unproject(u, v) {
  u = (u - .5 - view.sx) / view.zoom + view.cx; v = (v - .5 - view.sy) / view.zoom + view.cy;
  const th = Math.asin(cl((u - .5) / wid(v), -.985, .985));
  return [view.cam + th * RAD, (v - Y0 - KE * Math.cos(th)) / SC];
}

const O = {
  dusk: pal('6a5aa8 8a78c4 5c66b0'), lav: pal('a48cc8 c0a0d8 8c7cc0'), rose: pal('e87890 dc8cb0 f0a0a0'), sky: pal('f8b880 f4a070 f8d49a'), sun: pal('fff0c0 ffe08a ffd070'),
  hill: pal('5a6aa0 7a78b0 4a7a98'), water: pal('2a90a0 3cae a8 1f7098'.replace('3cae a8', '3caea8')), deep: pal('164e78 1c6080 123f68 20708c'), glint: pal('f8c070 f0a080 ffe0a0'),
  leaf: pal('5a9a3a 8abc48 3c8040 b4cc58'), dark: pal('2c6440 1e5046 40783c'), petal: pal('fff2e8 ffdce0 f8b0c8 fff8f0'), gold: pal('f0b030 ffd070 e09024'),
  wist: pal('8a6ad8 b094f0 6a50c0 d4b8fc 7a80e0'), iris: pal('5a50d0 8468e8 4070d8'), ruby: pal('c8283c e84848 a01838'), amber: pal('d87818 f09828 b85810'), wood: pal('6a4028 804c30'),
};
const bez = (a, b, c, n) => [...Array(n + 1)].map((_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
const strip = (a, b, step) => { const o = []; for (let i = 0; i < a.length - 1; i += step) { const e = Math.min(a.length - 1, i + step); o.push(a.slice(i, e + 1).concat(b.slice(i, e + 1).reverse())); } return o; };
const blade = (x, y, tx, ty, bend, w) => { const m = [(x + tx) / 2 + bend, (y + ty) / 2]; return strip(bez([x - w, y], [m[0] - w, m[1]], [tx, ty], 15), bez([x + w, y], [m[0] + w, m[1]], [tx, ty], 15), 5); };

export const panes = [];                                        // {x, y, col, rnd, area, lit, want, at, hot}
export let idCanvas, leadCanvas;

export function paint() {
  const mk = () => { const c = document.createElement('canvas'); c.width = PW * AK; c.height = PH * AK; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(AK, AK); return g; };
  const id = mk(), ld = mk(), r = seeded(31), pk = a => a[r() * a.length | 0];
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
  // borders
  const row = (y, h, n, col, round) => { for (let i = 0; i < n; i++) { const a = i / n * PW, b = (i + 1) / n * PW; add(round ? circ((a + b) / 2, y + h / 2, h * .46, 16) : [[a, y], [b, y], [b, y + h], [a, y + h]], pk(col), 5); } };
  row(-6, 32, 42, O.dark); row(26, 20, 84, O.gold); row(802, 18, 84, O.gold); row(820, 44, 46, O.ruby.concat(O.amber)); row(824, 36, 23, O.gold, true);
  // how much of each pane is really visible
  const d = id.getImageData(0, 0, PW * AK, PH * AK).data, W = PW * AK, H = PH * AK, n = panes.length, sx = new Float64Array(n), sy = new Float64Array(n);
  for (let y = 0; y < H; y += 4) for (let x = 0; x < W; x += 4) { const k = (y * W + x) * 4, i = d[k] + d[k + 1] * 256; if (i < n) { const p = panes[i], X = x / AK; p.area++; sx[i] += wrapD(X - p.x); sy[i] += y / AK; } }
  panes.forEach((p, i) => { if (p.area) { p.x = ((p.x + sx[i] / p.area) % PW + PW) % PW; p.y = sy[i] / p.area; } });
  idCanvas = id.canvas; leadCanvas = ld.canvas;
}

// ---- light ----
let total = 1, clock = 0;
export const light = {
  share: 0, onLit: null,
  reset(v = 0) { total = 0; for (const p of panes) { p.want = p.lit = v; p.hot = 0; p.at = 0; total += p.area; } this.share = v; },
  // Light everything within r of a point, pane by pane from the middle out.
  add(x, y, r, speed = 850) { let n = 0; for (const p of panes) { if (!p.area) continue; const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < r && !p.want) { p.want = 1; p.at = clock + d / speed + p.rnd * .13; n++; } } return n; },
  flash(x, y, r, v) { for (const p of panes) { const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < r) p.hot = Math.max(p.hot, v * (1 - d / r)); } },
  flashLine(A, B, v) { const dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1; for (const p of panes) { const px = wrapD(p.x - A[0]), py = p.y - A[1], u = cl((px * dx + py * dy) / L, 0, 1), d = Math.hypot(px - dx * u, py - dy * u); if (d < 70) p.hot = Math.max(p.hot, v * (1 - d / 70)); } },
  eat(x, y, r) { let n = 0; for (const p of panes) if (p.want && Math.hypot(wrapD(p.x - x), p.y - y) < r) { p.want = 0; p.at = clock; n++; } return n; },
  // The light goes out up to a line that moves around the lamp.
  sweep(x, dir, limit) { for (const p of panes) if (p.want && wrapD(p.x - x) * dir < limit + p.rnd * 90) { p.want = 0; p.at = clock; } },
  nearest(x, y) { let b = null, m = 1e9; for (const p of panes) if (p.want && p.area > 40 && p.y > TOP + 20 && p.y < BOTTOM - 20) { const d = Math.hypot(wrapD(p.x - x), p.y - y); if (d < m) { m = d; b = p; } } return b; },
  around(x, y, r) { let a = 0, l = 0; for (const p of panes) if (Math.hypot(wrapD(p.x - x), p.y - y) < r) { a += p.area; l += p.want * p.area; } return a ? l / a : 0; },
  save: () => panes.map(p => p.want), load(s) { panes.forEach((p, i) => { p.want = s[i]; p.at = clock + p.rnd * .5; }); },
  step(dt) { clock += dt; let l = 0; for (const p of panes) { if (p.at <= clock) { const up = p.want > p.lit; if (up && p.lit < .02) { p.hot = Math.max(p.hot, .8); this.onLit?.(p); } p.lit += (p.want - p.lit) * Math.min(1, dt * (up ? 11 : 5)); if (p.lit < .004) p.lit = 0; } p.hot *= Math.exp(-dt * 3.2); l += p.lit * p.area; } this.share = l / total; },
};
