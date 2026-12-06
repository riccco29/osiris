import { Game } from '../game.js';
import { rnd, shuffle, pick } from '../util.js';

/**
 * Kit « jeux à deux » : une classe de base et des composants d'interface décrits côté serveur.
 * Le client universel (public/games/_ui.js) affiche ces composants sur la TV et sur les téléphones, si bien qu'un
 * nouveau jeu n'a besoin que de sa logique, de son robot et de la description de son écran.
 */

/** Composants d'interface (voir _ui.js pour leur rendu). */
export const U = {
  text: (s, o = {}) => ({ t: 'text', s, ...o }),
  players: (list) => ({ t: 'players', list }),
  grid: (o) => ({ t: 'grid', ...o }),
  items: (items, o = {}) => ({ t: 'items', items, ...o }),
  buttons: (items, o = {}) => ({ t: 'btns', items, ...o }),
  tiles: (rows, o = {}) => ({ t: 'tiles', rows, ...o }),
  keys: (o) => ({ t: 'keys', ...o }),
  numpad: (o = {}) => ({ t: 'numpad', ...o }),
  input: (o) => ({ t: 'input', ...o }),
  bar: (pct, c) => ({ t: 'bar', pct, c }),
  log: (lines) => ({ t: 'log', lines }),
  /** Lignes de résultats : [{ id (joueur), a (texte si pas de joueur), b (valeur), tag, gain, win, dim }]. */
  rows: (rows, o = {}) => ({ t: 'rows', rows, ...o }),
  /** Nombre qui « défile » puis s'arrête sur v (révélation d'un prix, tirage d'une roue). */
  spin: (v, o = {}) => ({ t: 'spin', v, ...o }),
  /** Une photo (src) ou, à défaut, un emoji sur fond de couleur. o : { size, blur: { t0, deadline, px }, tag, bg }. */
  photo: (src, o = {}) => ({ t: 'photo', src, ...o }),
  /** Galerie de photos : items [{ k, src | emoji, bg, n, label, sub, sel, off, win }] ; click : les téléphones peuvent voter. */
  gallery: (items, o = {}) => ({ t: 'gal', items, ...o }),
  /** Bouton « appareil photo » : envoie { a: act, img } (JPEG réduit). facing : 'user' (selfie) | 'environment'. */
  camera: (o = {}) => ({ t: 'cam', ...o }),
  timer: () => ({ t: 'timer' }),
  gap: () => ({ t: 'gap' }),
};

export const idx = (r, c, cols) => r * cols + c;

/** Meilleur élément d'une liste selon un score (avec un peu de hasard : « noise » = amplitude du bruit). */
export const best = (list, score, noise = 0) => {
  let top = null;
  let ts = -Infinity;
  for (const x of list) {
    const sc = score(x) + (noise ? Math.random() * noise : 0);
    if (sc > ts) {
      ts = sc;
      top = x;
    }
  }
  return top;
};
export const rc = (i, cols) => [Math.floor(i / cols), i % cols];

const END_MS = 4500;
const TURN_MS = 45000;

export class Duel extends Game {
  /** Durée d'un tour avant le coup automatique (les jeux peuvent la surcharger). */
  turnMs = TURN_MS;

  start() {
    this.sides = this.players.slice(0, 2).map((p) => p.id);
    this.turn = 0;
    this.msgs = [];
    this.result = null;
    this.setup();
    this.phase = 'play';
    this.afterSetup();
  }

  /** À surcharger : état initial. */
  setup() {}
  /** Par défaut, un jeu au tour par tour. Les jeux simultanés surchargent ceci. */
  afterSetup() {
    this.armTurn();
  }
  /** À surcharger : description de l'écran (role : 'tv' | 'phone', side : 0 | 1 | -1). */
  ui() {
    return [];
  }
  /** À surcharger : un message d'un joueur. */
  input() {}
  /** À surcharger : un coup de robot (ou coup automatique si le joueur est trop lent). */
  bot() {}

  // ---------------------------------------------------------- utilitaires
  sideOf(p) {
    return this.sides.indexOf(p.id);
  }
  pl(s) {
    return this.player(this.sides[s]);
  }
  name(s) {
    return this.pl(s)?.name ?? '?';
  }
  say(t) {
    this.msgs.push(t);
    if (this.msgs.length > 6) this.msgs.shift();
  }
  get active() {
    return this.phase === 'play';
  }
  mine(s) {
    return this.active && s === this.turn;
  }

  /** Arme le tour du joueur « this.turn » : minuteur, coup automatique, réflexion du robot. */
  armTurn() {
    this.cancel(this.timer);
    this.cancelBots();
    this.t0 = Date.now();
    this.deadline = this.dl(this.turnMs);
    const s = this.turn;
    this.timer = this.after(this.turnMs, () => {
      if (this.active && this.turn === s) this.bot(s);
    });
    const p = this.pl(s);
    if (p?.bot) this.botThink(() => this.active && this.turn === s && this.bot(s), 700, 1900);
    else this.sfxTo(p, 'turn');
    this.upd();
  }

  /** Manche simultanée : un minuteur commun aux deux joueurs (puis « fn » à l'échéance). */
  arm(ms, fn) {
    this.cancel(this.timer);
    this.cancelBots();
    this.t0 = Date.now();
    this.deadline = this.dl(ms);
    this.timer = this.after(ms, () => {
      if (this.active) fn();
    });
  }

  /** Passe la main à l'autre joueur. */
  next() {
    this.turn = 1 - this.turn;
    this.armTurn();
  }

  onAct(p, msg) {
    const s = this.sideOf(p);
    if (s < 0 || !msg || typeof msg !== 'object') return;
    this.input(s, msg, p);
  }

  /**
   * Fin de partie. win : 0 | 1 | null (nul). scores : [a, b] facultatifs (affichés au podium).
   * On laisse quelques secondes pour voir le plateau final avant le podium.
   */
  conclude(win, text, scores = null, unit = '') {
    if (this.phase === 'over') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'over';
    this.result = { win, text };
    this.t0 = Date.now();
    this.deadline = this.dl(END_MS);
    if (win == null) this.sfxAll('ding');
    else {
      this.sfxTo(this.pl(win), 'fanfare');
      this.sfxTo(this.pl(1 - win), 'lose');
      this.sfx('fanfare');
    }
    const sc = scores ?? (win == null ? [1, 1] : win === 0 ? [1, 0] : [0, 1]);
    const rows = [0, 1].map((s) => ({ id: this.sides[s], score: sc[s], note: unit && win != null ? unit : '' }));
    if (win != null) rows.sort((a, b) => (a.id === this.sides[win] ? -1 : 1) - (b.id === this.sides[win] ? -1 : 1));
    this.after(END_MS, () => this.finish(rows, { title: text, strict: win != null }));
    this.upd();
  }

  // ------------------------------------------------------------------ vues
  /** En-tête standard : joueurs (avec symbole et score), ligne d'état, minuteur. */
  head(role, side, { glyphs = null, scores = null, status = null } = {}) {
    const r = this.result;
    const list = [0, 1].map((s) => ({
      id: this.sides[s],
      label: glyphs?.[s] ?? '',
      score: scores?.[s],
      turn: this.active && this.turn === s,
      win: r?.win === s,
    }));
    let line = status;
    if (line == null) {
      if (this.phase === 'over') line = r?.win == null ? `🤝 ${r?.text || 'Égalité !'}` : `🏆 ${r.text || `${this.name(r.win)} gagne !`}`;
      else if (role === 'phone') line = this.turn === side ? '👉 À toi de jouer !' : `⏳ ${this.name(this.turn)} réfléchit…`;
      else line = `Au tour de ${this.name(this.turn)}`;
    }
    return [U.players(list), U.text(line, { size: this.phase === 'over' ? 'lg' : 'md', c: this.phase === 'over' ? '#ffd166' : undefined }), this.phase === 'over' ? U.gap() : U.timer()];
  }

  base() {
    return { phase: this.phase, t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return { ...this.base(), ui: this.ui('tv', -1) };
  }
  phoneView(p) {
    return { ...this.base(), ui: this.ui('phone', this.sideOf(p)) };
  }
}

export { rnd, shuffle, pick };
