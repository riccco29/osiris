import { Game } from '../game.js';
import { rnd, rndRange, pick, sample } from '../util.js';

const DISHES = [
  { k: '🥩', name: 'Steak', targets: [['saignant', 0.42], ['à point', 0.58], ['bien cuit', 0.76]] },
  { k: '🥞', name: 'Crêpe', targets: [['dorée', 0.6]] },
  { k: '🍳', name: 'Œuf au plat', targets: [['blanc cuit, jaune coulant', 0.52]] },
  { k: '🍕', name: 'Pizza', targets: [['croustillante', 0.68]] },
  { k: '🍝', name: 'Pâtes', targets: [['al dente', 0.5]] },
  { k: '🍪', name: 'Cookies', targets: [['moelleux', 0.56]] },
  { k: '🥓', name: 'Bacon', targets: [['croustillant', 0.7]] },
  { k: '🍗', name: 'Poulet rôti', targets: [['bien doré', 0.66]] },
];
const END_P = 1.25;

export default class Cooking extends Game {
  static meta = {
    id: 'cooking',
    name: 'Cuisson Parfaite',
    emoji: '👨‍🍳',
    tagline: 'Retire le plat au moment idéal, ni cru ni cramé.',
    desc: 'Chaque manche, un plat cuit sur le feu. Une jauge de cuisson s’affiche en direct avec une zone verte (bonne cuisson) et une zone dorée (PARFAIT) : appuie sur RETIRER quand l’aiguille est dedans ! Chaque manche, un plat cuit sur le feu. Une cuisson est demandée (saignant, croustillant, al dente…) : regarde la couleur du plat et retire-le EXACTEMENT au bon moment ! Plus tu es proche de la cuisson parfaite, plus tu marques. Trop tard = carbonisé !',
    rules: [
      'Un plat cuit : une jauge avance en direct, avec une zone verte (bonne cuisson) et une zone dorée (parfait).',
      'Appuie sur RETIRER quand l’aiguille est dans la zone dorée. Le téléphone vibre pour t’aider !',
      'Jusqu’à 1200 points pour une cuisson parfaite. Même un peu à côté, tu marques. Seul un plat carbonisé ne rapporte rien.',
    ],
    min: 2,
    max: 6,
    color: '#ff6b35',
    duration: '4 min',
    tags: ['cuisine', 'reflexion', 'duo'],
    bots: true,
  };

  start() {
    this.R = this.rounds(5);
    this.round = 0;
    this.menu = this.fresh('dishes', DISHES, Math.min(DISHES.length, this.R));
    this.skill = Object.fromEntries(this.players.filter((p) => p.bot).map((p) => [p.id, this.byLevel(rndRange(0.45, 0.7), rndRange(0.7, 1.2), rndRange(1.3, 1.8))]));
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Cuisson Parfaite — résultats' });
    const d = this.menu[(this.round - 1) % this.menu.length];
    const [label, tau] = pick(d.targets);
    this.dish = { k: d.k, name: d.name, label, tau };
    this.D = rndRange(8500, 11500); // cuisson plus lente = plus de temps pour réagir
    this.stops = {};
    this.gain = {};
    this.phase = 'ready';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3000;
    this.sfx('start');
    this.after(3000, () => this.cook());
    this.upd();
  }

  cook() {
    this.phase = 'cook';
    this.t0 = Date.now();
    this.deadline = this.t0 + (this.D * 1.0);
    this.timer = this.after(this.D + 300, () => this.reveal());
    for (const p of this.players) if (p.bot) {
      const tgt = this.dish.tau + (Math.random() + Math.random() - 1) * 0.14 / this.skill[p.id];
      this.after(Math.max(500, (tgt / END_P) * this.D), () => this.stop(p));
    }
    this.upd();
  }

  pAt(t) {
    return Math.min(END_P, ((t - this.t0) / this.D) * END_P);
  }

  onAct(p, msg) {
    if (msg.a === 'stop') this.stop(p);
  }

  stop(p) {
    if (this.phase !== 'cook' || this.stops[p.id] !== undefined) return;
    this.stops[p.id] = this.pAt(Date.now());
    this.sfx('ding');
    if (this.players.every((x) => this.stops[x.id] !== undefined)) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'cook') return;
    this.cancel(this.timer);
    for (const p of this.players) {
      const s = this.stops[p.id];
      let pts = 0;
      if (s !== undefined && s < this.dish.tau + 0.4) {
        const err = Math.abs(s - this.dish.tau);
        pts = Math.max(60, Math.round(1000 - err * 1800)); // barème généreux : même à côté, on marque
        if (err < 0.05) pts += 200; // zone dorée
      }
      this.gain[p.id] = pts;
      this.addScore(p, pts);
    }
    this.phase = 'result';
    this.t0r = Date.now();
    this.deadline = Date.now() + 5000;
    this.sfx('win');
    this.after(5000, () => this.nextRound());
    this.upd();
  }

  common() {
    return { phase: this.phase, round: this.round, R: this.R, dish: this.dish, D: this.D, t0: this.t0, deadline: this.deadline, stopped: Object.keys(this.stops), stops: this.stops, end: END_P, ids: this.ids, board: this.rankByScore() };
  }
  tvView() {
    const v = this.common();
    if (this.phase === 'result') v.gain = this.gain;
    return v;
  }
  phoneView(p) {
    const v = this.common();
    v.mine = this.stops[p.id] ?? null;
    if (this.phase === 'result') v.gain = this.gain[p.id];
    return v;
  }
}

export { rnd };
