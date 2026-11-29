import { Game } from '../game.js';
import { shuffle, rndRange } from '../util.js';

const PLAY_MS = 25000;
const MODES = ['normal', 'alt', 'normal', 'alt', 'normal'];

export default class Tug extends Game {
  static meta = {
    id: 'tug',
    name: 'Tir à la Corde',
    emoji: '🪢',
    tagline: 'Deux équipes, un doigt, de la sueur.',
    desc: 'Les joueurs sont répartis en deux équipes. Tapote à toute vitesse sur ton téléphone pour tirer la corde de ton côté ! Certaines manches imposent d’alterner gauche/droite pour compliquer les choses.',
    rules: [
      'Deux équipes : rouge contre bleue. Tapote le plus vite possible pour tirer la corde.',
      'En mode « alterné », il faut taper tour à tour sur le bouton gauche puis droit.',
      'Amène la corde du côté de ton équipe pour remporter la manche. Meilleur des manches !',
    ],
    min: 2,
    max: 12,
    color: '#ffd166',
    duration: '4 min',
    bots: true,
  };

  start() {
    const ps = shuffle(this.players);
    this.team = {};
    ps.forEach((p, i) => (this.team[p.id] = i % 2 === 0 ? 'red' : 'blue'));
    this.size = { red: ps.filter((p) => this.team[p.id] === 'red').length, blue: ps.filter((p) => this.team[p.id] === 'blue').length };
    this.R = this.rounds(3);
    this.round = 0;
    this.wins = { red: 0, blue: 0 };
    this.taps = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.totalTaps = { red: 0, blue: 0 };
    this.nextRound();
  }

  nextRound() {
    this.round++;
    // Après les manches prévues : on continue seulement en cas d'égalité, avec 3 manches décisives au maximum.
    const done = this.round > this.R && (this.wins.red !== this.wins.blue || this.round > this.R + 3);
    if (done) return this.conclude();
    this.mode = MODES[(this.round - 1) % MODES.length];
    this.rope = 0;
    this.last = {};
    this.stamps = {};
    this.roundTaps = { red: 0, blue: 0 };
    this.result = null;
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3800;
    this.sfx('start');
    this.after(3800, () => this.begin());
    this.upd();
  }

  begin() {
    this.phase = 'play';
    this.t0 = Date.now();
    this.deadline = this.t0 + PLAY_MS;
    this.loop = this.every(100, () => this.tick());
    for (const p of this.players) {
      if (!p.bot) continue;
      let side = 0;
      this.every(rndRange(150, 235) * this.slow, () => { side ^= 1; this.onAct(p, { a: 'tap', s: side }); });
    }
    this.after(PLAY_MS, () => this.endRound(Math.abs(this.rope) < 0.03 ? null : this.rope < 0 ? 'red' : 'blue'));
    this.upd();
  }

  tick() {
    if (this.phase !== 'play') return;
    this.emitTv('rope', { p: Math.round(this.rope * 1000) / 1000, t: this.roundTaps });
    this.upd(); // met à jour le compteur de taps des téléphones
  }

  onAct(p, msg) {
    if (this.phase !== 'play' || msg.a !== 'tap') return;
    const now = Date.now();
    // limite de cadence : 14 taps / seconde
    const st = (this.stamps[p.id] ??= []);
    while (st.length && now - st[0] > 1000) st.shift();
    if (st.length >= 14) return;
    const side = msg.s === 1 ? 1 : 0;
    if (this.mode === 'alt') {
      if (this.last[p.id] === side) return; // même bouton deux fois : ignoré
      this.last[p.id] = side;
    }
    st.push(now);
    const team = this.team[p.id];
    this.taps[p.id]++;
    this.roundTaps[team]++;
    this.totalTaps[team]++;
    this.rope += (team === 'red' ? -1 : 1) * (0.07 / this.size[team]);
    if (this.rope <= -1) this.endRound('red');
    else if (this.rope >= 1) this.endRound('blue');
  }

  endRound(winner) {
    if (this.phase !== 'play') return;
    this.cancel(this.loop);
    this.clearTimers();
    if (winner) this.wins[winner]++;
    this.result = winner;
    this.rope = Math.max(-1, Math.min(1, this.rope));
    this.emitTv('rope', { p: this.rope, t: this.roundTaps });
    this.phase = 'between';
    this.t0 = Date.now();
    this.deadline = this.t0 + 5000;
    this.sfx(winner ? 'win' : 'tick');
    this.after(5000, () => this.nextRound());
    this.upd();
  }

  conclude() {
    // Victoire aux manches, sinon au nombre total de taps ; égalité parfaite = pas de vainqueur.
    let winner = null;
    if (this.wins.red !== this.wins.blue) winner = this.wins.red > this.wins.blue ? 'red' : 'blue';
    else if (this.totalTaps.red !== this.totalTaps.blue) winner = this.totalTaps.red > this.totalTaps.blue ? 'red' : 'blue';
    const rows = this.players.map((p) => ({ id: p.id, score: (this.team[p.id] === winner ? 1000 : 0) + this.taps[p.id], note: `${this.taps[p.id]} taps` }));
    rows.sort((a, b) => b.score - a.score);
    this.finish(rows, { title: winner ? `Équipe ${winner === 'red' ? 'rouge' : 'bleue'} victorieuse !` : 'Égalité parfaite entre les deux équipes !' });
  }

  teams() {
    return { red: this.players.filter((p) => this.team[p.id] === 'red').map((p) => p.id), blue: this.players.filter((p) => this.team[p.id] === 'blue').map((p) => p.id) };
  }

  tvView() {
    return { phase: this.phase, round: this.round, R: this.R, mode: this.mode, wins: this.wins, t0: this.t0, deadline: this.deadline, result: this.result, teams: this.teams() };
  }

  phoneView(p) {
    return { phase: this.phase, round: this.round, R: this.R, mode: this.mode, team: this.team[p.id], wins: this.wins, deadline: this.deadline, t0: this.t0, result: this.result, taps: this.taps[p.id] };
  }
}
