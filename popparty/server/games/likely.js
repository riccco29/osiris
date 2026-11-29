import { Game } from '../game.js';
import { sample } from '../util.js';
import { LIKELY } from '../data/likely.js';

const VOTE = 20000;
const REVEAL = 7500;

export default class Likely extends Game {
  static meta = {
    id: 'likely',
    name: 'Le Plus Susceptible',
    emoji: '👀',
    tagline: 'Qui est le plus susceptible de… ? Les amis jugent.',
    desc: 'Une phrase commence par « Qui est le plus susceptible de… ». Chacun vote en secret pour l’ami qui correspond le mieux. Gagne des points en votant comme la majorité, et récolte des titres honorifiques !',
    rules: [
      'Une question « Qui est le plus susceptible de… » s’affiche.',
      'Vote en secret pour le joueur qui lui correspond le mieux (pas pour toi !).',
      'Tu marques des points si tu votes comme la majorité. Le plus voté gagne le titre !',
    ],
    min: 3,
    max: 12,
    color: '#f77f00',
    duration: '5 min',
    bots: true,
  };

  start() {
    this.qs = this.fresh('likely', LIKELY, this.rounds(10));
    this.i = -1;
    this.crowns = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.qs.length) {
      const extra = this.players.map((p) => ({ id: p.id, note: this.crowns[p.id] ? `👑 ×${this.crowns[p.id]}` : '' }));
      const rows = this.rankByScore(Object.fromEntries(extra.map((e) => [e.id, { note: e.note }])));
      return this.finish(rows, { title: 'Le Plus Susceptible — résultats' });
    }
    this.votes = {};
    this.res = null;
    this.phase = 'vote';
    this.t0 = Date.now();
    this.deadline = this.t0 + VOTE;
    this.timer = this.after(VOTE, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) {
      if (!p.bot) continue;
      this.botThink(() => {
        const others = this.players.filter((x) => x.id !== p.id);
        // les robots suivent un peu la foule : ils votent plutôt pour le joueur déjà le plus voté
        const counts = {};
        for (const t of Object.values(this.votes)) counts[t] = (counts[t] ?? 0) + 1;
        const fav = others.sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) + (Math.random() - 0.5) * 1.5)[0];
        this.onAct(p, { id: fav.id });
      }, 2500, 11000);
    }
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase !== 'vote' || this.votes[p.id]) return;
    const t = this.player(msg.id);
    if (!t || t.id === p.id) return;
    this.votes[p.id] = t.id;
    this.sfx('tick');
    if (this.live.every((x) => this.votes[x.id])) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'vote') return;
    this.cancel(this.timer);
    this.cancelBots();
    const counts = {};
    for (const t of Object.values(this.votes)) counts[t] = (counts[t] ?? 0) + 1;
    const top = Math.max(0, ...Object.values(counts));
    const winners = Object.keys(counts).filter((id) => counts[id] === top);
    const gains = {};
    for (const [vid, tid] of Object.entries(this.votes)) {
      if (winners.includes(tid) && top > 1) {
        gains[vid] = 500;
        this.addScore(vid, 500);
      }
    }
    for (const w of winners) {
      this.crowns[w]++;
      gains[w] = (gains[w] ?? 0) + 200;
      this.addScore(w, 200);
    }
    this.res = { counts, winners, gains, votes: { ...this.votes } };
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  tvView() {
    const v = { phase: this.phase, i: this.i, n: this.qs.length, text: this.qs[this.i], t0: this.t0, deadline: this.deadline, voted: Object.keys(this.votes) };
    if (this.phase === 'reveal') {
      v.res = this.res;
      v.board = this.rankByScore();
    }
    return v;
  }

  phoneView(p) {
    const v = { phase: this.phase, i: this.i, n: this.qs.length, text: this.qs[this.i], t0: this.t0, deadline: this.deadline, mine: this.votes[p.id] ?? null };
    if (this.phase === 'reveal') {
      v.winners = this.res.winners;
      v.gain = this.res.gains[p.id] ?? 0;
      v.count = this.res.counts[p.id] ?? 0;
      v.score = this.scores[p.id];
    }
    return v;
  }
}
