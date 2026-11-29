import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

const COLORS = 6;
const SLOTS = 4;
const MAX = 10;
const LIMIT_MS = 360000;

function feedback(secret, guess) {
  let black = 0;
  const sc = Array(COLORS).fill(0);
  const gc = Array(COLORS).fill(0);
  for (let i = 0; i < SLOTS; i++) {
    if (secret[i] === guess[i]) black++;
    else { sc[secret[i]]++; gc[guess[i]]++; }
  }
  let white = 0;
  for (let c = 0; c < COLORS; c++) white += Math.min(sc[c], gc[c]);
  return { black, white };
}

const allCodes = () => {
  const out = [];
  for (let a = 0; a < COLORS; a++) for (let b = 0; b < COLORS; b++) for (let c = 0; c < COLORS; c++) for (let d = 0; d < COLORS; d++) out.push([a, b, c, d]);
  return out;
};

export default class Mastermind extends Game {
  static meta = {
    id: 'mastermind',
    name: 'Mastermind Duel',
    emoji: '🔐',
    tagline: 'Casse le code secret de l’adversaire avant qu’il ne casse le tien.',
    desc: 'Chacun a un code secret de 4 couleurs choisi par le serveur. Tu dois trouver celui de l’adversaire, lui trouve le tien, en même temps ! Après chaque essai : ● noir = bonne couleur bien placée, ○ blanc = bonne couleur mal placée. Le plus rapide gagne.',
    rules: [
      'Compose une combinaison de 4 couleurs (les couleurs peuvent se répéter) et valide.',
      '● noir : bonne couleur au bon endroit. ○ blanc : bonne couleur mais mal placée.',
      'Vous jouez en même temps : le premier à trouver le code de l’autre gagne (10 essais maximum).',
    ],
    min: 2,
    max: 2,
    color: '#7c5cff',
    duration: '5 min',
    tags: ['reflexion', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    this.secret = Object.fromEntries(this.ids.map((id) => [id, Array.from({ length: SLOTS }, () => rnd(COLORS))]));
    this.rows = Object.fromEntries(this.ids.map((id) => [id, []]));
    this.cands = Object.fromEntries(this.ids.map((id) => [id, allCodes()]));
    this.phase = 'play';
    this.t0 = Date.now();
    this.deadline = this.t0 + LIMIT_MS;
    this.timer = this.after(LIMIT_MS, () => this.timeUp());
    for (const p of this.players) if (p.bot) this.botTurn(p);
    this.sfx('start');
    this.upd();
  }

  opp(id) {
    return this.ids.find((x) => x !== id);
  }

  botTurn(p) {
    this.botThink(() => {
      if (this.phase !== 'play' || this.rows[p.id].length >= MAX) return;
      const c = this.cands[p.id];
      const g = this.rows[p.id].length === 0 ? [0, 0, 1, 1] : this.botLevel === 0 && Math.random() < 0.3 ? Array.from({ length: SLOTS }, () => rnd(COLORS)) : c[rnd(c.length)];
      this.guess(p, g);
      this.botTurn(p);
    }, 4200, 8200);
  }

  onAct(p, msg) {
    if (msg.a !== 'guess' || !Array.isArray(msg.g)) return;
    const g = msg.g.map(Number);
    if (g.length !== SLOTS || g.some((x) => !Number.isInteger(x) || x < 0 || x >= COLORS)) return;
    this.guess(p, g);
  }

  guess(p, g) {
    if (this.phase !== 'play' || this.rows[p.id].length >= MAX) return;
    const sec = this.secret[this.opp(p.id)];
    const fb = feedback(sec, g);
    this.rows[p.id].push({ g, ...fb });
    this.cands[p.id] = this.cands[p.id].filter((c) => {
      const f = feedback(c, g);
      return f.black === fb.black && f.white === fb.white;
    });
    this.sfx(fb.black === SLOTS ? 'win' : 'pop');
    if (fb.black === SLOTS) return this.end(p);
    if (this.ids.every((id) => this.rows[id].length >= MAX)) return this.timeUp();
    this.upd();
  }

  timeUp() {
    // égalité ou meilleur score partiel
    const best = (id) => Math.max(0, ...this.rows[id].map((r) => r.black * 2 + r.white));
    const [a, b] = this.ids;
    const w = best(a) === best(b) ? null : best(a) > best(b) ? this.player(a) : this.player(b);
    this.end(w, true);
  }

  end(winner, timeout = false) {
    if (this.phase !== 'play') return;
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    this.timeout = timeout;
    const rows = this.players.map((p) => ({ id: p.id, score: p.id === this.winner ? 100 : this.winner ? 0 : 50, note: `${this.rows[p.id].length} essais` })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(5000, () => this.finish(rows, { title: winner ? `${winner.name} casse le code !` : 'Égalité' }));
  }

  common() {
    return { phase: this.phase, rows: this.rows, order: this.ids, max: MAX, t0: this.t0, deadline: this.deadline, winner: this.winner, timeout: this.timeout };
  }
  tvView() {
    const v = this.common();
    if (this.phase === 'over') v.secret = this.secret;
    return v;
  }
  phoneView(p) {
    const v = this.common();
    if (this.phase === 'over') v.secret = this.secret;
    v.oid = this.opp(p.id);
    return v;
  }
}

export { rndRange };
