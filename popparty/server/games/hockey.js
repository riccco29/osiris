import { Game } from '../game.js';
import { rndRange } from '../util.js';

const W = 1600;
const H = 800;
const PR = 26;
const MR = 46;
const GOAL_Y0 = 250;
const GOAL_Y1 = 550;
const DT = 1 / 60;

export default class Hockey extends Game {
  static meta = {
    id: 'hockey',
    name: 'Air Hockey',
    emoji: '🏒',
    tagline: 'Glisse ton doigt, frappe le palet, marque dans le but.',
    desc: 'Le duel d’air hockey ultra rapide : ton doigt déplace ta raquette sur ta moitié de table. Frappe le palet pour l’envoyer dans le but adverse et défends le tien ! Le premier à atteindre le score gagne.',
    rules: [
      'Pose ton doigt sur le pad : ta raquette suit. Ton côté est en bas de l’écran du téléphone, le filet vers le haut.',
      'Renvoie le palet vers le but adverse. Plus tu frappes vite, plus il part fort !',
      'Premier à 5 buts (selon la durée choisie) remporte le match.',
    ],
    min: 2,
    max: 2,
    color: '#4cc9f0',
    duration: '3 min',
    tags: ['action', 'duo'],
    bots: true,
  };

  start() {
    this.target = this.factor < 1 ? 3 : this.factor > 1 ? 7 : 5;
    this.score = [0, 0];
    this.m = [
      { x: 150, y: H / 2, tx: 150, ty: H / 2, vx: 0, vy: 0, skill: this.players[0].bot ? this.byLevel(rndRange(0.4, 0.55), rndRange(0.6, 0.85), rndRange(0.9, 1)) : 1 },
      { x: W - 150, y: H / 2, tx: W - 150, ty: H / 2, vx: 0, vy: 0, skill: this.players[1].bot ? this.byLevel(rndRange(0.4, 0.55), rndRange(0.6, 0.85), rndRange(0.9, 1)) : 1 },
    ];
    this.puck = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.tick60 = 0;
    this.after(3500, () => this.serve(Math.random() < 0.5 ? 0 : 1));
    this.loop = this.every(1000 / 60, () => this.tick());
    this.sfx('start');
    this.upd();
  }

  serve(toward) {
    this.puck = { x: W / 2, y: H / 2, vx: toward === 0 ? -380 : 380, vy: rndRange(-160, 160) };
    this.phase = 'play';
    this.upd();
  }

  onAct(p, msg) {
    if (msg.a !== 'm') return;
    const i = this.players.findIndex((x) => x.id === p.id);
    if (i < 0) return;
    const u = Math.max(0, Math.min(1, Number(msg.u) || 0));
    const v = Math.max(0, Math.min(1, Number(msg.v) || 0));
    const m = this.m[i];
    if (i === 0) { m.tx = MR + (1 - v) * (W / 2 - 2 * MR); m.ty = MR + u * (H - 2 * MR); }
    else { m.tx = W - MR - (1 - v) * (W / 2 - 2 * MR); m.ty = MR + (1 - u) * (H - 2 * MR); }
  }

  bot(i) {
    const m = this.m[i];
    const pk = this.puck;
    const dir = i === 0 ? 1 : -1; // direction vers le but adverse
    const own = i === 0 ? pk.x < W / 2 : pk.x > W / 2;
    const homeX = i === 0 ? 130 : W - 130;
    let tx;
    let ty;
    if (own && Math.hypot(pk.vx, pk.vy) < 700 * m.skill + 300) {
      // attaque : se placer derrière le palet puis frapper vers le but
      const behind = pk.x - dir * (MR + PR + 6);
      const close = Math.abs(m.x - behind) < 40 && Math.abs(m.y - pk.y) < 60;
      tx = close ? pk.x + dir * 90 : behind;
      ty = close ? H / 2 + (pk.y - H / 2) * 0.3 : pk.y;
    } else {
      // défense : se placer sur la trajectoire
      tx = homeX;
      ty = pk.y;
      if (pk.vx * dir < 0) {
        const t = (homeX - pk.x) / pk.vx;
        let y = pk.y + pk.vy * t;
        y = Math.abs(((y % (2 * H)) + 2 * H) % (2 * H));
        if (y > H) y = 2 * H - y;
        ty = y;
      }
      ty = Math.max(GOAL_Y0 - 40, Math.min(GOAL_Y1 + 40, ty));
    }
    const lim = i === 0 ? [MR, W / 2 - MR] : [W / 2 + MR, W - MR];
    m.tx = Math.max(lim[0], Math.min(lim[1], tx));
    m.ty = Math.max(MR, Math.min(H - MR, ty));
  }

  tick() {
    const now60 = ++this.tick60;
    if (this.phase === 'over') return;
    for (let i = 0; i < 2; i++) {
      const m = this.m[i];
      if (this.players[i].bot) this.bot(i);
      const speed = this.players[i].bot ? 1500 * m.skill : 2600;
      const dx = m.tx - m.x;
      const dy = m.ty - m.y;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, speed * DT);
      const ox = m.x;
      const oy = m.y;
      if (d > 0.001) { m.x += (dx / d) * step; m.y += (dy / d) * step; }
      m.vx = (m.x - ox) / DT;
      m.vy = (m.y - oy) / DT;
    }
    if (this.phase === 'play') {
      const p = this.puck;
      p.x += p.vx * DT;
      p.y += p.vy * DT;
      const f = Math.pow(0.4, DT * 0.35 + 0.0);
      p.vx *= f;
      p.vy *= f;
      // murs haut/bas
      if (p.y < PR) { p.y = PR; p.vy = Math.abs(p.vy) * 0.93; }
      if (p.y > H - PR) { p.y = H - PR; p.vy = -Math.abs(p.vy) * 0.93; }
      // murs gauche/droite avec ouvertures de but
      const inGoal = p.y > GOAL_Y0 + PR * 0.6 && p.y < GOAL_Y1 - PR * 0.6;
      if (p.x < PR) {
        if (inGoal) { if (p.x < -PR) return this.goal(1); }
        else { p.x = PR; p.vx = Math.abs(p.vx) * 0.93; }
      }
      if (p.x > W - PR) {
        if (inGoal) { if (p.x > W + PR) return this.goal(0); }
        else { p.x = W - PR; p.vx = -Math.abs(p.vx) * 0.93; }
      }
      // raquettes
      for (const m of this.m) {
        const dx = p.x - m.x;
        const dy = p.y - m.y;
        const d = Math.hypot(dx, dy);
        if (d < PR + MR && d > 0.001) {
          const nx = dx / d;
          const ny = dy / d;
          const rvx = p.vx - m.vx;
          const rvy = p.vy - m.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            p.vx -= 1.9 * vn * nx;
            p.vy -= 1.9 * vn * ny;
          }
          p.x = m.x + nx * (PR + MR + 0.5);
          p.y = m.y + ny * (PR + MR + 0.5);
          this.emitTv('sfx', 'tock');
        }
      }
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 2300) { p.vx *= 2300 / sp; p.vy *= 2300 / sp; }
      // Palet immobile trop longtemps (joueur passif) : on le relance vers la raquette la plus proche.
      if (sp < 40) {
        this.still = (this.still ?? now60) ;
        if (now60 - this.still > 150) {
          const toward = p.x < W / 2 ? 0 : 1;
          this.still = null;
          p.vx = toward === 0 ? -420 : 420;
          p.vy = rndRange(-200, 200);
        }
      } else this.still = null;
    }
    if (now60 % 2 === 0) this.emitTv('tick', { p: [Math.round(this.puck.x), Math.round(this.puck.y)], m: this.m.map((m) => [Math.round(m.x), Math.round(m.y)]), s: this.score });
  }

  goal(scorer) {
    this.score[scorer]++;
    this.sfx('boom');
    this.emitTv('goal', { by: scorer });
    this.puck = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
    if (this.score[scorer] >= this.target) return this.end(scorer);
    this.phase = 'goal';
    this.scorer = scorer;
    this.upd();
    this.after(1700, () => this.serve(scorer === 0 ? 1 : 0));
  }

  end(winner) {
    this.phase = 'over';
    this.winner = this.players[winner].id;
    this.cancel(this.loop);
    this.sfx('win');
    const rows = this.players.map((p, i) => ({ id: p.id, score: this.score[i], note: 'buts' })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(3500, () => this.finish(rows, { title: `${this.players[winner].name} gagne !` }));
  }

  common() {
    return { phase: this.phase, score: this.score, target: this.target, ids: this.ids, scorer: this.scorer, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    return { ...this.common(), side: this.players.findIndex((x) => x.id === p.id) };
  }
}
