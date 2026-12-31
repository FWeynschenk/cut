{
const W = 1280, H = 720, G = 596, TAU = Math.PI * 2;
const cv = document.getElementById('cut'), R = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v));
// ---------- painted leather: polygon + colour + cut-out holes and lines, in local space ----------
const P = {
  torso: { p: [[-20, 24], [-15, -4], [-17, -28], [-11, -46], [9, -46], [16, -28], [13, -4], [22, 24]], l: [[[-14, -6], [12, -6]], [[-11, -44], [10, -12]]], h: [[-8, 14, 2.6], [1, 15, 2.6], [10, 14, 2.6], [-6, -22, 2.4], [4, -30, 2.4], [-3, -12, 1.8], [6, -14, 1.8]] },
  head: { p: [[-7, 2], [-13, -9], [-11, -22], [0, -28], [10, -22], [12, -15], [19, -10], [12, -7], [13, -2], [6, 2]], l: [[[3, -17], [10, -16]]], h: [[6, -13, 2.2], [-6, -12, 1.6]] },
  hat: { p: [[-32, -16], [-14, -30], [2, -44], [17, -30], [34, -16], [2, -20]], l: [[[2, -44], [2, -20]], [[2, -44], [-14, -18]], [[2, -44], [18, -18]]], h: [] },
  helm: { p: [[-16, -14], [-14, -30], [-3, -38], [-1, -56], [4, -38], [14, -29], [16, -17]], l: [[[-15, -20], [15, -21]]], h: [[-5, -28, 2], [5, -28, 2]] },
  arm: { p: [[-7, -4], [6, -4], [7, 12], [5, 26], [-5, 26], [-8, 12]], l: [], h: [[0, 9, 1.8]] },
  fore: { p: [[-6, -2], [5, -2], [4, 18], [6, 27], [-3, 29], [-5, 18]], l: [], h: [] },
  leg: { p: [[-9, -2], [8, -2], [7, 28], [-6, 28]], l: [], h: [[0, 12, 2]] },
  shin: { p: [[-6, -2], [6, -2], [4, 22], [15, 31], [-5, 31]], l: [], h: [] },
  spear: { p: [[-60, -2], [84, -2], [86, -8], [118, 0], [86, 8], [84, 2], [-60, 2]], l: [], h: [[95, 0, 2]] },
  bow: { p: [[-4, -46], [10, -26], [15, 0], [10, 26], [-4, 46], [3, 24], [7, 0], [3, -24]], l: [], h: [] },
  shield: { p: [...Array(14)].map((_, i) => [Math.cos(i / 14 * TAU) * 17, Math.sin(i / 14 * TAU) * 48]), l: [[[-15, 0], [15, 0]]], h: [[0, -28, 4], [0, 28, 4], [-6, -14, 2.5], [6, -14, 2.5], [-6, 14, 2.5], [6, 14, 2.5], [0, 0, 5]] },
  seg: { p: [[-30, 20], [-32, -12], [-20, -24], [-12, -44], [-2, -26], [8, -46], [18, -24], [30, -14], [30, 20], [0, 30]], l: [[[-30, 8], [30, 8]], [[-26, 18], [26, 18]]], h: [[-18, -6, 4], [0, -8, 4], [18, -6, 4], [-10, 0, 2], [10, 0, 2]] },
  dhead: { p: [[-46, 26], [-52, -6], [-78, -34], [-44, -28], [-58, -66], [-24, -36], [-6, -38], [10, -24], [44, -22], [70, -34], [76, -14], [66, -2], [30, 4], [62, 14], [54, 26], [14, 24], [-10, 36]], l: [[[-40, 10], [20, 6]], [[-30, -30], [6, -20]]], h: [[4, -14, 6], [-24, -10, 4], [-34, 2, 3], [-12, 4, 3], [56, -18, 3], [34, -12, 2.4]] },
  bell: { p: [[-14, 0], [14, 0], [30, 12], [38, 60], [44, 104], [58, 124], [-58, 124], [-44, 104], [-38, 60], [-30, 12]], l: [[[-34, 36], [34, 36]], [[-43, 96], [43, 96]]], h: [[-22, 66, 6], [0, 66, 8], [22, 66, 6], [-30, 110, 3], [-10, 110, 3], [10, 110, 3], [30, 110, 3], [0, 22, 4]] },
};
const S = 1.32; for (const k in P) if (!['bell', 'seg', 'dhead'].includes(k)) { const A = P[k], z = p => [p[0] * S, p[1] * S]; A.p = A.p.map(z); A.l = A.l.map(l => l.map(z)); A.h = A.h.map(h => h.map(v => v * S)); }
const pole = (h, w = 9) => { const p = [], l = [], n = Math.round(h / 62); for (let i = 0; i <= n; i++) { const y = -h * i / n; p.push([w - i * .5, y]); if (i && i < n) l.push([[-w, y], [w, y]]); } for (let i = n; i >= 0; i--) p.push([-w + i * .5, -h * i / n]); return { p, l, h: [] }; };
const leaf = () => { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 88 : 52; p.push([Math.cos(a) * r, Math.sin(a) * r * .5]); } return { p, l: [[[-70, 0], [70, 0]]], h: [...Array(7)].map((_, i) => [-42 + i * 14, i % 2 ? 9 : -9, 3]) }; };

const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
const com = p => { let s = 0, x = 0, y = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], c = a[0] * b[1] - b[0] * a[1]; s += c; x += (a[0] + b[0]) * c; y += (a[1] + b[1]) * c; } return Math.abs(s) < 1e-3 ? p[0] : [x / 3 / s, y / 3 / s]; };
// a piece: art + the polygon that is left of it; (x,y) is where local point c sits
function piece(art, col, x, y, a, f, extra) { const c = com(art.p); const o = { art, col, pts: art.p, c, a: a * f, f, vx: 0, vy: 0, w: 0, age: 0, m: Math.abs(area(art.p)), hot: [], ...extra }; const cs = Math.cos(o.a), sn = Math.sin(o.a), lx = c[0] * f, ly = c[1]; o.x = x + cs * lx - sn * ly; o.y = y + sn * lx + cs * ly; return o; }
const toW = (o, p) => { const cs = Math.cos(o.a), sn = Math.sin(o.a), lx = (p[0] - o.c[0]) * o.f, ly = p[1] - o.c[1]; return [o.x + cs * lx - sn * ly, o.y + sn * lx + cs * ly]; };
const toL = (o, p) => { const cs = Math.cos(o.a), sn = Math.sin(o.a), dx = p[0] - o.x, dy = p[1] - o.y; return [(cs * dx + sn * dy) * o.f + o.c[0], -sn * dx + cs * dy + o.c[1]]; };
const segHit = (a, b, c, d) => { const x = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return x(a, b, c) * x(a, b, d) < 0 && x(c, d, a) * x(c, d, b) < 0; };
const hits = (o, A, B) => { const a = toL(o, A), b = toL(o, B); for (let i = 0; i < o.pts.length; i++) if (segHit(a, b, o.pts[i], o.pts[(i + 1) % o.pts.length])) return [a, b]; return null; };
const half = (pts, a, b, s) => { const out = [], d = p => s * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])); for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], u = d(p), v = d(q); if (u >= 0) out.push(p); if (u * v < 0) { const t = u / (u - v); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return out; };
function split(o, A, B) {
  const h = hits(o, A, B); if (!h) return null;
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [-(B[1] - A[1]) / L, (B[0] - A[0]) / L], r = [];
  for (const s of [1, -1]) { const pts = half(o.pts, h[0], h[1], s); if (pts.length < 3) continue; const m = Math.abs(area(pts)); if (m < 6) continue; const c = com(pts), w = toW(o, c), sg = s * o.f;
    r.push({ ...o, pts, c, x: w[0], y: w[1], m, age: 0, hot: [...o.hot, [h[0], h[1]]], heat: 1, side: s, vx: o.vx + n[0] * sg * R(60, 130) + (B[0] - A[0]) / L * 120, vy: o.vy + n[1] * sg * R(60, 130) - 60, w: o.w + R(-3.5, 3.5) }); }
  r.line = h; return r.length ? r : null;
}
function paint(g, o, alpha = 1) {
  g.save(); g.translate(o.x, o.y); g.rotate(o.a); g.scale(o.f, 1); g.translate(-o.c[0], -o.c[1]); g.globalAlpha = alpha;
  g.beginPath(); o.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  g.fillStyle = 'rgba(255,238,190,.78)'; g.fill(); g.globalCompositeOperation = 'multiply'; g.fillStyle = o.col; g.fill(); g.globalCompositeOperation = 'source-over';
  if (o.hot.length || o.art.l.length || o.art.h.length) { g.save(); g.clip();
    g.strokeStyle = 'rgba(28,6,16,.8)'; g.lineWidth = 2; g.beginPath(); for (const l of o.art.l) l.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    g.fillStyle = '#ffe6a0'; for (const h of o.art.h) { g.beginPath(); g.arc(h[0], h[1], h[2], 0, TAU); g.fill(); }
    g.restore(); }
  g.strokeStyle = '#1c0610'; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath(); o.pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
  if (o.heat > 0) { g.clip(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,${200 * o.heat | 0},${120 * o.heat | 0},${o.heat})`; g.lineWidth = 7; const [a, b] = o.hot[o.hot.length - 1], d = [b[0] - a[0], b[1] - a[1]]; g.beginPath(); g.moveTo(a[0] - d[0], a[1] - d[1]); g.lineTo(b[0] + d[0], b[1] + d[1]); g.stroke(); }
  g.restore();
}
// ---------- puppets ----------
const rot = (a, x, y) => [Math.cos(a) * x - Math.sin(a) * y, Math.sin(a) * x + Math.cos(a) * y];
const KIND = {
  hero: { torso: '#3b3f78', head: '#d9a06a', hat: '#4a3a70', limb: '#343765', wpn: null },
  spear: { torso: '#e0322f', head: '#f0b878', hat: '#d98a2b', limb: '#c42a3a', wpn: 'spear' },
  archer: { torso: '#3fb98a', head: '#f0b878', helm: '#2f9a80', limb: '#2f9f7a', wpn: 'bow' },
  shield: { torso: '#a45be0', head: '#f0b878', helm: '#7d3fc0', limb: '#8a48c8', wpn: 'shield' },
};
function figure(e) { // -> list of pieces
  const k = KIND[e.kind], f = e.f, out = [], hip = [0, -58 * S + (e.bob || 0)], t = e.lean || 0;
  const add = (art, col, p, a) => out.push(piece(P[art], col, e.x + f * p[0], e.y + p[1], a, f, { part: art }));
  const at = (p, a, l) => { const q = rot(a, 0, l); return [p[0] + q[0], p[1] + q[1]]; };
  const n = rot(t, 0, -46 * S), neck = [hip[0] + n[0], hip[1] + n[1]], s = rot(t, 0, -40 * S), sh = [hip[0] + s[0], hip[1] + s[1]];
  const limb = (o, a, b, u, l) => { const m = at(o, a, (u === 'arm' ? 24 : 27) * S); add(u, k.limb, o, a); add(l, k.limb, m, b); return at(m, b, 26 * S); };
  const hb = limb(sh, e.ab[0], e.ab[1], 'arm', 'fore');
  if (k.wpn === 'bow') add('bow', '#e8a83a', hb, 0);
  limb(hip, e.lb[0], e.lb[1], 'leg', 'shin'); limb(hip, e.lf[0], e.lf[1], 'leg', 'shin');
  add('torso', k.torso, hip, t); add('head', k.head, neck, t * .5); if (k.hat) add('hat', k.hat, neck, t * .5); else add('helm', k.helm, neck, t * .5);
  if (k.wpn === 'spear') add('spear', '#f0c050', [sh[0] + e.thr, sh[1] + 26], e.wa);
  const ha = limb(sh, e.af[0], e.af[1], 'arm', 'fore');
  if (k.wpn === 'shield') add('shield', '#ffa83c', [40, -82], 0);
  e.hand = [e.x + f * ha[0], e.y + ha[1]]; e.neck = [e.x + f * neck[0], e.y + neck[1]]; return out;
}
const walkPose = (e, spd) => { const s = Math.sin(e.ph), c = Math.sin(e.ph + Math.PI); const m = Math.min(1, Math.abs(spd) / 120); e.lf = [-s * .6 * m, -s * .6 * m + Math.max(0, s) * .7 * m]; e.lb = [-c * .6 * m, -c * .6 * m + Math.max(0, c) * .7 * m]; e.bob = Math.abs(s) * 3 * m; };

// ---------- state ----------
let mode = 'demo', T = 0, slow = 1, stop = 0, flash = 0, shake = 0, hero, foes, junk, props, arrows, fx, wave, lamps, drag = null, keys = {}, cards = null, up, trail = [], note = '', noteT = 0, dragon = null, done = 0, over = 0, count = 0, spawn = [], aiT = 1, aim = null, combo = 0, comboT = 0, slashes = [], timerNext = 0;
const CARDS = [
  { id: 'echo', n: 'Echo', d: 'Every slash repeats by itself half a second later' },
  { id: 'shard', n: 'Shrapnel', d: 'Pieces you cut off fly fast and kill what they hit' },
  { id: 'reach', n: 'Long blade', d: 'Slash almost across the whole stage' },
  { id: 'breath', n: 'Deep breath', d: 'Five slashes in the air in place of three' },
];
function reset() {
  hero = { kind: 'hero', x: 300, y: G, vx: 0, vy: 0, f: 1, ph: 0, ab: [0, 0], af: [0, 0], br: 3, inv: 0, ground: true, dash: null, rib: [...Array(13)].map((_, i) => ({ x: 300 - i * 8, y: 480, px: 300 - i * 8, py: 480 })) };
  foes = []; junk = []; arrows = []; fx = []; slashes = []; up = {}; wave = 0; lamps = 4; cards = null; dragon = null; over = 0; count = 0; combo = 0; drag = null; aim = null; setStage(); next();
}
function setStage() {
  props = []; const bam = (x, h) => { const s = pole(h); const stalk = piece(s, '#8fbf3f', x, G + 6, R(-.04, .04), 1, { fix: [0, 0] }); const lv = piece(leaf(), '#5fae4a', x, G - h, 0, 1, { dep: stalk, at: [0, -h] }); props.push(stalk, lv); };
  bam(150, 390); bam(205, 300); bam(1100, 350); bam(1160, 420); bam(1050, 270);
  for (const [x, l] of [[480, 170], [830, 130]]) { const rp = piece({ p: [[-3, 0], [3, 0], [3, l], [-3, l]], l: [], h: [] }, '#7a3a20', x, -20, 0, 1, { fix: [0, 0] }); const b = piece(P.bell, '#ffb52e', x, l - 22, 0, 1, { dep: rp, at: [0, l], bell: 1 }); props.push(rp, b); }
}
const WAVES = [['spear', 'spear', 'spear'], ['spear', 'archer', 'spear', 'archer'], ['shield', 'spear', 'archer', 'shield', 'spear', 'spear'], 'dragon'];
const say = (s, t = 3.4) => { note = s; noteT = t; };
function next() {
  const w = WAVES[wave % 4], n = Math.floor(wave / 4); if (wave && wave % 2 === 0) setStage();
  if (w === 'dragon') { dragon = { x: -200, y: 200, t: 0, hist: [], n: 11 + n * 3, a: 0, f: 1 }; say('The dragon. Cut its body down until the head is bare', 5); }
  else { spawn = [...w, ...Array(n * 2).fill('spear')].map((k, i) => ({ k, t: .1 + i * (n ? .3 : .45) })); say(['Press, aim, let go. You fly along the line and cut all of it', 'Arrows can be cut too. So can the ropes that hold the bells', 'A shield stops you from the front. Go over it'][wave % 4] || '', 5); }
  done = 0; timerNext = 0;
}
const foe = k => { const l = foes.length % 2 ? 1 : 0; foes.push({ kind: k, x: l ? W + 40 : -40, y: G, f: l ? -1 : 1, ph: R(0, 6), st: 'walk', t: 0, ab: [0, 0], af: [0, 0], thr: 0, wa: 0, spd: R(190, 260), want: k === 'archer' ? R(380, 520) : 130 }); };
const spark = (x, y, n, sp = 300, c = '255,190,90') => { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(.2, 1) * sp; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, l: R(.3, .9), t: 0, c }); } };
const reach = () => up.reach ? 640 : 400;
function loosen(pc, v = 0) { for (const o of pc) { o.vx += v * R(.3, 1); o.vy -= R(40, 220); o.w += R(-6, 6); junk.push(o); } }
function kill(e, A, B, how) {
  const ps = figure(e); e.dead = 1; count++; combo++; comboT = 1.6; hero.br = Math.min(up.breath ? 5 : 3, hero.br + 1);
  for (const p of ps) { const s = A && split(p, A, B); if (s) loosen(s, 0); else loosen([p], how === 'crush' ? R(-200, 200) : (B ? Math.sign(B[0] - A[0]) * 120 : 0)); }
  spark(e.x, e.y - 60, 22, 420, '255,120,70');
}
function hurt() { if (hero.inv > 0 || hero.dash || over) return; lamps--; hero.inv = 1.4; shake = 14; flash = -.5; Snd.tone(150, 40, .5, .6, 'triangle'); Snd.hiss(900, 200, .3, .4); if (lamps <= 0) { over = 2.6; say('The lamp goes out. Next night, new show', 3); } }
function slash(tx, ty, free) {
  if (!free && hero.br <= 0) { Snd.tone(200, 160, .08, .15, 'square'); return; }
  const ox = hero.x, oy = hero.y - 74; let dx = tx - ox, dy = ty - oy; const d = Math.hypot(dx, dy) || 1, L = Math.min(reach(), Math.max(90, d)); dx /= d; dy /= d;
  let ex = cl(ox + dx * L, 30, W - 30), ey = cl(oy + dy * L, 140, G - 74);
  hero.br--; hero.f = dx >= 0 ? 1 : -1; hero.ground = false; hero.dash = { a: [ox, oy], b: [ex, ey], t: 0, d: Math.max(.05, Math.hypot(ex - ox, ey - oy) / 4600), dir: [dx, dy] };
  Snd.hiss(2600, 7000, .16, .5, 2); Snd.tone(900, 2400, .1, .06, 'sawtooth');
}
function doCut(A, B, echo) {
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L]; A = [A[0] - d[0] * 14, A[1] - d[1] * 14]; B = [B[0] + d[0] * 40, B[1] + d[1] * 40];
  slashes.push({ A, B, t: 0, echo }); let n = 0;
  for (const e of foes) { if (e.dead) continue; const ps = figure(e); if (!ps.some(p => hits(p, A, B))) continue;
    if (e.kind === 'shield' && !echo && d[0] * e.f < -.72) { spark(e.x + e.f * 40, e.y - 70, 26, 520, '255,240,200'); Snd.tone(1400, 900, .35, .3, 'triangle'); hero.vx = -d[0] * 420; hero.vy = -360; hero.bounced = 1; shake = 8; continue; }
    kill(e, A, B); n++; }
  if (dragon && !dragon.dead) { let hit = -1; dragon.ps.forEach((p, i) => { if (hit < 0 && i > 0 && hits(p, A, B)) hit = i; });
    if (hit > 0) { dragon.ps.slice(hit).forEach(p => { const s = split(p, A, B); loosen(s || [p], R(-200, 200)); spark(p.x, p.y, 8, 300); }); dragon.n = Math.max(0, hit - 1); n++; combo++; comboT = 1.6; hero.br = Math.min(up.breath ? 5 : 3, hero.br + 1); }
    else if (hits(dragon.ps[0], A, B)) { if (dragon.n <= 3) { dragon.ps.forEach(p => { const s = split(p, A, B); loosen(s || [p], R(-300, 300)); }); spark(dragon.x, dragon.y, 90, 700); dragon.dead = 1; count++; n++; shake = 24; Snd.tone(90, 30, 1.4, .8); } else { spark(dragon.x, dragon.y, 24, 500, '255,240,200'); Snd.tone(1200, 700, .3, .3, 'triangle'); say('Still too much body. Shorten it first', 2); } } }
  for (const a of arrows) if (!a.dead) { const p = piece({ p: [[-34, -1.5], [30, -1.5], [40, 0], [30, 1.5], [-34, 1.5]], l: [], h: [] }, '#ffd070', a.x, a.y, Math.atan2(a.vy, a.vx), 1); const s = split(p, A, B); if (s) { a.dead = 1; loosen(s); n++; } }
  const np = []; for (const o of props) { const s = split(o, A, B); if (!s) { np.push(o); continue; } n++;
    if (!o.fix && !o.dep) { np.push(...s); continue; }
    const an = o.fix || o.at0 || o.art.p[0], sd = Math.sign((s.line[1][0] - s.line[0][0]) * (an[1] - s.line[0][1]) - (s.line[1][1] - s.line[0][1]) * (an[0] - s.line[0][0])) || 1;
    let stay = null; for (const q of s) { if (q.side === sd && !stay) { stay = q; q.vx = q.vy = q.w = 0; q.x = toW(o, q.c)[0]; q.y = toW(o, q.c)[1]; np.push(q); } else { q.vx *= .5; junk.push(q); } }
    for (const c of props) if (c.dep === o) { const z = Math.sign((s.line[1][0] - s.line[0][0]) * (c.at[1] - s.line[0][1]) - (s.line[1][1] - s.line[0][1]) * (c.at[0] - s.line[0][0])) || 1; if (z !== sd || !stay) { c.dep = null; c.free = 1; } else c.dep = stay; } }
  props = []; for (const o of np) if (o.free) { o.free = 0; junk.push({ ...o, w: R(-.3, .3), heavy: o.bell }); } else props.push(o);
  for (const o of junk.slice()) if (o.age > .25 && o.m > 260) { const s = split(o, A, B); if (s) { junk.splice(junk.indexOf(o), 1); s.forEach(q => { q.vy -= 160; junk.push(q); }); } }
  if (n) { stop = Math.min(.11, .05 + n * .015); flash = 1; shake = Math.max(shake, 5 + n * 2); Snd.hiss(5200, 700, .22, .55, .8); Snd.tone(170, 45, .28, .6); for (let i = 0; i < Math.min(4, n); i++) Snd.tone(420 * Math.pow(1.122, combo % 8 + i * 2), 400, .3, .14, 'triangle', i * .05); }
  if (up.echo && !echo) slashes.push({ A, B, t: -.5, pend: 1, echo: 1 });
}
// ---------- update ----------
function step(dt) {
  if (!hero) reset();
  T += dt; flash += (0 - flash) * Math.min(1, dt * 11); shake *= Math.pow(.002, dt); noteT -= dt; if (comboT > 0 && (comboT -= dt) <= 0) combo = 0;
  if (cards) { cards.t += dt; if (mode === 'demo' && cards.t > 1.8) pick(cards.pair[0]); return; }
  if (stop > 0) { stop -= dt; return; }
  if (over > 0) { over -= dt; if (over <= 0) reset(); }
  const aiming = (drag || aim) && !hero.dash; slow += ((aiming ? .07 : 1) - slow) * Math.min(1, dt * 22); const rt = dt; dt *= slow;
  if (mode === 'demo') ai(rt);
  // hero
  const h = hero; h.inv -= dt;
  if (h.dash) { const q = h.dash; q.t += rt; const u = Math.min(1, q.t / q.d); h.x = q.a[0] + (q.b[0] - q.a[0]) * u; h.y = q.a[1] + (q.b[1] - q.a[1]) * u + 74; trail.push({ x: h.x, y: h.y, f: h.f, t: 0 });
    if (u >= 1) { h.dash = null; h.bounced = 0; h.vx = q.dir[0] * 260; h.vy = Math.min(120, q.dir[1] * 260) - 120; h.inv = .22; doCut(q.a, q.b); } }
  else { const k = (keys.d ? 1 : 0) - (keys.a ? 1 : 0); if (k) h.f = k; const tv = k * 340; h.vx += (tv - h.vx) * Math.min(1, dt * (h.ground ? 14 : 3)); if (h.ground && keys.w) { h.vy = -760; h.ground = false; Snd.hiss(700, 300, .1, .15); }
    h.vy += 1900 * dt; h.x = cl(h.x + h.vx * dt, 30, W - 30); h.y += h.vy * dt; if (h.y >= G) { if (!h.ground && h.vy > 300) spark(h.x, G, 6, 120, '255,220,160'); h.y = G; h.vy = 0; h.ground = true; h.br = up.breath ? 5 : 3; } }
  h.ph += dt * Math.abs(h.vx) * .045; walkPose(h, h.ground ? h.vx : 0);
  if (h.dash) { h.lean = .9; h.lf = [-1.1, -.4]; h.lb = [.9, 1.5]; h.af = [-2.1, -1.9]; h.ab = [1.1, 1.4]; }
  else if (!h.ground) { h.lean = .15; h.lf = [-.8, .5]; h.lb = [.3, 1.2]; h.af = [-1.9, -2.3]; h.ab = [.9, .5]; }
  else { h.lean = Math.abs(h.vx) * .0009; h.af = aiming ? [.9, -.2] : [.5 + Math.sin(T * 2) * .04, -.3]; h.ab = [-.3 + Math.sin(h.ph) * .5 * Math.min(1, Math.abs(h.vx) / 120), -.7]; }
  // foes
  for (const s of spawn) { s.t -= dt; if (s.t <= 0) { foe(s.k); s.x = 1; } } spawn = spawn.filter(s => !s.x);
  for (const e of foes) { const dx = h.x - e.x, ad = Math.abs(dx); e.t += dt; e.lean = .05; let v = 0;
    if (e.st === 'walk') { e.f = Math.sign(dx) || 1; if (ad > e.want || e.x < 40 || e.x > W - 40) v = e.f * e.spd; else if (e.t > .5) { e.st = 'wind'; e.t = 0; } }
    else if (e.st === 'wind') { const d = e.kind === 'archer' ? .85 : .6; if (e.t > d) { e.st = 'hit'; e.t = 0; if (e.kind === 'archer') { const sy = e.y - 130, a = Math.atan2(h.y - 60 - sy, dx); arrows.push({ x: e.x + e.f * 30, y: sy, vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, t: 0 }); Snd.hiss(1500, 4000, .12, .2, 3); } else { Snd.hiss(1200, 2600, .1, .15, 2); } } }
    else if (e.st === 'hit') { if (e.kind !== 'archer' && e.t < .14 && dx * e.f > 0 && ad < (e.kind === 'spear' ? 185 : 95) && Math.abs(h.y - e.y) < 90) hurt(); if (e.t > .5) { e.st = 'walk'; e.t = 0; } }
    e.x += v * dt; e.ph += Math.abs(v) * dt * .035; walkPose(e, v); const u = e.st === 'wind' ? Math.min(1, e.t / .5) : e.st === 'hit' ? -Math.max(0, 1 - e.t * 3) * 1.6 : 0;
    if (e.kind === 'spear') { e.thr = -u * 34; e.wa = -.12 * (1 - Math.abs(u)); e.af = [-.7 + u * .7, -1.5]; e.ab = [-1.1 + u * .4, -1.4]; e.lean = -u * .16; }
    else if (e.kind === 'archer') { e.ab = [-1.57, -1.57]; e.af = [-1.57 + Math.max(0, u) * 1.1, -1.57 - Math.max(0, u) * .1]; e.pull = Math.max(0, u); }
    else { e.af = [-1, -1.6]; e.ab = [.4, -.8]; if (e.st === 'hit') e.lean = .3; } }
  foes = foes.filter(e => !e.dead);
  if (dragon) { const D = dragon; if (!D.dead) { D.t += dt; const tx = 640 + Math.sin(D.t * .72) * 560, ty = 300 + Math.sin(D.t * 1.45) * 210 + Math.min(0, 0), ax = tx - D.x, ay = ty - D.y, L = Math.hypot(ax, ay) || 1, sp = Math.min(430, L * 4); D.x += ax / L * sp * dt; D.y += ay / L * sp * dt; D.a = Math.atan2(ay, ax); D.hist.unshift([D.x, D.y]); if (D.hist.length > 900) D.hist.pop();
      D.ps = []; let acc = 0, i = 1, last = D.hist[0], need = 56; const fa = Math.abs(D.a) > Math.PI / 2 ? -1 : 1; D.ps.push(piece(P.dhead, '#ff4a2a', D.x, D.y, fa > 0 ? D.a : -(D.a - Math.PI), fa)); for (const p of D.hist) { const q = Math.hypot(p[0] - last[0], p[1] - last[1]); acc += q; if (acc >= need && i <= D.n) { const a = Math.atan2(last[1] - p[1], last[0] - p[0]), f = Math.abs(a) > Math.PI / 2 ? -1 : 1; D.ps.push(piece(P.seg, i % 2 ? '#ff9a2a' : '#36b89a', p[0], p[1], f > 0 ? a : -(a - Math.PI), f)); i++; need += 50; } last = p; }
      if (Math.hypot(D.x - h.x, D.y - h.y + 60) < 62) hurt(); } }
  for (const a of arrows) { a.t += dt; a.x += a.vx * dt; a.y += a.vy * dt; if (Math.hypot(a.x - h.x, a.y - h.y + 80) < 36) { a.dead = 1; hurt(); } if (a.y > G) { a.y = G; a.vx = a.vy = 0; if (a.t > 2) a.dead = 1; } if (a.x < -80 || a.x > W + 80) a.dead = 1; } arrows = arrows.filter(a => !a.dead);
  // falling pieces
  for (const o of junk) { o.age += dt; o.heat = Math.max(0, (o.heat || 0) - dt * 1.6); o.vy += 1500 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt;
    let low = -1e9, lp; for (const p of o.pts) { const q = toW(o, p); if (q[1] > low) { low = q[1]; lp = q; } }
    if (low > G + 4) { o.y -= low - G - 4; const rx = lp[0] - o.x, ry = lp[1] - o.y, I = o.m * .35 + 60, vy = o.vy + o.w * rx, vx = o.vx - o.w * ry; if (vy > 0) { const j = vy * 1.25 / (1 + rx * rx / I), jx = cl(-vx / (1 + ry * ry / I), -j * .5, j * .5); if (vy > 380 && o.m > 3500) { shake = Math.max(shake, 9); Snd.tone(o.art === P.bell ? 330 : 120, o.art === P.bell ? 320 : 50, o.art === P.bell ? 1.6 : .2, .35, 'triangle'); spark(o.x, G, 14, 260, '255,220,160'); } o.vy -= j; o.w -= rx * j / I; o.vx += jx; o.w += -ry * jx / I; } o.vx *= Math.pow(.02, dt); o.w = cl(o.w * Math.pow(.05, dt), -12, 12); }
    if ((o.m > 1400 && o.vy > 260) || (up.shard && o.age < .8 && Math.hypot(o.vx, o.vy) > 150 && o.m > 60)) for (const e of foes) if (!e.dead && Math.abs(e.x - o.x) < (o.m > 1400 ? 52 : 26) && o.y > e.y - 175 && o.y < e.y) { kill(e, null, null, 'crush'); shake = 10; } }
  foes = foes.filter(e => !e.dead);
  if (up.shard) for (const o of junk) if (!o.sh && o.age < .05) { o.sh = 1; o.vx *= 3.4; o.vy *= 1.8; }
  junk = junk.filter(o => o.age < 5); if (junk.length > 130) junk.splice(0, junk.length - 130);
  for (const s of slashes) { s.t += dt; if (s.pend && s.t >= 0) { s.pend = 0; s.go = 1; } } for (const s of slashes.slice()) if (s.go) { s.t = 9; s.go = 0; doCut(s.A, s.B, true); Snd.hiss(3000, 6000, .12, .25, 2); } slashes = slashes.filter(s => s.t < .35);
  for (const p of fx) { p.t += dt; p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } fx = fx.filter(p => p.t < p.l); for (const t of trail) t.t += rt; trail = trail.filter(t => t.t < .22);
  // scarf
  const rb = h.rib; figure(h); rb[0].x = h.neck[0] - h.f * 4; rb[0].y = h.neck[1] + 6; for (let i = 1; i < rb.length; i++) { const p = rb[i], vx = (p.x - p.px) * .94, vy = (p.y - p.py) * .94; p.px = p.x; p.py = p.y; p.x += vx - h.f * 14 * dt; p.y += vy + 260 * dt * dt * 4 + Math.sin(T * 7 + i) * 14 * dt; } for (let k = 0; k < 4; k++) for (let i = 1; i < rb.length; i++) { const a = rb[i - 1], b = rb[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, q = (d - 9) / d; if (i === 1) { b.x -= dx * q; b.y -= dy * q; } else { a.x += dx * q * .4; a.y += dy * q * .4; b.x -= dx * q * .6; b.y -= dy * q * .6; } }
  if (!foes.length && !spawn.length && (!dragon || dragon.dead) && !over) { timerNext += dt; if (timerNext > 1.3) { dragon = null; const left = CARDS.filter(c => !up[c.id]).sort(() => Math.random() - .5); wave++; if (left.length > 1) cards = { t: 0, pair: left.slice(0, 2) }; else { next(); } if (mode === 'demo' && cards) cards.pair.sort(a => a.id === 'echo' ? -1 : 0); } }
}
function pick(c) { up[c.id] = 1; hero.br = up.breath ? 5 : 3; cards = null; lamps = Math.min(4, lamps + 1); Snd.tone(330, 660, .3, .3, 'triangle'); next(); }
function ai(dt) { // the demo player
  aiT -= dt; const h = hero; if (over || h.dash) return; if (aim) { aim.t += dt; const t = aim.t / .42; aim.x = aim.sx + (aim.tx - aim.sx) * Math.min(1, t * 1.5); aim.y = aim.sy + (aim.ty - aim.sy) * Math.min(1, t * 1.5); if (t >= 1) { const a = aim; aim = null; slash(a.tx, a.ty); aiT = R(.12, .4); } return; }
  if (aiT > 0 || h.br <= 0) return; let tx, ty; const far = (x, y, d) => { const dx = x - h.x, dy = y - h.y + 74, L = Math.hypot(dx, dy) || 1; tx = x + dx / L * d; ty = y + dy / L * d; };
  const es = foes.filter(e => e.x > 190 && e.x < W - 190); if (!es.length && !dragon && h.ground && Math.abs(h.x - 640) > 120) { h.vx = Math.sign(640 - h.x) * 330; h.f = Math.sign(h.vx); } const bell = props.find(o => o.bell && es.some(e => Math.abs(e.x - o.x) < 70 && Math.abs(h.x - o.x) < 360)); const ar = arrows.find(a => Math.hypot(a.x - h.x, a.y - h.y) < 330 && a.vx);
  if (dragon && !dragon.dead && dragon.ps) { const i = dragon.n <= 3 ? 0 : Math.min(dragon.ps.length - 1, dragon.n > 7 ? 7 : 3), p = dragon.ps[i]; if (!p || Math.hypot(p.x - h.x, p.y - h.y + 74) > 370) { if (h.ground) h.vx += Math.sign(640 - h.x) * 30; return; } far(p.x, p.y, 110); }
  else if (bell && h.ground) { const r = bell.dep; if (!r) return; const y = 95; tx = r.x + Math.sign(r.x - h.x) * 60; ty = y; if (Math.hypot(tx - h.x, ty - h.y + 74) > 420) { tx = (h.x + r.x) / 2; ty = 260; } }
  else if (ar) far(ar.x, ar.y, 120);
  else { es.sort((a, b) => Math.abs(a.x - h.x) - Math.abs(b.x - h.x)); const e = es[0]; if (!e) return; if (Math.abs(e.x - h.x) > 420) { h.vx = Math.sign(e.x - h.x) * 330; h.f = Math.sign(h.vx); return; } if (e.kind === 'shield' && (h.x - e.x) * e.f > 0 && h.y > e.y - 110) { tx = e.x - e.f * 10; ty = e.y - 300; } else far(e.x, e.y - R(45, 85), 130); }
  aim = { sx: h.x, sy: h.y - 74, tx, ty, x: h.x, y: h.y, t: 0 };
}
// ---------- backdrop, painted once ----------
let back, front;
function scenery() {
  back = document.createElement('canvas'); back.width = W * 1.5; back.height = H * 1.5; const g = back.getContext('2d'); g.scale(1.5, 1.5);
  let gr = g.createRadialGradient(640, 330, 30, 640, 360, 800); gr.addColorStop(0, '#fff3c0'); gr.addColorStop(.22, '#ffd473'); gr.addColorStop(.5, '#f78a35'); gr.addColorStop(.78, '#b8303a'); gr.addColorStop(1, '#4a1030'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  let seed = 7; const r = (a, b) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
  const poly = (pts, col, w = 2) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fill(); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(120,30,40,.35)'; g.lineWidth = w; g.stroke(); };
  const dot = (x, y, s, a = .8) => { g.fillStyle = `rgba(255,236,170,${a})`; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); };
  g.strokeStyle = 'rgba(200,60,30,.35)'; g.lineWidth = 2; for (const q of [150, 168, 200]) { g.beginPath(); g.arc(640, 300, q, 0, TAU); g.stroke(); } for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.moveTo(640 + Math.cos(a) * 172, 300 + Math.sin(a) * 172); g.lineTo(640 + Math.cos(a) * 196, 300 + Math.sin(a) * 196); g.stroke(); }
  const cloud = (x, y, s, col) => { g.beginPath(); for (const [a, b, q] of [[-60, 0, 26], [-24, -14, 34], [18, -8, 30], [56, 2, 24]]) { g.moveTo(x + (a + q) * s, y + b * s); g.arc(x + a * s, y + b * s, q * s, 0, TAU); } g.rect(x - 62 * s, y + 4 * s, 120 * s, 22 * s); g.globalCompositeOperation = 'multiply'; g.fillStyle = col; g.fill('nonzero'); g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(160,40,40,.35)'; g.lineWidth = 2; for (const [a, b, q] of [[-60, 0, 26], [-24, -14, 34], [18, -8, 30], [56, 2, 24]]) for (let k = 1; k < 4; k++) { g.beginPath(); g.arc(x + a * s, y + b * s, q * s * k / 4, Math.PI * .9, Math.PI * 2.1); g.stroke(); } };
  cloud(250, 150, 1.3, '#ffe0c4'); cloud(1010, 110, 1.5, '#ffdcc0'); cloud(1190, 250, .9, '#ffd4b8'); cloud(90, 300, 1, '#ffd4b8');
  for (const [base, amp, col, n] of [[520, 190, '#ffd2b4', 9], [570, 130, '#f7ad94', 12]]) { const p = [[-10, H]]; for (let i = 0; i <= n; i++) { p.push([i / n * W, base - (i % 2 ? r(.5, 1) : r(0, .35)) * amp]); } p.push([W + 10, H]); poly(p, col); for (let i = 1; i < p.length - 1; i++) for (let k = 1; k < 5; k++) dot(p[i][0], p[i][1] + k * 20, 3 - k * .4, .35); }
  const tower = (x, y, s, n) => { for (let i = 0; i < n; i++) { const w = (70 - i * 9) * s, yy = y - i * 54 * s; poly([[x - w * .6, yy], [x - w * .55, yy - 40 * s], [x + w * .55, yy - 40 * s], [x + w * .6, yy]], '#f6b592'); poly([[x - w * 1.15, yy - 32 * s], [x - w * .5, yy - 54 * s], [x + w * .5, yy - 54 * s], [x + w * 1.15, yy - 32 * s], [x + w * .9, yy - 38 * s], [x - w * .9, yy - 38 * s]], '#d98a80'); for (let k = -1; k < 2; k++) { g.fillStyle = 'rgba(255,240,180,.7)'; g.fillRect(x + k * w * .33 - 4 * s, yy - 26 * s, 8 * s, 16 * s); } } };
  tower(380, 600, 1.15, 5); tower(930, 600, .9, 4); tower(1000, 600, .7, 3);
  front = document.createElement('canvas'); front.width = W * 1.5; front.height = H * 1.5; const f = front.getContext('2d'); f.scale(1.5, 1.5);
  f.fillStyle = '#170510'; f.fillRect(0, G + 4, W, H - G); f.fillStyle = '#d9683a'; for (let x = 10; x < W; x += 40) { f.beginPath(); f.arc(x, G + 38, 7, 0, TAU); f.fill(); f.beginPath(); f.moveTo(x + 20, G + 22); f.lineTo(x + 29, G + 38); f.lineTo(x + 20, G + 54); f.lineTo(x + 11, G + 38); f.fill(); } f.fillRect(0, G + 12, W, 2); f.fillRect(0, G + 64, W, 2);
  f.fillStyle = '#170510'; for (let x = 0; x < W; x += 9) { const t = 6 + Math.abs(Math.sin(x * .07) * 14 + Math.sin(x * .31) * 8); f.beginPath(); f.moveTo(x - 4, G + 6); f.quadraticCurveTo(x, G - t * .5, x + Math.sin(x) * 8, G - t); f.lineTo(x + 5, G + 6); f.fill(); }
  const cu = (s) => { f.save(); if (s) { f.translate(W, 0); f.scale(-1, 1); } f.fillStyle = '#2a0716'; f.beginPath(); f.moveTo(0, 0); f.lineTo(170, 0); f.quadraticCurveTo(120, 190, 26, 270); f.quadraticCurveTo(44, 420, 20, G + 10); f.lineTo(0, G + 10); f.fill(); f.strokeStyle = '#7a1c30'; f.lineWidth = 3; for (let i = 1; i < 6; i++) { f.beginPath(); f.moveTo(i * 28, 0); f.quadraticCurveTo(i * 20, 180, i * 4, 264); f.stroke(); } f.fillStyle = '#e8a040'; f.fillRect(0, 262, 38, 9); f.restore(); }; cu(0); cu(1);
  f.fillStyle = '#2a0716'; f.beginPath(); f.moveTo(0, 0); for (let i = 0; i <= 8; i++) { f.lineTo(i * 160, 16); if (i < 8) f.quadraticCurveTo(i * 160 + 80, 62, (i + 1) * 160, 16); } f.lineTo(W, 0); f.fill();
  const v = f.createRadialGradient(640, 340, 380, 640, 360, 800); v.addColorStop(0, 'rgba(30,4,20,0)'); v.addColorStop(1, 'rgba(20,2,16,.62)'); f.fillStyle = v; f.fillRect(0, 0, W, H);
  f.globalAlpha = .05; f.fillStyle = '#000'; for (let x = 0; x < W; x += 3) f.fillRect(x, 0, 1, H); for (let y = 0; y < H; y += 3) f.fillRect(0, y, W, 1);
}
const FNT = 'Rakkas, Georgia, serif';
function draw(g) {
  if (!back) scenery(); if (!hero) return; g.save(); if (shake > .4) g.translate(R(-shake, shake) * .5, R(-shake, shake) * .5);
  g.drawImage(back, 0, 0, W, H); const fl = .03 + Math.sin(T * 9) * .012 + Math.sin(T * 23) * .01; g.fillStyle = `rgba(90,10,30,${Math.max(0, fl)})`; g.fillRect(0, 0, W, H);
  if (flash > .02) { g.fillStyle = `rgba(255,248,220,${flash * .85})`; g.fillRect(0, 0, W, H); } if (flash < -.02 || lamps < 2) { g.fillStyle = `rgba(60,0,20,${Math.max(-flash, lamps < 2 ? .25 : 0)})`; g.fillRect(0, 0, W, H); }
  if (slow < .6) { g.fillStyle = `rgba(40,0,50,${(1 - slow) * .28})`; g.fillRect(0, 0, W, H); }
  const rod = (x, y) => { g.strokeStyle = 'rgba(40,8,20,.5)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (x - 640) * .06, H); g.stroke(); };
  for (const o of props) paint(g, o); for (const o of junk) paint(g, o, cl((5 - o.age) * 1.5, 0, 1));
  for (const e of foes) { rod(e.x, e.y - 60); for (const p of figure(e)) paint(g, p); if (e.kind === 'archer') { g.strokeStyle = '#fff0c0'; g.lineWidth = 1.6; const bx = e.x + e.f * 63, by = e.y - 130, hx = bx - e.f * (4 + e.pull * 30); g.beginPath(); g.moveTo(bx - e.f * 2, by - 60); g.lineTo(hx, by); g.lineTo(bx - e.f * 2, by + 60); g.stroke(); } if (e.st === 'wind') { const u = Math.min(1, e.t / .6), x = e.x + e.f * (e.kind === 'spear' ? 112 : 63), y = e.y - 130 + (e.kind === 'spear' ? 26 : 0); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,240,190,${.7 * u})`; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? 4 : 22 * u; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); g.restore(); } }
  if (dragon && !dragon.dead && dragon.ps) for (let i = dragon.ps.length - 1; i >= 0; i--) { if (i % 3 === 0) rod(dragon.ps[i].x, dragon.ps[i].y); paint(g, dragon.ps[i]); }
  for (const a of arrows) { g.save(); g.translate(a.x, a.y); g.rotate(Math.atan2(a.vy, a.vx || .01)); g.fillStyle = '#2a0818'; g.fillRect(-34, -1.7, 66, 3.4); g.beginPath(); g.moveTo(42, 0); g.lineTo(28, -6); g.lineTo(28, 6); g.fill(); g.fillStyle = '#c03030'; g.fillRect(-36, -4, 12, 8); g.restore(); }
  // hero
  const h = hero; if (!(h.inv > .3 && Math.sin(T * 40) > 0)) { rod(h.x, h.y - 60); const rb = h.rib; g.lineCap = 'round'; for (let i = 1; i < rb.length; i++) { g.strokeStyle = i % 4 === 3 ? '#ffd070' : '#e81e3c'; g.lineWidth = 11 - i * .35; g.beginPath(); g.moveTo(rb[i - 1].x, rb[i - 1].y); g.lineTo(rb[i].x, rb[i].y); g.stroke(); }
    for (const p of figure(h)) paint(g, p); const a = h.dash ? Math.atan2(h.dash.dir[1], h.dash.dir[0]) : h.ground ? (h.f > 0 ? .5 : Math.PI - .5) : (h.f > 0 ? -.8 : Math.PI + .8); g.strokeStyle = '#2a0818'; g.lineWidth = 6; const [x, y] = h.hand; g.beginPath(); g.moveTo(x - Math.cos(a) * 16, y - Math.sin(a) * 16); g.lineTo(x + Math.cos(a) * 82, y + Math.sin(a) * 82); g.stroke(); g.strokeStyle = '#fffbe8'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 80, y + Math.sin(a) * 80); g.stroke(); }
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const s of slashes) { if (s.t < 0) { g.strokeStyle = 'rgba(255,60,90,.4)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(...s.A); g.lineTo(...s.B); g.stroke(); g.setLineDash([]); continue; } const u = 1 - s.t / .35, dx = s.B[0] - s.A[0], dy = s.B[1] - s.A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, w = 11 * u * u; g.fillStyle = s.echo ? `rgba(255,90,120,${u})` : `rgba(255,250,220,${u})`; g.beginPath(); g.moveTo(...s.A); g.lineTo(s.A[0] + dx * .6 + nx * w, s.A[1] + dy * .6 + ny * w); g.lineTo(...s.B); g.lineTo(s.A[0] + dx * .6 - nx * w, s.A[1] + dy * .6 - ny * w); g.fill(); }
  for (const p of fx) { const u = 1 - p.t / p.l; g.strokeStyle = `rgba(${p.c},${u})`; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .03, p.y - p.vy * .03); g.stroke(); } g.restore();
  const m = drag ? { x: h.x + (drag.x - drag.sx) * drag.k + (drag.abs ? drag.sx - h.x : 0), y: h.y - 74 + (drag.y - drag.sy) * drag.k + (drag.abs ? drag.sy - h.y + 74 : 0) } : aim;
  if (m && !h.dash) { let dx = m.x - h.x, dy = m.y - h.y + 74, d = Math.hypot(dx, dy) || 1, L = Math.min(reach(), Math.max(90, d)); dx /= d; dy /= d; const x0 = h.x, y0 = h.y - 74; g.strokeStyle = h.br > 0 ? '#fffbe0' : '#ff5050'; g.lineWidth = 2.5; g.setLineDash([12, 7]); g.lineDashOffset = -T * 60; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + dx * L, y0 + dy * L); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(x0 + dx * L, y0 + dy * L, 9, 0, TAU); g.stroke(); }
  g.drawImage(front, 0, 0, W, H);
  // interface
  for (let i = 0; i < 4; i++) { const x = 560 + i * 54, y = 50, on = i < lamps; g.fillStyle = on ? '#ffcf60' : '#4a1424'; g.strokeStyle = '#1c0610'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 15, 19, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#1c0610'; g.fillRect(x - 9, y - 23, 18, 5); g.fillRect(x - 9, y + 17, 18, 5); if (on) { g.fillStyle = 'rgba(255,240,180,.8)'; g.beginPath(); g.ellipse(x, y + 3, 5, 9, 0, 0, TAU); g.fill(); } }
  for (let i = 0; i < (up.breath ? 5 : 3); i++) { g.fillStyle = i < h.br ? '#fff6d0' : 'rgba(30,5,20,.6)'; g.beginPath(); const x = h.x - (up.breath ? 28 : 14) + i * 14, y = h.y - 200; g.moveTo(x, y - 6); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.lineTo(x - 5, y); g.fill(); }
  g.textAlign = 'center'; if (combo > 1) { g.font = '54px ' + FNT; g.lineWidth = 8; g.strokeStyle = '#1c0610'; g.fillStyle = '#ffe08a'; const s = combo + ' in one breath'; g.strokeText(s, 640, 285); g.fillText(s, 640, 285); }
  if (noteT > 0) { g.globalAlpha = Math.min(1, noteT * 2); g.font = '30px ' + FNT; g.lineWidth = 7; g.strokeStyle = '#1c0610'; g.fillStyle = '#fff0c8'; g.strokeText(note, 640, 692); g.fillText(note, 640, 692); g.globalAlpha = 1; }
  if (cards) { g.fillStyle = 'rgba(24,3,18,.72)'; g.fillRect(0, 0, W, H); g.fillStyle = '#ffe9b8'; g.font = '46px ' + FNT; g.fillText('Learn one technique', 640, 150); cards.pair.forEach((c, i) => { const x = 370 + i * 290, y = 200; g.fillStyle = i === cards.hov ? '#ffdf90' : '#f3b75c'; g.strokeStyle = '#1c0610'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 20); g.quadraticCurveTo(x + 125, y - 20, x + 250, y + 20); g.lineTo(x + 250, y + 300); g.quadraticCurveTo(x + 125, y + 330, x, y + 300); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#8f1d33'; g.font = '40px ' + FNT; g.fillText(c.n, x + 125, y + 90); g.fillStyle = '#2a0818'; g.font = '19px Karla, sans-serif'; let l = '', yy = y + 150; for (const w of c.d.split(' ')) { if (g.measureText(l + w).width > 200) { g.fillText(l, x + 125, yy); yy += 26; l = ''; } l += w + ' '; } g.fillText(l, x + 125, yy); }); }
  g.restore();
}
// ---------- input ----------
const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
const cardAt = (x, y) => cards && y > 200 && y < 510 ? [0, 1].find(i => x > 370 + i * 290 && x < 620 + i * 290) : undefined;
cv.addEventListener('pointerdown', e => { if (mode === 'demo') return; e.preventDefault(); const [x, y] = pos(e); if (cards) { const i = cardAt(x, y); if (i !== undefined && cards.pair[i]) pick(cards.pair[i]); return; } try { cv.setPointerCapture(e.pointerId); } catch (_) { } const abs = e.pointerType === 'mouse'; drag = { sx: x, sy: y, x, y, abs, k: abs ? 1 : 2.2 }; });
cv.addEventListener('pointermove', e => { const [x, y] = pos(e); if (cards) cards.hov = cardAt(x, y); if (drag) { drag.x = x; drag.y = y; } });
const upp = () => { if (!drag) return; const d = drag; drag = null; if (hero.dash) return; if (d.abs) slash(d.x, d.y); else if (Math.hypot(d.x - d.sx, d.y - d.sy) > 12) slash(hero.x + (d.x - d.sx) * d.k, hero.y - 74 + (d.y - d.sy) * d.k); };
cv.addEventListener('pointerup', upp); cv.addEventListener('pointercancel', () => drag = null);
const KM = { KeyA: 'a', ArrowLeft: 'a', KeyD: 'd', ArrowRight: 'd', KeyW: 'w', Space: 'w', ArrowUp: 'w' };
addEventListener('keydown', e => { if (mode === 'play' && window.active === 'cut' && KM[e.code]) { keys[KM[e.code]] = 1; e.preventDefault(); } }); addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; });
window.Cut = { play() { mode = 'play'; window.active = 'cut'; Snd.start(); reset(); }, demo() { mode = 'demo'; keys = {}; reset(); }, get s() { return { wave, count, lamps, mode, junk: junk.length, up, foes: foes.length }; }, step, draw };
reset(); runner(cv, W, H, step, draw);
}
