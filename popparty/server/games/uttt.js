import { Game } from '../game.js';
import { rnd } from '../util.js';

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const TURN_MS = 30000;

const lineWin = (a) => {
  for (const [x, y, z] of LINES) if (a[x] && a[x] === a[y] && a[x] === a[z] && a[x] < 3) return a[x];
  return 0;
};

export default class Uttt extends Game {
  static meta = {
    id: 'uttt',
    name: 'Morpion Ultime',
    emoji: '❌',
    tagline: '9 morpions en un : ta case décide où l’autre joue.',
    desc: 'Le morpion en version tactique : la grille contient 9 petits morpions. La case que tu choisis dans un petit morpion détermine dans lequel de ces 9 l’adversaire devra jouer. Gagne 3 petits morpions alignés pour remporter la partie !',
    rules: [
      'Joue une croix ou un rond dans un petit morpion. La case choisie envoie l’adversaire dans le petit morpion de la même position.',
      'Gagne un petit morpion en alignant 3 symboles : il devient à toi.',
      'Aligne 3 petits morpions gagnés pour remporter la partie. Si on t’envoie dans un morpion fini, tu joues où tu veux !',
    ],
    min: 2,
    max: 2,
    color: '#7c5cff',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    this.cells = Array.from({ length: 9 }, () => Array(9).fill(0));
    this.bw = Array(9).fill(0);
    this.forced = -1;
    this.turn = 0;
    this.last = null;
    this.phase = 'play';
    this.armTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }
  mark(id) {
    return this.players[0].id === id ? 1 : 2;
  }

  legal() {
    const out = [];
    for (let b = 0; b < 9; b++) {
      if (this.bw[b] || (this.forced >= 0 && b !== this.forced)) continue;
      for (let i = 0; i < 9; i++) if (!this.cells[b][i]) out.push([b, i]);
    }
    return out;
  }

  armTurn() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => {
      const l = this.legal();
      const m = l[rnd(l.length)];
      this.place(this.cur, m[0], m[1]);
    });
    if (this.cur.bot) this.botThink(() => this.botMove(), 800, 1600);
    this.upd();
  }

  botMove() {
    const me = this.mark(this.cur.id);
    const opp = 3 - me;
    let best = [];
    let bs = -Infinity;
    for (const [b, i] of this.legal()) {
      let s = Math.random() * this.byLevel(6, 0.5, 0.1);
      const c = this.cells[b].slice();
      c[i] = me;
      if (lineWin(c)) {
        s += 10;
        const bw = this.bw.slice();
        bw[b] = me;
        if (lineWin(bw)) s += 100;
        else if (bw.filter((x) => x === me).length) s += 1;
      }
      const o = this.cells[b].slice();
      o[i] = opp;
      if (lineWin(o)) s += 6;
      if (i === 4) s += 1.2;
      if ([0, 2, 6, 8].includes(i)) s += 0.5;
      // l'envoi de l'adversaire
      if (this.bw[i] || this.cells[i].every(Boolean)) s -= 4;
      else {
        for (let k = 0; k < 9; k++) {
          if (this.cells[i][k]) continue;
          const t = this.cells[i].slice();
          t[k] = opp;
          if (lineWin(t)) { s -= 7; break; }
        }
      }
      if (s > bs) { bs = s; best = [[b, i]]; } else if (s === bs) best.push([b, i]);
    }
    const m = best[rnd(best.length)];
    this.place(this.cur, m[0], m[1]);
  }

  onAct(p, msg) {
    if (this.phase !== 'play' || p.id !== this.cur.id || msg.a !== 'place') return;
    const b = Number(msg.b);
    const i = Number(msg.i);
    if (!this.legal().some((m) => m[0] === b && m[1] === i)) return this.toast(p, 'Joue dans le morpion indiqué');
    this.place(p, b, i);
  }

  place(p, b, i) {
    const me = this.mark(p.id);
    this.cells[b][i] = me;
    this.last = [b, i];
    this.sfx('pop');
    if (!this.bw[b]) {
      const w = lineWin(this.cells[b]);
      if (w) {
        this.bw[b] = w;
        this.sfx('ok');
      } else if (this.cells[b].every(Boolean)) this.bw[b] = 3;
    }
    const bigWin = lineWin(this.bw);
    if (bigWin) return this.end(this.players[bigWin - 1]);
    if (this.bw.every(Boolean)) {
      const a = this.bw.filter((x) => x === 1).length;
      const c = this.bw.filter((x) => x === 2).length;
      return this.end(a === c ? null : this.players[a > c ? 0 : 1]);
    }
    this.forced = this.bw[i] ? -1 : i;
    this.turn = 1 - this.turn;
    this.armTurn();
  }

  end(winner) {
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    this.sfx('win');
    const rows = this.players.map((p) => ({ id: p.id, score: p.id === this.winner ? 100 : this.winner ? 0 : 50, note: `${this.bw.filter((x) => x === this.mark(p.id)).length} petits morpions` })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(4000, () => this.finish(rows, { title: winner ? `${winner.name} gagne !` : 'Match nul' }));
  }

  common() {
    return { phase: this.phase, cells: this.cells, bw: this.bw, forced: this.forced, turn: this.cur.id, marks: { [this.players[0].id]: 1, [this.players[1].id]: 2 }, last: this.last, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
