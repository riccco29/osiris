import { Duel, U, best, rnd, shuffle, pick } from './_duel.js';
import { WORDS5, HANG } from '../data/words.js';
import { QUESTIONS } from '../data/quiz.js';
import { ADULT_QUESTIONS } from '../data/quiz-adult.js';

const AZERTY = ['AZERTYUIOP', 'QSDFGHJKLM', 'WXCVBN'];
const KEY_RANK = { ko: 1, near: 2, ok: 3 };

// =====================================================================================================================
// MOT-MYSTÈRE (type Wordle, en duel)
// =====================================================================================================================
const WL_TIME = 180000;

/** Évalue une proposition : 'ok' (bien placée), 'near' (présente ailleurs), 'ko'. */
const mark = (g, w) => {
  const res = Array(5).fill('ko');
  const left = {};
  for (let i = 0; i < 5; i++) {
    if (g[i] === w[i]) res[i] = 'ok';
    else left[w[i]] = (left[w[i]] ?? 0) + 1;
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === 'ok') continue;
    if (left[g[i]] > 0) {
      res[i] = 'near';
      left[g[i]]--;
    }
  }
  return res;
};

export class Wordle extends Duel {
  static meta = {
    id: 'wordle',
    name: 'Mot-Mystère',
    emoji: '🔤',
    tagline: 'Trouve le mot de 5 lettres avant l’autre !',
    desc: 'Le même mot mystère pour les deux joueurs, 6 essais chacun, en même temps. Après chaque proposition, les lettres se colorent : vert = bien placée, jaune = présente ailleurs, gris = absente. Le premier à trouver le mot gagne !',
    rules: [
      'Tape un mot de 5 lettres avec le clavier de ton téléphone, puis valide ✔.',
      'Vert : lettre bien placée · jaune : lettre dans le mot mais mal placée · gris : lettre absente.',
      'Premier à trouver le mot gagne. L’adversaire voit seulement tes couleurs, pas tes lettres. Si personne ne trouve en 3 minutes, le plus proche gagne.',
    ],
    min: 2,
    max: 2,
    color: '#43a047',
    duration: '4 min',
    tags: ['mots', 'reflexion', 'duo'],
    bots: true,
  };

  afterSetup() {
    this.turn = -1;
    this.secret = pick(WORDS5);
    this.st = [0, 1].map(() => ({ rows: [], buf: '', done: false, marks: {}, cand: WORDS5.slice() }));
    this.arm(WL_TIME, () => this.timeout());
    for (let s = 0; s < 2; s++) if (this.pl(s)?.bot) this.botLoop(s);
    this.upd();
  }

  botLoop(s) {
    this.botThink(() => {
      if (!this.active || this.st[s].done) return;
      const t = this.st[s];
      const lvl = this.botLevel;
      let w;
      if (lvl === 0 && Math.random() < 0.5) w = pick(WORDS5);
      else w = pick(t.cand.length ? t.cand : WORDS5);
      this.submit(s, w);
      this.botLoop(s);
    }, 6500, 12500);
  }

  input(s, msg) {
    if (!this.active || msg.a !== 'key') return;
    const t = this.st[s];
    if (t.done) return;
    const k = String(msg.k);
    if (k === 'DEL') t.buf = t.buf.slice(0, -1);
    else if (k === 'ENTER') {
      if (t.buf.length === 5) return this.submit(s, t.buf);
      this.sfxTo(this.pl(s), 'wrong');
    } else if (/^[A-Z]$/.test(k) && t.buf.length < 5) t.buf += k;
    this.upd();
  }

  submit(s, w) {
    const t = this.st[s];
    if (!this.active || t.done || !/^[A-Z]{5}$/.test(w)) return;
    const m = mark(w, this.secret);
    t.rows.push({ w, m });
    t.buf = '';
    for (let i = 0; i < 5; i++) if ((KEY_RANK[m[i]] ?? 0) > (KEY_RANK[t.marks[w[i]]] ?? 0)) t.marks[w[i]] = m[i];
    t.cand = t.cand.filter((c) => mark(w, c).join() === m.join());
    this.sfxTo(this.pl(s), 'flip');
    if (w === this.secret) {
      const sc = [0, 0];
      sc[s] = 1;
      return this.conclude(s, `${this.name(s)} trouve « ${this.secret} » en ${t.rows.length} essai${t.rows.length > 1 ? 's' : ''} !`, sc);
    }
    if (t.rows.length >= 6) {
      t.done = true;
      if (this.st.every((x) => x.done)) return this.timeout();
    }
    this.upd();
  }

  bestScore(t) {
    return t.rows.reduce((a, r) => Math.max(a, r.m.filter((x) => x === 'ok').length * 3 + r.m.filter((x) => x === 'near').length), 0);
  }

  timeout() {
    const [a, b] = this.st.map((t) => this.bestScore(t));
    if (a === b) return this.conclude(null, `Personne ne trouve : c’était « ${this.secret} » !`);
    const win = a > b ? 0 : 1;
    this.conclude(win, `${this.name(win)} s’est le plus rapproché ! Le mot était « ${this.secret} ».`);
  }

  bot() {}

  ui(role, side) {
    const over = this.phase === 'over';
    const out = [...this.head(role, side, { status: over ? null : role === 'phone' ? 'Trouve le mot de 5 lettres !' : 'Mot de 5 lettres : qui sera le plus rapide ?' })];
    if (role === 'tv' || over) {
      const rows = [];
      for (let r = 0; r < 6; r++) {
        const row = [];
        for (const s of [0, 1]) {
          const x = this.st[s].rows[r];
          for (let i = 0; i < 5; i++) row.push({ s: x ? x.m[i] : '', ch: over && x ? x.w[i] : '' });
          if (s === 0) row.push({ s: 'gap' });
        }
        rows.push(row);
      }
      out.push(U.tiles(rows));
      out.push(U.text(over ? `Le mot était « ${this.secret} »` : `${this.name(0)} : ${this.st[0].rows.length}/6 · ${this.name(1)} : ${this.st[1].rows.length}/6`, { size: 'sm' }));
      return out;
    }
    const t = this.st[side];
    const rows = [];
    for (let r = 0; r < 6; r++) {
      const x = t.rows[r];
      if (x) rows.push([...x.w].map((ch, i) => ({ ch, s: x.m[i] })));
      else if (r === t.rows.length && !t.done) rows.push(Array.from({ length: 5 }, (_, i) => ({ ch: t.buf[i] ?? '' })));
      else rows.push(Array.from({ length: 5 }, () => ({})));
    }
    out.push(U.tiles(rows));
    const o = this.st[1 - side];
    out.push(U.text(`${this.name(1 - side)} : ${o.rows.length}/6 essais`, { size: 'sm' }));
    out.push(U.keys({ rows: AZERTY, mark: t.marks, extra: [{ k: 'DEL', e: '⌫' }, { k: 'ENTER', e: '✔ Valider' }] }));
    return out;
  }
}

// =====================================================================================================================
// PENDU (tour par tour)
// =====================================================================================================================
const FREQ = 'EAISNRTOULDCMPVQGFBHJXYZKW';

export class Hangman extends Duel {
  static meta = {
    id: 'hangman',
    name: 'Pendu',
    emoji: '🔡',
    tagline: 'Devine le mot lettre par lettre, chacun son tour.',
    desc: 'Le Pendu, mais en duel ! Un mot mystère (avec sa catégorie) s’affiche. À tour de rôle, proposez une lettre : bonne lettre = vous rejouez, mauvaise lettre = vous perdez un cœur. Celui qui place la dernière lettre gagne la manche ; à 0 cœur, vous perdez la manche. Premier à 2 manches !',
    rules: [
      'Touche une lettre sur ton clavier à ton tour.',
      'Bonne lettre : tu rejoues. Mauvaise lettre : −1 cœur (tu en as 6) et c’est à l’autre.',
      'Celui qui trouve la dernière lettre gagne la manche. Premier à 2 manches gagnées.',
    ],
    min: 2,
    max: 2,
    color: '#8d6e63',
    duration: '4 min',
    tags: ['mots', 'reflexion', 'duo'],
    bots: true,
  };
  turnMs = 20000;

  setup() {
    this.words = shuffle(HANG).slice(0, 3);
    this.pts = [0, 0];
    this.round = 0;
    this.step = 'play';
    this.line = '';
  }

  afterSetup() {
    this.nextWord();
  }

  nextWord() {
    this.round++;
    const [cat, word] = this.words[this.round - 1];
    this.cat = cat;
    this.word = word;
    this.guessed = new Set();
    this.lives = [6, 6];
    this.step = 'play';
    this.line = '';
    this.turn = (this.round - 1) % 2;
    this.armTurn();
  }

  guess(s, ch) {
    if (!this.mine(s) || this.step !== 'play' || !/^[A-Z]$/.test(ch) || this.guessed.has(ch)) return;
    this.guessed.add(ch);
    if (this.word.includes(ch)) {
      this.sfxAll('ding');
      if ([...this.word].every((c) => this.guessed.has(c))) return this.endRound(s, `${this.name(s)} place la dernière lettre !`);
      return this.armTurn();
    }
    this.lives[s]--;
    this.sfxAll('wrong');
    if (this.lives[s] <= 0) return this.endRound(1 - s, `${this.name(s)} n’a plus de cœur !`);
    this.next();
  }

  endRound(w, why) {
    this.cancel(this.timer);
    this.cancelBots();
    this.step = 'reveal';
    this.turn = -1;
    this.pts[w]++;
    this.line = `${why} Le mot était « ${this.word} ».`;
    this.sfxAll('tada');
    if (this.pts[w] >= 2) return this.conclude(w, `${this.name(w)} gagne ${this.pts[w]} – ${this.pts[1 - w]} !`, [...this.pts], 'manches');
    this.t0 = Date.now();
    this.deadline = this.dl(3800);
    this.timer = this.after(3800, () => this.nextWord());
    this.upd();
  }

  input(s, msg) {
    if (msg.a === 'key') this.guess(s, String(msg.k));
  }

  bot(s) {
    if (!this.mine(s) || this.step !== 'play') return;
    const avail = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter((c) => !this.guessed.has(c));
    if (!avail.length) return;
    const lvl = this.botLevel;
    if (lvl === 0 && Math.random() < 0.35) return this.guess(s, pick(avail));
    let letter;
    if (lvl === 2) {
      const cands = HANG.map(([, w]) => w).filter((w) => w.length === this.word.length && [...w].every((c, i) => (this.guessed.has(this.word[i]) ? c === this.word[i] : !this.guessed.has(c))));
      const freq = {};
      for (const w of cands) for (const c of new Set(w)) if (!this.guessed.has(c)) freq[c] = (freq[c] ?? 0) + 1;
      letter = Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0];
    }
    letter ??= [...FREQ].find((c) => !this.guessed.has(c)) ?? pick(avail);
    this.guess(s, letter);
  }

  ui(role, side) {
    const over = this.phase === 'over';
    const rev = this.step === 'reveal' || over;
    const hearts = [0, 1].map((s) => `❤️${this.lives[s]}`);
    const wrong = [...this.guessed].filter((c) => !this.word.includes(c));
    const marks = {};
    for (const c of this.guessed) marks[c] = this.word.includes(c) ? 'ok' : 'ko';
    const out = [
      ...this.head(role, side, { scores: hearts, status: over ? null : rev ? this.line : role === 'phone' ? (this.turn === side ? '👉 Choisis une lettre' : `⏳ ${this.name(this.turn)} choisit…`) : `Au tour de ${this.name(this.turn)}` }),
      U.text(`${this.cat} · ${this.word.length} lettres · Manche ${this.round}/3 (${this.pts[0]} – ${this.pts[1]})`, { size: 'sm' }),
      U.tiles([[...this.word].map((c) => ({ ch: rev || this.guessed.has(c) ? c : '', s: rev && !this.guessed.has(c) ? 'ko' : this.guessed.has(c) ? 'ok' : '' }))]),
      U.text(wrong.length ? `Ratées : ${wrong.join(' ')}` : 'Aucune erreur pour l’instant', { size: 'sm' }),
    ];
    if (role === 'phone') out.push(U.keys({ rows: AZERTY, mark: marks }));
    return out;
  }
}

// =====================================================================================================================
// ANAGRAMME (course)
// =====================================================================================================================
const AN_ROUNDS = 5;
const AN_WIN = 3;
const AN_TIME = 30000;
const scramble = (w) => {
  for (let k = 0; k < 20; k++) {
    const s = shuffle([...w]).join('');
    if (s !== w) return s;
  }
  return [...w].reverse().join('');
};

export class Anagram extends Duel {
  static meta = {
    id: 'anagram',
    name: 'Anagramme',
    emoji: '🔀',
    tagline: 'Remets les lettres dans l’ordre, plus vite que l’autre !',
    desc: 'Les lettres d’un mot sont mélangées : retrouve-le avant l’autre joueur ! Une catégorie t’aide, et la première lettre apparaît au bout de 12 secondes. Premier à 3 mots !',
    rules: [
      'Un mot est mélangé sur l’écran (avec sa catégorie). Tape-le sur ton clavier et valide ✔.',
      'Le premier à trouver gagne le point. Une mauvaise réponse vide ta saisie.',
      'Premier à 3 points gagne (5 mots maximum).',
    ],
    min: 2,
    max: 2,
    color: '#ab47bc',
    duration: '3 min',
    tags: ['mots', 'reflexion', 'duo'],
    bots: true,
  };

  setup() {
    this.pool = shuffle(HANG.filter(([, w]) => w.length <= 9)).slice(0, AN_ROUNDS);
    this.pts = [0, 0];
    this.round = 0;
    this.st = [{ buf: '' }, { buf: '' }];
    this.step = 'play';
    this.hint = false;
    this.line = '';
  }

  afterSetup() {
    this.turn = -1;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    const [cat, word] = this.pool[this.round - 1];
    this.cat = cat;
    this.word = word;
    this.scr = scramble(word);
    this.step = 'play';
    this.hint = false;
    this.line = '';
    this.st.forEach((t) => (t.buf = ''));
    this.arm(AN_TIME, () => this.endRound(-1));
    this.hintT = this.after(12000, () => {
      this.hint = true;
      this.upd();
    });
    for (let s = 0; s < 2; s++) {
      if (!this.pl(s)?.bot) continue;
      const ok = Math.random() < this.byLevel(0.55, 0.8, 0.95);
      if (ok) this.botThink(() => this.step === 'play' && this.solve(s), this.byLevel(10000, 7000, 4000), this.byLevel(22000, 17000, 11000));
    }
    this.upd();
  }

  solve(s) {
    this.st[s].buf = this.word;
    this.submit(s);
  }

  input(s, msg) {
    if (this.step !== 'play' || msg.a !== 'key') return;
    const t = this.st[s];
    const k = String(msg.k);
    if (k === 'DEL') t.buf = t.buf.slice(0, -1);
    else if (k === 'ENTER') return this.submit(s);
    else if (/^[A-Z]$/.test(k) && t.buf.length < this.word.length) t.buf += k;
    this.upd();
  }

  submit(s) {
    const t = this.st[s];
    if (this.step !== 'play' || !t.buf) return;
    if (t.buf === this.word) return this.endRound(s);
    t.buf = '';
    this.sfxTo(this.pl(s), 'wrong');
    this.upd();
  }

  endRound(w) {
    this.cancel(this.timer);
    this.cancel(this.hintT);
    this.cancelBots();
    this.step = 'reveal';
    if (w >= 0) {
      this.pts[w]++;
      this.line = `${this.name(w)} trouve « ${this.word} » !`;
      this.sfxAll('tada');
    } else {
      this.line = `Temps écoulé : c’était « ${this.word} ».`;
      this.sfxAll('wrong');
    }
    if (this.pts.some((p) => p >= AN_WIN) || this.round >= AN_ROUNDS) {
      const win = this.pts[0] === this.pts[1] ? null : this.pts[0] > this.pts[1] ? 0 : 1;
      return this.conclude(win, win == null ? 'Égalité parfaite !' : `${this.name(win)} gagne ${this.pts[win]} – ${this.pts[1 - win]} !`, [...this.pts], 'mots');
    }
    this.t0 = Date.now();
    this.deadline = this.dl(3200);
    this.timer = this.after(3200, () => this.nextRound());
    this.upd();
  }

  bot() {}

  ui(role, side) {
    const over = this.phase === 'over';
    const rev = this.step === 'reveal' || over;
    const out = [
      ...this.head(role, side, { scores: this.pts, status: over ? null : rev ? this.line : `${this.cat} · ${this.word.length} lettres · Mot ${this.round}/${AN_ROUNDS}` }),
      U.tiles([[...(rev ? this.word : this.scr)].map((ch) => ({ ch, s: rev ? 'ok' : '' }))]),
    ];
    if (!rev && this.hint) out.push(U.text(`Indice : commence par « ${this.word[0]} »`, { size: 'sm' }));
    if (over) out.push(U.text(this.line, { size: 'sm' }));
    if (role === 'phone' && !rev) {
      const t = this.st[side];
      out.push(U.tiles([Array.from({ length: this.word.length }, (_, i) => ({ ch: t.buf[i] ?? '' }))]));
      out.push(U.keys({ rows: AZERTY, extra: [{ k: 'DEL', e: '⌫' }, { k: 'ENTER', e: '✔ Valider' }] }));
    }
    return out;
  }
}

// =====================================================================================================================
// DUEL DE CULTURE (questions à 4 choix)
// =====================================================================================================================
const QD_N = 7;
const QD_TIME = 14000;
const QD_COL = ['#ef476f', '#4cc9f0', '#ffb703', '#2ec4b6'];

export class QuizDuel extends Duel {
  static meta = {
    id: 'quizduel',
    name: 'Duel de culture',
    emoji: '🎓',
    tagline: 'Même questions, même temps : qui sera le plus rapide ?',
    desc: '7 questions de culture générale à 4 choix, posées aux deux joueurs en même temps. Une bonne réponse rapporte 10 points + un bonus de vitesse jusqu’à 10 points. Pas de pénalité, mais la lenteur coûte cher !',
    rules: [
      'Réponds avant l’adversaire : 10 points + jusqu’à 10 points de bonus selon ta vitesse.',
      'Pas de pénalité pour une mauvaise réponse.',
      'Après 7 questions, le plus haut score gagne.',
    ],
    min: 2,
    max: 2,
    color: '#1e88e5',
    duration: '3 min',
    tags: ['quiz', 'reflexion', 'duo'],
    bots: true,
  };

  setup() {
    const n = QD_N;
    if (this.opts?.adult) {
      const na = Math.min(ADULT_QUESTIONS.length, 3);
      this.qs = shuffle([...this.fresh('quiz18', ADULT_QUESTIONS, na), ...this.fresh('quizduel', QUESTIONS, n - na)]);
    } else this.qs = this.fresh('quizduel', QUESTIONS, n);
    this.i = -1;
    this.pts = [0, 0];
    this.gain = [0, 0];
    this.step = 'q';
  }

  afterSetup() {
    this.turn = -1;
    this.nextQ();
  }

  nextQ() {
    this.i++;
    if (this.i >= this.qs.length) return this.wrapUp();
    const [cat, text, ...opts] = this.qs[this.i];
    const order = shuffle([0, 1, 2, 3]);
    this.q = { cat, text, opts: order.map((k) => opts[k]), correct: order.indexOf(0) };
    this.ans = [null, null];
    this.gain = [0, 0];
    this.step = 'q';
    this.arm(QD_TIME, () => this.reveal());
    for (let s = 0; s < 2; s++) {
      if (!this.pl(s)?.bot) continue;
      this.botThink(() => this.answer(s, Math.random() < this.byLevel(0.4, 0.62, 0.88) ? this.q.correct : rnd(4)), 2000, 9500);
    }
    this.upd();
  }

  answer(s, k) {
    if (this.step !== 'q' || this.ans[s] || !Number.isInteger(k) || k < 0 || k > 3) return;
    this.ans[s] = { k, t: Date.now() - this.t0 };
    this.sfxTo(this.pl(s), 'click');
    if (this.ans.every(Boolean)) this.reveal();
    else this.upd();
  }

  input(s, msg) {
    if (msg.a === 'btn') this.answer(s, Number(msg.k));
  }

  reveal() {
    this.cancel(this.timer);
    this.cancelBots();
    this.step = 'reveal';
    for (let s = 0; s < 2; s++) {
      const a = this.ans[s];
      if (a && a.k === this.q.correct) {
        const speed = Math.max(0, 1 - a.t / (QD_TIME * 0.9));
        this.gain[s] = 10 + Math.round(10 * speed);
        this.pts[s] += this.gain[s];
        this.sfxTo(this.pl(s), 'ding');
      } else this.sfxTo(this.pl(s), 'wrong');
    }
    this.t0 = Date.now();
    this.deadline = this.dl(4200);
    this.timer = this.after(4200, () => this.nextQ());
    this.upd();
  }

  wrapUp() {
    const [a, b] = this.pts;
    const win = a === b ? null : a > b ? 0 : 1;
    this.conclude(win, win == null ? `Égalité ${a} – ${b} !` : `${this.name(win)} gagne ${this.pts[win]} – ${this.pts[1 - win]} !`, [a, b], 'pts');
  }

  bot() {}

  ui(role, side) {
    const over = this.phase === 'over';
    const rev = this.step === 'reveal';
    if (over) return [...this.head(role, side, { scores: this.pts }), U.text(`Score final : ${this.name(0)} ${this.pts[0]} – ${this.pts[1]} ${this.name(1)}`, { size: 'md' })];
    const q = this.q;
    const mine = this.ans[side];
    const status = rev ? this.gain.map((g, s) => `${this.name(s)} ${g ? `+${g}` : '0'}`).join(' · ') : role === 'phone' ? (mine ? '✔ Réponse envoyée…' : 'Réponds vite !') : `${this.ans.filter(Boolean).length}/2 ont répondu`;
    const out = [...this.head(role, side, { scores: this.pts, status }), U.text(`${q.cat} · ${this.i + 1}/${QD_N}`, { size: 'sm' }), U.text(q.text, { size: 'lg' })];
    out.push(
      U.buttons(
        q.opts.map((o, i) => ({
          k: i,
          e: 'ABCD'[i],
          t: o,
          c: QD_COL[i],
          sel: rev ? i === q.correct : mine?.k === i,
          off: rev ? i !== q.correct : role === 'phone' && !!mine,
        })),
        { cols: role === 'phone' ? 1 : 2 },
      ),
    );
    return out;
  }
}

// =====================================================================================================================
// VRAI OU FAUX (rafale)
// =====================================================================================================================
const TF_N = 12;
const TF_TIME = 8000;

export class TrueFalse extends Duel {
  static meta = {
    id: 'truefalse',
    name: 'Vrai ou Faux',
    emoji: '✅',
    tagline: 'Vrai ou faux ? Tranche plus vite que l’autre !',
    desc: 'Une affirmation s’affiche, avec une réponse proposée : est-ce la bonne ? Vrai ou Faux, à toi de trancher ! Le plus rapide à avoir juste marque 2 points, l’autre bonne réponse 1 point, et une erreur coûte 1 point. 12 affirmations en rafale.',
    rules: [
      'Une question + une réponse proposée : touche ✅ Vrai si c’est la bonne réponse, ❌ Faux sinon.',
      'Premier à répondre juste : +2 · bonne réponse suivante : +1 · erreur : −1.',
      'Après 12 affirmations, le plus haut score gagne.',
    ],
    min: 2,
    max: 2,
    color: '#26c6da',
    duration: '3 min',
    tags: ['quiz', 'reflexion', 'duo'],
    bots: true,
  };

  setup() {
    this.qs = this.fresh('truefalse', QUESTIONS, TF_N);
    this.i = -1;
    this.pts = [0, 0];
    this.gain = [0, 0];
    this.step = 'q';
  }

  afterSetup() {
    this.turn = -1;
    this.nextQ();
  }

  nextQ() {
    this.i++;
    if (this.i >= this.qs.length) return this.wrapUp();
    const [cat, text, good, ...bad] = this.qs[this.i];
    const truth = Math.random() < 0.5;
    this.q = { cat, text, shown: truth ? good : pick(bad), truth, good };
    this.ans = [null, null];
    this.gain = [0, 0];
    this.step = 'q';
    this.arm(TF_TIME, () => this.reveal());
    for (let s = 0; s < 2; s++) {
      if (!this.pl(s)?.bot) continue;
      const right = Math.random() < this.byLevel(0.58, 0.74, 0.92);
      this.botThink(() => this.answer(s, right ? this.q.truth : !this.q.truth), 1300, 5200);
    }
    this.upd();
  }

  answer(s, v) {
    if (this.step !== 'q' || this.ans[s] || typeof v !== 'boolean') return;
    this.ans[s] = { v, t: Date.now() };
    this.sfxTo(this.pl(s), 'click');
    if (this.ans.every(Boolean)) this.reveal();
    else this.upd();
  }

  input(s, msg) {
    if (msg.a === 'btn') this.answer(s, msg.k === 'true');
  }

  reveal() {
    this.cancel(this.timer);
    this.cancelBots();
    this.step = 'reveal';
    const rightOnes = [0, 1].filter((s) => this.ans[s] && this.ans[s].v === this.q.truth).sort((a, b) => this.ans[a].t - this.ans[b].t);
    rightOnes.forEach((s, k) => (this.gain[s] = k === 0 ? 2 : 1));
    for (let s = 0; s < 2; s++) {
      if (this.ans[s] && this.ans[s].v !== this.q.truth) this.gain[s] = -1;
      this.pts[s] += this.gain[s];
      this.sfxTo(this.pl(s), this.gain[s] > 0 ? 'ding' : this.gain[s] < 0 ? 'wrong' : 'click');
    }
    this.t0 = Date.now();
    this.deadline = this.dl(2800);
    this.timer = this.after(2800, () => this.nextQ());
    this.upd();
  }

  wrapUp() {
    const [a, b] = this.pts;
    const win = a === b ? null : a > b ? 0 : 1;
    this.conclude(win, win == null ? `Égalité ${a} – ${b} !` : `${this.name(win)} gagne ${this.pts[win]} – ${this.pts[1 - win]} !`, [Math.max(0, a), Math.max(0, b)], 'pts');
  }

  bot() {}

  ui(role, side) {
    const over = this.phase === 'over';
    if (over) return [...this.head(role, side, { scores: this.pts }), U.text(`Score final : ${this.name(0)} ${this.pts[0]} – ${this.pts[1]} ${this.name(1)}`, { size: 'md' })];
    const rev = this.step === 'reveal';
    const q = this.q;
    const mine = this.ans[side];
    const status = rev ? `${q.truth ? '✅ Vrai' : `❌ Faux — la bonne réponse : ${q.good}`}  ·  ${this.gain.map((g, s) => `${this.name(s)} ${g > 0 ? `+${g}` : g}`).join(' · ')}` : role === 'phone' ? (mine ? '✔ Réponse envoyée…' : 'Vrai ou faux ?') : `${this.ans.filter(Boolean).length}/2 ont répondu`;
    const out = [
      ...this.head(role, side, { scores: this.pts, status }),
      U.text(`${q.cat} · ${this.i + 1}/${TF_N}`, { size: 'sm' }),
      U.text(q.text, { size: 'lg' }),
      U.text(`👉 ${q.shown}`, { size: 'xl', c: '#ffd166' }),
    ];
    out.push(
      U.buttons(
        [
          { k: 'true', e: '✅', t: 'Vrai', c: '#2ec4b6', sel: rev ? q.truth : mine?.v === true, off: rev ? !q.truth : role === 'phone' && !!mine },
          { k: 'false', e: '❌', t: 'Faux', c: '#ef476f', sel: rev ? !q.truth : mine?.v === false, off: rev ? q.truth : role === 'phone' && !!mine },
        ],
        { cols: 2 },
      ),
    );
    return out;
  }
}

export { best };
