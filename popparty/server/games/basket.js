import { Game } from '../game.js';
import { rndRange } from '../util.js';

// Jeu de précision : le panier oscille, chaque joueur « lâche » le ballon au bon moment.
// Le serveur simule l'oscillation du panier de façon déterministe (position = f(temps)).
const SHOTS = 6;
const W = 1000;

function hoopX(t, ph) {
  // t en ms ; mouvement horizontal sinusoïdal à 2 fréquences
  return W / 2 + Math.sin(t / 900 + ph) * 300 + Math.sin(t / 370 + ph * 2) * 90;
}

export default class Basket extends Game {
  static meta = {
    id: 'basket',
    name: 'Basket Shoot',
    emoji: '🏀',
    tagline: 'Le panier bouge : tire au bon moment !',
    desc: 'Le panier se balade de gauche à droite. Vise avec le curseur de ton téléphone puis lâche le ballon au bon instant. Les tirs en plein cœur valent 3 points, les bords du cercle 1. Six tirs chacun, le meilleur marqueur gagne.',
    rules: [
      'Déplace ton doigt sur la barre pour viser, puis relâche pour tirer.',
      'Le panier bouge : anticipe sa trajectoire ! Plein centre = 3 pts, bord = 1 pt.',
      '6 tirs chacun, en alternance. Le plus de points gagne.',
    ],
    min: 2,
    max: 2,
    color: '#ff8a3c',
    duration: '3 min',
    tags: ['action', 'duo'],
    bots: true,
  };

  start() {
    this.N = Math.max(3, this.rounds(SHOTS));
    this.pts = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.shots = Object.fromEntries(this.ids.map((id) => [id, []]));
    this.ph = rndRange(0, 6.28);
    this.base = Date.now();
    this.idx = 0; // numéro de tir global
    this.phase = 'aim';
    this.lastRes = null;
    this.beginTurn();
    this.sfx('start');
  }

  get shooter() {
    return this.ids[this.idx % this.ids.length];
  }

  beginTurn() {
    this.phase = 'aim';
    this.t0 = Date.now();
    this.deadline = this.t0 + 12000;
    this.cancel(this.tt);
    this.tt = this.after(12000, () => this.shoot(this.shooter, 500 + rndRange(-250, 250)));
    this.emitTv('hoop', { base: this.base, ph: this.ph, now: Date.now() });
    this.upd();
    const p = this.player(this.shooter);
    if (p?.bot) this.botThink(() => this.botShoot(p), 1500, 3500);
  }

  onTvSync() {
    this.emitTv('hoop', { base: this.base, ph: this.ph, now: Date.now() });
  }

  botShoot(p) {
    if (this.phase !== 'aim' || this.shooter !== p.id) return;
    // le robot vise là où sera le panier à l'arrivée (~900 ms de vol) avec une erreur
    const t = Date.now() - this.base + 900;
    const err = rndRange(-70, 70) * (this.idx % 3 === 2 ? 2 : 1) * this.byLevel(1.8, 1, 0.35);
    this.shoot(p.id, Math.max(30, Math.min(970, hoopX(t, this.ph) + err)));
  }

  onAct(p, msg) {
    if (msg.a !== 'shoot' || this.phase !== 'aim' || p.id !== this.shooter) return;
    const x = Number(msg.x);
    if (!Number.isFinite(x)) return;
    this.shoot(p.id, Math.max(0, Math.min(W, x)));
  }

  shoot(id, x) {
    if (this.phase !== 'aim' || id !== this.shooter) return;
    this.cancel(this.tt);
    this.phase = 'fly';
    const FLIGHT = 900;
    const arrive = Date.now() + FLIGHT;
    const hx = hoopX(arrive - this.base, this.ph);
    const d = Math.abs(hx - x);
    const pts = d < 28 ? 3 : d < 70 ? 2 : d < 105 ? 1 : 0;
    this.pts[id] += pts;
    this.shots[id].push(pts);
    this.lastRes = { id, x, hx, pts };
    this.emitTv('shot', { id, x, hx: Math.round(hx), pts, flight: FLIGHT });
    this.sfx('shoot');
    this.t0 = Date.now();
    this.deadline = arrive + 1800;
    this.upd();
    this.after(FLIGHT, () => this.sfx(pts ? (pts === 3 ? 'win' : 'ok') : 'bad'));
    this.after(FLIGHT + 1800, () => {
      this.idx++;
      if (this.idx >= this.N * this.ids.length) return this.end();
      this.beginTurn();
    });
  }

  end() {
    const rows = this.ids.map((id) => ({ id, score: this.pts[id], note: 'points' })).sort((a, b) => b.score - a.score);
    this.finish(rows, { title: 'Basket Shoot — résultats' });
  }

  common() {
    return { phase: this.phase, shooter: this.shooter, pts: this.pts, shots: this.shots, N: this.N, idx: this.idx, ids: this.ids, res: this.lastRes, hoop: { base: this.base, ph: this.ph }, t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
