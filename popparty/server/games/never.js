import { Game } from '../game.js';
import { sample, rnd } from '../util.js';
import { NEVER } from '../data/adult.js';

const ANSWER_MS = 14000;
const REVEAL_MS = 6500;

export default class Never extends Game {
  static meta = {
    id: 'never',
    name: 'Je n’ai jamais… 18+',
    emoji: '🙈',
    tagline: 'Avoue ou mens : tout le monde se retrouve nu (au sens figuré).',
    desc: 'Une phrase « Je n’ai jamais… » apparaît. Si tu l’as déjà fait, appuie sur « Moi si ! ». La TV révèle qui avoue quoi. Ça dérape vite : les confessions piquantes rapportent des points d’honnêteté… et font rougir. Réservé aux adultes.',
    rules: [
      'Une phrase « Je n’ai jamais… » s’affiche. Sois honnête sur ton téléphone : 🙋 « Moi si ! » ou 😇 « Jamais ».',
      'La TV révèle qui a avoué. Chaque aveu rapporte 100 points d’honnêteté.',
      'À la fin, on couronne le/la plus « coquin(e) » de la soirée. Personne n’est obligé de répondre vrai… mais ça se voit !',
    ],
    min: 2,
    max: 10,
    color: '#b388ff',
    duration: '8 min',
    tags: ['drole', 'adulte', 'duo'],
    adult: true,
    bots: true,
  };

  start() {
    this.n = this.rounds(12);
    this.list = this.fresh('never', NEVER, this.n);
    this.i = -1;
    this.admits = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.n) {
      const rows = this.players.map((p) => ({ id: p.id, score: this.scores[p.id], note: `${this.admits[p.id]} aveux` })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Je n’ai jamais — le/la plus coquin(e)' });
    }
    this.ans = {};
    this.phase = 'answer';
    this.t0 = Date.now();
    this.deadline = this.t0 + ANSWER_MS;
    this.timer = this.after(ANSWER_MS, () => this.reveal());
    for (const b of this.players.filter((p) => p.bot)) this.botThink(() => this.answer(b, Math.random() < 0.42), 1500, 7000);
    this.sfx('whoosh');
    this.upd();
  }

  onAct(p, msg) {
    if (msg.a === 'yes' || msg.a === 'no') this.answer(p, msg.a === 'yes');
  }

  answer(p, admit) {
    if (this.phase !== 'answer' || this.ans[p.id] !== undefined) return;
    this.ans[p.id] = admit;
    this.sfx('tick');
    if (this.players.every((x) => this.ans[x.id] !== undefined)) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'answer') return;
    this.cancel(this.timer);
    for (const p of this.players) if (this.ans[p.id]) { this.addScore(p, 100); this.admits[p.id]++; }
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.t0 + REVEAL_MS;
    this.after(REVEAL_MS, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  common() {
    return { phase: this.phase, i: this.i, n: this.n, text: this.list[this.i], t0: this.t0, deadline: this.deadline, answered: Object.keys(this.ans), board: this.rankByScore() };
  }
  tvView() {
    const v = this.common();
    if (this.phase === 'reveal') v.ans = this.ans;
    return v;
  }
  phoneView(p) {
    const v = this.common();
    v.mine = this.ans[p.id];
    if (this.phase === 'reveal') v.count = Object.values(this.ans).filter(Boolean).length;
    return v;
  }
}

export { rnd };
