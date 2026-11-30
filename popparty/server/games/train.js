import { Game } from '../game.js';
import { shuffle, pick, rnd, cleanText } from '../util.js';
import {
  QUESTIONS, ADULT_QUESTIONS, PIC_QUESTIONS, ADULT_PIC_QUESTIONS, WHO, ADULT_WHO, CONFESS, ADULT_CONFESS, BOT_CONFESS,
  STATIONS, ANNOUNCES, WAGONS, ARCHETYPES, PORTRAITS, FINALE,
} from '../data/train.js';

const BOARD_MS = 50000;
const TRAVEL_MS = 4500;
const ASK_MS = 22000;
const GUESS_MS = 16000;
const REVEAL_MS = 10000;
const WHO_MS = 20000;
const WHORES_MS = 9000;
const WRITE_MS = 45000;
const VOTE_MS = 26000;
const CRES_MS = 9000;
const CTRL_MS = 14000;
const CTRL_REVEAL_MS = 5000;
const PDRAW_MS = 55000;
const PVOTE_MS = 28000;
const PRES_MS = 10000;
const START_JOKERS = 2;
const SELFIE_MAX = 30000; // taille maximale d'un selfie (data URL JPEG)
const PORTRAIT_MAX = 70000; // taille maximale d'un dessin sur selfie

/** Met une réponse entre guillemets français, sans doubler ceux qu'elle contient déjà. */
const quote = (s) => (String(s).trimStart().startsWith('«') ? String(s) : `« ${s} »`);
/** Question sans son point d'interrogation final (pour l'insérer dans une phrase). */
const bare = (q) => String(q).replace(/\s*[?:…]+\s*$/, '');
/** Image JPEG en « data URL » acceptable (taille et format vérifiés : ces données viennent d'un téléphone). */
const validImg = (s, max) => typeof s === 'string' && s.length > 40 && s.length <= max && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s);

/**
 * Le Train des Révélations : un voyage en train, des questions « profondes » sur les joueurs, beaucoup d'humour.
 * Fonctions : carte de personnalité et selfie, « qui est le plus susceptible de… », points au consensus, jokers ×2,
 * questions en images, finale où l'on dessine sur le selfie des autres, mode duo. Tous les textes sont originaux.
 *
 * Déroulé : embarquement → gares (chaque gare = un wagon décoré avec 2 questions) → confession au wagon-bar →
 * contrôle des billets → finale « portrait ».
 */
export default class Train extends Game {
  static meta = {
    id: 'train',
    name: 'Le Train des Révélations',
    emoji: '🚂',
    tagline: 'Un voyage en train, des confidences, beaucoup de rires.',
    desc: 'Monte à bord : choisis ta carte de personnalité, prends un selfie, puis voyage de gare en gare ! Réponds sur toi, devine les autres, vote pour le plus susceptible de… et termine par un portrait dessiné sur le selfie d’un copain. Dès 2 joueurs (mode duo), idéal à 3–6.',
    rules: [
      'Choisis ta carte de personnalité et, si tu veux, prends un selfie : ils te suivent pendant tout le voyage.',
      'À chaque gare : réponds en secret à une question sur toi, puis devine ce que le voyageur sous les projecteurs a répondu.',
      '« Qui est le plus susceptible de… » : vote pour un joueur ; plus vous êtes nombreux à choisir le même, plus vous marquez ! Un joker 🃏 double tes points (2 par partie).',
      'Au wagon-bar : une confession drôle. Au terminus : contrôle des billets, puis finale — dessine sur le selfie d’un autre joueur !',
    ],
    min: 2,
    max: 8,
    color: '#e76f51',
    duration: '10 min',
    tags: ['drole', 'reflexion'],
    bots: true,
  };

  start() {
    const adult = !!this.opts.adult;
    const nG = Math.max(2, this.rounds(3)); // nombre de gares « questions »
    const na = adult ? Math.max(1, Math.round(nG * 0.4)) : 0;
    const picks = shuffle([
      ...this.fresh('train', [...QUESTIONS, ...PIC_QUESTIONS], nG - na),
      ...(na ? this.fresh('train18', [...ADULT_QUESTIONS, ...ADULT_PIC_QUESTIONS], na) : []),
    ]);
    const whos = shuffle([...this.fresh('trainw', WHO, nG - na), ...(na ? this.fresh('trainw18', ADULT_WHO, na) : [])]);
    // Chaque gare = un wagon (décor) avec 2 questions : un pronostic « sur toi » et un « qui est le plus susceptible de… ».
    this.sched = picks.map((q, i) => ({ kind: 'gare', wagon: q.w, q, who: whos[i % whos.length], items: i % 2 ? ['who', 'pick'] : ['pick', 'who'] }));
    const nc = nG >= 5 ? 2 : 1;
    const prompts = this.fresh('trainc', adult ? [...CONFESS, ...ADULT_CONFESS] : CONFESS, nc);
    (nc === 1 ? [Math.ceil(nG / 2)] : [Math.ceil(nG / 3), Math.ceil((2 * nG) / 3) + 1]).forEach((at, i) => this.sched.splice(at, 0, { kind: 'confess', prompt: prompts[i] }));
    this.sched.push({ kind: 'ctrl' });
    if (this.players.filter((p) => !p.bot).length >= 2) this.sched.push({ kind: 'portrait' });
    this.route = shuffle(STATIONS).slice(0, this.sched.length);
    this.order = shuffle(this.players.map((p) => p.id)); // ordre des voyageurs « sous les projecteurs »
    this.qi = 0;
    this.k = -1;
    this.hist = [];
    this.jokers = Object.fromEntries(this.ids.map((id) => [id, START_JOKERS]));
    this.jk = {};
    this.card = {};
    this.selfies = {};
    this.skip = {};
    this.gtot = 0; // pronostics joués / réussis (verdict du mode duo)
    this.gok = 0;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { guessed: 0, readBy: 0, funny: 0, mystery: 0, elected: 0, match: 0, artist: 0 }]));
    this.beginBoarding();
  }

  nameOf(id) {
    return this.player(id)?.name ?? '?';
  }

  // ------------------------------------------------------------ embarquement
  beginBoarding() {
    this.phase = 'boarding';
    this.t0 = Date.now();
    this.deadline = this.dl(BOARD_MS);
    this.timer = this.after(BOARD_MS, () => this.endBoarding());
    this.cancelBots();
    for (const p of this.players) {
      if (p.bot) this.botThink(() => this.onAct(p, { a: 'card', c: pick(this.freeCards()) }), 1500, BOARD_MS * 0.5);
    }
    this.sfx('start');
    this.upd();
  }

  freeCards() {
    const taken = new Set(Object.values(this.card));
    return ARCHETYPES.filter((c) => !taken.has(c.id)).map((c) => c.id);
  }

  ready(p) {
    return !!this.card[p.id] && (!!this.selfies[p.id] || !!this.skip[p.id] || p.bot);
  }

  onBoard(p, msg) {
    if (msg.a === 'card') {
      const c = String(msg.c);
      if (!ARCHETYPES.some((x) => x.id === c) || Object.entries(this.card).some(([id, v]) => v === c && id !== p.id)) return;
      this.card[p.id] = c;
      this.sfx('tick');
    } else if (msg.a === 'selfie') {
      if (!validImg(msg.img, SELFIE_MAX)) return;
      this.selfies[p.id] = msg.img;
      this.skip[p.id] = false;
    } else if (msg.a === 'skip') {
      delete this.selfies[p.id];
      this.skip[p.id] = true;
    } else return;
    if (this.live.every((x) => this.ready(x))) this.endBoarding();
    else this.upd();
  }

  endBoarding() {
    if (this.phase !== 'boarding') return;
    this.cancel(this.timer);
    this.cancelBots();
    for (const p of this.players) {
      if (!this.card[p.id]) this.card[p.id] = pick(this.freeCards().length ? this.freeCards() : ARCHETYPES.map((c) => c.id));
    }
    this.emitTv('faces', this.selfies); // les écrans suivants affichent les selfies à la place des avatars
    this.nextStation();
  }

  // ------------------------------------------------------------------ trajet
  nextStation() {
    this.k++;
    if (this.k >= this.sched.length) return this.end();
    const st = this.sched[this.k];
    if (st.kind === 'ctrl' && !this.buildCtrl()) return this.nextStation();
    this.gare = st;
    this.kind = st.kind;
    this.phase = 'travel';
    this.t0 = Date.now();
    this.deadline = this.dl(TRAVEL_MS);
    this.announce = pick(ANNOUNCES).replace('{gare}', this.route[this.k]);
    this.cancelBots();
    this.sfx('whoosh');
    const go = { gare: () => this.startGare(), confess: () => this.startConfess(), ctrl: () => this.startCtrl(), portrait: () => this.startPortrait() }[st.kind];
    this.timer = this.after(TRAVEL_MS, go);
    this.upd();
  }

  startGare() {
    this.gi = -1;
    this.afterItem();
  }

  afterItem() {
    this.gi++;
    if (this.gi >= this.gare.items.length) return this.nextStation();
    if (this.gare.items[this.gi] === 'pick') this.startQuiz();
    else this.startWho();
  }

  // -------------------------------------------------------------- jokers
  mult(id) {
    return this.jk[id] ? 2 : 1;
  }

  /** Consomme les jokers armés pour la question qui vient d'être notée. */
  spendJokers() {
    const used = Object.keys(this.jk).filter((id) => this.jokers[id] > 0);
    for (const id of used) this.jokers[id]--;
    this.jk = {};
    return used;
  }

  onJoker(p) {
    const ok = (this.phase === 'guess' && this.guessers.includes(p.id)) || this.phase === 'who' || (this.phase === 'ctrl' && p.id !== this.cq.subject);
    if (!ok) return;
    if (this.jk[p.id]) delete this.jk[p.id];
    else if ((this.jokers[p.id] ?? 0) > 0) this.jk[p.id] = true;
    this.sfx('tick');
    this.upd();
  }

  // ---------------------------------------------- question « sur toi » + pronostic
  startQuiz() {
    const item = this.gare.q;
    let target = null;
    for (let j = 0; j < this.order.length && !target; j++) {
      const p = this.player(this.order[(this.qi + j) % this.order.length]);
      if (p?.connected) target = p;
    }
    target ??= this.players[0];
    this.qi++;
    this.cur = { w: item.w, q: item.q, o: item.o, pic: !!item.pic, target: target.id };
    this.ans = {};
    this.guess = {};
    this.guessers = [];
    this.jk = {};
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
    if (a === 'joker') return this.onJoker(p);
    if (this.phase === 'boarding') return this.onBoard(p, msg);
    if (this.phase === 'ask' && a === 'ans') return this.onAnswer(p, msg);
    if (this.phase === 'guess' && a === 'guess') return this.onGuess(p, msg);
    if (this.phase === 'who' && a === 'who') return this.onWho(p, msg);
    if (this.phase === 'write' && a === 'text') return this.onText(p, msg);
    if (this.phase === 'vote' && a === 'vote') return this.onVote(p, msg);
    if (this.phase === 'ctrl' && a === 'ctrl') return this.onCtrl(p, msg);
    if (this.phase === 'pdraw' && a === 'portrait') return this.onPortrait(p, msg);
    if (this.phase === 'pvote' && a === 'pvote') return this.onPVote(p, msg);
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
      if (!p?.bot) continue;
      this.botThink(() => {
        if (this.jokers[id] > 0 && Math.random() < 0.15) this.jk[id] = true; // les robots tentent parfois un joker
        this.onAct(p, { a: 'guess', i: Math.random() < smart ? this.ans[t] : rnd(this.cur.o.length) });
      }, 1200, GUESS_MS * 0.7);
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
      this.gtot++;
      if (g && g.i === tAns) {
        const frac = 1 - Math.min(1, (g.at - this.t0) / GUESS_MS);
        gains[id] = (600 + Math.round(frac * 400)) * this.mult(id);
        this.stats[id].guessed++;
        this.gok++;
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
    // Consensus : on marque aussi en répondant comme les autres (100 par joueur qui a choisi la même chose, 300 au plus).
    const counts = this.cur.o.map(() => 0);
    const who = this.cur.o.map(() => []);
    for (const [id, i] of Object.entries(this.ans)) {
      counts[i]++;
      who[i].push(id);
    }
    for (const [id, i] of Object.entries(this.ans)) {
      const same = counts[i] - 1;
      if (same > 0) {
        gains[id] = (gains[id] ?? 0) + Math.min(300, same * 100);
        this.stats[id].match += same;
      }
    }
    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    const jokers = this.spendJokers();
    this.hist.push({ q: this.cur.q, o: this.cur.o, ans: { ...this.ans } });
    this.res = { tAns, right, gains, counts, who, jokers, lines: this.commentary(tAns, right, counts, who) };
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(REVEAL_MS);
    this.timer = this.after(REVEAL_MS, () => this.afterItem());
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

  // ------------------------------------------- « qui est le plus susceptible de… »
  startWho() {
    this.wtext = this.gare.who;
    this.wvotes = {};
    this.jk = {};
    this.res = null;
    this.duo = this.players.length <= 2; // à deux, on peut voter pour soi-même
    this.phase = 'who';
    this.t0 = Date.now();
    this.deadline = this.dl(WHO_MS);
    this.timer = this.after(WHO_MS, () => this.revealWho());
    this.cancelBots();
    for (const p of this.players) {
      if (!p.bot) continue;
      this.botThink(() => {
        const cands = this.players.filter((x) => this.duo || x.id !== p.id);
        // les robots suivent un peu la foule : ils votent plutôt pour le joueur déjà le plus voté
        const counts = {};
        for (const t of Object.values(this.wvotes)) counts[t] = (counts[t] ?? 0) + 1;
        const fav = [...cands].sort((a, b) => (counts[b.id] ?? 0) - (counts[a.id] ?? 0) + (Math.random() - 0.5) * 1.5)[0];
        if (this.jokers[p.id] > 0 && Math.random() < 0.15) this.jk[p.id] = true;
        if (fav) this.onAct(p, { a: 'who', id: fav.id });
      }, 2500, WHO_MS * 0.6);
    }
    this.sfx('ding');
    this.upd();
  }

  onWho(p, msg) {
    const t = this.player(msg.id);
    if (!t || this.wvotes[p.id] || (t.id === p.id && !this.duo)) return;
    this.wvotes[p.id] = t.id;
    this.sfx('tick');
    if (this.live.every((x) => this.wvotes[x.id])) this.revealWho();
    else this.upd();
  }

  revealWho() {
    if (this.phase !== 'who') return;
    this.cancel(this.timer);
    this.cancelBots();
    const counts = {};
    for (const t of Object.values(this.wvotes)) counts[t] = (counts[t] ?? 0) + 1;
    const top = Math.max(0, ...Object.values(counts));
    const winners = top >= 2 || (top === 1 && Object.keys(this.wvotes).length === 1) ? Object.keys(counts).filter((id) => counts[id] === top) : [];
    const gains = {};
    // Consensus : 250 points pour chaque autre joueur qui a voté comme toi.
    for (const [vid, tid] of Object.entries(this.wvotes)) {
      const same = counts[tid] - 1;
      if (same > 0) {
        gains[vid] = 250 * same * this.mult(vid);
        this.stats[vid].match += same;
      }
    }
    for (const w of winners) {
      gains[w] = (gains[w] ?? 0) + 200;
      this.stats[w].elected++;
    }
    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    const jokers = this.spendJokers();
    this.res = { counts, winners, gains, votes: { ...this.wvotes }, jokers };
    this.phase = 'whores';
    this.t0 = Date.now();
    this.deadline = this.dl(WHORES_MS);
    this.timer = this.after(WHORES_MS, () => this.afterItem());
    this.sfx(winners.length ? 'win' : 'ding');
    this.upd();
  }

  // ---------------------------------------------------------- gare « confession »
  startConfess() {
    this.prompt = this.gare.prompt ?? pick(CONFESS);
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
    if (this.ctrlI >= this.ctrl.length) return this.nextStation();
    const c = this.ctrl[this.ctrlI];
    this.cq = { ...c, text: c.kind === 'what' ? `Qu’a répondu ${this.nameOf(c.subject)} à la question « ${bare(c.q)} » ?` : c.text };
    this.cans = {};
    this.cres2 = null;
    this.jk = {};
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
        gains[id] = (400 + Math.round(frac * 300)) * this.mult(id);
        this.addScore(id, gains[id]);
      }
    }
    const jokers = this.spendJokers();
    this.cres2 = { gains, jokers, picks: Object.fromEntries(Object.entries(this.cans).map(([id, a]) => [id, a.i])) };
    this.phase = 'ctrlres';
    this.t0 = Date.now();
    this.deadline = this.dl(CTRL_REVEAL_MS);
    this.timer = this.after(CTRL_REVEAL_MS, () => this.nextCtrl());
    this.sfx('ding');
    this.upd();
  }

  // ------------------------------------------- finale : dessiner sur le selfie d'un autre
  startPortrait() {
    // Chaque joueur dessine sur le selfie du suivant (permutation circulaire : personne ne se dessine lui-même).
    const ids = shuffle(this.players.map((p) => p.id));
    this.pairs = ids.map((id, i) => ({ artist: id, victim: ids[(i + 1) % ids.length], prompt: pick(PORTRAITS) }));
    this.pimg = {};
    this.phase = 'pdraw';
    this.t0 = Date.now();
    this.deadline = this.dl(PDRAW_MS);
    this.timer = this.after(PDRAW_MS, () => this.startPVote());
    this.cancelBots();
    this.sfx('start');
    this.upd();
  }

  onPortrait(p, msg) {
    if (this.pimg[p.id] || !validImg(msg.img, PORTRAIT_MAX) || !this.pairs.some((x) => x.artist === p.id)) return;
    this.pimg[p.id] = msg.img;
    this.sfx('tick');
    if (this.live.filter((x) => !x.bot).every((x) => this.pimg[x.id])) this.startPVote();
    else this.upd();
  }

  startPVote() {
    if (this.phase !== 'pdraw') return;
    this.cancel(this.timer);
    this.pentries = shuffle(Object.entries(this.pimg)).map(([artist, img]) => {
      const pr = this.pairs.find((x) => x.artist === artist);
      return { artist, img, victim: pr.victim, prompt: pr.prompt };
    });
    if (this.pentries.length < 2) return this.end();
    this.pvotes = {};
    this.phase = 'pvote';
    this.t0 = Date.now();
    this.deadline = this.dl(PVOTE_MS);
    this.timer = this.after(PVOTE_MS, () => this.revealPortrait());
    for (const p of this.players) {
      if (!p.bot) continue;
      this.botThink(() => {
        const ok = this.pentries.map((e, k) => k).filter((k) => this.pentries[k].artist !== p.id);
        if (ok.length) this.onAct(p, { a: 'pvote', k: pick(ok) });
      }, 2500, PVOTE_MS * 0.6);
    }
    this.sfx('whoosh');
    this.upd();
  }

  onPVote(p, msg) {
    const k = Number(msg.k);
    if (!Number.isInteger(k) || k < 0 || k >= this.pentries.length || this.pentries[k].artist === p.id || this.pvotes[p.id] !== undefined) return;
    this.pvotes[p.id] = k;
    this.sfx('tick');
    if (this.live.every((x) => this.pvotes[x.id] !== undefined)) this.revealPortrait();
    else this.upd();
  }

  revealPortrait() {
    if (this.phase !== 'pvote') return;
    this.cancel(this.timer);
    this.cancelBots();
    const counts = this.pentries.map(() => 0);
    for (const k of Object.values(this.pvotes)) counts[k]++;
    const top = Math.max(0, ...counts);
    const gains = {};
    this.pentries.forEach((e, k) => {
      const g = counts[k] * 400 + (top > 0 && counts[k] === top ? 600 : 0);
      if (g) {
        this.addScore(e.artist, g);
        gains[e.artist] = g;
      }
      this.stats[e.artist].artist += counts[k];
    });
    for (const id of Object.keys(this.pvotes)) {
      this.addScore(id, 100);
      gains[id] = (gains[id] ?? 0) + 100;
    }
    this.pres = {
      entries: this.pentries.map((e, k) => ({ artist: e.artist, img: e.img, victim: e.victim, prompt: e.prompt, votes: counts[k] })),
      winners: top > 0 ? this.pentries.filter((e, k) => counts[k] === top).map((e) => e.artist) : [],
      gains,
    };
    this.phase = 'pres';
    this.t0 = Date.now();
    this.deadline = this.dl(PRES_MS);
    this.timer = this.after(PRES_MS, () => this.end());
    this.sfx('win');
    this.upd();
  }

  // ------------------------------------------------------------------- fin
  end() {
    // Titres de fin de voyage : un seul par joueur, dans cet ordre de priorité.
    const titles = [
      ['😂 Comique du wagon', 'funny'],
      ['🎨 Artiste du wagon', 'artist'],
      ['🔍 Détective', 'guessed'],
      ['👑 Élu(e) du wagon', 'elected'],
      ['📖 Livre ouvert', 'readBy'],
      ['🤝 Âme sœur du wagon', 'match'],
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
    // Classement et rangs (égalité si même score), puis annonces de fin de voyage dans la voix du contrôleur.
    const rk = this.rankByScore();
    const ranks = rk.map((r, i) => (i > 0 && r.score === rk[i - 1].score ? null : i + 1));
    ranks.forEach((v, i) => (ranks[i] = v ?? ranks[i - 1]));
    const nameOf = (id) => this.player(id)?.name ?? '?';
    const list = (ids) => ids.map(nameOf).join(', ').replace(/, ([^,]*)$/, ' et $1');
    const winners = rk.filter((_, i) => ranks[i] === 1).map((r) => r.id);
    const L = FINALE.rankLabels;
    const phone = {};
    const ranking = rk.map((r, i) => {
      const rank = ranks[i];
      const last = i === rk.length - 1 && rk.length > 2 && rank > 1;
      const duo2 = rk.length === 2 && rank === 2;
      const label = rank === 1 ? L[1] : duo2 ? L.duo2 : rank === 2 ? L[2] : rank === 3 ? L[3] : last ? L.last : L.other;
      const key = rank === 1 ? 1 : duo2 ? 2 : rank === 2 ? 2 : rank === 3 ? 3 : last ? 'last' : 'other';
      const [h, lines] = FINALE.phone[key];
      phone[r.id] = { h, s: pick(lines) };
      return { ...r, note: [label, notes[r.id]?.note].filter(Boolean).join(' · ') };
    });
    const sub = (t, nom, noms) => t.replaceAll('{nom}', nom).replaceAll('{noms}', noms);
    let title;
    let speech;
    if (winners.length === 1) {
      title = sub(pick(FINALE.titles), nameOf(winners[0]), '');
      speech = sub(pick(FINALE.speeches), nameOf(winners[0]), '');
    } else {
      title = sub(pick(FINALE.tieTitles), '', list(winners));
      speech = sub(pick(FINALE.tieSpeeches), '', list(winners));
    }
    // Mode duo : un score de complicité commun.
    const duo = this.players.length === 2 && this.players.every((p) => !p.bot) && this.gtot > 0;
    if (duo) {
      const pct = Math.round((100 * this.gok) / this.gtot);
      title = `Terminus ! Complicité du duo : ${pct} %`;
      const tier = FINALE.duo.find(([min]) => pct >= min)[1];
      speech = `${tier} ${winners.length === 1 ? `Et le voyageur qu’on connaît le mieux : ${nameOf(winners[0])}.` : 'Et on vous connaît exactement aussi bien l’un que l’autre.'}`;
    }
    this.finish(ranking, { title, extra: { speech, lines: phone } });
  }

  // ----------------------------------------------------------------- vues
  base() {
    return { phase: this.phase, k: this.k, total: this.sched.length, route: this.route, kinds: this.sched.map((s) => s.kind), t0: this.t0, deadline: this.deadline };
  }

  wagon() {
    return WAGONS[this.gare?.wagon] ?? WAGONS.quai;
  }

  board() {
    return this.rankByScore().map((r) => ({ id: r.id, score: r.score }));
  }

  /** Infos de jokers d'un joueur (pour sa manette). */
  jokerInfo(p) {
    return { left: this.jokers[p.id] ?? 0, armed: !!this.jk[p.id] };
  }

  tvView() {
    const v = { ...this.base(), cards: this.card, arch: ARCHETYPES };
    switch (this.phase) {
      case 'boarding':
        return { ...v, ready: this.players.filter((p) => this.ready(p)).map((p) => p.id), faces: this.selfies };
      case 'travel':
        return { ...v, announce: this.announce, kind: this.kind };
      case 'ask':
        return { ...v, wagon: this.wagon(), gi: this.gi, gn: this.gare.items.length, q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, answered: Object.keys(this.ans) };
      case 'guess':
        return { ...v, wagon: this.wagon(), gi: this.gi, gn: this.gare.items.length, q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, guessers: this.guessers, answered: Object.keys(this.guess) };
      case 'reveal':
        return { ...v, wagon: this.wagon(), gi: this.gi, gn: this.gare.items.length, q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, guessers: this.guessers, res: this.res, board: this.board() };
      case 'who':
        return { ...v, wagon: this.wagon(), gi: this.gi, gn: this.gare.items.length, text: this.wtext, voted: Object.keys(this.wvotes), duo: this.duo };
      case 'whores':
        return { ...v, wagon: this.wagon(), gi: this.gi, gn: this.gare.items.length, text: this.wtext, res: this.res, board: this.board() };
      case 'write':
        return { ...v, prompt: this.prompt, done: Object.keys(this.texts) };
      case 'vote':
        return { ...v, prompt: this.prompt, entries: this.entries.map((e, k) => ({ k, text: e.text })), voted: Object.keys(this.votes) };
      case 'cres':
        return { ...v, prompt: this.prompt, cres: this.cres, board: this.board() };
      case 'ctrl':
        return { ...v, c: this.ctrlPublic(), answered: Object.keys(this.cans) };
      case 'ctrlres':
        return { ...v, c: this.ctrlPublic(), correct: this.cq.correct, picks: this.cres2.picks, gains: this.cres2.gains, jokers: this.cres2.jokers, board: this.board() };
      case 'pdraw':
        return { ...v, pairs: this.pairs.map((x) => ({ ...x, done: !!this.pimg[x.artist] })), faces: this.selfies };
      case 'pvote':
        return { ...v, entries: this.pentries.map((e, k) => ({ k, img: e.img, prompt: e.prompt, victim: e.victim })), voted: Object.keys(this.pvotes) };
      case 'pres':
        return { ...v, pres: this.pres, board: this.board() };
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
    const jk = this.jokerInfo(p);
    switch (this.phase) {
      case 'boarding': {
        const owner = Object.fromEntries(Object.entries(this.card).map(([id, c]) => [c, id]));
        return {
          ...v,
          arch: ARCHETYPES.map((c) => ({ ...c, by: owner[c.id] ?? null })),
          mine: this.card[p.id] ?? null,
          hasSelfie: !!this.selfies[p.id],
          skipped: !!this.skip[p.id],
          ready: this.ready(p),
        };
      }
      case 'travel':
        return { ...v, announce: this.announce, kind: this.kind, card: this.card[p.id] };
      case 'ask':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, mine: this.ans[p.id] ?? null };
      case 'guess':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, isTarget: p.id === this.cur.target, tAns: p.id === this.cur.target ? this.ans[p.id] : null, mine: this.guess[p.id]?.i ?? null, jk };
      case 'reveal':
        return { ...v, wagon: this.wagon(), q: this.cur.q, o: this.cur.o, pic: this.cur.pic, target: this.cur.target, tAns: this.res.tAns, right: this.res.right.includes(p.id), gain: this.res.gains[p.id] ?? 0, mine: this.guess[p.id]?.i ?? null, lines: this.res.lines, score: this.scores[p.id], jk };
      case 'who':
        return { ...v, wagon: this.wagon(), text: this.wtext, cands: this.players.filter((x) => this.duo || x.id !== p.id).map((x) => x.id), mine: this.wvotes[p.id] ?? null, jk };
      case 'whores':
        return { ...v, wagon: this.wagon(), text: this.wtext, mine: this.wvotes[p.id] ?? null, winners: this.res.winners, votes: this.res.counts[p.id] ?? 0, same: this.wvotes[p.id] ? (this.res.counts[this.wvotes[p.id]] ?? 1) - 1 : 0, gain: this.res.gains[p.id] ?? 0, score: this.scores[p.id], jk };
      case 'write':
        return { ...v, prompt: this.prompt, mine: this.texts[p.id] ?? null };
      case 'vote':
        return { ...v, prompt: this.prompt, entries: this.entries.map((e, k) => ({ k, text: e.text, own: e.id === p.id })), mine: this.votes[p.id] ?? null };
      case 'cres':
        return { ...v, prompt: this.prompt, entries: this.cres.entries, winners: this.cres.winners, gain: this.cres.gains[p.id] ?? 0, score: this.scores[p.id] };
      case 'ctrl':
        return { ...v, c: this.ctrlPublic(), excluded: p.id === this.cq.subject, mine: this.cans[p.id]?.i ?? null, jk };
      case 'ctrlres':
        return { ...v, c: this.ctrlPublic(), correct: this.cq.correct, excluded: p.id === this.cq.subject, mine: this.cans[p.id]?.i ?? null, gain: this.cres2.gains[p.id] ?? 0, score: this.scores[p.id], jk };
      case 'pdraw': {
        const mine = this.pairs.find((x) => x.artist === p.id);
        const victim = mine ? this.player(mine.victim) : null;
        return { ...v, mine: !!mine, done: !!this.pimg[p.id], prompt: mine?.prompt, victim: victim ? { id: victim.id, name: victim.name, avatar: victim.avatar, color: victim.color } : null, base: mine ? this.selfies[mine.victim] ?? null : null };
      }
      case 'pvote':
        return { ...v, entries: this.pentries.map((e, k) => ({ k, img: e.img, prompt: e.prompt, own: e.artist === p.id })), mine: this.pvotes[p.id] ?? null };
      case 'pres':
        return { ...v, pres: this.pres, gain: this.pres.gains[p.id] ?? 0, score: this.scores[p.id] };
      default:
        return v;
    }
  }
}
