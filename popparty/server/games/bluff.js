import { Game } from '../game.js';
import { sample, shuffle, norm, levenshtein, cleanText } from '../util.js';
import { BLUFF } from '../data/bluff.js';

const WRITE = 45000;
const VOTE = 30000;
const REVEAL = 11000;

export default class Bluff extends Game {
  static meta = {
    id: 'bluff',
    name: 'Le Faussaire',
    emoji: '🎭',
    tagline: 'Invente de fausses réponses… et piège tes amis !',
    desc: 'Une question vraiment difficile. Chacun invente une fausse réponse crédible. Puis tout le monde vote pour la vraie. Tu gagnes des points en trouvant la vérité et en trompant les autres.',
    rules: [
      'Une question étrange apparaît : écris une FAUSSE réponse crédible.',
      'Toutes les réponses (la vraie + les fausses) sont mélangées. Vote pour la vraie !',
      '+1000 si tu trouves la vérité, +500 pour chaque joueur piégé par ton mensonge.',
    ],
    min: 3,
    max: 12,
    color: '#b388ff',
    duration: '8 min',
    bots: true,
  };

  start() {
    this.qs = this.fresh('bluff', BLUFF, this.rounds(6));
    this.i = -1;
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.qs.length) return this.finish(this.rankByScore(), { title: 'Le Faussaire — résultats' });
    const [text, truth, decoys] = this.qs[this.i];
    this.q = { text, truth, decoys };
    this.fakes = {}; // id → texte
    this.votes = {}; // id → index d'option
    this.opts = null;
    this.gains = {};
    this.phase = 'write';
    this.t0 = Date.now();
    this.deadline = this.t0 + WRITE;
    this.timer = this.after(WRITE, () => this.toVote());
    this.sfx('whoosh');
    this.cancelBots();
    // les robots piochent un faux plausible dans la banque de leurres
    const pool = shuffle(decoys);
    this.players.filter((p) => p.bot).forEach((p, i) => this.botThink(() => this.onAct(p, { a: 'fake', text: pool[i % pool.length] }), 4000, 22000));
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase === 'write' && msg.a === 'fake') {
      const t = cleanText(msg.text, 45);
      if (t.length < 1) return;
      const n = norm(t);
      const nt = norm(this.q.truth);
      if (n === nt || (nt.length > 5 && levenshtein(n, nt) <= 1) || norm(this.q.truth.replace(/^(le|la|l|les) /i, '')) === n) {
        this.toast(p, 'Trop proche de la vraie réponse ! Invente autre chose 😉');
        return;
      }
      this.fakes[p.id] = t;
      this.sfx('tick');
      if (this.live.every((x) => this.fakes[x.id])) this.toVote();
      else this.upd();
    } else if (this.phase === 'vote' && msg.a === 'vote') {
      const k = Number(msg.k);
      const o = this.opts[k];
      if (!o || o.owners.includes(p.id) || this.votes[p.id] !== undefined) return;
      this.votes[p.id] = k;
      this.sfx('tick');
      if (this.live.every((x) => this.votes[x.id] !== undefined || this.mustAbstain(x))) this.reveal();
      else this.upd();
    }
  }

  mustAbstain(p) {
    return !p.connected;
  }

  toVote() {
    if (this.phase !== 'write') return;
    this.cancel(this.timer);
    // Regroupe les mensonges identiques.
    const map = new Map();
    for (const [id, t] of Object.entries(this.fakes)) {
      const k = norm(t);
      if (!map.has(k)) map.set(k, { text: t, truth: false, owners: [], decoy: false });
      map.get(k).owners.push(id);
    }
    let opts = [...map.values()];
    // Complète avec les leurres si on manque de propositions.
    const decoys = shuffle(this.q.decoys);
    while (opts.length < 3 && decoys.length) opts.push({ text: decoys.pop(), truth: false, owners: [], decoy: true });
    opts.push({ text: this.q.truth, truth: true, owners: [], decoy: false });
    this.opts = shuffle(opts);
    this.phase = 'vote';
    this.t0 = Date.now();
    this.deadline = this.t0 + VOTE;
    this.timer = this.after(VOTE, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) {
      if (!p.bot) continue;
      this.botThink(() => {
        const ok = this.opts.map((o, k) => ({ o, k })).filter(({ o }) => !o.owners.includes(p.id));
        const truth = ok.find(({ o }) => o.truth);
        const pick = truth && Math.random() < this.byLevel(0.2, 0.42, 0.65) ? truth : ok[Math.floor(Math.random() * ok.length)];
        if (pick) this.onAct(p, { a: 'vote', k: pick.k });
      }, 3000, 14000);
    }
    this.upd();
  }

  reveal() {
    if (this.phase !== 'vote') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.opts.forEach((o) => (o.voters = []));
    for (const [id, k] of Object.entries(this.votes)) this.opts[k].voters.push(id);
    for (const o of this.opts) {
      if (o.truth) {
        for (const id of o.voters) {
          this.addScore(id, 1000);
          this.gains[id] = (this.gains[id] ?? 0) + 1000;
        }
      } else {
        for (const owner of o.owners) {
          const g = 500 * o.voters.length;
          if (g) {
            this.addScore(owner, g);
            this.gains[owner] = (this.gains[owner] ?? 0) + g;
          }
        }
      }
    }
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  tvView() {
    const v = { phase: this.phase, i: this.i, n: this.qs.length, text: this.q?.text, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') v.done = this.players.filter((p) => this.fakes[p.id]).map((p) => p.id);
    if (this.phase === 'vote') {
      v.opts = this.opts.map((o, k) => ({ k, text: o.text }));
      v.voted = Object.keys(this.votes);
    }
    if (this.phase === 'reveal') {
      v.opts = this.opts.map((o, k) => ({ k, text: o.text, truth: o.truth, owners: o.owners, voters: o.voters, decoy: o.decoy }));
      v.gains = this.gains;
      v.board = this.rankByScore();
    }
    return v;
  }

  phoneView(p) {
    const v = { phase: this.phase, i: this.i, n: this.qs.length, text: this.q?.text, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') v.mine = this.fakes[p.id] ?? null;
    if (this.phase === 'vote') {
      v.opts = this.opts.map((o, k) => ({ k, text: o.text, own: o.owners.includes(p.id) }));
      v.chosen = this.votes[p.id] ?? -1;
    }
    if (this.phase === 'reveal') {
      v.opts = this.opts.map((o, k) => ({ k, text: o.text, truth: o.truth }));
      v.chosen = this.votes[p.id] ?? -1;
      v.gain = this.gains[p.id] ?? 0;
      v.fooled = this.opts.filter((o) => o.owners.includes(p.id)).reduce((a, o) => a + o.voters.length, 0);
      v.score = this.scores[p.id];
    }
    return v;
  }
}
