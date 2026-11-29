import { Game } from '../game.js';
import { shuffle, rnd, pick, sample } from '../util.js';

const REVEAL = 3800;
const COLORS = [
  ['ROUGE', '#ff4d6d'],
  ['BLEU', '#4cc9f0'],
  ['VERT', '#2ec4b6'],
  ['JAUNE', '#ffd166'],
  ['VIOLET', '#b388ff'],
  ['ORANGE', '#ff9f1c'],
];
const EMOJIS = ['🍎', '⭐', '🐸', '🎈', '🚗', '🍕', '👻', '🎲'];

/** Fabrique 3 mauvaises réponses distinctes autour de la bonne valeur numérique. */
function numOpts(correct, spread = 4, min = -Infinity) {
  const set = new Set([correct]);
  let guard = 0;
  while (set.size < 4 && guard++ < 100) {
    const d = (rnd(spread) + 1) * (rnd(2) ? 1 : -1);
    const v = correct + d;
    if (v >= min) set.add(v);
  }
  let k = 1;
  while (set.size < 4) set.add(correct + k++);
  return shuffle([...set]);
}

const MAKERS = {
  math(level) {
    const ops = ['+', '-', '×'];
    const op = pick(level < 4 ? ops.slice(0, 2) : ops);
    let a;
    let b;
    let res;
    if (op === '+') { a = 10 + rnd(20 + level * 8); b = 10 + rnd(20 + level * 8); res = a + b; }
    else if (op === '-') { a = 30 + rnd(60 + level * 6); b = 10 + rnd(a - 10); res = a - b; }
    else { a = 3 + rnd(8 + Math.floor(level / 2)); b = 3 + rnd(9); res = a * b; }
    const opts = numOpts(res, op === '×' ? 8 : 6, 0).map(String);
    return { kind: 'math', text: `${a} ${op} ${b} = ?`, opts, correct: opts.indexOf(String(res)), time: 9000 + level * 200, tvBig: true };
  },
  stroop() {
    const [word, , ] = pick(COLORS);
    const ink = pick(COLORS.filter((c) => c[0] !== word));
    const names = sample(COLORS.filter((c) => c[0] !== ink[0]).map((c) => c[0]), 3).concat(ink[0]);
    const opts = shuffle(names);
    return { kind: 'stroop', text: 'Quelle est la COULEUR de l’encre ?', vis: { word, color: ink[1] }, opts, correct: opts.indexOf(ink[0]), time: 8000, phoneHide: true };
  },
  count() {
    const target = pick(EMOJIS);
    const others = EMOJIS.filter((e) => e !== target);
    const n = 3 + rnd(9);
    const items = [];
    for (let i = 0; i < n; i++) items.push({ e: target, x: 4 + rnd(88), y: 4 + rnd(80) });
    for (let i = 0; i < 8 + rnd(10); i++) items.push({ e: pick(others), x: 4 + rnd(88), y: 4 + rnd(80) });
    const opts = numOpts(n, 3, 0).map(String);
    return { kind: 'count', text: `Combien de ${target} ?`, vis: { items: shuffle(items) }, opts, correct: opts.indexOf(String(n)), time: 11000, phoneHide: true };
  },
  seq(level) {
    let seq;
    let next;
    const t = rnd(3);
    if (t === 0) {
      const a = 1 + rnd(9);
      const d = 2 + rnd(6 + level);
      seq = [0, 1, 2, 3].map((i) => a + d * i);
      next = a + d * 4;
    } else if (t === 1) {
      const a = 1 + rnd(3);
      const r = 2 + rnd(2);
      seq = [0, 1, 2, 3].map((i) => a * r ** i);
      next = a * r ** 4;
    } else {
      const a = 1 + rnd(5);
      const d = 1 + rnd(4);
      seq = [0, 1, 2, 3].map((i) => a + i * (i + 1) * d);
      next = a + 4 * 5 * d;
    }
    const opts = numOpts(next, 6, 0).map(String);
    return { kind: 'seq', text: `${seq.join(' , ')} , ?`, opts, correct: opts.indexOf(String(next)), time: 12000, tvBig: true };
  },
  biggest() {
    const forms = [
      () => { const d = 1 + rnd(9); const n = 2 + rnd(d); const m = Math.min(n, d - 1) || 1; return [`${m}/${d}`, m / d]; },
      () => { const v = 10 + rnd(90); return [`${v} %`, v / 100]; },
      () => { const v = (1 + rnd(99)) / 100; return [String(v).replace('.', ','), v]; },
    ];
    const pool = [];
    const seen = new Set();
    while (pool.length < 4) {
      const [label, val] = pick(forms)();
      const key = val.toFixed(3);
      if (seen.has(key)) continue;
      seen.add(key);
      pool.push({ label, val });
    }
    const max = Math.max(...pool.map((x) => x.val));
    const opts = pool.map((x) => x.label);
    return { kind: 'big', text: 'Quelle valeur est la PLUS GRANDE ?', opts, correct: pool.findIndex((x) => x.val === max), time: 11000 };
  },
};

export default class Brain extends Game {
  static meta = {
    id: 'brain',
    name: 'Cerveau Turbo',
    emoji: '⚡',
    tagline: 'Calcul, couleurs, comptage : fais chauffer ton cerveau.',
    desc: 'Une rafale de défis éclairs : calcul mental, effet Stroop, comptage, suites logiques, comparaison de nombres. Le plus rapide et le plus juste gagne — attention, une erreur coûte des points.',
    rules: [
      'Défis éclairs sur la TV : calcul, couleurs, comptage, suites…',
      'Réponds vite avec ton téléphone : jusqu’à 1000 pts pour une bonne réponse rapide.',
      'Attention : une mauvaise réponse te fait perdre 150 pts !',
    ],
    min: 1,
    max: 12,
    color: '#ff9f1c',
    duration: '5 min',
    bots: true,
  };

  start() {
    this.n = this.rounds(12);
    this.i = -1;
    this.next();
  }

  next() {
    this.i++;
    if (this.i >= this.n) return this.finish(this.rankByScore(), { title: 'Cerveau Turbo — résultats' });
    const level = Math.floor((this.i / this.n) * 8);
    const kinds = ['math', 'stroop', 'count', 'seq', 'big', 'math'];
    // Évite de répéter deux fois de suite le même type.
    let kind;
    do kind = pick(kinds);
    while (kind === this.lastKind);
    this.lastKind = kind;
    this.q = MAKERS[kind === 'big' ? 'biggest' : kind](level);
    this.answers = {};
    this.gains = {};
    this.phase = 'q';
    this.t0 = Date.now();
    this.deadline = this.t0 + this.q.time;
    this.timer = this.after(this.q.time, () => this.reveal());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { a: Math.random() < this.byLevel(0.5, 0.7, 0.93) ? this.q.correct : rnd(4) }), 1800, this.q.time * 0.8);
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase !== 'q' || this.answers[p.id]) return;
    const a = Number(msg.a);
    if (!Number.isInteger(a) || a < 0 || a > 3) return;
    this.answers[p.id] = { a, t: Date.now() };
    this.sfx('tick');
    if (this.live.every((x) => this.answers[x.id])) this.reveal();
    else this.upd();
  }

  reveal() {
    if (this.phase !== 'q') return;
    this.cancel(this.timer);
    this.cancelBots();
    for (const p of this.players) {
      const ans = this.answers[p.id];
      let gain = 0;
      if (ans) {
        if (ans.a === this.q.correct) {
          const frac = 1 - Math.min(1, (ans.t - this.t0) / this.q.time);
          gain = 300 + Math.round(700 * frac);
        } else gain = -150;
      }
      this.gains[p.id] = gain;
      this.scores[p.id] = Math.max(0, this.scores[p.id] + gain);
    }
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.next());
    this.sfx('ding');
    this.upd();
  }

  tvView() {
    const q = this.q;
    const v = {
      phase: this.phase,
      i: this.i,
      n: this.n,
      kind: q.kind,
      text: q.text,
      vis: q.vis,
      opts: q.opts,
      big: !!q.tvBig,
      t0: this.t0,
      deadline: this.deadline,
      answered: this.players.filter((p) => this.answers[p.id]).map((p) => p.id),
    };
    if (this.phase === 'reveal') {
      v.correct = q.correct;
      v.gains = this.gains;
      v.board = this.rankByScore();
      v.who = this.players.map((p) => [p.id, this.answers[p.id]?.a ?? -1]);
    }
    return v;
  }

  phoneView(p) {
    const q = this.q;
    const ans = this.answers[p.id];
    const v = { phase: this.phase, i: this.i, n: this.n, text: q.phoneHide ? 'Regarde la TV 👀' : q.text, opts: q.opts, big: !!q.tvBig, chosen: ans ? ans.a : -1, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'reveal') {
      v.correct = q.correct;
      v.gain = this.gains[p.id];
      v.score = this.scores[p.id];
    }
    return v;
  }
}
