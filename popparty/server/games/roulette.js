import { Game } from '../game.js';
import { rnd } from '../util.js';
import { TRUTHS, DARES } from '../data/adult.js';

// 8 cases de la roue. k = type d'effet.
export const SEGS = [
  { k: 'dare', e: '🔥', t: 'Gage', c: '#ff4d6d' },
  { k: 'truth', e: '💬', t: 'Vérité', c: '#7c5cff' },
  { k: 'swap', e: '🔄', t: 'À l’autre', c: '#ff9f1c' },
  { k: 'compliment', e: '😘', t: 'Compliment', c: '#ff6bb5' },
  { k: 'dare3', e: '😈', t: 'Double ×2', c: '#c9184a' },
  { k: 'toast', e: '🥂', t: 'Trinquez', c: '#06d6a0' },
  { k: 'truth', e: '🤫', t: 'Confidence', c: '#4cc9f0' },
  { k: 'joker', e: '🃏', t: 'Joker', c: '#ffd166' },
];

const SPIN_MS = 4200;
const DO_MS = 50000;
const VOTE_MS = 14000;

export default class Roulette extends Game {
  static meta = {
    id: 'roulette',
    name: 'Roulette des Gages 18+',
    emoji: '🎡',
    tagline: 'Fais tourner la roue : gage, vérité ou petite surprise coquine.',
    desc: 'Une grande roue de la fortune version piquante ! À ton tour, lance la roue : elle te donne un gage, une vérité osée, un compliment à faire à ton partenaire, un joker, ou envoie le gage à l’autre. Le piquant monte au fil des tours. Toujours dans le respect de chacun : on peut passer à tout moment.',
    rules: [
      'À ton tour, touche le bouton pour lancer la roue et découvre ton sort.',
      'Gage ou vérité : fais-le (ou réponds), puis les autres votent ✅ ou ❌. Validé = points, refusé ou passé = pénalité.',
      'Cases bonus : Joker (+100), Trinquez (+50 pour tous), Compliment, ou « Pour l’autre » qui envoie le gage à ton adversaire.',
    ],
    min: 2,
    max: 4,
    color: '#ff2e63',
    duration: '8 min',
    tags: ['drole', 'adulte', 'duo'],
    adult: true,
    bots: true,
  };

  start() {
    this.turns = this.rounds(8);
    this.i = 0;
    this.used = new Set();
    this.wheelPos = 0;
    this.nextTurn();
  }

  level() {
    const f = this.i / this.turns;
    return f < 0.34 ? 1 : f < 0.67 ? 2 : 3;
  }

  nextTurn() {
    if (this.i >= this.turns) {
      const rows = this.players.map((p) => ({ id: p.id, score: this.scores[p.id] ?? 0, note: 'points' })).sort((a, b) => b.score - a.score);
      return this.finish(rows, { title: 'Roulette des Gages — résultats' });
    }
    this.spinner = this.players[this.i % this.players.length].id;
    this.actor = this.spinner;
    this.seg = null;
    this.text = '';
    this.votes = {};
    this.verdict = null;
    this.mult = 1;
    this.lv = this.level();
    this.phase = 'spin';
    this.t0 = Date.now();
    this.deadline = this.t0 + 16000;
    this.cancel(this.tt);
    this.tt = this.after(16000, () => this.spin(this.spinner));
    if (this.isBot(this.spinner)) this.botThink(() => this.spin(this.spinner), 1200, 2500);
    this.upd();
  }

  onTvSync() {
    if (this.seg != null) this.emitTv('spin', { idx: this.seg, dur: 0 });
  }

  onAct(p, msg) {
    if (msg.a === 'spin') return this.spin(p.id);
    if (msg.a === 'done' && this.phase === 'do' && p.id === this.actor) return this.toVote();
    if (msg.a === 'skip' && this.phase === 'do' && p.id === this.actor) return this.verdictNow(false, true);
    if (msg.a === 'vote' && this.phase === 'vote' && p.id !== this.actor && this.has(p)) {
      this.votes[p.id] = msg.v ? 1 : 0;
      this.sfx('pop');
      this.checkVotes();
    }
  }

  spin(id) {
    if (this.phase !== 'spin' || id !== this.spinner) return;
    this.cancel(this.tt);
    this.seg = rnd(SEGS.length);
    this.phase = 'spinning';
    this.t0 = Date.now();
    this.deadline = this.t0 + SPIN_MS;
    this.emitTv('spin', { idx: this.seg, dur: SPIN_MS });
    this.sfx('whoosh');
    this.after(SPIN_MS + 300, () => this.landed());
    this.upd();
  }

  pickText(list, level) {
    const pool = list.filter(([lv, t]) => lv === level && !this.used.has(t));
    const src = pool.length ? pool : list.filter(([lv]) => lv === level);
    const [, t] = src[rnd(src.length)];
    this.used.add(t);
    return t;
  }

  landed() {
    const s = SEGS[this.seg];
    const others = this.players.filter((p) => p.id !== this.spinner);
    this.sfx('ding');
    if (s.k === 'joker') {
      this.addScore(this.spinner, 100);
      this.info(`🃏 ${this.name(this.spinner)} gagne un joker : +100 !`, 3800);
    } else if (s.k === 'toast') {
      for (const p of this.players) this.addScore(p, 50);
      this.info('🥂 Trinquez ensemble ! (eau, jus ou ce que vous voulez) +50 pour tous', 5000);
    } else if (s.k === 'compliment') {
      this.addScore(this.spinner, 50);
      const to = others[rnd(others.length)];
      this.info(`😘 ${this.name(this.spinner)}, dis un compliment un peu coquin (mais classe) à ${this.name(to.id)} ! +50`, 8000);
    } else {
      this.actor = s.k === 'swap' ? others[rnd(others.length)].id : this.spinner;
      const lvl = s.k === 'dare3' ? 3 : this.lv;
      this.mult = s.k === 'dare3' ? 2 : 1;
      this.lv = lvl;
      this.kind = s.k === 'truth' ? 'truth' : 'dare';
      this.text = this.pickText(this.kind === 'truth' ? TRUTHS : DARES, lvl);
      this.phase = 'do';
      this.t0 = Date.now();
      this.deadline = this.t0 + DO_MS;
      this.cancel(this.tt);
      this.tt = this.after(DO_MS, () => this.toVote());
      if (this.isBot(this.actor)) this.botThink(() => (Math.random() < 0.9 ? this.toVote() : this.verdictNow(false, true)), 3500, 7000);
      this.upd();
    }
  }

  name(id) {
    return this.player(id)?.name ?? '';
  }

  info(text, ms) {
    this.phase = 'info';
    this.text = text;
    this.t0 = Date.now();
    this.deadline = this.t0 + ms;
    this.upd();
    this.after(ms, () => {
      this.i++;
      this.nextTurn();
    });
  }

  toVote() {
    if (this.phase !== 'do') return;
    this.cancel(this.tt);
    this.phase = 'vote';
    this.votes = {};
    this.t0 = Date.now();
    this.deadline = this.t0 + VOTE_MS;
    this.tt = this.after(VOTE_MS, () => this.tally());
    for (const p of this.players) if (p.bot && p.id !== this.actor) this.botThink(() => { if (this.phase === 'vote') { this.votes[p.id] = Math.random() < 0.85 ? 1 : 0; this.checkVotes(); } }, 1200, 3200);
    this.upd();
    this.checkVotes();
  }

  checkVotes() {
    const voters = this.players.filter((p) => p.id !== this.actor);
    if (voters.length && voters.every((p) => this.votes[p.id] !== undefined)) this.tally();
    else this.upd();
  }

  tally() {
    if (this.phase !== 'vote') return;
    this.cancel(this.tt);
    const vals = Object.values(this.votes);
    const ok = vals.filter((x) => x === 1).length;
    const ko = vals.filter((x) => x === 0).length;
    this.verdictNow(ok >= ko, false);
  }

  verdictNow(pass, skipped) {
    if (this.phase !== 'do' && this.phase !== 'vote') return;
    this.cancel(this.tt);
    const base = 100 * this.lv * this.mult;
    if (pass) {
      this.addScore(this.actor, base);
      this.verdict = { ok: true, text: `✅ ${this.name(this.actor)} assure ! +${base}` };
      this.sfx('win');
    } else {
      const pen = skipped ? 100 : 50;
      this.addScore(this.actor, -pen);
      this.verdict = { ok: false, text: skipped ? `🐔 ${this.name(this.actor)} se dégonfle… −${pen}` : `❌ Refusé par le public… −${pen}` };
      this.sfx('bad');
    }
    this.phase = 'verdict';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.upd();
    this.after(3500, () => {
      this.i++;
      this.nextTurn();
    });
  }

  common() {
    return {
      phase: this.phase,
      i: this.i,
      turns: this.turns,
      spinner: this.spinner,
      actor: this.actor,
      seg: this.seg,
      kind: this.kind,
      text: this.text,
      lv: this.lv,
      mult: this.mult,
      votes: Object.fromEntries(Object.entries(this.votes ?? {}).map(([k]) => [k, 1])),
      verdict: this.verdict,
      scores: this.scores,
      ids: this.ids,
      t0: this.t0,
      deadline: this.deadline,
      segs: SEGS,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
