// What you can set, where it is kept, and the screen it is set on. Also walking through menus with arrow keys or a gamepad.
import { cl } from './geom.js';
const BASE = { volume: 10, music: 10, effects: 10, shake: 2, soft: 0, sharp: 0, buzz: 1, tap: 0, left: 0, keys: { u: 'KeyW', l: 'KeyA', d: 'KeyS', r: 'KeyD', aim: 'Space' } };
const copy = o => JSON.parse(JSON.stringify(o)), num = (v, d, top) => Number.isInteger(v) && v >= 0 && v <= top ? v : d;
export const set = copy(BASE);
try {
  const r = JSON.parse(localStorage.getItem('cutSettings')) || { shake: localStorage.getItem('cutCalm') === '1' ? 1 : 2 };
  for (const k in BASE) if (k !== 'keys') set[k] = num(r[k], BASE[k], k === 'volume' || k === 'music' || k === 'effects' ? 10 : k === 'shake' || k === 'sharp' ? 2 : 1); for (const k in BASE.keys) if (typeof r.keys?.[k] === 'string') set.keys[k] = r.keys[k];
} catch { /* storage is off or broken: the usual settings */ }
const save = () => { try { localStorage.setItem('cutSettings', JSON.stringify(set)); } catch { /* storage is off: for this visit */ } };

// ---- names of keys, as they are printed on this keyboard ----
let layout = null; navigator.keyboard?.getLayoutMap?.().then(m => { layout = m; shown?.(); }, () => {}); let shown = null;
const NAMES = { Space: 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace' };
export const keyName = c => NAMES[c] || (layout?.get(c) || c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ')).replace(/^./, x => x.toUpperCase());
export const flyKeys = () => ['u', 'l', 'd', 'r'].map(k => keyName(set.keys[k])).join(' ');
// What a key does now. The arrow keys always fly, unless you gave them another task.
const ARROWS = { ArrowUp: 'u', ArrowLeft: 'l', ArrowDown: 'd', ArrowRight: 'r' };
export const deedOf = code => Object.keys(set.keys).find(k => set.keys[k] === code) || ARROWS[code];

// ---- the screen ----
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let waiting = null;                                           // the key you are choosing
export function buildSettings(box, { changed, muted, sample, close }) {
  const all = []; const row = (to, name, id) => { const r = el('div', 'row'), l = el('span', 'name', name); l.id = 's-' + id; r.append(l); to.append(r); return r; };
  const bar = (to, id, name) => { const r = row(to, name, id), p = el('div', 'panes ' + id), i = el('input'); i.type = 'range'; i.min = 0; i.max = 10; i.step = 1; i.setAttribute('aria-labelledby', 's-' + id); for (let k = 0; k < 10; k++) p.append(el('i')); p.append(i); r.append(p); i.oninput = () => { set[id] = +i.value; save(); changed(id); show(); sample(id); }; all.push(() => { i.value = set[id]; p.classList.toggle('mute', muted()); [...p.children].slice(0, 10).forEach((x, k) => x.classList.toggle('lit', k < set[id])); }); return r; };
  const pick = (to, id, name, words) => { const r = row(to, name, id), g = el('div', 'pick'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 's-' + id); words.forEach((w, k) => { const b = el('button', '', w); b.onclick = () => { set[id] = k; save(); changed(id); show(); }; g.append(b); all.push(() => b.setAttribute('aria-pressed', set[id] === k)); }); r.append(g); return r; };
  const col = name => { const c = el('section'); c.append(el('h2', '', name)); cols.append(c); return c; }, cols = el('div', 'cols');
  const a = col('Sound'); bar(a, 'volume', 'Volume'); bar(a, 'music', 'Music'); bar(a, 'effects', 'Effects');
  const b = col('Picture'); pick(b, 'shake', 'Screen shake', ['Off', 'Low', 'Full']); pick(b, 'soft', 'Flashes', ['Full', 'Soft']); pick(b, 'sharp', 'Sharpness', ['Auto', 'High', 'Low']);
  const c = col('Controls'); pick(c, 'tap', 'Aim', ['Hold, let go', 'Press twice']).classList.add('not-touch'); pick(c, 'left', 'Fly with', ['Left thumb', 'Right thumb']).classList.add('touch'); pick(c, 'buzz', 'Vibration', ['Off', 'On']).classList.add('can-buzz');
  const keys = row(c, 'Keys', 'keys'), g = el('div', 'keys'); keys.classList.add('not-touch'); keys.append(g);
  for (const [k, w] of [['u', 'Up'], ['l', 'Left'], ['d', 'Down'], ['r', 'Right'], ['aim', 'Aim']]) { const q = el('button'), n = el('b'); q.append(el('span', '', w), n); q.onclick = () => { waiting = k; show(); }; g.append(q); all.push(() => { n.textContent = waiting === k ? 'Press a key' : keyName(set.keys[k]); q.classList.toggle('wait', waiting === k); }); }
  const end = el('div', 'end'), back = el('button', '', 'Back'), reset = el('button', 'quiet', 'Reset settings'); back.id = 's-back'; back.onclick = close; reset.onclick = () => { Object.assign(set, copy(BASE)); save(); waiting = null; changed('all'); show(); }; end.append(back, reset); box.replaceChildren(cols, end);
  const show = () => all.forEach(f => f()); shown = show; show(); return show;
}
// While a key is being chosen every key press comes here. Two tasks never share a key: they swap.
export function takeKey(code) {
  if (!waiting) return false; if (code !== 'Escape') { const old = Object.keys(set.keys).find(k => set.keys[k] === code); if (old) set.keys[old] = set.keys[waiting]; set.keys[waiting] = code; save(); } waiting = null; shown?.(); return true;
}
export const stopWaiting = () => { if (waiting) { waiting = null; shown?.(); } };

// ---- walking through a menu: to the nearest thing in that direction ----
export function walk(box, dx, dy) {
  const now = document.activeElement, list = [...box.querySelectorAll('button,input,a')].filter(e => e.offsetParent && !e.disabled); if (!list.length) return; if (!box.contains(now) || now === box) { list[0].focus(); return; }
  if (dx && now.type === 'range') { const v = cl(+now.value + dx, 0, 10); if (v !== +now.value) { now.value = v; now.dispatchEvent(new Event('input')); } return; }
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.right]; }, [x0, y0, x1] = mid(now); let best = null, m = 1e9;
  for (const e of list) { if (e === now) continue; const [a, y, b] = mid(e), along = dx ? (dx > 0 ? a - x0 : x1 - b) : (y - y0) * dy, off = dx ? Math.abs(y - y0) * 4 : Math.max(0, a - x1, x0 - b) * 2 + Math.abs(a - x0) * .12; if (along < 6) continue; if (dx && Math.abs(y - y0) > 60) continue; const d = along + off; if (d < m) { m = d; best = e; } }
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}
