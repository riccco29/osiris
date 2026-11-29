import { Game } from '../game.js';
import { rndRange } from '../util.js';

// Disposition des 10 quilles (x latéral, y profondeur), en unités de piste (demi-largeur = 0,5)
export const PINS = [
  [0, 0],
  [-0.07, 0.11], [0.07, 0.11],
  [-0.14, 0.22], [0, 0.22], [0.14, 0.22],
  [-0.21, 0.33], [-0.07, 0.33], [0.07, 0.33], [0.21, 0.33],
];
const AIM_PERIOD = 1250;
const POW_PERIOD = 950;
const STAGE_MS = 9000;
const ROLL_MS = 2600;

const tri = (t, period) => {
  const u = (((t % (2 * period)) + 2 * period) % (2 * period)) / period;
  return u < 1 ? u : 2 - u;
};
export const aimAt = (dt) => tri(dt, AIM_PERIOD) * 2 - 1;
export const powAt = (dt) => tri(dt, POW_PERIOD);

/** Résout un lancer : renvoie la liste des quilles renversées parmi `standing`. */
export function resolveRoll(standing, aim, pow) {
  let x = aim * 0.5;
  const pf = Math.max(0.4, Math.min(1, 1 - Math.abs(pow - 0.85) * 1.3));
  if (pow > 0.95) x += rndRange(-0.05, 0.05); // trop fort : la boule échappe un peu
  if (pow < 0.3) x += rndRange(-0.06, 0.06);
  if (Math.abs(x) > 0.46) return []; // gouttière
  const down = new Set();
  PINS.forEach(([px], i) => { if (standing[i] && Math.abs(px - x) < 0.065) down.add(i); });
  // « poche » : un strike se fait en frappant entre la quille 1 et sa voisine (x ≈ ±0,035)
  const off = Math.min(Math.abs(x - 0.035), Math.abs(x + 0.035));
  const pocket = Math.max(0.12, 1 - off * 5.5);
  for (let it = 0; it < 3; it++) {
    const add = [];
    PINS.forEach(([px, py], i) => {
      if (!standing[i] || down.has(i)) return;
      for (const k of down) {
        const [kx, ky] = PINS[k];
        if (Math.hypot(px - kx, py - ky) < 0.17 && Math.random() < 0.5 * pf * pocket) { add.push(i); break; }
      }
    });
    add.forEach((i) => down.add(i));
  }
  return [...down];
}

/** Score cumulé par frame, à partir des lancers (tableau de tableaux). */
export function scoreFrames(frames, N) {
  const flat = frames.flat();
  const out = [];
  let idx = 0;
  let total = 0;
  for (let f = 0; f < N; f++) {
    const r = frames[f] ?? [];
    if (!r.length) { out.push(null); continue; }
    if (f === N - 1) {
      total += r.reduce((a, b) => a + b, 0);
      out.push(total);
      idx += r.length;
      continue;
    }
    if (r[0] === 10) {
      if (flat.length < idx + 3) { out.push(null); idx += 1; continue; }
      total += 10 + flat[idx + 1] + flat[idx + 2];
      idx += 1;
    } else if (r.length === 2) {
      if (r[0] + r[1] === 10) {
        if (flat.length < idx + 3) { out.push(null); idx += 2; continue; }
        total += 10 + flat[idx + 2];
      } else total += r[0] + r[1];
      idx += 2;
    } else { out.push(null); idx += r.length; continue; }
    out.push(total);
  }
  return out;
}

export default class Bowling extends Game {
  static meta = {
    id: 'bowling',
    name: 'Bowling Duel',
    emoji: '🎳',
    tagline: 'Vise, dose ta puissance, fais tomber toutes les quilles !',
    desc: 'Un vrai bowling à deux avec strikes et spares. Pour chaque lancer : touche pour stopper le curseur de visée au bon endroit, puis touche encore pour doser la puissance (la zone idéale est juste avant le maximum). Marquage officiel : un strike vaut 10 plus les deux lancers suivants !',
    rules: [
      '1) Touche l’écran quand le curseur de visée est là où tu veux envoyer la boule.',
      '2) Touche encore pour la puissance : vise la zone verte, ni trop mou ni trop fort.',
      'Strike (X) = 10 + les 2 prochains lancers, spare (/) = 10 + le prochain. Le plus gros score gagne.',
    ],
    min: 2,
    max: 2,
    color: '#3a86ff',
    duration: '5 min',
    tags: ['action', 'duo'],
    bots: true,
  };

  start() {
    this.N = Math.max(3, this.rounds(6));
    this.fr = Object.fromEntries(this.ids.map((id) => [id, Array.from({ length: this.N }, () => [])]));
    this.f = 0;
    this.pi = 0;
    this.newFrame();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.pi].id;
  }

  newFrame() {
    this.stand = Array(10).fill(true);
    this.beginRoll();
  }

  beginRoll() {
    this.stage = 'aim';
    this.phase = 'aim';
    this.aimV = null;
    this.powV = null;
    this.knocked = [];
    this.t0 = Date.now();
    this.deadline = this.t0 + STAGE_MS;
    this.cancel(this.tt);
    this.tt = this.after(STAGE_MS, () => this.lock(this.cur));
    this.upd();
    const p = this.player(this.cur);
    if (p?.bot) this.botPlan(p);
  }

  botPlan(p) {
    // le robot vise le centre de gravité des quilles restantes (avec erreur) et une puissance proche de l'idéal
    const xs = PINS.filter((_, i) => this.stand[i]).map(([x]) => x);
    const mean = xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
    const full = this.stand.every(Boolean);
    const target = full ? 0.035 : mean;
    const wantAim = Math.max(-0.9, Math.min(0.9, target / 0.5 + rndRange(-0.2, 0.2) * this.byLevel(1.8, 1, 0.4)));
    const wantPow = Math.max(0.4, Math.min(1, 0.85 + rndRange(-0.14, 0.12) * this.byLevel(1.6, 1, 0.5)));
    this.botThink(() => this.waitFor(p, 'aim', (dt) => aimAt(dt), wantAim, 0.05, () => {
      this.botThink(() => this.waitFor(p, 'pow', (dt) => powAt(dt), wantPow, 0.04, null), 400, 800);
    }), 700, 1400);
  }

  /** Attend (par sondage rapide) que le curseur passe près de la valeur voulue, puis « tape ». */
  waitFor(p, stage, fn, want, tol, then) {
    if (this.over || this.cur !== p.id || this.stage !== stage) return;
    const poll = () => {
      if (this.over || this.cur !== p.id || this.stage !== stage) return;
      const dt = Date.now() - this.t0;
      if (Math.abs(fn(dt) - want) < tol) { this.lock(p.id); then?.(); }
      else this.after(18, poll);
    };
    poll();
  }

  onAct(p, msg) {
    if (msg.a === 'lock' && p.id === this.cur) this.lock(p.id);
  }

  lock(id) {
    if (id !== this.cur) return;
    const dt = Date.now() - this.t0;
    if (this.stage === 'aim') {
      this.aimV = aimAt(dt);
      this.stage = 'pow';
      this.t0 = Date.now();
      this.deadline = this.t0 + STAGE_MS;
      this.cancel(this.tt);
      this.tt = this.after(STAGE_MS, () => this.lock(this.cur));
      this.sfx('tick');
      this.upd();
    } else if (this.stage === 'pow') {
      this.powV = powAt(dt);
      this.cancel(this.tt);
      this.roll();
    }
  }

  roll() {
    const id = this.cur;
    const down = resolveRoll(this.stand, this.aimV, this.powV);
    this.knocked = down;
    this.stage = 'roll';
    this.phase = 'roll';
    this.rollAt = Date.now();
    this.t0 = this.rollAt;
    this.deadline = this.rollAt + ROLL_MS;
    const rolls = this.fr[id][this.f];
    const before = this.stand.filter(Boolean).length;
    rolls.push(down.length);
    for (const i of down) this.stand[i] = false;
    this.sfx('shoot');
    this.after(1200, () => this.sfx(down.length === 0 ? 'bad' : down.length === before ? 'win' : 'boom'));
    this.upd();
    this.after(ROLL_MS, () => this.afterRoll());
  }

  afterRoll() {
    const id = this.cur;
    const rolls = this.fr[id][this.f];
    const lastFrame = this.f === this.N - 1;
    const left = this.stand.filter(Boolean).length;
    let frameDone;
    let reset = false;
    if (!lastFrame) {
      frameDone = rolls.length >= 2 || left === 0;
    } else {
      const [a, b] = rolls;
      if (rolls.length === 1) { frameDone = false; reset = a === 10; }
      else if (rolls.length === 2) {
        const bonus = a === 10 || a + b === 10;
        frameDone = !bonus;
        reset = bonus && (left === 0);
      } else frameDone = true;
    }
    if (!frameDone) {
      if (reset) this.stand = Array(10).fill(true);
      return this.beginRoll();
    }
    this.pi++;
    if (this.pi >= this.players.length) { this.pi = 0; this.f++; }
    if (this.f >= this.N) return this.end();
    this.newFrame();
  }

  totals() {
    return Object.fromEntries(this.ids.map((id) => {
      const s = scoreFrames(this.fr[id], this.N);
      const done = s.filter((x) => x != null);
      return [id, done.length ? done[done.length - 1] : 0];
    }));
  }

  end() {
    const t = this.totals();
    const rows = this.ids.map((id) => ({ id, score: t[id], note: 'points' })).sort((a, b) => b.score - a.score);
    this.finish(rows, { title: 'Bowling Duel — résultats' });
  }

  common() {
    return {
      phase: this.phase,
      stage: this.stage,
      N: this.N,
      f: this.f,
      cur: this.cur,
      ids: this.ids,
      fr: this.fr,
      sc: Object.fromEntries(this.ids.map((id) => [id, scoreFrames(this.fr[id], this.N)])),
      stand: this.stand,
      knocked: this.knocked,
      aim: this.aimV,
      pow: this.powV,
      rollAt: this.rollAt,
      t0: this.t0,
      deadline: this.deadline,
      periods: [AIM_PERIOD, POW_PERIOD],
    };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
