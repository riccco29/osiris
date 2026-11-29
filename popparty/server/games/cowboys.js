import { Game } from '../game.js';
import { rndRange, rnd } from '../util.js';

export default class Cowboys extends Game {
  static meta = {
    id: 'cowboys',
    name: 'Duel de Cowboys',
    emoji: '🤠',
    tagline: 'Dégaine au signal… pas une seconde avant !',
    desc: 'Face à face au soleil couchant. Attends le signal « FEU ! » puis tape le plus vite possible. Tu tires trop tôt ? Tu perds le duel ! Attention aux faux signaux (un corbeau, une cloche…) qui testent tes nerfs. Meilleur des manches.',
    rules: [
      'Garde les yeux sur la TV : quand « FEU ! » apparaît, tape sur ton téléphone le plus vite possible.',
      'Un tap AVANT le signal = faux départ, tu perds la manche. Des leurres (🐦 🔔) tentent de te piéger !',
      'Premier à gagner la majorité des manches remporte le duel.',
    ],
    min: 2,
    max: 2,
    color: '#d9534f',
    duration: '3 min',
    tags: ['action', 'drole', 'duo'],
    bots: true,
  };

  start() {
    this.total = this.factor < 1 ? 3 : this.factor > 1 ? 7 : 5;
    this.wins = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    this.rt = {};
    this.fs = null;
    this.fake = null;
    this.drawAt = 0;
    this.phase = 'ready';
    this.t0 = Date.now();
    this.deadline = this.t0 + 2400;
    this.after(2400, () => this.wait());
    this.sfx('start');
    this.upd();
  }

  wait() {
    this.phase = 'wait';
    this.upd();
    const t = rndRange(1800, 4200);
    if (Math.random() < 0.55) this.after(t * 0.45, () => { if (this.phase === 'wait') { this.fake = ['🐦 Un corbeau passe…', '🔔 Une cloche sonne…', '🌵 Le vent se lève…'][rnd(3)]; this.sfx('tick'); this.upd(); } });
    this.after(t, () => this.signal());
    for (const p of this.players) if (p.bot && Math.random() < this.byLevel(0.1, 0.04, 0.005)) this.after(t * rndRange(0.3, 0.9), () => this.tap(p));
  }

  signal() {
    if (this.phase !== 'wait') return;
    this.phase = 'draw';
    this.drawAt = Date.now();
    this.sfx('start');
    this.after(2000, () => this.resolve(null));
    for (const p of this.players) if (p.bot) this.after(rndRange(230, 430) * this.byLevel(1.6, 1, 0.72), () => this.tap(p));
    this.upd();
  }

  onAct(p, msg) {
    if (msg.a === 'tap') this.tap(p);
  }

  tap(p) {
    if (this.phase === 'wait') {
      this.fs = p.id;
      this.sfx('buzz');
      return this.resolve(this.players.find((x) => x.id !== p.id), true);
    }
    if (this.phase === 'draw' && this.rt[p.id] === undefined) {
      this.rt[p.id] = Date.now() - this.drawAt;
      if (Object.keys(this.rt).length === 1) this.resolve(p);
    }
  }

  resolve(winner, falseStart = false) {
    if (this.phase !== 'draw' && !falseStart) return;
    if (this.phase === 'over' || this.phase === 'result') return;
    this.clearTimers();
    if (winner) this.wins[winner.id]++;
    this.winnerRound = winner?.id ?? null;
    this.falseStart = falseStart;
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.sfx(winner ? 'boom' : 'tick');
    this.upd();
    this.after(3500, () => {
      const need = Math.ceil(this.total / 2);
      const champ = this.ids.find((id) => this.wins[id] >= need);
      if (champ || this.round >= this.total) {
        const rows = this.ids.map((id) => ({ id, score: this.wins[id], note: 'duels gagnés' })).sort((a, b) => b.score - a.score);
        return this.finish(rows, { title: 'Duel de Cowboys — résultats' });
      }
      this.nextRound();
    });
  }

  common() {
    return { phase: this.phase, round: this.round, total: this.total, wins: this.wins, ids: this.ids, fake: this.fake, winnerRound: this.winnerRound, falseStart: this.falseStart, fs: this.fs, rt: this.rt, t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
