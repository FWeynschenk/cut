// Plane geometry: outlines, panes, cutting.
export const TAU = Math.PI * 2;
export const R = (a, b) => a + Math.random() * (b - a);
export const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = t => t * t * (3 - 2 * t);
export const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
export const turn = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
export const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// Absolute SVG-like path (M L Q C Z) to a polygon.
export function path(str, k = 1) {
  const t = str.match(/[MLQCZ]|-?[\d.]+/g), out = [];
  let i = 0, c = 'M', x = 0, y = 0;
  const n = () => parseFloat(t[i++]) * k;
  while (i < t.length) {
    if (/[A-Z]/.test(t[i])) c = t[i++];
    if (c === 'Z') continue;
    if (c === 'M' || c === 'L') { x = n(); y = n(); out.push([x, y]); }
    else if (c === 'Q') {
      const a = n(), b = n(), u = n(), v = n();
      for (let j = 1; j <= 6; j++) { const s = j / 6, r = 1 - s; out.push([r * r * x + 2 * r * s * a + s * s * u, r * r * y + 2 * r * s * b + s * s * v]); }
      x = u; y = v;
    } else {
      const a = n(), b = n(), d = n(), e = n(), u = n(), v = n();
      for (let j = 1; j <= 8; j++) { const s = j / 8, r = 1 - s; out.push([r * r * r * x + 3 * r * r * s * a + 3 * r * s * s * d + s * s * s * u, r * r * r * y + 3 * r * r * s * b + 3 * r * s * s * e + s * s * s * v]); }
      x = u; y = v;
    }
  }
  const f = out[0], l = out[out.length - 1];
  if (out.length > 3 && Math.hypot(f[0] - l[0], f[1] - l[1]) < .5) out.pop();
  return out;
}
export const circ = (x, y, r, n = 14, ry = r, a0 = 0) => [...Array(n)].map((_, i) => [x + Math.cos(a0 + i / n * TAU) * r, y + Math.sin(a0 + i / n * TAU) * ry]);
export const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
export const com = p => { let s = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return Math.abs(s) < 1e-3 ? p[0].slice() : [x / 3 / s, y / 3 / s]; };
export const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
// The part of a polygon on one side (s = 1 or -1) of the line a-b.
export const half = (pts, a, b, s) => { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], u = s * cross(a, b, p), v = s * cross(a, b, q); if (u >= 0) out.push(p); if (u * v < 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };

// Ear clipping. Returns indices.
export function triangulate(p) {
  const n = p.length, idx = [...Array(n).keys()], out = [];
  if (area(p) < 0) idx.reverse();
  let guard = 0;
  while (idx.length > 3 && guard++ < 400) {
    let done = false;
    for (let i = 0; i < idx.length; i++) {
      const a = idx[(i + idx.length - 1) % idx.length], b = idx[i], c = idx[(i + 1) % idx.length];
      if (cross(p[a], p[b], p[c]) <= 1e-9) continue;
      let ok = true;
      for (const k of idx) if (k !== a && k !== b && k !== c && cross(p[a], p[b], p[k]) >= 0 && cross(p[b], p[c], p[k]) >= 0 && cross(p[c], p[a], p[k]) >= 0) { ok = false; break; }
      if (ok) { out.push(a, b, c); idx.splice(i, 1); done = true; break; }
    }
    if (!done) { out.push(idx[0], idx[1], idx[2]); idx.splice(1, 1); }
  }
  if (idx.length === 3) out.push(...idx);
  return out;
}

const hex = c => typeof c === 'string' ? [0, 2, 4].map(i => parseInt(c.substr(i, 2), 16) / 255) : c;
// 'aabbcc ddeeff' to a list of colours with small variations, as no two pieces of glass match.
export const pal = (s, d = .08) => s.split(' ').flatMap(c => [1 - d, 1, 1 + d].map(k => hex(c).map(v => cl(v * k, 0, 1))));
// A pane: a piece of coloured glass. `o` keeps the streaks in place when it is cut.
export const pane = (pts, col, x = {}) => ({ pts: typeof pts === 'string' ? path(pts) : pts, col: hex(col), o: [0, 0], rnd: Math.random(), glow: 1, ...x });
export const tris = p => p.tri || (p.tri = triangulate(p.pts));
export const xf = (ps, fn) => ps.map(p => ({ ...p, pts: p.pts.map(fn), tri: null }));
export const mirror = ps => ps.concat(xf(ps, q => [q[0], -q[1]]));

// Break an outline into n panes, always splitting the largest across its long side.
export function facet(p, n, cols, seed = 7, o = {}) {
  if (typeof p === 'string') p = path(p);
  const r = seeded(seed), L = [p]; let guard = 0;
  while (L.length < n && guard++ < n * 4) {
    L.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const q = L[0], c = com(q); let sx = 0, sy = 0, sxy = 0;
    for (const v of q) { sx += (v[0] - c[0]) ** 2; sy += (v[1] - c[1]) ** 2; sxy += (v[0] - c[0]) * (v[1] - c[1]); }
    const a = .5 * Math.atan2(2 * sxy, sx - sy) + Math.PI / 2 + (r() - .5) * (o.jit ?? .7), j = .18 * Math.sqrt(Math.abs(area(q)));
    const m = [c[0] + (r() - .5) * j, c[1] + (r() - .5) * j], e = [m[0] + Math.cos(a), m[1] + Math.sin(a)], u = half(q, m, e, 1), v = half(q, m, e, -1);
    if (u.length > 2 && v.length > 2) L.splice(0, 1, u, v); else L.push(L.shift());
  }
  return L.map(q => pane(q, o.by ? o.by(com(q), r) : cols[Math.floor(r() * cols.length)], { rnd: r() }));
}

// Cut panes by a line. Returns the two sides.
export function cutPanes(ps, a, b) {
  const out = [[], []];
  for (const p of ps) [1, -1].forEach((s, i) => { const q = half(p.pts, a, b, s); if (q.length > 2 && Math.abs(area(q)) > 5) out[i].push(q.length === p.pts.length && q.every((v, k) => v === p.pts[k]) ? p : { ...p, pts: q, tri: null, hot: 1 }); });
  return out;
}
// Panes in world space to a rigid body around its own centre.
export function rigid(ps, x) {
  let cx = 0, cy = 0, m = 0;
  for (const p of ps) { const a = Math.abs(area(p.pts)) + .01, c = com(p.pts); m += a; cx += c[0] * a; cy += c[1] * a; }
  cx /= m; cy /= m;
  return { panes: ps.map(p => ({ ...p, tri: null, o: [p.o[0] + cx, p.o[1] + cy], pts: p.pts.map(q => [q[0] - cx, q[1] - cy]) })), x: cx, y: cy, a: 0, vx: 0, vy: 0, w: 0, t: 0, m, ...x };
}
export const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
export const mat = (x = 0, y = 0, a = 0, sx = 1, sy = sx) => { const c = Math.cos(a), s = Math.sin(a); return [c * sx, s * sx, -s * sy, c * sy, x, y]; };
export const app = (m, p) => [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]];
