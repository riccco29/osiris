import { Game } from '../game.js';
import { rnd, rndRange } from '../util.js';

const DT = 1 / 30;
const HALF = 62; // demi-largeur de la piste
const CTRL = [[330, 190], [780, 110], [1240, 170], [1470, 380], [1330, 600], [1000, 520], [820, 700], [450, 760], [170, 600], [150, 380]];

function buildTrack() {
  // Catmull-Rom fermé puis ré-échantillonnage à pas constant.
  const pts = [];
  const n = CTRL.length;
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i + n - 1) % n];
    const p1 = CTRL[i];
    const p2 = CTRL[(i + 1) % n];
    const p3 = CTRL[(i + 2) % n];
    for (let t = 0; t < 1; t += 1 / 24) {
      const t2 = t * t;
      const t3 = t2 * t;
      pts.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i % pts.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const L = cum.at(-1);
  const N = 480;
  const step = L / N;
  const out = [];
  let j = 0;
  for (let k = 0; k < N; k++) {
    const s = k * step;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]);
    const a = pts[j];
    const b = pts[(j + 1) % pts.length];
    out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return { pts: out, L, step, N };
}
const TRACK = buildTrack();

function at(s, d) {
  const { pts, L, step, N } = TRACK;
  const ss = ((s % L) + L) % L;
  const i = Math.floor(ss / step) % N;
  const f = ss / step - Math.floor(ss / step);
  const a = pts[i];
  const b = pts[(i + 1) % N];
  const x = a[0] + (b[0] - a[0]) * f;
  const y = a[1] + (b[1] - a[1]) * f;
  const tx = b[0] - a[0];
  const ty = b[1] - a[1];
  const m = Math.hypot(tx, ty) || 1;
  const nx = -ty / m;
  const ny = tx / m;
  return { x: x + nx * d * HALF, y: y + ny * d * HALF, ang: Math.atan2(ty, tx) };
}

export default class Race extends Game {
  static meta = {
    id: 'race',
    name: 'Course Turbo',
    emoji: '🏎️',
    tagline: 'Slalome entre les flaques d’huile, ramasse les turbos, gagne !',
    desc: 'Course de voitures vue du dessus sur un circuit fermé. Ta voiture accélère toute seule : gauche/droite pour changer de ligne, évite l’huile, fonce sur les flèches turbo et déclenche ton nitro au bon moment. Profite de l’aspiration derrière les autres !',
    rules: [
      'Maintiens ◀ ou ▶ pour déplacer ta voiture sur la largeur de la piste. Elle accélère automatiquement.',
      '🛢️ L’huile te ralentit, ⏩ les flèches te propulsent. Toucher les bords te freine.',
      'Le bouton 🔥 NITRO donne un gros coup de boost (3 par tour). Premier à finir les tours gagne !',
    ],
    min: 2,
    max: 4,
    color: '#ff4d6d',
    duration: '4 min',
    tags: ['course', 'action', 'duo'],
    bots: true,
  };

  start() {
    this.laps = this.rounds(3) + (this.factor < 1 ? 0 : 0);
    const { L } = TRACK;
    this.obst = [];
    for (let k = 0; k < 14; k++) {
      const s = (L * (k + 0.5)) / 14 + rndRange(-60, 60);
      this.obst.push({ s, d: rndRange(-0.7, 0.7), t: k % 3 === 0 ? 'b' : 'o' });
      if (k % 4 === 1) this.obst.push({ s: s + 120, d: -this.obst.at(-1).d, t: 'o' });
    }
    this.cars = this.players.map((p, i) => ({
      id: p.id,
      idx: i,
      s: -i * 55,
      d: ((i % 2) * 2 - 1) * 0.35,
      v: 0,
      st: 0,
      in: { st: 0, n: 0 },
      lap: 0,
      boost: 0,
      nitro: 0,
      nitros: 3,
      oil: 0,
      skill: p.bot ? this.byLevel(rndRange(0.7, 0.8), rndRange(0.86, 0.96), rndRange(0.97, 1.03)) : 1,
      fin: null,
      slip: 0,
    }));
    this.finished = [];
    this.phase = 'countdown';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4000;
    this.emitTv('track', this.trackData());
    this.sfx('start');
    this.after(4000, () => {
      this.phase = 'race';
      this.start0 = Date.now();
      this.loop = this.every(1000 / 30, () => this.tick());
      this.upd();
    });
    this.upd();
  }

  trackData() {
    return { pts: TRACK.pts.filter((_, i) => i % 2 === 0), half: HALF, obst: this.obst.map((o) => ({ ...at(o.s, o.d), t: o.t })), start: at(0, 0), laps: this.laps };
  }
  onTvSync() {
    if (this.obst) this.emitTv('track', this.trackData());
  }

  onAct(p, msg) {
    if (msg.a !== 'i') return;
    const c = this.cars?.find((x) => x.id === p.id);
    if (!c) return;
    c.in.st = msg.st < 0 ? -1 : msg.st > 0 ? 1 : 0;
    if (msg.n && c.nitros > 0 && c.nitro <= 0 && this.phase === 'race') {
      c.nitros--;
      c.nitro = 1.3;
      this.emitTv('sfx', 'whoosh');
      this.upd();
    }
  }

  botAI(c) {
    // regarde 220 unités devant : évite l'huile, vise les turbos
    let want = c.d;
    let best = 0;
    for (const o of this.obst) {
      let ds = ((o.s - c.s) % TRACK.L + TRACK.L) % TRACK.L;
      if (ds > 260 || ds < 20) continue;
      if (o.t === 'o' && Math.abs(o.d - c.d) < 0.45) {
        want = o.d > c.d ? Math.max(-0.9, o.d - 0.6) : Math.min(0.9, o.d + 0.6);
        best = 9;
      } else if (o.t === 'b' && best < 5 && Math.abs(o.d - c.d) < 0.9) {
        want = o.d;
        best = 5;
      }
    }
    if (Math.abs(want - c.d) < 0.06) c.in.st = 0;
    else c.in.st = want > c.d ? 1 : -1;
    if (c.nitros > 0 && c.nitro <= 0 && Math.random() < 0.012 && Math.abs(c.in.st) === 0) this.onAct({ id: c.id }, { a: 'i', st: 0, n: 1 });
  }

  tick() {
    if (this.phase !== 'race') return;
    const { L } = TRACK;
    for (const c of this.cars) {
      if (c.fin !== null) continue;
      if (this.isBot(c.id)) this.botAI(c);
      c.d += c.in.st * 1.55 * DT + (c.slip > 0 ? Math.sin(Date.now() / 60 + c.idx) * 0.03 : 0);
      let scrape = false;
      if (c.d > 1) { c.d = 1; scrape = true; }
      if (c.d < -1) { c.d = -1; scrape = true; }
      let target = 330 * c.skill;
      if (c.boost > 0) { target *= 1.45; c.boost -= DT; }
      if (c.nitro > 0) { target *= 1.65; c.nitro -= DT; }
      if (c.oil > 0) { target *= 0.5; c.oil -= DT; c.slip = c.oil; }
      if (scrape) target *= 0.55;
      // aspiration
      for (const o of this.cars) {
        if (o === c) continue;
        const ds = ((o.s - c.s) % L + L) % L;
        if (ds > 10 && ds < 170 && Math.abs(o.d - c.d) < 0.45) target *= 1.07;
      }
      c.v += Math.max(-520 * DT, Math.min(260 * DT, target - c.v));
      // obstacles
      for (const o of this.obst) {
        const ds = ((c.s - o.s) % L + L) % L;
        if ((ds < 30 || ds > L - 30) && Math.abs(o.d - c.d) < 0.3) {
          if (o.t === 'o' && c.oil <= 0) { c.oil = 1.1; this.emitTv('sfx', 'bad'); }
          else if (o.t === 'b' && c.boost <= 0) { c.boost = 1.4; this.emitTv('sfx', 'ok'); }
        }
      }
      c.s += c.v * DT;
      if (c.s >= (c.lap + 1) * L) {
        c.lap++;
        c.nitros = Math.min(3, c.nitros + 1);
        if (c.lap >= this.laps) {
          c.fin = (Date.now() - this.start0) / 1000;
          this.finished.push(c.id);
          this.emitTv('sfx', 'win');
          this.upd();
        }
      }
    }
    // collisions voiture-voiture
    for (let i = 0; i < this.cars.length; i++) for (let j = i + 1; j < this.cars.length; j++) {
      const a = this.cars[i];
      const b = this.cars[j];
      const ds = Math.abs(((a.s - b.s) % L + 1.5 * L) % L - 0.5 * L);
      if (ds < 40 && Math.abs(a.d - b.d) < 0.38) {
        const dir = a.d >= b.d ? 1 : -1;
        a.d += 0.05 * dir;
        b.d -= 0.05 * dir;
        a.v *= 0.97;
        b.v *= 0.97;
      }
    }
    this.emitTv('tick', {
      c: this.cars.map((c) => {
        const p = at(c.s, c.d);
        return [c.idx, Math.round(p.x), Math.round(p.y), Math.round(p.ang * 100) / 100, Math.round(c.v), (c.boost > 0 ? 1 : 0) + (c.nitro > 0 ? 2 : 0) + (c.oil > 0 ? 4 : 0), Math.min(this.laps, c.lap + 1), c.nitros, c.fin !== null ? 1 : 0, Math.round(c.s)];
      }),
    });
    const all = this.cars.every((c) => c.fin !== null);
    if (all || (this.finished.length && Date.now() - this.firstFin > 15000)) this.endRace();
    if (this.finished.length === 1 && !this.firstFin) this.firstFin = Date.now();
  }

  endRace() {
    if (this.phase !== 'race') return;
    this.cancel(this.loop);
    this.phase = 'over';
    const order = [...this.cars].sort((a, b) => (a.fin ?? 1e9) - (b.fin ?? 1e9) || b.s - a.s);
    const rows = order.map((c, i) => ({ id: c.id, score: Math.round(c.fin ? c.fin * 10 : 0) / 10, note: c.fin ? `${c.fin.toFixed(1)} s` : 'non arrivé' }));
    // le classement est par ordre d'arrivée : on met en « score » une valeur décroissante
    const ranked = rows.map((r, i) => ({ ...r, score: rows.length - i }));
    this.sfx('win');
    this.upd();
    this.after(3500, () => this.finish(ranked.map((r, i) => ({ ...r, note: rows[i].note })), { title: 'Course Turbo — classement', strict: true }));
  }

  common() {
    return { phase: this.phase, laps: this.laps, t0: this.t0, deadline: this.deadline, finished: this.finished, order: this.ids, idx: Object.fromEntries(this.cars.map((c) => [c.id, c.idx])) };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const c = this.cars.find((x) => x.id === p.id);
    return { ...this.common(), me: c?.idx, nitros: c?.nitros ?? 0, lap: c ? Math.min(this.laps, c.lap + 1) : 1 };
  }
}

export { rnd };
