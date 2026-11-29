import { Game } from '../game.js';
import { rndRange } from '../util.js';

const DIST = 400;
const A = [0, 24, 19, 15, 12];
const RATE = [0, 0.95, 0.8, 0.68, 0];

export default class Drag extends Game {
  static meta = {
    id: 'drag',
    name: 'Drag Race',
    emoji: '🚦',
    tagline: 'Réflexes au feu vert, passages de vitesse au rapport parfait.',
    desc: 'Duel de dragsters sur 400 mètres. Démarre pile au feu vert (pas avant !), puis passe les 3 vitesses quand l’aiguille du compte-tours est dans la zone verte. Un passage parfait donne un coup de boost !',
    rules: [
      'Attends le feu VERT puis appuie pour démarrer. Trop tôt = faux départ et pénalité !',
      'Appuie sur SHIFT quand l’aiguille est dans la zone verte pour passer la vitesse supérieure (3 passages).',
      'Pas assez tôt, tu perds de la puissance ; trop tard, le moteur sature. Meilleur temps = victoire du duel !',
    ],
    min: 2,
    max: 2,
    color: '#ffb703',
    duration: '3 min',
    tags: ['course', 'action', 'duo'],
    bots: true,
  };

  start() {
    this.total = this.factor < 1 ? 1 : this.factor > 1 ? 5 : 3;
    this.wins = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.raceNo = 0;
    this.nextRace();
  }

  nextRace() {
    this.raceNo++;
    this.cars = Object.fromEntries(this.ids.map((id) => [id, { gear: 1, r0: 0, tg: 0, v: 0, d: 0, launched: false, rt: null, fs: false, lock: 0, boost: 0, fin: null, msg: '', skill: this.isBot(id) ? this.byLevel(rndRange(0.66, 0.78), rndRange(0.78, 0.95), rndRange(0.93, 1)) : 1, shifts: 0 }]));
    this.lights = 0;
    this.green = false;
    this.greenAt = 0;
    this.phase = 'stage';
    this.t0 = Date.now();
    this.deadline = this.t0 + 2200;
    this.after(2200, () => this.light());
    this.upd();
  }

  light() {
    this.phase = 'lights';
    this.lights = 1;
    this.sfx('tick');
    this.upd();
    this.after(750, () => { this.lights = 2; this.sfx('tick'); this.upd(); });
    this.after(1500, () => { this.lights = 3; this.sfx('tick'); this.upd(); });
    this.after(1500 + rndRange(900, 2200), () => this.goGreen());
  }

  goGreen() {
    this.green = true;
    this.greenAt = Date.now();
    this.phase = 'go';
    this.sfx('start');
    this.loop = this.every(33, () => this.tick());
    for (const p of this.players) if (p.bot) {
      const c = this.cars[p.id];
      this.after(rndRange(220, 380) / 1, () => this.tap(p));
      void c;
    }
    this.upd();
  }

  rpm(c, now = Date.now()) {
    if (!c.launched) return 0;
    if (c.gear >= 4) return 0.8;
    return Math.min(1.1, c.r0 + (RATE[c.gear] * (now - c.tg)) / 1000);
  }

  onAct(p, msg) {
    if (msg.a === 'tap') this.tap(p);
  }

  tap(p) {
    const c = this.cars[p.id];
    const now = Date.now();
    if (this.phase === 'lights') {
      if (!c.fs) {
        c.fs = true;
        c.lock = now + 700;
        c.msg = 'FAUX DÉPART ! (+0,8 s)';
        this.sfx('buzz');
        this.upd();
      }
      return;
    }
    if (this.phase !== 'go' || c.fin !== null || now < c.lock) return;
    if (!c.launched) {
      c.launched = true;
      c.rt = (now - this.greenAt) / 1000;
      c.gear = 1;
      c.r0 = 0;
      c.tg = now;
      c.msg = c.rt < 0.22 ? 'Départ éclair ! ⚡' : c.rt < 0.45 ? 'Bon départ' : 'Départ mou…';
      c.boost = c.rt < 0.22 ? 1.2 : 0;
      this.sfx('whoosh');
      this.upd();
      if (p.bot) this.botShift(p);
      return;
    }
    if (c.gear >= 4) return;
    const r = this.rpm(c, now);
    let q;
    if (r < 0.55) { q = 'trop tôt'; c.v *= 0.93; c.r0 = 0.2; }
    else if (r < 0.78) { q = 'ok'; c.r0 = 0.28; }
    else if (r <= 0.96) { q = 'PARFAIT !'; c.boost = 1.5; c.r0 = 0.35; this.sfx('ok'); }
    else { q = 'trop tard'; c.v *= 0.97; c.r0 = 0.28; }
    c.gear++;
    c.shifts++;
    c.tg = now;
    c.msg = `Rapport ${c.gear - 1}→${c.gear} : ${q}`;
    this.upd();
    if (p.bot) this.botShift(p);
  }

  botShift(p) {
    const c = this.cars[p.id];
    if (c.gear >= 4) return;
    const target = 0.82 + (c.skill - 0.78) * 0.5 + rndRange(-0.04, 0.04);
    const need = Math.max(0, ((target - c.r0) / RATE[c.gear]) * 1000);
    this.after(need, () => this.tap(p));
  }

  tick() {
    if (this.phase !== 'go') return;
    const dt = 0.033;
    const now = Date.now();
    for (const id of this.ids) {
      const c = this.cars[id];
      if (c.fin !== null || !c.launched) continue;
      let r = this.rpm(c, now);
      if (c.gear < 4 && r >= 1.0) {
        // régime maximal : passage forcé et pénalisant
        c.gear++;
        c.r0 = 0.3;
        c.tg = now;
        c.v *= 0.9;
        c.msg = 'Moteur noyé ! 💥';
        r = 0.3;
        this.upd();
      }
      const f = r < 0.9 ? 0.5 + (0.5 * r) / 0.9 : r <= 0.96 ? 1 : 0.5;
      const a = A[c.gear] * f * (c.boost > 0 ? 1.3 : 1) - 0.0016 * c.v * c.v;
      c.v += a * dt;
      c.boost -= dt;
      c.d += c.v * dt;
      if (c.d >= DIST) {
        c.fin = (now - this.greenAt) / 1000 + (c.fs ? 0.8 : 0);
        this.sfx('win');
        this.upd();
      }
    }
    this.emitTv('tick', this.ids.map((id) => [Math.round(this.cars[id].d * 10) / 10, Math.round(this.cars[id].v * 10) / 10, this.cars[id].gear, Math.round(this.rpm(this.cars[id], now) * 100) / 100]));
    const fins = this.ids.filter((id) => this.cars[id].fin !== null).length;
    if (fins === this.ids.length || (fins && now - this.firstFinAt(now) > 6000) || now - this.greenAt > 30000) this.endRace();
  }

  firstFinAt() {
    const f = this.ids.map((id) => this.cars[id].fin).filter((x) => x !== null);
    return this.greenAt + Math.min(...f) * 1000;
  }

  endRace() {
    if (this.phase !== 'go') return;
    this.cancel(this.loop);
    this.clearTimers();
    const t = (id) => this.cars[id].fin ?? 99;
    const [a, b] = this.ids;
    const winner = t(a) === t(b) ? null : t(a) < t(b) ? a : b;
    if (winner) this.wins[winner]++;
    this.winnerRace = winner;
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 5000;
    this.upd();
    this.after(5000, () => {
      const need = Math.ceil(this.total / 2);
      const champ = this.ids.find((id) => this.wins[id] >= need);
      if (champ || this.raceNo >= this.total) {
        const rows = this.ids.map((id) => ({ id, score: this.wins[id], note: `meilleur temps ${this.best(id)}` })).sort((x, y) => y.score - x.score);
        return this.finish(rows, { title: 'Drag Race — résultats' });
      }
      this.nextRace();
    });
  }

  best(id) {
    return '';
  }

  common() {
    return {
      phase: this.phase,
      lights: this.lights,
      green: this.green,
      raceNo: this.raceNo,
      total: this.total,
      wins: this.wins,
      order: this.ids,
      winnerRace: this.winnerRace,
      t0: this.t0,
      deadline: this.deadline,
      cars: Object.fromEntries(this.ids.map((id) => [id, { gear: this.cars[id].gear, r0: this.cars[id].r0, tg: this.cars[id].tg, launched: this.cars[id].launched, rt: this.cars[id].rt, fs: this.cars[id].fs, fin: this.cars[id].fin, msg: this.cars[id].msg, rate: RATE[this.cars[id].gear] }])),
    };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}
