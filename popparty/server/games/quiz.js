import { Game } from '../game.js';
import { sample, shuffle, rnd } from '../util.js';
import { QUESTIONS, CATS } from '../data/quiz.js';
import { ADULT_QUESTIONS } from '../data/quiz-adult.js';

const TIME = 15000;
const REVEAL = 6000;

export default class Quiz extends Game {
  static meta = {
    id: 'quiz',
    name: 'Quiz Éclair',
    emoji: '🧠',
    tagline: 'Culture générale : la vitesse paie !',
    desc: 'Questions à 4 choix sur tous les sujets (cuisine, animaux, maths, humour, véhicules…). Plus tu réponds vite, plus tu marques. Enchaîne les bonnes réponses pour des bonus de série. Active le mode 18+ pour ajouter des devinettes et blagues coquines.',
    rules: [
      'Une question apparaît sur la TV, 4 réponses possibles.',
      'Réponds sur ton téléphone : plus tu es rapide, plus tu gagnes de points.',
      '3 bonnes réponses d’affilée ou plus = bonus de série 🔥',
    ],
    min: 1,
    max: 12,
    color: '#4cc9f0',
    duration: '5 min',
    bots: true,
  };

  start() {
    const n = this.rounds(10);
    if (this.opts.adult) {
      // Mode 18+ : environ 40 % de devinettes et blagues pour adultes mélangées aux questions classiques.
      const na = Math.min(ADULT_QUESTIONS.length, Math.max(1, Math.round(n * 0.4)));
      this.qs = shuffle([...this.fresh('quiz18', ADULT_QUESTIONS, na), ...this.fresh('quiz', QUESTIONS, n - na)]);
    } else {
      this.qs = this.fresh('quiz', QUESTIONS, n);
    }
    this.i = -1;
    this.streak = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.qs.length) return this.end();
    const [cat, text, ...opts] = this.qs[this.i];
    const order = shuffle([0, 1, 2, 3]);
    this.q = { cat, text, opts: order.map((k) => opts[k]), correct: order.indexOf(0) };
    this.answers = {};
    this.gains = {};
    this.counts = [0, 0, 0, 0];
    this.phase = 'q';
    this.t0 = Date.now();
    this.deadline = this.t0 + TIME;
    this.timer = this.after(TIME, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { a: Math.random() < this.byLevel(0.4, 0.62, 0.88) ? this.q.correct : rnd(4) }), 2000, 9500);
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase !== 'q' || this.answers[p.id]) return;
    const a = Number(msg.a);
    if (!Number.isInteger(a) || a < 0 || a > 3) return;
    this.answers[p.id] = { a, t: Date.now() };
    this.sfx('tick');
    if (this.live.every((x) => this.answers[x.id])) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'q') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'reveal';
    for (const p of this.players) {
      const ans = this.answers[p.id];
      let gain = 0;
      if (ans) this.counts[ans.a]++;
      if (ans && ans.a === this.q.correct) {
        const frac = 1 - Math.min(1, (ans.t - this.t0) / TIME);
        this.streak[p.id]++;
        const bonus = Math.min(300, Math.max(0, this.streak[p.id] - 2) * 100);
        gain = 500 + Math.round(frac * 500) + bonus;
      } else {
        this.streak[p.id] = 0;
      }
      this.gains[p.id] = gain;
      this.addScore(p, gain);
    }
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  end() {
    this.finish(this.rankByScore(), { title: 'Quiz Éclair — résultats' });
  }

  tvView() {
    const v = {
      phase: this.phase,
      i: this.i,
      n: this.qs.length,
      cat: CATS[this.q?.cat],
      text: this.q?.text,
      opts: this.q?.opts,
      t0: this.t0,
      deadline: this.deadline,
      answered: this.players.filter((p) => this.answers?.[p.id]).map((p) => p.id),
    };
    if (this.phase === 'reveal') {
      v.correct = this.q.correct;
      v.counts = this.counts;
      v.gains = this.gains;
      v.who = this.players.map((p) => [p.id, this.answers[p.id]?.a ?? -1]);
      v.board = this.rankByScore().map((r) => ({ id: r.id, score: r.score }));
      v.streaks = this.streak;
    }
    return v;
  }

  phoneView(p) {
    const ans = this.answers?.[p.id];
    const v = { phase: this.phase, i: this.i, n: this.qs.length, opts: this.q?.opts, chosen: ans ? ans.a : -1, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'reveal') {
      v.correct = this.q.correct;
      v.gain = this.gains[p.id] ?? 0;
      v.streak = this.streak[p.id];
      v.score = this.scores[p.id];
      v.rank = this.rankByScore().findIndex((r) => r.id === p.id) + 1;
    }
    return v;
  }
}
