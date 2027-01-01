// Counts how a run goes, to make the game better. It does not know whose run it is: no name, nothing kept on your device,
// nothing that links one visit to the next. privacy.html says the same in plain words, stats/ receives it.
// The address of the receiver. Without one nothing is counted.
export const WHERE = 'https://cut-stats.github-a19.workers.dev';
const HOME = 'flwe.nl', PLACES = ['lily', 'poppy', 'web', 'owl', 'dawn'], one = x => Math.round(x * 10) / 10;

export function counter({ S, how, wanted, where = WHERE, now = () => performance.now() / 1000 }) {
  let run = null, nth = 0, lost = -1, seg = null, offer = null, frames = 0, secs = 0, slow = 0;
  const on = () => !!where && wanted();
  const place = () => PLACES[S.lamp] + (S.mode === 'boss' ? '!' : S.wave + 1);
  const post = end => {
    if (!run || !on() || (run.t < 5 && !run.hit.length)) return; run.n++;
    const body = JSON.stringify({ ...run, ...how(), easy: S.easy ? 1 : 0, end, at: seg ? seg[0] : run.at, t: one(run.t), seg: run.seg.map(([p, t, h]) => [p, one(t), h]), fps: secs > 3 ? Math.round(frames / secs) : 0, slow: frames ? Math.round(slow / frames * 100) : 0 });
    try { if (!navigator.sendBeacon?.(where + '/run', body)) fetch(where + '/run', { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => {}); } catch { /* counting never gets in the way of playing */ }
  };
  const close = end => { post(end); run = null; };
  const notes = {
    // The id lives as long as the run does: a report sent twice must not count twice.
    start(from, night) { close('again'); nth++; seg = offer = null; frames = secs = slow = 0; run = { v: 1, id: [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''), n: 0, from, night, nth, gap: lost < 0 ? -1 : Math.min(600, one(now() - lost)), t: 0, at: '', seg: [], hit: [], pick: [], door: [], cuts: 0, miss: 0, dry: 0 }; lost = -1; },
    title() { close('again'); },
    end(how) { if (how === 'lost') lost = now(); close(how); },
    hit(by, wings) { if (!run || run.hit.length >= 120) return; run.hit.push([place(), by || 'other', wings, one(run.t)]); if (seg) seg[2]++; },
    cut(n) { if (run && (S.mode === 'play' || S.mode === 'boss')) { run.cuts++; if (!n) run.miss++; } },
    dry() { if (run) run.dry++; },
    offer(ks) { offer = ks; },
    pick(k) { if (run && offer && run.pick.length < 40) run.pick.push([...offer, k]); offer = null; },
    door(pics, pic, hard, k) { if (run && run.door.length < 6) run.door.push([...pics, pic, hard, k]); },
  };
  S.note = (k, ...a) => { try { notes[k]?.(...a); } catch { run = null; } };
  return {
    // Every frame: the seconds since the last one.
    tick(dt) { if (!run || (S.mode !== 'play' && S.mode !== 'boss')) return; const p = place(); if (!seg || seg[0] !== p) { if (run.seg.length >= 60) return; run.seg.push(seg = [p, 0, 0]); } seg[1] += Math.min(dt, .25); run.t += Math.min(dt, .25); if (dt < .25) { frames++; secs += dt; if (dt > .025) slow++; } },
    // The page goes away, perhaps for good. If the run goes on after all, its next report replaces this one.
    leave() { post('left'); },
    stop() { run = null; }, on,
  };
}
// Only on the real site, never for a robot, and not for someone whose browser says no.
export const welcome = () => location.hostname === HOME && !navigator.webdriver && !navigator.globalPrivacyControl && navigator.doNotTrack !== '1';
