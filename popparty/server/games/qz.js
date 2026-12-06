import { Game } from '../game.js';
import { shuffle, sample, pick } from '../util.js';
import { U } from './_duel.js';
import { WHOAMI, REBUS, REBUS_CATS, INTRUS, COUNTRIES, flag, MELODIES, MELODY_DECOYS, QHOST, QINTRO, QFINALE } from '../data/qz.js';

// ---------------------------------------------------------------------------------------------------------------
// QUIZ ORIGINAUX — un moteur commun (questions à 4 choix, points selon la rapidité, série, animateur, robots)
// et cinq jeux : Qui suis-je ?, Rébus d'emojis, L'intrus, Drapeaux, Blind Test.
// ---------------------------------------------------------------------------------------------------------------

const CARD_MS = 4500;
const REVEAL_MS = 6500;
const LET = ['A', 'B', 'C', 'D'];
const COL = ['#ef476f', '#4cc9f0', '#ffd166', '#2ec4b6'];
const fill = (t, o = {}) => Object.entries(o).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const between = (a, b) => a + Math.random() * (b - a);

/** Mélange une bonne réponse et des mauvaises : { choices: [{ t, e? }], right }. */
function mk(good, bad) {
  const all = shuffle([{ ...good, ok: true }, ...bad.map((b) => ({ ...b }))]);
  return { choices: all.map(({ ok, ...c }) => c), right: all.findIndex((c) => c.ok) };
}
const T = (t) => ({ t });

class QuizBase extends Game {
  /** À surcharger : static cfg = { count: [court, normal, long], ask: ms }. */
  static cfg = { count: [4, 7, 10], ask: 20000 };

  get cfg() {
    return this.constructor.cfg;
  }

  /** Durée de réponse d'une question (ms). */
  askMs(_q) {
    return this.cfg.ask;
  }

  // ------------------------------------------------------------------ déroulement
  start() {
    const [a, b, c] = this.cfg.count;
    const n = this.factor < 0.8 ? a : this.factor > 1.2 ? c : b;
    this.qs = this.build(n);
    this.n = this.qs.length;
    this.k = -1;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { right: 0, wrong: 0, fast: 0, streak: 0, best: 0, perfect: 0 }]));
    this.host = pick(QINTRO[this.constructor.meta.id]);
    this.phase = 'card';
    this.t0 = Date.now();
    this.deadline = this.dl(CARD_MS);
    this.timer = this.after(CARD_MS, () => this.nextQ());
    this.sfx('start');
    this.upd();
  }

  nextQ() {
    this.k++;
    if (this.k >= this.n) return this.wrapUp();
    const q = this.qs[this.k];
    this.q = q;
    this.rd = { ans: {}, plans: {}, res: null };
    this.phase = 'ask';
    this.t0 = Date.now();
    const ms = this.askMs(q);
    this.deadline = this.dl(ms);
    this.cancelBots();
    this.timer = this.after(ms, () => this.reveal());
    this.sfxAll('bell');
    this.onAsk(q);
    for (const p of this.players) if (p.bot) this.botPlay(p);
    this.upd();
  }

  /** Crochet : la question vient de s'ouvrir (indices progressifs, mélodie…). */
  onAsk(_q) {}

  /** Points d'une bonne réponse (a = { t (ms depuis l'ouverture), ci (indice) }). */
  points(q, a) {
    return Math.round(1000 - 500 * clamp(a.t / this.askMs(q), 0, 1));
  }

  /** Points perdus en cas de mauvaise réponse. */
  penalty(_q, _a) {
    return 0;
  }

  /** Décision d'un robot : { k, t } (choix et moment de la réponse, en ms depuis l'ouverture). */
  plan(q) {
    const acc = this.byLevel(0.55, 0.75, 0.92);
    const ms = this.askMs(q);
    const frac = this.byLevel([0.4, 0.9], [0.3, 0.75], [0.15, 0.5]);
    return { k: this.guess(q, acc), t: ms * between(frac[0], frac[1]) };
  }

  /** Réponse d'un robot : la bonne avec la probabilité acc, sinon une mauvaise au hasard. */
  guess(q, acc) {
    if (Math.random() < acc) return q.right;
    const bad = q.choices.map((_, i) => i).filter((i) => i !== q.right);
    return pick(bad);
  }

  botPlay(p) {
    const pl = this.plan(this.q);
    this.rd.plans[p.id] = pl;
    this.botThink(() => this.answer(p, pl.k, { t: pl.t }), pl.t / this.slow, pl.t / this.slow);
  }

  // ------------------------------------------------------------------ réponses
  onAct(p, msg) {
    if (!msg || typeof msg !== 'object' || msg.a !== 'btn') return;
    this.answer(p, Number(msg.k));
  }

  answer(p, k, over = null) {
    const rd = this.rd;
    if (this.phase !== 'ask' || rd.ans[p.id] || !Number.isInteger(k) || k < 0 || k >= this.q.choices.length) return;
    const t = over?.t ?? Date.now() - this.t0;
    rd.ans[p.id] = { k, t, ci: this.ci(t, over), ok: k === this.q.right };
    if (!p.bot) this.sfxTo(p, 'click');
    const done = (x) => !!rd.ans[x.id];
    if (this.players.every(done)) return this.reveal();
    if (this.humans.length && this.humans.every(done)) {
      // tous les humains ont répondu : les robots jouent tout de suite leur coup prévu
      for (const b of this.players.filter((x) => x.bot && !rd.ans[x.id])) {
        const pl = rd.plans[b.id] ?? this.plan(this.q);
        rd.ans[b.id] = { k: pl.k, t: pl.t, ci: this.ci(pl.t, pl), ok: pl.k === this.q.right };
      }
      return this.reveal();
    }
    this.upd();
  }

  /** Indice atteint au moment de la réponse (jeux à indices progressifs). */
  ci(_t, _over) {
    return 0;
  }

  // ------------------------------------------------------------------ révélation
  reveal() {
    if (this.phase !== 'ask') return;
    this.cancel(this.timer);
    this.cancel(this.clueTimer);
    this.cancelBots();
    const q = this.q;
    const rd = this.rd;
    let fastest = null;
    for (const p of this.players) {
      const a = rd.ans[p.id];
      if (a?.ok && (fastest === null || a.t < rd.ans[fastest].t)) fastest = p.id;
    }
    const nOk = this.players.filter((p) => rd.ans[p.id]?.ok).length;
    const res = {};
    for (const p of this.players) {
      const a = rd.ans[p.id];
      const st = this.stats[p.id];
      let gain = 0;
      if (a?.ok) {
        st.right++;
        st.streak++;
        st.best = Math.max(st.best, st.streak);
        gain = this.points(q, a);
        if (st.streak >= 3) gain += Math.min(300, (st.streak - 2) * 100);
        if (fastest === p.id && this.players.length > 1 && nOk < this.players.length) {
          gain += 100;
          st.fast++;
        }
      } else {
        st.streak = 0;
        if (a) {
          st.wrong++;
          gain = -this.penalty(q, a);
        }
      }
      const before = this.scores[p.id] ?? 0;
      this.scores[p.id] = Math.max(0, before + gain);
      res[p.id] = { gain: this.scores[p.id] - before, ok: !!a?.ok, k: a?.k ?? null, streak: st.streak };
    }
    this.res = { byId: res, fastest, nOk };
    this.comment = nOk === 0 ? pick(QHOST.none) : nOk === this.players.length && this.players.length >= 3 ? pick(QHOST.all) : fill(pick(Math.random() < 0.5 ? QHOST.fast : QHOST.good), { nom: this.pname(fastest) });
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(REVEAL_MS);
    this.timer = this.after(REVEAL_MS, () => this.nextQ());
    this.sfxAll(nOk ? 'tada' : 'wrong');
    this.onReveal(q);
    this.upd();
  }

  onReveal(_q) {}

  pname(id) {
    return this.player(id)?.name ?? '?';
  }

  // ------------------------------------------------------------------ fin de partie
  wrapUp() {
    const rk = this.rankByScore();
    const ranks = rk.map((r, i) => (i > 0 && r.score === rk[i - 1].score ? null : i + 1));
    ranks.forEach((v, i) => (ranks[i] = v ?? ranks[i - 1]));
    for (const id of this.ids) this.stats[id].perfect = this.n >= 3 && this.stats[id].right === this.n ? 1 : 0;
    const awards = {};
    const taken = new Set();
    for (const [key, label] of [['perfect', QFINALE.awards.perfect], ['fast', QFINALE.awards.fast], ['best', QFINALE.awards.streak], ['right', QFINALE.awards.correct]]) {
      const id = this.ids.filter((x) => !taken.has(x) && this.stats[x][key] > (key === 'best' ? 2 : 0)).sort((a, b) => this.stats[b][key] - this.stats[a][key])[0];
      if (id) {
        awards[id] = label;
        taken.add(id);
      }
    }
    const list = (ids) => ids.map((id) => this.pname(id)).join(', ').replace(/, ([^,]*)$/, ' et $1');
    const winners = rk.filter((_, i) => ranks[i] === 1).map((r) => r.id);
    const phone = {};
    const ranking = rk.map((r, i) => {
      const rank = ranks[i];
      const last = i === rk.length - 1 && rk.length > 2 && rank > 1;
      const key = rank === 1 ? 1 : rank === 2 ? 2 : rank === 3 ? 3 : last ? 'last' : 'other';
      const [h, lines] = QFINALE.phone[key];
      phone[r.id] = { h, s: pick(lines) };
      return { ...r, note: [QFINALE.rank[key], awards[r.id], `${this.stats[r.id].right}/${this.n}`].filter(Boolean).join(' · ') };
    });
    const one = winners.length === 1;
    const title = one ? fill(pick(QFINALE.title), { nom: this.pname(winners[0]) }) : fill(pick(QFINALE.tieTitle), { noms: list(winners) });
    const speech = one ? fill(pick(QFINALE.speech), { nom: this.pname(winners[0]) }) : fill(pick(QFINALE.tieSpeech), { noms: list(winners) });
    this.sfx('win');
    this.finish(ranking, { title, extra: { speech, lines: phone } });
  }

  // ------------------------------------------------------------------ vues
  chips() {
    return U.players(this.ids.map((id) => ({ id, label: '', score: this.scores[id] ?? 0, turn: false, win: false })));
  }

  /** Corps de la question (à surcharger) : composants affichés au-dessus des réponses. */
  body(_q, _phone, _reveal) {
    return [];
  }

  /** Boutons de réponse. */
  buttons(p, reveal = false) {
    const q = this.q;
    const mine = p ? this.rd.ans[p.id] : null;
    const long = q.choices.some((c) => c.t.length > 17);
    const phone = !!p;
    return U.buttons(
      q.choices.map((c, i) => ({
        k: i,
        e: c.e ?? LET[i],
        t: c.t,
        c: COL[i],
        sel: reveal ? i === q.right : mine?.k === i,
        off: reveal ? i !== q.right : !!mine && mine.k !== i,
      })),
      { cols: phone ? (long ? 1 : 2) : 2, dense: phone && long },
    );
  }

  who(reveal = false) {
    const rd = this.rd;
    return U.rows(
      this.ids.map((id) => ({ id, b: rd.ans[id] ? (reveal ? '' : '✔ a répondu') : '⌛ réfléchit…' })),
      { cols: this.ids.length > 5 ? 2 : 1 },
    );
  }

  tvView() {
    return this.view(null);
  }

  phoneView(p) {
    return this.view(p);
  }

  base() {
    return { phase: this.phase, t0: this.t0, deadline: this.deadline };
  }

  view(p) {
    const phone = !!p;
    const meta = this.constructor.meta;
    const rd = this.rd;
    let ui;
    switch (this.phase) {
      case 'card':
        ui = [this.chips(), U.items([{ e: meta.emoji }], { size: 'huge' }), U.text(meta.name, { size: 'xl', c: '#ffd166' }), U.text(`${this.n} questions`, { size: 'md' }), U.text(`🎙️ ${this.host}`, { size: 'sm' }), U.timer()];
        break;
      case 'ask': {
        const answered = Object.keys(rd.ans).length;
        const mine = phone ? rd.ans[p.id] : null;
        ui = [this.chips(), U.text(`Question ${this.k + 1}/${this.n}`, { size: 'sm' }), ...this.body(this.q, phone, false), U.timer(), this.buttons(p)];
        if (phone) ui.push(U.text(mine ? '✔ Réponse enregistrée !' : this.hint(), { size: 'sm', c: mine ? '#2ec4b6' : undefined }));
        else ui.push(U.text(`${answered}/${this.players.length} ont répondu`, { size: 'sm' }));
        break;
      }
      case 'reveal': {
        const q = this.q;
        const r = this.res.byId;
        ui = [this.chips(), U.text(`Question ${this.k + 1}/${this.n}`, { size: 'sm' }), ...this.body(q, phone, true), this.buttons(p, true)];
        if (phone) {
          const me = r[p.id];
          ui.push(U.text(me.ok ? `✅ Bravo ! +${me.gain}` : me.k === null ? '⌛ Pas de réponse' : `❌ Raté ${me.gain < 0 ? me.gain : ''}`.trim(), { size: 'lg', c: me.ok ? '#2ec4b6' : '#ef476f' }));
        } else {
          const rows = this.ids
            .map((id) => ({ id, b: r[id].k === null ? '—' : `${LET[r[id].k]} · ${q.choices[r[id].k].t}`, tag: r[id].ok ? '✅' : r[id].k === null ? '⌛' : '❌', gain: r[id].gain, win: r[id].ok, dim: !r[id].ok, _g: r[id].gain }))
            .sort((a, b) => b._g - a._g)
            .map(({ _g, ...x }) => x);
          ui.push(U.rows(rows, { cols: rows.length > 5 ? 2 : 1 }));
        }
        ui.push(U.text(`🎙️ ${this.comment}`, { size: phone ? 'sm' : 'md' }));
        break;
      }
      default:
        ui = [U.text('…', { size: 'md' })];
    }
    return { ...this.base(), ui };
  }

  hint() {
    return 'Choisis ta réponse !';
  }
}

// =====================================================================================================================
// QUI SUIS-JE ? — cinq indices qui arrivent un par un : plus on attend, moins la réponse rapporte (et se tromper coûte)
// =====================================================================================================================
const CLUE_MS = 6500;
const CLUE_PTS = [1000, 800, 600, 400, 250];

export class WhoAmI extends QuizBase {
  static meta = {
    id: 'whoami',
    name: 'Qui suis-je ?',
    emoji: '🕵️',
    tagline: 'Cinq indices, un seul coup : devine qui (ou quoi) je suis !',
    desc: 'Un animal, un objet ou un lieu mystère se présente avec cinq indices qui arrivent un par un, du plus vague au plus évident. Réponds le plus tôt possible : 1000 points avec le premier indice, 250 avec le dernier… mais une mauvaise réponse te fait perdre 100 points et t’élimine de la question !',
    rules: [
      'Cinq indices s’affichent un par un, toutes les quelques secondes. Choisis ta réponse parmi quatre.',
      'Plus tu réponds tôt, plus tu gagnes : 1000 points avec le 1er indice, jusqu’à 250 avec le dernier.',
      'Attention : une mauvaise réponse coûte 100 points et tu ne peux plus rejouer sur cette question.',
    ],
    min: 2,
    max: 12,
    color: '#7e57c2',
    duration: '6 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };
  static cfg = { count: [4, 6, 9], ask: CLUE_MS * 5 + 3000 };

  build(n) {
    return this.fresh('whoami', WHOAMI, n).map(([answer, clues, bad]) => ({ answer, clues, ...mk(T(answer), bad.map(T)) }));
  }

  onAsk() {
    this.clue = 0;
    const next = () => {
      this.clueTimer = this.after(CLUE_MS, () => {
        if (this.phase !== 'ask' || this.clue >= 4) return;
        this.clue++;
        this.sfxAll('click');
        this.upd();
        next();
      });
    };
    next();
  }

  ci(t, over) {
    if (over) return clamp(Math.floor(t / CLUE_MS), 0, 4);
    return this.clue ?? 0;
  }

  points(_q, a) {
    return CLUE_PTS[clamp(a.ci, 0, 4)];
  }

  penalty() {
    return 100;
  }

  plan(q) {
    const ci = this.byLevel(pick([2, 3, 4]), pick([1, 2, 3]), pick([0, 1, 2]));
    const acc = clamp(this.byLevel(0.35, 0.5, 0.65) + 0.12 * ci, 0.2, 0.97);
    return { k: this.guess(q, acc), t: ci * CLUE_MS + between(900, 4800) };
  }

  body(q, phone, reveal) {
    const shown = reveal ? 5 : (this.clue ?? 0) + 1;
    const out = [U.text(reveal ? `C’était : ${q.answer} !` : `Indice ${shown}/5`, { size: phone ? 'lg' : 'xl', c: '#ffd166' })];
    q.clues.slice(0, shown).forEach((c, i) => {
      const last = !reveal && i === shown - 1;
      out.push(U.text(`${i + 1}. ${c}`, { size: last ? (phone ? 'md' : 'lg') : 'sm', c: last ? undefined : '#9aa5b1' }));
    });
    return out;
  }

  hint() {
    const pts = CLUE_PTS[clamp(this.clue ?? 0, 0, 4)];
    return `Maintenant : ${pts} pts · mauvaise réponse −100`;
  }
}

// =====================================================================================================================
// RÉBUS D'EMOJIS — des emojis à déchiffrer : un film, une expression ou un mot
// =====================================================================================================================
export class Rebus extends QuizBase {
  static meta = {
    id: 'rebus',
    name: 'Rébus d’emojis',
    emoji: '🧩',
    tagline: 'Des emojis, un mystère : film, expression ou mot ?',
    desc: 'Un rébus en emojis s’affiche (🦁👑, 🐶🌧️…). Retrouve le film, l’expression ou le mot qu’il cache parmi quatre propositions. Le plus rapide gagne le plus de points !',
    rules: [
      'Un rébus en emojis apparaît : devine le film, l’expression ou le mot caché.',
      'Réponds parmi quatre propositions : plus tu es rapide, plus tu gagnes (jusqu’à 1000 points).',
      'Trois bonnes réponses d’affilée = bonus de série !',
    ],
    min: 2,
    max: 12,
    color: '#ec407a',
    duration: '6 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };
  static cfg = { count: [6, 10, 15], ask: 20000 };

  build(n) {
    return this.fresh('rebus', REBUS, n).map(([cat, emojis, answer]) => {
      const bad = sample(REBUS.filter((x) => x[0] === cat && x[2] !== answer), 3).map((x) => T(x[2]));
      return { cat, emojis, answer, ...mk(T(answer), bad) };
    });
  }

  plan(q) {
    const acc = this.byLevel(0.5, 0.72, 0.9) + (q.cat === 'film' ? 0.05 : 0);
    return { k: this.guess(q, Math.min(acc, 0.97)), t: this.askMs(q) * between(...this.byLevel([0.4, 0.9], [0.3, 0.7], [0.15, 0.5])) };
  }

  body(q, phone, reveal) {
    return [U.text(reveal ? `✔ ${q.answer}` : REBUS_CATS[q.cat], { size: phone ? 'md' : 'lg', c: '#ffd166' }), U.items([{ e: q.emojis }], { size: 'huge' })];
  }
}

// =====================================================================================================================
// L'INTRUS — quatre éléments, un seul n'a rien à faire là
// =====================================================================================================================
const splitEmoji = (s) => {
  const m = /^(\S+) (.+)$/.exec(s);
  return m && m[1].codePointAt(0) > 255 ? { e: m[1], t: m[2] } : { t: s };
};

export class Intrus extends QuizBase {
  static meta = {
    id: 'intrus',
    name: 'L’intrus',
    emoji: '🔎',
    tagline: 'Quatre éléments, un seul n’a rien à faire là : trouve-le !',
    desc: 'Quatre éléments s’affichent : trois ont un point commun, un seul est l’intrus. Fruits et légumes, animaux, nombres, pays… Trouve l’intrus avant les autres : une explication apparaît à chaque révélation !',
    rules: [
      'Quatre éléments apparaissent : trois se ressemblent, un est l’intrus.',
      'Touche l’intrus le plus vite possible : de 500 à 1000 points selon ta rapidité.',
      'À la fin de chaque question, une courte explication te dit pourquoi.',
    ],
    min: 2,
    max: 12,
    color: '#26a69a',
    duration: '5 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };
  static cfg = { count: [6, 10, 15], ask: 16000 };

  build(n) {
    return this.fresh('intrus', INTRUS, n).map(([items, odd, why]) => {
      const all = shuffle(items.map((s, i) => ({ ...splitEmoji(s), odd: i === odd })));
      return { why, choices: all.map(({ odd: o, ...c }) => c), right: all.findIndex((c) => c.odd), answer: items[odd] };
    });
  }

  plan(q) {
    return { k: this.guess(q, this.byLevel(0.6, 0.8, 0.93)), t: this.askMs(q) * between(...this.byLevel([0.4, 0.9], [0.3, 0.7], [0.15, 0.5])) };
  }

  body(q, phone, reveal) {
    return reveal ? [U.text(`L’intrus : ${q.answer}`, { size: phone ? 'md' : 'lg', c: '#ffd166' }), U.text(q.why, { size: phone ? 'sm' : 'md' })] : [U.text('Trouve l’intrus !', { size: phone ? 'lg' : 'xl', c: '#ffd166' })];
  }

  hint() {
    return 'Touche l’intrus !';
  }
}

// =====================================================================================================================
// DRAPEAUX — reconnaître un drapeau, retrouver une capitale
// =====================================================================================================================
export class Flags extends QuizBase {
  static meta = {
    id: 'flags',
    name: 'Drapeaux',
    emoji: '🏳️',
    tagline: 'Reconnais les drapeaux et retrouve les capitales !',
    desc: 'Un tour du monde en quiz : quel est ce drapeau ? Quelle est la capitale de ce pays ? Plus de 60 pays de tous les continents, trois types de questions, et des points selon ta rapidité.',
    rules: [
      'Un drapeau (ou un pays) s’affiche : choisis le bon pays ou la bonne capitale parmi quatre.',
      'Plus tu réponds vite, plus tu gagnes : de 500 à 1000 points.',
      'Les questions de capitales sont plus difficiles : bonne chance, globe-trotter !',
    ],
    min: 2,
    max: 12,
    color: '#42a5f5',
    duration: '6 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };
  static cfg = { count: [7, 12, 18], ask: 14000 };

  build(n) {
    return this.fresh('flags', COUNTRIES, n).map((c) => {
      const [iso, name, cap] = c;
      const r = Math.random();
      // les cités-États (Singapour, Luxembourg) ont le même nom que leur capitale : drapeau seulement
      const type = name === cap || r < 0.55 ? 'flag' : r < 0.85 ? 'capital' : 'flagcap';
      const others = shuffle(COUNTRIES.filter((x) => x !== c && x[1] !== name && x[2] !== cap));
      const bad = others.slice(0, 3);
      const good = type === 'flag' ? name : cap;
      return { type, iso, name, cap, ...mk(T(good), bad.map((x) => T(type === 'flag' ? x[1] : x[2]))) };
    });
  }

  askMs(q) {
    return q?.type === 'flagcap' ? 17000 : 14000;
  }

  plan(q) {
    const acc = this.byLevel(0.5, 0.7, 0.9) - (q.type === 'flag' ? 0 : 0.12);
    return { k: this.guess(q, Math.max(0.3, acc)), t: this.askMs(q) * between(...this.byLevel([0.4, 0.9], [0.3, 0.7], [0.15, 0.5])) };
  }

  body(q, phone, reveal) {
    const f = U.items([{ e: flag(q.iso) }], { size: 'huge' });
    if (reveal) return [U.text(q.type === 'flag' ? `C’est le drapeau : ${q.name}` : `${q.name} → ${q.cap}`, { size: phone ? 'md' : 'lg', c: '#ffd166' }), f];
    if (q.type === 'flag') return [U.text('Quel est ce drapeau ?', { size: phone ? 'md' : 'lg', c: '#ffd166' }), f];
    if (q.type === 'capital') return [U.text('Quelle est la capitale de…', { size: phone ? 'md' : 'lg', c: '#ffd166' }), f, U.text(q.name, { size: phone ? 'lg' : 'xl' })];
    return [U.text('Quelle est la capitale de ce pays ?', { size: phone ? 'md' : 'lg', c: '#ffd166' }), f];
  }
}

// =====================================================================================================================
// BLIND TEST — la TV joue une mélodie (domaine public) : retrouve le titre
// =====================================================================================================================
const melodyMs = (m) => Math.round((m.notes.reduce((s, [, d]) => s + d, 0) * 60000) / m.bpm);

export class BlindTest extends QuizBase {
  static meta = {
    id: 'blindtest',
    name: 'Blind Test',
    emoji: '🎧',
    tagline: 'Écoute la TV et retrouve le titre de la mélodie !',
    desc: 'La TV joue une mélodie célèbre (comptines, classique, chansons populaires du domaine public). Retrouve son titre parmi quatre propositions avant les autres ! La mélodie est rejouée une fois. Monte le son de la TV !',
    rules: [
      'Écoute bien la mélodie jouée par la TV (monte le son !). Elle est rejouée une fois.',
      'Retrouve son titre parmi quatre propositions sur ton téléphone.',
      'Plus tu réponds vite, plus tu gagnes : de 500 à 1000 points.',
    ],
    min: 2,
    max: 12,
    color: '#ff7043',
    duration: '5 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };
  static cfg = { count: [4, 6, 8], ask: 25000 };

  build(n) {
    const mel = this.fresh('blindtest', MELODIES, Math.min(n, MELODIES.length));
    return mel.map((m) => {
      const pool = shuffle([...MELODIES.filter((x) => x !== m).map((x) => x.title), ...MELODY_DECOYS]);
      return { m, dur: melodyMs(m), answer: m.title, ...mk(T(m.title), pool.slice(0, 3).map(T)) };
    });
  }

  askMs(q) {
    return (q?.dur ?? 8000) + 14000;
  }

  onAsk(q) {
    const play = () => this.emitTv('melody', { notes: q.m.notes, bpm: q.m.bpm });
    this.after(900, () => this.phase === 'ask' && this.q === q && play());
    // la mélodie est rejouée une fois, si personne n'a encore répondu
    this.after(q.dur + 4500, () => this.phase === 'ask' && this.q === q && play());
  }

  plan(q) {
    const acc = this.byLevel(0.5, 0.72, 0.9);
    return { k: this.guess(q, acc), t: q.dur * between(0.5, 1) + this.byLevel(5000, 2500, 1000) };
  }

  body(q, phone, reveal) {
    if (reveal) return [U.text(`🎵 C’était : ${q.answer}`, { size: phone ? 'md' : 'lg', c: '#ffd166' }), U.items([{ e: '🎶' }], { size: 'huge' })];
    return [U.text(phone ? '🔊 Écoute la TV…' : '🔊 Écoute bien…', { size: phone ? 'md' : 'xl', c: '#ffd166' }), U.items([{ e: '🎵' }], { size: 'huge' }), U.text('Quel est le titre de cette mélodie ?', { size: phone ? 'sm' : 'md' })];
  }

  hint() {
    return 'Le son vient de la TV : monte le volume !';
  }
}
