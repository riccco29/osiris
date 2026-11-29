import { Game } from '../game.js';
import { rnd, pick } from '../util.js';

const W = 64;
const H = 36;
const TICK = 40;
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
const BOOST_MS = 3200;

export default class Tron extends Game {
  static meta = {
    id: 'tron',
    name: 'Cycles de Lumière',
    emoji: '🏍️',
    tagline: 'Laisse une traine lumineuse, fais crasher les autres !',
    desc: 'Chaque joueur pilote une moto de lumière qui laisse un mur derrière elle. Tourne à gauche ou à droite avec ton téléphone, évite les murs et piège tes adversaires ! Ramasse les bonus ⚡ turbo, 🛡 bouclier et ✂️ ciseaux.',
    rules: [
      'Ta moto avance toute seule : utilise les deux gros boutons pour tourner à gauche ou à droite.',
      'Si tu touches un mur (bord ou traînée), tu es éliminé. Le dernier en vie gagne la manche.',
      'Bonus : ⚡ turbo, 🛡 traverser un mur une fois, ✂️ effacer ta traînée.',
    ],
    min: 2,
    max: 12,
    color: '#2ec4b6',
    duration: '5 min',
    bots: true,
  };

  start() {
    this.R = this.rounds(3);
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Cycles de Lumière — résultats' });
    this.grid = new Uint8Array(W * H);
    const n = this.players.length;
    const cx = W / 2;
    const cy = H / 2;
    this.st = this.players.map((p, i) => {
      const a = (i / n) * Math.PI * 2 + Math.PI / 2 * (this.round % 2);
      const x = Math.round(cx + Math.cos(a) * (W * 0.38));
      const y = Math.round(cy + Math.sin(a) * (H * 0.38));
      const dx = cx - x;
      const dy = cy - y;
      const dir = Math.abs(dx) / W > Math.abs(dy) / H ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
      this.grid[y * W + x] = i + 1;
      return { id: p.id, idx: i + 1, x: Math.max(1, Math.min(W - 2, x)), y: Math.max(1, Math.min(H - 2, y)), dir, alive: true, boostUntil: 0, shield: false, q: [], cd: 3 };
    });
    for (const s of this.st) this.grid[s.y * W + s.x] = s.idx;
    this.pickups = [];
    this.ticks = 0;
    this.deadCount = 0;
    this.roundPts = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.winnerId = null;
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.emitTv('snap', this.snapshot());
    this.sfx('start');
    this.after(3500, () => {
      this.phase = 'play';
      this.loop = this.every(TICK, () => this.tick());
      this.upd();
    });
    this.upd();
  }

  snapshot() {
    return { W, H, grid: Array.from(this.grid), heads: this.st.map((s) => [s.idx, s.x, s.y, s.dir, s.alive ? 1 : 0]), pk: this.pickups };
  }

  onTvSync() {
    if (this.st) this.emitTv('snap', this.snapshot());
  }

  onAct(p, msg) {
    if (this.phase !== 'play' && this.phase !== 'countdown') return;
    const s = this.st.find((x) => x.id === p.id);
    if (!s || !s.alive || msg.a !== 't') return;
    const d = msg.d === -1 ? -1 : 1;
    if (s.q.length < 2) s.q.push(d);
  }

  /** Robot : regarde devant lui, tourne vers le côté le plus dégagé quand un mur approche. */
  botSteer(s) {
    const free = (x, y) => x >= 0 && y >= 0 && x < W && y < H && this.grid[y * W + x] === 0;
    const look = (dir) => {
      let n = 0;
      let x = s.x;
      let y = s.y;
      while (n < 16) {
        x += DX[dir];
        y += DY[dir];
        if (!free(x, y)) break;
        n++;
      }
      return n;
    };
    const f = look(s.dir);
    const l = look((s.dir + 3) % 4);
    const r = look((s.dir + 1) % 4);
    let turn = 0;
    if (f <= this.byLevel(1, 2, 4) && Math.random() > this.byLevel(0.15, 0.06, 0.01)) turn = l === r ? (Math.random() < 0.5 ? -1 : 1) : l > r ? -1 : 1;
    else if (f > 5 && Math.random() < 0.035) turn = Math.random() < 0.5 ? -1 : 1; // petit zigzag pour piéger
    if (turn === -1 && l === 0) turn = 0;
    if (turn === 1 && r === 0) turn = 0;
    if (turn) s.q.push(turn);
  }

  spawnPickup() {
    if (this.pickups.length >= 3) return;
    for (let k = 0; k < 20; k++) {
      const x = 2 + rnd(W - 4);
      const y = 2 + rnd(H - 4);
      if (this.grid[y * W + x] === 0 && !this.pickups.some((q) => q[0] === x && q[1] === y)) {
        this.pickups.push([x, y, pick(['b', 's', 'e'])]);
        return true;
      }
    }
    return false;
  }

  tick() {
    if (this.phase !== 'play') return;
    const now = Date.now();
    this.ticks++;
    let pkChanged = false;
    if (this.ticks % 130 === 0 && this.spawnPickup()) pkChanged = true;

    for (const s of this.st) if (s.alive && s.q.length === 0 && s.cd <= 2 && this.isBot(s.id)) this.botSteer(s);
    const moves = [];
    for (const s of this.st) {
      if (!s.alive) continue;
      s.cd--;
      if (s.cd > 0) continue;
      if (s.q.length) s.dir = (s.dir + (s.q.shift() === -1 ? 3 : 1)) % 4;
      s.cd = now < s.boostUntil ? 2 : 3;
      moves.push({ s, nx: s.x + DX[s.dir], ny: s.y + DY[s.dir] });
    }
    if (!moves.length && !pkChanged) return;

    const dying = new Set();
    for (const m of moves) {
      const { s, nx, ny } = m;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) dying.add(s);
      else if (this.grid[ny * W + nx] !== 0) {
        if (s.shield) {
          s.shield = false;
          m.phase = true;
        } else dying.add(s);
      }
    }
    // collisions frontales
    for (const a of moves) for (const b of moves) if (a !== b && a.nx === b.nx && a.ny === b.ny) {
      dying.add(a.s);
      dying.add(b.s);
    }

    const movedOut = [];
    const erased = [];
    for (const m of moves) {
      const { s, nx, ny } = m;
      if (dying.has(s)) continue;
      s.x = nx;
      s.y = ny;
      if (!m.phase) this.grid[ny * W + nx] = s.idx;
      movedOut.push([s.idx, nx, ny, s.dir]);
      const k = this.pickups.findIndex((q) => q[0] === nx && q[1] === ny);
      if (k >= 0) {
        const t = this.pickups[k][2];
        this.pickups.splice(k, 1);
        pkChanged = true;
        if (t === 'b') s.boostUntil = now + BOOST_MS;
        else if (t === 's') s.shield = true;
        else {
          for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === s.idx) this.grid[i] = 0;
          this.grid[ny * W + nx] = s.idx;
          erased.push(s.idx);
        }
        this.sfx('ok');
      }
    }
    const died = [...dying];
    if (died.length) {
      const base = this.deadCount;
      for (const s of died) {
        s.alive = false;
        this.roundPts[s.id] = base;
      }
      this.deadCount += died.length;
      this.sfx('hit');
    }
    this.emitTv('tick', { m: movedOut, d: died.map((s) => s.idx), er: erased, pk: pkChanged ? this.pickups : undefined, bs: this.st.map((s) => (now < s.boostUntil ? 1 : 0) + (s.shield ? 2 : 0)) });

    const alive = this.st.filter((s) => s.alive);
    if (died.length) this.upd();
    if (alive.length <= 1) this.endRound(alive[0]);
  }

  endRound(winner) {
    this.cancel(this.loop);
    const n = this.players.length;
    if (winner) {
      this.roundPts[winner.id] = n - 1 + 2;
      this.winnerId = winner.id;
    }
    for (const id of this.ids) this.addScore(id, this.roundPts[id]);
    this.phase = 'between';
    this.t0 = Date.now();
    this.deadline = this.t0 + 6000;
    this.sfx('win');
    this.after(6000, () => this.nextRound());
    this.upd();
  }

  tvView() {
    return {
      phase: this.phase,
      round: this.round,
      R: this.R,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winnerId,
      players: this.st.map((s) => ({ id: s.id, idx: s.idx, alive: s.alive, score: this.scores[s.id], pts: this.roundPts[s.id] })),
    };
  }

  phoneView(p) {
    const s = this.st?.find((x) => x.id === p.id);
    return { phase: this.phase, round: this.round, R: this.R, alive: !!s?.alive, idx: s?.idx, deadline: this.deadline, t0: this.t0, pts: this.roundPts[p.id], score: this.scores[p.id], winner: this.winnerId === p.id };
  }
}
