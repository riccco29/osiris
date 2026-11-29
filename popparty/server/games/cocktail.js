import { Game } from '../game.js';
import { shuffle, rndRange } from '../util.js';

const RATE = 0.03; // unités versées par ms (100 unités = verre plein en 3,3 s)
const CAP = 100;
const LIMIT_MS = 38000;

const RECIPES = [
  { name: 'Sunrise', e: '🍹', layers: [['Grenadine', 22, '#e63946'], ['Jus d’orange', 38, '#ff9f1c'], ['Citron', 18, '#f7e463']] },
  { name: 'Mojito', e: '🍸', layers: [['Rhum blanc', 20, '#efe9d4'], ['Menthe & sucre', 26, '#2ec4b6'], ['Eau gazeuse', 38, '#bde0fe']] },
  { name: 'Blue Lagoon', e: '❄️', layers: [['Vodka', 24, '#e8e8f0'], ['Curaçao bleu', 30, '#1e88e5'], ['Limonade', 34, '#fff3b0']] },
  { name: 'Piña Colada', e: '🥥', layers: [['Rhum', 20, '#d9c8a0'], ['Ananas', 36, '#ffd23f'], ['Coco', 30, '#fffaf0']] },
  { name: 'Cosmopolitan', e: '🍷', layers: [['Cranberry', 34, '#c1121f'], ['Triple sec', 22, '#ffe0b2'], ['Citron vert', 20, '#b7e4c7']] },
  { name: 'Virgin Fruité', e: '🍓', layers: [['Fraise', 28, '#ff4d6d'], ['Mangue', 26, '#ffb703'], ['Kiwi', 30, '#80b918']] },
  { name: 'Caipirinha', e: '🍋', layers: [['Cachaça', 30, '#f1ede0'], ['Citron vert', 24, '#a7c957'], ['Sucre de canne', 20, '#d4a373']] },
];

const score = (amt, target) => Math.max(0, Math.round(100 - Math.abs(amt - target) * 5));

export default class Cocktail extends Game {
  static meta = {
    id: 'cocktail',
    name: 'Bar à Cocktails',
    emoji: '🍹',
    tagline: 'Verse chaque ingrédient pile au bon niveau.',
    desc: 'Tu es barman ! Chaque cocktail est une recette en trois couches. Maintiens ton doigt pour verser, relâche au bon moment : le plus proche du trait gagne le plus de points. Vous servez en même temps, mais attention à ne pas déborder !',
    rules: [
      'Maintiens le gros bouton pour verser l’ingrédient affiché, relâche quand le niveau touche le trait.',
      'Chaque couche vaut jusqu’à 100 points : plus tu es précis, plus tu marques.',
      'Trois ingrédients par cocktail, plusieurs cocktails. Le meilleur barman gagne !',
    ],
    min: 2,
    max: 2,
    color: '#ff6b9d',
    duration: '4 min',
    tags: ['cuisine', 'action', 'drole', 'duo'],
    bots: true,
  };

  start() {
    this.N = this.rounds(3);
    this.order = shuffle(RECIPES);
    this.round = 0;
    this.pts = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.N) {
      const rows = this.ids.map((id) => ({ id, score: this.pts[id], note: 'points' })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Bar à Cocktails — résultats' });
    }
    this.recipe = this.order[(this.round - 1) % this.order.length];
    this.st = Object.fromEntries(this.ids.map((id) => [id, { layers: [], total: 0, start: 0, done: false }]));
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3000;
    this.sfx('start');
    this.after(3000, () => this.go());
    this.upd();
  }

  go() {
    this.phase = 'pour';
    this.t0 = Date.now();
    this.deadline = this.t0 + LIMIT_MS;
    this.after(LIMIT_MS, () => this.endRound());
    for (const p of this.players) if (p.bot) this.botPour(p, 0);
    this.upd();
  }

  botPour(p, i) {
    const s = this.st[p.id];
    if (this.phase !== 'pour' || !s || i >= 3) return;
    const target = this.recipe.layers[i][1];
    this.after(rndRange(900, 1700), () => {
      if (this.phase !== 'pour' || s.done) return;
      this.down(p);
      const err = rndRange(-5.5, 5.5) * this.byLevel(1.6, 1, 0.45);
      this.after(Math.max(120, (target + err) / RATE), () => {
        this.up(p);
        this.botPour(p, i + 1);
      });
    });
  }

  onAct(p, msg) {
    if (this.phase !== 'pour') return;
    if (msg.a === 'down') this.down(p);
    else if (msg.a === 'up') this.up(p);
  }

  down(p) {
    const s = this.st[p.id];
    if (!s || s.done || s.start || s.layers.length >= 3 || this.phase !== 'pour') return;
    s.start = Date.now();
    clearTimeout(s.auto);
    // arrêt automatique avant le débordement
    s.auto = setTimeout(() => this.up(p), (CAP - s.total) / RATE + 10);
    this.sfx('tick');
    this.upd();
  }

  up(p) {
    const s = this.st?.[p.id];
    if (!s || !s.start) return;
    clearTimeout(s.auto);
    const amt = Math.max(0, Math.min(CAP - s.total, (Date.now() - s.start) * RATE));
    const target = this.recipe.layers[s.layers.length][1];
    const pts = score(amt, target);
    s.layers.push({ amt: Math.round(amt * 10) / 10, pts });
    s.total += amt;
    s.start = 0;
    this.pts[p.id] += pts;
    if (s.layers.length >= 3) s.done = true;
    this.sfx(pts >= 80 ? 'ok' : pts >= 40 ? 'pop' : 'bad');
    this.upd();
    if (this.ids.every((id) => this.st[id].done)) this.after(600, () => this.endRound());
  }

  endRound() {
    if (this.phase !== 'pour') return;
    for (const p of this.players) if (this.st[p.id].start) this.up(p);
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 5000;
    this.sfx('win');
    this.upd();
    this.after(5000, () => this.nextRound());
  }

  onDestroy() {
    for (const s of Object.values(this.st ?? {})) clearTimeout(s.auto);
  }

  common() {
    return {
      phase: this.phase,
      round: this.round,
      N: this.N,
      ids: this.ids,
      pts: this.pts,
      recipe: { name: this.recipe?.name, e: this.recipe?.e, layers: this.recipe?.layers },
      st: Object.fromEntries(this.ids.map((id) => [id, { layers: this.st[id].layers, total: this.st[id].total, start: this.st[id].start, done: this.st[id].done }])),
      rate: RATE,
      t0: this.t0,
      deadline: this.deadline,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
