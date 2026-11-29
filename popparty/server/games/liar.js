import { Game } from '../game.js';
import { rnd, pick } from '../util.js';

const TURN = 30000;
const REVEAL = 9000;

/** Une enchère est-elle valide après `prev` ? (règles du Perudo : les 1 sont jokers) */
export function validBid(prev, qty, face, total) {
  if (!Number.isInteger(qty) || !Number.isInteger(face) || face < 1 || face > 6 || qty < 1 || qty > total) return false;
  if (!prev) return true;
  const { qty: q0, face: f0 } = prev;
  if (f0 !== 1 && face !== 1) return qty > q0 || (qty === q0 && face > f0);
  if (f0 !== 1 && face === 1) return qty >= Math.ceil(q0 / 2);
  if (f0 === 1 && face !== 1) return qty >= q0 * 2 + 1;
  return qty > q0;
}

export default class Liar extends Game {
  static meta = {
    id: 'liar',
    name: 'Dés Menteurs',
    emoji: '🎲',
    tagline: 'Bluffe sur tes dés cachés. Menteur !',
    desc: 'Chacun a 5 dés cachés sous son gobelet. À tour de rôle, annoncez combien de dés d’une valeur il y a en tout sur la table… quitte à bluffer. Si tu penses que l’enchère est trop haute, crie « Menteur ! ». Le perdant perd un dé. Le dernier avec des dés gagne.',
    rules: [
      'Tu vois tes dés sur ton téléphone. Les autres ne les voient pas.',
      'Enchéris : « il y a au moins 4 dés de 🎲 5 sur la table » (les 1 sont des jokers). Il faut toujours monter l’enchère.',
      'Ou crie « Menteur ! » : si l’enchère est fausse, l’enchérisseur perd un dé, sinon c’est toi. Dernier survivant = vainqueur.',
    ],
    min: 2,
    max: 8,
    color: '#e63946',
    duration: '10 min',
    bots: true,
  };

  start() {
    this.count = Object.fromEntries(this.ids.map((id) => [id, 5]));
    this.dice = {};
    this.out = [];
    this.newRound(pick(this.players).id);
    this.sfx('start');
  }

  get total() {
    return Object.values(this.count).reduce((a, b) => a + b, 0);
  }
  aliveIds() {
    return this.ids.filter((id) => this.count[id] > 0);
  }
  nextAlive(id) {
    const ids = this.ids;
    let i = ids.indexOf(id);
    for (let k = 0; k < ids.length; k++) {
      i = (i + 1) % ids.length;
      if (this.count[ids[i]] > 0) return ids[i];
    }
    return id;
  }

  newRound(starter) {
    this.round = (this.round ?? 0) + 1;
    for (const id of this.aliveIds()) this.dice[id] = Array.from({ length: this.count[id] }, () => 1 + rnd(6));
    this.bid = null;
    this.history = [];
    this.result = null;
    this.turn = this.count[starter] > 0 ? starter : this.nextAlive(starter);
    this.phase = 'bid';
    this.armTurn();
    this.sfx('whoosh');
  }

  armTurn() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN;
    this.timer = this.after(TURN, () => this.timeout());
    this.cancelBots();
    const tp = this.player(this.turn);
    if (tp?.bot && this.phase === 'bid') this.botThink(() => this.botBid(tp), 1500, 3800);
    this.upd();
  }

  /** Robot : estime combien de dés de chaque valeur existent (ses dés + probabilités) et enchérit ou crie « Menteur ! ». */
  botBid(p) {
    if (this.phase !== 'bid' || this.turn !== p.id) return;
    const mine = this.dice[p.id] ?? [];
    const others = this.total - mine.length;
    const exp = (f) => mine.filter((d) => d === f || (f !== 1 && d === 1)).length + others * (f === 1 ? 1 / 6 : 1 / 3);
    const bid = this.bid;
    if (bid && bid.qty > exp(bid.face) + 0.7 + Math.random() * 1.1) return this.callLiar(p.id);
    let best = null;
    let bs = -Infinity;
    for (let f = 1; f <= 6; f++) {
      for (let q = 1; q <= this.total; q++) {
        if (!validBid(bid, q, f, this.total)) continue;
        const score = -Math.abs(q - Math.round(exp(f))) - (bid ? 0.35 * (q - bid.qty) : 0) + Math.random() * 1.3;
        if (score > bs) { bs = score; best = { q, f }; }
      }
    }
    if (!best) return bid ? this.callLiar(p.id) : this.placeBid(p.id, 1, 1 + rnd(6));
    this.placeBid(p.id, best.q, best.f);
  }

  timeout() {
    if (this.phase !== 'bid') return;
    if (this.bid) this.callLiar(this.turn);
    else this.placeBid(this.turn, 1, 1 + rnd(6));
  }

  onAct(p, msg) {
    if (this.phase !== 'bid' || p.id !== this.turn) return;
    if (msg.a === 'bid') {
      if (!validBid(this.bid, Number(msg.qty), Number(msg.face), this.total)) {
        this.toast(p, 'Enchère invalide : il faut monter !');
        return;
      }
      this.placeBid(p.id, Number(msg.qty), Number(msg.face));
    } else if (msg.a === 'liar' && this.bid) this.callLiar(p.id);
  }

  placeBid(id, qty, face) {
    this.bid = { qty, face, by: id };
    this.history.push({ id, qty, face });
    this.turn = this.nextAlive(id);
    this.sfx('pop');
    this.armTurn();
  }

  callLiar(caller) {
    this.cancel(this.timer);
    this.cancelBots();
    const { qty, face, by } = this.bid;
    let actual = 0;
    for (const id of this.aliveIds()) for (const d of this.dice[id]) if (d === face || (face !== 1 && d === 1)) actual++;
    const bidTrue = actual >= qty;
    const loser = bidTrue ? caller : by;
    this.count[loser]--;
    const eliminated = this.count[loser] === 0;
    if (eliminated) this.out.push(loser);
    this.result = { caller, bidder: by, qty, face, actual, bidTrue, loser, eliminated, dice: { ...this.dice } };
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.t0 + REVEAL;
    this.sfx(eliminated ? 'boom' : bidTrue ? 'bad' : 'ok');
    this.after(REVEAL, () => this.afterReveal());
    this.upd();
  }

  afterReveal() {
    const alive = this.aliveIds();
    if (alive.length <= 1) {
      const winner = alive[0];
      const order = [winner, ...[...this.out].reverse()];
      const rows = order.map((id, i) => ({ id, score: this.players.length - i, note: i === 0 ? 'dernier survivant' : '' }));
      return this.finish(rows, { title: 'Dés Menteurs — résultats', strict: true });
    }
    this.newRound(this.result.loser);
  }

  tvView() {
    const v = {
      phase: this.phase,
      round: this.round,
      turn: this.turn,
      t0: this.t0,
      deadline: this.deadline,
      count: this.count,
      total: this.total,
      bid: this.bid,
      history: this.history.slice(-6),
      order: this.ids,
    };
    if (this.phase === 'reveal') v.result = this.result;
    return v;
  }

  phoneView(p) {
    const v = {
      phase: this.phase,
      round: this.round,
      turn: this.turn,
      t0: this.t0,
      deadline: this.deadline,
      mine: this.dice[p.id] ?? [],
      alive: this.count[p.id] > 0,
      count: this.count,
      total: this.total,
      bid: this.bid,
      order: this.ids,
    };
    if (this.phase === 'reveal') v.result = { ...this.result, dice: undefined };
    return v;
  }
}
