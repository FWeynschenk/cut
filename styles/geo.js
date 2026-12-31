// Shapes: small SVG-like paths become polygons, polygons become pieces that can be cut.
const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const seeded = s => () => (s = s * 16807 % 2147483647) / 2147483647;
function path(str, k = 1) { // absolute M L Q C Z, implicit repeats allowed
  const t = str.match(/[MLQCZ]|-?[\d.]+/g), out = []; let i = 0, c = 'M', x = 0, y = 0; const n = () => parseFloat(t[i++]) * k;
  while (i < t.length) { if (/[A-Z]/.test(t[i])) c = t[i++]; if (c === 'Z') continue;
    if (c === 'M' || c === 'L') { x = n(); y = n(); out.push([x, y]); }
    else if (c === 'Q') { const a = n(), b = n(), u = n(), v = n(); for (let j = 1; j <= 6; j++) { const s = j / 6, r = 1 - s; out.push([r * r * x + 2 * r * s * a + s * s * u, r * r * y + 2 * r * s * b + s * s * v]); } x = u; y = v; }
    else { const a = n(), b = n(), d = n(), e = n(), u = n(), v = n(); for (let j = 1; j <= 8; j++) { const s = j / 8, r = 1 - s; out.push([r * r * r * x + 3 * r * r * s * a + 3 * r * s * s * d + s * s * s * u, r * r * r * y + 3 * r * r * s * b + 3 * r * s * s * e + s * s * s * v]); } x = u; y = v; } }
  const f = out[0], l = out[out.length - 1]; if (out.length > 3 && Math.hypot(f[0] - l[0], f[1] - l[1]) < .5) out.pop(); return out;
}
const circ = (x, y, r, n = 14, ry = r) => [...Array(n)].map((_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * ry]);
const drop = (x, y, r, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return path('M0 -2.2 C1.3 -.6 1.2 1 0 1 C-1.2 1 -1.3 -.6 0 -2.2', r).map(p => [x + p[0] * c - p[1] * s, y + p[0] * s + p[1] * c]); };
const flower = (x, y, r, n = 6) => [...Array(n)].map((_, i) => { const a = i / n * TAU; return drop(x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75, r * .3, a + Math.PI / 2); }).concat([circ(x, y, r * .22, 8)]);
const trace = (P, p) => { p.forEach((q, i) => i ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1])); P.closePath(); };
// art: {p outline, h holes, b coloured bands [[poly, colour]], l lines, c colour}
function art(o, k = 1) {
  const S = p => typeof p === 'string' ? path(p, k) : k === 1 ? p : p.map(q => [q[0] * k, q[1] * k]);
  const a = { ...o, p: S(o.p), h: (o.h || []).map(S), b: (o.b || []).map(([p, c]) => [S(p), c]), l: (o.l || []).map(S) };
  a.fill = new Path2D(); trace(a.fill, a.p); a.h.forEach(h => trace(a.fill, h)); a.holes = new Path2D(); a.h.forEach(h => trace(a.holes, h));
  a.b = a.b.map(([p, c]) => { const q = new Path2D(); trace(q, p); return [q, c]; }); a.line = new Path2D(); a.l.forEach(l => l.forEach((q, i) => i ? a.line.lineTo(q[0], q[1]) : a.line.moveTo(q[0], q[1]))); return a;
}
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const com = p => { let s = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return Math.abs(s) < 1e-3 ? p[0] : [x / 3 / s, y / 3 / s]; };
const outline = o => { if (!o.path) { o.path = new Path2D(); trace(o.path, o.pts); } return o.path; };
function piece(A, x, y, a, f, extra) { const c = A.com || (A.com = com(A.p)), m = A.m || (A.m = Math.abs(area(A.p))); if (!A.whole) { A.whole = new Path2D(); trace(A.whole, A.p); } const o = { art: A, pts: A.p, path: A.whole, c, a: a * f, f, vx: 0, vy: 0, w: 0, age: 0, m, hot: [], heat: 0, ...extra }; const cs = Math.cos(o.a), sn = Math.sin(o.a), lx = c[0] * f, ly = c[1]; o.x = x + cs * lx - sn * ly; o.y = y + sn * lx + cs * ly; return o; }
const toW = (o, p) => { const cs = Math.cos(o.a), sn = Math.sin(o.a), lx = (p[0] - o.c[0]) * o.f, ly = p[1] - o.c[1]; return [o.x + cs * lx - sn * ly, o.y + sn * lx + cs * ly]; };
const toL = (o, p) => { const cs = Math.cos(o.a), sn = Math.sin(o.a), dx = p[0] - o.x, dy = p[1] - o.y; return [(cs * dx + sn * dy) * o.f + o.c[0], -sn * dx + cs * dy + o.c[1]]; };
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const hits = (o, A, B) => { const a = toL(o, A), b = toL(o, B); for (let i = 0; i < o.pts.length; i++) { const c = o.pts[i], d = o.pts[(i + 1) % o.pts.length]; if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return [a, b]; } return null; };
const half = (pts, a, b, s) => { const out = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], u = s * cross(a, b, p), v = s * cross(a, b, q); if (u >= 0) out.push(p); if (u * v < 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
function split(o, A, B, force = 1) {
  const h = hits(o, A, B); if (!h) return null; const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], r = [];
  for (const s of [1, -1]) { const pts = half(o.pts, h[0], h[1], s); if (pts.length < 3) continue; const m = Math.abs(area(pts)); if (m < 8) continue; const c = com(pts), w = toW(o, c), sg = s * o.f;
    r.push({ ...o, path: null, pts, c, x: w[0], y: w[1], m, age: 0, hot: [...o.hot, h], heat: force ? 1 : 0, side: s, vx: o.vx + (n[0] * sg * R(60, 130) + (B[0] - A[0]) / L * 120) * force, vy: o.vy + (n[1] * sg * R(60, 130) - 60) * force, w: o.w + R(-3.5, 3.5) * force }); }
  r.line = h; return r.length ? r : null;
}
function paint(g, o, st, alpha = 1) { // st: how this style draws a part
  const A = o.art; g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.scale(o.f, 1); g.translate(-o.c[0], -o.c[1]); g.globalAlpha = alpha; const P = outline(o);
  if (st.under) { g.save(); g.translate(-3 * o.f, 4); g.fillStyle = st.under; g.fill(P); g.restore(); }
  const cut = o.hot.length; g.save(); if (cut) g.clip(P); if (A.b.length || A.l.length) g.clip(A.fill, 'evenodd');
  g.fillStyle = A.c; g.fill(A.fill, 'evenodd'); for (const [q, c] of A.b) { g.fillStyle = c; g.fill(q); if (st.lead) { g.strokeStyle = st.ink; g.lineWidth = st.lead; g.stroke(q); } }
  if (A.l.length) { g.strokeStyle = st.lineInk || st.ink; g.lineWidth = st.line || 1.6; g.lineCap = 'round'; g.stroke(A.line); } g.restore();
  if (cut) { g.save(); g.clip(P); if (st.stroke) { g.strokeStyle = st.ink; g.lineWidth = st.stroke; g.stroke(A.holes); }
    for (let i = 0; i < cut; i++) { const [a, b] = o.hot[i], hot = i === cut - 1 ? o.heat : 0; if (st.core || hot > 0) { g.strokeStyle = hot > 0 ? st.hot : st.core; g.globalAlpha = alpha * (hot > 0 ? Math.min(1, hot * 2) : 1); g.lineWidth = 5 + hot * 5; g.beginPath(); g.moveTo(a[0] * 2 - b[0], a[1] * 2 - b[1]); g.lineTo(b[0] * 2 - a[0], b[1] * 2 - a[1]); g.stroke(); } } g.restore(); }
  if (st.stroke) { g.globalAlpha = alpha; g.strokeStyle = st.ink; g.lineWidth = st.stroke; g.lineJoin = 'round'; g.stroke(P); if (!cut) g.stroke(A.holes); }
  g.restore();
}
