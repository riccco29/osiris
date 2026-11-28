import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

const SB = 10;
const BB = 20;
const ACT_MS = 25000;
const NAMES = ['Carte haute', 'Paire', 'Double paire', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush'];
const rv = (c) => (c.r === 0 ? 14 : c.r + 1);

/** Meilleure main de 5 cartes parmi 5 à 7 : renvoie un tableau comparable [catégorie, départages…]. */
export function evaluate(cards) {
  const best = (arr) => {
    const vals = arr.map(rv).sort((a, b) => b - a);
    const flush = arr.every((c) => c.s === arr[0].s);
    const uniq = [...new Set(vals)];
    let straightHigh = 0;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) straightHigh = uniq[0];
      else if (uniq.join() === '14,5,4,3,2') straightHigh = 5;
    }
    const cnt = {};
    for (const v of vals) cnt[v] = (cnt[v] ?? 0) + 1;
    const groups = Object.entries(cnt).map(([v, n]) => [n, Number(v)]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    if (straightHigh && flush) return [8, straightHigh];
    if (groups[0][0] === 4) return [7, groups[0][1], groups[1][1]];
    if (groups[0][0] === 3 && groups[1][0] === 2) return [6, groups[0][1], groups[1][1]];
    if (flush) return [5, ...vals];
    if (straightHigh) return [4, straightHigh];
    if (groups[0][0] === 3) return [3, groups[0][1], ...groups.slice(1).map((g) => g[1])];
    if (groups[0][0] === 2 && groups[1][0] === 2) return [2, groups[0][1], groups[1][1], groups[2][1]];
    if (groups[0][0] === 2) return [1, groups[0][1], ...groups.slice(1).map((g) => g[1])];
    return [0, ...vals];
  };
  const cmp = (a, b) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
    return 0;
  };
  if (cards.length <= 5) return best(cards);
  // meilleure combinaison de 5 cartes parmi 6 ou 7 (on écarte n−5 cartes)
  let top = null;
  const n = cards.length;
  const pickFive = (start, chosen) => {
    if (chosen.length === 5) {
      const e = best(chosen);
      if (!top || cmp(e, top) > 0) top = e;
      return;
    }
    for (let i = start; i <= n - (5 - chosen.length); i++) pickFive(i + 1, [...chosen, cards[i]]);
  };
  pickFive(0, []);
  return top;
}
const cmpEval = (a, b) => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  return 0;
};

export default class Poker extends Game {
  static meta = {
    id: 'poker',
    name: 'Poker Texas Hold’em',
    emoji: '♠️',
    tagline: 'Bluffe, relance, abats ta quinte flush royale.',
    desc: 'Le poker le plus joué au monde, en duel ou à plusieurs. Deux cartes privées sur ton téléphone, cinq cartes communes sur la TV. Mise, relance, bluffe ou couche-toi. Le plus riche à la fin des mains gagne !',
    rules: [
      'Tu reçois 2 cartes secrètes. 5 cartes communes sont dévoilées petit à petit (flop, turn, river).',
      'À ton tour : Se coucher, Suivre / Checker, ou Relancer. Fais la meilleure main de 5 cartes.',
      'Les blinds sont de 10/20. Après quelques mains, celui qui a le plus de jetons gagne.',
    ],
    min: 2,
    max: 5,
    color: '#2a9d5c',
    duration: '10 min',
    tags: ['cartes', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    this.hands = this.rounds(6);
    this.hand = 0;
    this.chips = Object.fromEntries(this.ids.map((id) => [id, 1000]));
    this.dealer = rnd(this.players.length);
    this.nextHand();
  }

  nextHand() {
    this.hand++;
    if (this.hand > this.hands || this.players.filter((p) => this.chips[p.id] > 0).length < 2) {
      const rows = this.players.map((p) => ({ id: p.id, score: this.chips[p.id], note: 'jetons' })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Poker — résultats' });
    }
    for (const id of this.ids) if (this.chips[id] < BB) this.chips[id] = 200; // petite remise à flot
    this.dealer = (this.dealer + 1) % this.players.length;
    this.deck = shuffle(Array.from({ length: 52 }, (_, i) => ({ s: Math.floor(i / 13), r: i % 13 })));
    this.hole = Object.fromEntries(this.ids.map((id) => [id, [this.deck.pop(), this.deck.pop()]]));
    this.board = [];
    this.folded = new Set();
    this.allin = new Set();
    this.total = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.bets = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.cap = Math.min(...this.ids.map((id) => this.chips[id]));
    this.revealed = false;
    this.result = null;
    this.stage = 'preflop';
    const n = this.players.length;
    const sb = n === 2 ? this.dealer : (this.dealer + 1) % n;
    const bb = n === 2 ? (this.dealer + 1) % n : (this.dealer + 2) % n;
    this.pay(this.players[sb], SB);
    this.pay(this.players[bb], BB);
    this.curBet = Math.min(BB, this.cap);
    this.needAct = [];
    for (let k = 1; k <= n; k++) this.needAct.push(this.players[(bb + k) % n].id);
    this.needAct = this.needAct.filter((id) => !this.allin.has(id));
    this.log = `Main ${this.hand} — blinds ${SB}/${BB}`;
    this.sfx('whoosh');
    this.nextActor();
  }

  pay(p, amount) {
    const a = Math.max(0, Math.min(amount, this.cap - this.total[p.id], this.chips[p.id]));
    this.chips[p.id] -= a;
    this.total[p.id] += a;
    this.bets[p.id] += a;
    if (this.total[p.id] >= this.cap) this.allin.add(p.id);
    return a;
  }

  get pot() {
    return this.ids.reduce((a, id) => a + this.total[id], 0);
  }

  nextActor() {
    this.cancel(this.timer);
    const live = this.players.filter((p) => !this.folded.has(p.id));
    if (live.length === 1) return this.award([live[0]]);
    this.needAct = this.needAct.filter((id) => !this.folded.has(id) && !this.allin.has(id));
    if (!this.needAct.length) return this.nextStreet();
    this.actor = this.player(this.needAct[0]);
    this.phase = 'act';
    this.t0 = Date.now();
    this.deadline = this.t0 + ACT_MS;
    this.timer = this.after(ACT_MS, () => this.act(this.actor, this.bets[this.actor.id] >= this.curBet ? 'check' : 'fold'));
    if (this.actor.bot) this.botThink(() => this.botAct(this.actor), 1100, 2400);
    this.upd();
  }

  toCall(p) {
    return Math.max(0, Math.min(this.curBet, this.cap) - this.bets[p.id]);
  }

  onAct(p, msg) {
    if (this.phase === 'act' && this.actor?.id === p.id && ['fold', 'check', 'call', 'raise'].includes(msg.a)) this.act(p, msg.a, Number(msg.v));
  }

  act(p, a, v = 40) {
    if (this.phase !== 'act' || this.actor?.id !== p.id) return;
    this.cancel(this.timer);
    const need = this.toCall(p);
    if (a === 'check' && need > 0) a = 'call';
    if (a === 'call' && need === 0) a = 'check';
    this.needAct.shift();
    if (a === 'fold') {
      this.folded.add(p.id);
      this.log = `${p.name} se couche`;
    } else if (a === 'check') this.log = `${p.name} checke`;
    else if (a === 'call') {
      this.pay(p, need);
      this.log = `${p.name} suit ${need}`;
    } else {
      const amt = [40, 100, 1e9].includes(v) ? v : 40;
      this.pay(p, need + amt);
      const nb = Math.min(this.bets[p.id], this.cap);
      const raised = nb > this.curBet;
      this.curBet = Math.max(this.curBet, nb);
      this.log = `${p.name} ${this.allin.has(p.id) ? 'fait tapis' : 'relance'} (${this.bets[p.id]})`;
      if (raised) this.needAct = this.players.filter((x) => x.id !== p.id && !this.folded.has(x.id) && !this.allin.has(x.id)).map((x) => x.id);
    }
    this.sfx('pop');
    this.nextActor();
  }

  nextStreet() {
    this.bets = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.curBet = 0;
    const order = { preflop: 'flop', flop: 'turn', turn: 'river', river: 'showdown' };
    this.stage = order[this.stage];
    if (this.stage === 'flop') this.board.push(this.deck.pop(), this.deck.pop(), this.deck.pop());
    else if (this.stage === 'turn' || this.stage === 'river') this.board.push(this.deck.pop());
    this.sfx('whoosh');
    if (this.stage === 'showdown') return this.showdown();
    const n = this.players.length;
    this.needAct = [];
    for (let k = 1; k <= n; k++) this.needAct.push(this.players[(this.dealer + k) % n].id);
    this.needAct = this.needAct.filter((id) => !this.folded.has(id) && !this.allin.has(id));
    if (this.needAct.length <= 1 && this.players.filter((p) => !this.folded.has(p.id)).length > 1 && this.needAct.length === 0) {
      this.phase = 'wait';
      this.upd();
      return this.after(1300, () => this.nextStreet());
    }
    if (this.needAct.length <= 1) {
      // un seul joueur peut encore miser : on déroule directement
      this.phase = 'wait';
      this.upd();
      return this.after(1300, () => this.nextStreet());
    }
    this.nextActor();
  }

  showdown() {
    const live = this.players.filter((p) => !this.folded.has(p.id));
    while (this.board.length < 5) this.board.push(this.deck.pop());
    const ev = Object.fromEntries(live.map((p) => [p.id, evaluate([...this.hole[p.id], ...this.board])]));
    let best = null;
    let winners = [];
    for (const p of live) {
      if (!best || cmpEval(ev[p.id], best) > 0) { best = ev[p.id]; winners = [p]; } else if (cmpEval(ev[p.id], best) === 0) winners.push(p);
    }
    this.revealed = true;
    this.evals = Object.fromEntries(live.map((p) => [p.id, NAMES[ev[p.id][0]]]));
    this.award(winners);
  }

  award(winners) {
    this.cancel(this.timer);
    const pot = this.pot;
    const share = Math.floor(pot / winners.length);
    for (const w of winners) this.chips[w.id] += share;
    this.chips[winners[0].id] += pot - share * winners.length;
    this.result = { winners: winners.map((w) => w.id), pot, hand: this.revealed ? this.evals[winners[0].id] : null };
    this.log = `${winners.map((w) => w.name).join(' & ')} remporte${winners.length > 1 ? 'nt' : ''} ${pot}${this.revealed ? ` avec ${this.evals[winners[0].id]}` : ''}`;
    this.phase = 'result';
    this.actor = null;
    this.t0 = Date.now();
    this.deadline = this.t0 + 5500;
    this.sfx('win');
    this.after(5500, () => this.nextHand());
    this.upd();
  }

  botAct(p) {
    if (this.phase !== 'act' || this.actor?.id !== p.id) return;
    const need = this.toCall(p);
    const h = this.hole[p.id];
    let s;
    if (this.board.length === 0) {
      const a = rv(h[0]);
      const b = rv(h[1]);
      s = (Math.max(a, b) + Math.min(a, b) * 0.5) / 28 + (a === b ? 0.35 : 0) + (h[0].s === h[1].s ? 0.06 : 0) + (Math.abs(a - b) <= 2 ? 0.05 : 0);
    } else {
      const e = evaluate([...h, ...this.board]);
      s = [0.22, 0.45, 0.65, 0.75, 0.82, 0.86, 0.92, 0.97, 1][e[0]] + (e[0] === 0 ? e[1] / 100 : 0);
    }
    s += (Math.random() - 0.5) * 0.18;
    const bluff = Math.random() < 0.07;
    if (need > 0 && s < 0.34 && !bluff && need > this.chips[p.id] * 0.04) return this.act(p, 'fold');
    if ((s > 0.78 || bluff) && this.chips[p.id] > need + 40) return this.act(p, 'raise', s > 0.92 ? 100 : 40);
    this.act(p, need > 0 ? 'call' : 'check');
  }

  common() {
    return {
      phase: this.phase,
      stage: this.stage,
      hand: this.hand,
      hands: this.hands,
      board: this.board,
      pot: this.pot,
      chips: this.chips,
      bets: this.bets,
      folded: [...this.folded],
      allin: [...this.allin],
      dealer: this.players[this.dealer].id,
      actor: this.actor?.id ?? null,
      order: this.ids,
      log: this.log,
      result: this.result,
      curBet: this.curBet,
      t0: this.t0,
      deadline: this.deadline,
    };
  }
  tvView() {
    const v = this.common();
    v.hole = this.revealed ? Object.fromEntries(this.players.filter((p) => !this.folded.has(p.id)).map((p) => [p.id, this.hole[p.id]])) : {};
    v.evals = this.revealed ? this.evals : null;
    return v;
  }
  phoneView(p) {
    const v = this.common();
    v.hole = this.hole[p.id];
    v.toCall = this.toCall(p);
    v.mine = this.actor?.id === p.id;
    v.canRaise = this.chips[p.id] > this.toCall(p) && this.total[p.id] < this.cap;
    v.evals = this.revealed ? this.evals : null;
    return v;
  }
}
