import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

const S = 1000; // arène carrée
const BR = 14; // rayon de la balle
const PL = 190; // longueur de la raquette
const PT = 22; // épaisseur
const DT = 1 / 30;
const LIVES = 5;
// Côtés : 0 gauche, 1 droite, 2 haut, 3 bas
const SIDE_ORDER = [0, 1, 2, 3];

export default class Pong extends Game {
  static meta = {
    id: 'pong',
    name: 'Pong Battle',
    emoji: '🏓',
    tagline: 'Jusqu’à 4 raquettes, une balle qui accélère.',
    desc: 'Chaque joueur défend un côté de l’arène avec sa raquette en faisant glisser son doigt. Laisse passer la balle et tu perds une vie. Plus le temps passe, plus il y a de balles ! Le dernier survivant gagne.',
    rules: [
      'Fais glisser ton doigt sur l’écran pour déplacer ta raquette.',
      'Chaque but encaissé = une vie perdue (5 vies). À 0, ton côté devient un mur.',
      'La balle accélère à chaque rebond et de nouvelles balles apparaissent avec le temps !',
    ],
    min: 2,
    max: 4,
    color: '#4cc9f0',
    duration: '4 min',
    bots: true,
  };

  start() {
    this.sides = {};
    this.paddles = this.players.map((p, i) => {
      const side = SIDE_ORDER[this.players.length === 2 ? (i === 0 ? 0 : 1) : i];
      this.sides[p.id] = side;
      return { id: p.id, idx: i, side, pos: 0.5, target: 0.5, lives: LIVES, hits: 0 };
    });
    this.balls = [];
    this.out = [];
    this.ticks = 0;
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.addBall(true);
    this.emitTv('init', { S, PL, PT, BR });
    this.sfx('start');
    this.after(3500, () => {
      this.phase = 'play';
      for (const b of this.balls) b.wait = 0.4;
      this.loop = this.every(1000 / 30, () => this.tick());
      this.upd();
    });
    this.upd();
  }

  onTvSync() {
    this.emitTv('init', { S, PL, PT, BR });
  }

  addBall(first = false) {
    const alive = this.paddles.filter((p) => p.lives > 0);
    const target = alive.length ? alive[rnd(alive.length)] : null;
    let a = rndRange(-0.6, 0.6);
    if (target) a += [Math.PI, 0, -Math.PI / 2, Math.PI / 2][target.side];
    else a = rndRange(0, Math.PI * 2);
    const sp = 400;
    this.balls.push({ x: S / 2, y: S / 2, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, wait: first ? 99 : 1.2 });
  }

  resetBall(b) {
    const alive = this.paddles.filter((p) => p.lives > 0);
    const target = alive[rnd(alive.length)];
    let a = rndRange(-0.6, 0.6) + [Math.PI, 0, -Math.PI / 2, Math.PI / 2][target?.side ?? 0];
    b.x = S / 2;
    b.y = S / 2;
    b.vx = Math.cos(a) * 400;
    b.vy = Math.sin(a) * 400;
    b.wait = 1.3;
  }

  onAct(p, msg) {
    if (msg.a !== 'p') return;
    const pd = this.paddles.find((x) => x.id === p.id);
    if (pd) pd.target = Math.max(0, Math.min(1, Number(msg.v) || 0));
  }

  tick() {
    if (this.phase !== 'play') return;
    this.ticks++;
    const alive = this.paddles.filter((p) => p.lives > 0);
    for (const p of alive) if (this.isBot(p.id)) this.botAim(p);
    // Raquettes
    for (const p of this.paddles) {
      const d = p.target - p.pos;
      p.pos += Math.max(-2.4 * DT, Math.min(2.4 * DT, d));
    }
    // Balles supplémentaires avec le temps (toutes les 25 s, 3 max)
    if (this.ticks % (30 * 25) === 0 && this.balls.length < 3 && alive.length >= 2) this.addBall();

    for (const b of this.balls) {
      if (b.wait > 0) { b.wait -= DT; continue; }
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      const sp = Math.hypot(b.vx, b.vy);
      const half = PL / 2;
      const sideOf = (side) => alive.find((p) => p.side === side);
      // gauche
      if (b.x - BR < PT) {
        const p = sideOf(0);
        const c = p ? S * (0.1 + 0.8 * p.pos) : null;
        if (p && Math.abs(b.y - c) < half + BR && b.vx < 0) this.bounce(b, p, 'x', (b.y - c) / half, 1);
        else if (b.x - BR < 0) { if (p) this.goal(p, b); else { b.x = BR; b.vx = Math.abs(b.vx); } }
      } else if (b.x + BR > S - PT) {
        const p = sideOf(1);
        const c = p ? S * (0.1 + 0.8 * p.pos) : null;
        if (p && Math.abs(b.y - c) < half + BR && b.vx > 0) this.bounce(b, p, 'x', (b.y - c) / half, -1);
        else if (b.x + BR > S) { if (p) this.goal(p, b); else { b.x = S - BR; b.vx = -Math.abs(b.vx); } }
      }
      if (b.y - BR < PT) {
        const p = sideOf(2);
        const c = p ? S * (0.1 + 0.8 * p.pos) : null;
        if (p && Math.abs(b.x - c) < half + BR && b.vy < 0) this.bounce(b, p, 'y', (b.x - c) / half, 1);
        else if (b.y - BR < 0) { if (p) this.goal(p, b); else { b.y = BR; b.vy = Math.abs(b.vy); } }
      } else if (b.y + BR > S - PT) {
        const p = sideOf(3);
        const c = p ? S * (0.1 + 0.8 * p.pos) : null;
        if (p && Math.abs(b.x - c) < half + BR && b.vy > 0) this.bounce(b, p, 'y', (b.x - c) / half, -1);
        else if (b.y + BR > S) { if (p) this.goal(p, b); else { b.y = S - BR; b.vy = -Math.abs(b.vy); } }
      }
      void sp;
    }
    this.emitTv('tick', { b: this.balls.map((b) => [Math.round(b.x), Math.round(b.y), b.wait > 0 ? 1 : 0]), p: this.paddles.map((p) => [p.side, Math.round(p.pos * 1000) / 1000, p.lives]) });
  }

  /** Robot : suit la balle qui arrive (trajectoire prédite avec rebonds) avec une marge d'erreur. */
  botAim(p) {
    const axis = p.side < 2 ? 'y' : 'x';
    let best = null;
    let bd = Infinity;
    for (const b of this.balls) {
      if (b.wait > 0) continue;
      const toward = p.side === 0 ? b.vx < 0 : p.side === 1 ? b.vx > 0 : p.side === 2 ? b.vy < 0 : b.vy > 0;
      const dist = p.side === 0 ? b.x : p.side === 1 ? S - b.x : p.side === 2 ? b.y : S - b.y;
      if (toward && dist < bd) { bd = dist; best = b; }
    }
    p.skill ??= this.byLevel(rndRange(0.55, 0.72), rndRange(0.78, 0.95), rndRange(0.94, 1));
    if (!best) { p.target = 0.5; return; }
    const vAxis = axis === 'y' ? best.vy : best.vx;
    const vAway = p.side < 2 ? best.vx : best.vy;
    let c = best[axis] + vAxis * (bd / Math.max(80, Math.abs(vAway)));
    c = ((c % (2 * S)) + 2 * S) % (2 * S);
    if (c > S) c = 2 * S - c;
    if (this.ticks % 10 === 0 || p.err === undefined) p.err = rndRange(-1, 1) * 150 * (1 - p.skill);
    p.target = Math.max(0, Math.min(1, ((c + p.err) / S - 0.1) / 0.8));
  }

  bounce(b, p, axis, off, dir) {
    const sp = Math.min(950, Math.hypot(b.vx, b.vy) * 1.045);
    const ang = Math.max(-1, Math.min(1, off)) * 1.0; // ±57°
    if (axis === 'x') {
      b.vx = dir * Math.cos(ang) * sp;
      b.vy = Math.sin(ang) * sp;
      b.x = dir > 0 ? PT + BR + 1 : S - PT - BR - 1;
    } else {
      b.vy = dir * Math.cos(ang) * sp;
      b.vx = Math.sin(ang) * sp;
      b.y = dir > 0 ? PT + BR + 1 : S - PT - BR - 1;
    }
    p.hits++;
    this.emitTv('sfx', 'tock');
  }

  goal(p, b) {
    p.lives--;
    this.sfx('boom');
    this.emitTv('goal', { side: p.side });
    if (p.lives <= 0) {
      this.out.push(p.id);
      const alive = this.paddles.filter((x) => x.lives > 0);
      if (alive.length <= 1) return this.endGame(alive[0]);
    }
    this.resetBall(b);
    this.upd();
  }

  endGame(winner) {
    this.cancel(this.loop);
    this.phase = 'over';
    const order = [winner.id, ...[...this.out].reverse().filter((id) => id !== winner.id)];
    const rows = order.map((id, i) => ({ id, score: this.paddles.find((p) => p.id === id).hits, note: i === 0 ? 'dernier survivant' : '' }));
    this.sfx('win');
    this.upd();
    this.after(2500, () => this.finish(rows, { title: 'Pong Battle — résultats', strict: true }));
  }

  tvView() {
    return {
      phase: this.phase,
      deadline: this.deadline,
      t0: this.t0,
      paddles: this.paddles.map((p) => ({ id: p.id, side: p.side, lives: p.lives, hits: p.hits })),
    };
  }

  phoneView(p) {
    const pd = this.paddles.find((x) => x.id === p.id);
    return { phase: this.phase, deadline: this.deadline, side: pd?.side, lives: pd?.lives ?? 0, hits: pd?.hits ?? 0 };
  }
}
