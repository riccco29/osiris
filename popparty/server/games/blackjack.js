import { Game } from '../game.js';
import { shuffle } from '../util.js';

const BET_MS = 14000;
const ACT_MS = 16000;

const val = (c) => (c.r === 0 ? 11 : Math.min(10, c.r + 1));
export function total(hand) {
  let t = hand.reduce((a, c) => a + val(c), 0);
  let aces = hand.filter((c) => c.r === 0).length;
  while (t > 21 && aces-- > 0) t -= 10;
  return t;
}
const soft = (hand) => hand.some((c) => c.r === 0) && hand.reduce((a, c) => a + val(c), 0) <= 21;

export default class Blackjack extends Game {
  static meta = {
    id: 'blackjack',
    name: 'Blackjack 21',
    emoji: '🎰',
    tagline: 'Approche-toi de 21 sans dépasser, bats le croupier.',
    desc: 'Le casino sur ton téléphone : mise tes jetons, reçois deux cartes et rapproche-toi de 21 sans le dépasser. Tire une carte, reste, ou double ta mise ! Le croupier tire jusqu’à 17. Le joueur avec le plus de jetons à la fin gagne.',
    rules: [
      'Chaque main : mise d’abord (25, 50, 100 ou 250 jetons).',
      '« Carte » pour tirer, « Rester » pour t’arrêter, « Doubler » pour doubler ta mise et tirer UNE seule carte.',
      'Plus de 21 = perdu. Blackjack (As + figure) paie 3 pour 2. Le croupier tire jusqu’à 17.',
    ],
    min: 2,
    max: 5,
    color: '#2a9d5c',
    duration: '6 min',
    tags: ['cartes', 'duo'],
    bots: true,
  };

  start() {
    this.R = this.rounds(5);
    this.hand = 0;
    this.chips = Object.fromEntries(this.ids.map((id) => [id, 500]));
    this.nextHand();
  }

  nextHand() {
    this.hand++;
    if (this.hand > this.R) {
      const rows = this.players.map((p) => ({ id: p.id, score: this.chips[p.id], note: 'jetons' })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Blackjack 21 — résultats' });
    }
    for (const id of this.ids) if (this.chips[id] < 25) this.chips[id] = 25;
    this.deck = shuffle(Array.from({ length: 52 * 2 }, (_, i) => ({ s: Math.floor((i % 52) / 13), r: i % 13 })));
    this.bets = {};
    this.hands = Object.fromEntries(this.ids.map((id) => [id, []]));
    this.status = {};
    this.dealer = [];
    this.reveal = false;
    this.result = null;
    this.phase = 'bet';
    this.t0 = Date.now();
    this.deadline = this.t0 + BET_MS;
    this.timer = this.after(BET_MS, () => this.deal());
    for (const p of this.players) if (p.bot) this.botThink(() => this.bet(p, [25, 50, 100][Math.floor(Math.random() * 3)]), 700, 2500);
    this.upd();
  }

  bet(p, v) {
    if (this.phase !== 'bet' || this.bets[p.id]) return;
    const amount = Math.min(this.chips[p.id], [25, 50, 100, 250].includes(v) ? v : 25);
    this.bets[p.id] = amount;
    this.sfx('tick');
    if (this.players.every((x) => this.bets[x.id])) this.deal();
    else this.upd();
  }

  draw() {
    return this.deck.pop();
  }

  deal() {
    if (this.phase !== 'bet') return;
    this.cancel(this.timer);
    for (const p of this.players) if (!this.bets[p.id]) this.bets[p.id] = Math.min(this.chips[p.id], 25);
    for (let k = 0; k < 2; k++) {
      for (const id of this.ids) this.hands[id].push(this.draw());
      this.dealer.push(this.draw());
    }
    for (const id of this.ids) if (total(this.hands[id]) === 21) this.status[id] = 'blackjack';
    this.sfx('whoosh');
    this.phase = 'deal';
    this.t0 = Date.now();
    this.deadline = this.t0 + 1500;
    this.upd();
    this.after(1500, () => { this.idx = -1; this.nextPlayer(); });
  }

  nextPlayer() {
    this.cancel(this.timer);
    this.idx++;
    while (this.idx < this.players.length && this.status[this.players[this.idx].id]) this.idx++;
    if (this.idx >= this.players.length) return this.dealerPlay();
    const p = this.players[this.idx];
    this.phase = 'act';
    this.t0 = Date.now();
    this.deadline = this.t0 + ACT_MS;
    this.timer = this.after(ACT_MS, () => this.act(p, 'stand'));
    if (p.bot) this.botThink(() => this.botAct(p), 900, 1700);
    this.upd();
  }

  botAct(p) {
    if (this.phase !== 'act' || this.players[this.idx] !== p) return;
    const t = total(this.hands[p.id]);
    const up = val(this.dealer[0]);
    let a = 'stand';
    if (t <= 11 && this.hands[p.id].length === 2 && t >= 10 && this.chips[p.id] >= this.bets[p.id] * 2 && up <= 9) a = 'double';
    else if (t < 12) a = 'hit';
    else if (t < 17 && up >= 7) a = 'hit';
    else if (t === 17 && soft(this.hands[p.id])) a = 'hit';
    this.act(p, a);
  }

  onAct(p, msg) {
    if (msg.a === 'bet') this.bet(p, Number(msg.v));
    else if (['hit', 'stand', 'double'].includes(msg.a)) this.act(p, msg.a);
  }

  act(p, a) {
    if (this.phase !== 'act' || this.players[this.idx] !== p) return;
    this.cancel(this.timer);
    const h = this.hands[p.id];
    if (a === 'double') {
      if (h.length !== 2 || this.chips[p.id] < this.bets[p.id] * 2) a = 'hit';
      else {
        this.bets[p.id] *= 2;
        h.push(this.draw());
        this.sfx('pop');
        this.status[p.id] = total(h) > 21 ? 'bust' : 'stand';
        return this.after(900, () => this.nextPlayer()), this.upd();
      }
    }
    if (a === 'hit') {
      h.push(this.draw());
      this.sfx('pop');
      const t = total(h);
      if (t > 21) { this.status[p.id] = 'bust'; this.sfx('buzz'); this.upd(); return this.after(900, () => this.nextPlayer()); }
      if (t === 21) { this.status[p.id] = 'stand'; this.upd(); return this.after(700, () => this.nextPlayer()); }
      return this.armAct(p);
    }
    this.status[p.id] = 'stand';
    this.nextPlayer();
  }

  armAct(p) {
    this.t0 = Date.now();
    this.deadline = this.t0 + ACT_MS;
    this.timer = this.after(ACT_MS, () => this.act(p, 'stand'));
    if (p.bot) this.botThink(() => this.botAct(p), 900, 1700);
    this.upd();
  }

  dealerPlay() {
    this.phase = 'dealer';
    this.reveal = true;
    this.upd();
    const step = () => {
      const live = this.ids.some((id) => this.status[id] !== 'bust');
      if (live && total(this.dealer) < 17) {
        this.dealer.push(this.draw());
        this.sfx('pop');
        this.upd();
        return this.after(1000, step);
      }
      this.settle();
    };
    this.after(1100, step);
  }

  settle() {
    const dt = total(this.dealer);
    const dBJ = this.dealer.length === 2 && dt === 21;
    const res = {};
    for (const p of this.players) {
      const t = total(this.hands[p.id]);
      const bet = this.bets[p.id];
      let d = 0;
      let label;
      if (this.status[p.id] === 'bust') { d = -bet; label = 'perdu'; }
      else if (this.status[p.id] === 'blackjack') { if (dBJ) { label = 'égalité'; } else { d = Math.round(bet * 1.5); label = 'BLACKJACK'; } }
      else if (dBJ) { d = -bet; label = 'perdu'; }
      else if (dt > 21 || t > dt) { d = bet; label = 'gagné'; }
      else if (t === dt) label = 'égalité';
      else { d = -bet; label = 'perdu'; }
      this.chips[p.id] = Math.max(0, this.chips[p.id] + d);
      res[p.id] = { d, label };
    }
    this.result = res;
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 5000;
    this.sfx('ding');
    this.upd();
    this.after(5000, () => this.nextHand());
  }

  common() {
    return {
      phase: this.phase,
      hand: this.hand,
      R: this.R,
      chips: this.chips,
      bets: this.bets,
      hands: this.hands,
      totals: Object.fromEntries(this.ids.map((id) => [id, total(this.hands[id])])),
      dealer: this.reveal ? this.dealer : this.dealer.map((c, i) => (i === 1 ? null : c)),
      dealerTotal: this.reveal ? total(this.dealer) : this.dealer.length ? val(this.dealer[0]) : 0,
      status: this.status,
      acting: this.phase === 'act' ? this.players[this.idx]?.id : null,
      result: this.result,
      ids: this.ids,
      t0: this.t0,
      deadline: this.deadline,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const v = this.common();
    v.canDouble = this.phase === 'act' && this.players[this.idx] === p && this.hands[p.id].length === 2 && this.chips[p.id] >= this.bets[p.id] * 2;
    return v;
  }
}
