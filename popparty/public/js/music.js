// Petites musiques de fond générées en direct (WebAudio) : aucun fichier audio, tout fonctionne hors ligne.
// Chaque « style » est une boucle de 4 mesures (accords + basse + arpège + mélodie + batterie légère).
import { getAudio, sfx } from '/js/common.js';

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixo: [0, 2, 4, 5, 7, 9, 10],
  phryg: [0, 1, 3, 5, 7, 8, 10],
};
const PENT = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

// k = grosse caisse, s = caisse claire, h = charleston : 16 pas par mesure ('x' = frappe, '.' = silence)
const STYLES = {
  lobby: { bpm: 92, root: 57, scale: 'major', prog: [0, 5, 3, 4], k: 'x.......x.......', s: '................', h: '..x...x...x...x.', bass: 'x.....x.x.......', arp: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 3], lead: 'pent', leadVol: 0.05, pad: 0.05, wave: 'triangle', vol: 0.8 },
  party: { bpm: 122, root: 60, scale: 'major', prog: [0, 4, 5, 3], k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: 'x..x..x.x..x..x.', arp: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 3, 2], lead: 'pent', leadVol: 0.07, pad: 0.04, wave: 'square', vol: 0.75 },
  action: { bpm: 142, root: 52, scale: 'minor', prog: [0, 5, 2, 6], k: 'x...x...x...x...', s: '....x.......x...', h: 'xxxxxxxxxxxxxxxx', bass: 'x.xxx.xxx.xxx.xx', arp: [0, 1, 2, 3, 2, 1, 2, 3, 0, 1, 2, 3, 2, 1, 2, 3], lead: 'pent', leadVol: 0.05, pad: 0.03, wave: 'sawtooth', vol: 0.7 },
  race: { bpm: 152, root: 50, scale: 'dorian', prog: [0, 3, 0, 6], k: 'x..xx..xx..xx..x', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: 'xx.xxx.xxx.xxx.x', arp: [0, 2, 1, 2, 3, 2, 1, 2, 0, 2, 1, 2, 3, 2, 1, 2], lead: 'pent', leadVol: 0.05, pad: 0.03, wave: 'sawtooth', vol: 0.7 },
  cozy: { bpm: 102, root: 55, scale: 'mixo', prog: [0, 3, 0, 4], k: 'x.....x.........', s: '....x.......x...', h: '..x..x..x..x..x.', bass: 'x.....x.x.....x.', arp: [0, 1, 2, 4, 2, 1, 0, 1, 0, 1, 2, 4, 2, 1, 2, 1], lead: 'pent', leadVol: 0.06, pad: 0.04, wave: 'triangle', vol: 0.8 },
  think: { bpm: 78, root: 53, scale: 'minor', prog: [0, 5, 3, 4], k: '................', s: '................', h: '....x.......x...', bass: 'x.......x.......', arp: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2], lead: 'pent', leadVol: 0.04, pad: 0.06, wave: 'sine', vol: 0.8 },
  mystery: { bpm: 70, root: 48, scale: 'phryg', prog: [0, 1, 0, 6], k: 'x.......x.......', s: '................', h: '..............x.', bass: 'x...............', arp: [0, 3, 2, 3, 0, 3, 2, 3, 0, 3, 2, 3, 0, 3, 4, 3], lead: 'pent', leadVol: 0.04, pad: 0.07, wave: 'triangle', vol: 0.75 },
  western: { bpm: 100, root: 52, scale: 'minor', prog: [0, 6, 0, 4], k: 'x..x..x.x..x..x.', s: '....x.......x...', h: '................', bass: 'x..x..x.x..x..x.', arp: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2], lead: 'pent', leadVol: 0.07, pad: 0.03, wave: 'square', vol: 0.75 },
  board: { bpm: 112, root: 57, scale: 'major', prog: [0, 3, 4, 0], k: 'x.......x.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: 'x...x...x...x...', arp: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 3], lead: 'pent', leadVol: 0.06, pad: 0.04, wave: 'triangle', vol: 0.8 },
  casino: { bpm: 104, root: 55, scale: 'dorian', prog: [0, 3, 1, 4], k: 'x.....x.x.......', s: '....x.......x...', h: '..x.x.x...x.x.x.', bass: 'x.x.x.x.x.x.x.x.', arp: [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 1, 2, 3, 2], lead: 'pent', leadVol: 0.05, pad: 0.05, wave: 'triangle', vol: 0.75 },
  arcade: { bpm: 132, root: 55, scale: 'major', prog: [0, 4, 3, 5], k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', bass: 'x.x.x.x.x.x.x.x.', arp: [0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 5], lead: 'pent', leadVol: 0.07, pad: 0.03, wave: 'square', vol: 0.7 },
  chill: { bpm: 84, root: 57, scale: 'mixo', prog: [0, 5, 3, 4], k: 'x.....x.........', s: '........x.......', h: '..x...x...x...x.', bass: 'x.....x.x.......', arp: [0, 2, 1, 2, 4, 2, 1, 2, 0, 2, 1, 2, 4, 2, 3, 2], lead: 'pent', leadVol: 0.045, pad: 0.07, wave: 'sine', vol: 0.8 },
  zen: { bpm: 66, root: 52, scale: 'major', prog: [0, 3, 0, 4], k: '................', s: '................', h: '....x...........', bass: 'x...............', arp: [0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 2, 0, 2, 4, 2], lead: 'pent', leadVol: 0.04, pad: 0.08, wave: 'sine', vol: 0.8 },
  night: { bpm: 90, root: 50, scale: 'minor', prog: [0, 3, 5, 4], k: 'x.....x.......x.', s: '....x.......x...', h: '..x...x...x...x.', bass: 'x.....x.x.....x.', arp: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1], lead: 'pent', leadVol: 0.05, pad: 0.07, wave: 'sine', vol: 0.75 },
};

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed) {
  let a = 0;
  for (const c of seed) a = (a * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let enabled = true;
try {
  const saved = localStorage.getItem('pp_music');
  enabled = saved === null ? !document.documentElement.classList.contains('lite') : saved !== '0';
} catch { /* stockage indisponible */ }

let cur = null; // { name, spec, timer, next, step, out, melody }
let noiseBuf = null;

function chordNotes(spec, deg) {
  const sc = SCALES[spec.scale];
  const note = (d) => spec.root + sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  return [note(deg), note(deg + 2), note(deg + 4), note(deg + 6)];
}

function makeMelody(name, spec) {
  // une mélodie de 4 mesures (pentatonique), générée une fois pour toutes pour que la boucle soit stable
  const r = rng(name);
  const pent = PENT[spec.scale === 'major' || spec.scale === 'mixo' ? 'major' : 'minor'];
  const bars = [];
  for (let b = 0; b < spec.prog.length; b++) {
    const steps = [];
    for (let s = 0; s < 16; s++) {
      const strong = s % 4 === 0;
      if (r() < (strong ? 0.55 : 0.22)) steps.push(spec.root + 12 + pent[Math.floor(r() * pent.length)] + (r() < 0.2 ? 12 : 0));
      else steps.push(null);
    }
    bars.push(steps);
  }
  return bars;
}

function noiseBuffer(a) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = a.createBuffer(1, a.sampleRate * 0.5, a.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

function voice(a, out, { f, t, dur, type, vol, atk = 0.01, lp = 0 }) {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (lp) {
    const fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = lp;
    o.connect(fl);
    node = fl;
  }
  node.connect(g).connect(out);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function drum(a, out, kind, t, vol) {
  if (kind === 'k') {
    const o = a.createOscillator();
    const g = a.createGain();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol * 1.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.25);
    return;
  }
  const src = a.createBufferSource();
  src.buffer = noiseBuffer(a);
  const fl = a.createBiquadFilter();
  fl.type = kind === 's' ? 'bandpass' : 'highpass';
  fl.frequency.value = kind === 's' ? 1800 : 7000;
  const g = a.createGain();
  g.gain.setValueAtTime(kind === 's' ? vol * 1.1 : vol * 0.5, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 's' ? 0.14 : 0.05));
  src.connect(fl).connect(g).connect(out);
  src.start(t);
  src.stop(t + 0.2);
}

function scheduleStep(a, c, t) {
  const sp = c.spec;
  const s = c.step % 16;
  const bar = Math.floor(c.step / 16) % sp.prog.length;
  const deg = sp.prog[bar];
  const notes = chordNotes(sp, deg);
  const v = sp.vol;
  if (sp.k[s] === 'x') drum(a, c.out, 'k', t, 0.09 * v);
  if (sp.s[s] === 'x') drum(a, c.out, 's', t, 0.07 * v);
  if (sp.h[s] === 'x') drum(a, c.out, 'h', t, 0.05 * v);
  const stepDur = 60 / sp.bpm / 4;
  if (sp.bass[s] === 'x') voice(a, c.out, { f: mtof(notes[0] - 12), t, dur: stepDur * 2.2, type: 'triangle', vol: 0.16 * v, atk: 0.008, lp: 500 });
  const ai = sp.arp[s];
  if (ai !== undefined && sp.arp.length) voice(a, c.out, { f: mtof(notes[ai % 4] + 12), t, dur: stepDur * 1.6, type: sp.wave, vol: 0.05 * v, atk: 0.006, lp: 2600 });
  if (s === 0 && sp.pad) for (const n of notes.slice(0, 3)) voice(a, c.out, { f: mtof(n), t, dur: stepDur * 15.5, type: 'triangle', vol: sp.pad * v, atk: 0.35, lp: 900 });
  const m = c.melody[bar]?.[s];
  if (m) voice(a, c.out, { f: mtof(m), t, dur: stepDur * 2.4, type: sp.wave === 'sawtooth' ? 'square' : 'sine', vol: sp.leadVol * v, atk: 0.01, lp: 3200 });
}

function tick() {
  const c = cur;
  if (!c) return;
  const a = getAudio();
  if (!a || a.state !== 'running' || sfx.muted || !enabled) { if (a) c.next = Math.max(c.next, a.currentTime + 0.05); return; }
  const stepDur = 60 / c.spec.bpm / 4;
  if (c.next < a.currentTime) c.next = a.currentTime + 0.05;
  while (c.next < a.currentTime + 0.3) {
    const swing = c.step % 2 === 1 ? stepDur * 0.08 : 0;
    scheduleStep(a, c, c.next + swing);
    c.next += stepDur;
    c.step++;
  }
}

export const music = {
  get enabled() {
    return enabled;
  },
  setEnabled(v) {
    enabled = !!v;
    try { localStorage.setItem('pp_music', enabled ? '1' : '0'); } catch { /* ignoré */ }
    if (!enabled) this.stop();
  },
  /** Lance (ou change) le style de musique de fond. Sans effet si le même style joue déjà. */
  play(name) {
    if (cur?.name === name) return;
    this.stop();
    const spec = STYLES[name];
    if (!spec) return;
    const a = getAudio();
    if (!a) return;
    const out = a.createGain();
    out.gain.value = 0.0001;
    out.gain.exponentialRampToValueAtTime(0.5, a.currentTime + 1.2);
    out.connect(a.destination);
    cur = { name, spec, out, next: a.currentTime + 0.1, step: 0, melody: makeMelody(name, spec), timer: setInterval(tick, 60) };
  },
  stop() {
    if (!cur) return;
    const c = cur;
    cur = null;
    clearInterval(c.timer);
    try {
      const a = getAudio();
      c.out.gain.cancelScheduledValues(a.currentTime);
      c.out.gain.setValueAtTime(c.out.gain.value, a.currentTime);
      c.out.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.5);
      setTimeout(() => c.out.disconnect(), 700);
    } catch { /* ignoré */ }
  },
  styles: Object.keys(STYLES),
};

/** Style de musique associé à chaque jeu. */
export const GAME_MUSIC = {
  quiz: 'party', estim: 'cozy', bluff: 'night', quip: 'party', bac: 'think', brain: 'think', draw: 'cozy', wolf: 'mystery', spy: 'mystery',
  liar: 'casino', likely: 'party', code: 'think', c4: 'board', tron: 'action', tank: 'action', pong: 'action', bomb: 'action', tug: 'party',
  mole: 'party', simon: 'think', kolor: 'party', cheat: 'mystery', oie: 'board', checkers: 'think', uttt: 'think', naval: 'mystery', ludo: 'board',
  race: 'race', drag: 'race', artillery: 'western', hockey: 'action', darts: 'cozy', burger: 'cozy', cooking: 'cozy', mastermind: 'think',
  maze: 'mystery', blackjack: 'casino', truthdare: 'night', never: 'night', compat: 'night', rummy: 'casino', chess: 'think', poker: 'casino',
  sumo: 'action', cowboys: 'western', basket: 'party', memoryduel: 'think', cocktail: 'cozy', roulette: 'night', bowling: 'board',
  train: 'cozy',
  // jeux à deux (nouveaux)
  gomoku: 'zen', othello: 'think', breakthrough: 'board', isola: 'chill', awale: 'zen', nim: 'chill', boxes: 'cozy', foxgeese: 'mystery',
  hex: 'zen', morpion: 'cozy', quixo: 'think', frogs: 'cozy', halma: 'board',
  rpsls: 'arcade', pig: 'casino', guessnum: 'think', wordle: 'chill', hangman: 'mystery', anagram: 'cozy', quizduel: 'party', truefalse: 'party', d421: 'casino',
  snake: 'arcade', flappy: 'arcade', dodge: 'action', coins: 'arcade', stack: 'chill', archery: 'western', fishing: 'zen', rhythm: 'party', justeprix: 'party', photosafari: 'party', photogrimace: 'party', photolegende: 'cozy', photozoom: 'mystery', whoami: 'mystery', rebus: 'party', intrus: 'think', flags: 'arcade', blindtest: 'silence',
};
