import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

const SYMS = ['🍕', '🍔', '🍟', '🌮', '🍩', '🍓', '🍉', '🍇', '🥑', '🌶️', '🧀', '🍪', '🐙', '🦄', '🐸', '🐧', '🦊', '🐼', '🚀', '🎸', '⚽', '🎲', '👻', '🌈'];
const PAIRS = 12;
const REVEAL_MS = 1100;

export default class MemoryDuel extends Game {
  static meta = {
    id: 'memoryduel',
    name: 'Memory Duel',
    emoji: '🧠',
    tagline: 'Retrouve les paires avant ton adversaire.',
    desc: 'Vingt-quatre cartes face cachée. À ton tour, retourne deux cartes : si elles sont identiques tu gardes la paire et tu rejoues. Sinon elles se recachent et c’est à l’autre. Celui qui a le plus de paires gagne. Les robots n’ont pas une mémoire parfaite !',
    rules: [
      'À ton tour, touche deux cartes pour les retourner.',
      'Paire identique : tu la gagnes et tu rejoues. Sinon, tour à l’adversaire.',
      'Mémorise bien ce que l’autre retourne ! Le plus de paires à la fin gagne.',
    ],
    min: 2,
    max: 2,
    color: '#8e7dff',
    duration: '3 min',
    tags: ['reflexion', 'duo'],
    bots: true,
  };

  start() {
    const set = shuffle(SYMS).slice(0, PAIRS);
    this.cards = shuffle([...set, ...set]);
    this.state = this.cards.map(() => 0); // 0 caché, 1 retourné (temporaire), 2 gagné
    this.owner = this.cards.map(() => null);
    this.pairs = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.turn = this.players[rnd(this.players.length)].id;
    this.picked = [];
    this.known = new Map(); // mémoire des robots : index -> symbole
    this.phase = 'play';
    this.lock = false;
    this.log = '';
    this.setTurnTimer();
    this.sfx('start');
    this.upd();
    this.botMaybe();
  }

  setTurnTimer() {
    this.cancel(this.tt);
    this.t0 = Date.now();
    this.deadline = this.t0 + 25000;
    this.tt = this.after(25000, () => {
      // temps écoulé : on retourne au hasard pour ne pas bloquer la partie
      if (this.lock) return;
      const free = this.cards.map((_, i) => i).filter((i) => this.state[i] === 0);
      if (!free.length) return;
      this.flip(this.turn, free[rnd(free.length)]);
      if (this.picked.length === 1) {
        const rest = this.cards.map((_, i) => i).filter((i) => this.state[i] === 0);
        if (rest.length) this.flip(this.turn, rest[rnd(rest.length)]);
      }
    });
  }

  onAct(p, msg) {
    if (msg.a !== 'flip' || p.id !== this.turn || this.lock) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= this.cards.length) return;
    this.flip(p.id, i);
  }

  flip(id, i) {
    if (this.lock || this.state[i] !== 0 || this.picked.includes(i) || id !== this.turn) return;
    this.state[i] = 1;
    this.picked.push(i);
    this.known.set(i, this.cards[i]);
    this.sfx('pop');
    this.upd();
    if (this.picked.length < 2) return this.botMaybe();
    this.lock = true;
    const [a, b] = this.picked;
    const match = this.cards[a] === this.cards[b];
    this.after(REVEAL_MS, () => {
      if (match) {
        this.state[a] = this.state[b] = 2;
        this.owner[a] = this.owner[b] = id;
        this.pairs[id]++;
        this.known.delete(a);
        this.known.delete(b);
        this.log = `${this.player(id)?.name ?? ''} trouve une paire !`;
        this.sfx('ok');
      } else {
        this.state[a] = this.state[b] = 0;
        this.turn = this.ids.find((x) => x !== id);
        this.log = '';
        this.sfx('tick');
      }
      this.picked = [];
      this.lock = false;
      const left = this.state.filter((s) => s !== 2).length;
      if (!left) return this.end();
      this.setTurnTimer();
      this.upd();
      this.botMaybe();
    });
    this.upd();
  }

  botMaybe() {
    const p = this.player(this.turn);
    if (!p?.bot || this.over) return;
    this.botThink(() => this.botPlay(p), 700, 1300);
  }

  botPlay(p) {
    if (this.over || this.lock || this.turn !== p.id) return;
    const hidden = this.cards.map((_, i) => i).filter((i) => this.state[i] === 0 && !this.picked.includes(i));
    if (!hidden.length) return;
    const recall = this.byLevel(0.4, 0.62, 0.92); // chance de se souvenir d'une carte vue
    if (this.picked.length === 0) {
      // y a-t-il une paire connue ?
      const bySym = new Map();
      for (const [i, s] of this.known) if (this.state[i] === 0) { if (bySym.has(s)) { if (Math.random() < recall) return this.flip(p.id, bySym.get(s)); } else bySym.set(s, i); }
      const unknown = hidden.filter((i) => !this.known.has(i));
      return this.flip(p.id, (unknown.length ? unknown : hidden)[rnd((unknown.length ? unknown : hidden).length)]);
    }
    const first = this.picked[0];
    const sym = this.cards[first];
    for (const [i, s] of this.known) if (i !== first && s === sym && this.state[i] === 0 && Math.random() < recall) return this.flip(p.id, i);
    const unknown = hidden.filter((i) => !this.known.has(i));
    const pool = unknown.length ? unknown : hidden;
    this.flip(p.id, pool[rnd(pool.length)]);
  }

  end() {
    const rows = this.ids.map((id) => ({ id, score: this.pairs[id], note: 'paires' })).sort((a, b) => b.score - a.score);
    this.phase = 'over';
    this.upd();
    this.after(1200, () => this.finish(rows, { title: 'Memory Duel — résultats' }));
  }

  common() {
    return {
      phase: this.phase,
      turn: this.turn,
      pairs: this.pairs,
      ids: this.ids,
      log: this.log,
      t0: this.t0,
      deadline: this.deadline,
      cells: this.cards.map((c, i) => ({ s: this.state[i], c: this.state[i] === 0 ? null : c, o: this.owner[i] })),
    };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
