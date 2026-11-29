import { Game } from '../game.js';
import { sample, shuffle, norm, levenshtein, cleanText, pick } from '../util.js';
import { DRAW_WORDS } from '../data/draw.js';

const PICK = 12000;
const DRAW = 85000;
const REVEAL = 6500;
const MAX_STROKES = 400;
const MAX_PTS = 6000;

export default class Draw extends Game {
  static meta = {
    id: 'draw',
    name: 'Dessine & Devine',
    emoji: '🎨',
    tagline: 'Un dessine sur son téléphone, les autres devinent sur la TV.',
    desc: 'À tour de rôle, un joueur reçoit un mot secret et le dessine avec son doigt : le dessin apparaît en direct sur la TV. Les autres tapent leurs propositions. Plus tu devines vite, plus tu gagnes de points !',
    rules: [
      'À ton tour, choisis un mot et dessine-le avec ton doigt (sans écrire de lettres !).',
      'Les autres tapent leurs réponses sur leur téléphone : le plus rapide gagne le plus.',
      'Le dessinateur marque aussi des points pour chaque joueur qui trouve.',
    ],
    min: 2,
    max: 12,
    color: '#ff6b35',
    duration: '10 min',
    bots: true,
  };

  start() {
    // Les robots devinent mais ne dessinent pas : seuls les humains passent au crayon (plus de tours si peu d'humains).
    const humans = this.players.filter((p) => !p.bot);
    const draws = humans.length ? humans : this.players;
    const turns = Math.max(1, Math.round((draws.length === 1 ? 3 : draws.length === 2 ? 2 : 1) * this.factor));
    this.order = [];
    for (let k = 0; k < turns; k++) this.order.push(...shuffle(draws));
    this.turn = -1;
    this.words = sample(DRAW_WORDS, this.order.length * 3);
    this.nextTurn();
  }

  nextTurn() {
    this.turn++;
    if (this.turn >= this.order.length) return this.finish(this.rankByScore(), { title: 'Dessine & Devine — résultats' });
    this.drawer = this.order[this.turn];
    this.choices = this.words.slice(this.turn * 3, this.turn * 3 + 3);
    this.word = null;
    this.strokes = [];
    this.strokeIdx = {};
    this.found = {}; // id → gain
    this.feed = [];
    this.guessed = {}; // id → dernier statut privé
    this.phase = 'pick';
    this.t0 = Date.now();
    this.deadline = this.t0 + PICK;
    this.timer = this.after(PICK, () => this.begin(pick(this.choices)));
    this.emitTv('redraw', { strokes: [] });
    this.sfx('whoosh');
    this.upd();
  }

  begin(word) {
    if (this.phase !== 'pick') return;
    this.cancel(this.timer);
    this.word = word;
    this.nword = norm(word);
    this.revealed = new Set();
    this.phase = 'draw';
    this.t0 = Date.now();
    this.deadline = this.t0 + DRAW;
    this.timer = this.after(DRAW, () => this.reveal());
    // Indices de lettres révélées au fil du temps.
    const letters = [...word].map((c, i) => (/[\p{L}\p{N}]/u.test(c) ? i : -1)).filter((i) => i >= 0);
    this.hintOrder = shuffle(letters);
    if (letters.length >= 4) this.after(DRAW * 0.45, () => this.hint());
    if (letters.length >= 7) this.after(DRAW * 0.7, () => this.hint());
    this.sfx('start');
    this.cancelBots();
    for (const p of this.guessers()) {
      if (!p.bot) continue;
      if (Math.random() < this.byLevel(0.35, 0.55, 0.8)) this.botThink(() => this.onGuess(p, this.word), DRAW * 0.3, DRAW * 0.92);
      else this.botThink(() => this.onGuess(p, pick(DRAW_WORDS)), DRAW * 0.2, DRAW * 0.8);
    }
    this.upd();
  }

  hint() {
    if (this.phase !== 'draw') return;
    const i = this.hintOrder.pop();
    if (i !== undefined) this.revealed.add(i);
    this.upd();
  }

  mask() {
    return [...this.word].map((c, i) => (/[\p{L}\p{N}]/u.test(c) ? (this.revealed.has(i) || this.phase === 'reveal' ? c : '_') : c)).join('');
  }

  guessers() {
    return this.players.filter((p) => p.id !== this.drawer.id);
  }

  onAct(p, msg) {
    if (this.phase === 'pick' && p.id === this.drawer.id && msg.a === 'pick') {
      const w = this.choices[Number(msg.k)];
      if (w) this.begin(w);
      return;
    }
    if (this.phase !== 'draw') return;
    if (p.id === this.drawer.id) return this.onDrawerAct(msg);
    if (msg.a === 'guess') this.onGuess(p, cleanText(msg.text, 40));
  }

  onDrawerAct(msg) {
    if (msg.a === 's') {
      const id = String(msg.id ?? '').slice(0, 12);
      if (!id || !Array.isArray(msg.pts)) return;
      let i = this.strokeIdx[id];
      if (i === undefined) {
        if (this.strokes.length >= MAX_STROKES) return;
        i = this.strokes.length;
        this.strokeIdx[id] = i;
        this.strokes.push({ c: String(msg.c).slice(0, 9), w: Math.min(60, Math.max(2, Number(msg.w) || 6)), pts: [] });
      }
      const st = this.strokes[i];
      const pts = msg.pts
        .slice(0, 80)
        .map((q) => [Math.round(Math.min(1, Math.max(0, Number(q[0]) || 0)) * 1000) / 1000, Math.round(Math.min(1, Math.max(0, Number(q[1]) || 0)) * 1000) / 1000]);
      if (st.pts.length + pts.length > MAX_PTS) return;
      st.pts.push(...pts);
      this.emitTv('s', { i, c: st.c, w: st.w, pts });
    } else if (msg.a === 'undo') {
      this.strokes.pop();
      this.strokeIdx = {};
      this.emitTv('redraw', { strokes: this.strokes });
    } else if (msg.a === 'clear') {
      this.strokes = [];
      this.strokeIdx = {};
      this.emitTv('redraw', { strokes: [] });
    }
  }

  onGuess(p, text) {
    if (!text || this.found[p.id] !== undefined) return;
    const n = norm(text);
    if (!n) return;
    const push = (kind, t) => {
      this.feed.push({ id: p.id, kind, text: t });
      if (this.feed.length > 7) this.feed.shift();
    };
    if (n === this.nword) {
      const frac = Math.max(0, (this.deadline - Date.now()) / DRAW);
      const gain = 300 + Math.round(frac * 700);
      this.found[p.id] = gain;
      this.addScore(p, gain);
      this.addScore(this.drawer, 150);
      push('found', '');
      this.sfx('ok');
      if (this.guessers().filter((x) => x.connected).every((x) => this.found[x.id] !== undefined)) {
        this.addScore(this.drawer, 200);
        this.reveal();
        return;
      }
    } else if (this.nword.length >= 5 && levenshtein(n, this.nword) <= 1) {
      this.guessed[p.id] = 'close';
      push('close', text);
      this.toast(p, '🔥 Tu es tout près !');
    } else {
      this.guessed[p.id] = 'no';
      push('guess', text);
    }
    this.upd();
  }

  reveal() {
    if (this.phase !== 'draw') return;
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'reveal';
    this.deadline = this.dl(REVEAL);
    this.after(REVEAL, () => this.nextTurn());
    this.sfx('ding');
    this.upd();
  }

  onTvSync() {
    this.emitTv('redraw', { strokes: this.strokes ?? [] });
  }

  tvView() {
    const v = {
      phase: this.phase,
      turn: this.turn,
      n: this.order.length,
      drawer: this.drawer.id,
      t0: this.t0,
      deadline: this.deadline,
      found: Object.keys(this.found),
      feed: this.feed,
    };
    if (this.phase !== 'pick') {
      v.mask = this.mask();
      v.len = this.word.length;
    }
    if (this.phase === 'reveal') {
      v.word = this.word;
      v.gains = this.found;
      v.board = this.rankByScore();
    }
    return v;
  }

  phoneView(p) {
    const isDrawer = p.id === this.drawer.id;
    const v = { phase: this.phase, role: isDrawer ? 'draw' : 'guess', drawer: this.drawer.id, t0: this.t0, deadline: this.deadline, turn: this.turn, n: this.order.length };
    if (isDrawer) {
      if (this.phase === 'pick') v.choices = this.choices;
      else v.word = this.word;
    } else if (this.phase !== 'pick') {
      v.mask = this.mask();
      v.found = this.found[p.id] ?? null;
      v.last = this.guessed[p.id] ?? null;
    }
    if (this.phase === 'reveal') {
      v.word = this.word;
      v.gain = isDrawer ? null : (this.found[p.id] ?? 0);
      v.score = this.scores[p.id];
    }
    return v;
  }
}
