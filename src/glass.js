// The coloured glass you can set in your wings: what it is called, what it does, and what is on offer.
import { pal, facet } from './geom.js';

export const GLASS = {
  ruby:    { name: 'Ruby',    say: ['What you cut bursts into shards that cut too', 'Twice as many shards, and they go right through'], col: 'e81c30 ff4848 b81028 ff7a60' },
  cobalt:  { name: 'Cobalt',  say: ['Your cut stays in the air. Whatever touches it splits', 'Your cuts stay twice as long'], col: '2848e0 4a78ff 1c30b0 78a8ff' },
  amber:   { name: 'Amber',   say: ['Where the glass is lit, your tail fills up three times as fast', 'Where the glass is lit, your tail fills up five times as fast'], col: 'ffb020 ffd050 f08c10 ffe48a' },
  emerald: { name: 'Emerald', say: ['Cut into the edge of the lamp and you bounce on', 'You bounce twice, and further'], col: '30a860 58d080 1c8048 90e8a0' },
  violet:  { name: 'Violet',  say: ['A moment later, an echo repeats your cut', 'The echo comes twice'], col: '8a3ce0 b070ff 6020b0 d0a0ff' },
  opal:    { name: 'Opal',    say: ['When your cut hits, it turns to one more enemy', 'It turns to two more enemies'], col: 'fff0c0 ffc8dc c0f0ff e8d0ff' },
  rose:    { name: 'Rose',    say: ['Needles you cut fly back at the enemy', 'They come back as three'], col: 'ff4f9c ff88bc d82878 ffb0d0' },
  onyx:    { name: 'Onyx',    say: ['Cut an enemy as it strikes, and the others stand still', 'They stand still twice as long'], col: '342c4c 4c4068 201a34 ffc840' },
  // These four are hidden in the house: each turns up when you relight a lamp for the first time.
  peridot:   { name: 'Peridot',   say: ['The wind of your cut pulls in whatever is near it', 'It pulls from much further away'], col: 'b4d434 dcf060 86a81c f0ffa0' },
  copper:    { name: 'Copper',    say: ['What you cut ties up the next enemy', 'It ties up the next two, and for longer'], col: 'd06a34 ee9454 9c451c ffbc8c' },
  turquoise: { name: 'Turquoise', say: ['In the dark your cuts reach half as far again', 'In the dark your cuts reach twice as far'], col: '16b4ac 4cdccc 0e8484 a0fff0' },
  sunstone:  { name: 'Sunstone',  say: ['When a wing breaks, its light cuts everything near you', 'Its light reaches much further'], col: 'ff8460 ffc870 ff6a90 ffecc8' },
  // And these come to light by what you do. See DEEDS.
  zircon:     { name: 'Zircon',     say: ['Your cut ends in a second one, straight across', 'The second cut is much longer'], col: 'a8c4dc e4f0ff 7894b4 f0f8ff' },
  jade:       { name: 'Jade',       say: ['Hold your aim a moment, and the cut gets wide', 'It gets wide almost at once'], col: '5cb890 98dcb8 388464 ccf4dc' },
  citrine:    { name: 'Citrine',    say: ['Cut across your own last cut, and a star bursts there', 'A bigger star, and your cuts stay longer'], col: 'f0e020 fff468 c0a808 fffaa8' },
  topaz:      { name: 'Topaz',      say: ['What you cut on lit glass bursts into a beam, up and down', 'The beam goes sideways too'], col: 'ff7c14 ffa84c d45400 ffd0a0' },
  garnet:     { name: 'Garnet',     say: ['Every fifth in a row sends out a ring that cuts', 'Every third in a row sends out a ring'], col: '8c1034 c02c54 5c0820 ff6c8c' },
  pearl:      { name: 'Pearl',      say: ['Two pearls circle you and cut what they touch', 'Four pearls circle you'], col: 'f0e4dc fff8f0 d4c0c8 fff4e8' },
  moonstone:  { name: 'Moonstone',  say: ['You leave an image behind, and they go for it', 'Your image stays twice as long'], col: 'a4a8e0 ccd0ff 7c80bc e0e4ff' },
  aquamarine: { name: 'Aquamarine', say: ['When an attack just misses you, your tail gains a cut', 'A near miss fills your whole tail'], col: '70d4f0 a8ecff 40a8cc d0f8ff' },
};
// What uncovers them, easiest first.
export const DEEDS = {
  zircon: 'Cut three with one stroke', citrine: 'Make a piece of glass stronger', jade: 'Cut four with one stroke', garnet: 'Cut twenty in a row',
  pearl: 'Cut fifteen needles in one night', aquamarine: 'Relight a lamp behind a barred door', moonstone: 'Relight a lamp without losing a wing', topaz: 'Win the second night',
};
export const BASE = Object.keys(GLASS).slice(0, 8), known = new Set(BASE);
// Clear glass keeps what you have.
const CLEAR = { name: 'Clear', say: ['Mends all your wings, and you keep your glass'], col: 'dff4ff ffffff c8e8f4 f4fbff' };
export const PAIRS = [
  ['ruby', 'cobalt', 'shards that cross your frozen cut become three'],
  ['ruby', 'opal', 'shards look for the next enemy'],
  ['amber', 'emerald', 'every bounce lights the glass and costs nothing'],
  ['copper', 'ruby', 'shards fly to whatever is tied up'],
  ['peridot', 'cobalt', 'the wind blows them into your frozen cut'],
  ['turquoise', 'violet', 'the echo reaches just as far'],
  ['cobalt', 'violet', 'the echo crosses your cut, and stays there too'],
  ['jade', 'cobalt', 'a wide cut stays in the air three times over'],
  ['garnet', 'ruby', 'the ring throws shards'],
  ['moonstone', 'sunstone', 'your image bursts into light when they hit it'],
  ['citrine', 'zircon', 'every cut ends in a star'],
  ['aquamarine', 'onyx', 'a near miss stops the others for a moment'],
  ['topaz', 'amber', 'the beam lights the glass from edge to edge'],
  ['pearl', 'rose', 'the pearls send needles back'],
];
// Lead holds a wing together, once.
const LEAD = { name: 'Lead', say: ['The next hit breaks nothing', 'The next two hits break nothing'], col: '8c98ac b4c0d0 5c687c e0e8f0' };
Object.defineProperty(GLASS, 'clear', { value: CLEAR }); Object.defineProperty(GLASS, 'lead', { value: LEAD });
for (const [k, g] of [...Object.entries(GLASS), ['clear', CLEAR], ['lead', LEAD]]) { g.pal = pal(g.col); g.light = g.pal[4]; g.gem = facet('M0 -54 L46 -27 L46 27 L0 54 L-46 27 L-46 -27', 8, g.pal, 7 + k.length * 13); }

// Wings in the order in which they are lost last: the hind wings are the safest.
export const ORDER = [2, 3, 0, 1];
export const level = (H, k) => { const i = H.glass.findIndex(g => g?.k === k); return i >= 0 && H.whole[i] ? H.glass[i].lv : 0; };
const partner = (k, H) => PAIRS.map(p => p[0] === k ? [p[1], p[2]] : p[1] === k ? [p[0], p[2]] : null).find(p => p && H.glass.some(g => g?.k === p[0]));

// Three different pieces. What fits your wings comes up more often; the first time there is always something that shows at once.
// Glass you have just found is sure to be among the next three.
export function offer(H, fresh) {
  const own = k => H.glass.find(g => g?.k === k), full = H.glass.every(Boolean), first = H.glass.every(g => !g), pool = Object.keys(GLASS).filter(k => known.has(k) && (own(k)?.lv || 0) < 2), out = []; if (fresh && pool.includes(fresh)) out.push(pool.splice(pool.indexOf(fresh), 1)[0]);
  const w = k => (own(k) ? 1.6 : 1) * (partner(k, H) ? 6 : 1) * (first && !out.length && !['ruby', 'cobalt', 'violet', 'opal', 'zircon', 'pearl', 'moonstone'].includes(k) ? 0 : 1);
  while (out.length < 3 && pool.length) { const s = pool.map(w), t = s.reduce((a, b) => a + b, 0); let r = Math.random() * t, i = 0; while (i < pool.length - 1 && (r -= s[i]) > 0) i++; out.push(pool.splice(i, 1)[0]); }
  if (full) out[2] = 'clear';
  return out.map(k => piece(H, k));
}
// One piece as it is offered: which wing it goes to, and what it does there.
function piece(H, k, strong) {
  const own = q => H.glass.find(g => g?.k === q), full = H.glass.every(Boolean);
  { if (k === 'clear') return { k, lv: 1, slot: 0, name: CLEAR.name, text: CLEAR.say[0], pair: '', over: '' }; if (k === 'lead') return { k, lv: strong ? 2 : 1, slot: -1, name: LEAD.name, text: LEAD.say[strong ? 1 : 0], pair: '', over: '' }; const g = own(k), lv = g || strong ? 2 : 1, slot = g ? H.glass.indexOf(g) : ORDER.find(i => !H.glass[i]) ?? ORDER[3], p = partner(k, H); return { k, lv, slot, name: GLASS[k].name + (lv > 1 ? ', stronger' : ''), text: GLASS[k].say[lv - 1], pair: p && !g ? `With ${GLASS[p[0]].name}, ${p[1]}` : '', over: !g && full ? `Replaces ${GLASS[H.glass[slot].k].name}` : '' }; }
}
// What waits behind a door. The hard one gives more. With four wings full nothing you chose gets thrown out.
export function gift(H, hard, not, new_) {
  const own = k => H.glass.find(g => g?.k === k), full = H.glass.every(Boolean), weak = Object.keys(GLASS).filter(k => own(k)?.lv === 1 && k !== not), fresh = Object.keys(GLASS).filter(k => known.has(k) && !own(k) && k !== not), any = a => a[Math.random() * a.length | 0];
  if (full) return piece(H, weak.length && not !== 'lead' ? (hard || Math.random() < .5 ? any(weak) : 'lead') : weak.length ? any(weak) : 'lead', hard);
  if (new_ && fresh.includes(new_)) return piece(H, new_, hard);
  const fit = fresh.filter(k => partner(k, H)); return piece(H, fit.length && Math.random() < .8 ? any(fit) : any(fresh), hard);
}
