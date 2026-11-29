import { Game } from '../game.js';
import { rnd, rndRange, pick, shuffle } from '../util.js';

const AW = 1600;
const AH = 900;
const TR = 24; // rayon des chars
const BR = 7; // rayon des obus
const DT = 1 / 30;
const MAXHP = 3;

const LAYOUTS = [
  [[760, 380, 80, 140], [300, 150, 200, 60], [1100, 150, 200, 60], [300, 690, 200, 60], [1100, 690, 200, 60], [150, 400, 60, 100], [1390, 400, 60, 100]],
  [[400, 0, 60, 380], [400, 520, 60, 380], [1140, 0, 60, 380], [1140, 520, 60, 380], [700, 420, 200, 60]],
  [[500, 250, 100, 100], [1000, 250, 100, 100], [500, 550, 100, 100], [1000, 550, 100, 100], [750, 400, 100, 100], [250, 420, 80, 60], [1270, 420, 80, 60]],
];

function circleRect(x, y, r, [rx, ry, rw, rh]) {
  const nx = Math.max(rx, Math.min(x, rx + rw));
  const ny = Math.max(ry, Math.min(y, ry + rh));
  const dx = x - nx;
  const dy = y - ny;
  const d2 = dx * dx + dy * dy;
  return { hit: d2 < r * r, dx, dy, d: Math.sqrt(d2), nx, ny };
}

export default class Tank extends Game {
  static meta = {
    id: 'tank',
    name: 'Arène de Chars',
    emoji: '💥',
    tagline: 'Joystick, bouton de tir, ricochets : le dernier char debout gagne.',
    desc: 'Combat de chars en arène ! Déplace ton char avec le joystick, tire avec le gros bouton. Les obus ricochent sur les murs. Ramasse les bonus pour te soigner, tirer plus vite ou en triple.',
    rules: [
      'Joystick à gauche : tu déplaces et orientes ton char. Gros bouton à droite : tu tires dans la direction de ton canon.',
      'Chaque char a 3 vies. Les obus ricochent une fois sur les murs : utilise-le !',
      'Bonus : ❤️ soin, ⚡ tir rapide, 🛡 bouclier, 🔱 triple tir. Dernier en vie = vainqueur de la manche.',
    ],
    min: 2,
    max: 12,
    color: '#f77f00',
    duration: '6 min',
    bots: true,
  };

  start() {
    this.R = this.rounds(3);
    this.round = 0;
    this.nextRound();
  }

  freeSpot(margin = 50, avoid = [], far = 0) {
    for (let k = 0; k < 300; k++) {
      const x = margin + rnd(AW - margin * 2);
      const y = margin + rnd(AH - margin * 2);
      if (this.walls.some((w) => circleRect(x, y, margin, w).hit)) continue;
      if (avoid.some((a) => Math.hypot(a.x - x, a.y - y) < far)) continue;
      return [x, y];
    }
    return [AW / 2, AH / 2];
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Arène de Chars — résultats' });
    this.walls = LAYOUTS[(this.round - 1) % LAYOUTS.length];
    this.tanks = [];
    this.players.forEach((p, i) => {
      const [x, y] = this.freeSpot(45, this.tanks, 260);
      this.tanks.push({ id: p.id, idx: i, x, y, a: Math.atan2(AH / 2 - y, AW / 2 - x), hp: MAXHP, alive: true, vx: 0, vy: 0, in: { x: 0, y: 0, f: 0 }, cool: 0, rapid: 0, triple: 0, shield: false, kills: 0 });
    });
    this.bullets = [];
    this.pickups = [];
    this.ticks = 0;
    this.deadCount = 0;
    this.roundPts = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.winnerId = null;
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.emitTv('round', { walls: this.walls, W: AW, H: AH });
    this.sfx('start');
    this.after(3500, () => {
      this.phase = 'play';
      this.t0 = Date.now();
      this.deadline = this.t0 + 80000;
      this.loop = this.every(1000 / 30, () => this.tick());
      this.upd();
    });
    this.upd();
  }

  onTvSync() {
    if (this.walls) this.emitTv('round', { walls: this.walls, W: AW, H: AH });
  }

  onAct(p, msg) {
    if (msg.a !== 'i') return;
    const t = this.tanks?.find((x) => x.id === p.id);
    if (!t) return;
    const x = Math.max(-1, Math.min(1, Number(msg.x) || 0));
    const y = Math.max(-1, Math.min(1, Number(msg.y) || 0));
    t.in = { x, y, f: msg.f ? 1 : 0 };
  }

  clearLine(a, b) {
    for (let i = 1; i < 14; i++) {
      const x = a.x + ((b.x - a.x) * i) / 14;
      const y = a.y + ((b.y - a.y) * i) / 14;
      if (this.walls.some((w) => circleRect(x, y, BR + 3, w).hit)) return false;
    }
    return true;
  }

  /** Robot : fonce vers l'ennemi le plus proche, vise avec anticipation, tire quand il est aligné, esquive de temps en temps. */
  botDrive(t, now) {
    const foes = this.tanks.filter((o) => o.alive && o !== t);
    if (!foes.length) { t.in = { x: 0, y: 0, f: 0 }; return; }
    const s = (t.bs ??= { until: 0, mx: 0, my: 0, lx: t.x, ly: t.y, dodge: 0, aimErr: rndRange(-0.12, 0.12) * this.byLevel(2.2, 1, 0.3) });
    if (this.ticks % 18 === 0) {
      if (Math.hypot(t.x - s.lx, t.y - s.ly) < 16) { const a = rndRange(0, Math.PI * 2); s.mx = Math.cos(a); s.my = Math.sin(a); s.until = now + 650; }
      s.lx = t.x; s.ly = t.y;
      s.aimErr = rndRange(-0.14, 0.14) * this.byLevel(2.2, 1, 0.3);
    }
    if (now < s.until) { t.in = { x: s.mx, y: s.my, f: 0 }; return; }
    const e = foes.reduce((best, o) => (Math.hypot(o.x - t.x, o.y - t.y) < Math.hypot(best.x - t.x, best.y - t.y) ? o : best), foes[0]);
    const d = Math.hypot(e.x - t.x, e.y - t.y) || 1;
    const lead = d / 640;
    const ax = e.x + e.vx * lead * 0.7 - t.x;
    const ay = e.y + e.vy * lead * 0.7 - t.y;
    const ang = Math.atan2(ay, ax) + s.aimErr;
    const los = this.clearLine(t, e);
    if (now < s.dodge) { t.in = { x: -Math.sin(ang) * (s.dir ?? 1), y: Math.cos(ang) * (s.dir ?? 1), f: 0 }; return; }
    if (los && d < 650) {
      let diff = ang - t.a;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      t.in = { x: Math.cos(ang) * 0.3, y: Math.sin(ang) * 0.3, f: Math.abs(diff) < 0.2 ? 1 : 0 };
      if (Math.random() < 0.012) { s.dodge = now + 450; s.dir = Math.random() < 0.5 ? -1 : 1; }
    } else {
      t.in = { x: Math.cos(ang), y: Math.sin(ang), f: 0 };
    }
  }

  moveTank(t) {
    const m = Math.hypot(t.in.x, t.in.y);
    if (m > 0.15) {
      const sp = 235 * Math.min(1, m);
      t.vx = (t.in.x / m) * sp;
      t.vy = (t.in.y / m) * sp;
      // rotation progressive vers la direction visée
      const target = Math.atan2(t.in.y, t.in.x);
      let d = target - t.a;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      t.a += Math.max(-9 * DT, Math.min(9 * DT, d));
    } else {
      t.vx = 0;
      t.vy = 0;
    }
    t.x += t.vx * DT;
    t.y += t.vy * DT;
    t.x = Math.max(TR, Math.min(AW - TR, t.x));
    t.y = Math.max(TR, Math.min(AH - TR, t.y));
    for (const w of this.walls) {
      const c = circleRect(t.x, t.y, TR, w);
      if (c.hit) {
        if (c.d === 0) {
          t.y -= 3;
        } else {
          t.x = c.nx + (c.dx / c.d) * TR;
          t.y = c.ny + (c.dy / c.d) * TR;
        }
      }
    }
  }

  fire(t) {
    const now = Date.now();
    if (now < t.cool) return;
    t.cool = now + (t.rapid > now ? 230 : 560);
    const angles = t.triple > now ? [-0.22, 0, 0.22] : [0];
    for (const da of angles) {
      const a = t.a + da;
      this.bullets.push({ x: t.x + Math.cos(a) * (TR + 6), y: t.y + Math.sin(a) * (TR + 6), vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, o: t.idx, life: 1.7, bounce: 0, born: now });
    }
    this.emitTv('sfx', 'shoot');
  }

  damage(t, from) {
    if (t.shield) {
      t.shield = false;
      return;
    }
    t.hp--;
    this.sfx('hit');
    if (t.hp <= 0) {
      t.alive = false;
      this.roundPts[t.id] = this.deadCount;
      this.deadCount++;
      const k = this.tanks[from];
      if (k && k !== t) {
        k.kills++;
        this.roundPts[k.id] += 0; // les éliminations sont comptées à la fin
      }
      this.sfx('boom');
      this.emitTv('boom', { x: t.x, y: t.y, c: t.idx });
    }
    this.upd();
  }

  tick() {
    if (this.phase !== 'play') return;
    const now = Date.now();
    this.ticks++;
    for (const t of this.tanks) {
      if (!t.alive) continue;
      if (this.isBot(t.id)) this.botDrive(t, now);
      this.moveTank(t);
      if (t.in.f) this.fire(t);
    }
    // tank vs tank : poussée douce
    for (let i = 0; i < this.tanks.length; i++) for (let j = i + 1; j < this.tanks.length; j++) {
      const a = this.tanks[i];
      const b = this.tanks[j];
      if (!a.alive || !b.alive) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < TR * 2 && d > 0) {
        const push = (TR * 2 - d) / 2;
        const ux = (a.x - b.x) / d;
        const uy = (a.y - b.y) / d;
        a.x += ux * push;
        a.y += uy * push;
        b.x -= ux * push;
        b.y -= uy * push;
      }
    }
    // obus
    for (const b of this.bullets) {
      b.life -= DT;
      const px = b.x;
      const py = b.y;
      b.x += b.vx * DT;
      b.y += b.vy * DT;
      if (b.x < BR || b.x > AW - BR) { b.vx *= -1; b.x = Math.max(BR, Math.min(AW - BR, b.x)); b.bounce++; }
      if (b.y < BR || b.y > AH - BR) { b.vy *= -1; b.y = Math.max(BR, Math.min(AH - BR, b.y)); b.bounce++; }
      for (const w of this.walls) {
        const c = circleRect(b.x, b.y, BR, w);
        if (c.hit) {
          // On détermine par quel côté l'obus est entré.
          const cameFromSide = px < w[0] || px > w[0] + w[2];
          if (cameFromSide) b.vx *= -1;
          else b.vy *= -1;
          b.x = px;
          b.y = py;
          b.bounce++;
          break;
        }
      }
      if (b.bounce > 1) b.life = 0;
      for (const t of this.tanks) {
        if (!t.alive || b.life <= 0) continue;
        if (t.idx === b.o && now - b.born < 250) continue;
        if (Math.hypot(t.x - b.x, t.y - b.y) < TR + BR) {
          b.life = 0;
          this.damage(t, b.o);
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    // bonus
    let pkChanged = false;
    if (this.ticks % 210 === 0 && this.pickups.length < 3) {
      const [x, y] = this.freeSpot(40, [], 0);
      this.pickups.push({ x, y, t: pick(['h', 'r', 's', 't']) });
      pkChanged = true;
    }
    for (const t of this.tanks) {
      if (!t.alive) continue;
      for (let k = this.pickups.length - 1; k >= 0; k--) {
        const p = this.pickups[k];
        if (Math.hypot(p.x - t.x, p.y - t.y) < TR + 18) {
          if (p.t === 'h') t.hp = Math.min(MAXHP, t.hp + 1);
          else if (p.t === 'r') t.rapid = now + 7000;
          else if (p.t === 's') t.shield = true;
          else t.triple = now + 8000;
          this.pickups.splice(k, 1);
          pkChanged = true;
          this.sfx('ok');
          this.upd();
        }
      }
    }

    this.emitTv('tick', {
      t: this.tanks.map((t) => [t.idx, Math.round(t.x), Math.round(t.y), Math.round(t.a * 100) / 100, t.hp, t.alive ? 1 : 0, (t.shield ? 1 : 0) + (t.rapid > now ? 2 : 0) + (t.triple > now ? 4 : 0)]),
      b: this.bullets.map((b) => [Math.round(b.x), Math.round(b.y), b.o]),
      pk: pkChanged ? this.pickups.map((p) => [p.x, p.y, p.t]) : undefined,
    });

    const alive = this.tanks.filter((t) => t.alive);
    if (alive.length <= 1) this.endRound(alive[0]);
    else if (now > this.deadline) {
      // temps écoulé : le plus de vies gagne
      const best = [...alive].sort((a, b) => b.hp - a.hp)[0];
      this.endRound(best);
    }
  }

  endRound(winner) {
    this.cancel(this.loop);
    const n = this.players.length;
    if (winner) {
      this.roundPts[winner.id] = n - 1 + 2;
      this.winnerId = winner.id;
    }
    for (const t of this.tanks) this.roundPts[t.id] += t.kills * 2;
    for (const id of this.ids) this.addScore(id, this.roundPts[id]);
    this.phase = 'between';
    this.t0 = Date.now();
    this.deadline = this.t0 + 6500;
    this.sfx('win');
    this.after(6500, () => this.nextRound());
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
      players: (this.tanks ?? []).map((t) => ({ id: t.id, idx: t.idx, alive: t.alive, hp: t.hp, score: this.scores[t.id], kills: t.kills, pts: this.roundPts[t.id] })),
    };
  }

  phoneView(p) {
    const t = this.tanks?.find((x) => x.id === p.id);
    return { phase: this.phase, round: this.round, R: this.R, alive: !!t?.alive, hp: t?.hp ?? 0, score: this.scores[p.id], winner: this.winnerId === p.id, pts: this.roundPts[p.id], deadline: this.deadline, t0: this.t0 };
  }
}
