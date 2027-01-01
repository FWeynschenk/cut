// The creatures. Each one is a list of glass parts, posed every frame: [panes, matrix, options].
// They point along +x, seen from above. Only the enemies have red eyes.
import { TAU, cl, lerp, pal, pane, path, circ, facet, mirror, mat, mul, app, xf, seeded, com } from './geom.js';

import { GLASS } from './glass.js';

const C = {
  aqua: pal('38b8c8 70dcd8 2898b8'), pearl: pal('f4f0e4 c8ecf0 e4d4f8 b8e4ec f8dce4'), tip: pal('ffd890 ffc0a0 ffe8b8'), gold: pal('ffc840 ffe08a f0a020'), teal: pal('1878a8 20a0b8 1860a0'),
  red: pal('ff4838 ff6a40 e02838'), night: pal('3a2060 4c2a78 2c1848'), wing: pal('c04058 e06868 a83058'), moss: pal('6aa040 a0cc58 488838'), jade: pal('28a070 60d0a0 188060'),
  violet: pal('5a48c8 7a60e0 4038a0'), blue: pal('3070d8 58a0f0 2850b0'), bronze: pal('b87828 e0a848 8a5420'), shell: pal('1c8060 2ca878 146850 80c860'), koi: pal('ff6418 f03c14 ff8c28'), ink: pal('28305a 38427a 1c2244'), cream: pal('fbe6cc f4cfb0 fff0dc'),
};
const rnd = seeded(77), pk = a => a[rnd() * a.length | 0], P = (s, c, x) => pane(s, Array.isArray(c[0]) ? pk(c) : c, { rnd: rnd(), ...x });
const oval = (x, y, rx, ry, n, cols, s) => facet(circ(x, y, rx, 14, ry), n, cols, s);
// a wing along +x with its colour changing from root to tip
const wing = (outline, n, stops, seed, jit = .55) => { const L = Math.max(...path(outline).map(p => p[0])); return facet(path(outline), n, [], seed, { jit, by: (c, r) => { const i = cl(c[0] / L * stops.length + (r() - .5) * .5, 0, stops.length - .01) | 0; return stops[i][r() * stops[i].length | 0]; } }); };
const seg = (w0, w1, cols, bulge = 1.12) => [P([[0, -w0], [.5, -(w0 + w1) / 2 * bulge], [1, -w1], [1, w1], [.5, (w0 + w1) / 2 * bulge], [0, w0]], cols)];   // unit long, stretched between joints

export const HERO_TAIL = 9, CUTS = [2, 4, 6];
const AMBER = pal('ffb428 ffc648'), INK = pal('1c4a78 24588c 183e68');
const A = {
  hero: {
    fore: wing('M0 -3 C22 -17 76 -29 122 -25 C142 -23 150 -10 143 1 C126 18 62 17 0 5', 15, [C.aqua, C.pearl, C.pearl, C.tip], 3).concat(P('M112 -25 L128 -25 L131 -17 L114 -17', C.gold)),
    hind: wing('M0 -4 C20 -18 60 -26 104 -22 C126 -19 132 -6 122 6 C100 27 40 30 0 7', 14, [C.aqua, C.pearl, C.pearl, C.tip], 11).concat(P('M96 -22 L111 -21 L113 -13 L97 -14', C.gold)),
    thorax: facet('M26 0 C24 -15 8 -20 -8 -15 C-20 -11 -24 -5 -24 0 C-24 5 -20 11 -8 15 C8 20 24 15 26 0', 7, [...C.teal, ...C.aqua], 5),
    head: [P('M22 -8 L34 -10 L42 0 L34 10 L22 8', C.teal), ...mirror([P(circ(33, -9, 9.5, 12), C.gold, { glow: 1.25 })])],
    needle: [P('M38 -3.4 L62 -2.6 L104 0 L62 2.6 L38 3.4', [[1, .98, .92]], { glow: 1.5 })],
    // Three golden beads on a dark tail: the cuts you have left.
    tail: [...Array(HERO_TAIL)].map((_, i) => CUTS.includes(i) ? seg(11.5 - i * .35, 11.2 - i * .35, AMBER) : seg(lerp(7.5, 4, i / 8), lerp(7, 3.4, i / 8), INK)),
    fin: mirror([P('M0 0 L10 -7 L26 -4 L20 0', C.aqua)]),
  },
  wasp: {
    wing: wing('M0 -2 C16 -16 52 -24 76 -16 C86 -11 80 0 66 6 C40 14 14 9 0 4', 7, [C.night, C.wing, C.wing, C.red], 4), small: wing('M0 -2 C12 -12 36 -16 52 -9 C58 -4 50 5 38 8 C22 11 8 7 0 3', 4, [C.night, C.wing, C.wing], 8),
    thorax: oval(0, 0, 21, 16, 5, C.night, 3).concat(P('M-4 -13 L6 -13 L7 13 L-4 13', C.gold)), head: [P('M18 -11 L32 -9 L38 0 L32 9 L18 11', C.night), ...mirror([P(circ(29, -9, 9, 10), C.red, { glow: 1.6 }), P('M36 -5 L52 -9 L46 -1', C.gold)])],
    ab: [0, 1, 2, 3, 4].map(i => seg([7, 17, 20, 17, 10][i], [17, 20, 17, 10, 4][i], i % 2 ? C.night : C.gold, 1.02)), sting: [P('M0 -4 L34 0 L0 4', C.red, { glow: 1.5 })],
  },
  moth: {
    fore: (() => { const w = wing('M0 -4 C10 -40 44 -78 98 -84 C112 -80 112 -62 104 -40 C92 -10 50 8 0 8', 12, [C.night, C.violet, C.blue, C.violet], 6); return w.concat(P(circ(70, -44, 17, 14), C.night), P(circ(70, -44, 10, 10), C.gold, { glow: 1.4 })); })(),
    hind: wing('M0 -6 C24 -14 66 -8 84 16 C88 38 68 56 48 52 C24 44 6 22 0 6', 9, [C.night, C.blue, C.violet, C.aqua], 9).concat(P(circ(56, 20, 11, 12), C.gold, { glow: 1.2 })),
    body: [...oval(-14, 0, 32, 11, 5, C.cream, 2), ...oval(14, 0, 14, 12, 3, C.violet, 5), P(circ(28, 0, 9, 10), C.night), ...mirror([P(circ(33, -6, 5.5, 8), C.red, { glow: 1.7 }), P('M34 -6 L44 -18 L62 -26 L66 -20 L52 -11 L40 -3', C.gold)])],
  },
  midge: {
    wing: wing('M0 -2 C14 -12 60 -18 84 -8 C88 0 70 8 40 9 C18 9 6 6 0 3', 5, [C.moss, C.tip, C.gold], 5), body: [...oval(0, 0, 16, 12, 4, C.moss, 4), P(circ(18, 0, 9, 10), C.jade), ...mirror([P(circ(22, -6, 6, 9), C.red, { glow: 1.6 })])], ab: [0, 1, 2, 3, 4].map(i => seg(7 - i, 6 - i, i % 2 ? C.moss : C.jade)), beak: [P('M24 -2.6 L66 0 L24 2.6', C.cream, { glow: 1.3 })],
  },
  beetle: {
    under: oval(-18, 0, 46, 30, 8, C.bronze, 6), shell: facet('M14 -1 L14 -36 C-10 -50 -50 -42 -70 -14 L-72 -1', 7, C.shell, 7), wing: wing('M0 -2 C20 -14 60 -20 92 -6 C80 10 30 12 0 4', 5, [C.bronze, C.tip, C.gold], 6),
    front: [...facet('M12 -34 C34 -34 46 -18 48 0 C46 18 34 34 12 34 C18 12 18 -12 12 -34', 6, C.jade, 3), ...mirror([P('M44 -12 C62 -18 78 -30 84 -48 C96 -30 86 -6 54 2', C.bronze), P(circ(38, -19, 7, 9), C.red, { glow: 1.6 })]), P('M46 -7 L92 -6 L104 0 L92 6 L46 7', C.gold)],
  },
  koi: {
    head: [...mirror(facet('M92 0 C90 -22 66 -40 30 -44 L-6 -46 L-6 0', 7, [...C.koi, ...C.red, ...C.cream.slice(0, 3)], 9)), ...mirror([P(circ(52, -31, 10, 12), C.red, { glow: 1.8 }), P('M84 -10 C104 -18 116 -34 112 -50 C104 -36 92 -26 78 -22', C.gold)]), P('M20 -20 C40 -20 50 -8 50 0 C50 8 40 20 20 20 C10 8 10 -8 20 -20', C.koi)],
    jaw: mirror([P('M66 -4 C84 -10 98 -8 108 -2 L100 0 L66 0', C.red, { glow: 1.5 })]),
    pec: wing('M0 -8 C30 -30 84 -40 118 -18 C120 0 96 14 70 18 C40 20 12 14 0 8', 9, [C.red, C.koi, C.gold, C.tip], 5), fin: wing('M0 -6 C14 -18 44 -26 62 -16 C60 -2 36 8 0 6', 5, [C.red, C.koi, C.gold], 7),
    tail: mirror(wing('M0 -4 C-30 -20 -80 -66 -142 -62 C-128 -40 -112 -22 -104 0 L0 0'.replace(/-(\d+) (-?\d+)/g, (m, x, y) => `${x} ${y}`), 8, [C.red, C.koi, C.gold, C.tip], 3)),
    seg: [...Array(16)].map((_, i) => { const r = seeded(40 + i), dark = i % 5 === 2, warm = i % 3 !== 1, c = dark ? C.ink : warm ? C.koi : C.gold, d = dark ? C.koi : i % 4 === 1 ? C.cream : warm ? C.red : C.koi, q = a => a[r() * a.length | 0]; const S = []; for (const s of [1, -1]) S.push(pane([[-.56, 0], [-.5, -.52 * s], [.06, -.56 * s], [.56, -.40 * s], [.66, 0]], q(c), { rnd: r() }), pane([[-.5, -.52 * s], [-.42, -.96 * s], [.2, -1.0 * s], [.52, -.84 * s], [.56, -.40 * s], [.06, -.56 * s]], q(d), { rnd: r() })); S.push(pane([[-.62, 0], [-.1, -.17], [.5, 0], [-.1, .17]], q(C.gold), { rnd: r() })); return S; }),
  },
};
const SP = { plum: pal('3a1850 542870 2a1040'), lilac: pal('7c40f0 a060ff 6428d0'), rust: pal('d83020 ff5a38 b01c18'), jet: pal('341050 481a70 240a3c'), wine: pal('8c1438 b01e40 641030'), sea: pal('186878 2890a0 104c60') };
Object.assign(A, {
  spider: { ab: [...oval(-32, 0, 34, 28, 9, SP.plum, 5), P('M-50 0 L-34 -9 L-18 0 L-34 9', SP.rust, { glow: 1.5 })], body: [...oval(6, 0, 19, 16, 4, SP.plum, 3), ...mirror([P(circ(20, -6, 6, 9), C.red, { glow: 1.7 }), P(circ(14, -12, 3.6, 8), C.red, { glow: 1.5 }), P('M22 -4 L38 -7 L34 0', C.gold)])], leg: [seg(5, 4, SP.lilac), seg(4, 1.4, SP.plum)] },
  dropper: { ab: [...oval(-34, 0, 38, 21, 8, SP.sea, 6), P('M-60 0 L-36 -7 L-12 0 L-36 7', C.gold, { glow: 1.3 })], body: [...oval(6, 0, 18, 14, 4, SP.sea, 4), ...mirror([P(circ(19, -6, 6.5, 9), C.red, { glow: 1.7 }), P('M20 -4 L46 -9 L36 0', C.red, { glow: 1.5 })])], leg: [seg(4.4, 3.6, C.aqua), seg(3.6, 1.2, SP.sea)] },
  queen: {
    ab: [...facet(circ(-74, 0, 82, 20, 68), 20, [...SP.jet, ...SP.wine, ...SP.jet], 9)], mark: [P('M-140 0 L-112 -26 L-84 -9 L-84 9 L-112 26', SP.rust, { glow: 1.6 }), P('M-84 -9 L-52 -28 L-24 0 L-52 28 L-84 9', SP.rust, { glow: 1.6 }), ...mirror([P(circ(-60, -46, 9, 10), C.gold, { glow: 1.3 }), P(circ(-96, -44, 7, 10), C.gold, { glow: 1.3 })])],
    body: [...facet('M44 0 C44 -26 22 -44 -6 -42 C-24 -34 -28 -16 -28 0 C-28 16 -24 34 -6 42 C22 44 44 26 44 0', 9, [...SP.wine, ...SP.jet], 7), ...mirror([P('M-10 -40 L2 -58 L12 -41', C.gold), P('M12 -41 L28 -54 L30 -34', C.gold)])],
    head: [...facet('M34 -22 C54 -26 68 -14 70 0 C68 14 54 26 34 22', 4, SP.jet, 5), ...mirror([P(circ(58, -9, 9, 12), C.red, { glow: 1.9 }), P(circ(45, -17, 6, 10), C.red, { glow: 1.7 }), P(circ(66, -3, 3.4, 8), C.red, { glow: 1.6 })])], fang: mirror([P('M62 -8 C84 -18 96 -10 98 4 L84 -2 L66 0', C.gold, { glow: 1.2 })]),
    leg: [seg(9, 12, SP.wine), seg(12, 7, SP.jet), seg(6, 1, C.gold)], joint: [P(circ(0, 0, 11, 10), C.gold, { glow: 1.15 })],
  },
});
const ICE = { pale: pal('b4d4f4 d0e4fc 98c0ec'), blue: pal('4888e0 6cacf4 3070c8'), down: pal('f4e4c8 e4ccA4 fff0d8'.toLowerCase()), snow: pal('dce8f4 c4d8f0 f0f4f8'), cream: pal('dcb880 e8c898 cca068'), brown: pal('a05c28 84481c b87434'), dusk: pal('582c14 48200c 683818') };
const plume = (w, cols) => [P([[0, -w * .28], [.42, -w * .8], [.45, 0], [.42, w * .8], [0, w * .28]], cols[0]), P([[.42, -w * .8], [.72, -w], [.76, 0], [.72, w], [.42, w * .8], [.45, 0]], cols[1]), P([[.72, -w], [.92, -w * .62], [1, 0], [.92, w * .62], [.72, w], [.76, 0]], cols[2])];
Object.assign(A, {
  white: { fore: wing('M0 -4 C10 -40 44 -78 98 -84 C112 -80 112 -62 104 -40 C92 -10 50 8 0 8', 11, [ICE.blue, ICE.pale, ICE.snow, ICE.pale], 6).concat(P(circ(68, -46, 13, 14), C.red, { glow: 1.3 })), hind: wing('M0 -6 C24 -14 66 -8 84 16 C88 38 68 56 48 52 C24 44 6 22 0 6', 8, [ICE.blue, ICE.pale, ICE.snow], 9),
    body: [...oval(-14, 0, 32, 11, 5, ICE.snow, 2), ...oval(14, 0, 14, 12, 3, ICE.pale, 5), P(circ(28, 0, 9, 10), ICE.blue), ...mirror([P(circ(33, -6, 5.5, 8), C.red, { glow: 1.8 }), P('M34 -6 L44 -18 L62 -26 L66 -20 L52 -11 L40 -3', ICE.pale)])] },
  frost: { arm: [P([[0, -5], [.5, -7], [.86, -5], [1, 0], [.86, 5], [.5, 7], [0, 5]], ICE.blue)], twig: [P([[0, -3], [.6, -5], [1, 0], [.6, 5], [0, 3]], ICE.pale)], core: [...facet(circ(0, 0, 25, 12), 6, ICE.blue, 4), P(circ(0, 0, 12, 6), C.red, { glow: 1.6 })] },
  owl: { prim: [0, 1, 2].map(() => plume(17, [ICE.dusk, ICE.cream, ICE.brown])), sec: [0, 1].map(() => plume(16, [ICE.brown, ICE.down, ICE.cream])), cov: [0, 1].map(() => plume(14, [ICE.cream, ICE.brown, ICE.down])), tail: [0, 1].map(() => plume(13, [ICE.brown, ICE.cream, ICE.dusk])),
    body: [...facet('M-34 -30 C-46 10 -36 74 0 98 C36 74 46 10 34 -30 C20 -44 -20 -44 -34 -30', 22, [...ICE.down, ...ICE.cream, ...ICE.down, ...ICE.brown], 13)],
    claw: [...[-1, 0, 1].map(k => P([[k * 13 - 6, 0], [k * 13 + 6, 0], [k * 17 + 4, 20], [k * 20, 36], [k * 17 - 5, 20]], C.gold, { glow: 1.2 }))],
    head: [...facet('M-58 -72 C-60 -40 -34 -14 0 -8 C34 -14 60 -40 58 -72 C50 -98 24 -104 0 -98 C-24 -104 -50 -98 -58 -72', 12, [...ICE.cream, ...ICE.down], 8), ...[-1, 1].flatMap(s => [...facet(circ(s * 27, -56, 28, 14), 7, ICE.down, 3 + s), P([[s * 8, -84], [s * 50, -122], [s * 58, -80], [s * 34, -88]], ICE.dusk), P(circ(s * 26, -56, 17, 14), pal('ffa818 ffc840'), { glow: 1.75 }), P(circ(s * 25, -56, 7.5, 10), [.03, .02, .04], { glow: .1 })]), P([[-9, -52], [9, -52], [0, -20]], C.gold, { glow: 1.3 })] },
});
const MA = { leaf: pal('9cd030 b8e84c 80b424'), pale: pal('d0f078 e0f8a0 b8e05c'), deep: pal('4c8420 60981c 3c6c1c'), gold: pal('ffc830 ffdc60 f0a820'), tan: pal('d8a848 b88430 ecc878') };
export const POD = [...facet('M-26 -18 C-34 2 -24 30 0 34 C24 30 34 2 26 -18 C14 -26 -14 -26 -26 -18', 7, [...MA.tan, ...MA.gold], 6), ...[-2, -1, 0, 1, 2].map(k => P([[k * 11 - 6, -20], [k * 11 + 6, -20], [k * 14 + 5, -34], [k * 14 - 5, -34]], MA.pale))];
Object.assign(A, {
  hopper: { body: [...facet('M34 0 C30 -13 6 -15 -20 -10 C-44 -8 -62 -4 -70 0 C-62 4 -44 8 -20 10 C6 15 30 13 34 0', 8, [...MA.leaf, ...MA.deep], 5), ...mirror([P('M4 -8 C-20 -18 -56 -16 -78 -6 C-56 -2 -20 -1 4 -2', MA.tan)])], head: [P('M30 -11 L44 -9 L50 0 L44 9 L30 11', MA.leaf), ...mirror([P(circ(38, -10, 7, 10), C.red, { glow: 1.6 }), P([[44, -5], [66, -20], [82, -22], [66, -15]], MA.gold)])], thigh: seg(10, 5, MA.leaf), shin: seg(4, 1.4, MA.gold), leg: seg(3.4, 1.2, MA.deep) },
  hornet: { wing: wing('M0 -2 C14 -14 46 -20 66 -12 C72 -6 66 2 54 6 C34 11 12 7 0 3', 5, [MA.gold, C.pearl, C.pearl], 4), body: [...oval(0, 0, 15, 12, 4, pal('e07010 ff9020 b85008'), 3), P(circ(17, 0, 10, 10), MA.gold), ...mirror([P(circ(21, -7, 6, 9), C.red, { glow: 1.7 })])], ab: [0, 1, 2, 3].map(i => seg([6, 13, 14, 10][i], [13, 14, 10, 3][i], i % 2 ? pal('e07010 ff9020') : C.night)), sting: [P('M0 -3 L24 0 L0 3', C.red, { glow: 1.5 })] },
  nest: { ball: [...[0, 1, 2, 3, 4].flatMap(i => { const y0 = -56 + i * 24, y1 = y0 + 24, w = y => 54 * Math.sqrt(Math.max(.03, 1 - ((y - 2) / 62) ** 2)); return facet([[-w(y0), y0], [0, y0 + 7], [w(y0), y0], [w(y1), y1], [0, y1 + 7], [-w(y1), y1]], 4, i % 2 ? pal('c89858 e0b878 a87c40') : pal('e8d0a0 f4e4c0 d0b080'), 3 + i); }), P(circ(0, 40, 15, 12, 11), C.night), P([[-5, -112], [5, -112], [8, -52], [-8, -52]], MA.deep)] },
  mantis: {
    wing: [0, 1, 2, 3].map(i => [P([[0, -5], [.4, -17], [.42, 2], [.4, 15], [0, 5]], i % 2 ? MA.leaf : MA.pale), P([[.4, -17], [.78, -16], [.78, 4], [.42, 2]], i % 2 ? MA.deep : MA.leaf), P([[.42, 2], [.78, 4], [.76, 17], [.4, 15]], MA.leaf), P([[.78, -16], [.95, -7], [1, 2], [.92, 11], [.76, 17], [.78, 4]], MA.pale)]),
    ab: facet('M10 -16 C-40 -38 -130 -34 -190 -14 C-222 -4 -222 8 -190 16 C-130 34 -40 34 10 16', 14, [...MA.leaf, ...MA.pale, ...MA.deep], 8), tho: [seg(24, 17, MA.leaf), seg(17, 13, MA.pale), seg(15, 19, MA.leaf)],
    head: [...facet('M-30 -26 L0 -34 L34 -24 L26 0 L10 26 L-2 24 L-20 2', 6, [...MA.leaf, ...MA.pale], 4), P(circ(-26, -20, 13, 12, 17), C.gold, { glow: 1.2 }), P(circ(28, -18, 15, 12, 20), C.red, { glow: 1.7 }), P(circ(31, -17, 5, 8), C.night), P([[2, 20], [18, 16], [22, 34], [10, 30]], MA.gold), P([[-6, -32], [-2, -34], [40, -108], [36, -110]], MA.gold), P([[10, -32], [14, -32], [84, -88], [81, -91]], MA.gold)],
    up: seg(13, 17, MA.leaf), fore: seg(19, 11, MA.pale), claw: seg(13, 1, MA.gold), leg: [seg(8, 5, MA.deep), seg(5, 2, MA.leaf)], spike: [P([[0, -5], [22, 0], [0, 5]], MA.gold)], knee: [P(circ(0, 0, 8, 9), MA.gold)],
  },
});
// The hand is smoked glass, almost black. Only the bell shines.
const SN = { skin: pal('3a2f66 463a78 2e2554 54468a'), dark: pal('221a42 2a2150 1a1434'), nail: pal('b8a8e0 cfc0f0'), cuff: pal('a8a0c8 c4bcdc 8c84b0'), coat: pal('15112c 1d1838 100c22 241d44'), brass: ['7a4c14', 'a8701c', 'd89c30', 'f8dc88', 'e0a838', 'b87c20', '8a5818', '64400f'].map(c => pal(c)[0]) };
Object.assign(A, {
  bell: (() => { const w = [22, 27, 40, 66, 106], y = [-190, -150, -100, -46, 0], n = 8, o = []; for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const X = (k, r) => -Math.cos(k / n * Math.PI) * w[r], dip = (k, r) => Math.sin(k / n * Math.PI) * w[r] * .17; o.push(P([[X(i, j), y[j] + dip(i, j)], [X(i + 1, j), y[j] + dip(i + 1, j)], [X(i + 1, j + 1), y[j + 1] + dip(i + 1, j + 1)], [X(i, j + 1), y[j + 1] + dip(i, j + 1)]], SN.brass[i], { rnd: .5, glow: j === 3 ? 1.12 : 1 })); } for (let i = 0; i < n; i++) { const X = k => -Math.cos(k / n * Math.PI) * 112, q = k => Math.sin(k / n * Math.PI) * 19; o.push(P([[X(i), q(i)], [X(i + 1), q(i + 1)], [X(i + 1), q(i + 1) + 13], [X(i), q(i) + 13]], SN.brass[(i + 7) % 8], { rnd: .5, glow: 1.25 })); } o.push(P(circ(0, -200, 19, 12), SN.brass[3], { glow: 1.1 })); return o; })(),
  rod: seg(8, 8, [SN.brass[2], SN.brass[4]], 1), sleeve: [seg(66, 82, SN.coat, 1.04), seg(82, 100, SN.coat, 1.04), seg(100, 124, SN.coat, 1.04)], cuff: seg(60, 68, SN.cuff, 1.06), wrist: seg(38, 46, SN.skin, .94),
  palm: facet('M-8 -80 C30 -104 78 -88 92 -50 C104 -10 96 48 70 78 C40 96 4 88 -10 66 C-22 20 -22 -40 -8 -80', 9, [...SN.skin, ...SN.dark], 12),
  fin: [seg(17, 19, SN.skin), seg(19, 15, SN.skin)], nail: [P('M-9 -9 C4 -12 13 -6 14 0 C13 6 4 12 -9 9', SN.nail)], stump: seg(17, 13, SN.dark), big: [seg(46, 40, SN.dark), seg(40, 34, SN.dark), seg(34, 22, SN.skin)], bigNail: [P('M-20 -14 C6 -18 24 -10 26 0 C24 10 6 18 -20 14', SN.nail)], knob: [P(circ(0, 0, 41, 11), SN.dark)], back: facet('M-120 -70 C-60 -110 70 -108 124 -66 C146 -10 138 60 96 84 C40 60 -40 60 -98 84 C-140 50 -146 -10 -120 -70', 11, [...SN.dark, ...SN.skin], 14),
});
const scaled = new Map();
// segment panes are drawn in unit size; bake sizes so the streaks in the glass keep their scale
const sized = (ps, sx, sy) => { const k = `${sx | 0},${sy | 0}`; let m = scaled.get(ps); if (!m) scaled.set(ps, m = new Map()); let v = m.get(k); if (!v) m.set(k, v = xf(ps, q => [q[0] * sx, q[1] * sy])); return v; };
const join = (out, ps, a, b, o) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.max(1, Math.hypot(dx, dy)); out.push([sized(ps, Math.round(L / 2) * 2 + 1, 1), mat(a[0], a[1], Math.atan2(dy, dx)), o]); };
const flapS = (m, side, a, k, len = 1) => mul(m, mul(mat(0, 0, a * side, 1, side), mat(0, 0, 0, len * k, 1)));

// The same wing in another glass.
const tinted = new Map(), tint = (ps, g, i) => { if (!g) return ps; const key = g.k + i; let v = tinted.get(key); if (!v) { const c = GLASS[g.k].pal; tinted.set(key, v = ps.map((p, j) => ({ ...p, tri: null, col: c[j * 7 % c.length] }))); } return v; };
export function figure(e, t) {
  const out = [], s = e.s || 1, M = mat(e.x, e.y, e.a, s), g = (e.glow ?? 1) * (e.k === 'white' ? .74 : 1), o = { glow: g };
  if (e.k === 'hero') {
    const H = A.hero, dash = e.dash ? 1 : 0, aim = e.aimK || 0, beat = t * (aim ? 60 : 38), T = e.tail;
    for (let i = HERO_TAIL - 1; i >= 0; i--) { const n = CUTS.indexOf(i), on = n < 0 ? .62 : e.breath >= n + 1 ? 1.75 : e.breath > n ? .1 + (e.breath - n) * .5 : .07; join(out, H.tail[i], T[i], T[i + 1], { glow: g * on, lead: 1.7 }); }
    const n = T.length; out.push([H.fin, mat(T[n - 1][0], T[n - 1][1], Math.atan2(T[n - 1][1] - T[n - 2][1], T[n - 1][0] - T[n - 2][0]), s), o]);
    const f0 = lerp(lerp(1.42, 1.02, aim), 2.72, dash), h0 = lerp(lerp(1.92, 1.72, aim), 2.9, dash), w = i => e.wings[i], fl = p => .9 + .1 * Math.sin(beat + p);
    [[2, 1], [3, -1]].forEach(([i, sd]) => w(i) > .02 && out.push([tint(H.hind, e.glass?.[i], i), flapS(mul(M, mat(-10, 6 * sd)), sd, h0 + .09 * Math.sin(beat + 1.4), fl(1.4) * w(i), 1), { glow: g * (e.glass?.[i]?.lv > 1 ? 1.15 : .84), lead: 1.5, alpha: .95 }]));
    [[0, 1], [1, -1]].forEach(([i, sd]) => w(i) > .02 && out.push([tint(H.fore, e.glass?.[i], i), flapS(mul(M, mat(7, 7 * sd)), sd, f0 + .1 * Math.sin(beat), fl(0) * w(i), 1), { glow: g * (e.glass?.[i]?.lv > 1 ? 1.15 : .88), lead: 1.5, alpha: .95 }]));
    out.push([H.thorax, M, { glow: g * 1.1 }], [H.needle, mul(M, mat(aim * -16 + dash * 10, 0)), { glow: g * (1 + aim * .8), lead: 1.4 }], [H.head, M, { glow: g * 1.15 }]);
  } else if (e.k === 'wasp') {
    const W = A.wasp, wd = e.st === 'wind' ? cl(e.t / .55, 0, 1) : 0, hit = e.st === 'hit' ? 1 : 0, b = t * 70 + e.ph; let p = [-16, 0], a = Math.PI + Math.sin(t * 3 + e.ph) * .1; const pts = [p], curl = lerp(Math.sin(t * 2.4 + e.ph) * .12, .5 * (e.side || 1), wd) * (hit ? .1 : 1);
    for (let i = 0; i < 5; i++) { a += curl; p = [p[0] + Math.cos(a) * 15, p[1] + Math.sin(a) * 15]; pts.push(p); } const w = pts.map(q => { const c = Math.cos(e.a) * s, n = Math.sin(e.a) * s; return [e.x + q[0] * c - q[1] * n, e.y + q[0] * n + q[1] * c]; });
    for (let i = 4; i >= 0; i--) { const d = [w[i + 1][0] - w[i][0], w[i + 1][1] - w[i][1]]; out.push([sized(W.ab[i], 16, 1), mat(w[i][0], w[i][1], Math.atan2(d[1], d[0]), s), { glow: g * (i % 2 ? .7 : 1.05) }]); }
    out.push([W.sting, mat(w[5][0], w[5][1], e.a + a, s), { glow: g * (1 + wd * 2) }]);
    for (const sd of [1, -1]) { out.push([W.small, flapS(mul(M, mat(-6, 8 * sd)), sd, lerp(2.3, 2.7, hit) + .1 * Math.sin(b), .92 + .08 * Math.sin(b)), { glow: g, lead: 1.5, alpha: .9 }], [W.wing, flapS(mul(M, mat(2, 9 * sd)), sd, lerp(lerp(1.75, 1.15, wd), 2.5, hit) + .12 * Math.sin(b), .9 + .1 * Math.sin(b)), { glow: g, lead: 1.5, alpha: .9 }]); }
    out.push([W.thorax, M, o], [W.head, M, { glow: g * (1 + wd * .5) }]);
  } else if (e.k === 'moth' || e.k === 'white') {
    const W = A[e.k], f = .72 + .28 * Math.sin(t * 9 + e.ph), full = e.full || 0;
    for (const sd of [1, -1]) out.push([W.hind, mul(M, mul(mat(-8, 5 * sd, 0, -1, -sd), mat(0, 0, -.25, f, 1))), { glow: g * .95 }]);
    for (const sd of [1, -1]) out.push([W.fore, mul(M, mul(mat(8, 5 * sd, 0, 1, sd), mat(0, 0, 1.85 + (1 - f) * .3, 1, -f))), { glow: g }]);
    out.push([W.body, M, { glow: g * (1 + full * 1.1) }]);
  } else if (e.k === 'midge') {
    const W = A.midge, b = t * 80 + e.ph, wd = e.st === 'wind' ? cl(e.t / .6, 0, 1) : 0, legs = [];
    for (const sd of [1, -1]) for (let i = 0; i < 3; i++) { const a = (1.0 + i * .62 + Math.sin(t * 2 + i + e.ph) * .08) * sd, k = [Math.cos(a) * 44, Math.sin(a) * 44], b2 = a + .8 * sd; legs.push([[0, 0], k, [k[0] + Math.cos(b2) * 42, k[1] + Math.sin(b2) * 42]]); }
    out.push({ legs, m: M, glow: g });
    for (let i = 4; i >= 0; i--) out.push([sized(W.ab[i], 13, 1), mul(M, mat(-13 - i * 12, Math.sin(t * 3 + e.ph + i * .5) * 1.6 * i, Math.PI)), o]);
    for (const sd of [1, -1]) out.push([W.wing, flapS(mul(M, mat(0, 6 * sd)), sd, 2.05 + .1 * Math.sin(b), .92 + .08 * Math.sin(b)), { glow: g, lead: 1.4, alpha: .88 }]);
    out.push([W.beak, mul(M, mat(-wd * 10)), { glow: g * (1 + wd * 2.5) }], [W.body, M, o]);
  } else if (e.k === 'beetle') {
    const W = A.beetle, open = e.open || 0, wd = e.st === 'wind' ? cl(e.t / .7, 0, 1) : 0, legs = [];
    for (const sd of [1, -1]) for (let i = 0; i < 3; i++) { const a = (.9 + i * .65 + Math.sin(t * 14 + i * 2 + (sd > 0 ? 0 : 3)) * .13 * (e.st === 'go' ? 1 : .2)) * sd; legs.push([[-10 - i * 14, 20 * sd], [-10 - i * 14 + Math.cos(a) * 44, 20 * sd + Math.sin(a) * 34]]); }
    out.push({ legs, m: M, glow: g, w: 4 }, [W.under, M, { glow: g * (1 + open * .8) }]);
    if (open > .05) for (const sd of [1, -1]) out.push([W.wing, flapS(mul(M, mat(-4, 6 * sd)), sd, lerp(2.9, 2.1, open) + .1 * Math.sin(t * 60), 1), { glow: g, lead: 1.4, alpha: .88 }]);
    for (const sd of [1, -1]) out.push([W.shell, mul(M, mul(mat(12, 2 * sd, open * .75 * sd, 1, sd), mat(-12, 0))), o]);
    out.push([W.front, mul(M, mat(-wd * 9)), { glow: g * (1 + wd * .8) }]);
  }
  else if (e.k === 'hopper') {
    const W = A.hopper, wd = e.st === 'wind' ? cl(e.t / .5, 0, 1) : 0, fly = e.st === 'hit' || e.st === 'dodge', bad = e.st === 'rest', w = p => app(M, p); for (const sd of [1, -1]) { const h = [-14, 8 * sd], n = fly ? [-74, 30 * sd] : bad ? [-26, 66 * sd] : [-58 + wd * 26, (44 - wd * 8) * sd], f = fly ? [-138, 40 * sd] : bad ? [-92, 92 * sd] : [-20 + wd * 8, (72 - wd * 16) * sd]; join(out, W.thigh, w(h), w(n), { glow: g, lead: 1.5 }); join(out, W.shin, w(n), w(f), { glow: g * 1.1, lead: 1.4 }); for (const [x, q] of [[16, .5], [4, 1.5]]) join(out, W.leg, w([x, 8 * sd]), w([x + Math.cos(q) * 40, (8 + Math.sin(q) * 34) * sd]), { glow: g, lead: 1.2 }); } out.push([W.body, M, o], [W.head, M, { glow: g * (1 + wd * .5) }]);
  }
  else if (e.k === 'hornet') {
    const W = A.hornet, b = t * 74 + e.ph, hit = e.st === 'hit' ? 1 : 0; let p = [-13, 0], a = Math.PI; for (let i = 0; i < 4; i++) { a += Math.sin(t * 8 + e.ph) * .06; const q = [p[0] + Math.cos(a) * 12, p[1] + Math.sin(a) * 12]; join(out, W.ab[i], app(M, p), app(M, q), { glow: g, lead: 1.4 }); p = q; } out.push([W.sting, mul(M, mat(p[0], p[1], a)), o]); for (const sd of [1, -1]) out.push([W.wing, flapS(mul(M, mat(2, 7 * sd)), sd, (hit ? 2.5 : 1.7) + .16 * Math.sin(b), .9 + .1 * Math.sin(b)), { glow: g, lead: 1.4, alpha: .92 }]); out.push([W.body, M, o]);
  }
  else if (e.k === 'nest') out.push([A.nest.ball, mul(mat(e.x + Math.sin(t * 50) * 3 * (e.buzz || 0), e.y - 60, e.a), mat(0, 60, 0, s * (1 + (e.buzz || 0) * .05))), { glow: g * .62, lead: 2.2 }]);
  else if (e.k === 'frost') {
    const W = A.frost, q = e.grow || 0, wd = e.st === 'wind' ? cl(e.t / .6, 0, 1) : 0, L = 44 + 66 * q, gl2 = g * (1 + wd * .7); for (let i = 0; i < 6; i++) { const m = mul(M, mat(0, 0, i / 6 * Math.PI * 2)); out.push([sized(W.arm, L, 1), m, { glow: gl2, lead: 1.5 }]); for (const [u, k] of [[.45, .34], [.72, .24]]) if (q > u - .35) for (const sd of [1, -1]) out.push([sized(W.twig, Math.max(6, L * k * cl((q - u + .35) * 3, .2, 1)), 1), mul(m, mat(L * u, 0, sd * 1.05)), { glow: gl2, lead: 1.3 }]); } out.push([W.core, M, { glow: g * (1.05 + wd * .8) }]);
  }
  else if (e.k === 'spider' || e.k === 'dropper') {
    const W = A[e.k], dr = e.k === 'dropper', wd = e.st === 'wind' ? cl(e.t / .5, 0, 1) : 0, hit = e.st === 'hit' || e.st === 'falling', run = e.job || e.st === 'go' ? 1 : .15, crouch = dr && hit ? .55 : 1 - wd * .22;
    for (const sd of [1, -1]) for (let i = 0; i < 4; i++) { const a = [.5, 1.05, 1.75, 2.45][i] + (hit ? (dr ? .5 : -.12) : 0) + Math.sin(t * 17 + i * 2.6 + (sd > 0 ? 0 : 1.6) + e.ph) * .15 * run, L = (dr ? 88 : 74) * crouch * (i % 3 ? .92 : 1), h = [8 - i * 6, 9 * sd], f = [h[0] + Math.cos(a) * L, h[1] + Math.sin(a) * sd * L], b = a + (i < 2 ? .5 : -.5) * .9, n = [h[0] + Math.cos(b) * L * .62, h[1] + Math.sin(b) * sd * L * .62], w = p => app(M, p); join(out, W.leg[0], w(h), w(n), { glow: g, lead: 1.4 }); join(out, W.leg[1], w(n), w(f), { glow: g, lead: 1.4 }); }
    out.push([W.ab, mul(M, mat(0, 0, Math.sin(t * 5 + e.ph) * .06)), { glow: g * (1.05 + wd * .5) }], [W.body, M, { glow: g * (1.05 + wd * .7) }]);
  }
  return out;
}
// The big one stands on eight feet that have their own places in the world.
export function queenFig(e, t) {
  const Q = A.queen, out = [], M = mat(e.x, e.y, e.a), g = e.glow ?? 1, wob = Math.sin(t * 2.2) * .03;
  for (let i = 0; i < 8; i++) { if (!e.legs[i]) continue; const sd = i < 4 ? 1 : -1, h = app(M, [[24, 8, -8, -20][i % 4], 30 * sd]), f = e.feet[i], dx = f[0] - h[0], dy = f[1] - h[1], D = Math.max(20, Math.hypot(dx, dy)), l1 = 112, l2 = 138, c = Math.min(D, l1 + l2 - 4), x = (l1 * l1 - l2 * l2 + c * c) / (2 * c), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * (i % 4 < 2 ? 1 : -1) * sd, k = [h[0] + dx / D * x * D / c - dy / D * y, h[1] + dy / D * x * D / c + dx / D * y], n = [lerp(k[0], f[0], .74), lerp(k[1], f[1], .74)], o = { glow: g, lead: 2 }; const q = out.length; join(out, Q.leg[0], h, k, o); join(out, Q.leg[1], k, n, { ...o, glow: g * 1.15 }); join(out, Q.leg[2], n, f, { ...o, glow: g * 1.2 }); out.push([Q.joint, mat(k[0], k[1]), o]); for (let j = q; j < out.length; j++) out[j][3] = i; }
  out.push([Q.ab, mul(M, mat(0, 0, wob)), { glow: g * .75, lead: 2.4 }], [Q.mark, mul(M, mat(0, 0, wob)), { glow: g * (e.soft ? 1.5 : .85), lead: 2 }], [Q.fang, mul(M, mat((e.open || 0) * 8, 0, 0, 1, 1 + (e.open || 0) * .9)), { glow: g * (1 + (e.open || 0) * 1.4), lead: 1.8 }], [Q.body, M, { glow: g, lead: 2.2 }], [Q.head, M, { glow: g * (1.05 + (e.open || 0) * .6), lead: 2 }]); return out;
}

// The owl, seen from the front with her wings open. Panes of a wing feather carry their side and place, the outermost first.
export function owlFig(e, t) {
  const W = A.owl, out = [], M = mat(e.x, e.y, 0, e.s), g = e.glow ?? 1, lost = e.lost || [0, 0], sp = e.spread ?? 1, fl = e.flap || 0;
  for (let k = 0; k < 5; k++) out.push([sized(W.tail[k % 2], 112, 1), mul(M, mat(0, 78, Math.PI / 2 + (k - 2) * .2)), { glow: g * .9, lead: 1.7 }]);
  for (const i of [0, 1]) { const sd = i ? 1 : -1, row = (list, n, L, x, y, a0, a1, own) => { for (let k = 0; k < n; k++) { if (own && k < lost[i]) continue; const a = lerp(lerp(a0, a1, k / (n - 1)), 1.25, 1 - sp) + fl * (.4 + .6 * (1 - k / (n - 1))), l = L * (.70 + .30 * Math.sin((k + 1.2) / (n + .6) * Math.PI)); const q = [sized(list[k % list.length], l, 1), mul(M, mat(sd * x, y, sd > 0 ? a : Math.PI - a)), { glow: g, lead: 1.8 }]; if (own) { q[3] = i; q[4] = k; } out.push(q); } }; row(W.prim, 9, 292, 34, -12, -.68, .82, 1); row(W.sec, 7, 176, 28, -14, -.6, .9); row(W.cov, 5, 104, 22, -16, -.5, 1); }
  for (const s of [-1, 1]) out.push([W.claw, mul(M, mat(s * 25, 84)), { glow: g * 1.1, lead: 1.8 }]);
  out.push([W.body, M, { glow: g, lead: 1.9 }], [W.head, M, { glow: g * 1.03, lead: 1.9 }]); return out;
}

// The snuffer itself, by its mouth.
export const bellFig = (B, glow = .8) => [[A.bell, mat(B.x, B.y, B.a), { glow, lead: 2 }]];
// The hand around the rod. A piece of a finger carries which finger it is.
export function handFig(B, [x, y, a], t, glow = .8, loose = false) {
  const s = B.side, out = [], M = mul(mat(x, y, a + Math.PI / 2), mat(0, 0, 0, s, 1)), w = p => app(M, p), o = { glow, lead: 2 }, tr = loose ? 0 : Math.sin(t * 3) * 2, far = (ps, p, q) => { const k = out.length; join(out, ps, p, q, { glow: glow * .8, lead: 2.2 }); for (let i = k; i < out.length; i++) out[i][4] = 'far'; };
  const W = w([62, -58]), dir = [s * .50, -.866], along = d => [W[0] + dir[0] * d, W[1] + dir[1] * d]; far(A.sleeve[2], along(420), along(640)); far(A.sleeve[1], along(230), along(424)); far(A.sleeve[0], along(92), along(234)); join(out, A.wrist, w([42, -24]), along(74), o); join(out, A.cuff, along(56), along(104), { glow, lead: 2 });
  out.push([A.palm, M, o]); if (!loose) { const c = [B.x + Math.sin(B.a) * 200, B.y - Math.cos(B.a) * 200]; join(out, A.rod, c, w([0, -138]), { glow: glow * 1.1, lead: 1.8 }); }
  const tag = (i, n) => { for (let k = n; k < out.length; k++) out[k][3] = i; };
  for (let i = 0; i < 4; i++) { const yy = -54 + i * 37, n = out.length, k = w([58, yy]); if (!B.fing[i]) { join(out, A.stump, k, w([30, yy]), o); continue; } const m = loose ? w([-24, yy - 16 + i * 6]) : w([-26, yy - 5]), e = loose ? w([-84, yy - 30 + i * 18]) : w([-50 + i * 3, yy + 13 + tr]), q = loose ? 1 : .46; join(out, A.fin[0], k, m, o); join(out, A.fin[1], m, [m[0] + (e[0] - m[0]) * (q + .54), m[1] + (e[1] - m[1]) * (q + .54)], o); out.push([A.nail, mat(e[0], e[1], Math.atan2(e[1] - m[1], e[0] - m[0]), .9), { glow: glow * 1.15, lead: 1.5 }]); tag(i, n); }
  { const n = out.length, k = w([44, -84]); if (!B.fing[4]) join(out, A.stump, k, w([24, -92]), o); else { const m = loose ? w([4, -128]) : w([2, -98]), e = loose ? w([-26, -176]) : w([-38, -84 + tr]); join(out, A.fin[0], k, m, o); join(out, A.fin[1], m, e, o); out.push([A.nail, mat(e[0], e[1], Math.atan2(e[1] - m[1], e[0] - m[0]), .95), { glow: glow * 1.15, lead: 1.5 }]); tag(4, n); } }
  return out;
}
// The other hand: finger and thumb, coming together from above.
export function pinchFig(P, t, glow = .85) {
  const [x, y] = P.to, g = P.gap, out = [], o = { glow, lead: 2.2 }, K = [x + 16, y - 560]; join(out, A.sleeve[2], [K[0] + 6, K[1] - 60], [K[0] + 70, K[1] - 400], { glow: glow * .8, lead: 2.2 }); join(out, A.cuff, [K[0] + 4, K[1] - 62], [K[0] + 14, K[1] - 112], { glow, lead: 2 }); out.push([A.back, mat(K[0], K[1], .06), o]);
  for (const s of [-1, 1]) { const a = [K[0] + s * 88, K[1] + 40], b = [x + s * (118 + 70 * g), y - 300], c = [x + s * (58 + 96 * g), y - 108], e = [x + s * (20 + 118 * g), y + 6]; join(out, A.big[0], a, b, o); join(out, A.big[1], b, c, o); out.push([A.knob, mat(b[0], b[1]), o]); join(out, A.big[2], c, e, o); out.push([A.bigNail, mat(e[0] - s * 0, e[1] - 14, Math.atan2(e[1] - c[1], e[0] - c[0]), .9), { glow: glow * 1.15, lead: 1.7 }]); } return out;
}

// The mantis from the side. Pieces of an arm carry which arm it is, and how far out they sit.
export function mantisFig(e, t) {
  const W = A.mantis, out = [], D = e.dir, g = e.glow ?? 1, M = mat(e.x, e.y, 0, D, 1), L = p => [e.x + p[0] * D, e.y + p[1]], sw = Math.sin(t * 1.9) * 4, o = { glow: g, lead: 1.9 };
  for (let i = 3; i >= 0; i--) { const h = L([[14, 8, -14, -26][i], 12]), f = e.feet[i], dx = f[0] - h[0], dy = f[1] - h[1], q = Math.max(30, Math.hypot(dx, dy)), l1 = 132, l2 = 168, c = Math.min(q, l1 + l2 - 4), x = (l1 * l1 - l2 * l2 + c * c) / (2 * c), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), side = i < 2 ? D : -D, v = -dy / q * side > 0 ? 1 : -1, kk = [h[0] + dx / q * x - dy / q * y * v, h[1] + dy / q * x + dx / q * y * v]; join(out, W.leg[0], h, kk, o); join(out, W.leg[1], kk, f, o); out.push([W.knee, mat(kk[0], kk[1]), o]); }
  const wo = e.wings || 0; for (let k = 3; k >= 0; k--) { const a = lerp(Math.PI - .34 + k * .05, Math.PI + .16 + k * .36, wo) + wo * Math.sin(t * 40 + k) * .07; if (k > 1) out.push([sized(W.wing[k], 262 - k * 14, 1 + wo), mul(M, mat(-8, -14, a)), o]); }
  out.push([W.ab, mul(M, mat(-6, 10, -.3 + Math.sin(t * 2.3) * .02)), o]); for (let k = 1; k >= 0; k--) { const a = lerp(Math.PI - .34 + k * .05, Math.PI + .16 + k * .36, wo) + wo * Math.sin(t * 40 + k) * .07; out.push([sized(W.wing[k], 262 - k * 14, 1 + wo), mul(M, mat(-8, -14, a)), o]); }
  const arm = i => { const n = e.arms[i]; if (n > 1) return; const s = L([52, -112 + sw]), X = e.ext?.i === i ? e.ext : null, co = X ? (e.cock || 0) : 0; let el = L([112 + i * 18 - co * 34, -46 - i * 12 + sw]), wr = L([146 + i * 18 - co * 44, -148 - i * 10 + sw]), tp = L([198 + i * 14 - co * 30, -92 - i * 6 + sw]); if (X && X.u > 0 && X.tip) { const u = X.u, q = v => [lerp(s[0], X.tip[0], v), lerp(s[1], X.tip[1], v)]; const m = (a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; el = m(el, q(.36)); wr = m(wr, q(.76)); tp = m(tp, q(1)); }
    const add = (j, ps, a, b) => { const k = out.length; join(out, ps, a, b, { glow: g * (1.05 + co * .4), lead: 1.9 }); for (; k < out.length && !out[k][3]; ) { out[k][3] = i; out[k][4] = j; break; } }; add(1, W.up, s, el); if (n < 1) { add(2, W.fore, el, wr); const a = Math.atan2(wr[1] - el[1], wr[0] - el[0]); for (const u of [.3, .55, .8]) { const p = [W.spike, mat(lerp(el[0], wr[0], u), lerp(el[1], wr[1], u), a + 1.2 * D), o]; p[3] = i; p[4] = 2; out.push(p); } add(3, W.claw, wr, tp); } };
  arm(1); const nk = [66, -150 + sw]; join(out, W.tho[0], L([-4, 8]), L([24, -52 + sw * .4]), o); join(out, W.tho[1], L([24, -52 + sw * .4]), L([46, -104 + sw * .8]), o); join(out, W.tho[2], L([46, -104 + sw * .8]), L(nk), o); arm(0);
  out.push([W.head, mul(M, mat(nk[0] + 6, nk[1] - 16, Math.sin(t * 1.3) * .08 + (e.cock || 0) * .12)), { glow: g * 1.1, lead: 1.9 }]); return out;
}

export const koiWidth = (i, n) => { const u = i / 15; return 46 * Math.pow(Math.sin(Math.PI * cl(.30 + u * .66, 0, 1)), .8) + 4; };
// Parts of the carp from one joint: i = 0 is the head.
export function koiPart(q, i, last, t, open, g) {
  const out = [], K = A.koi, M = mat(q[0], q[1], q[2], 1.2), w = koiWidth(i), o = { glow: g, lead: 2.4 };
  if (i === 0) { out.push([K.jaw, mul(M, mat(open * 12, 0, 0, 1, 1 + open * 2.4)), { glow: g * (1 + open * 2) }], [K.head, M, o]); return out; }
  if (i === 1) for (const sd of [1, -1]) out.push([K.pec, mul(M, mul(mat(6, 30 * sd, 0, 1, sd), mat(0, 0, 2.05 + Math.sin(t * 4 + sd) * .2, 1, 1))), { glow: g * .95, lead: 1.8, alpha: .94 }]);
  if (i === 7) for (const sd of [1, -1]) out.push([K.fin, mul(M, mul(mat(0, w * .8 * sd, 0, 1, sd), mat(0, 0, 2.4 + Math.sin(t * 4 + 2) * .15, 1, 1))), { glow: g * .95, lead: 1.8, alpha: .94 }]);
  if (last) out.push([K.tail, mul(M, mat(-14, 0, Math.PI + Math.sin(t * 6) * .22)), { glow: g, lead: 1.9, alpha: .94 }]);
  out.push([sized(K.seg[i % 16], 44, Math.round(w)), M, o]); return out;
}

// The title, cut out of glass.
export const word = (() => {
  const L = [], ring = (cx, cy, r0, r1, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), q = []; for (let j = 0; j <= 4; j++) q.push([cx + Math.cos(lerp(a, b, j / 4)) * r1, cy + Math.sin(lerp(a, b, j / 4)) * r1 * 1.08]); for (let j = 4; j >= 0; j--) q.push([cx + Math.cos(lerp(a, b, j / 4)) * r0, cy + Math.sin(lerp(a, b, j / 4)) * r0 * 1.12]); L.push(q); } }, add = (...p) => p.forEach(s => L.push(path(s))), done = () => { const o = L.map((p, i) => pane(p, pk(i % 3 === 1 ? C.gold : i % 3 ? C.tip : C.cream), { rnd: rnd() })); L.length = 0; return o; };
  ring(0, 0, 66, 116, .82, TAU - .82, 9); add('M78 -86 L112 -110 L116 -52 L66 -48', 'M78 86 L112 110 L116 52 L66 48'); const c = done();
  add('M-104 -124 L-34 -124 L-46 -100 L-46 -50 L-92 -50 L-92 -100', 'M-92 -50 L-46 -50 L-46 10 L-92 10', 'M34 -124 L104 -124 L92 -100 L92 -50 L46 -50 L46 -100', 'M46 -50 L92 -50 L92 10 L46 10'); ring(0, 26, 46, 94, 0, Math.PI, 6); add('M-92 10 L-46 10 L-46 26 L-94 26', 'M92 10 L46 10 L46 26 L94 26'); const u = done();
  add('M-116 -124 L-40 -124 L-40 -78 L-72 -76 C-90 -74 -100 -60 -104 -44 C-114 -70 -118 -100 -116 -124', 'M-40 -124 L40 -124 L26 -78 L-26 -78', 'M116 -124 L40 -124 L40 -78 L72 -76 C90 -74 100 -60 104 -44 C114 -70 118 -100 116 -124', 'M-40 -124 L-26 -78 L-40 -78', 'M40 -124 L26 -78 L40 -78', 'M-26 -78 L26 -78 L23 -16 L-23 -16', 'M-23 -16 L23 -16 L23 48 L-23 48', 'M-23 48 L23 48 C24 84 36 104 58 124 L-58 124 C-36 104 -24 84 -23 48'); return [c, u, done()];
})();
