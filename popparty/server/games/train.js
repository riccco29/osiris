import { Game } from '../game.js';
import { shuffle, pick, rnd, cleanText } from '../util.js';
import { QUESTIONS, ADULT_QUESTIONS, CONFESS, ADULT_CONFESS, BOT_CONFESS, STATIONS, ANNOUNCES, WAGONS } from '../data/train.js';

const TRAVEL_MS = 4500;
const ASK_MS = 22000;
const GUESS_MS = 16000;
const REVEAL_MS = 10000;
const WRITE_MS = 45000;
const VOTE_MS = 26000;
const CRES_MS = 9000;
const CTRL_MS = 14000;
const CTRL_REVEAL_MS = 5000;

/** Met une réponse entre guillemets français, sans doubler ceux qu'elle contient déjà. */
const quote = (s) => (String(s).trimStart().startsWith('«') ? String(s) : `« ${s} »`);
/** Question sans son point d'interrogation final (pour l'insérer dans une phrase). */
const bare = (q) => String(q).replace(/\s*[?:…]+\s*$/, '');

/**
 * Le Train des Révélations : un voyage en train, des questions « profondes » sur les joueurs, beaucoup d'humour.
 * Chaque gare est une manche :
 *   - « quiz »    : tout le monde répond sur lui-même, puis un voyageur est sous les projecteurs et les autres devinent sa réponse ;
 *   - « confess » : phrase à compléter, réponses anonymes, vote pour la plus drôle ;
 *   - « ctrl »    : au terminus, le contrôleur vérifie la mémoire de chacun (qui a répondu quoi pendant le voyage).
 */
export default class Train extends Game {
  static meta = {
    id: 'train',
    name: 'Le Train des Révélations',
    emoji: '🚂',
    tagline: 'Un voyage en train, des confidences, beaucoup de rires.',
    desc: 'Monte à bord ! À chaque gare, une question sur TOI : réponds en secret, puis devine ce que les autres ont répondu. Fais rire le wagon avec tes confessions et prouve au contrôleur que tu écoutais.',
    rules: [
      'À chaque gare, une question sur toi s’affiche : réponds en secret sur ton téléphone.',
      'Ensuite un voyageur passe sous les projecteurs : devine ce qu’il a répondu ! Plus tu es rapide, plus tu marques.',
      'Au wagon-bar, complète une phrase avec ta réponse la plus drôle : les autres votent pour leur préférée.',
      'Au terminus, le contrôleur vérifie ta mémoire : qui a répondu quoi pendant le voyage ?',
    ],
    min: 3,
    max: 8,
    color: '#e76f51',
    duration: '10 min',
    tags: ['drole', 'reflexion'],
    bots: true,
  };

  start() {
    const nq = Math.max(3, this.rounds(5));
    const adult = !!this.opts.adult;
    const na = adult ? Math.max(1, Math.round(nq * 0.4)) : 0;
    this.qq = shuffle([...this.fresh('train', QUESTIONS, nq - na), ...(na ? this.fresh('train18', ADULT_QUESTIONS, na) : [])]);
    const nc = nq >= 7 ? 2 : 1;
    this.cc = this.fresh('trainc', adult ? [...CONFESS, ...ADULT_CONFESS] : CONFESS, nc);
    // Parcours : des gares « question », une ou deux gares « confession » au milieu, le contrôle au terminus.
    this.sched = Array(nq).fill('quiz');
    (nc === 1 ? [Math.ceil(nq / 2)] : [Math.ceil(nq / 3), Math.ceil((2 * nq) / 3) + 1]).forEach((at) => this.sched.splice(at, 0, 'confess'));
    this.sched.push('ctrl');
    this.route = shuffle(STATIONS).slice(0, this.sched.length);
    this.order = shuffle(this.players.map((p) => p.id)); // ordre des voyageurs « sous les projecteurs »
    this.k = -1;
    this.qi = 0;
    this.ci = 0;
    this.hist = [];
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { guessed: 0, readBy: 0, funny: 0, mystery: 0 }]));
    this.nextStation();
  }

  nameOf(id) {
    return this.player(id)?.name ?? '?';
  }

  // ------------------------------------------------------------------ trajet
  nextStation() {
    this.k++;
    if (this.k >= this.sched.length) return this.end();
    const kind = this.sched[this.k];
    if (kind === 'ctrl' && !this.buildCtrl()) return this.end();
    this.kind = kind;
    this.phase = 'travel';
    this.t0 = Date.now();
    this.deadline = this.dl(TRAVEL_MS);
    this.announce = pick(ANNOUNCES).replace('{gare}', this.route[this.k]);
    this.cancelBots();
    this.sfx('whoosh');
    this.timer = this.after(TRAVEL_MS, () => (kind === 'quiz' ? this.startQuiz() : kind === 'confess' ? this.startConfess() : this.startCtrl()));
    this.upd();
  }

  // -------------------------------------------------------- gare « question »
  startQuiz() {
    const item = this.qq[this.qi];
    if (!item) return this.nextStation();
    // voyageur sous les projecteurs : suivant dans l'ordre, parmi les joueurs connectés
    let target = null;
    for (let j = 0; j < this.order.length && !target; j++) {
      const p = this.player(this.order[(this.qi + j) % this.order.length]);
      if (p?.connected) target = p;
    }
    target ??= this.players[0];
    this.qi++;
    this.cur = { w: item.w, q: item.q, o: item.o, target: target.id };
    this.ans = {};
    this.guess = {};
    this.guessers = [];
    this.res = null;
    this.phase = 'ask';
    this.t0 = Date.now();
    this.deadline = this.dl(ASK_MS);
    this.timer = this.after(ASK_MS, () => this.startGuess());
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { a: 'ans', i: rnd(item.o.length) }), 1500, ASK_MS * 0.7);
    this.sfx('ding');
    this.upd();
  }

  onAct(p, msg) {
    const a = msg?.a;
    if (this.phase === 'ask' && a === 'ans') return this.onAnswer(p, msg);
    if (this.phase === 'guess' && a === 'guess') return this.onGuess(p, msg);
    if (this.phase === 'write' && a === 'text') return this.onText(p, msg);
    if (this.phase === 'vote' && a === 'vote') return this.onVote(p, msg);
    if (this.phase === 'ctrl' && a === 'ctrl') return this.onCtrl(p, msg);
  }

  onAnswer(p, msg) {
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= this.cur.o.length || this.ans[p.id] !== undefined) return;
    this.ans[p.id] = i;
    this.sfx('tick');
    if (this.live.every((x) => this.ans[x.id] !== undefined)) this.startGuess();
    else this.upd();
  }

  startGuess() {
    if (this.phase !== 'ask') return;
    this.cancel(this.timer);
    this.cancelBots();
    const t = this.cur.target;
    if (this.ans[t] === undefined) this.ans[t] = rnd(this.cur.o.length); // le voyageur n'a pas répondu à temps : réponse au hasard
    this.guessers = this.players.filter((p) => p.id !== t && p.connected).map((p) => p.id);
    if (!this.guessers.length) return this.revealQuiz();
    this.phase = 'guess';
    this.t0 = Date.now();
    this.deadline = this.dl(GUESS_MS);
    this.timer = this.after(GUESS_MS, () => this.revealQuiz());
    const smart = this.byLevel(0.25, 0.4, 0.55);
    for (const id of this.guessers) {
      const p = this.player(id);
      if (p?.bot) this.botThink(() => this.onAct(p, { a: 'guess', i: Math.random() < smart ? this.ans[t] : rnd(this.cur.o.length) }), 1200, GUESS_MS * 0.7);
    }
    this.sfx('whoosh');
    this.upd();
  }

  onGuess(p, msg) {
    const i = Number(msg.i);
    if (!this.guessers.includes(p.id) || !Number.isInteger(i) || i < 0 || i >= this.cur.o.length || this.guess[p.id]) return;
    this.guess[p.id] = { i, at: Date.now() };
    this.sfx('tick');
    const waiting = this.guessers.filter((id) => this.player(id)?.connected && !this.guess[id]);
    if (!waiting.length) this.revealQuiz();
    else this.upd();
  }

  revealQuiz() {
    if (this.phase !== 'guess' && this.phase !== 'ask') return;
    this.cancel(this.timer);
    this.cancelBots();
    const t = this.cur.target;
    const tAns = this.ans[t];
    const gains = {};
    const right = [];
    for (const id of this.guessers) {
      const g = this.guess[id];
      if (g && g.i === tAns) {
        const frac = 1 - Math.min(1, (g.at - this.t0) / GUESS_MS);
        gains[id] = 600 + Math.round(frac * 400);
        this.addScore(id, gains[id]);
        this.stats[id].guessed++;
        right.push(id);
      }
    }
    if (right.length) {
      gains[t] = right.length * 150; // « livre ouvert » : les autres te connaissent bien
      this.stats[t].readBy += right.length;
    } else if (this.guessers.length) {
      gains[t] = 500; // « mystérieux » : personne n'a deviné
      this.stats[t].mystery++;
    }
    if (gains[t]) this.addScore(t, gains[t]);
    const counts = this.cur.o.map(() => 0);
    const who = this.cur.o.map(() => []);
    for (const [id, i] of Object.entries(this.ans)) {
      counts[i]++;
      who[i].push(id);
    }
    this.hist.push({ q: this.cur.q, o: this.cur.o, ans: { ...this.ans } });
    this.res = { tAns, right, gains, counts, who, lines: this.commentary(tAns, right, counts, who) };
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(REVEAL_MS);
    this.timer = this.after(REVEAL_MS, () => this.nextStation());
    this.sfx(right.length ? 'win' : 'ding');
    this.upd();
  }

  /** Petites remarques du contrôleur sur les réponses (le sel du jeu). */
  commentary(tAns, right, counts, who) {
    const t = this.cur.target;
    const tn = this.nameOf(t);
    const lines = [];
    const n = Object.keys(this.ans).length;
    const distinct = counts.filter((c) => c > 0).length;
    const loner = counts.findIndex((c) => c === 1);
    if (n >= 3 && distinct === 1) lines.push(pick(['Unanimité dans le wagon : même le conducteur n’en revient pas !', 'Tout le monde a répondu pareil. Vous vous êtes concertés, avouez.']));
    else if (n >= 3 && loner >= 0 && distinct > 1 && Math.random() < 0.7) lines.push(`${this.nameOf(who[loner][0])} est le seul à avoir répondu ${quote(this.cur.o[loner])}. On garde un œil sur cette personne…`);
    else if (n >= 4 && distinct === n) lines.push('Autant de réponses que de voyageurs : c’est un train, pas une secte !');
    else {
      const top = Math.max(...counts);
      const k = counts.indexOf(top);
      if (top > 1) lines.push(`Le wagon a surtout répondu ${quote(this.cur.o[k])}. Sans surprise.`);
    }
    if (this.guessers.length) {
      if (right.length === this.guessers.length) lines.push(pick([`${tn} est un livre ouvert… à la page « aucun mystère ».`, `Tout le wagon a deviné ${tn} : transparence totale !`]));
      else if (!right.length) lines.push(pick([`Personne n’a deviné ${tn} : un vrai mystère ferroviaire !`, `${tn} cache bien son jeu. Le contrôleur est perplexe.`]));
      else lines.push(`${right.length} voyageur${right.length > 1 ? 's' : ''} sur ${this.guessers.length} connaissent bien ${tn}.`);
    }
    return lines.slice(0, 2);
  }

  // ---------------------------------------------------------- gare « confession »
  startConfess() {
    this.prompt = this.cc[this.ci++] ?? pick(CONFESS);
    this.texts = {};
    this.votes = {};
    this.entries = [];
    this.cres = null;
    this.phase = 'write';
    this.t0 = Date.now();
    this.deadline = this.dl(WRITE_MS);
    this.timer = this.after(WRITE_MS, () => this.startVote());
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { a: 'text', text: pick(BOT_CONFESS) }), 4000, WRITE_MS * 0.6);
    this.sfx('ding');
    this.upd();
  }

  onText(p, msg) {
    const t = cleanText(msg.text, 90);
    if (t.length < 2 || this.texts[p.id] !== undefined) return;
    this.texts[p.id] = t;
    this.sfx('tick');
    if (this.live.every((x) => this.texts[x.id] !== undefined)) this.startVote();
    else this.upd();
  }

  startVote() {
    if (this.phase !== 'write') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.entries = shuffle(Object.entries(this.texts)).map(([id, text]) => ({ id, text }));
    if (this.entries.length < 2) return this.revealConfess();
    this.phase = 'vote';
    this.t0 = Date.now();
    this.deadline = this.dl(VOTE_MS);
    this.timer = this.after(VOTE_MS, () => this.revealConfess());
    for (const p of this.players) {
      if (!p.bot) continue;
      this.botThink(() => {
        const ok = this.entries.map((e, k) => k).filter((k) => this.entries[k].id !== p.id);
        if (ok.length) this.onAct(p, { a: 'vote', k: pick(ok) });
      }, 2500, VOTE_MS * 0.6);
    }
    this.sfx('whoosh');
    this.upd();
  }

  onVote(p, msg) {
    const k = Number(msg.k);
    if (!Number.isInteger(k) || k < 0 || k >= this.entries.length || this.entries[k].id === p.id || this.votes[p.id] !== undefined) return;
    this.votes[p.id] = k;
    this.sfx('tick');
    if (this.live.every((x) => this.votes[x.id] !== undefined)) this.revealConfess();
    else this.upd();
  }

  revealConfess() {
    if (this.phase !== 'vote' && this.phase !== 'write') return;
    this.cancel(this.timer);
    this.cancelBots();
    const counts = this.entries.map(() => 0);
    for (const k of Object.values(this.votes)) counts[k]++;
    const top = Math.max(0, ...counts);
    const gains = {};
    this.entries.forEach((e, k) => {
      const g = counts[k] * 300 + (top > 0 && counts[k] === top ? 400 : 0);
      if (g) {
        this.addScore(e.id, g);
        gains[e.id] = g;
      }
      this.stats[e.id].funny += counts[k];
    });
    for (const id of Object.keys(this.votes)) {
      this.addScore(id, 100); // un petit bonus pour avoir voté
      gains[id] = (gains[id] ?? 0) + 100;
    }
    this.cres = {
      entries: this.entries.map((e, k) => ({ id: e.id, text: e.text, votes: counts[k] })),
      winners: top > 0 ? this.entries.filter((e, k) => counts[k] === top).map((e) => e.id) : [],
      gains,
    };
    this.phase = 'cres';
    this.t0 = Date.now();
    this.deadline = this.dl(CRES_MS);
    this.timer = this.after(CRES_MS, () => this.nextStation());
    this.sfx('win');
    this.upd();
  }

  // ------------------------------------------------------- terminus : le contrôle
  buildCtrl() {
    const qs = [];
    for (const h of shuffle(this.hist.filter((x) => Object.keys(x.ans).length >= 2))) {
      if (qs.length >= 4) break;
      const answerers = Object.keys(h.ans);
      const counts = {};
      for (const id of answerers) counts[h.ans[id]] = (counts[h.ans[id]] ?? 0) + 1;
      const uniques = answerers.filter((id) => counts[h.ans[id]] === 1);
      if (uniques.length && Math.random() < 0.55) {
        const id = pick(uniques);
        const ids = shuffle(answerers);
        qs.push({ kind: 'who', q: h.q, text: `Qui a répondu ${quote(h.o[h.ans[id]])} à la question « ${bare(h.q)} » ?`, subject: id, ids, correct: ids.indexOf(id) });
      } else {
        const id = pick(answerers);
        qs.push({ kind: 'what', q: h.q, subject: id, opts: h.o, correct: h.ans[id] });
      }
    }
    this.ctrl = qs;
    return qs.length > 0;
  }

  startCtrl() {
    this.ctrlI = -1;
    this.nextCtrl();
  }

  nextCtrl() {
    this.ctrlI++;
    if (this.ctrlI >= this.ctrl.length) return this.end();
    const c = this.ctrl[this.ctrlI];
    this.cq = { ...c, text: c.kind === 'what' ? `Qu’a répondu ${this.nameOf(c.subject)} à la question « ${bare(c.q)} » ?` : c.text };
    this.cans = {};
    this.cres2 = null;
    this.phase = 'ctrl';
    this.t0 = Date.now();
    this.deadline = this.dl(CTRL_MS);
    this.timer = this.after(CTRL_MS, () => this.revealCtrl());
    this.cancelBots();
    const n = c.kind === 'who' ? c.ids.length : c.opts.length;
    const smart = this.byLevel(0.3, 0.5, 0.7);
    for (const p of this.players) {
      if (p.bot && p.id !== c.subject) this.botThink(() => this.onAct(p, { a: 'ctrl', i: Math.random() < smart ? c.correct : rnd(n) }), 2000, CTRL_MS * 0.7);
    }
    this.sfx('ding');
    this.upd();
  }

  onCtrl(p, msg) {
    const c = this.cq;
    const n = c.kind === 'who' ? c.ids.length : c.opts.length;
    const i = Number(msg.i);
    if (p.id === c.subject || !Number.isInteger(i) || i < 0 || i >= n || this.cans[p.id]) return;
    this.cans[p.id] = { i, at: Date.now() };
    this.sfx('tick');
    if (this.live.filter((x) => x.id !== c.subject).every((x) => this.cans[x.id])) this.revealCtrl();
    else this.upd();
  }

  revealCtrl() {
    if (this.phase !== 'ctrl') return;
    this.cancel(this.timer);
    this.cancelBots();
    const c = this.cq;
    const gains = {};
    for (const [id, a] of Object.entries(this.cans)) {
      if (a.i === c.correct) {
        const frac = 1 - Math.min(1, (a.at - this.t0) / CTRL_MS);
        gains[id] = 400 + Math.round(frac * 300);
        this.addScore(id, gains[id]);
      }
    }
    this.cres2 = { gains, picks: Object.fromEntries(Object.entries(this.cans).map(([id, a]) => [id, a.i])) };
    this.phase = 'ctrlres';
    this.t0 = Date.now();
    this.deadline = this.dl(CTRL_REVEAL_MS);
    this.timer = this.after(CTRL_REVEAL_MS, () => this.nextCtrl());
    this.sfx('ding');
    this.upd();
  }

  // ------------------------------------------------------------------- fin
  end() {
    // Titres de fin de voyage : un seul par joueur, dans cet ordre de priorité.
    const titles = [
      ['😂 Comique du wagon', 'funny'],
      ['🔍 Détective', 'guessed'],
      ['📖 Livre ouvert', 'readBy'],
      ['🕵️ Mystérieux', 'mystery'],
    ];
    const notes = {};
    const taken = new Set();
    for (const [label, key] of titles) {
      const best = this.ids.filter((id) => !taken.has(id) && this.stats[id][key] > 0).sort((a, b) => this.stats[b][key] - this.stats[a][key])[0];
      if (best) {
        notes[best] = { note: label };
        taken.add(best);
      }
    }
    this.finish(this.rankByScore(notes), { title: 'Le Train des Révélations — terminus !' });
  }

  // ----------------------------------------------------------------- vues
  base() {
    return { phase: this.phase, k: this.k, total: this.sched.length, route: this.route, kinds: this.sched, t0: this.t0, deadline: this.deadline };
  }

  wagon() {
    return this.cur ? WAGONS[this.cur.w] ?? WAGONS.quai : WAGONS.quai;
  }

  board() {
    return this.rankByScore().map((r) => ({ id: r.id, score: r.score }));
  }

  tvView() {
    const v = this.base();
    switch (this.phase) {
      case 'travel':
        return { ...v, announce: this.announce, kind: this.kind };
      case 'ask':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, answered: Object.keys(this.ans) };
      case 'guess':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, guessers: this.guessers, answered: Object.keys(this.guess) };
      case 'reveal':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, guessers: this.guessers, res: this.res, board: this.board() };
      case 'write':
        return { ...v, prompt: this.prompt, done: Object.keys(this.texts) };
      case 'vote':
        return { ...v, prompt: this.prompt, entries: this.entries.map((e, k) => ({ k, text: e.text })), voted: Object.keys(this.votes) };
      case 'cres':
        return { ...v, prompt: this.prompt, cres: this.cres, board: this.board() };
      case 'ctrl':
        return { ...v, c: this.ctrlPublic(), answered: Object.keys(this.cans) };
      case 'ctrlres':
        return { ...v, c: this.ctrlPublic(), correct: this.cq.correct, picks: this.cres2.picks, gains: this.cres2.gains, board: this.board() };
      default:
        return v;
    }
  }

  ctrlPublic() {
    const c = this.cq;
    return { kind: c.kind, text: c.text, subject: c.subject, ids: c.kind === 'who' ? c.ids : null, opts: c.kind === 'what' ? c.opts : null, i: this.ctrlI, n: this.ctrl.length };
  }

  phoneView(p) {
    const v = this.base();
    switch (this.phase) {
      case 'travel':
        return { ...v, announce: this.announce, kind: this.kind };
      case 'ask':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, mine: this.ans[p.id] ?? null };
      case 'guess':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, isTarget: p.id === this.cur.target, tAns: p.id === this.cur.target ? this.ans[p.id] : null, mine: this.guess[p.id]?.i ?? null };
      case 'reveal':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, target: this.cur.target, tAns: this.res.tAns, right: this.res.right.includes(p.id), gain: this.res.gains[p.id] ?? 0, mine: this.guess[p.id]?.i ?? null, lines: this.res.lines, score: this.scores[p.id] };
      case 'write':
        return { ...v, prompt: this.prompt, mine: this.texts[p.id] ?? null };
      case 'vote':
        return { ...v, prompt: this.prompt, entries: this.entries.map((e, k) => ({ k, text: e.text, own: e.id === p.id })), mine: this.votes[p.id] ?? null };
      case 'cres':
        return { ...v, prompt: this.prompt, entries: this.cres.entries, winners: this.cres.winners, gain: this.cres.gains[p.id] ?? 0, score: this.scores[p.id] };
      case 'ctrl':
        return { ...v, c: this.ctrlPublic(), excluded: p.id === this.cq.subject, mine: this.cans[p.id]?.i ?? null };
      case 'ctrlres':
        return { ...v, c: this.ctrlPublic(), correct: this.cq.correct, excluded: p.id === this.cq.subject, mine: this.cans[p.id]?.i ?? null, gain: this.cres2.gains[p.id] ?? 0, score: this.scores[p.id] };
      default:
        return v;
    }
  }
}
