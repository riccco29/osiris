import { Game } from '../game.js';
import { rnd, pick } from '../util.js';

const START = [1, 14, 27, 40];
const TURN_MS = 25000;
const GOAL = 56;

export default class Ludo extends Game {
  static meta = {
    id: 'ludo',
    name: 'Petits Chevaux',
    emoji: '🐴',
    tagline: 'Sors tes chevaux avec un 6 et fais le tour avant les autres.',
    desc: 'Le jeu des petits chevaux : lance le dé, sors un cheval de l’écurie avec un 6, fais le tour du plateau et rentre dans ta maison. Tu peux renvoyer les chevaux adverses à l’écurie en tombant sur eux. Il faut un nombre exact pour arriver au centre !',
    rules: [
      'Il faut un 6 pour sortir un cheval de l’écurie. Un 6 te permet aussi de rejouer.',
      'Avance de la valeur du dé. Si tu tombes sur un cheval adverse (hors case de départ), il retourne à l’écurie.',
      'Entre dans ta maison colorée et arrive au centre avec le nombre exact. Premier à rentrer ses 4 chevaux gagne !',
    ],
    min: 2,
    max: 4,
    color: '#ff6b35',
    duration: '10 min',
    tags: ['plateau', 'course', 'duo'],
    bots: true,
  };

  start() {
    const n = this.players.length;
    const seats = n === 2 ? [0, 2] : n === 3 ? [0, 1, 2] : [0, 1, 2, 3];
    this.seat = Object.fromEntries(this.players.map((p, i) => [p.id, seats[i]]));
    this.pieces = Object.fromEntries(this.ids.map((id) => [id, [-1, -1, -1, -1]]));
    this.turn = 0;
    this.d = null;
    this.movable = [];
    this.log = '';
    this.sixes = 0;
    this.begin();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }

  begin() {
    this.cancel(this.timer);
    this.phase = 'roll';
    this.d = null;
    this.movable = [];
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.roll(this.cur));
    if (this.cur.bot) this.botThink(() => this.roll(this.cur), 800, 1500);
    this.upd();
  }

  onAct(p, msg) {
    if (p.id !== this.cur.id) return;
    if (msg.a === 'roll' && this.phase === 'roll') this.roll(p);
    else if (msg.a === 'move' && this.phase === 'move') {
      const k = Number(msg.k);
      if (this.movable.includes(k)) this.move(p, k);
    }
  }

  absOf(id, pos) {
    return (START[this.seat[id]] + pos) % 52;
  }

  roll(p) {
    if (this.phase !== 'roll' || p.id !== this.cur.id) return;
    this.cancel(this.timer);
    this.d = 1 + rnd(6);
    this.sfx('whoosh');
    const pcs = this.pieces[p.id];
    this.movable = pcs.map((pos, k) => k).filter((k) => (pcs[k] === -1 ? this.d === 6 : pcs[k] + this.d <= GOAL));
    this.log = `${p.name} fait ${this.d}`;
    if (!this.movable.length) {
      this.phase = 'pause';
      this.t0 = Date.now();
      this.deadline = this.t0 + 1300;
      this.upd();
      return this.after(1300, () => this.endTurn(p));
    }
    this.phase = 'move';
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.move(p, this.bestMove(p)));
    if (p.bot) this.botThink(() => this.move(p, this.bestMove(p)), 800, 1500);
    this.upd();
  }

  bestMove(p) {
    const pcs = this.pieces[p.id];
    let best = this.movable[0];
    let bs = -1;
    for (const k of this.movable) {
      let s = Math.random();
      const to = pcs[k] === -1 ? 0 : pcs[k] + this.d;
      if (to === GOAL) s += 40;
      if (to > 50) s += 12; // entrée dans la maison
      if (pcs[k] === -1) s += 25;
      // capture ?
      if (to <= 50) {
        const a = this.absOf(p.id, to);
        for (const o of this.players) if (o.id !== p.id) {
          if (this.pieces[o.id].some((q) => q >= 0 && q <= 50 && this.absOf(o.id, q) === a) && !START.includes(a)) s += 35;
        }
        // éviter de finir sous le nez d'un adversaire proche
        for (const o of this.players) if (o.id !== p.id) for (const q of this.pieces[o.id]) {
          if (q < 0 || q > 50) continue;
          const dist = (a - this.absOf(o.id, q) + 52) % 52;
          if (dist >= 1 && dist <= 6 && !START.includes(a)) s -= 4;
        }
      }
      s += (pcs[k] >= 0 ? pcs[k] : 0) * 0.05;
      if (s > bs) { bs = s; best = k; }
    }
    return best;
  }

  move(p, k) {
    if (this.phase !== 'move' || p.id !== this.cur.id || !this.movable.includes(k)) return;
    this.cancel(this.timer);
    const pcs = this.pieces[p.id];
    const to = pcs[k] === -1 ? 0 : pcs[k] + this.d;
    pcs[k] = to;
    let captured = false;
    if (to <= 50) {
      const a = this.absOf(p.id, to);
      if (!START.includes(a)) {
        for (const o of this.players) if (o.id !== p.id) {
          this.pieces[o.id] = this.pieces[o.id].map((q) => {
            if (q >= 0 && q <= 50 && this.absOf(o.id, q) === a) {
              captured = true;
              return -1;
            }
            return q;
          });
        }
      }
    }
    this.log = `${p.name} avance un cheval${captured ? ' et renvoie un adversaire à l’écurie ! 💥' : to === GOAL ? ' : un cheval arrive au centre ! 🏁' : ''}`;
    this.sfx(captured ? 'boom' : to === GOAL ? 'win' : 'pop');
    if (pcs.every((q) => q === GOAL)) return this.win(p);
    this.phase = 'pause';
    this.t0 = Date.now();
    this.deadline = this.t0 + 900;
    this.upd();
    this.after(900, () => this.endTurn(p, this.d === 6));
  }

  endTurn(p, again = false) {
    if (this.d === 6) again = true;
    if (again && this.sixes < 2) {
      this.sixes++;
      this.log += ' — il rejoue !';
    } else {
      this.sixes = 0;
      this.turn = (this.turn + 1) % this.players.length;
    }
    this.begin();
  }

  win(p) {
    this.phase = 'over';
    this.winner = p.id;
    const progress = (id) => this.pieces[id].reduce((a, q) => a + Math.max(0, q + 1), 0);
    const rows = this.players.map((x) => ({ id: x.id, score: x.id === p.id ? 1000 : progress(x.id), note: `${this.pieces[x.id].filter((q) => q === GOAL).length} chevaux arrivés` })).sort((a, b) => b.score - a.score);
    this.sfx('win');
    this.upd();
    this.after(4000, () => this.finish(rows, { title: `${p.name} gagne aux petits chevaux !` }));
  }

  common() {
    return { phase: this.phase, pieces: this.pieces, seat: this.seat, turn: this.cur.id, d: this.d, movable: this.movable, log: this.log, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}

export { pick };
