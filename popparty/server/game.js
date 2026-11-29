/**
 * Classe de base de tous les jeux côté serveur.
 *
 * Un jeu reçoit la liste des joueurs participants (snapshot au lancement) et pilote
 * tout son déroulement. Il expose deux vues :
 *   - tvView()            : ce que l'écran TV doit afficher (public)
 *   - phoneView(player)   : ce que CE joueur doit voir sur son téléphone (privé)
 * et réagit aux actions envoyées par les téléphones via onAct(player, msg).
 *
 * Les jeux temps réel peuvent en plus pousser des événements (emitTv / emitAll)
 * qui ne passent pas par le diff des vues.
 */
import { sample } from './util.js';

// POPPARTY_SPEED > 1 accélère tous les minuteurs de jeu (utile pour tester des parties entières).
const SPEED = Number(process.env.POPPARTY_SPEED) || 1;

/** Exécute un rappel de minuteur sans jamais faire tomber le serveur. */
function guard(game, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`[${game.room?.code}] erreur dans le jeu ${game.constructor.meta?.id} (minuteur):`, err);
  }
}

export class Game {
  /** Métadonnées : surchargées par chaque jeu (voir games/index.js). */
  static meta = {};

  constructor(room, players, opts = {}) {
    this.room = room;
    this.players = players; // joueurs participants
    this.opts = opts;
    /** Facteur de durée choisi par le VIP : 0.6 / 1 / 1.5 */
    this.factor = opts.factor ?? 1;
    /** Niveau des robots choisi par le VIP : 0 = facile, 1 = moyen, 2 = difficile. */
    this.botLevel = [0, 1, 2].includes(opts.botLevel) ? opts.botLevel : 1;
    this.scores = Object.fromEntries(players.map((p) => [p.id, 0]));
    this._timers = new Set();
    this.over = false;
    this.phase = 'init';
  }

  // ---- À surcharger -------------------------------------------------------
  start() {}
  onAct(_player, _msg) {}
  tvView() {
    return {};
  }
  phoneView(_player) {
    return {};
  }
  /** Un joueur s'est déconnecté (il reste dans la partie, il peut revenir). */
  onLeave(_player) {}
  onRejoin(_player) {}
  /** L'écran TV vient de (re)se connecter : renvoyer l'état complet des flux d'événements. */
  onTvSync() {}
  onPlayerSync(_player) {}
  /** Nettoyage spécifique (en plus des timers). */
  onDestroy() {}

  // ---- Utilitaires --------------------------------------------------------
  /** Robot ? (joueur virtuel géré par le serveur) */
  isBot(p) {
    return !!(typeof p === 'string' ? this.player(p) : p)?.bot;
  }
  get humans() {
    return this.players.filter((p) => !p.bot);
  }
  /** Choisit une valeur selon le niveau des robots (facile, moyen, difficile). */
  byLevel(easy, normal, hard) {
    return [easy, normal, hard][this.botLevel] ?? normal;
  }
  /** Facteur de lenteur des robots : plus lents en facile, plus vifs en difficile. */
  get slow() {
    return [1.45, 1, 0.75][this.botLevel] ?? 1;
  }
  /** Fait « réfléchir » un robot : exécute fn après un délai humain (annulé par cancelBots()). */
  botThink(fn, min = 800, max = 1800) {
    const epoch = this._botEpoch ?? 0;
    const k = this.slow;
    return this.after((min + Math.random() * (max - min)) * k, () => {
      if ((this._botEpoch ?? 0) === epoch) fn();
    });
  }
  /** Annule les décisions de robots encore en attente (à appeler à chaque changement de phase). */
  cancelBots() {
    this._botEpoch = (this._botEpoch ?? 0) + 1;
  }

  get ids() {
    return this.players.map((p) => p.id);
  }
  player(id) {
    return this.players.find((p) => p.id === id);
  }
  has(player) {
    return !!player && this.players.some((p) => p.id === player.id);
  }
  /** Joueurs actuellement connectés. */
  get live() {
    return this.players.filter((p) => p.connected);
  }
  /** Tire n éléments d'une banque sans reposer ceux déjà sortis dans ce salon (voir Room.fresh). */
  fresh(key, pool, n = 1) {
    return this.room?.fresh ? this.room.fresh(key, pool, n) : sample(pool, n);
  }
  /** Nombre de rounds ajusté par la durée choisie (au moins 1). */
  rounds(n) {
    return Math.max(1, Math.round(n * this.factor));
  }
  /** Millisecondes → échéance absolue (envoyée aux clients pour leurs compte à rebours). */
  dl(ms) {
    return Date.now() + ms;
  }

  upd() {
    if (!this.over) this.room.push();
  }

  after(ms, fn) {
    const t = setTimeout(() => {
      this._timers.delete(t);
      if (!this.over) guard(this, fn);
    }, ms / SPEED);
    this._timers.add(t);
    return t;
  }
  every(ms, fn) {
    const t = setInterval(() => {
      if (!this.over) guard(this, fn);
    }, ms / SPEED);
    this._timers.add(t);
    return t;
  }
  cancel(t) {
    if (t == null) return;
    clearTimeout(t);
    clearInterval(t);
    this._timers.delete(t);
  }
  clearTimers() {
    for (const t of this._timers) {
      clearTimeout(t);
      clearInterval(t);
    }
    this._timers.clear();
  }

  emitTv(e, d) {
    this.room.sendEvent('tv', null, this.constructor.meta.id, e, d);
  }
  emitPlayer(player, e, d) {
    this.room.sendEvent('player', player, this.constructor.meta.id, e, d);
  }
  emitPlayers(e, d) {
    this.room.sendEvent('players', null, this.constructor.meta.id, e, d);
  }
  emitAll(e, d) {
    this.emitTv(e, d);
    this.emitPlayers(e, d);
  }
  toast(player, text) {
    this.room.toast(player, text);
  }
  sfx(name) {
    this.emitTv('sfx', name);
  }
  /** Son joué sur la TV ET sur tous les téléphones. */
  sfxAll(name) {
    this.emitAll('sfx', name);
  }
  /** Son joué sur le téléphone d'un joueur (par exemple « à toi de jouer »). */
  sfxTo(player, name) {
    if (player && !player.bot) this.emitPlayer(player, 'sfx', name);
  }

  addScore(player, pts) {
    const id = typeof player === 'string' ? player : player.id;
    this.scores[id] = (this.scores[id] ?? 0) + pts;
  }

  /** Classement trié par score décroissant. */
  rankByScore(extra = {}) {
    return this.players
      .map((p) => ({ id: p.id, score: this.scores[p.id] ?? 0, ...(extra[p.id] ?? {}) }))
      .sort((a, b) => b.score - a.score);
  }

  /** Termine la partie : ranking = [{id, score, note?}] du meilleur au moins bon. */
  finish(ranking, opts = {}) {
    if (this.over) return;
    this.over = true;
    this.clearTimers();
    this.onDestroy();
    this.room.gameFinished(ranking, opts);
  }

  destroy() {
    this.over = true;
    this.clearTimers();
    this.onDestroy();
  }
}
