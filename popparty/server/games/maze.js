import { Game } from '../game.js';
import { rnd, rndRange, shuffle } from '../util.js';

const MW = 25;
const MH = 15;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const BIT = [1, 2, 4, 8]; // N E S W

function genMaze() {
  const cells = new Array(MW * MH).fill(0);
  const seen = new Array(MW * MH).fill(false);
  const stack = [[0, 0]];
  seen[0] = true;
  while (stack.length) {
    const [x, y] = stack.at(-1);
    const opts = shuffle([0, 1, 2, 3]).filter((d) => {
      const nx = x + DX[d];
      const ny = y + DY[d];
      return nx >= 0 && ny >= 0 && nx < MW && ny < MH && !seen[ny * MW + nx];
    });
    if (!opts.length) { stack.pop(); continue; }
    const d = opts[0];
    const nx = x + DX[d];
    const ny = y + DY[d];
    cells[y * MW + x] |= BIT[d];
    cells[ny * MW + nx] |= BIT[(d + 2) % 4];
    seen[ny * MW + nx] = true;
    stack.push([nx, ny]);
  }
  // quelques passages supplémentaires pour créer des boucles
  for (let k = 0; k < 18; k++) {
    const x = rnd(MW - 1);
    const y = rnd(MH - 1);
    const d = rnd(2) === 0 ? 1 : 2;
    const nx = x + DX[d];
    const ny = y + DY[d];
    cells[y * MW + x] |= BIT[d];
    cells[ny * MW + nx] |= BIT[(d + 2) % 4];
  }
  return cells;
}

export default class Maze extends Game {
  static meta = {
    id: 'maze',
    name: 'Labyrinthe Duel',
    emoji: '🌀',
    tagline: 'Trouve la sortie du labyrinthe avant les autres.',
    desc: 'Tous les joueurs partent du même coin d’un grand labyrinthe affiché sur la TV. Dirige ton pion avec la croix directionnelle de ton téléphone et fonce vers la sortie. Ramasse les éclairs ⚡ pour courir plus vite pendant quelques secondes !',
    rules: [
      'Utilise la croix directionnelle (reste appuyé pour avancer en continu) pour guider ton pion.',
      '⚡ Un éclair te rend plus rapide pendant 4 secondes.',
      'Atteins la sortie 🚩 le premier : 3 points, puis 2, puis 1. Plusieurs manches, labyrinthe différent à chaque fois.',
    ],
    min: 2,
    max: 4,
    color: '#2ec4b6',
    duration: '5 min',
    tags: ['reflexion', 'course', 'duo'],
    bots: true,
  };

  start() {
    this.R = this.rounds(3);
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Labyrinthe Duel — résultats' });
    this.cells = genMaze();
    this.pos = Object.fromEntries(this.ids.map((id) => [id, [0, 0]]));
    this.last = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.boost = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.finished = [];
    this.bolts = [];
    for (let k = 0; k < 5; k++) this.bolts.push([2 + rnd(MW - 4), rnd(MH)]);
    this.phase = 'ready';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.emitTv('maze', { cells: this.cells, W: MW, H: MH, bolts: this.bolts });
    this.sfx('start');
    this.after(3500, () => this.go());
    this.upd();
  }

  onTvSync() {
    if (this.cells) {
      this.emitTv('maze', { cells: this.cells, W: MW, H: MH, bolts: this.bolts });
      this.emitTv('pos', this.ids.map((id, i) => [i, ...this.pos[id], this.boost[id] > Date.now() ? 1 : 0]));
    }
  }

  go() {
    this.phase = 'run';
    this.t0 = Date.now();
    this.deadline = this.t0 + 75000;
    this.timer = this.after(75000, () => this.endRound());
    for (const p of this.players) if (p.bot) this.botRun(p, rndRange(0.9, 1.25));
    this.emitTv('pos', this.ids.map((id, i) => [i, 0, 0, 0]));
    this.upd();
  }

  path(from) {
    // BFS jusqu'à la sortie
    const goal = (MH - 1) * MW + (MW - 1);
    const start = from[1] * MW + from[0];
    const prev = new Map([[start, -1]]);
    const q = [start];
    while (q.length) {
      const c = q.shift();
      if (c === goal) break;
      const x = c % MW;
      const y = Math.floor(c / MW);
      for (let d = 0; d < 4; d++) {
        if (!(this.cells[c] & BIT[d])) continue;
        const n = (y + DY[d]) * MW + x + DX[d];
        if (!prev.has(n)) { prev.set(n, c); q.push(n); }
      }
    }
    const steps = [];
    let c = goal;
    while (prev.get(c) !== -1 && prev.has(c)) { const p = prev.get(c); steps.push(this.dirBetween(p, c)); c = p; }
    return steps.reverse();
  }

  dirBetween(a, b) {
    const dx = (b % MW) - (a % MW);
    const dy = Math.floor(b / MW) - Math.floor(a / MW);
    return DX.findIndex((v, i) => v === dx && DY[i] === dy);
  }

  botRun(p, pace) {
    const step = () => {
      if (this.phase !== 'run' || this.finished.includes(p.id)) return;
      const path = this.path(this.pos[p.id]);
      if (path.length) this.move(p, path[0]);
      this.after((this.boost[p.id] > Date.now() ? 105 : 215) * pace * rndRange(0.9, 1.15), step);
    };
    this.after(600, step);
  }

  onAct(p, msg) {
    if (msg.a === 'move') this.move(p, Number(msg.d));
  }

  move(p, d) {
    if (this.phase !== 'run' || this.finished.includes(p.id) || !(d >= 0 && d < 4)) return;
    const now = Date.now();
    const gap = this.boost[p.id] > now ? 85 : 150;
    if (now - this.last[p.id] < gap) return;
    const [x, y] = this.pos[p.id];
    if (!(this.cells[y * MW + x] & BIT[d])) return;
    this.last[p.id] = now;
    const nx = x + DX[d];
    const ny = y + DY[d];
    this.pos[p.id] = [nx, ny];
    const bi = this.bolts.findIndex((b) => b[0] === nx && b[1] === ny);
    if (bi >= 0) {
      this.bolts.splice(bi, 1);
      this.boost[p.id] = now + 4000;
      this.emitTv('maze', { cells: this.cells, W: MW, H: MH, bolts: this.bolts });
      this.sfx('ok');
    }
    this.emitTv('pos', this.ids.map((id, i) => [i, ...this.pos[id], this.boost[id] > now ? 1 : 0]));
    if (nx === MW - 1 && ny === MH - 1) {
      this.finished.push(p.id);
      const pts = Math.max(1, this.players.length - this.finished.length + 1);
      this.addScore(p, pts);
      this.sfx('win');
      if (this.finished.length === 1) {
        this.cancel(this.timer);
        this.deadline = now + 20000;
        this.timer = this.after(20000, () => this.endRound());
      }
      if (this.finished.length >= this.players.length) this.endRound();
      else this.upd();
    }
  }

  endRound() {
    if (this.phase !== 'run') return;
    this.cancel(this.timer);
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4500;
    this.after(4500, () => this.nextRound());
    this.upd();
  }

  common() {
    return { phase: this.phase, round: this.round, R: this.R, finished: this.finished, ids: this.ids, board: this.rankByScore(), t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}

export { rndRange };
