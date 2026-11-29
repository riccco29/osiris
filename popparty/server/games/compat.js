import { Game } from '../game.js';
import { sample, rnd } from '../util.js';
import { PLUTOT } from '../data/adult.js';

const ANSWER_MS = 18000;
const REVEAL_MS = 7000;

export default class Compat extends Game {
  static meta = {
    id: 'compat',
    name: 'Test de Compatibilité',
    emoji: '💞',
    tagline: 'Plutôt A ou B ? Êtes-vous faits l’un pour l’autre ?',
    desc: 'Le test des couples (et des amis !) : à chaque question « Plutôt… » tu choisis ton camp ET tu devines celui de ton partenaire. Les réponses identiques font monter le pourcentage de compatibilité. Active le mode 18+ pour des questions plus piquantes !',
    rules: [
      'Une question « Plutôt A ou B ? » s’affiche. Choisis ta réponse, puis devine celle de ton/ta partenaire.',
      'Même choix = point de compatibilité 💞. Bonne devinette = point de complicité 🔮.',
      'En fin de partie, la TV révèle le pourcentage de compatibilité et le verdict !',
    ],
    min: 2,
    max: 4,
    color: '#ff6b9d',
    duration: '6 min',
    tags: ['drole', 'duo', 'reflexion'],
    bots: true,
  };

  start() {
    const pool = PLUTOT.filter((q) => this.opts.adult || !q[3]);
    this.n = this.rounds(10);
    this.qs = this.fresh(this.opts.adult ? 'compat18' : 'compat', pool, Math.min(this.n, pool.length));
    this.n = this.qs.length;
    this.i = -1;
    this.matches = 0;
    this.pairsPer = (this.players.length * (this.players.length - 1)) / 2;
    this.partner = Object.fromEntries(this.players.map((p, k) => [p.id, this.players[(k + 1) % this.players.length].id]));
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.n) {
      const pct = this.pct();
      const rows = this.rankByScore();
      return this.finish(rows, { title: `Compatibilité : ${pct} % — ${this.verdict(pct)}` });
    }
    this.mine = {};
    this.guess = {};
    this.phase = 'answer';
    this.t0 = Date.now();
    this.deadline = this.t0 + ANSWER_MS;
    this.timer = this.after(ANSWER_MS, () => this.reveal());
    for (const b of this.players.filter((p) => p.bot)) this.botThink(() => {
      this.onAct(b, { a: 'mine', v: rnd(2) });
      this.onAct(b, { a: 'guess', v: rnd(2) });
    }, 1500, 6000);
    this.sfx('whoosh');
    this.upd();
  }

  pct() {
    const total = this.n * this.pairsPer;
    return total ? Math.round((this.matches / total) * 100) : 0;
  }

  verdict(p) {
    return p >= 85 ? 'Âmes sœurs 💍' : p >= 65 ? 'Très complices 🔥' : p >= 45 ? 'Complémentaires 😉' : p >= 25 ? 'Les opposés s’attirent 🧲' : 'Chaud-froid garanti ❄️🔥';
  }

  onAct(p, msg) {
    if (this.phase !== 'answer' || (msg.v !== 0 && msg.v !== 1)) return;
    if (msg.a === 'mine') this.mine[p.id] = msg.v;
    else if (msg.a === 'guess') this.guess[p.id] = msg.v;
    else return;
    this.sfx('tick');
    if (this.players.every((x) => this.mine[x.id] !== undefined && this.guess[x.id] !== undefined)) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'answer') return;
    this.cancel(this.timer);
    this.gain = {};
    let m = 0;
    for (let a = 0; a < this.players.length; a++) for (let b = a + 1; b < this.players.length; b++) {
      const pa = this.players[a];
      const pb = this.players[b];
      if (this.mine[pa.id] !== undefined && this.mine[pa.id] === this.mine[pb.id]) {
        m++;
        this.gain[pa.id] = (this.gain[pa.id] ?? 0) + 100;
        this.gain[pb.id] = (this.gain[pb.id] ?? 0) + 100;
      }
    }
    this.matches += m;
    for (const p of this.players) {
      const pr = this.partner[p.id];
      if (this.guess[p.id] !== undefined && this.guess[p.id] === this.mine[pr]) this.gain[p.id] = (this.gain[p.id] ?? 0) + 100;
    }
    for (const p of this.players) this.addScore(p, this.gain[p.id] ?? 0);
    this.roundMatches = m;
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.t0 + REVEAL_MS;
    this.after(REVEAL_MS, () => this.next());
    this.sfx(m ? 'win' : 'tick');
    this.upd();
  }

  common() {
    const q = this.qs[this.i];
    return { phase: this.phase, i: this.i, n: this.n, a: q[1], b: q[2], partner: this.partner, pct: this.pct(), t0: this.t0, deadline: this.deadline, done: this.players.filter((p) => this.mine[p.id] !== undefined && this.guess[p.id] !== undefined).map((p) => p.id), board: this.rankByScore() };
  }
  tvView() {
    const v = this.common();
    if (this.phase === 'reveal') {
      v.mine = this.mine;
      v.guess = this.guess;
      v.gain = this.gain;
      v.roundMatches = this.roundMatches;
    }
    return v;
  }
  phoneView(p) {
    const v = this.common();
    v.myChoice = this.mine[p.id];
    v.myGuess = this.guess[p.id];
    if (this.phase === 'reveal') {
      v.mine = this.mine;
      v.gain = this.gain[p.id] ?? 0;
    }
    return v;
  }
}
