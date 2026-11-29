import { Game } from '../game.js';
import { sample, pick, norm, cleanText, rndRange } from '../util.js';
import { BAC_CATS, BAC_LETTERS } from '../data/bac.js';
import { BAC_WORDS } from '../data/bacbot.js';

const WRITE = 75000;
const GRACE = 10000; // temps restant une fois qu'un joueur a terminé
const REVIEW = 40000;
const RESULT = 14000;

export default class Bac extends Game {
  static meta = {
    id: 'bac',
    name: 'Petit Bac',
    emoji: '✏️',
    tagline: 'Une lettre, des catégories, un vocabulaire à tester.',
    desc: 'Une lettre est tirée au sort. Trouve un mot commençant par cette lettre pour chaque catégorie, plus vite que les autres. Les réponses identiques rapportent moins, et les joueurs valident les réponses des autres.',
    rules: [
      'Une lettre et 5 catégories s’affichent : écris un mot par catégorie.',
      'Le premier qui clique « Terminé » lance un compte à rebours de 10 secondes.',
      'Réponse unique = 10 pts, partagée = 5 pts, seul à répondre = 20 pts. Les joueurs peuvent refuser les réponses bidon !',
    ],
    min: 2,
    max: 12,
    color: '#80ed99',
    duration: '8 min',
    bots: true,
  };

  start() {
    this.R = this.rounds(3);
    this.round = 0;
    this.letters = this.fresh('bacl', BAC_LETTERS, this.R);
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.round > this.R) return this.finish(this.rankByScore(), { title: 'Petit Bac — résultats' });
    this.letter = this.letters[this.round - 1] ?? pick(BAC_LETTERS);
    this.cats = this.fresh('bacc', BAC_CATS, 5);
    this.answers = Object.fromEntries(this.ids.map((id) => [id, ['', '', '', '', '']]));
    this.finished = new Set();
    this.rej = {}; // id du relecteur → Set("catIdx:pid")
    this.reviewDone = new Set();
    this.phase = 'write';
    this.t0 = Date.now();
    this.deadline = this.t0 + WRITE;
    this.graceStarted = false;
    this.timer = this.after(WRITE, () => this.toReview());
    this.sfx('start');
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botWrite(p);
    this.upd();
  }

  /** Robot : remplit les catégories où il connaît un mot commençant par la lettre, puis valide. */
  botWrite(p) {
    const L = this.letter.toLowerCase();
    let last = 3000;
    this.cats.forEach((cat, i) => {
      const words = (BAC_WORDS[cat] ?? []).filter((w) => norm(w)[0] === L);
      if (!words.length || Math.random() > this.byLevel(0.5, 0.78, 0.95)) return;
      const at = rndRange(6000, 38000);
      last = Math.max(last, at);
      this.botThink(() => this.onAct(p, { a: 'ans', i, v: pick(words) }), at, at + 200);
    });
    this.botThink(() => this.onAct(p, { a: 'done' }), Math.min(52000, last + 2500), Math.min(52000, last + 5000));
  }

  onAct(p, msg) {
    if (this.phase === 'write') {
      if (msg.a === 'ans') {
        const i = Number(msg.i);
        if (i >= 0 && i < 5) {
          this.answers[p.id][i] = cleanText(msg.v, 40);
          this.upd();
        }
      } else if (msg.a === 'done') {
        this.finished.add(p.id);
        if (this.live.every((x) => this.finished.has(x.id))) return this.toReview();
        if (!this.graceStarted) {
          this.graceStarted = true;
          this.cancel(this.timer);
          this.t0 = Date.now();
          this.deadline = this.t0 + GRACE;
          this.timer = this.after(GRACE, () => this.toReview());
          this.sfx('buzz');
        }
        this.upd();
      }
    } else if (this.phase === 'review') {
      if (msg.a === 'rej') {
        const key = `${Number(msg.c)}:${msg.pid}`;
        if (!this.answers[msg.pid] || p.id === msg.pid) return;
        const set = (this.rej[p.id] ??= new Set());
        if (set.has(key)) set.delete(key);
        else set.add(key);
        this.upd();
      } else if (msg.a === 'revdone') {
        this.reviewDone.add(p.id);
        if (this.live.every((x) => this.reviewDone.has(x.id))) this.toResults();
        else this.upd();
      }
    }
  }

  toReview() {
    if (this.phase !== 'write') return;
    this.cancel(this.timer);
    this.phase = 'review';
    this.t0 = Date.now();
    this.deadline = this.t0 + REVIEW;
    this.timer = this.after(REVIEW, () => this.toResults());
    this.sfx('whoosh');
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botThink(() => this.onAct(p, { a: 'revdone' }), 4000, 14000);
    this.upd();
  }

  validStart(text) {
    const n = norm(text);
    return n.length > 0 && n[0] === this.letter.toLowerCase();
  }

  toResults() {
    if (this.phase !== 'review') return;
    this.cancel(this.timer);
    this.cancelBots();
    const nVoters = this.players.length - 1;
    const table = this.cats.map((_, c) => {
      const cells = {};
      for (const p of this.players) {
        const text = this.answers[p.id][c];
        let status = 'empty';
        if (text) {
          if (!this.validStart(text)) status = 'badletter';
          else {
            let rej = 0;
            for (const [rid, set] of Object.entries(this.rej)) if (rid !== p.id && set.has(`${c}:${p.id}`)) rej++;
            status = nVoters > 0 && rej > nVoters / 2 ? 'rejected' : 'ok';
          }
        }
        cells[p.id] = { text, status };
      }
      // doublons parmi les réponses valides
      const valid = Object.entries(cells).filter(([, x]) => x.status === 'ok');
      for (const [id, x] of valid) {
        const same = valid.filter(([, y]) => norm(y.text) === norm(x.text)).length;
        x.pts = valid.length === 1 && this.players.length >= 3 ? 20 : same > 1 ? 5 : 10;
        x.dup = same > 1;
        this.addScore(id, x.pts);
      }
      return cells;
    });
    this.table = table;
    this.roundGain = Object.fromEntries(this.ids.map((id) => [id, table.reduce((a, cells) => a + (cells[id].pts ?? 0), 0)]));
    this.phase = 'results';
    this.t0 = Date.now();
    this.deadline = this.dl(RESULT);
    this.after(RESULT, () => this.nextRound());
    this.sfx('ding');
    this.upd();
  }

  tvView() {
    const v = { phase: this.phase, round: this.round, R: this.R, letter: this.letter, cats: this.cats, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') {
      v.filled = Object.fromEntries(this.ids.map((id) => [id, this.answers[id].filter(Boolean).length]));
      v.finished = [...this.finished];
      v.grace = this.graceStarted;
    } else if (this.phase === 'review') {
      v.ids = this.ids;
      v.table = this.cats.map((_, c) => Object.fromEntries(this.ids.map((id) => [id, this.answers[id][c]])));
      v.done = [...this.reviewDone];
    } else if (this.phase === 'results') {
      v.ids = this.ids;
      v.table = this.table;
      v.gain = this.roundGain;
      v.board = this.rankByScore();
    }
    return v;
  }

  phoneView(p) {
    const v = { phase: this.phase, round: this.round, R: this.R, letter: this.letter, cats: this.cats, t0: this.t0, deadline: this.deadline };
    if (this.phase === 'write') {
      v.done = this.finished.has(p.id);
      v.grace = this.graceStarted;
    } else if (this.phase === 'review') {
      v.table = this.cats.map((_, c) =>
        this.players
          .filter((o) => o.id !== p.id)
          .map((o) => ({ pid: o.id, text: this.answers[o.id][c], bad: !!this.answers[o.id][c] && !this.validStart(this.answers[o.id][c]) })),
      );
      v.rej = [...(this.rej[p.id] ?? [])];
      v.done = this.reviewDone.has(p.id);
    } else if (this.phase === 'results') {
      v.gain = this.roundGain[p.id];
      v.score = this.scores[p.id];
      v.mine = this.table.map((cells) => cells[p.id]);
    }
    return v;
  }
}
