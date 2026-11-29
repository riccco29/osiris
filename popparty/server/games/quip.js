import { Game } from '../game.js';
import { sample, shuffle, cleanText } from '../util.js';
import { QUIP } from '../data/quip.js';

const WRITE = 100000;
const VOTE = 20000;
const REVEAL = 7500;


// Réponses « drôles » passe-partout pour les robots (ils ne comprennent pas vraiment la question 😅).
const BOT_QUIPS = [
  'Ma belle-mère en maillot de bain', 'Un hamster déguisé en pirate', 'Mon voisin qui chante sous la douche', 'Du fromage tiède',
  'Une baguette de pain périmée', 'Un flamant rose qui fait du yoga', 'Mon chat, mais en plus intelligent', 'Une chaussette solitaire',
  'Le Wi-Fi de la gare', 'Un mime qui a perdu sa voix', 'Trois pigeons en costard', 'Un dinosaure au chômage',
  'Mon ex, version déluxe', 'Une raclette en plein été', 'Le fantôme du frigo', 'Un clown qui a peur des enfants',
  'La poubelle de ma tante Josette', 'Un astronaute allergique à l’espace', 'Une licorne qui rate son permis', 'Mon reflet un lundi matin',
  'Un croissant au fond d’un sac', 'Un perroquet qui dit toujours non', 'Mamie en trottinette électrique', 'Le dernier cornichon du bocal',
  'Un ninja très très bruyant', 'Une tortue pressée', 'Le concierge de l’au-delà', 'Un yaourt périmé depuis 2012',
  'Une chorale de grenouilles', 'Mon voisin et sa perceuse à 7h du matin', 'Un magicien qui a oublié son tour', 'Du papier bulle comestible',
];

export default class Quip extends Game {
  static meta = {
    id: 'quip',
    name: 'Punchline',
    emoji: '😂',
    tagline: 'Sois le plus drôle, le public tranche.',
    desc: 'Chaque joueur répond à deux questions loufoques. Puis les réponses s’affrontent en duel : tout le monde vote pour la plus drôle. Un duel remporté à l’unanimité = « Punchline » et bonus !',
    rules: [
      'Tu reçois 2 questions drôles sur ton téléphone : réponds avec ton humour.',
      'Chaque question est posée à 2 joueurs : leurs réponses s’affrontent en duel.',
      'Les autres votent pour la plus drôle. Unanimité = bonus « PUNCHLINE » !',
    ],
    min: 3,
    max: 12,
    color: '#ff8fab',
    duration: '8 min',
    bots: true,
  };

  start() {
    this.R = this.rounds(2);
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Punchline — résultats' });
    const ps = shuffle(this.players);
    const n = ps.length;
    const prompts = this.fresh('quip', QUIP, n);
    this.duels = prompts.map((prompt, j) => ({
      prompt,
      authors: [ps[j].id, ps[(j + 1) % n].id],
      answers: {},
      votes: {},
    }));
    this.mult = this.round;
    this.phase = 'write';
    this.t0 = Date.now();
    this.deadline = this.t0 + WRITE;
    this.timer = this.after(WRITE, () => this.startDuels());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) {
      if (!p.bot) continue;
      for (const { k } of this.tasks(p)) this.botThink(() => this.onAct(p, { a: 'answer', k, text: shuffle(BOT_QUIPS)[0] }), 5000, 26000);
    }
    this.upd();
  }

  tasks(p) {
    return this.duels.map((d, k) => ({ k, d })).filter(({ d }) => d.authors.includes(p.id));
  }

  onAct(p, msg) {
    if (this.phase === 'write' && msg.a === 'answer') {
      const k = Number(msg.k);
      const d = this.duels[k];
      if (!d || !d.authors.includes(p.id) || d.answers[p.id]) return;
      const t = cleanText(msg.text, 90);
      if (!t) return;
      d.answers[p.id] = t;
      this.sfx('tick');
      const allDone = this.live.every((x) => this.tasks(x).every(({ d: dd }) => dd.answers[x.id]));
      if (allDone) this.startDuels();
      else this.upd();
    } else if (this.phase === 'duel' && msg.a === 'vote') {
      const d = this.cur;
      if (d.authors.includes(p.id) || d.votes[p.id] !== undefined) return;
      const side = Number(msg.s);
      if (side !== 0 && side !== 1) return;
      d.votes[p.id] = side;
      const voters = this.players.filter((x) => !d.authors.includes(x.id) && x.connected);
      if (voters.every((x) => d.votes[x.id] !== undefined)) this.reveal();
      else this.upd();
    }
  }

  startDuels() {
    if (this.phase !== 'write') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.order = shuffle(this.duels.map((_, k) => k));
    this.di = -1;
    this.nextDuel();
  }

  nextDuel() {
    this.di++;
    if (this.di >= this.order.length) return this.nextRound();
    this.cur = this.duels[this.order[this.di]];
    // Ordre d'affichage A/B aléatoire.
    this.cur.sides = shuffle(this.cur.authors);
    const a = this.cur.sides.map((id) => this.cur.answers[id]);
    if (!a[0] || !a[1]) return this.forfeit(); // au moins un joueur n'a pas répondu
    this.phase = 'duel';
    this.t0 = Date.now();
    this.deadline = this.t0 + VOTE;
    this.timer = this.after(VOTE, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) if (p.bot && !this.cur.authors.includes(p.id)) this.botThink(() => this.onAct(p, { a: 'vote', s: Math.random() < 0.5 ? 0 : 1 }), 3000, 12000);
    this.upd();
  }

  forfeit() {
    const d = this.cur;
    d.forfeit = true;
    d.result = d.sides.map((id) => ({ id, votes: 0, gain: 0 }));
    d.sides.forEach((id, k) => {
      if (d.answers[id]) {
        d.result[k].gain = 500 * this.mult;
        this.addScore(id, d.result[k].gain);
      }
    });
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL - 2500);
    this.after(REVEAL - 2500, () => this.nextDuel());
    this.upd();
  }

  reveal() {
    if (this.phase !== 'duel') return;
    this.cancel(this.timer);
    this.cancelBots();
    const d = this.cur;
    d.forfeit = false;
    const total = Object.keys(d.votes).length;
    const cnt = [0, 0];
    for (const s of Object.values(d.votes)) cnt[s]++;
    d.result = d.sides.map((id, k) => {
      let gain = total ? Math.round((1000 * cnt[k]) / total / 10) * 10 : 0;
      let punch = false;
      if (total >= 2 && cnt[k] === total) {
        gain += 500;
        punch = true;
      }
      gain *= this.mult;
      this.addScore(id, gain);
      return { id, votes: cnt[k], gain, punch };
    });
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.nextDuel());
    this.sfx(d.result.some((r) => r.punch) ? 'win' : 'ding');
    this.upd();
  }

  tvView() {
    const v = { phase: this.phase, round: this.round, R: this.R, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') {
      v.done = this.players.filter((p) => this.tasks(p).every(({ d }) => d.answers[p.id])).map((p) => p.id);
    } else {
      const d = this.cur;
      v.n = this.order.length;
      v.i = this.di;
      v.prompt = d.prompt;
      if (this.phase === 'duel') {
        v.answers = d.sides.map((id) => d.answers[id]);
        v.voted = Object.keys(d.votes);
        v.voters = this.players.filter((x) => !d.authors.includes(x.id) && x.connected).map((x) => x.id);
      } else {
        v.forfeit = d.forfeit;
        v.answers = d.sides.map((id) => d.answers[id] ?? null);
        v.result = d.result;
        v.board = this.rankByScore();
      }
    }
    return v;
  }

  phoneView(p) {
    const v = { phase: this.phase, round: this.round, R: this.R, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') {
      const ts = this.tasks(p);
      v.todo = ts.filter(({ d }) => !d.answers[p.id]).map(({ k, d }) => ({ k, prompt: d.prompt }));
      v.total = ts.length;
    } else {
      const d = this.cur;
      v.prompt = d.prompt;
      v.author = d.authors.includes(p.id);
      v.answers = d.sides.map((id) => d.answers[id] ?? null);
      if (this.phase === 'duel') v.chosen = d.votes[p.id] ?? -1;
      else {
        v.chosen = d.votes[p.id] ?? -1;
        v.result = d.result;
        v.mySide = d.sides.indexOf(p.id);
        v.score = this.scores[p.id];
      }
    }
    return v;
  }
}
