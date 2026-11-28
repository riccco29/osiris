// Règles du Rami partagées par le serveur et les manettes : validation des combinaisons.
export const J = (c) => !!c.j;
export const rankPts = (r) => (r === 0 ? 11 : r >= 9 ? 10 : r + 1);

/** Analyse une combinaison : brelan/carré (même rang, couleurs différentes) ou suite (même couleur, valeurs consécutives). */
export function analyze(cards) {
  if (cards.length < 3 || cards.length > 14) return null;
  const jokers = cards.filter(J).length;
  const reals = cards.filter((c) => !J(c));
  if (reals.length < 2) return null;
  // Brelan / carré
  if (reals.every((c) => c.r === reals[0].r) && cards.length <= 4) {
    const suits = new Set(reals.map((c) => c.s));
    if (suits.size === reals.length) {
      const pts = rankPts(reals[0].r) * cards.length;
      return { kind: 'set', pts, seq: [...reals, ...cards.filter(J)].map((c) => ({ c, v: reals[0].r + 1 })) };
    }
  }
  // Suite
  if (reals.every((c) => c.s === reals[0].s)) {
    const ranks = reals.map((c) => c.r);
    if (new Set(ranks).size !== ranks.length) return null;
    let best = null;
    const options = ranks.includes(0) ? [false, true] : [false];
    for (const aceHigh of options) {
      const vals = ranks.map((r) => (r === 0 ? (aceHigh ? 14 : 1) : r + 1)).sort((a, b) => a - b);
      const min = vals[0];
      const max = vals.at(-1);
      const n = cards.length;
      if (max - min + 1 > n || n > 14) continue;
      let lo = min;
      let hi = min + n - 1;
      if (hi < max) { hi = max; lo = hi - n + 1; }
      if (hi > 14) { hi = 14; lo = hi - n + 1; }
      if (lo < 1) continue;
      // les jokers comblent les trous puis prolongent
      const have = new Set(vals);
      const used = [];
      let jk = jokers;
      for (let v = lo; v <= hi; v++) {
        if (have.has(v)) used.push({ v, real: true });
        else { if (jk <= 0) { used.length = 0; break; } jk--; used.push({ v, real: false }); }
      }
      if (used.length !== n) continue;
      const point = (v) => (v === 14 ? 11 : v === 1 ? 1 : Math.min(10, v));
      const pts = used.reduce((a, u) => a + point(u.v), 0);
      const realByV = new Map(reals.map((c) => [c.r === 0 ? (aceHigh ? 14 : 1) : c.r + 1, c]));
      const jokerCards = cards.filter(J);
      let ji = 0;
      const seq = used.map((u) => ({ c: u.real ? realByV.get(u.v) : jokerCards[ji++], v: u.v }));
      if (!best || pts > best.pts) best = { kind: 'run', pts, seq };
    }
    return best;
  }
  return null;
}

