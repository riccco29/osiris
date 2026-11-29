import { Duel, U, best, rnd, shuffle, pick } from './_duel.js';

// =====================================================================================================================
// HEX
// =====================================================================================================================
const HN = 9;
const HDIRS = [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, -1], [1, 0]];
const HEXN = Array.from({ length: HN * HN }, (_, i) => {
  const r = Math.floor(i / HN);
  const c = i % HN;
  const out = [];
  for (const [dr, dc] of HDIRS) {
    const y = r + dr;
    const x = c + dc;
    if (y >= 0 && y < HN && x >= 0 && x < HN) out.push(y * HN + x);
  }
  return out;
});
const HINF = 99;

/** Nombre de pierres à poser pour relier les deux bords du joueur s (0 = déjà relié). */
function hexDist(b, s) {
  const d = new Array(HN * HN).fill(HINF);
  const q = [];
  const cost = (i) => (b[i] === s ? 0 : b[i] === -1 ? 1 : HINF);
  for (let k = 0; k < HN; k++) {
    const i = s === 0 ? k : k * HN;
    const w = cost(i);
    if (w < HINF) {
      d[i] = w;
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    for (const j of HEXN[i]) {
      const w = cost(j);
      if (w >= HINF) continue;
      if (d[i] + w < d[j]) {
        d[j] = d[i] + w;
        q.push(j);
      }
    }
  }
  let m = HINF;
  for (let k = 0; k < HN; k++) m = Math.min(m, d[s === 0 ? (HN - 1) * HN + k : k * HN + HN - 1]);
  return m;
}

function hexPath(b, s) {
  const par = new Map();
  const q = [];
  for (let k = 0; k < HN; k++) {
    const i = s === 0 ? k : k * HN;
    if (b[i] === s) {
      par.set(i, -1);
      q.push(i);
    }
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h];
    const r = Math.floor(i / HN);
    const c = i % HN;
    if (s === 0 ? r === HN - 1 : c === HN - 1) {
      const out = [];
      for (let k = i; k !== -1; k = par.get(k)) out.push(k);
      return out;
    }
    for (const j of HEXN[i]) {
      if (b[j] === s && !par.has(j)) {
        par.set(j, i);
        q.push(j);
      }
    }
  }
  return null;
}

export class Hex extends Duel {
  static meta = {
    id: 'hex',
    name: 'Hex',
    emoji: '⬢',
    tagline: 'Relie tes deux bords avant l’adversaire.',
    desc: 'Un plateau d’hexagones, deux couleurs, aucun match nul possible ! Le rouge doit relier le haut au bas, le bleu la gauche à la droite. Chaque pion posé est un bout de chemin… et un mur pour l’autre.',
    rules: [
      'Touche une case vide pour y poser un pion de ta couleur.',
      '🔴 doit relier le bord du haut au bord du bas ; 🔵 relie le bord gauche au bord droit.',
      'Les pions sont voisins s’ils se touchent par un côté. Le premier à relier ses deux bords gagne.',
    ],
    min: 2,
    max: 2,
    color: '#00897b',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.b = Array(HN * HN).fill(-1);
    this.last = -1;
    this.path = null;
    this.turn = 0;
  }

  play(s, i) {
    if (!this.mine(s) || !Number.isInteger(i) || i < 0 || i >= HN * HN || this.b[i] >= 0) return false;
    this.b[i] = s;
    this.last = i;
    this.sfxAll('place');
    const path = hexPath(this.b, s);
    if (path) {
      this.path = new Set(path);
      return this.conclude(s, `${this.name(s)} relie ses deux bords !`);
    }
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a === 'cell') this.play(s, Number(msg.i));
  }

  bot(s) {
    if (!this.mine(s)) return;
    const empty = [];
    for (let i = 0; i < HN * HN; i++) if (this.b[i] < 0) empty.push(i);
    if (!empty.length) return;
    const lvl = this.botLevel;
    const mid = (HN - 1) / 2;
    const center = (i) => Math.abs(Math.floor(i / HN) - mid) + Math.abs((i % HN) - mid);
    if (this.b.every((v) => v < 0)) return void this.play(s, mid * HN + mid);
    if (lvl === 0) {
      const near = empty.filter((i) => HEXN[i].some((j) => this.b[j] >= 0));
      return void this.play(s, pick(near.length && Math.random() < 0.7 ? near : empty));
    }
    let win = -1;
    const mv = best(empty, (i) => {
      this.b[i] = s;
      const me = hexDist(this.b, s);
      const op = hexDist(this.b, 1 - s);
      this.b[i] = -1;
      if (me === 0) {
        win = i;
        return 1e6;
      }
      return (op - me) * 10 - center(i) * 0.4;
    }, this.byLevel(0, 5, 0.3));
    this.play(s, win >= 0 ? win : mv);
  }

  ui(role, side) {
    const cells = this.b.map((v, i) => {
      const r = Math.floor(i / HN);
      const c = i % HN;
      let bg = '#2c3170';
      if (v === 0) bg = '#ef476f';
      else if (v === 1) bg = '#4cc9f0';
      else if (r === 0 || r === HN - 1) bg = '#4a2a58';
      else if (c === 0 || c === HN - 1) bg = '#1f3f6e';
      return { bg, last: i === this.last, win: this.path?.has(i), clk: v < 0 };
    });
    return [
      ...this.head(role, side, { glyphs: this.G }),
      U.grid({ hex: true, rows: HN, cols: HN, cells, click: this.mine(side) }),
      U.text('🔴 relie le haut et le bas · 🔵 relie la gauche et la droite', { size: 'sm' }),
    ];
  }
}

// =====================================================================================================================
// PENTAGO
// =====================================================================================================================
const PN = 6;
const PLINES = (() => {
  const L = [];
  for (let r = 0; r < PN; r++) {
    for (let c = 0; c < PN; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
        const er = r + 4 * dr;
        const ec = c + 4 * dc;
        if (er < 0 || er >= PN || ec < 0 || ec >= PN) continue;
        L.push([0, 1, 2, 3, 4].map((k) => (r + k * dr) * PN + c + k * dc));
      }
    }
  }
  return L;
})();
const pWin = (b, s) => PLINES.find((L) => L.every((i) => b[i] === s)) ?? null;
const pRot = (b, q, d) => {
  const o = b.slice();
  const r0 = (q >> 1) * 3;
  const c0 = (q & 1) * 3;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[(r0 + i) * PN + c0 + j] = d > 0 ? b[(r0 + 2 - j) * PN + c0 + i] : b[(r0 + j) * PN + c0 + 2 - i];
  return o;
};
const P_W = [0, 1, 4, 16, 80, 1000];
const pVal = (b, s) => {
  let v = 0;
  for (const L of PLINES) {
    let m = 0;
    let e = 0;
    for (const i of L) {
      if (b[i] === s) m++;
      else if (b[i] < 0) e++;
    }
    if (m + e === 5 && m > 0) v += P_W[m];
  }
  return v;
};
const QNAME = ['Haut gauche', 'Haut droite', 'Bas gauche', 'Bas droite'];

export class Pentago extends Duel {
  static meta = {
    id: 'pentago',
    name: 'Pentago',
    emoji: '🌀',
    tagline: 'Pose une bille, fais pivoter un bloc : aligne-en 5 !',
    desc: 'Un plateau de 4 blocs qui tournent ! À ton tour, tu poses une bille puis tu fais pivoter l’un des 4 blocs d’un quart de tour. Le premier à aligner 5 billes gagne. Attention : ta rotation peut aussi aider l’adversaire…',
    rules: [
      'Touche une case vide pour poser une bille.',
      'Puis choisis un des 4 blocs de 9 cases et le sens de rotation (↻ ou ↺).',
      'Aligne 5 billes (ligne, colonne ou diagonale) pour gagner. Si les deux joueurs alignent 5 après une rotation : égalité.',
    ],
    min: 2,
    max: 2,
    color: '#ad5a2b',
    duration: '5 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.b = Array(PN * PN).fill(-1);
    this.stage = 'place';
    this.last = -1;
    this.winL = null;
    this.turn = 0;
  }

  place(s, i) {
    if (!this.mine(s) || this.stage !== 'place' || !Number.isInteger(i) || i < 0 || i >= PN * PN || this.b[i] >= 0) return false;
    this.b[i] = s;
    this.last = i;
    this.sfxAll('place');
    const w = pWin(this.b, s);
    if (w) {
      this.winL = new Set(w);
      return this.conclude(s, `${this.name(s)} aligne 5 billes !`);
    }
    this.stage = 'rot';
    this.armTurn();
    return true;
  }

  rotate(s, q, d) {
    if (!this.mine(s) || this.stage !== 'rot' || ![0, 1, 2, 3].includes(q) || (d !== 1 && d !== -1)) return false;
    this.b = pRot(this.b, q, d);
    this.last = -1;
    this.sfxAll('flip');
    const ws = pWin(this.b, s);
    const wo = pWin(this.b, 1 - s);
    if (ws && wo) {
      this.winL = new Set([...ws, ...wo]);
      return this.conclude(null, 'Les deux joueurs alignent 5 billes : égalité !');
    }
    if (ws || wo) {
      this.winL = new Set(ws ?? wo);
      const w = ws ? s : 1 - s;
      return this.conclude(w, `${this.name(w)} aligne 5 billes !`);
    }
    if (this.b.every((v) => v >= 0)) return this.conclude(null, 'Plateau plein : égalité !');
    this.stage = 'place';
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a === 'cell') this.place(s, Number(msg.i));
    else if (msg.a === 'btn') {
      const [q, d] = String(msg.k).split(':').map(Number);
      this.rotate(s, q, d);
    }
  }

  /** Valeur d'un plateau après le coup complet de s. */
  score(b2, s) {
    const ws = pWin(b2, s);
    const wo = pWin(b2, 1 - s);
    if (ws && !wo) return 1e6;
    if (wo && !ws) return -1e6;
    if (ws && wo) return 0;
    return pVal(b2, s) - 1.1 * pVal(b2, 1 - s);
  }

  oppWins(b, s) {
    // l'adversaire (1-s) peut-il gagner tout de suite ?
    const o = 1 - s;
    for (let j = 0; j < PN * PN; j++) {
      if (b[j] >= 0) continue;
      const b3 = b.slice();
      b3[j] = o;
      if (pWin(b3, o)) return true;
      for (let q = 0; q < 4; q++) {
        for (const d of [1, -1]) {
          const b4 = pRot(b3, q, d);
          if (pWin(b4, o) && !pWin(b4, s)) return true;
        }
      }
    }
    return false;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const lvl = this.botLevel;
    const noise = this.byLevel(500, 25, 1);
    if (this.stage === 'rot') {
      let top = null;
      let ts = -Infinity;
      for (let q = 0; q < 4; q++) {
        for (const d of [1, -1]) {
          const v = this.score(pRot(this.b, q, d), s) + Math.random() * noise;
          if (v > ts) {
            ts = v;
            top = [q, d];
          }
        }
      }
      return void this.rotate(s, top[0], top[1]);
    }
    const cands = [];
    for (let i = 0; i < PN * PN; i++) {
      if (this.b[i] >= 0) continue;
      const b1 = this.b.slice();
      b1[i] = s;
      if (pWin(b1, s)) return void this.place(s, i);
      for (let q = 0; q < 4; q++) {
        for (const d of [1, -1]) {
          const b2 = pRot(b1, q, d);
          cands.push({ i, q, d, b2, v: this.score(b2, s) + Math.random() * noise });
        }
      }
    }
    cands.sort((x, y) => y.v - x.v);
    let pickC = cands[0];
    if (lvl === 2) {
      // difficile : on écarte les coups qui laissent une victoire immédiate à l'adversaire
      let ts = -Infinity;
      for (const c of cands.slice(0, 10)) {
        const v = c.v - (c.v < 1e5 && this.oppWins(c.b2, s) ? 5e5 : 0);
        if (v > ts) {
          ts = v;
          pickC = c;
        }
      }
    }
    if (!this.place(s, pickC.i)) return;
    if (this.active && this.stage === 'rot') this.rotate(s, pickC.q, pickC.d);
  }

  ui(role, side) {
    const mine = this.mine(side);
    const cells = this.b.map((v, i) => {
      const r = Math.floor(i / PN);
      const c = i % PN;
      const quad = (r >= 3 ? 2 : 0) + (c >= 3 ? 1 : 0);
      return {
        g: v < 0 ? '' : this.G[v],
        bg: quad === 0 || quad === 3 ? '#8b5a2b' : '#a06a35',
        last: i === this.last,
        win: this.winL?.has(i),
        clk: v < 0 && this.stage === 'place',
      };
    });
    let status = null;
    if (this.active && mine) status = this.stage === 'place' ? '👉 Pose une bille' : '🔄 Fais pivoter un bloc';
    else if (this.active && role === 'tv') status = `${this.name(this.turn)} ${this.stage === 'place' ? 'pose une bille' : 'fait pivoter un bloc'}`;
    const out = [...this.head(role, side, { glyphs: this.G, status }), U.grid({ rows: PN, cols: PN, cells, click: mine && this.stage === 'place' })];
    if (role === 'phone' && mine && this.stage === 'rot') {
      out.push(
        U.buttons(
          [0, 1, 2, 3].flatMap((q) => [1, -1].map((d) => ({ k: `${q}:${d}`, e: d > 0 ? '↻' : '↺', t: QNAME[q], c: '#ad5a2b' }))),
          { cols: 2 },
        ),
      );
    }
    return out;
  }
}

// =====================================================================================================================
// QUIXO
// =====================================================================================================================
const QN = 5;
const QLINES = (() => {
  const L = [];
  for (let k = 0; k < QN; k++) {
    L.push(Array.from({ length: QN }, (_, j) => k * QN + j));
    L.push(Array.from({ length: QN }, (_, j) => j * QN + k));
  }
  L.push(Array.from({ length: QN }, (_, j) => j * QN + j));
  L.push(Array.from({ length: QN }, (_, j) => j * QN + QN - 1 - j));
  return L;
})();
const qLine = (b, s) => QLINES.find((L) => L.every((i) => b[i] === s)) ?? null;
const qBorder = (i) => {
  const r = Math.floor(i / QN);
  const c = i % QN;
  return r === 0 || r === QN - 1 || c === 0 || c === QN - 1;
};
/** Positions d'insertion possibles pour un cube pris en i (extrémités de sa rangée et de sa colonne). */
const qDests = (i) => {
  const r = Math.floor(i / QN);
  const c = i % QN;
  const out = [];
  if (c !== 0) out.push(r * QN);
  if (c !== QN - 1) out.push(r * QN + QN - 1);
  if (r !== 0) out.push(c);
  if (r !== QN - 1) out.push((QN - 1) * QN + c);
  return out;
};
const qApply = (b, i, e, s) => {
  const o = b.slice();
  const r = Math.floor(i / QN);
  const c = i % QN;
  const er = Math.floor(e / QN);
  const ec = e % QN;
  if (er === r) {
    if (ec === 0) for (let k = c; k > 0; k--) o[r * QN + k] = o[r * QN + k - 1];
    else for (let k = c; k < QN - 1; k++) o[r * QN + k] = o[r * QN + k + 1];
  } else if (er === 0) for (let k = r; k > 0; k--) o[k * QN + c] = o[(k - 1) * QN + c];
  else for (let k = r; k < QN - 1; k++) o[k * QN + c] = o[(k + 1) * QN + c];
  o[e] = s;
  return o;
};
const qVal = (b, s) => {
  let v = 0;
  for (const L of QLINES) {
    let m = 0;
    let x = 0;
    for (const i of L) {
      if (b[i] === s) m++;
      else if (b[i] >= 0) x++;
    }
    if (!x) v += [0, 1, 4, 18, 90, 1000][m];
  }
  return v;
};

export class Quixo extends Duel {
  static meta = {
    id: 'quixo',
    name: 'Quixo',
    emoji: '🧊',
    tagline: 'Pousse les cubes pour aligner 5 symboles.',
    desc: 'Un plateau de 25 cubes qui glissent ! À ton tour, retire un cube du bord (vierge ou à toi), puis repousse-le dans la grille depuis une extrémité de sa rangée ou colonne : il prend ton symbole. Aligne 5 symboles pour gagner. Attention : si tu alignes 5 symboles adverses, c’est lui qui gagne !',
    rules: [
      'Touche un cube du bord (vide ou à toi), puis une case brillante pour l’y repousser : les cubes de la rangée glissent.',
      'Le cube repoussé prend ton symbole.',
      'Aligne 5 symboles pour gagner. Si tu en alignes 5 pour l’adversaire, il gagne même si tu en as aussi !',
    ],
    min: 2,
    max: 2,
    color: '#6d6df0',
    duration: '5 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['❌', '⭕'];

  setup() {
    this.b = Array(QN * QN).fill(-1);
    this.sel = -1;
    this.last = -1;
    this.winL = null;
    this.plies = 0;
    this.turn = 0;
  }

  selectable(s, i) {
    return qBorder(i) && (this.b[i] < 0 || this.b[i] === s);
  }

  move(s, i, e) {
    if (!this.mine(s) || !Number.isInteger(i) || !Number.isInteger(e) || i < 0 || i >= QN * QN || !this.selectable(s, i) || !qDests(i).includes(e)) return false;
    this.b = qApply(this.b, i, e, s);
    this.sel = -1;
    this.last = e;
    this.sfxAll('wood');
    const wo = qLine(this.b, 1 - s);
    const ws = qLine(this.b, s);
    if (wo || ws) {
      const w = wo ? 1 - s : s;
      this.winL = new Set(wo ?? ws);
      return this.conclude(w, `${this.name(w)} aligne 5 symboles !`);
    }
    if (++this.plies >= 90) return this.conclude(null, 'Personne ne prend l’avantage : égalité !');
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= QN * QN) return;
    if (this.sel >= 0 && qDests(this.sel).includes(i)) return void this.move(s, this.sel, i);
    if (i === this.sel) this.sel = -1;
    else if (this.selectable(s, i)) this.sel = i;
    else return;
    this.upd();
  }

  moves(s) {
    const out = [];
    for (let i = 0; i < QN * QN; i++) if (this.selectable(s, i)) for (const e of qDests(i)) out.push([i, e]);
    return out;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const lvl = this.botLevel;
    const mv = this.moves(s);
    if (!mv.length) return;
    const noise = this.byLevel(60, 6, 0.5);
    const mine = (m) => {
      const b2 = qApply(this.b, m[0], m[1], s);
      if (qLine(b2, 1 - s)) return -1e6;
      if (qLine(b2, s)) return 1e6;
      let v = qVal(b2, s) - 1.1 * qVal(b2, 1 - s);
      if (lvl === 2) {
        // difficile : on regarde la meilleure réponse de l'adversaire
        let worst = 0;
        for (const r of this.moves(1 - s)) {
          const b3 = qApply(b2, r[0], r[1], 1 - s);
          if (qLine(b3, s)) continue;
          if (qLine(b3, 1 - s)) {
            worst = 1e5;
            break;
          }
          worst = Math.max(worst, qVal(b3, 1 - s) - qVal(b3, s));
        }
        v -= worst * 0.5;
      }
      return v;
    };
    const pickM = best(mv, mine, noise);
    this.move(s, pickM[0], pickM[1]);
  }

  ui(role, side) {
    const mine = this.mine(side);
    const dest = new Set(mine && this.sel >= 0 ? qDests(this.sel) : []);
    const cells = this.b.map((v, i) => ({
      g: v < 0 ? '' : this.G[v],
      bg: qBorder(i) ? '#4a4a9c' : '#3a3a80',
      sel: i === this.sel,
      last: i === this.last,
      hl: dest.has(i),
      win: this.winL?.has(i),
      clk: mine && (dest.has(i) || this.selectable(side, i)),
    }));
    return [
      ...this.head(role, side, { glyphs: this.G }),
      U.grid({ rows: QN, cols: QN, cells, click: mine }),
      U.text(mine && this.sel >= 0 ? 'Touche une case brillante pour y repousser le cube' : 'Prends un cube du bord (vide ou à toi)', { size: 'sm' }),
    ];
  }
}

// =====================================================================================================================
// MOULIN (Jeu du moulin / Nine Men's Morris)
// =====================================================================================================================
const MP = [];
for (const off of [0, 1, 2]) {
  const a = off;
  const z = 6 - off;
  for (const p of [[a, a], [a, 3], [a, z], [3, z], [z, z], [z, 3], [z, a], [3, a]]) MP.push(p);
}
const MADJ = Array.from({ length: 24 }, () => []);
const MMILLS = [];
for (let k = 0; k < 3; k++) {
  for (let p = 0; p < 8; p++) {
    const i = k * 8 + p;
    MADJ[i].push(k * 8 + ((p + 1) % 8), k * 8 + ((p + 7) % 8));
    if (p % 2 === 1) {
      if (k > 0) MADJ[i].push((k - 1) * 8 + p);
      if (k < 2) MADJ[i].push((k + 1) * 8 + p);
    }
  }
  for (let side = 0; side < 4; side++) MMILLS.push([k * 8 + side * 2, k * 8 + side * 2 + 1, k * 8 + ((side * 2 + 2) % 8)]);
}
for (const p of [1, 3, 5, 7]) MMILLS.push([p, 8 + p, 16 + p]);
const PCELL = MP.map(([r, c]) => r * 7 + c);
const CELLP = new Map(PCELL.map((c, i) => [c, i]));
const SEG = new Map();
for (let i = 0; i < 24; i++) {
  for (const j of MADJ[i]) {
    if (j < i) continue;
    const [r1, c1] = MP[i];
    const [r2, c2] = MP[j];
    if (r1 === r2) for (let c = Math.min(c1, c2) + 1; c < Math.max(c1, c2); c++) SEG.set(r1 * 7 + c, 'h');
    else for (let r = Math.min(r1, r2) + 1; r < Math.max(r1, r2); r++) SEG.set(r * 7 + c1, 'v');
  }
}

export class Moulin extends Duel {
  static meta = {
    id: 'moulin',
    name: 'Jeu du moulin',
    emoji: '🏵️',
    tagline: 'Aligne 3 pions pour former un moulin.',
    desc: 'Un classique de plus de 2000 ans. Chacun pose ses 9 pions sur les intersections, puis les déplace. Chaque moulin (3 pions alignés) te permet de retirer un pion adverse. Il ne doit rester que 2 pions à l’adversaire, ou aucun mouvement possible !',
    rules: [
      'Phase 1 : chacun pose à tour de rôle ses 9 pions sur une intersection libre.',
      'Phase 2 : déplace un pion vers une intersection voisine libre. À 3 pions, tu peux « voler » vers n’importe quelle case libre.',
      'Former un moulin (3 pions alignés) permet de retirer un pion adverse hors moulin. À 2 pions ou bloqué, on perd.',
    ],
    min: 2,
    max: 2,
    color: '#9a6b3a',
    duration: '8 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.b = Array(24).fill(-1);
    this.hand = [9, 9];
    this.stage = 'act';
    this.sel = -1;
    this.last = -1;
    this.quiet = 0;
    this.turn = 0;
  }

  cnt(s) {
    return this.b.filter((v) => v === s).length;
  }

  placing(s) {
    return this.hand[s] > 0;
  }

  flying(s) {
    return this.hand[s] === 0 && this.cnt(s) === 3;
  }

  inMill(i, s, b = this.b) {
    return MMILLS.some((m) => m.includes(i) && m.every((x) => b[x] === s));
  }

  dests(i, s) {
    if (this.flying(s)) return this.b.map((v, k) => (v < 0 ? k : -1)).filter((k) => k >= 0);
    return MADJ[i].filter((j) => this.b[j] < 0);
  }

  canMove(s) {
    if (this.placing(s)) return true;
    for (let i = 0; i < 24; i++) if (this.b[i] === s && this.dests(i, s).length) return true;
    return false;
  }

  removable(o) {
    const all = [];
    for (let i = 0; i < 24; i++) if (this.b[i] === o) all.push(i);
    const free = all.filter((i) => !this.inMill(i, o));
    return free.length ? free : all;
  }

  afterAct(s, i) {
    if (this.inMill(i, s)) {
      this.stage = 'remove';
      this.sfxAll('bell');
      this.say(`${this.name(s)} forme un moulin !`);
      this.armTurn();
      return true;
    }
    return this.endTurn(s);
  }

  endTurn(s) {
    const o = 1 - s;
    this.stage = 'act';
    this.sel = -1;
    if (!this.hand[0] && !this.hand[1] && ++this.quiet >= 70) return this.conclude(null, 'Partie nulle : personne ne progresse');
    if (!this.canMove(o)) return this.conclude(s, `${this.name(o)} est bloqué : ${this.name(s)} gagne !`);
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const pi = CELLP.get(Number(msg.i));
    if (pi === undefined) return;
    const o = 1 - s;
    if (this.stage === 'remove') {
      if (this.b[pi] !== o || !this.removable(o).includes(pi)) return;
      this.b[pi] = -1;
      this.quiet = 0;
      this.sfxAll('hit');
      if (this.cnt(o) + this.hand[o] < 3) return void this.conclude(s, `${this.name(o)} n’a plus que 2 pions : ${this.name(s)} gagne !`);
      return void this.endTurn(s);
    }
    if (this.placing(s)) {
      if (this.b[pi] >= 0) return;
      this.b[pi] = s;
      this.hand[s]--;
      this.last = pi;
      this.sfxAll('place');
      return void this.afterAct(s, pi);
    }
    if (this.b[pi] === s) {
      this.sel = this.sel === pi || !this.dests(pi, s).length ? -1 : pi;
      return void this.upd();
    }
    if (this.sel >= 0 && this.b[pi] < 0 && this.dests(this.sel, s).includes(pi)) {
      this.b[pi] = s;
      this.b[this.sel] = -1;
      this.last = pi;
      this.sel = -1;
      this.sfxAll('place');
      this.afterAct(s, pi);
    }
  }

  /** Intérêt d'une case j pour s (formation de moulin, blocage, alignements). */
  spot(j, s) {
    let v = 0;
    for (const m of MMILLS) {
      if (!m.includes(j)) continue;
      const others = m.filter((x) => x !== j);
      const mine = others.filter((x) => this.b[x] === s).length;
      const theirs = others.filter((x) => this.b[x] === 1 - s).length;
      if (mine === 2) v += 100;
      else if (theirs === 2) v += 55;
      else if (mine === 1 && theirs === 0) v += 7;
      else if (theirs === 1 && mine === 0) v += 1.5;
    }
    return v + MADJ[j].filter((x) => this.b[x] < 0).length * 0.6;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const o = 1 - s;
    const noise = this.byLevel(70, 8, 0.8);
    const click = (k) => this.input(s, { a: 'cell', i: PCELL[k] });
    if (this.stage === 'remove') {
      const pickR = best(this.removable(o), (i) => {
        let v = 0;
        for (const m of MMILLS) {
          if (!m.includes(i)) continue;
          const others = m.filter((x) => x !== i);
          if (others.every((x) => this.b[x] === o || this.b[x] < 0) && others.filter((x) => this.b[x] === o).length === 1) v += 12;
          if (others.some((x) => this.b[x] === s)) v -= 3;
        }
        return v + MADJ[i].filter((x) => this.b[x] < 0).length;
      }, noise * 0.2);
      return click(pickR);
    }
    if (this.placing(s)) {
      const empty = [];
      for (let i = 0; i < 24; i++) if (this.b[i] < 0) empty.push(i);
      return click(best(empty, (j) => this.spot(j, s), noise));
    }
    const moves = [];
    for (let i = 0; i < 24; i++) if (this.b[i] === s) for (const j of this.dests(i, s)) moves.push([i, j]);
    if (!moves.length) return;
    const m = best(moves, ([i, j]) => {
      this.b[i] = -1;
      const v = this.spot(j, s) + (this.inMill(i, s) ? 0 : 0);
      this.b[i] = s;
      return v;
    }, noise);
    click(m[0]);
    click(m[1]);
  }

  ui(role, side) {
    const mine = this.mine(side);
    const o = 1 - side;
    let hl = new Set();
    let selectable = new Set();
    if (mine) {
      if (this.stage === 'remove') {
        hl = new Set(this.removable(o));
        selectable = hl;
      } else if (this.placing(side)) {
        for (let i = 0; i < 24; i++) if (this.b[i] < 0) selectable.add(i);
      } else {
        for (let i = 0; i < 24; i++) if (this.b[i] === side && this.dests(i, side).length) selectable.add(i);
        if (this.sel >= 0) {
          hl = new Set(this.dests(this.sel, side));
          for (const j of hl) selectable.add(j);
        }
      }
    }
    const cells = Array.from({ length: 49 }, (_, ci) => {
      const p = CELLP.get(ci);
      if (p !== undefined) {
        const v = this.b[p];
        return { g: v < 0 ? '' : this.G[v], bg: '#2f2a63', sel: p === this.sel, last: p === this.last, hl: hl.has(p) && !(this.stage === 'remove'), win: false, clk: selectable.has(p), fg: '#fff', ...(this.stage === 'remove' && hl.has(p) ? { win: true } : {}) };
      }
      if (SEG.has(ci)) return { k: SEG.get(ci), bg: '#ffffff40', clk: false };
      return { k: 'none' };
    });
    const status =
      this.active && this.stage === 'remove'
        ? mine
          ? '🏵️ Moulin ! Retire un pion adverse'
          : `${this.name(this.turn)} retire un pion…`
        : null;
    const left = `${this.name(0)} : ${this.hand[0]} à poser · ${this.cnt(0)} sur le plateau   |   ${this.name(1)} : ${this.hand[1]} à poser · ${this.cnt(1)} sur le plateau`;
    return [
      ...this.head(role, side, { glyphs: this.G, scores: [this.cnt(0) + this.hand[0], this.cnt(1) + this.hand[1]], status }),
      U.grid({ rows: 7, cols: 7, cells, click: mine }),
      U.text(role === 'tv' ? left : `Toi : ${this.hand[side] ?? 0} à poser · ${this.cnt(side)} sur le plateau`, { size: 'sm' }),
      U.log(this.msgs.slice(-1)),
    ];
  }
}

// =====================================================================================================================
// HALMA (mini, 8×8)
// =====================================================================================================================
const HM = 8;
const campOf = (s) => {
  const out = [];
  for (let r = 0; r < HM; r++) for (let c = 0; c < HM; c++) if (s === 0 ? r + c <= 3 : 14 - r - c <= 3) out.push(r * HM + c);
  return out;
};
const CAMP = [campOf(0), campOf(1)];
const HDIR8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const HALMA_LIMIT = 45;

export class Halma extends Duel {
  static meta = {
    id: 'halma',
    name: 'Halma',
    emoji: '🏁',
    tagline: 'Traverse le plateau en sautant par-dessus les pions.',
    desc: 'Dames chinoises en version rapide : conduis tes 10 pions du camp de départ vers le camp d’en face. Avance d’une case, ou saute par-dessus un pion (le tien ou celui de l’autre) : les sauts s’enchaînent pour traverser d’un seul coup !',
    rules: [
      'Touche un de tes pions, puis une case brillante : une case voisine libre, ou une case atteinte en sautant par-dessus un ou plusieurs pions.',
      'Le premier qui remplit le camp opposé gagne. Au bout de 45 coups chacun, c’est celui qui a le plus avancé.',
      'Les sauts en chaîne sont la clé : prépare un « pont » de pions pour traverser !',
    ],
    min: 2,
    max: 2,
    color: '#2e9e6b',
    duration: '8 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.b = Array(HM * HM).fill(-1);
    for (const i of CAMP[0]) this.b[i] = 0;
    for (const i of CAMP[1]) this.b[i] = 1;
    this.sel = -1;
    this.last = -1;
    this.from = -1;
    this.moves = [0, 0];
    this.turn = 0;
  }

  reach(b, i) {
    const out = new Set();
    const r0 = Math.floor(i / HM);
    const c0 = i % HM;
    for (const [dr, dc] of HDIR8) {
      const y = r0 + dr;
      const x = c0 + dc;
      if (y >= 0 && y < HM && x >= 0 && x < HM && b[y * HM + x] < 0) out.add(y * HM + x);
    }
    const seen = new Set([i]);
    const st = [i];
    while (st.length) {
      const k = st.pop();
      const r = Math.floor(k / HM);
      const c = k % HM;
      for (const [dr, dc] of HDIR8) {
        const y = r + dr;
        const x = c + dc;
        const y2 = r + dr * 2;
        const x2 = c + dc * 2;
        if (y2 < 0 || y2 >= HM || x2 < 0 || x2 >= HM) continue;
        const land = y2 * HM + x2;
        if (b[y * HM + x] >= 0 && b[land] < 0 && !seen.has(land)) {
          seen.add(land);
          out.add(land);
          st.push(land);
        }
      }
    }
    return out;
  }

  prog(i, s) {
    const r = Math.floor(i / HM);
    const c = i % HM;
    return s === 0 ? r + c : 14 - r - c;
  }

  inGoal(s) {
    return CAMP[1 - s].filter((i) => this.b[i] === s).length;
  }

  total(s) {
    let t = 0;
    for (let i = 0; i < HM * HM; i++) if (this.b[i] === s) t += this.prog(i, s);
    return t;
  }

  move(s, i, j) {
    if (!this.mine(s) || !Number.isInteger(i) || !Number.isInteger(j) || i < 0 || j < 0 || i >= HM * HM || j >= HM * HM || this.b[i] !== s || !this.reach(this.b, i).has(j)) return false;
    this.b[i] = -1;
    this.b[j] = s;
    this.last = j;
    this.from = i;
    this.sel = -1;
    this.moves[s]++;
    this.sfxAll(Math.abs(Math.floor(i / HM) - Math.floor(j / HM)) > 1 || Math.abs((i % HM) - (j % HM)) > 1 ? 'jump' : 'place');
    const goal = CAMP[1 - s];
    if (goal.every((k) => this.b[k] >= 0) && goal.some((k) => this.b[k] === s)) return this.conclude(s, `${this.name(s)} a rejoint le camp d’en face !`);
    if (this.moves[0] >= HALMA_LIMIT && this.moves[1] >= HALMA_LIMIT) {
      const a = this.inGoal(0) * 100 + this.total(0);
      const b = this.inGoal(1) * 100 + this.total(1);
      return this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? 'Égalité parfaite !' : `${this.name(a > b ? 0 : 1)} a le plus avancé`);
    }
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= HM * HM) return;
    if (this.sel >= 0 && this.b[i] < 0 && this.reach(this.b, this.sel).has(i)) return void this.move(s, this.sel, i);
    if (this.b[i] === s) {
      this.sel = this.sel === i ? -1 : i;
      this.upd();
    }
  }

  bot(s) {
    if (!this.mine(s)) return;
    const cands = [];
    for (let i = 0; i < HM * HM; i++) {
      if (this.b[i] !== s) continue;
      const inG = CAMP[1 - s].includes(i);
      for (const j of this.reach(this.b, i)) {
        const gain = this.prog(j, s) - this.prog(i, s);
        cands.push({ i, j, v: gain * 3 + (CAMP[1 - s].includes(j) && !inG ? 1.5 : 0) - (inG && !CAMP[1 - s].includes(j) ? 8 : 0) + (14 - this.prog(i, s)) * 0.12 - (inG ? 2 : 0) });
      }
    }
    if (!cands.length) return;
    const pickC = best(cands, (c) => c.v, this.byLevel(14, 2.2, 0.3));
    this.move(s, pickC.i, pickC.j);
  }

  ui(role, side) {
    const mine = this.mine(side);
    const dest = mine && this.sel >= 0 ? this.reach(this.b, this.sel) : new Set();
    const cells = this.b.map((v, i) => {
      const r = Math.floor(i / HM);
      const c = i % HM;
      let bg = (r + c) % 2 ? '#2b7a56' : '#34906a';
      if (CAMP[0].includes(i)) bg = (r + c) % 2 ? '#7a2f45' : '#8e3a52';
      else if (CAMP[1].includes(i)) bg = (r + c) % 2 ? '#25587a' : '#2e6c94';
      return { g: v < 0 ? '' : this.G[v], bg, sel: i === this.sel, last: i === this.last, hl: dest.has(i), clk: mine && (v === side || dest.has(i)) };
    });
    return [
      ...this.head(role, side, { glyphs: this.G, scores: [`${this.inGoal(0)}/10`, `${this.inGoal(1)}/10`] }),
      U.grid({ rows: HM, cols: HM, cells, click: mine }),
      U.text(`Coups : ${Math.max(this.moves[0], this.moves[1])}/${HALMA_LIMIT}`, { size: 'sm' }),
    ];
  }
}

export { shuffle, rnd };
