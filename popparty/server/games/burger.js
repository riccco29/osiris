import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

export const INGR = { bun: '🍞', steak: '🥩', cheese: '🧀', salad: '🥬', tomato: '🍅', bacon: '🥓', onion: '⭕', pickle: '🥒', egg: '🍳' };
const MIDDLE = ['steak', 'cheese', 'salad', 'tomato', 'bacon', 'onion', 'pickle', 'egg'];
const ROUND_MS = 32000;
const GRACE = 5000;

export default class Burger extends Game {
  static meta = {
    id: 'burger',
    name: 'Burger Rush',
    emoji: '🍔',
    tagline: 'Monte la commande exacte plus vite que le chef d’en face.',
    desc: 'Une commande de burger s’affiche : empile les ingrédients dans le bon ordre, du pain du bas au pain du haut, le plus vite possible ! Une erreur et ton burger s’effondre. Les commandes sont de plus en plus longues.',
    rules: [
      'Une commande apparaît (ex. pain, steak, fromage, salade, pain). Touche les ingrédients DANS L’ORDRE.',
      'Une erreur renverse ton burger : tu dois tout recommencer (et tu es bloqué une seconde).',
      'Le plus rapide à finir marque le plus de points. Les commandes s’allongent à chaque manche.',
    ],
    min: 2,
    max: 4,
    color: '#ff9f1c',
    duration: '4 min',
    tags: ['cuisine', 'action', 'duo'],
    bots: true,
  };

  start() {
    this.R = this.rounds(5);
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Burger Rush — résultats' });
    const n = Math.min(6, 2 + Math.ceil(this.round * 0.9));
    const mid = Array.from({ length: n }, () => MIDDLE[rnd(MIDDLE.length)]);
    this.order = ['bun', ...mid, 'bun'];
    this.prog = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.done = [];
    this.lock = {};
    this.gain = {};
    this.errs = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.phase = 'ready';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3200;
    this.sfx('start');
    this.after(3200, () => this.go());
    this.upd();
  }

  go() {
    this.phase = 'cook';
    this.t0 = Date.now();
    this.deadline = this.t0 + ROUND_MS;
    this.timer = this.after(ROUND_MS, () => this.endRound());
    for (const p of this.players) if (p.bot) this.botStep(p, rndRange(0.85, 1.2) * this.slow);
    this.upd();
  }

  botStep(p, pace) {
    this.botThink(() => {
      if (this.phase !== 'cook' || this.prog[p.id] >= this.order.length) return;
      const slip = Math.random() < this.byLevel(0.12, 0.06, 0.02);
      const wrong = MIDDLE[rnd(MIDDLE.length)];
      this.tap(p, slip ? wrong : this.order[this.prog[p.id]]);
      this.botStep(p, pace);
    }, 650 * pace, 1150 * pace);
  }

  onAct(p, msg) {
    if (msg.a === 'tap' && typeof msg.k === 'string') this.tap(p, msg.k);
  }

  tap(p, k) {
    if (this.phase !== 'cook' || this.done.includes(p.id) || !INGR[k]) return;
    const now = Date.now();
    if ((this.lock[p.id] ?? 0) > now) return;
    if (this.order[this.prog[p.id]] === k) {
      this.prog[p.id]++;
      this.sfx('pop');
      if (this.prog[p.id] >= this.order.length) {
        this.done.push(p.id);
        const pts = [100, 65, 40, 25][this.done.length - 1] ?? 20;
        this.gain[p.id] = pts;
        this.addScore(p, pts);
        this.sfx('ok');
        if (this.done.length === 1) {
          this.cancel(this.timer);
          this.deadline = now + GRACE;
          this.timer = this.after(GRACE, () => this.endRound());
        }
        if (this.done.length >= this.players.length) this.endRound();
      }
    } else {
      this.prog[p.id] = 0;
      this.errs[p.id]++;
      this.lock[p.id] = now + 1000;
      this.sfx('buzz');
      this.emitPlayer(p, 'vibrate', 200);
    }
    this.upd();
  }

  endRound() {
    if (this.phase !== 'cook') return;
    this.cancel(this.timer);
    for (const p of this.players) if (!this.done.includes(p.id)) {
      const pts = this.prog[p.id] * 4;
      this.gain[p.id] = pts;
      this.addScore(p, pts);
    }
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4000;
    this.after(4000, () => this.nextRound());
    this.upd();
  }

  common() {
    return { phase: this.phase, round: this.round, R: this.R, order: this.order, prog: this.prog, done: this.done, gain: this.gain, ids: this.ids, board: this.rankByScore(), lock: this.lock, t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
