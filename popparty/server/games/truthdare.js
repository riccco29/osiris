import { Game } from '../game.js';
import { rnd, shuffle } from '../util.js';
import { TRUTHS, DARES } from '../data/adult.js';

const CHOOSE_MS = 14000;
const DO_MS = 60000;
const VOTE_MS = 16000;

export default class TruthDare extends Game {
  static meta = {
    id: 'truthdare',
    name: 'Action ou Vérité 18+',
    emoji: '🌶️',
    tagline: 'Questions osées et gages piquants entre adultes consentants.',
    desc: 'Le classique de soirée en version épicée ! Chacun son tour choisit Action ou Vérité. Le niveau de piquant monte à chaque tour : 🌶 puis 🌶🌶 puis 🌶🌶🌶. Les autres jugent si tu as joué le jeu. Strictement réservé aux adultes — et chacun peut passer s’il est mal à l’aise.',
    rules: [
      'À ton tour, choisis ACTION (un gage) ou VÉRITÉ (une question osée). Le piquant augmente avec les tours.',
      'Réponds ou fais le gage, puis les autres valident (✅) ou te traitent de dégonflé (❌).',
      'Validé = points (×niveau). Refusé = −50. Tu peux aussi passer (−100). Jamais de contrainte : on joue dans le respect de chacun !',
    ],
    min: 2,
    max: 8,
    color: '#ff4d6d',
    duration: '10 min',
    tags: ['drole', 'adulte', 'duo'],
    adult: true,
    bots: true,
  };

  start() {
    this.turns = this.rounds(8);
    this.i = 0;
    this.used = new Set();
    this.nextTurn();
  }

  levelFor(i) {
    const f = i / this.turns;
    return f < 0.34 ? 1 : f < 0.67 ? 2 : 3;
  }

  nextTurn() {
    this.i++;
    if (this.i > this.turns) return this.finish(this.rankByScore(), { title: 'Action ou Vérité — résultats' });
    this.actor = this.players[(this.i - 1) % this.players.length];
    this.level = this.levelFor(this.i);
    this.card = null;
    this.votes = {};
    this.phase = 'choose';
    this.t0 = Date.now();
    this.deadline = this.t0 + CHOOSE_MS;
    this.cancel(this.timer);
    this.timer = this.after(CHOOSE_MS, () => this.pick(Math.random() < 0.5 ? 'truth' : 'dare'));
    if (this.actor.bot) this.botThink(() => this.pick(Math.random() < 0.5 ? 'truth' : 'dare'), 1200, 2800);
    this.sfx('whoosh');
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase === 'choose' && p.id === this.actor.id && (msg.a === 'truth' || msg.a === 'dare')) this.pick(msg.a);
    else if (this.phase === 'card' && p.id === this.actor.id) {
      if (msg.a === 'done') this.startVote();
      else if (msg.a === 'skip') this.skipTurn();
    } else if (this.phase === 'vote' && p.id !== this.actor.id && (msg.a === 'yes' || msg.a === 'no')) {
      this.votes[p.id] = msg.a === 'yes';
      this.sfx('tick');
      if (this.players.filter((x) => x.id !== this.actor.id).every((x) => this.votes[x.id] !== undefined)) this.settle();
      else this.upd();
    }
  }

  pick(kind) {
    if (this.phase !== 'choose') return;
    this.cancel(this.timer);
    const pool = (kind === 'truth' ? TRUTHS : DARES).filter(([lv, t]) => lv === this.level && !this.used.has(t));
    const list = pool.length ? pool : (kind === 'truth' ? TRUTHS : DARES).filter(([lv]) => lv === this.level);
    const [, text] = list[rnd(list.length)];
    this.used.add(text);
    this.kind = kind;
    this.card = text;
    this.phase = 'card';
    this.t0 = Date.now();
    this.deadline = this.t0 + DO_MS;
    this.timer = this.after(DO_MS, () => this.startVote());
    if (this.actor.bot) this.botThink(() => this.startVote(), 5000, 9000);
    this.sfx('ding');
    this.upd();
  }

  startVote() {
    if (this.phase !== 'card') return;
    this.cancel(this.timer);
    this.phase = 'vote';
    this.votes = {};
    this.t0 = Date.now();
    this.deadline = this.t0 + VOTE_MS;
    this.timer = this.after(VOTE_MS, () => this.settle());
    for (const b of this.players.filter((p) => p.bot && p.id !== this.actor.id)) this.botThink(() => { if (this.phase === 'vote') this.onAct(b, { a: Math.random() < 0.78 ? 'yes' : 'no' }); }, 1200, 5000);
    this.upd();
  }

  skipTurn() {
    this.cancel(this.timer);
    this.addScore(this.actor, -100);
    this.result = { text: `${this.actor.name} passe son tour`, d: -100 };
    this.after0();
  }

  settle() {
    if (this.phase !== 'vote') return;
    this.cancel(this.timer);
    const yes = Object.values(this.votes).filter(Boolean).length;
    const no = Object.values(this.votes).filter((v) => !v).length;
    const ok = yes >= no && yes + no > 0;
    const d = ok ? 100 * this.level : yes + no === 0 ? 0 : -50;
    this.addScore(this.actor, d);
    this.result = { text: ok ? 'Validé ! 🔥' : yes + no === 0 ? 'Personne n’a jugé' : 'Dégonflé ! 🐔', d, yes, no };
    this.after0();
  }

  after0() {
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3800;
    this.sfx(this.result.d > 0 ? 'win' : 'buzz');
    this.after(3800, () => this.nextTurn());
    this.upd();
  }

  common() {
    return { phase: this.phase, i: this.i, turns: this.turns, actor: this.actor?.id, level: this.level, kind: this.kind, card: this.phase === 'choose' ? null : this.card, votes: Object.keys(this.votes), result: this.result, board: this.rankByScore(), t0: this.t0, deadline: this.deadline };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    return { ...this.common(), isActor: this.actor?.id === p.id, voted: this.votes[p.id] };
  }
}

export { shuffle };
