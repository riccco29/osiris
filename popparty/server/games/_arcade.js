import { Duel, U, best, rnd, shuffle, pick } from './_duel.js';

/**
 * Socle des jeux d'arcade « à deux » (temps réel) : le serveur simule le jeu 25 fois par seconde et envoie une scène
 * (liste de formes) que le client universel public/games/_arcade.js dessine sur la TV et sur les téléphones.
 *
 * Éléments d'une scène (coordonnées dans le repère virtuel w × h du jeu) :
 *   ['r', x, y, w, h, couleur]        rectangle        ['c', x, y, rayon, couleur]         disque
 *   ['o', x, y, rayon, couleur, ép.]  cercle           ['l', x1, y1, x2, y2, couleur, ép.] ligne
 *   ['e', x, y, taille, 'emoji']      emoji (sprite)   ['t', x, y, taille, couleur, 'texte']  texte
 *   ['a', 0..1]                       opacité des éléments suivants
 */
export const RATE = 25;
export const DT = 1 / RATE;
export const R = Math.round;

/** Générateur pseudo-aléatoire déterministe (pour donner exactement la même partie aux deux joueurs). */
export const rng = (seed) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export class Arcade extends Duel {
  /** Description du jeu pour le client : taille de l'aire, commandes ('tap', 'lr', 'dpad', 'slide', 'lanes'). */
  cfg = { w: 400, h: 600, shared: false, ctl: 'tap' };
  /** Durée maximale de la partie (ms). */
  limit = 60000;
  /** Unité affichée sur le podium. */
  unit = 'pts';

  /** À surcharger : état initial. */
  init() {}
  /** À surcharger : avance la simulation d'un pas (DT secondes). */
  step() {}
  /** À surcharger : éléments à dessiner pour le côté `side` (ou -1 si l'aire est partagée). */
  scene() {
    return [];
  }
  /** À surcharger : petit texte d'état affiché à côté du joueur. */
  hud(side) {
    return String(this.sc[side]);
  }
  /** À surcharger : pilote d'un robot (appelé à chaque pas). */
  botStep() {}

  start() {
    this.sides = this.players.slice(0, 2).map((p) => p.id);
    this.turn = -1;
    this.msgs = [];
    this.result = null;
    this.sc = [0, 0];
    this.clock = 0;
    this.init();
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.dl(3500);
    this.sfxAll('go');
    this.after(3500, () => {
      this.phase = 'play';
      this.t0 = Date.now();
      this.deadline = this.dl(this.limit);
      this.loop = this.every(1000 / RATE, () => this.frame());
      this.upd();
    });
    this.upd();
    this.push();
  }

  frame() {
    if (!this.active) return;
    this.clock += DT;
    for (let s = 0; s < 2; s++) if (this.pl(s)?.bot) this.botStep(s);
    this.step();
    if (!this.active) return;
    if (this.clock * 1000 >= this.limit) this.timeUp();
    else this.push();
  }

  push() {
    const p = this.cfg.shared ? [this.scene(-1)] : [this.scene(0), this.scene(1)];
    this.emitAll('tick', { p, s: [this.hud(0), this.hud(1)], c: Math.max(0, Math.ceil(this.limit / 1000 - this.clock)) });
  }

  /** Fin de temps : le plus haut score gagne. */
  timeUp() {
    const [a, b] = this.sc;
    this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? `Égalité ${a} – ${b} !` : `${this.name(a > b ? 0 : 1)} gagne ${Math.max(a, b)} – ${Math.min(a, b)} !`, [a, b], this.unit);
  }

  conclude(win, text, scores, unit) {
    this.cancel(this.loop);
    super.conclude(win, text, scores ?? [...this.sc], unit ?? this.unit);
    this.push();
  }

  col(s) {
    return this.pl(s)?.color ?? (s ? '#4cc9f0' : '#ef476f');
  }

  onAct(p, msg) {
    const s = this.sideOf(p);
    if (s < 0 || !msg || typeof msg !== 'object' || !this.active) return;
    this.input(s, msg, p);
  }

  /** Aucun écran d'interface à base de composants : le client dessine tout. */
  tvView() {
    return { phase: this.phase, t0: this.t0, deadline: this.deadline, ids: this.sides, cfg: this.cfg, result: this.result, name: this.constructor.meta.name };
  }
  phoneView(p) {
    return { ...this.tvView(), side: this.sideOf(p) };
  }
  onTvSync() {
    this.push();
  }
}

export { U, best, rnd, shuffle, pick };
