// Input, the few words on screen, and the loop.
import { cl } from './geom.js';
import { paint, use, view, project, unproject, light, setWide, toScreen, fromScreen } from './lamp.js';
import { init, show, fx, stats } from './gfx.js';
import { S, step, draw, slash, title, startWave, startAt, reach, reachTo } from './fight.js';
import { GLASS, PAIRS, ORDER } from './glass.js';
import { W } from './autumn.js';
import { N } from './winter.js';
import { G } from './summer.js';
import { Z } from './dawn.js';
import { P } from './powers.js';
import { nightName, F } from './nights.js';
import { counter, welcome, WHERE } from './count.js';
import { record, setNight, collection, hints } from './house.js';
import { LEVELS, pacer } from './pace.js';
import { set, buildSettings, takeKey, stopWaiting, walk, deedOf, keyName, flyKeys } from './settings.js';
import * as snd from './sound.js';

const $ = i => document.getElementById(i), stage = $('stage'), canvas = $('game');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* storage is off: settings last for this visit */ } } };
const keys = {}; let mouse = null, hover = null, stick = null, padded = false, touch = matchMedia('(pointer: coarse)').matches, pad = { aim: false }, paused = false;
paint('lily'); paint('poppy'); paint('web'); paint('owl'); use('web'); const ok = init(canvas, matchMedia('(pointer: coarse)').matches); if (ok) { use('lily'); show(); } if (!ok) $('hint').textContent = 'Cut needs a browser with WebGL 2.';
light.onLit = () => { if (!view.flat) snd.play('pane'); }; S.night = record.night; title(); setTimeout(snd.prepare, 50);
let muted = store.get('cutMute') === '1'; snd.mute(muted); S.easy = store.get('cutEasy') === '1';

// ---- full screen ----
// On a phone the first touch fills the screen, and you can leave again. An iPhone only does that for a page on the home screen.
const root = document.documentElement, askFull = root.requestFullscreen || root.webkitRequestFullscreen, isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement), standalone = navigator.standalone === true || matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches, iphone = /iPhone|iPod/.test(navigator.userAgent);
let canFull = !!askFull && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled ?? true), leftFull = false; const fullButton = () => { $('m-full').hidden = standalone || (!canFull && !iphone); $('m-full').textContent = isFull() ? 'Leave full screen' : 'Full screen'; }; fullButton();
async function goFull(asked) { if (!canFull || standalone || isFull() || (leftFull && !asked)) return; try { await askFull.call(root, { navigationUI: 'hide' }); } catch { leftFull = true; return; } try { await screen.orientation.lock('landscape'); } catch { /* this device turns by itself, or not at all */ } }
for (const k of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(k, () => { if (!isFull()) leftFull = true; fullButton(); });

// ---- mouse and touch ----
const at = e => { const r = canvas.getBoundingClientRect(); return [fromScreen((e.clientX - r.left) / r.width), (e.clientY - r.top) / r.height]; };
// Touch: the left thumb flies, the right one aims and cuts. Anywhere on the screen counts, also beside the picture.
const flying = () => !['title', 'intro'].includes(S.mode) || (S.finished && S.dawn && !S.nest), THROW = 46;
const ring = $('stick'), knob = $('knob'), setRing = () => { ring.classList.toggle('on', !!stick); if (stick) { ring.style.left = stick.x + 'px'; ring.style.top = stick.y + 'px'; knob.style.transform = `translate(${stick.dx * THROW}px,${stick.dy * THROW}px)`; } else { ring.style.left = ring.style.top = knob.style.transform = ''; } };
const steer = e => { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy); if (d > THROW) { stick.x += dx * (1 - THROW / d); stick.y += dy * (1 - THROW / d); dx *= THROW / d; dy *= THROW / d; } const k = Math.hypot(dx, dy) < 7 ? 0 : 1 / THROW; stick.dx = dx * k; stick.dy = dy * k; setRing(); };
const letGo = () => { mouse = null; stick = null; S.aim = null; setRing(); };
document.addEventListener('pointerdown', e => {
  if (paused || e.button > 0 || e.target.closest('button,#menu')) return; e.preventDefault(); canvas.focus({ preventScroll: true }); snd.start(); touch = e.pointerType === 'touch'; padded = false;
  if (touch && flying() && e.clientX < innerWidth / 2 !== !!set.left) { if (!stick) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; S.flown = 1; setRing(); } return; }
  if (mouse) { if (set.tap && !touch && !mouse.touch) { mouse.p = at(e); cutNow(); } return; } const p = at(e); try { e.target.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ } mouse = { id: e.pointerId, from: p, p, touch }; if (S.H.breath >= 1) snd.play('aim');
});
document.addEventListener('pointermove', e => { if (stick?.id === e.pointerId) steer(e); else if (mouse?.id === e.pointerId || (mouse?.id === 'key' && e.pointerType === 'mouse')) mouse.p = at(e); if (e.pointerType === 'mouse') hover = at(e); });
document.addEventListener('pointercancel', e => { if (stick?.id === e.pointerId) { stick = null; setRing(); } else if (mouse?.id === e.pointerId) { mouse = null; S.aim = null; } });
document.addEventListener('pointerup', e => { if (e.pointerType === 'touch' && !e.target.closest?.('button,#menu')) setTimeout(goFull); snd.start(); if (stick?.id === e.pointerId) { stick = null; setRing(); return; } if (mouse?.id !== e.pointerId) return; mouse.p = at(e); if (!set.tap || mouse.touch) cutNow(); });
const cutNow = () => { const t = mouseAim(); mouse = null; S.aim = null; if (t) slash(...t); };
// The aiming key does what the mouse button does, towards the pointer, or straight ahead when there is none.
const aimKey = down => { if (!down) { if (mouse?.id === 'key' && !set.tap) cutNow(); return; } if (mouse) { if (set.tap && !mouse.touch) cutNow(); return; } snd.start(); touch = padded = false; const H = S.H, p = hover || project(H.x + Math.cos(H.a) * 300, H.y + Math.sin(H.a) * 300); mouse = { id: 'key', from: p, p, touch: false }; if (H.breath >= 1) snd.play('aim'); };
document.addEventListener('contextmenu', e => { if (!e.target.closest('#menu')) e.preventDefault(); });
const mouseAim = () => { if (!mouse) return null; if (!mouse.touch) return unproject(...mouse.p); const dx = (mouse.p[0] - mouse.from[0]) * 16 / 9, dy = mouse.p[1] - mouse.from[1], d = Math.hypot(dx, dy); if (d < .02) return null; const L = cl(d * 2100, 130, reachTo(dx, dy)); return [S.H.x + dx / d * L, S.H.y + dy / d * L]; };

// ---- keys and gamepad ----
const SIDE = { u: 1, l: 1, d: 1, r: 1 }, STEP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  if (takeKey(e.code)) { e.preventDefault(); return; } const deed = paused ? null : deedOf(e.code);
  if (SIDE[deed]) { keys[deed] = 1; e.preventDefault(); } else if (deed === 'aim') { e.preventDefault(); if (!e.repeat) aimKey(true); }
  else if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('set').hidden) settings(false); else if (!e.repeat) pause(!paused); } else if (e.code === 'KeyM') setMute(!muted);
  else if (paused && STEP[e.code]) { e.preventDefault(); walk(panel(), ...STEP[e.code]); }
});
addEventListener('keyup', e => { const deed = deedOf(e.code); if (SIDE[deed]) keys[deed] = 0; else if (deed === 'aim' && !paused) aimKey(false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; letGo(); if (S.mode !== 'title' && !window.__manual) pause(true); });
function readPad() {
  const g = [...(navigator.getGamepads?.() || [])].find(p => p && p.connected); if (!g) return null; const dz = (x, y) => { const m = Math.hypot(x, y); return m < .22 ? [0, 0] : [x, y]; }, L = dz(g.axes[0] || 0, g.axes[1] || 0), Rr = dz(g.axes[2] || 0, g.axes[3] || 0), down = [0, 5, 7].some(i => g.buttons[i]?.pressed), st = g.buttons[9]?.pressed;
  if (down || st || L[0] || L[1] || Rr[0] || Rr[1]) { if (!padded) { padded = true; touch = false; } pad.g = g; } if (paused) return padMenu(g, L, st); pad.nav = null;
  if (st && !pad.st) { pause(true); pad.st = st; pad.a = pad.b = true; return null; } pad.st = st; if (pad.a) { pad.a = down; if (down) return L; }
  if (set.tap) { if (down && !pad.was) pad.on = !pad.on; pad.was = down; } const hold = set.tap ? pad.on : down; const dir = Rr[0] || Rr[1] ? Rr : L[0] || L[1] ? L : pad.dir || [Math.cos(S.H.a), Math.sin(S.H.a)]; const m = Math.hypot(...dir) || 1, t = [S.H.x + dir[0] / m * reachTo(...dir), S.H.y + dir[1] / m * reachTo(...dir)];
  if (hold) { if (!pad.aim) { snd.start(); if (S.H.breath >= 1) snd.play('aim'); } pad.aim = true; pad.dir = dir; S.aim = t; } else if (pad.aim) { pad.aim = false; S.aim = null; const p = pad.dir, q = Math.hypot(...p) || 1; slash(S.H.x + p[0] / q * reachTo(...p), S.H.y + p[1] / q * reachTo(...p)); } return hold && !(Rr[0] || Rr[1]) ? [0, 0] : L;
}
// In a menu: the stick or the cross walks, A chooses, B goes back.
function padMenu(g, L, st) {
  const on = i => g.buttons[i]?.pressed, x = on(14) ? -1 : on(15) ? 1 : Math.abs(L[0]) > .55 && Math.abs(L[0]) > Math.abs(L[1]) ? Math.sign(L[0]) : 0, y = on(12) ? -1 : on(13) ? 1 : !x && Math.abs(L[1]) > .55 ? Math.sign(L[1]) : 0, way = x + ',' + y, now = performance.now();
  if (!x && !y) pad.nav = null; else if (pad.nav !== way || now > pad.next) { pad.next = now + (pad.nav === way ? 110 : 380); pad.nav = way; walk(panel(), x, y); }
  const a = on(0), b = on(1); if (st && !pad.st) { if (!$('set').hidden) settings(false); pause(false); } else if (a && !pad.a) { pad.a = true; stopWaiting(); const e = document.activeElement; if (panel().contains(e)) e.click(); } else if (b && !pad.b) { stopWaiting(); if (!$('set').hidden) settings(false); else pause(false); }
  pad.st = st; pad.a = a; pad.b = b; pad.on = pad.aim = false; return null;
}
// A tap you can feel, as strong as the blow. Small ones only in a gamepad.
S.buzz = v => { if (!set.buzz) return; const t = performance.now(); if (padded) { if (v < 3 || (t < pad.calm && v <= pad.hard)) return; pad.calm = t + 90; pad.hard = v; pad.g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 50 + v * 11, strongMagnitude: Math.min(1, v / 20), weakMagnitude: Math.min(1, v / 12) })?.catch?.(() => {}); } else if (touch && v >= 8) navigator.vibrate?.(Math.round(v * 3)); };
export function input() { const p = readPad(), k = [(keys.r ? 1 : 0) - (keys.l ? 1 : 0), (keys.d ? 1 : 0) - (keys.u ? 1 : 0)]; S.move = p && (p[0] || p[1]) ? p : stick ? [stick.dx, stick.dy] : k; if (mouse) S.aim = mouseAim(); }

// ---- menu ----
const WINGS = ' The gold in your tail shows the cuts you have left, your wings are your lives. Coloured wings carry a power, and lose it when they break. Gentle nights are slower and forgive more. Everything you find in them counts just the same.', HOW = { touch: () => `Your ${set.left ? 'right' : 'left'} thumb flies. Drag with your ${set.left ? 'left' : 'right'} thumb to aim, let go to cut.` + WINGS, keys: () => `${set.tap ? 'Press the mouse button to aim, press again to cut.' : 'Hold the mouse button to aim, let go to cut.'} ${flyKeys()} to fly. With a gamepad: the left stick flies, ${set.tap ? 'press' : 'hold'} A or the right trigger to aim.` + WINGS };
const setMute = v => { muted = v; store.set('cutMute', v ? '1' : '0'); snd.mute(v); showSettings(); };
export function pause(v) { if (S.mode === 'title' && v && !S.finished && !paused && S.letters.length === 0) return; paused = v; $('menu').hidden = !v; $('set').hidden = true; stopWaiting(); stage.classList.toggle('paused', v); snd.hold(v); if (v) { inventory(); nights(); letGo(); fullButton(); $('how').textContent = (touch ? HOW.touch : HOW.keys)(); $('m-go').focus({ preventScroll: true }); } }

// ---- settings ----
const panel = () => $('set').hidden ? $('menu') : $('set');
let heard = 0; const showSettings = buildSettings($('set'), { muted: () => muted || !set.volume, close: () => settings(false), sample: id => { const t = performance.now(); if (id !== 'music' && t > heard) { heard = t + 180; snd.play('shards'); } },
  changed(id) { if (id === 'volume' || id === 'music' || id === 'effects') { if (muted) setMute(false); } apply(); if (id === 'sharp' || id === 'all') size(); if (id === 'buzz') S.buzz(12); } });
function apply() { snd.volumes(set); S.shaky = [0, .25, 1][set.shake]; fx.soft = set.soft; document.body.classList.toggle('lefty', !!set.left); }
// The music plays on while you set how loud it is.
function settings(v) { $('set').hidden = !v; $('menu').hidden = v; stopWaiting(); if (v) { const s = $('set'); s.classList.toggle('touching', touch); s.classList.toggle('buzzing', !!(touch ? navigator.vibrate : [...(navigator.getGamepads?.() || [])].some(p => p?.vibrationActuator))); snd.start(); showSettings(); s.scrollTop = 0; $('s-back').focus({ preventScroll: true }); } else { $('how').textContent = (touch ? HOW.touch : HOW.keys)(); $('m-set').focus({ preventScroll: true }); } snd.hold(!v); }
try { S.taught = JSON.parse(store.get('cutTaught')) || {}; } catch { /* unreadable: teach again */ } S.learn = () => store.set('cutTaught', JSON.stringify(S.taught));
apply(); setMute(muted); $('m-set').onclick = () => settings(true);
const easy = () => $('m-easy').textContent = S.easy ? 'Gentle nights on' : 'Gentle nights off'; easy(); $('m-easy').onclick = () => { S.easy = !S.easy; store.set('cutEasy', S.easy ? '1' : '0'); easy(); if (S.easy && S.mode !== 'title') S.H.lead = Math.max(S.H.lead || 0, 2); inventory(); };
$('m-go').onclick = () => pause(false);
$('m-again').onclick = () => { pause(false); S.finished = false; S.got = []; title(); S.night = record.night; };
[['m-summer', 'poppy'], ['m-autumn', 'web'], ['m-winter', 'owl'], ['m-dawn', 'dawn']].forEach(([id, n]) => { $(id).onclick = () => { snd.start(); pause(false); S.finished = false; startAt(n); }; });
$('m-full').onclick = () => { if (!canFull) { $('m-full').textContent = 'Tap Share, then Add to Home Screen'; return; } if (isFull()) { leftFull = true; (document.exitFullscreen || document.webkitExitFullscreen).call(document); } else { leftFull = false; goFull(true); } };
$('pause').onclick = () => pause(true);

// ---- counting how runs go: see count.js ----
const where = window.__manual && window.__where || WHERE, allowed = where && (window.__manual || welcome()); let counted = store.get('cutStats') !== '0';
const tally = counter({ S, where, wanted: () => allowed && counted, how: () => ({ by: touch ? 'touch' : padded ? 'pad' : 'mouse', hand: matchMedia('(pointer: coarse)').matches ? 1 : 0, sharp: set.sharp ? [0, 0, 3][set.sharp] : pace.level }) });
const countLine = () => { $('m-count').hidden = !allowed; $('m-count-t').textContent = counted ? 'Cut counts anonymously how runs go, to make the game better.' : 'Your runs are not counted.'; $('m-count-b').textContent = counted ? 'Turn off' : 'Turn on'; }; countLine();
$('m-count-b').onclick = () => { counted = !counted; store.set('cutStats', counted ? '1' : '0'); if (!counted) tally.stop(); countLine(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) tally.leave(); }); addEventListener('pagehide', () => tally.leave());

// Every night you have won opens the next one.
function nights() { const box = $('m-night'), n = Math.min(9, record.nights + 1); box.hidden = n < 2; box.replaceChildren(Object.assign(document.createElement('span'), { textContent: 'Night' }), ...[...Array(n)].map((_, i) => { const b = document.createElement('button'); b.textContent = i + 1; b.setAttribute('aria-pressed', S.night === i + 1); b.onclick = () => { setNight(i + 1); pause(false); S.finished = false; S.got = []; title(); S.night = i + 1; }; return b; }), Object.assign(document.createElement('span'), { id: 'm-rule', textContent: nightName(S.night) })); }

// ---- words ----
const lostLine = L => { const k = L.boss - 1, cuts = L.boss === 1 ? 'one cut' : L.boss + ' cuts'; return !L.boss ? `${L.season ? L.season + ', wave' : 'Wave'} ${L.wave} of ${L.of}, ${Math.round(L.lit * 100)}% of the lamp lit` : { dawn: k ? `The Snuffer got you, with ${k === 1 ? 'one finger' : k + ' fingers'} left` : 'The Snuffer got you, with only the bell left', poppy: `The mantis got you, with ${cuts} to go`, owl: `The owl got you, with ${cuts} to go`, web: `The spider got you, with ${k || 'no'} legs left`, lily: k ? `The carp got you, with ${L.boss} pieces left` : 'The carp got you, with only its head left' }[L.name]; };
const found = () => { const n = S.got.map(k => GLASS[k].name), l = n.length > 5 ? [...n.slice(0, 4), `${n.length - 4} more`] : n; return n.length ? `New glass: ${l.join(', ').replace(/, ([^,]*)$/, ' and $1')}\n` : ''; };
let shown = '';
const hint = () => { const h = hints(); return h.length ? `For new wing glass: ${low(h[(S.deaths + S.hits) % Math.min(3, h.length)])}\n` : ''; }, low = s => s[0].toLowerCase() + s.slice(1);
function words() { let s = S.say?.s || ''; if (S.mode === 'title') s = S.lost ? `${lostLine(S.lost)}\n${found() || hint()}${S.fails >= 2 && !S.easy ? 'Too fast? Turn on gentle nights in the menu' : 'Cut the word above to go again'}` : S.finished ? `${Math.floor(S.time / 60)}:${String(Math.floor(S.time % 60)).padStart(2, '0')} · longest chain ${S.best} · hit ${S.hits === 1 ? 'once' : S.hits + ' times'}\n${S.nest ? 'You are back in the picture, and the lamp is whole' : S.dawn ? 'Fly back into your place in the picture, or stay loose' : ''}\nCut the word to go outside` : S.sky ? `The night is over\n${found()}${S.night > 1 ? `Cut the word for night ${S.night}: ${nightName(S.night)}` : 'Cut the word to go again'}` : S.night > 1 ? `Night ${S.night}: ${nightName(S.night)}\nCut the word to begin` : touch ? `You cut in a line from yourself\nDrag to aim through the word, let go${iphone && !standalone && !canFull ? '\nFor full screen: Share, then Add to Home Screen' : ''}` : padded ? `You cut in a line from yourself\n${set.tap ? 'Press' : 'Hold'} A, aim through the word, ${set.tap ? 'press again' : 'let go'}` : `You cut in a line from yourself to the pointer\n${set.tap ? 'Press the mouse button, aim through the word, press again' : 'Hold the mouse button, aim through the word, let go'}`; else if (!S.say?.keep && S.mode === 'play' && !S.lamp && S.wave === 0 && S.time < 11 && S.time > 4.2) s = touch ? 'Fly with your left thumb, cut with your right' : padded ? 'Fly with the left stick' : `Fly with ${flyKeys()}`;
  stage.classList.toggle('thumbs', touch && flying() && !paused); $('stick').classList.toggle('rest', touch && !S.flown && S.mode === 'play' && S.time > 1.2 && !paused); if (s !== shown) { shown = s; const h = $('hint'); h.classList.remove('on'); if (s) setTimeout(() => { if (shown === s) { h.textContent = s; h.classList.toggle('home', view.flat === 2); h.classList.add('on'); } }, h.textContent ? 260 : 0); } }

// The three pieces on offer, each with its words under it.
const tags = [...$('offers').children]; let tagged = '', tagW = 0;
// Words never run into each other or off the screen: the middle one stays where it is as long as it can.
function spread(c, w) { const n = c.length, m = n >> 1; for (let i = m + 1; i < n; i++) c[i] = Math.max(c[i], c[i - 1] + w); for (let i = m - 1; i >= 0; i--) c[i] = Math.min(c[i], c[i + 1] - w); if (n) { c[n - 1] = Math.min(c[n - 1], 1 - w / 2); for (let i = n - 2; i >= 0; i--) c[i] = Math.min(c[i], c[i + 1] - w); c[0] = Math.max(c[0], w / 2); for (let i = 1; i < n; i++) c[i] = Math.max(c[i], c[i - 1] + w); } return c; }
function offers() {
  const key = S.offers.map(o => (o.pic || '') + o.k + o.lv).join(); $('offers').classList.toggle('doors', S.mode === 'doors'); if (key !== tagged) { tagged = key; tags.forEach((el, i) => { const o = S.offers[i]; el.hidden = !o; if (!o) return; el.replaceChildren(...[['b', o.name], ['span', o.text], ['i', o.pair], ['em', o.over]].filter(x => x[1]).map(([t, x]) => { const n = document.createElement(t); n.textContent = x; return n; })); el.style.setProperty('--c', css(o.k)); }); tagW = tags[0].offsetWidth / (stage.clientWidth || 1); }
  const A = S.aim, H = S.H; let best = null, m = S.offers[0]?.r || 74; for (const o of S.offers) { o.on = false; if (A) { const dx = A[0] - H.x, dy = A[1] - H.y, L = Math.hypot(dx, dy) || 1, k = cl(L, 130, reach()) + 46, u = cl(((o.x - H.x) * dx + (o.y - H.y) * dy) / L, 0, k), d = o.r ? Math.abs(H.x + dx / L * cl((o.x - H.x) / (dx / L || 1e-6), 0, k) - o.x) : Math.hypot(H.x + dx / L * u - o.x, H.y + dy / L * u - o.y); if (d < m) { m = d; best = o; } } } if (best) best.on = true;
  const at = S.offers.map(o => project(o.x, o.ly ?? o.y + 78)), c = spread(at.map(p => toScreen(p[0])), tagW); S.offers.forEach((o, i) => { const v = at[i][1], e = tags[i].style; e.left = c[i] * 100 + '%'; e.top = v * 100 + '%'; e.opacity = cl(o.t * 3, 0, 1) * (best && best !== o ? .78 : 1); });
}
const css = k => k === 'onyx' ? '#d8b25a' : `rgb(${GLASS[k].light.map(v => Math.round((v * .75 + .25) * 255))})`;
// In the menu: what is in your wings now, the safest first.
function inventory() {
  const H = S.H, out = []; for (const i of ORDER) { const g = H.glass[i]; if (!g) continue; const li = document.createElement('li'), b = document.createElement('b'); b.textContent = GLASS[g.k].name; b.style.color = css(g.k); li.append(b, ` ${GLASS[g.k].say[g.lv - 1]}${H.whole[i] ? '' : '. Broken now'}`); out.push(li); }
  if (H.lead) { const li = document.createElement('li'), b = document.createElement('b'); b.textContent = 'Lead'; b.style.color = css('lead'); li.append(b, ` ${GLASS.lead.say[H.lead > 1 ? 1 : 0]}`); out.push(li); }
  for (const [a, b, s] of PAIRS) if (H.glass.some(g => g?.k === a) && H.glass.some(g => g?.k === b)) { const li = document.createElement('li'), n = document.createElement('b'); n.textContent = `${GLASS[a].name} and ${GLASS[b].name}`; li.append(n, ` ${s[0].toUpperCase()}${s.slice(1)}`); out.push(li); } if (S.mode === 'title') {
    const { have, miss } = collection(), li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('span'); b.textContent = `${have.length} kinds of glass`; have.forEach((k, i) => { const x = document.createElement('span'); x.textContent = GLASS[k].name; x.style.color = css(k); p.append(i ? ', ' : '', x); }); li.append(b, p); out.push(li);
    const hid = hints(); if (miss.length || hid.length) { const l2 = document.createElement('li'), c = document.createElement('b'); c.textContent = `${miss.length + hid.length} still hidden`; l2.append(c, ...[miss.length && `Relight ${miss.join(', ').replace(/, ([^,]*)$/, ' and $1')} to find ${miss.length > 1 ? 'them' : 'it'}`, ...hid.slice(0, 3)].filter(Boolean).map(x => Object.assign(document.createElement('span'), { textContent: x, className: 'hint' }))); out.push(l2); }
  }
  $('mine').replaceChildren(...out); $('mine').hidden = !out.length;
}

// ---- loop ----
// The level of sharpness this device needs is kept for the next time.
const pace = pacer(cl(Math.round(+store.get('cutSharp')) || 0, 0, 3)); const size = () => { tagged = ''; const w = Math.round(cl(canvas.clientWidth * Math.min(2, devicePixelRatio || 1), 640, 2560) * LEVELS[set.sharp ? [0, 0, 3][set.sharp] : pace.level]), h = Math.round(w * canvas.clientHeight / (canvas.clientWidth || 1)) || Math.round(w * 9 / 16); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; setWide(w / h); if (paused) draw(); } }; new ResizeObserver(size).observe(canvas); size();
let last = 0, owed = 0;
function frame(t) {
  if (window.__manual) return; requestAnimationFrame(frame); const raw = t - last; last = t; if (!paused && !set.sharp && pace.tick(raw, !['play', 'boss'].includes(S.mode))) { size(); store.set('cutSharp', pace.level); } if (pace.skip && !set.sharp) { owed += raw; return; }
  const ms = raw + owed, even = pace.half && !set.sharp ? pace.period * 2 : pace.period; owed = 0; if (paused) readPad(); else input(); if (paused) return; tally.tick(ms / 1000); step(Math.min(.033, (Math.abs(ms - even) < 2.5 ? even : ms) / 1000)); offers(); draw(); words();
}
if (ok) requestAnimationFrame(frame);
if (window.__manual) window.cut = { tally, S, step, draw, slash, input, words, offers, pause, title, startWave, light, view, project, fx, stats, snd, use, show, startAt, record, W, N, G, Z, F, P };
