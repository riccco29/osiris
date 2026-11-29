import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

const HOLES = 9;
let MOLE_ID = 1;

export default class Mole extends Game {
  static meta = {
    id: 'mole',
    name: 'Chasse aux Taupes',
    emoji: '🐹',
    tagline: 'Sois le premier à taper la bonne case !',
    desc: 'Des taupes surgissent des trous sur la TV. Ton téléphone affiche une grille de 9 boutons : tape vite la bonne case ! Seul le plus rapide marque. Attention aux bombes et aux fausses frappes qui font perdre des points.',
    rules: [
      'Une taupe 🐹 apparaît dans l’un des 9 trous : tape le même emplacement sur ton téléphone.',
      'Le plus rapide gagne le point : 🐹 +1, 🌟 taupe dorée +3. Les autres arrivent trop tard !',
      '💣 Ne touche pas les bombes (−2) et ne tape pas au hasard (−1 et blocage 1 s).',
    ],
    min: 2,
    max: 12,
    color: '#8d5a3b',
    duration: '3 min',
    bots: true,
  };

  start() {
    this.dur = Math.round(60000 * this.factor);
    this.moles = [];
    this.locks = {};
    this.hits = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.feed = [];
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.sfx('start');
    this.after(3500, () => this.begin());
    this.upd();
  }

  begin() {
    this.phase = 'play';
    this.t0 = Date.now();
    this.deadline = this.t0 + this.dur;
    this.after(this.dur, () => this.endGame());
    this.spawnLoop();
    this.upd();
  }

  progress() {
    return Math.min(1, (Date.now() - this.t0) / this.dur);
  }

  spawnLoop() {
    if (this.phase !== 'play') return;
    const pr = this.progress();
    const maxMoles = pr < 0.35 ? 1 : pr < 0.7 ? 2 : 3;
    if (this.moles.length < maxMoles) this.spawn(pr);
    const gap = 950 - pr * 520 + rndRange(-120, 160);
    this.after(Math.max(280, gap), () => this.spawnLoop());
  }

  spawn(pr) {
    const free = [...Array(HOLES).keys()].filter((h) => !this.moles.some((m) => m.hole === h));
    if (!free.length) return;
    const hole = free[rnd(free.length)];
    const r = Math.random();
    const type = r < 0.13 ? 'g' : r < 0.3 ? 'b' : 'n';
    const life = type === 'g' ? 1150 : type === 'b' ? 1900 : 1700 - pr * 750;
    const m = { id: MOLE_ID++, hole, type, until: Date.now() + life };
    this.moles.push(m);
    for (const p of this.players) {
      if (!p.bot || Math.random() > this.byLevel(0.4, 0.6, 0.85) || (m.type === 'b' && Math.random() > 0.08)) continue;
      this.botThink(() => { if (this.moles.some((x) => x.id === m.id)) this.onAct(p, { a: 'hit', h: hole }); }, 480, Math.min(950, life - 200));
    }
    this.after(life, () => {
      const k = this.moles.findIndex((x) => x.id === m.id);
      if (k >= 0) {
        this.moles.splice(k, 1);
        this.upd();
      }
    });
    this.upd();
  }

  onAct(p, msg) {
    if (this.phase !== 'play' || msg.a !== 'hit') return;
    const now = Date.now();
    if ((this.locks[p.id] ?? 0) > now) return;
    const h = Number(msg.h);
    if (!Number.isInteger(h) || h < 0 || h >= HOLES) return;
    const k = this.moles.findIndex((m) => m.hole === h);
    if (k < 0) {
      this.addScore(p, -1);
      this.locks[p.id] = now + 900;
      this.feed.push({ id: p.id, pts: -1, h, kind: 'miss' });
      this.emitPlayer(p, 'vibrate', 120);
    } else {
      const m = this.moles.splice(k, 1)[0];
      const pts = m.type === 'g' ? 3 : m.type === 'b' ? -2 : 1;
      this.addScore(p, pts);
      if (pts > 0) this.hits[p.id]++;
      this.feed.push({ id: p.id, pts, h, kind: m.type });
      this.sfx(m.type === 'b' ? 'boom' : m.type === 'g' ? 'win' : 'pop');
    }
    if (this.feed.length > 5) this.feed.shift();
    this.emitTv('hit', { h, kind: this.feed.at(-1).kind, by: p.id, pts: this.feed.at(-1).pts });
    this.upd();
  }

  endGame() {
    this.phase = 'over';
    this.moles = [];
    this.upd();
    this.after(1500, () => this.finish(this.rankByScore(Object.fromEntries(this.ids.map((id) => [id, { note: `${this.hits[id]} taupes` }]))), { title: 'Chasse aux Taupes — résultats' }));
  }

  tvView() {
    return {
      phase: this.phase,
      t0: this.t0,
      deadline: this.deadline,
      moles: this.moles.map((m) => ({ id: m.id, hole: m.hole, type: m.type })),
      board: this.rankByScore(),
      feed: this.feed,
    };
  }

  phoneView(p) {
    return { phase: this.phase, score: this.scores[p.id], locked: this.locks[p.id] ?? 0, deadline: this.deadline, t0: this.t0, rank: this.rankByScore().findIndex((r) => r.id === p.id) + 1 };
  }
}
