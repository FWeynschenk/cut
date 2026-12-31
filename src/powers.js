// Eight more kinds of glass, and the things you do that bring them to light.
import { TAU, R, cl, lerp, mat, facet } from './geom.js';
import { TOP, BOTTOM, light } from './lamp.js';
import { band as ribbon, streak, lampAt, contour, drawPanes } from './gfx.js';
import { GLASS, level } from './glass.js';
import { figure } from './bugs.js';
import { play } from './sound.js';
import { discover } from './house.js';
import { S, RAD, DARK, BREATH, later, say, kill, score, spray, distTo, frag, land, nova, edge, put } from './fight.js';

const has = k => level(S.H, k), live = () => (S.mode === 'play' || S.mode === 'boss') && !S.over;
export const P = { image: null, trails: [], rings: [], beams: [], pearls: [], ringT: 0, ready: 0, n: {} };
const count = k => { P.n[k] = (P.n[k] || 0) + 1; };
export const clearPowers = () => Object.assign(P, { image: null, trails: [], rings: [], beams: [], ringT: 0, ready: 0 });

// ---- finding them ----
export function deed(k) {
  if (!discover(k)) return; S.fresh.push(k); S.got.push(k); count('found ' + k); later(.5, () => { say(`New glass found: ${GLASS[k].name}`, 3.4); play('take'); });
}

// ---- jade: hold your aim, and the cut gets wide ----
export const WIDE = 74;
export const charged = () => { const lv = has('jade'); return lv > 0 && S.H.aimT > (lv > 1 ? .22 : .42); };

// ---- moonstone: an image of you stays behind, and they go for it ----
export function leaveImage() {
  const lv = has('moonstone'), H = S.H; if (!lv || !live()) return; P.image = { t: 0, d: 1.5 * lv, hero: { ...H, vx: 0, vy: 0, dash: null, inv: 0, lead: 0, aimK: 0, image: 1, wings: [...H.wings], tail: H.tail.map(q => [...q]) } }; count('images');
}
export function popImage() {
  const I = P.image; if (!I) return; P.image = null; const { x, y } = I.hero; spray(x, y, 30, GLASS.moonstone.light, 620); light.flash(x, y, 180, .7); play('shards'); count('images hit'); if (has('sunstone')) later(.03, () => live() && ring(x, y, 230, 'sunstone'));
}
// Who is far enough from you believes the image. While that one acts, the image stands in for you.
export function fooled(e, act) {
  const I = P.image, H = S.H; if (!I || Math.hypot(e.x - H.x, e.y - H.y) < 150) { act(); return; } S.H = I.hero; try { act(); } finally { S.H = H; }
}

// ---- after every stroke of your own ----
const cross = (a, b, c, d) => { const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1], q = rx * sy - ry * sx; if (Math.abs(q) < 1) return null; const u = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / q, v = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / q; return u > .06 && u < 1 && v > .06 && v < .97 ? [a[0] + rx * u, a[1] + ry * u] : null; };
function star(x, y, r) {
  count('stars'); play('freeze'); S.shake(5); spray(x, y, 20, GLASS.citrine.light, 520); light.flash(x, y, r * 1.3, .8); const a = R(0, TAU); for (let i = 0; i < 3; i++) { const c = Math.cos(a + i * TAU / 6) * r, n = Math.sin(a + i * TAU / 6) * r; land([x - c, y - n], [x + c, y + n], 'citrine'); }
}
export function stroke(A, E, d, dead, wide) {
  if (dead.length >= 3) deed('zircon'); if (dead.length >= 4) deed('jade'); if (!live()) return; const H = S.H;
  if (wide) count('wide');
  const zi = has('zircon'); if (zi) { const r = zi > 1 ? 290 : 190, B = [E[0] - d[0] * 30, E[1] - d[1] * 30], a = [B[0] - d[1] * r, B[1] + d[0] * r], b = [B[0] + d[1] * r, B[1] - d[0] * r]; later(.09, () => { if (live()) { count('crosses'); play('dash'); land(a, b, 'zircon'); } }); }
  const ci = has('citrine'); if (ci) { const r = ci > 1 ? 210 : 140; let c = zi ? [E[0] - d[0] * 30, E[1] - d[1] * 30] : null; for (const q of P.trails) c ??= cross(A, E, q.A, q.E); P.trails.push({ A, E, t: 0 }); if (P.trails.length > 5) P.trails.shift(); if (c) later(zi ? .2 : .06, () => live() && star(...c, r)); }
  const to = has('topaz'); if (to) dead.filter(e => e.bright).slice(0, 2).forEach((e, i) => later(.08 + i * .07, () => { if (!live()) return; count('beams'); play('swoop'); S.shake(4); if (has('amber')) for (let y = TOP + 40; y < BOTTOM; y += 110) light.add(e.x, y, 120); P.beams.push({ A: [e.x, TOP - 30], B: [e.x, BOTTOM + 30], t: 0 }); land([e.x, TOP], [e.x, BOTTOM - 46], 'topaz'); if (to > 1) P.beams.push({ A: [e.x - 440, e.y], B: [e.x + 440, e.y], t: 0 }), land([e.x - 400, e.y], [e.x + 354, e.y], 'topaz'); }));
}
// Topaz asks whether the glass was lit before the cut itself lights it.
export const sees = e => { if (has('topaz')) e.bright = light.around(e.x, e.y, 90) > .42; };

// ---- garnet: a ring for every few in a row ----
export function ring(x, y, r, k) { P.rings.push({ x, y, r, k, t: 0 }); play('burst'); S.shake(7); light.flash(x, y, r, .7); nova(x, y, r); if (k === 'garnet' && has('ruby')) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + R(-.1, .1); frag(x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, a, 900, 'ruby', { gen: 2, through: has('ruby') > 1 }); } }
export function chained(n) {
  if (S.chain >= 20) deed('garnet'); const lv = has('garnet'), k = lv > 1 ? 3 : 5; if (!lv || !live() || P.ringT > 0 || Math.floor(S.chain / k) === Math.floor((S.chain - n) / k)) return; P.ringT = .5; count('rings'); later(.1, () => live() && ring(S.H.x, S.H.y, 235, 'garnet'));
}

// ---- time passes ----
const orbit = i => { const n = P.pearls.length, a = S.t * 2.5 + i / n * TAU; return [S.H.x + Math.cos(a) * 112, S.H.y + Math.sin(a) * 112]; };
function graze(o, near, dt, going) {
  if (!going) { if (o.near) o.near = 0; return; } if (!o.near) { if (near && !S.H.dash && S.H.inv < .1) o.near = .001; return; } if (o.near >= 9) return; o.near += dt; if (S.H.inv > .5) { o.near = 9; return; } if (o.near < .15) return; o.near = 9;
  const H = S.H, lv = has('aquamarine'); H.breath = lv > 1 ? BREATH : Math.min(BREATH, H.breath + 1); count('near misses'); play('take'); P.rings.push({ x: H.x, y: H.y, r: 134, k: 'aquamarine', t: 0 }); spray(H.x, H.y, 12, GLASS.aquamarine.light, 320); if (has('onyx') && !(S.still > 0)) { S.still = .6 * has('onyx'); play('still'); }
}
export function powersStep(dt) {
  const H = S.H; P.ringT -= dt; for (const r of P.rings) r.t += dt; P.rings = P.rings.filter(r => r.t < .45); for (const b of P.beams) b.t += dt; P.beams = P.beams.filter(b => b.t < .5); const ci = has('citrine'); for (const q of P.trails) q.t += dt; P.trails = P.trails.filter(q => q.t < (ci > 1 ? 2.8 : 1.8));
  if (P.image && ((P.image.t += dt) > P.image.d || !live())) P.image = null;
  const ready = S.aim && !H.dash && charged() ? 1 : 0; if (ready && !P.ready) { play('freeze'); spray(H.x, H.y, 14, GLASS.jade.light, 300); } P.ready = ready;
  const want = H.gone ? 0 : has('pearl') * 2; while (P.pearls.length < want) P.pearls.push({ cd: 0 }); P.pearls.length = want;
  if (!live() || H.gone) return;
  if (has('aquamarine')) { for (const e of S.foes) graze(e, Math.hypot(e.x - H.x, e.y - H.y) < RAD[e.k] + 74, dt, e.st === 'hit'); for (const s of S.shots) graze(s, Math.hypot(s.x - H.x, s.y - H.y) < 84, dt, true); }
  P.pearls.forEach((p, i) => {
    if ((p.cd -= dt) > 0 || S.mode === 'choose') return; const [x, y] = orbit(i), e = S.foes.find(o => !o.dead && o.st !== 'wake' && o.st !== 'falling' && Math.hypot(o.x - x, o.y - y) < RAD[o.k] * .75 + 14);
    if (e) { const q = Math.hypot(e.x - x, e.y - y) || 1, d = [(e.x - x) / q, (e.y - y) / q]; p.cd = 5.5; count('pearl cuts'); spray(x, y, 14, GLASS.pearl.light, 460, d); if (kill(e, [e.x - d[0] * 60, e.y - d[1] * 60], [e.x + d[0] * 60, e.y + d[1] * 60], d, 1)) score(1, .34); S.foes = S.foes.filter(o => !o.dead); return; }
    const s = S.shots.find(o => !o.dead && Math.hypot(o.x - x, o.y - y) < 30); if (s) { s.dead = 1; p.cd = 2.2; count('pearl needles'); play('shards'); spray(x, y, 9, GLASS.pearl.light, 360); if (has('rose')) frag(x, y, Math.atan2(-s.vy, -s.vx), 1050, 'rose', { d: 1.1, home: 1, gen: 1 }); }
  });
}

// ---- drawing ----
const PEARL = facet('M0 -15 L11 -10 L15 0 L11 10 L0 15 L-11 10 L-15 0 L-11 -10', 4, GLASS.pearl.pal, 5);
const circle = (x, y, r, w, c, g, a) => { for (let i = 0; i < 40; i++) { const u = i / 40 * TAU, v = (i + 1) / 40 * TAU, q = [x + Math.cos(u) * r, y + Math.sin(u) * r, x + Math.cos(v) * r, y + Math.sin(v) * r]; ribbon(...q, w * 2.4, DARK, 1, .4, .025, a * .8); ribbon(...q, w, c, g, .6, .03, a); } };
export function drawPowers(t) {
  const H = S.H, ci = GLASS.citrine.light;
  for (const q of P.trails) { const u = 1 - q.t / (has('citrine') > 1 ? 2.8 : 1.8); if (u <= 0) continue; ribbon(...q.A, ...q.E, 13, DARK, 1, .4, .012, .7 * u); streak([[...q.A, 1, u], [lerp(q.A[0], q.E[0], .5), lerp(q.A[1], q.E[1], .5), 5, u], [...q.E, 1, u]], ci, 1.4); }
  for (const b of P.beams) { const u = 1 - b.t / .5, m = [lerp(b.A[0], b.B[0], .5), lerp(b.A[1], b.B[1], .5)], c = GLASS.topaz.light, w = 34 * u * u + 4; ribbon(...b.A, ...b.B, w * 2.6, c, .9 * u, .1, .01, .4 * u); streak([[...b.A, w * .7, u], [...m, w, u], [...b.B, w * .7, u]], c, 2); streak([[...b.A, w * .2, u], [...m, w * .35, u], [...b.B, w * .2, u]], [1, .97, .88], 2.4); for (const v of [.2, .5, .8]) lampAt(lerp(b.A[0], b.B[0], v), lerp(b.A[1], b.B[1], v), 170, c, .6 * u); }
  for (const r of P.rings) { const u = r.t / .45; circle(r.x, r.y, r.r * (1 - (1 - u) ** 3), 8 * (1 - u) + 1, GLASS[r.k].light, 2.4, 1 - u); }
  if (P.image) { const I = P.image, u = Math.min(1, I.t * 8) * Math.min(1, (I.d - I.t) * 3), f = figure({ ...I.hero, glass: Array(4).fill({ k: 'moonstone', lv: 1 }), wings: [1, 1, 1, 1], glow: .8 + .2 * Math.sin(t * 9) }, t); lampAt(I.hero.x, I.hero.y, 170, GLASS.moonstone.light, .5 * u); edge(f, GLASS.moonstone.light, 1.8, .015, .8 * u); put(f, { alpha: .55 * u }); }
  P.pearls.forEach((p, i) => { const [x, y] = orbit(i), u = p.cd > 0 ? cl(1 - p.cd / 5.5, .15, .8) * .5 : 1, m = mat(x, y, t * 3 + i, .5 + .5 * u); if (u >= 1) lampAt(x, y, 80, GLASS.pearl.light, .5); contour(PEARL, m, 10, DARK, 1, .4, .025, u); drawPanes(PEARL, m, { glow: 1.5 * u, alpha: u, lead: 1.5, lift: .03 }); });
  if (P.ready && S.aim) { const dx = S.aim[0] - H.x, dy = S.aim[1] - H.y, L = Math.hypot(dx, dy) || 1, k = cl(L, 130, 440), n = [-dy / L * WIDE, dx / L * WIDE]; for (const s of [-1, 1]) streak([[H.x + n[0] * s, H.y + n[1] * s, 1, .3], [H.x + n[0] * s + dx / L * k * .5, H.y + n[1] * s + dy / L * k * .5, 5, .9], [H.x + n[0] * s + dx / L * k, H.y + n[1] * s + dy / L * k, 1, .5]], GLASS.jade.light, 1.7); }
}
