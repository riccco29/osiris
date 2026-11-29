import { Game } from '../game.js';
import { sample } from '../util.js';
import { ESTIM } from '../data/estim.js';

const TIME = 30000;
const REVEAL = 9000;
const GAINS = [1000, 700, 500];

export default class Estim extends Game {
  static meta = {
    id: 'estim',
    name: 'Le Juste Chiffre',
    emoji: '🎯',
    tagline: 'Qui sera le plus proche de la vérité ?',
    desc: 'Une question dont la réponse est un nombre. Chacun donne son estimation : le plus proche gagne le plus de points. Pile dans le mille = gros bonus !',
    rules: [
      'Une question avec une réponse chiffrée apparaît sur la TV.',
      'Tape ton estimation sur ton téléphone avant la fin du temps.',
      'Le plus proche gagne 1000 pts, puis 700, 500… Pile juste = +500 !',
    ],
    min: 2,
    max: 12,
    color: '#ffd166',
    duration: '5 min',
    bots: true,
  };

  start() {
    this.qs = this.fresh('estim', ESTIM, this.rounds(8));
    this.i = -1;
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.qs.length) return this.finish(this.rankByScore(), { title: 'Le Juste Chiffre — résultats' });
    const [text, truth, unit, scale] = this.qs[this.i];
    this.q = { text, truth, unit, scale: scale ?? Math.abs(truth) };
    this.guesses = {};
    this.results = null;
    this.phase = 'q';
    this.t0 = Date.now();
    this.deadline = this.t0 + TIME;
    this.timer = this.after(TIME, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { v: this.botGuess() }), 3000, 11000);
    this.upd();
  }

  /** Estimation approximative d'un robot : proche de la vérité, avec une grosse marge d'erreur. */
  botGuess() {
    const { truth, scale } = this.q;
    const g = (Math.random() + Math.random() + Math.random() - 1.5) * 2; // ~ gaussienne dans [-3, 3]
    let v = truth + g * scale * this.byLevel(0.5, 0.28, 0.1);
    if (Number.isInteger(truth)) v = Math.round(v);
    else v = Math.round(v * 100) / 100;
    return v;
  }

  onAct(p, msg) {
    if (this.phase !== 'q') return;
    const v = Number(String(msg.v).replace(',', '.').replace(/\s/g, ''));
    if (!Number.isFinite(v) || Math.abs(v) > 1e13) {
      this.toast(p, 'Entre un nombre valide');
      return;
    }
    this.guesses[p.id] = v; // on peut modifier sa réponse tant que le temps n'est pas écoulé
    this.sfx('tick');
    if (this.live.every((x) => this.guesses[x.id] !== undefined)) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'q') return;
    this.cancel(this.timer);
    this.cancelBots();
    const { truth, scale } = this.q;
    const list = this.players
      .filter((p) => this.guesses[p.id] !== undefined)
      .map((p) => ({ id: p.id, v: this.guesses[p.id], err: Math.abs(this.guesses[p.id] - truth) / scale }))
      .sort((a, b) => a.err - b.err);
    this.results = list.map((r, k) => {
      let gain = GAINS[k] ?? 300;
      if (r.v === truth) gain += 500;
      this.addScore(r.id, gain);
      return { ...r, gain, rank: k + 1 };
    });
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  tvView() {
    const v = {
      phase: this.phase,
      i: this.i,
      n: this.qs.length,
      text: this.q?.text,
      unit: this.q?.unit,
      t0: this.t0,
      deadline: this.deadline,
      answered: this.players.filter((p) => this.guesses?.[p.id] !== undefined).map((p) => p.id),
    };
    if (this.phase === 'reveal') {
      v.truth = this.q.truth;
      v.results = this.results;
      v.silent = this.players.filter((p) => this.guesses[p.id] === undefined).map((p) => p.id);
      v.board = this.rankByScore();
    }
    return v;
  }

  phoneView(p) {
    const v = {
      phase: this.phase,
      i: this.i,
      n: this.qs.length,
      text: this.q?.text,
      unit: this.q?.unit,
      t0: this.t0,
      deadline: this.deadline,
      mine: this.guesses?.[p.id] ?? null,
    };
    if (this.phase === 'reveal') {
      v.truth = this.q.truth;
      const r = this.results.find((x) => x.id === p.id);
      v.rank = r?.rank ?? 0;
      v.gain = r?.gain ?? 0;
      v.total = this.results.length;
      v.score = this.scores[p.id];
    }
    return v;
  }
}
