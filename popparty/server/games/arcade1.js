import { Arcade, DT, R, rng, best, rnd, pick } from './_arcade.js';

const TAGS = ['arcade', 'action', 'duo'];

// =====================================================================================================================
// SERPENTS (arène partagée)
// =====================================================================================================================
const SN = 20;
const SC = 30;
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

export class Snake extends Arcade {
  static meta = {
    id: 'snake',
    name: 'Serpents',
    emoji: '🐍',
    tagline: 'Mange des pommes, grandis, et piège l’autre serpent !',
    desc: 'Deux serpents dans la même arène : chaque pomme te fait grandir et accélère un peu le jeu. Si tu fonces dans un mur, dans l’autre serpent ou dans toi-même, tu as perdu ! Si personne ne tombe en 90 secondes, le plus grand gagne.',
    rules: [
      'Utilise les flèches ▲ ◀ ▼ ▶ pour tourner (tu avances tout seul).',
      '🍎 = +1 et tu grandis ; 🌟 = +3.',
      'Mur, serpent ou ta propre queue = éliminé. Le dernier en vie gagne ; sinon le plus long après 90 s.',
    ],
    min: 2,
    max: 2,
    color: '#66bb6a',
    duration: '2 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: SN * SC, h: SN * SC, shared: true, ctl: 'dpad' };
  limit = 90000;
  unit = 'pommes';

  init() {
    this.sn = [
      { body: [[3, 10], [2, 10], [1, 10]], dir: [1, 0], next: [1, 0], alive: true },
      { body: [[16, 10], [17, 10], [18, 10]], dir: [-1, 0], next: [-1, 0], alive: true },
    ];
    this.food = [];
    for (let i = 0; i < 3; i++) this.addFood();
    this.acc = 0;
  }

  free(x, y) {
    return !this.sn.some((s) => s.body.some(([bx, by]) => bx === x && by === y)) && !this.food.some((f) => f.x === x && f.y === y);
  }

  addFood() {
    for (let k = 0; k < 60; k++) {
      const x = rnd(SN);
      const y = rnd(SN);
      if (this.free(x, y)) return void this.food.push({ x, y, gold: Math.random() < 0.15 });
    }
  }

  input(s, msg) {
    if (msg.a !== 'dir' || !DIRS[msg.d]) return;
    const sn = this.sn[s];
    const d = DIRS[msg.d];
    if (d[0] === -sn.dir[0] && d[1] === -sn.dir[1]) return;
    sn.next = d;
  }

  botStep(s) {
    const sn = this.sn[s];
    if (!sn.alive) return;
    const [hx, hy] = sn.body[0];
    const lvl = this.botLevel;
    const occupied = new Set();
    for (const o of this.sn) for (const [x, y] of o.body.slice(0, -1)) occupied.add(x * 100 + y);
    const opts = Object.values(DIRS).filter((d) => !(d[0] === -sn.dir[0] && d[1] === -sn.dir[1]));
    const safe = opts.filter(([dx, dy]) => {
      const x = hx + dx;
      const y = hy + dy;
      return x >= 0 && y >= 0 && x < SN && y < SN && !occupied.has(x * 100 + y);
    });
    if (!safe.length) return;
    const area = (sx, sy) => {
      const seen = new Set([sx * 100 + sy]);
      const st = [[sx, sy]];
      while (st.length && seen.size < 60) {
        const [x, y] = st.pop();
        for (const [dx, dy] of Object.values(DIRS)) {
          const nx = x + dx;
          const ny = y + dy;
          const k = nx * 100 + ny;
          if (nx >= 0 && ny >= 0 && nx < SN && ny < SN && !occupied.has(k) && !seen.has(k)) {
            seen.add(k);
            st.push([nx, ny]);
          }
        }
      }
      return seen.size;
    };
    if (lvl === 0 && Math.random() < 0.3) return void (sn.next = pick(safe));
    const fd = (x, y) => Math.min(...this.food.map((f) => Math.abs(f.x - x) + Math.abs(f.y - y)), 99);
    const mv = best(safe, ([dx, dy]) => {
      const x = hx + dx;
      const y = hy + dy;
      let v = -fd(x, y);
      if (lvl >= 1) v += Math.min(area(x, y), 40) * 0.4;
      if (lvl === 2) {
        const o = this.sn[1 - s];
        const [ox, oy] = o.body[0];
        if (Math.abs(ox + o.next[0] - x) + Math.abs(oy + o.next[1] - y) <= 1) v -= 12; // évite la collision de têtes
      }
      return v;
    }, lvl === 0 ? 3 : 0.3);
    sn.next = mv;
  }

  step() {
    const iv = Math.max(3, 6 - Math.floor(Math.max(this.sn[0].body.length, this.sn[1].body.length) / 8));
    this.acc = (this.acc + 1) % iv;
    if (this.acc !== 0) return;
    const heads = this.sn.map((s) => {
      if (!s.alive) return null;
      s.dir = s.next;
      return [s.body[0][0] + s.dir[0], s.body[0][1] + s.dir[1]];
    });
    const eat = heads.map((h) => (h ? this.food.findIndex((f) => f.x === h[0] && f.y === h[1]) : -1));
    const dead = [false, false];
    for (let i = 0; i < 2; i++) {
      const h = heads[i];
      if (!h) {
        dead[i] = true;
        continue;
      }
      if (h[0] < 0 || h[1] < 0 || h[0] >= SN || h[1] >= SN) dead[i] = true;
      for (let j = 0; j < 2; j++) {
        const body = this.sn[j].body;
        // la queue se déplace en même temps (sauf si le serpent mange)
        const cells = eat[j] >= 0 || !this.sn[j].alive ? body : body.slice(0, -1);
        if (cells.some(([x, y]) => x === h[0] && y === h[1])) dead[i] = true;
      }
      if (heads[1 - i] && heads[1 - i][0] === h[0] && heads[1 - i][1] === h[1]) dead[i] = true;
    }
    for (let i = 0; i < 2; i++) {
      const s = this.sn[i];
      if (!s.alive) continue;
      if (dead[i]) {
        s.alive = false;
        continue;
      }
      s.body.unshift(heads[i]);
      if (eat[i] >= 0) {
        const f = this.food[eat[i]];
        this.sc[i] += f.gold ? 3 : 1;
        if (f.gold) for (let k = 0; k < 2; k++) s.body.push([...s.body.at(-1)]);
        this.sfxTo(this.pl(i), 'eat');
      } else s.body.pop();
    }
    // on remplace les pommes mangées
    const eaten = new Set(eat.filter((k, i) => k >= 0 && !dead[i]));
    if (eaten.size) {
      this.food = this.food.filter((_, k) => !eaten.has(k));
      while (this.food.length < 3) {
        const n = this.food.length;
        this.addFood();
        if (this.food.length === n) break;
      }
    }
    if (dead[0] || dead[1]) {
      this.sfxAll('crash');
      const [a, b] = this.sn.map((s) => s.body.length);
      if (dead[0] && dead[1]) return this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? 'Les deux serpents se percutent : égalité !' : 'Collision frontale : le plus long gagne !');
      const w = dead[0] ? 1 : 0;
      this.conclude(w, `${this.name(1 - w)} s’écrase : ${this.name(w)} gagne !`);
    }
  }

  timeUp() {
    const [a, b] = this.sn.map((s) => s.body.length);
    this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? `Égalité : ${a} cases !` : `${this.name(a > b ? 0 : 1)} est le plus long (${Math.max(a, b)} cases) !`);
  }

  hud(s) {
    return `${this.sn[s].body.length} cases`;
  }

  scene() {
    const out = [['r', 0, 0, SN * SC, SN * SC, '#0d1b2a']];
    for (let i = 0; i < SN; i++) for (let j = 0; j < SN; j++) if ((i + j) % 2) out.push(['r', i * SC, j * SC, SC, SC, '#ffffff08']);
    for (const f of this.food) out.push(['e', f.x * SC + SC / 2, f.y * SC + SC / 2 + 2, SC - 4, f.gold ? '🌟' : '🍎']);
    this.sn.forEach((s, i) => {
      const c = s.alive ? this.col(i) : '#555a73';
      s.body.forEach(([x, y], k) => out.push(['r', x * SC + 2, y * SC + 2, SC - 4, SC - 4, k === 0 ? '#ffffff' : c]));
      const [x, y] = s.body[0];
      out.push(['c', x * SC + SC / 2, y * SC + SC / 2, SC / 2 - 4, c]);
    });
    return out;
  }
}

// =====================================================================================================================
// OISEAU (type Flappy, course)
// =====================================================================================================================
const FW = 400;
const FH = 600;
const PIPE_GAP = 175;
const PIPE_SP = 220;

export class Flappy extends Arcade {
  static meta = {
    id: 'flappy',
    name: 'Oiseau',
    emoji: '🐤',
    tagline: 'Bats des ailes entre les tuyaux, plus loin que l’autre !',
    desc: 'Chacun son oiseau, le même parcours ! Tape pour battre des ailes et passer dans les trous entre les tuyaux. Tu touches un tuyau, le sol ou le plafond : tu es éliminé. Le plus grand nombre de tuyaux franchis gagne.',
    rules: [
      'Tape pour faire monter ton oiseau, relâche pour le laisser tomber.',
      'Passe entre les tuyaux : +1 point par tuyau franchi.',
      'Les deux joueurs volent en même temps sur le même parcours. Le meilleur score gagne.',
    ],
    min: 2,
    max: 2,
    color: '#fdd835',
    duration: '2 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: FW, h: FH, shared: false, ctl: 'tap' };
  limit = 100000;
  unit = 'tuyaux';

  init() {
    const r = rng(Date.now());
    this.gaps = Array.from({ length: 200 }, (_, i) => (i ? 170 + r() * 260 : 300));
    this.b = [0, 1].map(() => ({ y: 300, vy: 0, dist: 0, alive: true, t: 0, go: false }));
  }

  input(s, msg) {
    if (msg.a !== 'tap') return;
    const b = this.b[s];
    if (!b.alive) return;
    b.go = true;
    b.vy = -430;
    this.sfxTo(this.pl(s), 'jump');
  }

  /** Indice du prochain tuyau devant l'oiseau. */
  nextPipe(b) {
    const bx = b.dist + 90;
    return Math.max(0, Math.ceil((bx - 32 - 420) / PIPE_SP));
  }

  botStep(s) {
    const b = this.b[s];
    if (!b.alive) return;
    if (!b.go) return void (this.clock > 0.6 + s * 0.2 && this.input(s, { a: 'tap' }));
    const i = this.nextPipe(b);
    const target = this.gaps[i] + this.byLevel(28, 20, 14);
    if (b.y > target && b.vy > -60 && Math.random() < this.byLevel(0.5, 0.8, 1)) this.input(s, { a: 'tap' });
  }

  step() {
    for (let s = 0; s < 2; s++) {
      const b = this.b[s];
      if (!b.alive) continue;
      if (!b.go) {
        b.y = 300 + Math.sin(this.clock * 5) * 8; // l'oiseau flotte jusqu'au premier battement d'ailes
        continue;
      }
      b.t += DT;
      b.vy += 1500 * DT;
      b.y += b.vy * DT;
      b.dist += (170 + Math.min(70, this.sc[s] * 3)) * DT;
      const bx = b.dist + 90;
      let hit = b.y < 14 || b.y > FH - 30;
      for (let i = Math.max(0, this.nextPipe(b) - 1); i <= this.nextPipe(b) + 1 && !hit; i++) {
        const px = 420 + i * PIPE_SP;
        if (Math.abs(bx - px) < 32 + 14) {
          const g = this.gaps[i];
          if (b.y - 14 < g - PIPE_GAP / 2 || b.y + 14 > g + PIPE_GAP / 2) hit = true;
        }
      }
      this.sc[s] = Math.max(0, Math.floor((bx - 32 - 420) / PIPE_SP) + 1);
      if (hit) {
        b.alive = false;
        b.deadAt = this.clock;
        this.sfxTo(this.pl(s), 'crash');
      }
    }
    if (this.b.every((x) => !x.alive)) {
      const [a, c] = this.sc;
      let w = a === c ? (this.b[0].t === this.b[1].t ? null : this.b[0].t > this.b[1].t ? 0 : 1) : a > c ? 0 : 1;
      this.conclude(w, w == null ? 'Égalité parfaite !' : `${this.name(w)} vole le plus loin (${this.sc[w]}) !`);
    }
  }

  hud(s) {
    return `${this.sc[s]}${this.b[s].alive ? '' : ' 💥'}`;
  }

  scene(s) {
    const b = this.b[s];
    const out = [['r', 0, 0, FW, FH, '#5ec8f2'], ['r', 0, FH - 24, FW, 24, '#8d6e3f'], ['r', 0, FH - 24, FW, 6, '#6aa84f']];
    const i0 = Math.max(0, this.nextPipe(b) - 1);
    for (let i = i0; i < i0 + 4; i++) {
      const x = 420 + i * PIPE_SP - b.dist - 32;
      const g = this.gaps[i];
      out.push(['r', R(x), 0, 64, R(g - PIPE_GAP / 2), '#43a047'], ['r', R(x - 4), R(g - PIPE_GAP / 2 - 22), 72, 22, '#2e7d32']);
      out.push(['r', R(x), R(g + PIPE_GAP / 2), 64, FH, '#43a047'], ['r', R(x - 4), R(g + PIPE_GAP / 2), 72, 22, '#2e7d32']);
    }
    out.push(['e', 90, R(b.y), 40, b.alive ? '🐤' : '💥'], ['t', FW / 2, 70, 64, '#fff', String(this.sc[s])]);
    if (!b.go && b.alive) out.push(['t', FW / 2, 400, 34, '#fff', '👆 Tape pour voler !']);
    return out;
  }
}

// =====================================================================================================================
// ESQUIVE (météores)
// =====================================================================================================================
const DW = 400;
const DH = 600;
const SHIP_Y = 540;

export class Dodge extends Arcade {
  static meta = {
    id: 'dodge',
    name: 'Esquive',
    emoji: '☄️',
    tagline: 'Évite les météores : survis plus longtemps que l’autre !',
    desc: 'Pilote ta fusée tout en bas et évite la pluie de météores, la même pour les deux joueurs. Tu as 3 vies, et la pluie s’intensifie ! Celui qui survit le plus longtemps gagne.',
    rules: [
      'Garde ◀ ou ▶ appuyé pour déplacer ta fusée.',
      'Un météore te touche : −1 vie (3 vies), puis quelques instants d’invincibilité.',
      'Le plus long survivant gagne (le score est le temps de survie).',
    ],
    min: 2,
    max: 2,
    color: '#ff7043',
    duration: '2 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: DW, h: DH, shared: false, ctl: 'lr' };
  limit = 90000;
  unit = 'dixièmes de s';

  init() {
    const r = rng(Date.now() + 7);
    this.ev = [];
    for (let t = 1; t < 95; ) {
      this.ev.push({ t, x: 24 + r() * (DW - 48), vy: 230 + t * 3.2 + r() * 70, r: 16 + r() * 12 });
      t += Math.max(0.22, 0.85 - t * 0.011) * (0.6 + r() * 0.8);
    }
    this.p = [0, 1].map(() => ({ x: DW / 2, d: 0, lives: 3, inv: 0, alive: true, ms: [], k: 0, t: 0 }));
  }

  input(s, msg) {
    if (msg.a === 'dir') this.p[s].d = Math.max(-1, Math.min(1, Number(msg.d) || 0));
  }

  botStep(s) {
    const p = this.p[s];
    if (!p.alive) return;
    const reach = Math.random() < this.byLevel(0.55, 0.85, 1);
    let danger = null;
    let dd = Infinity;
    for (const m of p.ms) {
      const dy = SHIP_Y - m.y;
      if (dy > -20 && dy < 260 && Math.abs(m.x - p.x) < m.r + 46 && dy < dd) {
        dd = dy;
        danger = m;
      }
    }
    if (danger && reach) p.d = danger.x < p.x ? (p.x > DW - 60 ? -1 : 1) : p.x < 60 ? 1 : -1;
    else if (!danger) p.d = Math.abs(p.x - DW / 2) < 20 ? 0 : p.x < DW / 2 ? 1 : -1;
  }

  step() {
    this.p.forEach((p, s) => {
      if (!p.alive) return;
      p.t += DT;
      this.sc[s] = Math.round(p.t * 10);
      p.x = Math.max(22, Math.min(DW - 22, p.x + p.d * 330 * DT));
      p.inv = Math.max(0, p.inv - DT);
      while (this.ev[p.k] && this.ev[p.k].t <= p.t) p.ms.push({ ...this.ev[p.k++], y: -30 });
      for (const m of p.ms) {
        m.y += m.vy * DT;
        if (!p.inv && Math.abs(m.y - SHIP_Y) < m.r + 14 && Math.abs(m.x - p.x) < m.r + 12) {
          p.lives--;
          p.inv = 1.4;
          m.y = 9999;
          this.sfxTo(this.pl(s), 'crash');
          if (p.lives <= 0) p.alive = false;
        }
      }
      p.ms = p.ms.filter((m) => m.y < DH + 40);
    });
    if (this.p.every((p) => !p.alive)) {
      const [a, b] = this.sc;
      this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? 'Égalité parfaite !' : `${this.name(a > b ? 0 : 1)} survit le plus longtemps !`);
    }
  }

  hud(s) {
    const p = this.p[s];
    return p.alive ? `${'❤️'.repeat(p.lives)} ${(p.t).toFixed(1)}s` : `💥 ${p.t.toFixed(1)}s`;
  }

  scene(s) {
    const p = this.p[s];
    const out = [['r', 0, 0, DW, DH, '#0a0f2e']];
    for (let i = 0; i < 24; i++) out.push(['c', (i * 97) % DW, (i * 53 + this.clock * 40 * (1 + (i % 3))) % DH, 1.4, '#ffffff66']);
    for (const m of p.ms) out.push(['e', R(m.x), R(m.y), R(m.r * 2.2), '☄️']);
    if (p.alive && (p.inv <= 0 || Math.floor(this.clock * 12) % 2)) out.push(['e', R(p.x), SHIP_Y, 46, '🚀']);
    if (!p.alive) out.push(['e', R(p.x), SHIP_Y, 56, '💥']);
    return out;
  }
}

// =====================================================================================================================
// PIÈCES (attrape ce qui tombe)
// =====================================================================================================================
const CW = 400;
const CH = 600;

export class Coins extends Arcade {
  static meta = {
    id: 'coins',
    name: 'Pluie de pièces',
    emoji: '💰',
    tagline: 'Rattrape les pièces et les diamants, évite les bombes !',
    desc: 'Glisse ton doigt pour déplacer ton panier et rattraper ce qui tombe du ciel : 💰 = 1 point, 💎 = 5 points, mais 💣 = −3 points ! Même pluie pour les deux joueurs, 45 secondes chrono.',
    rules: [
      'Glisse ton doigt sur la zone du bas pour déplacer ton panier 🧺.',
      '💰 +1 · 💎 +5 · 💣 −3 (n’attrape pas les bombes !).',
      'Le plus haut score après 45 secondes gagne.',
    ],
    min: 2,
    max: 2,
    color: '#ffca28',
    duration: '1 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: CW, h: CH, shared: false, ctl: 'slide' };
  limit = 45000;
  unit = 'pts';

  init() {
    const r = rng(Date.now() + 11);
    this.ev = [];
    for (let t = 0.8; t < 46; t += 0.32 + r() * 0.3) {
      const k = r();
      this.ev.push({ t, x: 24 + r() * (CW - 48), vy: 220 + t * 2.4 + r() * 60, kind: k < 0.66 ? 'c' : k < 0.82 ? 'g' : 'b' });
    }
    this.p = [0, 1].map(() => ({ x: CW / 2, tx: CW / 2, ms: [], k: 0, stun: 0, pop: null }));
  }

  input(s, msg) {
    if (msg.a === 'x') this.p[s].tx = Math.max(30, Math.min(CW - 30, Number(msg.v) * CW));
  }

  botStep(s) {
    const p = this.p[s];
    let tgt = null;
    for (const m of p.ms) if (m.kind !== 'b' && m.y > 80 && m.y < 520 && (!tgt || m.y > tgt.y)) tgt = m;
    const reach = Math.random() < this.byLevel(0.4, 0.75, 0.95);
    if (tgt && reach) {
      let x = tgt.x + (Math.random() - 0.5) * this.byLevel(60, 24, 8);
      // évite une bombe sur la trajectoire
      const bomb = p.ms.find((m) => m.kind === 'b' && m.y > 300 && Math.abs(m.x - x) < 44);
      if (bomb && this.botLevel > 0) x += bomb.x < x ? 50 : -50;
      p.tx = Math.max(30, Math.min(CW - 30, x));
    }
  }

  step() {
    this.p.forEach((p, s) => {
      p.stun = Math.max(0, p.stun - DT);
      const dx = p.tx - p.x;
      p.x += Math.max(-650 * DT, Math.min(650 * DT, dx)) * (p.stun ? 0.3 : 1);
      while (this.ev[p.k] && this.ev[p.k].t <= this.clock) p.ms.push({ ...this.ev[p.k++], y: -20 });
      for (const m of p.ms) {
        m.y += m.vy * DT;
        if (m.y > 515 && m.y < 575 && Math.abs(m.x - p.x) < 48 && !m.got) {
          m.got = true;
          m.y = 9999;
          const v = m.kind === 'c' ? 1 : m.kind === 'g' ? 5 : -3;
          this.sc[s] = Math.max(0, this.sc[s] + v);
          p.pop = { t: this.clock, v };
          if (m.kind === 'b') {
            p.stun = 1;
            this.sfxTo(this.pl(s), 'crash');
          } else this.sfxTo(this.pl(s), m.kind === 'g' ? 'sparkle' : 'coin');
        }
      }
      p.ms = p.ms.filter((m) => m.y < CH + 30);
    });
  }

  scene(s) {
    const p = this.p[s];
    const out = [['r', 0, 0, CW, CH, '#12234d'], ['r', 0, CH - 10, CW, 10, '#2e3b72']];
    for (const m of p.ms) out.push(['e', R(m.x), R(m.y), 40, m.kind === 'c' ? '💰' : m.kind === 'g' ? '💎' : '💣']);
    out.push(['e', R(p.x), 548, 64, p.stun ? '😵' : '🧺']);
    if (p.pop && this.clock - p.pop.t < 0.8) out.push(['t', R(p.x), R(500 - (this.clock - p.pop.t) * 60), 34, p.pop.v > 0 ? '#ffd166' : '#ff4d6d', p.pop.v > 0 ? `+${p.pop.v}` : String(p.pop.v)]);
    out.push(['t', CW / 2, 50, 56, '#ffffffaa', String(this.sc[s])]);
    return out;
  }
}

// =====================================================================================================================
// TOUR (empilement)
// =====================================================================================================================
const TW = 360;
const TH = 600;
const BH = 26;

export class Stack extends Arcade {
  static meta = {
    id: 'stack',
    name: 'Tour infinie',
    emoji: '🏗️',
    tagline: 'Empile les blocs pile au bon endroit !',
    desc: 'Un bloc glisse de gauche à droite : tape au bon moment pour le poser sur la tour. Ce qui dépasse est coupé, et la tour rétrécit ! Un placement parfait garde toute la largeur. Quand tu rates complètement, c’est fini. La plus haute tour gagne.',
    rules: [
      'Tape pour lâcher le bloc qui glisse : la partie qui dépasse tombe.',
      'Placement parfait (à quelques pixels) : le bloc garde sa taille et tu gagnes un bonus.',
      'Si tu rates entièrement la tour, ta partie est finie. La plus haute tour gagne.',
    ],
    min: 2,
    max: 2,
    color: '#ab47bc',
    duration: '2 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: TW, h: TH, shared: false, ctl: 'tap' };
  limit = 100000;
  unit = 'étages';

  init() {
    this.t = [0, 1].map(() => ({ blocks: [{ x: 70, w: 220 }], cur: { x: 0, w: 220, dir: 1 }, over: false, combo: 0, perfects: 0 }));
  }

  speed(s) {
    return Math.min(400, 150 + 9 * this.t[s].blocks.length);
  }

  input(s, msg) {
    if (msg.a !== 'tap') return;
    const t = this.t[s];
    if (t.over) return;
    const top = t.blocks.at(-1);
    const cur = t.cur;
    const lo = Math.max(cur.x, top.x);
    const hi = Math.min(cur.x + cur.w, top.x + top.w);
    if (hi - lo <= 0) {
      t.over = true;
      this.sfxTo(this.pl(s), 'crash');
      return void this.checkEnd();
    }
    let nb;
    if (Math.abs(cur.x - top.x) <= 5) {
      nb = { x: top.x, w: top.w };
      t.combo++;
      t.perfects++;
      this.sc[s] += t.combo >= 3 ? 2 : 1;
      this.sfxTo(this.pl(s), 'sparkle');
    } else {
      nb = { x: lo, w: hi - lo };
      t.combo = 0;
      this.sc[s]++;
      this.sfxTo(this.pl(s), 'thud');
    }
    t.blocks.push(nb);
    const fromLeft = t.blocks.length % 2 === 0;
    t.cur = { x: fromLeft ? 0 : TW - nb.w, w: nb.w, dir: fromLeft ? 1 : -1 };
  }

  checkEnd() {
    if (!this.t.every((x) => x.over)) return;
    const [a, b] = this.sc;
    const [pa, pb] = this.t.map((x) => x.perfects);
    const w = a !== b ? (a > b ? 0 : 1) : pa !== pb ? (pa > pb ? 0 : 1) : null;
    this.conclude(w, w == null ? 'Égalité parfaite !' : `${this.name(w)} bâtit la plus haute tour !`);
  }

  botStep(s) {
    const t = this.t[s];
    if (t.over) return;
    const top = t.blocks.at(-1);
    const tol = this.byLevel(46, 15, 6);
    const sp = this.speed(s) * DT;
    if (Math.abs(t.cur.x - top.x) <= Math.max(tol, sp * 0.6) && Math.random() < this.byLevel(0.5, 0.8, 0.95)) this.input(s, { a: 'tap' });
  }

  step() {
    this.t.forEach((t, s) => {
      if (t.over) return;
      const c = t.cur;
      c.x += c.dir * this.speed(s) * DT;
      if (c.x < 0) {
        c.x = 0;
        c.dir = 1;
      } else if (c.x + c.w > TW) {
        c.x = TW - c.w;
        c.dir = -1;
      }
    });
  }

  hud(s) {
    return `${this.sc[s]}${this.t[s].over ? ' 🏁' : ''}`;
  }

  scene(s) {
    const t = this.t[s];
    const n = t.blocks.length;
    const cam = Math.max(0, n - 14);
    const y = (i) => TH - 50 - (i - cam) * BH;
    const out = [['r', 0, 0, TW, TH, '#16223f'], ['r', 0, TH - 24, TW, 24, '#2a3560']];
    t.blocks.forEach((b, i) => out.push(['r', R(b.x), R(y(i)), R(b.w), BH - 2, `hsl(${(i * 23) % 360} 70% 58%)`]));
    if (!t.over) out.push(['r', R(t.cur.x), R(y(n)), R(t.cur.w), BH - 2, `hsl(${(n * 23) % 360} 80% 70%)`]);
    out.push(['t', TW / 2, 54, 56, '#ffffffbb', String(this.sc[s])]);
    if (t.combo >= 2) out.push(['t', TW / 2, 100, 26, '#ffd166', `✨ combo ×${t.combo}`]);
    return out;
  }
}

// =====================================================================================================================
// TIR À L'ARC
// =====================================================================================================================
const AW = 400;
const AH = 520;
const ARROWS = 8;
const RINGS = [[20, 10, '#ffd166'], [45, 8, '#ef476f'], [75, 6, '#4cc9f0'], [105, 4, '#ffffff'], [140, 2, '#3a3a52']];

export class Archery extends Arcade {
  static meta = {
    id: 'archery',
    name: 'Tir à l’arc',
    emoji: '🏹',
    tagline: 'Tire quand le viseur croise le centre de la cible.',
    desc: 'Le viseur se balade devant la cible : tape pile au bon moment pour planter ta flèche ! Plus tu es près du centre, plus tu marques (jusqu’à 10). Chacun a 8 flèches, et le viseur s’affole à chaque tir.',
    rules: [
      'Tape quand le viseur est au centre de la cible.',
      'Anneaux : 10 · 8 · 6 · 4 · 2 points selon la distance au centre.',
      '8 flèches chacun, le total le plus haut gagne.',
    ],
    min: 2,
    max: 2,
    color: '#ef5350',
    duration: '2 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: AW, h: AH, shared: false, ctl: 'tap' };
  limit = 120000;
  unit = 'pts';

  init() {
    this.a = [0, 1].map((s) => ({ t: 0, w: 1.7 + s * 0.15, left: ARROWS, hits: [], freeze: 0, last: null, x: 200, y: 220 }));
    this.pos();
  }

  pos() {
    for (const a of this.a) {
      const k = 1 + (ARROWS - a.left) * 0.14;
      a.x = 200 + 135 * Math.sin(a.t * a.w * k);
      a.y = 230 + 105 * Math.sin(a.t * a.w * 1.31 * k + 1.2);
    }
  }

  input(s, msg) {
    if (msg.a !== 'tap') return;
    const a = this.a[s];
    if (a.freeze > 0 || a.left <= 0) return;
    const d = Math.hypot(a.x - 200, a.y - 230);
    const ring = RINGS.find((r) => d <= r[0]);
    const pts = ring ? ring[1] : 0;
    a.left--;
    a.hits.push([R(a.x), R(a.y)]);
    a.last = pts;
    a.freeze = 0.9;
    this.sc[s] += pts;
    this.sfxTo(this.pl(s), pts >= 8 ? 'tada' : pts ? 'thud' : 'wrong');
    if (this.a.every((x) => x.left <= 0)) {
      this.after(1200, () => this.timeUp());
    }
  }

  botStep(s) {
    const a = this.a[s];
    if (a.freeze > 0 || a.left <= 0) return;
    const d = Math.hypot(a.x - 200, a.y - 230);
    if (d < this.byLevel(70, 42, 24) && Math.random() < 0.3) this.input(s, { a: 'tap' });
  }

  step() {
    for (const a of this.a) {
      if (a.freeze > 0) a.freeze -= DT;
      else a.t += DT;
    }
    this.pos();
  }

  hud(s) {
    return `${this.sc[s]} pts · 🏹${this.a[s].left}`;
  }

  scene(s) {
    const a = this.a[s];
    const out = [['r', 0, 0, AW, AH, '#2d4a2b'], ['r', 0, AH - 60, AW, 60, '#244023']];
    for (const [r, , c] of [...RINGS].reverse()) out.push(['c', 200, 230, r, c]);
    for (const [r, , c] of RINGS) out.push(['o', 200, 230, r, c === '#ffffff' ? '#00000055' : '#00000033', 1.5]);
    for (const [x, y] of a.hits) out.push(['c', x, y, 6, '#111'], ['o', x, y, 6, '#fff', 1.5]);
    if (a.left > 0 || a.freeze > 0) {
      out.push(['l', R(a.x) - 26, R(a.y), R(a.x) + 26, R(a.y), '#ff3b3b', 3], ['l', R(a.x), R(a.y) - 26, R(a.x), R(a.y) + 26, '#ff3b3b', 3], ['o', R(a.x), R(a.y), 18, '#ff3b3b', 3]);
    }
    if (a.freeze > 0 && a.last != null) out.push(['t', R(a.x), R(a.y) - 44, 44, a.last >= 8 ? '#ffd166' : '#fff', a.last ? `+${a.last}` : 'raté !']);
    out.push(['t', AW / 2, AH - 28, 30, '#ffffffcc', `🏹 ${a.left} flèche${a.left > 1 ? 's' : ''} · ${this.sc[s]} pts`]);
    return out;
  }
}

// =====================================================================================================================
// PÊCHE
// =====================================================================================================================
const PW = 400;
const PH = 600;
const SEA = 150;
const LANES = [230, 320, 410, 500];
const FISH = { f: { g: '🐟', v: 1, sp: [60, 105] }, o: { g: '🐠', v: 2, sp: [95, 140] }, s: { g: '🦈', v: 5, sp: [170, 220] }, b: { g: '🥾', v: -1, sp: [40, 70] } };

export class Fishing extends Arcade {
  static meta = {
    id: 'fishing',
    name: 'Pêche',
    emoji: '🎣',
    tagline: 'Lance ta ligne au bon moment et remplis ta pêche !',
    desc: 'Ton bateau file à la surface : tape pour lâcher l’hameçon pile au-dessus d’un poisson ! 🐟 = 1, 🐠 = 2, 🦈 = 5 (rapide !), mais les 🥾 vieilles bottes font perdre 1 point. 60 secondes pour remplir ta pêche.',
    rules: [
      'Tape pour lâcher l’hameçon tout droit vers le fond.',
      'Le premier poisson touché est ramené au bateau : 🐟 +1 · 🐠 +2 · 🦈 +5 · 🥾 −1.',
      'Anticipe : les poissons nagent pendant la descente ! Le plus gros score après 60 s gagne.',
    ],
    min: 2,
    max: 2,
    color: '#29b6f6',
    duration: '1 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: PW, h: PH, shared: false, ctl: 'tap' };
  limit = 60000;
  unit = 'pts';

  init() {
    this.f = [0, 1].map(() => {
      const fish = [];
      LANES.forEach((y, li) => {
        for (let k = 0; k < 2; k++) fish.push(this.spawn(y, li, k * 190 + Math.random() * 80));
      });
      return { x: PW / 2, bd: 1, hook: null, fish, caught: null, pop: null };
    });
  }

  spawn(y, li, x = null) {
    const r = Math.random();
    const kind = r < 0.5 ? 'f' : r < 0.78 ? 'o' : r < 0.88 ? 's' : 'b';
    const [lo, hi] = FISH[kind].sp;
    const dir = Math.random() < 0.5 ? 1 : -1;
    return { kind, y, li, dir, v: lo + Math.random() * (hi - lo), x: x ?? (dir > 0 ? -30 : PW + 30) };
  }

  input(s, msg) {
    if (msg.a !== 'tap') return;
    const f = this.f[s];
    if (f.hook) return;
    f.hook = { x: f.x, y: SEA - 30, state: 'down' };
    this.sfxTo(this.pl(s), 'swoosh');
  }

  botStep(s) {
    const f = this.f[s];
    if (f.hook) return;
    if (Math.random() > this.byLevel(0.35, 0.7, 1)) return;
    for (const fi of f.fish) {
      if (fi.kind === 'b' && this.botLevel > 0) continue;
      if (fi.kind === 'f' && this.botLevel === 2 && Math.random() < 0.4) continue;
      const tHit = (fi.y - (SEA - 30)) / 560;
      const px = fi.x + fi.dir * fi.v * tHit;
      if (Math.abs(px - f.x) < this.byLevel(36, 22, 14)) return void this.input(s, { a: 'tap' });
    }
  }

  step() {
    this.f.forEach((f, s) => {
      f.bd = f.x > PW - 40 ? -1 : f.x < 40 ? 1 : f.bd;
      if (!f.hook) f.x += f.bd * 150 * DT;
      for (let i = 0; i < f.fish.length; i++) {
        const fi = f.fish[i];
        if (fi === f.caught) continue;
        fi.x += fi.dir * fi.v * DT;
        if (fi.x < -50 || fi.x > PW + 50) f.fish[i] = this.spawn(fi.y, fi.li);
      }
      const h = f.hook;
      if (!h) return;
      if (h.state === 'down') {
        h.y += 560 * DT;
        const hit = f.fish.find((fi) => Math.abs(fi.x - h.x) < 30 && Math.abs(fi.y - h.y) < 26);
        if (hit) {
          f.caught = hit;
          h.state = 'up';
          this.sfxTo(this.pl(s), 'bubble');
        } else if (h.y > PH - 40) h.state = 'up';
      } else {
        h.y -= 380 * DT;
        if (f.caught) {
          f.caught.x = h.x;
          f.caught.y = h.y + 20;
        }
        if (h.y <= SEA - 30) {
          if (f.caught) {
            const v = FISH[f.caught.kind].v;
            this.sc[s] = Math.max(0, this.sc[s] + v);
            f.pop = { t: this.clock, v };
            this.sfxTo(this.pl(s), v > 0 ? (v >= 5 ? 'tada' : 'coin') : 'wrong');
            const i = f.fish.indexOf(f.caught);
            f.fish[i] = this.spawn(f.caught.li !== undefined ? LANES[f.caught.li] : LANES[0], f.caught.li);
            f.caught = null;
          }
          f.hook = null;
        }
      }
    });
  }

  scene(s) {
    const f = this.f[s];
    const out = [['r', 0, 0, PW, SEA, '#87d3f5'], ['r', 0, SEA, PW, PH - SEA, '#0f5a8f'], ['r', 0, SEA, PW, 6, '#ffffff55']];
    for (const fi of f.fish) out.push(['e', R(fi.x), R(fi.y), 46, FISH[fi.kind].g]);
    const hx = f.hook ? f.hook.x : f.x;
    const hy = f.hook ? f.hook.y : SEA - 30;
    out.push(['l', R(f.x), SEA - 40, R(hx), R(hy), '#ffffffcc', 2], ['e', R(f.x), SEA - 50, 56, '⛵']);
    out.push(['o', R(hx), R(hy) + 8, 9, '#ffd166', 4]);
    if (f.pop && this.clock - f.pop.t < 0.9) out.push(['t', R(f.x), SEA - 90 - (this.clock - f.pop.t) * 40, 40, f.pop.v > 0 ? '#ffd166' : '#ff4d6d', f.pop.v > 0 ? `+${f.pop.v}` : String(f.pop.v)]);
    out.push(['t', 50, 40, 44, '#10305a', String(this.sc[s])]);
    return out;
  }
}

// =====================================================================================================================
// RYTHME
// =====================================================================================================================
const RW = 400;
const RH = 600;
const HIT_Y = 510;
const FALL = 1.7;

export class Rhythm extends Arcade {
  static meta = {
    id: 'rhythm',
    name: 'Rythme',
    emoji: '🥁',
    tagline: 'Tape chaque note quand elle touche la ligne !',
    desc: 'Quatre couloirs de couleur, des notes qui tombent : appuie sur le bon bouton à l’instant où la note touche la ligne ! Les enchaînements sans erreur gonflent ton combo. Même morceau pour les deux joueurs, le meilleur score gagne.',
    rules: [
      '4 gros boutons de couleur : un par couloir. Appuie quand la note touche la ligne.',
      '✨ PARFAIT = 100 pts · 👍 BIEN = 50 pts · le combo ajoute des bonus.',
      'Rater une note remet ton combo à zéro. Meilleur score à la fin du morceau.',
    ],
    min: 2,
    max: 2,
    color: '#ec407a',
    duration: '1 min',
    tags: TAGS,
    bots: true,
  };
  cfg = { w: RW, h: RH, shared: false, ctl: 'lanes' };
  unit = 'pts';

  init() {
    const r = rng(Date.now() + 5);
    const notes = [];
    let t = 2.2;
    let prev = -1;
    let rep = 0;
    while (t < 38) {
      let l = Math.floor(r() * 4);
      if (l === prev && ++rep >= 2) l = (l + 1 + Math.floor(r() * 3)) % 4;
      if (l !== prev) rep = 0;
      prev = l;
      notes.push({ t, l });
      t += r() < 0.2 ? 0.28 : 0.42 + r() * 0.38;
    }
    this.chart = notes;
    this.limit = (notes.at(-1).t + 2) * 1000;
    this.r = [0, 1].map((s) => ({
      hit: notes.map(() => 0), // 0 en attente, 1 réussi, 2 raté
      combo: 0,
      best: 0,
      fb: null,
      bt: notes.map((n) => {
        const lvl = this.botLevel;
        const sd = [0.12, 0.065, 0.025][lvl];
        const miss = Math.random() < [0.28, 0.1, 0.02][lvl];
        return miss ? null : n.t + (Math.random() + Math.random() - 1) * sd * 1.4;
      }),
      s,
    }));
  }

  input(s, msg) {
    if (msg.a !== 'lane') return;
    const l = Number(msg.i);
    if (!(l >= 0 && l < 4)) return;
    const r = this.r[s];
    let idx = -1;
    for (let i = 0; i < this.chart.length; i++) {
      if (r.hit[i] !== 0 || this.chart[i].l !== l) continue;
      const d = Math.abs(this.chart[i].t - this.clock);
      if (d <= 0.22) {
        idx = i;
        break;
      }
      if (this.chart[i].t - this.clock > 0.22) break;
    }
    if (idx < 0) {
      r.combo = 0;
      r.fb = { l, t: this.clock, txt: '✖', c: '#ff4d6d' };
      return;
    }
    const d = Math.abs(this.chart[idx].t - this.clock);
    r.hit[idx] = 1;
    r.combo++;
    r.best = Math.max(r.best, r.combo);
    const perfect = d <= 0.09;
    this.sc[s] += (perfect ? 100 : 50) + Math.min(r.combo, 10) * 5;
    r.fb = { l, t: this.clock, txt: perfect ? '✨ PARFAIT' : '👍 BIEN', c: perfect ? '#ffd166' : '#9be7ff' };
    this.sfxTo(this.pl(s), perfect ? 'sparkle' : 'click');
  }

  botStep(s) {
    const r = this.r[s];
    for (let i = 0; i < this.chart.length; i++) {
      if (r.hit[i] !== 0 || r.bt[i] == null) continue;
      if (this.chart[i].t - this.clock > 0.4) break;
      if (this.clock >= r.bt[i]) {
        this.input(s, { a: 'lane', i: this.chart[i].l });
        r.bt[i] = null;
      }
    }
  }

  step() {
    for (const r of this.r) {
      for (let i = 0; i < this.chart.length; i++) {
        if (r.hit[i] === 0 && this.clock - this.chart[i].t > 0.22) {
          r.hit[i] = 2;
          r.combo = 0;
        }
      }
    }
  }

  hud(s) {
    return `${this.sc[s]}${this.r[s].combo >= 3 ? ` · ×${this.r[s].combo}` : ''}`;
  }

  scene(s) {
    const r = this.r[s];
    const lw = RW / 4;
    const cols = ['#ef476f', '#ffd166', '#2ec4b6', '#4cc9f0'];
    const out = [['r', 0, 0, RW, RH, '#120f2b']];
    for (let l = 0; l < 4; l++) out.push(['a', 0.18], ['r', l * lw + 2, 0, lw - 4, RH, cols[l]], ['a', 1]);
    out.push(['r', 0, HIT_Y - 3, RW, 6, '#ffffffcc']);
    for (let l = 0; l < 4; l++) out.push(['o', l * lw + lw / 2, HIT_Y, 30, cols[l], 4]);
    this.chart.forEach((n, i) => {
      if (r.hit[i] === 1) return;
      const y = HIT_Y - ((n.t - this.clock) / FALL) * HIT_Y;
      if (y < -30 || y > RH + 30) return;
      out.push(['c', n.l * lw + lw / 2, R(y), 26, r.hit[i] === 2 ? '#444' : cols[n.l]], ['o', n.l * lw + lw / 2, R(y), 26, '#ffffffcc', 3]);
    });
    if (r.fb && this.clock - r.fb.t < 0.6) out.push(['t', r.fb.l * lw + lw / 2, HIT_Y - 70 - (this.clock - r.fb.t) * 40, 22, r.fb.c, r.fb.txt]);
    out.push(['t', RW / 2, 40, 50, '#ffffffcc', String(this.sc[s])]);
    if (r.combo >= 3) out.push(['t', RW / 2, 90, 28, '#ffd166', `combo ×${r.combo}`]);
    return out;
  }
}
