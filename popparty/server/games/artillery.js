import { Game } from '../game.js';
import { rnd, rndRange, shuffle } from '../util.js';

const W = 800; // colonnes de terrain (1 colonne = 2 unités)
const WORLD = 1600;
const TURN_MS = 40000;
const G = 520;
const WEAPONS = { shell: { r: 46, dmg: 38, label: 'Obus' }, big: { r: 82, dmg: 62, label: 'Gros obus' }, triple: { r: 34, dmg: 26, label: 'Triple tir' } };

function makeTerrain() {
  const a1 = rndRange(60, 110);
  const a2 = rndRange(30, 60);
  const a3 = rndRange(10, 25);
  const p1 = rndRange(0, 6.28);
  const p2 = rndRange(0, 6.28);
  const p3 = rndRange(0, 6.28);
  return Array.from({ length: W }, (_, i) => {
    const x = i / W;
    return Math.max(70, Math.min(560, 280 + a1 * Math.sin(x * 6.28 * 1.1 + p1) + a2 * Math.sin(x * 6.28 * 2.6 + p2) + a3 * Math.sin(x * 6.28 * 6 + p3)));
  });
}

export default class Artillery extends Game {
  static meta = {
    id: 'artillery',
    name: 'Artillerie',
    emoji: '💣',
    tagline: 'Angle, puissance, vent : creuse le terrain et détruis l’autre char.',
    desc: 'Duel d’artillerie façon Worms : règle l’angle et la puissance de ton canon en tenant compte du vent, puis tire ! Chaque explosion creuse un cratère dans le terrain. Trois armes : obus, gros obus et triple tir (munitions limitées).',
    rules: [
      'À ton tour, règle ton ANGLE et ta PUISSANCE avec les curseurs (le canon bouge en direct sur la TV).',
      'Le vent dévie les obus ! Choisis ton arme : 🔹 obus, 💣 gros obus (2), 🔱 triple tir (2).',
      'Tu peux avancer un peu avant de tirer. Chaque tank a 100 PV : dernier survivant gagne !',
    ],
    min: 2,
    max: 4,
    color: '#8d5a3b',
    duration: '6 min',
    tags: ['strategie', 'action', 'duo'],
    bots: true,
  };

  start() {
    this.terrain = makeTerrain();
    const n = this.players.length;
    const slots = shuffle(Array.from({ length: n }, (_, i) => i));
    this.tanks = this.players.map((p, i) => {
      const x = Math.round(((slots[i] + 0.5) / n) * WORLD);
      return { id: p.id, idx: i, x, hp: 100, angle: x < WORLD / 2 ? 55 : 125, power: 55, ammo: { big: 2, triple: 2 }, weapon: 'shell', fuel: 0, alive: true };
    });
    this.out = [];
    this.turn = rnd(n);
    this.wind = 0;
    this.phase = 'aim';
    this.log = '';
    this.emitTv('terrain', { t: this.terrain });
    this.newTurn(true);
    this.sfx('start');
  }

  onTvSync() {
    if (this.terrain) this.emitTv('terrain', { t: this.terrain });
  }

  get cur() {
    return this.tanks[this.turn];
  }

  groundAt(x) {
    return this.terrain[Math.max(0, Math.min(W - 1, Math.floor(x / 2)))];
  }

  newTurn(first = false) {
    while (!this.tanks[this.turn].alive) this.turn = (this.turn + 1) % this.tanks.length;
    this.wind = Math.round(rndRange(-14, 14));
    this.cur.fuel = 150;
    this.phase = 'aim';
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.cancel(this.timer);
    this.timer = this.after(TURN_MS, () => this.fire(this.cur));
    if (this.player(this.cur.id).bot) this.botThink(() => this.botShot(), 1500, 2800);
    if (!first) this.sfx('whoosh');
    this.upd();
  }

  onAct(p, msg) {
    const t = this.tanks.find((x) => x.id === p.id);
    if (!t || t !== this.cur || this.phase !== 'aim') return;
    if (msg.a === 'aim') {
      t.angle = Math.max(5, Math.min(175, Number(msg.angle) || t.angle));
      t.power = Math.max(10, Math.min(100, Number(msg.power) || t.power));
      this.emitTv('aim', { idx: t.idx, angle: t.angle, power: t.power });
    } else if (msg.a === 'weapon') {
      const w = msg.w;
      if (w === 'shell' || (WEAPONS[w] && t.ammo[w] > 0)) { t.weapon = w; this.upd(); }
    } else if (msg.a === 'move') {
      const dir = msg.dir < 0 ? -1 : 1;
      if (t.fuel < 20) return;
      const nx = t.x + dir * 20;
      if (nx < 30 || nx > WORLD - 30) return;
      if (Math.abs(this.groundAt(nx) - this.groundAt(t.x)) > 40) return;
      t.x = nx;
      t.fuel -= 20;
      this.emitTv('aim', { idx: t.idx, angle: t.angle, power: t.power });
      this.upd();
    } else if (msg.a === 'fire') this.fire(t);
  }

  simulate(t, angle, power, wobble = 0) {
    const a = ((angle + wobble) * Math.PI) / 180;
    const sp = power * 7.2;
    let x = t.x + Math.cos(a) * 26;
    let y = this.groundAt(t.x) + 18 + Math.sin(a) * 26;
    let vx = Math.cos(a) * sp;
    let vy = Math.sin(a) * sp;
    const path = [[Math.round(x), Math.round(y)]];
    const dt = 0.012;
    for (let i = 0; i < 1500; i++) {
      vx += this.wind * 9 * dt;
      vy -= G * dt;
      x += vx * dt;
      y += vy * dt;
      if (i % 4 === 0) path.push([Math.round(x), Math.round(y)]);
      if (x < -50 || x > WORLD + 50 || y < -50) return { path, hit: null, x, y, out: true };
      for (const o of this.tanks) {
        if (o.alive && o !== t && Math.hypot(o.x - x, this.groundAt(o.x) + 12 - y) < 26) return { path, hit: [x, y], x, y, direct: o };
      }
      if (i > 12 && y <= this.groundAt(x)) return { path, hit: [x, y], x, y };
    }
    return { path, hit: null, x, y, out: true };
  }

  botShot() {
    const t = this.cur;
    const foes = this.tanks.filter((o) => o.alive && o !== t);
    const target = foes.sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
    let best = { d: Infinity, angle: 60, power: 60 };
    for (let k = 0; k < this.byLevel(12, 120, 400); k++) {
      const angle = t.x < target.x ? rndRange(25, 80) : rndRange(100, 155);
      const power = rndRange(25, 100);
      const r = this.simulate(t, angle, power);
      const d = r.hit ? Math.hypot(r.hit[0] - target.x, r.hit[1] - (this.groundAt(target.x))) : 9999;
      if (d < best.d) best = { d, angle, power };
    }
    t.angle = Math.round(best.angle + rndRange(-2.5, 2.5) * this.byLevel(3, 1, 0.3));
    t.power = Math.round(Math.min(100, best.power + rndRange(-3, 3) * this.byLevel(3, 1, 0.3)));
    this.emitTv('aim', { idx: t.idx, angle: t.angle, power: t.power });
    if (t.ammo.big > 0 && Math.random() < 0.25) t.weapon = 'big';
    else if (t.ammo.triple > 0 && Math.random() < 0.2) t.weapon = 'triple';
    this.after(700, () => this.fire(t));
  }

  fire(t) {
    if (this.phase !== 'aim' || t !== this.cur) return;
    this.cancel(this.timer);
    const w = t.weapon;
    if (w !== 'shell') t.ammo[w]--;
    const spec = WEAPONS[w];
    const wobbles = w === 'triple' ? [-5, 0, 5] : [0];
    const shots = [];
    const dmgLog = [];
    for (const wob of wobbles) {
      const r = this.simulate(t, t.angle, t.power, wob);
      const imp = r.hit ? { x: r.hit[0], y: r.hit[1], r: spec.r } : null;
      if (imp) {
        // cratère
        for (let c = Math.max(0, Math.floor((imp.x - imp.r) / 2)); c <= Math.min(W - 1, Math.ceil((imp.x + imp.r) / 2)); c++) {
          const dx = c * 2 - imp.x;
          const dy = Math.sqrt(Math.max(0, imp.r * imp.r - dx * dx));
          const low = imp.y - dy;
          if (this.terrain[c] > low) this.terrain[c] = Math.max(30, low);
        }
        for (const o of this.tanks) {
          if (!o.alive) continue;
          const d = Math.hypot(o.x - imp.x, this.groundAt(o.x) + 10 - imp.y);
          if (d < imp.r + 24) {
            const dmg = Math.round(spec.dmg * (1 - Math.min(1, d / (imp.r + 24)) * 0.6));
            o.hp = Math.max(0, o.hp - dmg);
            dmgLog.push(`${this.player(o.id).name} −${dmg}`);
          }
        }
      }
      shots.push({ path: r.path, imp });
    }
    // chute des tanks sur le terrain modifié
    for (const o of this.tanks) if (o.alive && o.hp <= 0) { o.alive = false; this.out.push(o.id); }
    this.log = `${this.player(t.id).name} tire (${spec.label}) ${dmgLog.length ? '→ ' + dmgLog.join(', ') : '→ rien touché'}`;
    this.emitTv('shot', { idx: t.idx, shots, terrain: this.terrain, hp: this.tanks.map((o) => o.hp), tx: this.tanks.map((o) => o.x) });
    this.phase = 'fly';
    const dur = 600 + Math.max(...shots.map((s) => s.path.length)) * 22 + 1100;
    this.t0 = Date.now();
    this.deadline = this.t0 + dur;
    this.sfx('shoot');
    this.upd();
    this.after(dur, () => {
      const alive = this.tanks.filter((o) => o.alive);
      if (alive.length <= 1) return this.end(alive[0]);
      this.turn = (this.turn + 1) % this.tanks.length;
      this.newTurn();
    });
  }

  end(winner) {
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    const order = winner ? [winner.id, ...[...this.out].reverse().filter((id) => id !== winner.id)] : [...this.out].reverse();
    const rows = order.map((id, i) => ({ id, score: this.players.length - i, note: i === 0 ? 'dernier survivant' : '' }));
    this.sfx('win');
    this.upd();
    this.after(4000, () => this.finish(rows, { title: 'Artillerie — résultats', strict: true }));
  }

  common() {
    return { phase: this.phase, turn: this.cur.id, wind: this.wind, tanks: this.tanks.map((t) => ({ id: t.id, idx: t.idx, x: t.x, hp: t.hp, angle: t.angle, power: t.power, alive: t.alive, weapon: t.weapon, ammo: t.ammo })), log: this.log, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const t = this.tanks.find((x) => x.id === p.id);
    return { ...this.common(), mine: this.cur.id === p.id && this.phase === 'aim', fuel: t?.fuel ?? 0 };
  }
}
