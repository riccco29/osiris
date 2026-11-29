import { Game } from '../game.js';
import { shuffle } from '../util.js';

const RANK_NAMES = ['As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Valet', 'Dame', 'Roi'];
const TURN_MS = 45000;
const CHALLENGE_MS = 7000;

export default class Cheat extends Game {
  static meta = {
    id: 'cheat',
    name: 'Tricheur',
    emoji: '🤥',
    tagline: 'Pose tes cartes face cachée… et mens comme un arracheur de dents.',
    desc: 'À chaque tour, il faut annoncer des cartes d’un rang imposé (As, puis 2, puis 3…). Tu n’en as pas ? Bluffe ! Les autres peuvent crier « Menteur ! » : celui qui a tort ramasse toute la pile. Le premier sans cartes gagne. Si la partie traîne, celui qui a le moins de cartes au dernier tour l’emporte.',
    rules: [
      'À ton tour, pose 1 à 4 cartes face cachée en annonçant le rang demandé (As, 2, 3…). Tu peux mentir !',
      'Pendant 7 secondes, les autres peuvent crier « MENTEUR ! ». Si tu as menti, tu ramasses la pile. Sinon, c’est l’accusateur.',
      'Le premier joueur qui n’a plus de cartes gagne la partie.',
      'Partie limitée en nombre de tours : au dernier tour, celui qui a le moins de cartes gagne.',
    ],
    min: 2,
    max: 6,
    color: '#ff9f1c',
    duration: '7 min',
    tags: ['cartes', 'duo', 'drole'],
    bots: true,
  };

  start() {
    const deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ s: Math.floor(i / 13), r: i % 13 })));
    this.hands = Object.fromEntries(this.ids.map((id) => [id, []]));
    deck.forEach((c, i) => this.hands[this.ids[i % this.ids.length]].push(c));
    for (const id of this.ids) this.hands[id].sort((a, b) => a.r - b.r || a.s - b.s);
    this.pile = [];
    this.step = 0;
    // Partie limitée : sans cela, deux joueurs qui bluffent à tour de rôle pourraient tourner indéfiniment.
    this.maxSteps = Math.max(20, Math.round(40 * this.factor));
    this.turn = 0;
    this.last = null; // { id, cards, rank }
    this.reveal = null;
    this.log = [];
    this.startTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }
  get rank() {
    return this.step % 13;
  }
  say(t) {
    this.log.push(t);
    if (this.log.length > 4) this.log.shift();
  }
  nameOf(id) {
    return this.player(id)?.name ?? '?';
  }

  startTurn() {
    this.phase = 'play';
    if (this.step === this.maxSteps - 1) this.say('⏱ Dernier tour : celui qui a le moins de cartes gagnera !');
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.cancel(this.timer);
    if (this.cur.bot) this.botThink(() => this.botTurn(), 1200, 2600);
    this.timer = this.after(TURN_MS, () => {
      // Temps écoulé : on pose une carte au hasard.
      const h = this.hands[this.cur.id];
      this.doPlay(this.cur, [Math.floor(Math.random() * h.length)]);
    });
    this.upd();
  }

  /** Robot : annonce honnêtement si possible, sinon bluffe. */
  botTurn() {
    const p = this.cur;
    if (!p.bot || this.phase !== 'play') return;
    const h = this.hands[p.id];
    const good = h.map((c, i) => i).filter((i) => h[i].r === this.rank);
    let idx;
    if (good.length) {
      idx = good.slice(0, 4);
      if (idx.length < 4 && h.length > idx.length && Math.random() < 0.3) idx.push(h.map((c, i) => i).filter((i) => !idx.includes(i))[0]);
    } else {
      const n = 1 + Math.floor(Math.random() * 2);
      idx = h.map((c, i) => i).sort(() => Math.random() - 0.5).slice(0, Math.min(n, h.length));
    }
    this.doPlay(p, idx);
  }

  botChallenge() {
    for (const b of this.players.filter((x) => x.bot && x.id !== this.last.id)) {
      this.botThink(() => {
        if (this.phase !== 'challenge') return;
        const own = this.hands[b.id].filter((c) => c.r === this.last.rank).length;
        const n = this.last.cards.length;
        const certain = n + own > 4;
        const prob = certain ? 1 : Math.min(0.7, 0.1 + 0.13 * (n - 1) + this.pile.length * 0.01);
        if (Math.random() < prob) this.onAct(b, { a: 'liar' });
      }, 1500, 5000);
    }
  }

  onAct(p, msg) {
    if (this.phase === 'play' && p.id === this.cur.id && msg.a === 'play') {
      const idx = [...new Set((Array.isArray(msg.idx) ? msg.idx : []).map(Number))].filter((i) => Number.isInteger(i) && i >= 0 && i < this.hands[p.id].length);
      if (idx.length < 1 || idx.length > 4) return this.toast(p, 'Pose entre 1 et 4 cartes');
      this.doPlay(p, idx);
    } else if (this.phase === 'challenge' && msg.a === 'liar' && p.id !== this.last.id) this.callLiar(p);
  }

  doPlay(p, idx) {
    const h = this.hands[p.id];
    const cards = idx.sort((a, b) => b - a).map((i) => h.splice(i, 1)[0]);
    this.pile.push(...cards);
    this.last = { id: p.id, cards, rank: this.rank };
    this.say(`${p.name} pose ${cards.length} carte${cards.length > 1 ? 's' : ''} : « ${cards.length} × ${RANK_NAMES[this.rank]} »`);
    this.sfx('pop');
    this.phase = 'challenge';
    this.t0 = Date.now();
    this.deadline = this.t0 + CHALLENGE_MS;
    this.cancel(this.timer);
    this.timer = this.after(CHALLENGE_MS, () => this.afterChallenge(false));
    this.botChallenge();
    this.upd();
  }

  callLiar(caller) {
    this.cancel(this.timer);
    const { id, cards, rank } = this.last;
    const truth = cards.every((c) => c.r === rank);
    const loser = truth ? caller.id : id;
    this.hands[loser].push(...this.pile);
    this.hands[loser].sort((a, b) => a.r - b.r || a.s - b.s);
    this.reveal = { cards, rank, truth, caller: caller.id, bidder: id, loser, n: this.pile.length };
    this.pile = [];
    this.say(`${caller.name} crie « MENTEUR ! » — ${truth ? `${this.nameOf(id)} disait vrai` : `${this.nameOf(id)} bluffait`} !`);
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.t0 + 5000;
    this.sfx(truth ? 'bad' : 'win');
    this.after(5000, () => {
      this.reveal = null;
      this.afterChallenge(true, loser);
    });
    this.upd();
  }

  afterChallenge(called, loser) {
    // Victoire : plus de cartes et personne n'a contesté (ou la contestation a échoué).
    const lastId = this.last.id;
    if (this.hands[lastId].length === 0) return this.end(lastId);
    if (this.step + 1 >= this.maxSteps) {
      const best = [...this.players].sort((a, b) => this.hands[a.id].length - this.hands[b.id].length)[0];
      this.say(`⏱ Temps écoulé : ${best.name} a le moins de cartes et gagne !`);
      return this.end(best.id);
    }
    this.step++;
    const li = this.ids.indexOf(called ? loser : lastId);
    this.turn = called ? li : (li + 1) % this.players.length;
    if (called) this.pile = [];
    this.startTurn();
  }

  end(winnerId) {
    this.phase = 'over';
    this.winner = winnerId;
    this.sfx('win');
    const rows = this.players.map((p) => ({ id: p.id, score: -this.hands[p.id].length, note: `${this.hands[p.id].length} cartes` }));
    rows.find((r) => r.id === winnerId).score = 100;
    rows.sort((a, b) => b.score - a.score);
    this.upd();
    this.after(3500, () => this.finish(rows, { title: 'Tricheur — résultats', strict: true }));
  }

  tvView() {
    return {
      phase: this.phase,
      rank: this.rank,
      rankName: RANK_NAMES[this.rank],
      turn: this.cur.id,
      pileN: this.pile.length,
      last: this.last ? { id: this.last.id, n: this.last.cards.length, rank: this.last.rank } : null,
      reveal: this.reveal,
      counts: Object.fromEntries(this.ids.map((id) => [id, this.hands[id].length])),
      order: this.ids,
      log: this.log,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }

  phoneView(p) {
    return {
      phase: this.phase,
      rank: this.rank,
      rankName: RANK_NAMES[this.rank],
      turn: this.cur.id,
      mine: this.cur.id === p.id,
      hand: this.hands[p.id],
      pileN: this.pile.length,
      last: this.last ? { id: this.last.id, n: this.last.cards.length, rank: this.last.rank } : null,
      reveal: this.reveal ? { ...this.reveal, cards: this.reveal.cards } : null,
      counts: Object.fromEntries(this.ids.map((id) => [id, this.hands[id].length])),
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }
}
