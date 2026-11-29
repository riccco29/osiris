import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

const C = 500; // centre de l'arène
const RING = 400;
const PR = 42;
const DT = 1 / 30;

export default class Sumo extends Game {
  static meta = {
    id: 'sumo',
    name: 'Combat de Sumos',
    emoji: '🤼',
    tagline: 'Pousse ton adversaire hors du ring avec une charge bien placée.',
    desc: 'Deux lutteurs (ou plus) sur un ring rond suspendu dans le vide. Joystick pour te déplacer, bouton CHARGE pour foncer comme un taureau ! Celui qui sort du ring est éliminé. Plusieurs manches : le plus malin gagne.',
    rules: [
      'Déplace ton sumo avec le joystick. Le bouton 💥 CHARGE donne un grand coup d’élan (recharge ~2 s).',
      'Percute l’adversaire pour le repousser. Si ton centre sort du ring, tu tombes !',
      'Dernier sur le ring = vainqueur de la manche. Après 14 s le ring rétrécit : plus de temps à perdre ! Le plus de manches gagnées remporte le match.',
    ],
    min: 2,
    max: 4,
    color: '#ff9f1c',
    duration: '4 min',
    tags: ['action', 'duo'],
    bots: true,
  };

  start() {
    this.R = this.rounds(3);
    this.round = 0;
    this.wins = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) {
      const rows = this.players.map((p) => ({ id: p.id, score: this.wins[p.id], note: 'manches gagnées' })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Combat de Sumos — résultats' });
    }
    const n = this.players.length;
    this.s = this.players.map((p, i) => {
      const a = (i / n) * Math.PI * 2 + (this.round % 2) * 0.6;
      return { id: p.id, idx: i, x: C + Math.cos(a) * 240, y: C + Math.sin(a) * 240, vx: 0, vy: 0, in: { x: 0, y: 0, d: 0 }, dash: 0, alive: true, skill: p.bot ? this.byLevel(rndRange(0.5, 0.7), rndRange(0.8, 1), 1) : 1 };
    });
    this.winner = null;
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.emitTv('round', { C, RING, PR });
    this.sfx('start');
    this.ring = RING;
    this.after(3500, () => {
      this.phase = 'play';
      this.playStart = Date.now();
      this.loop = this.every(1000 / 30, () => this.tick());
      this.upd();
    });
    this.upd();
  }

  onTvSync() {
    this.emitTv('round', { C, RING, PR });
  }

  onAct(p, msg) {
    if (msg.a !== 'i') return;
    const s = this.s?.find((x) => x.id === p.id);
    if (!s) return;
    s.in.x = Math.max(-1, Math.min(1, Number(msg.x) || 0));
    s.in.y = Math.max(-1, Math.min(1, Number(msg.y) || 0));
    if (msg.d) s.in.d = 1;
  }

  bot(s) {
    const foes = this.s.filter((o) => o.alive && o !== s);
    if (!foes.length) return;
    const t = foes.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y))[0];
    const dc = Math.hypot(s.x - C, s.y - C);
    let dx = t.x - s.x;
    let dy = t.y - s.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (this.ring > 280 && dc > this.ring - 110) { dx = C - s.x; dy = C - s.y; } // trop près du bord : on recentre (sauf en mort subite)
    const m = Math.hypot(dx, dy) || 1;
    s.in.x = (dx / m) * s.skill;
    s.in.y = (dy / m) * s.skill;
    if (dist < 150 && (dc < this.ring - 150 || this.ring <= 280) && Date.now() > s.dash && Math.random() < 0.12) s.in.d = 1;
  }

  tick() {
    if (this.phase !== 'play') return;
    const now = Date.now();
    // mort subite : le ring rétrécit après 14 s pour qu'un round ne s'éternise jamais
    const el = (now - this.playStart) / 1000;
    this.ring = el < 14 ? RING : Math.max(80, RING - (el - 14) * 24);
    for (const s of this.s) {
      if (!s.alive) continue;
      if (this.isBot(s.id)) this.bot(s);
      const m = Math.hypot(s.in.x, s.in.y);
      if (m > 0.1) {
        s.vx += (s.in.x / Math.max(1, m)) * 900 * DT;
        s.vy += (s.in.y / Math.max(1, m)) * 900 * DT;
      }
      if (s.in.d && now >= s.dash) {
        const dx = m > 0.2 ? s.in.x / m : s.vx / (Math.hypot(s.vx, s.vy) || 1);
        const dy = m > 0.2 ? s.in.y / m : s.vy / (Math.hypot(s.vx, s.vy) || 1);
        s.vx += dx * 780;
        s.vy += dy * 780;
        s.dash = now + 2000;
        s.dashing = now + 300;
        this.emitTv('sfx', 'whoosh');
      }
      s.in.d = 0;
      s.vx *= 0.93;
      s.vy *= 0.93;
      const sp = Math.hypot(s.vx, s.vy);
      if (sp > 760) { s.vx *= 760 / sp; s.vy *= 760 / sp; }
      s.x += s.vx * DT;
      s.y += s.vy * DT;
    }
    // collisions
    for (let i = 0; i < this.s.length; i++) for (let j = i + 1; j < this.s.length; j++) {
      const a = this.s[i];
      const b = this.s[j];
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d < PR * 2 && d > 0.01) {
        const nx = dx / d;
        const ny = dy / d;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        const overlap = PR * 2 - d;
        a.x -= nx * overlap / 2;
        a.y -= ny * overlap / 2;
        b.x += nx * overlap / 2;
        b.y += ny * overlap / 2;
        if (rel < 0) {
          const j2 = -(1.35) * rel / 2;
          a.vx -= nx * j2;
          a.vy -= ny * j2;
          b.vx += nx * j2;
          b.vy += ny * j2;
          this.emitTv('sfx', 'hit');
        }
      }
    }
    for (const s of this.s) {
      if (!s.alive) continue;
      if (Math.hypot(s.x - C, s.y - C) > this.ring + 8) {
        s.alive = false;
        s.fall = now;
        this.emitTv('sfx', 'boom');
        this.upd();
      }
    }
    this.emitTv('tick', { r: Math.round(this.ring), p: this.s.map((s) => [s.idx, Math.round(s.x), Math.round(s.y), s.alive ? 1 : 0, s.dashing > now ? 1 : 0, Math.max(0, Math.round((s.dash - now) / 100))]) });
    const alive = this.s.filter((s) => s.alive);
    if (alive.length <= 1) this.endRound(alive[0]);
  }

  endRound(w) {
    this.cancel(this.loop);
    if (w) { this.wins[w.id]++; this.winner = w.id; }
    this.phase = 'between';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4000;
    this.sfx('win');
    this.after(4000, () => this.nextRound());
    this.upd();
  }

  common() {
    return { phase: this.phase, round: this.round, R: this.R, wins: this.wins, order: this.ids, winner: this.winner, alive: this.s.map((s) => s.alive), t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const s = this.s.find((x) => x.id === p.id);
    return { ...this.common(), me: s?.idx, mine: this.winner === p.id };
  }
}

export { rnd };
