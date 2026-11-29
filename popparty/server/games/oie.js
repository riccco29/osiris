import { Game } from '../game.js';
import { rnd, pick, shuffle, rndRange } from '../util.js';
import { QUESTIONS } from '../data/quiz.js';

export const END = 63;
export const GEESE = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
export const CHALLENGES = [8, 17, 26, 35, 47, 56]; // cases « ? » : mini-défi
const G = new Set(GEESE);
// POPPARTY_CHAL=1,2,3… (test uniquement) : force des cases défi supplémentaires pour tester les mini-défis.
const C = new Set([...CHALLENGES, ...(process.env.POPPARTY_CHAL ? process.env.POPPARTY_CHAL.split(',').map(Number) : [])]);
// Cases spéciales à effet fixe
const FIXED = {
  6: { t: 'bridge', to: 12 },
  19: { t: 'inn', skip: 1 },
  31: { t: 'well', skip: 2 },
  42: { t: 'maze', to: 30 },
  52: { t: 'prison', skip: 2 },
  58: { t: 'death', to: 1 },
};

const ROLL_MS = 25000;
const CHOOSE_MS = 15000;
const WALK_MS = 240;
const JUMP_MS = 850;
const TAPS_MS = 6000;
const QUIZ_MS = 16000;
const TIMING_MS = 9000;
const TIMING_PERIOD = 1100;

const tri = (t, p) => {
  const u = (((t % (2 * p)) + 2 * p) % (2 * p)) / p;
  return u < 1 ? u : 2 - u;
};

/** Case d'arrivée après avoir avancé de n (rebond si on dépasse 63). */
export function land(from, n) {
  const to = from + n;
  return to > END ? END - (to - END) : to;
}

/** Cases traversées une à une (avec rebond à 63). */
export function walkCells(from, n) {
  const cells = [];
  let p = from;
  let dir = 1;
  for (let i = 0; i < n; i++) {
    if (dir === 1 && p >= END) dir = -1;
    p += dir;
    cells.push(p);
  }
  return cells;
}

/** Résout une avancée de n cases depuis `from` : chaînes d'oies, ponts, pièges, défis… (fonction pure). */
export function settle(from, n) {
  const steps = [{ why: 'move', from, n, to: land(from, n), cells: walkCells(from, n) }];
  let pos = steps[0].to;
  let again = false;
  let skip = 0;
  let challenge = false;
  let win = false;
  for (let guard = 0; guard < 10; guard++) {
    if (pos === END) { win = true; break; }
    if (G.has(pos) && !again) {
      // une oie fait avancer UNE fois de plus (pas d'enchaînement en cascade) et fait rejouer
      const to = land(pos, n);
      steps.push({ why: 'goose', from: pos, n, to, cells: walkCells(pos, n) });
      pos = to;
      again = true;
      continue;
    }
    if (G.has(pos)) break; // arrivé sur une autre oie après le saut : on s'arrête là (et on rejoue)
    const f = FIXED[pos];
    if (f?.to) {
      steps.push({ why: f.t, from: pos, to: f.to });
      pos = f.to;
      break;
    }
    if (f?.skip) { skip = f.skip; steps.push({ why: f.t, from: pos, to: pos }); break; }
    if (C.has(pos)) challenge = true;
    break;
  }
  return { final: pos, steps, again, skip, challenge, win };
}

const segDuration = (steps) => steps.reduce((a, s) => a + (s.cells ? s.cells.length * WALK_MS : s.to !== s.from ? JUMP_MS : 500), 0);

export default class Oie extends Game {
  static meta = {
    id: 'oie',
    name: 'Jeu de l’Oie',
    emoji: '🪿',
    tagline: 'Le grand classique en 3D : choisis tes dés, tamponne les autres, relève des défis.',
    desc: 'Atteins la case 63 pile ! À chaque tour tu lances deux dés et tu CHOISIS : avancer de la somme ou d’un seul dé, pour viser une oie ou éviter un piège. Tamponne un adversaire pour le faire reculer, et relève les défis des cases « ? » (quiz, tape-tape, timing) pour gagner du terrain.',
    rules: [
      'À ton tour, lance 2 dés puis CHOISIS d’avancer de la somme, ou seulement du premier dé, ou du second. Les cases d’arrivée possibles s’affichent !',
      '🪿 Oie : tu avances encore du même nombre (une fois) et tu rejoues (2 relances d’affilée maximum). 🌉 Pont (6) : direct case 12. 🏨 Auberge : 1 tour de repos. 🕳️ Puits : 2 tours. ⛓️ Prison : 2 tours. 🌀 Labyrinthe : retour case 30. 💀 Mort : retour case 1.',
      'Tu tombes sur une case occupée ? Tu TAMPONNES l’adversaire : il recule de 3 cases ! Les cases ❓ lancent un mini-défi pour gagner (ou perdre) quelques cases.',
      'Il faut arriver PILE sur la case 63 : sinon tu rebondis en arrière. Le premier arrivé gagne !',
    ],
    min: 2,
    max: 6,
    color: '#2ec4b6',
    duration: '10 min',
    tags: ['plateau', 'duo', 'course'],
    bots: true,
  };

  start() {
    this.pos = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.skip = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.turn = 0;
    this.dice = null;
    this.opts = null;
    this.ch = null;
    this.log = [];
    this.again = false;
    this.winner = null;
    this.begin();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }
  say(t) {
    this.log.push(t);
    if (this.log.length > 6) this.log.shift();
  }
  nm(id) {
    return this.player(id)?.name ?? '?';
  }

  // ---------------------------------------------------------------- tours
  begin() {
    this.cancel(this.timer);
    this.cancelBots();
    this.dice = null;
    this.opts = null;
    this.ch = null;
    const p = this.cur;
    if (this.skip[p.id] > 0) {
      this.skip[p.id]--;
      this.say(`💤 ${p.name} passe son tour`);
      this.phase = 'info';
      this.t0 = Date.now();
      this.deadline = this.t0 + 1800;
      this.upd();
      this.after(1800, () => this.nextTurn(false));
      return;
    }
    this.phase = 'roll';
    this.t0 = Date.now();
    this.deadline = this.t0 + ROLL_MS;
    this.timer = this.after(ROLL_MS, () => this.roll(p));
    if (p.bot) this.botThink(() => this.roll(p), 1200, 2400);
    this.upd();
  }

  nextTurn(again) {
    if (!again) this.turn = (this.turn + 1) % this.players.length;
    this.streak = again ? (this.streak ?? 0) + 1 : 0; // au plus 2 relances d'affilée
    this.again = again;
    this.begin();
  }

  onAct(p, msg) {
    if (msg.a === 'roll') return this.roll(p);
    if (msg.a === 'choose' && this.phase === 'choose' && p.id === this.cur.id) return this.choose(p, Number(msg.n));
    if (this.phase === 'challenge' && p.id === this.cur.id && this.ch) this.onChallenge(p, msg);
  }

  roll(p) {
    if (this.phase !== 'roll' || p.id !== this.cur.id) return;
    this.cancel(this.timer);
    this.dice = [1 + rnd(6), 1 + rnd(6)];
    this.phase = 'rolling';
    this.t0 = Date.now();
    this.deadline = this.t0 + 1700;
    this.emitTv('roll', { id: p.id, d: this.dice });
    this.sfx('whoosh');
    this.upd();
    this.after(1700, () => this.toChoose(p));
  }

  toChoose(p) {
    const [a, b] = this.dice;
    const ns = [...new Set([a + b, a, b])];
    this.opts = ns.map((n) => {
      const r = settle(this.pos[p.id], n);
      return { n, kind: n === a + b ? 'sum' : 'one', to: r.steps[0].to, final: r.final, again: r.again, skip: r.skip, challenge: r.challenge, win: r.win, tag: r.steps.map((s) => s.why).filter((w) => w !== 'move') };
    });
    this.phase = 'choose';
    this.t0 = Date.now();
    this.deadline = this.t0 + CHOOSE_MS;
    this.timer = this.after(CHOOSE_MS, () => this.choose(p, a + b));
    if (p.bot) this.botThink(() => this.choose(p, this.bestOption(p).n), 1400, 2800);
    this.upd();
  }

  bestOption(p) {
    const id = p.id;
    let best = null;
    let bs = -Infinity;
    for (const o of this.opts) {
      let s = o.final;
      if (o.win) s += 1000;
      if (o.again) s += 9;
      s -= o.skip * 8;
      if (o.tag.includes('death')) s -= 50;
      if (o.tag.includes('maze')) s -= 14;
      if (o.challenge) s += 1.5;
      const hit = this.ids.find((x) => x !== id && this.pos[x] === o.final && o.final > 0);
      if (hit) s += 3.5;
      s += Math.random() * this.byLevel(8, 2, 0.3);
      if (s > bs) { bs = s; best = o; }
    }
    return best;
  }

  choose(p, n) {
    if (this.phase !== 'choose' || p.id !== this.cur.id) return;
    if (!this.opts.some((o) => o.n === n)) return;
    this.cancel(this.timer);
    this.cancelBots();
    this.apply(p.id, n);
  }

  /** Déplace un pion de n cases (avec toutes les cases spéciales), puis enchaîne : victoire, défi ou tour suivant. */
  apply(id, n, { noChallenge = false, who = null } = {}) {
    const r = settle(this.pos[id], n);
    const segs = r.steps.map((s) => ({ kind: s.cells ? 'walk' : 'jump', cells: s.cells, to: s.to, why: s.why }));
    this.phase = 'moving';
    this.emitTv('move', { id, segs });
    this.sfx('pop');
    for (const s of r.steps) {
      if (s.why === 'move') this.say(`${who ? '' : '🎲 '}${this.nm(id)} avance de ${s.n} → case ${s.to}`);
      else if (s.why === 'goose') this.say(`🪿 Oie ! ${this.nm(id)} avance encore de ${s.n} → case ${s.to}`);
      else if (s.why === 'bridge') this.say(`🌉 Pont ! ${this.nm(id)} file à la case 12`);
      else if (s.why === 'maze') this.say(`🌀 Labyrinthe : ${this.nm(id)} retourne à la case 30`);
      else if (s.why === 'death') this.say(`💀 La Mort ! ${this.nm(id)} repart de la case 1`);
      else if (s.why === 'inn') this.say(`🏨 Auberge : ${this.nm(id)} se repose 1 tour`);
      else if (s.why === 'well') this.say(`🕳️ Puits : ${this.nm(id)} est bloqué 2 tours`);
      else if (s.why === 'prison') this.say(`⛓️ Prison : ${this.nm(id)} passe 2 tours`);
    }
    const dur = segDuration(r.steps) + 450;
    this.t0 = Date.now();
    this.deadline = this.t0 + dur;
    this.upd();
    this.after(dur, () => {
      this.pos[id] = r.final;
      if (r.skip) this.skip[id] = r.skip;
      // tamponnage
      const hit = r.final > 0 && !r.win ? this.ids.find((x) => x !== id && this.pos[x] === r.final) : null;
      if (hit) {
        const to = Math.max(1, this.pos[hit] - 3);
        this.pos[hit] = to;
        this.say(`💥 ${this.nm(id)} tamponne ${this.nm(hit)} : il recule à la case ${to} !`);
        this.emitTv('move', { id: hit, segs: [{ kind: 'walk', cells: walkBack(r.final, to), to, why: 'bump' }] });
        this.sfx('boom');
      }
      this.upd();
      const wait = hit ? 1200 : 150;
      this.after(wait, () => {
        if (r.win) return this.end(id);
        if (r.challenge && !noChallenge) return this.startChallenge(id);
        this.nextTurn(r.again && !who && (this.streak ?? 0) < 2);
      });
    });
  }

  // --------------------------------------------------------------- défis
  startChallenge(id) {
    const kind = pick(['quiz', 'taps', 'timing']);
    const p = this.player(id);
    this.phase = 'challenge';
    this.t0 = Date.now();
    this.ch = { kind, id, done: false, result: null };
    if (kind === 'quiz') {
      const [, text, ...opts] = this.fresh('quiz', QUESTIONS, 1)[0];
      const order = shuffle([0, 1, 2, 3]);
      this.ch.q = text;
      this.ch.opts = order.map((k) => opts[k]);
      this.ch.correct = order.indexOf(0);
      this.deadline = this.t0 + QUIZ_MS;
      this.timer = this.after(QUIZ_MS, () => this.finishChallenge(-2, 'Trop lent…'));
      if (p.bot) this.botThink(() => this.onChallenge(p, { a: 'ans', k: Math.random() < 0.62 ? this.ch.correct : rnd(4) }), 3000, 9000);
    } else if (kind === 'taps') {
      this.ch.count = 0;
      this.ch.stamps = [];
      this.deadline = this.t0 + TAPS_MS + 1500;
      this.ch.start = this.t0 + 1500; // 1,5 s de compte à rebours
      this.timer = this.after(TAPS_MS + 1500, () => this.tapsEnd());
      if (p.bot) {
        const total = Math.round(rndRange(10, 30));
        for (let i = 0; i < total; i++) this.botThink(() => this.onChallenge(p, { a: 'tap' }), 1600 + (i * (TAPS_MS - 400)) / total, 1600 + (i * (TAPS_MS - 400)) / total + 5);
      }
    } else {
      this.ch.period = TIMING_PERIOD;
      this.deadline = this.t0 + TIMING_MS;
      this.timer = this.after(TIMING_MS, () => this.finishChallenge(-1, 'Pas arrêté à temps'));
      if (p.bot) this.botThink(() => this.onChallenge(p, { a: 'stop' }), 1800, 4800);
    }
    this.sfx('start');
    this.say(`❓ Défi pour ${p.name} !`);
    this.upd();
  }

  onChallenge(p, msg) {
    const ch = this.ch;
    if (!ch || ch.done) return;
    if (ch.kind === 'quiz' && msg.a === 'ans') {
      const k = Number(msg.k);
      if (!Number.isInteger(k) || k < 0 || k > 3) return;
      ch.picked = k;
      if (k === ch.correct) this.finishChallenge(3, 'Bonne réponse !');
      else this.finishChallenge(-2, 'Mauvaise réponse…');
    } else if (ch.kind === 'taps' && msg.a === 'tap') {
      const now = Date.now();
      if (now < ch.start || now > ch.start + TAPS_MS) return;
      ch.stamps = ch.stamps.filter((t) => now - t < 1000);
      if (ch.stamps.length >= 14) return;
      ch.stamps.push(now);
      ch.count++;
      if (now - (ch.lastUpd ?? 0) > 160) { ch.lastUpd = now; this.upd(); } // le compteur s'affiche en direct sur la TV
    } else if (ch.kind === 'timing' && msg.a === 'stop') {
      const cursor = tri(Date.now() - this.t0, ch.period);
      ch.cursor = cursor;
      const d = Math.abs(cursor - 0.5);
      if (d < 0.06) this.finishChallenge(4, '🎯 Pile dans le mille !');
      else if (d < 0.14) this.finishChallenge(2, 'Bien joué !');
      else if (d < 0.25) this.finishChallenge(1, 'Pas mal');
      else this.finishChallenge(-1, 'Raté');
    }
  }

  tapsEnd() {
    if (!this.ch || this.ch.done) return;
    const n = this.ch.count;
    if (n >= 26) this.finishChallenge(4, `${n} taps : incroyable !`);
    else if (n >= 18) this.finishChallenge(2, `${n} taps : bien !`);
    else if (n >= 10) this.finishChallenge(1, `${n} taps`);
    else this.finishChallenge(0, `${n} taps… mollo !`);
  }

  finishChallenge(delta, text) {
    const ch = this.ch;
    if (!ch || ch.done) return;
    ch.done = true;
    ch.delta = delta;
    ch.text = text;
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'chres';
    this.t0 = Date.now();
    this.deadline = this.t0 + 2800;
    this.say(`${delta > 0 ? '✅' : delta < 0 ? '❌' : '➖'} ${text} ${delta ? (delta > 0 ? `+${delta}` : delta) + ' cases' : ''}`);
    this.sfx(delta > 0 ? 'ok' : delta < 0 ? 'bad' : 'tick');
    this.upd();
    this.after(2800, () => {
      const id = ch.id;
      if (delta > 0) return this.apply(id, delta, { noChallenge: true, who: 'bonus' });
      if (delta < 0) {
        const to = Math.max(1, this.pos[id] + delta);
        this.emitTv('move', { id, segs: [{ kind: 'walk', cells: walkBack(this.pos[id], to), to, why: 'back' }] });
        const from = this.pos[id];
        this.pos[id] = to;
        this.phase = 'moving';
        this.upd();
        return this.after(walkBack(from, to).length * WALK_MS + 500, () => this.nextTurn(false));
      }
      this.nextTurn(false);
    });
  }

  // ----------------------------------------------------------------- fin
  end(id) {
    this.winner = id;
    this.phase = 'over';
    this.say(`🏆 ${this.nm(id)} atteint la case 63 !`);
    this.sfx('win');
    this.t0 = Date.now();
    this.deadline = this.t0 + 6000;
    const order = [id, ...this.ids.filter((x) => x !== id).sort((a, b) => this.pos[b] - this.pos[a])];
    const rows = order.map((x, i) => ({ id: x, score: i === 0 ? END : this.pos[x], note: i === 0 ? 'arrivé en premier' : `case ${this.pos[x]}` }));
    this.upd();
    this.after(6000, () => this.finish(rows, { title: 'Jeu de l’Oie — résultats', strict: true }));
  }

  // --------------------------------------------------------------- vues
  common() {
    const ch = this.ch;
    let chv = null;
    if (ch) {
      chv = { kind: ch.kind, id: ch.id, done: ch.done, text: ch.text, delta: ch.delta };
      if (ch.kind === 'quiz') Object.assign(chv, { q: ch.q, opts: ch.opts, correct: ch.done ? ch.correct : undefined, picked: ch.picked });
      if (ch.kind === 'taps') Object.assign(chv, { count: ch.count, start: ch.start, ms: TAPS_MS });
      if (ch.kind === 'timing') Object.assign(chv, { period: ch.period, cursor: ch.cursor });
    }
    return {
      phase: this.phase,
      turn: this.cur.id,
      pos: this.pos,
      skip: this.skip,
      dice: this.dice,
      opts: this.phase === 'choose' ? this.opts : null,
      log: this.log,
      ch: chv,
      again: this.again,
      winner: this.winner,
      ids: this.ids,
      t0: this.t0,
      deadline: this.deadline,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    return { ...this.common(), me: p.id };
  }
}

function walkBack(from, to) {
  const cells = [];
  for (let p = from - 1; p >= to; p--) cells.push(p);
  return cells;
}
