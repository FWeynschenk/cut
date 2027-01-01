// Keeps the game smooth. It watches how long every picture takes, and when too many come late it draws a little less sharply.
// On a screen faster than 60 pictures a second it first gives up the extra ones. It looks for more sharpness again only in a quiet moment.
export const LEVELS = [1, .88, .77, .67, .58, .5];
export function pacer(level = 0, top = 0) {
  const P = { level, half: false, period: 16.7, skip: false }; let n = 0, sum = 0, late = 0, bad = 0, good = 0, rest = 2, wait = 20, pause = 90, tried = -1, before = 0, from = -1, stuck = 0, acc = 0, lows = [];
  const clear = () => { n = sum = late = 0; };
  // ms since the last call, and whether this is a quiet moment. True when the level has changed.
  P.tick = (ms, quiet) => {
    if (ms > 250) { clear(); rest = 1; return false; }                                          // the page was away
    lows.push(ms); if (lows.length > 40) { P.period = Math.max(5.5, Math.min(34, [...lows].sort((a, b) => a - b)[8])); lows = []; }
    if (P.half) { acc += ms; P.skip = acc < P.period * 1.5; if (P.skip) return false; ms = acc; acc = 0; } else P.skip = false;
    if (rest > 0) { rest -= ms / 1000; clear(); return false; }
    const aim = P.half ? P.period * 2 : Math.min(16.7, P.period); n++; sum += ms; if (ms > aim * 1.45) late++; if (sum < 1000) return false;
    const avg = sum / n, over = late / n > .07 || avg > aim * 1.12, tight = avg > aim * 1.5; clear(); stuck = Math.max(0, stuck - 1);
    if (over) { good = 0; bad += tight ? 2 : 1; } else { if (!quiet) good++; bad = 0; if (tried >= 0 && good > 8) { tried = -1; wait = 20; } from = -1; }
    if (bad >= 2 && !stuck) {
      bad = 0; if (P.period < 10.5 && !P.half) { P.half = true; acc = 0; rest = .5; return false; }
      if (from < 0) { from = P.level; before = avg; }
      if (P.level - from >= 2 && avg > before * .93) { P.level = from; from = -1; stuck = pause; pause = Math.min(900, pause * 2); rest = .6; return true; }   // less sharpness does not help here, so give it back
      if (P.level < LEVELS.length - 1) { if (tried === P.level) { wait = Math.min(240, wait * 2); tried = -1; } P.level++; rest = .6; return true; }
    }
    if (quiet && good >= wait && P.level > top) { P.level--; tried = P.level; good = 0; rest = .6; return true; }
    return false;
  };
  return P;
}
