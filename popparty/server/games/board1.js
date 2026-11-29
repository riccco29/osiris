import { Duel, U, rnd, shuffle, pick } from './_duel.js';

const inb = (r, c, R, C) => r >= 0 && r < R && c >= 0 && c < C;
const best = (list, score, noise = 0) => {
  let top = null;
  let ts = -Infinity;
  for (const x of list) {
    const s = score(x) + (noise ? Math.random() * noise : 0);
    if (s > ts) {
      ts = s;
      top = x;
    }
  }
  return top;
};

// =====================================================================================================================
// GOMOKU — aligne 5 pierres
// =====================================================================================================================
const GN = 13;
const DIR4 = [[0, 1], [1, 0], [1, 1], [1, -1]];

export class Gomoku extends Duel {
  static meta = {
    id: 'gomoku',
    name: 'Gomoku',
    emoji: '⚫',
    tagline: 'Aligne 5 pierres avant ton adversaire.',
    desc: 'Le « 5 en ligne » : chacun son tour, pose une pierre sur le plateau. Le premier qui aligne 5 pierres (ligne, colonne ou diagonale) gagne. Bloque l’autre à temps !',
    rules: [
      'Chacun son tour, touche une case vide pour y poser ta pierre.',
      'Le premier à aligner 5 pierres (horizontal, vertical ou diagonal) gagne.',
      'Pense à bloquer les alignements de 3 et 4 de l’adversaire !',
    ],
    min: 2,
    max: 2,
    color: '#b8863d',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['⚫', '⚪'];

  setup() {
    this.b = Array(GN * GN).fill(-1);
    this.last = -1;
    this.line = null;
    this.n = 0;
    this.turn = 0;
  }

  lineAt(i, s) {
    const r = Math.floor(i / GN);
    const c = i % GN;
    for (const [dr, dc] of DIR4) {
      const cells = [i];
      for (const k of [1, -1]) {
        let y = r + dr * k;
        let x = c + dc * k;
        while (inb(y, x, GN, GN) && this.b[y * GN + x] === s) {
          cells.push(y * GN + x);
          y += dr * k;
          x += dc * k;
        }
      }
      if (cells.length >= 5) return cells;
    }
    return null;
  }

  play(s, i) {
    if (!Number.isInteger(i) || i < 0 || i >= GN * GN || this.b[i] !== -1 || !this.mine(s)) return false;
    this.b[i] = s;
    this.last = i;
    this.n++;
    this.sfxAll('place');
    const line = this.lineAt(i, s);
    if (line) {
      this.line = line;
      this.conclude(s, `${this.name(s)} aligne 5 pierres !`);
    } else if (this.n >= GN * GN) this.conclude(null, 'Plateau plein : égalité');
    else this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a === 'cell') this.play(s, Number(msg.i));
  }

  /** Valeur d'une case pour `who` : motifs d'alignement dans les 4 directions. */
  value(i, who) {
    const r = Math.floor(i / GN);
    const c = i % GN;
    let total = 0;
    for (const [dr, dc] of DIR4) {
      let n = 1;
      let open = 0;
      for (const k of [1, -1]) {
        let y = r + dr * k;
        let x = c + dc * k;
        while (inb(y, x, GN, GN) && this.b[y * GN + x] === who) {
          n++;
          y += dr * k;
          x += dc * k;
        }
        if (inb(y, x, GN, GN) && this.b[y * GN + x] === -1) open++;
      }
      if (n >= 5) total += 100000;
      else if (n === 4) total += open === 2 ? 10000 : open === 1 ? 1000 : 0;
      else if (n === 3) total += open === 2 ? 1000 : open === 1 ? 100 : 0;
      else if (n === 2) total += open === 2 ? 100 : open === 1 ? 10 : 0;
      else total += open === 2 ? 10 : 1;
    }
    return total;
  }

  bot(s) {
    if (!this.mine(s)) return;
    let cand = [];
    for (let i = 0; i < GN * GN; i++) {
      if (this.b[i] !== -1) continue;
      const r = Math.floor(i / GN);
      const c = i % GN;
      let near = false;
      for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2 && !near; dc++) if (inb(r + dr, c + dc, GN, GN) && this.b[(r + dr) * GN + c + dc] !== -1) near = true;
      if (near) cand.push(i);
    }
    if (!cand.length) cand = [Math.floor(GN / 2) * GN + Math.floor(GN / 2)];
    const noise = this.byLevel(9000, 120, 0);
    const mv = best(cand, (i) => {
      const mine = this.value(i, s);
      if (mine >= 100000) return 1e9; // un 5 en ligne : on le joue tout de suite
      return mine * this.byLevel(1, 1.05, 1.15) + this.value(i, 1 - s) * this.byLevel(0.5, 0.95, 1.0);
    }, noise);
    this.play(s, mv);
  }

  ui(role, side) {
    const cells = this.b.map((v, i) => ({
      g: v < 0 ? '' : this.G[v],
      bg: ((i % GN) + Math.floor(i / GN)) % 2 ? '#b8863d' : '#c6944a',
      last: i === this.last && !this.line,
      win: this.line?.includes(i),
      clk: v < 0,
    }));
    return [...this.head(role, side, { glyphs: this.G }), U.grid({ rows: GN, cols: GN, cells, click: this.mine(side) })];
  }
}

// =====================================================================================================================
// OTHELLO
// =====================================================================================================================
const D8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const OW = [
  [100, -20, 10, 5, 5, 10, -20, 100],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [10, -2, 1, 1, 1, 1, -2, 10],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [5, -2, 1, 0, 0, 1, -2, 5],
  [10, -2, 1, 1, 1, 1, -2, 10],
  [-20, -50, -2, -2, -2, -2, -50, -20],
  [100, -20, 10, 5, 5, 10, -20, 100],
];

export class Othello extends Duel {
  static meta = {
    id: 'othello',
    name: 'Othello',
    emoji: '⚪',
    tagline: 'Encadre les pions adverses pour les retourner.',
    desc: 'Le classique Reversi : pose un pion pour encadrer une ligne de pions adverses, ils se retournent et deviennent les tiens. Celui qui a le plus de pions à la fin gagne.',
    rules: [
      'À ton tour, pose un pion de façon à encadrer une ou plusieurs lignes de pions adverses : ils sont retournés.',
      'Les cases possibles sont marquées d’un point. Pas de coup possible ? Tu passes ton tour.',
      'Quand plus personne ne peut jouer, celui qui a le plus de pions gagne. Les coins sont précieux !',
    ],
    min: 2,
    max: 2,
    color: '#1f7a4d',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['⚫', '⚪'];

  setup() {
    this.b = Array(64).fill(-1);
    this.b[27] = 1;
    this.b[28] = 0;
    this.b[35] = 0;
    this.b[36] = 1;
    this.turn = 0;
    this.last = -1;
    this.flipped = [];
  }

  flips(b, i, me) {
    if (b[i] !== -1) return [];
    const r = Math.floor(i / 8);
    const c = i % 8;
    const out = [];
    for (const [dr, dc] of D8) {
      const run = [];
      let y = r + dr;
      let x = c + dc;
      while (inb(y, x, 8, 8) && b[y * 8 + x] === 1 - me) {
        run.push(y * 8 + x);
        y += dr;
        x += dc;
      }
      if (run.length && inb(y, x, 8, 8) && b[y * 8 + x] === me) out.push(...run);
    }
    return out;
  }

  moves(b, me) {
    const out = [];
    for (let i = 0; i < 64; i++) if (b[i] === -1 && this.flips(b, i, me).length) out.push(i);
    return out;
  }

  count(b) {
    return [b.filter((v) => v === 0).length, b.filter((v) => v === 1).length];
  }

  play(s, i) {
    if (!this.mine(s) || !Number.isInteger(i) || i < 0 || i > 63) return false;
    const f = this.flips(this.b, i, s);
    if (!f.length) return false;
    this.b[i] = s;
    for (const j of f) this.b[j] = s;
    this.last = i;
    this.flipped = f;
    this.sfxAll(f.length > 2 ? 'flip' : 'place');
    this.afterMove(s);
    return true;
  }

  afterMove(s) {
    const o = 1 - s;
    if (this.moves(this.b, o).length) return this.next();
    if (this.moves(this.b, s).length) {
      this.say(`${this.name(o)} ne peut pas jouer : il passe.`);
      this.armTurn();
      return;
    }
    const [a, bb] = this.count(this.b);
    this.conclude(a === bb ? null : a > bb ? 0 : 1, a === bb ? `Égalité ${a} – ${bb}` : `${this.name(a > bb ? 0 : 1)} gagne ${Math.max(a, bb)} – ${Math.min(a, bb)}`, [a, bb], 'pions');
  }

  input(s, msg) {
    if (msg.a === 'cell') this.play(s, Number(msg.i));
  }

  bot(s) {
    if (!this.mine(s)) return;
    const mv = this.moves(this.b, s);
    if (!mv.length) return;
    const lvl = this.botLevel;
    let pickMove;
    if (lvl === 0) pickMove = best(mv, (i) => this.flips(this.b, i, s).length * 3 + OW[Math.floor(i / 8)][i % 8] * 0.3, 40);
    else if (lvl === 1) pickMove = best(mv, (i) => OW[Math.floor(i / 8)][i % 8] * 2 + this.flips(this.b, i, s).length, 4);
    else {
      // difficile : 2 coups d'avance (mon coup − la meilleure réponse adverse)
      pickMove = best(mv, (i) => {
        const b2 = this.b.slice();
        for (const j of this.flips(b2, i, s)) b2[j] = s;
        b2[i] = s;
        const reply = this.moves(b2, 1 - s);
        let worst = 0;
        for (const k of reply) worst = Math.max(worst, OW[Math.floor(k / 8)][k % 8] * 2 + this.flips(b2, k, 1 - s).length);
        return OW[Math.floor(i / 8)][i % 8] * 2 + this.flips(this.b, i, s).length - worst * 0.8;
      });
    }
    this.play(s, pickMove);
  }

  ui(role, side) {
    const legal = this.active ? new Set(this.moves(this.b, this.turn)) : new Set();
    const showHl = role === 'phone' ? this.mine(side) : false;
    const cells = this.b.map((v, i) => ({
      g: v < 0 ? '' : this.G[v],
      bg: ((i % 8) + Math.floor(i / 8)) % 2 ? '#1f7a4d' : '#26905a',
      last: i === this.last,
      hl: showHl && legal.has(i),
      clk: v < 0 && legal.has(i),
    }));
    const [a, b] = this.count(this.b);
    return [...this.head(role, side, { glyphs: this.G, scores: [a, b] }), U.grid({ rows: 8, cols: 8, cells, click: showHl }), U.log(this.msgs.slice(-1))];
  }
}

// =====================================================================================================================
// PERCÉE (Breakthrough)
// =====================================================================================================================
export class Breakthrough extends Duel {
  static meta = {
    id: 'breakthrough',
    name: 'Percée',
    emoji: '♟️',
    tagline: 'Fonce vers l’autre bord avant qu’on t’arrête.',
    desc: 'Breakthrough : chaque joueur a 16 pions. Ils avancent tout droit ou en diagonale et capturent en diagonale. Le premier qui atteint la dernière rangée adverse (ou capture tout) gagne.',
    rules: [
      'Touche un de tes pions : ses déplacements possibles s’affichent. Touche la case d’arrivée.',
      'Un pion avance d’une case tout droit ou en diagonale (vers l’avant). Il capture en diagonale seulement.',
      'Atteins la dernière rangée adverse pour gagner, ou capture tous les pions de l’adversaire.',
    ],
    min: 2,
    max: 2,
    color: '#5b6bb5',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['⚪', '⚫'];

  setup() {
    this.b = Array(64).fill(-1);
    for (let c = 0; c < 8; c++) {
      this.b[c] = 1;
      this.b[8 + c] = 1;
      this.b[48 + c] = 0;
      this.b[56 + c] = 0;
    }
    this.sel = -1;
    this.last = -1;
    this.turn = 0;
  }

  dr(s) {
    return s === 0 ? -1 : 1;
  }

  targets(i, s) {
    const r = Math.floor(i / 8);
    const c = i % 8;
    const nr = r + this.dr(s);
    const out = [];
    if (nr < 0 || nr > 7) return out;
    if (this.b[nr * 8 + c] === -1) out.push(nr * 8 + c);
    for (const dc of [-1, 1]) {
      if (!inb(nr, c + dc, 8, 8)) continue;
      const v = this.b[nr * 8 + c + dc];
      if (v === -1 || v === 1 - s) out.push(nr * 8 + c + dc);
    }
    return out;
  }

  move(s, from, to) {
    if (!this.mine(s) || this.b[from] !== s || !this.targets(from, s).includes(to)) return false;
    const cap = this.b[to] === 1 - s;
    this.b[to] = s;
    this.b[from] = -1;
    this.last = to;
    this.sel = -1;
    this.sfxAll(cap ? 'hit' : 'place');
    const r = Math.floor(to / 8);
    if ((s === 0 && r === 0) || (s === 1 && r === 7)) return this.conclude(s, `${this.name(s)} atteint la dernière rangée !`);
    if (!this.b.includes(1 - s)) return this.conclude(s, `${this.name(s)} a capturé tous les pions !`);
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i > 63) return;
    if (this.b[i] === s) {
      this.sel = this.targets(i, s).length ? i : -1;
      this.upd();
    } else if (this.sel >= 0) this.move(s, this.sel, i);
  }

  /** Cases attaquées par l'adversaire / défendues par moi (pour juger de la sécurité d'un coup). */
  attackers(b, i, who) {
    const r = Math.floor(i / 8);
    const c = i % 8;
    const pr = r - this.dr(who); // ligne d'où un pion de `who` peut capturer en i
    let n = 0;
    for (const dc of [-1, 1]) if (inb(pr, c + dc, 8, 8) && b[pr * 8 + c + dc] === who) n++;
    return n;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const all = [];
    for (let i = 0; i < 64; i++) if (this.b[i] === s) for (const t of this.targets(i, s)) all.push([i, t]);
    if (!all.length) return;
    const win = all.find(([, t]) => Math.floor(t / 8) === (s === 0 ? 0 : 7));
    if (win && this.botLevel > 0) return void this.move(s, win[0], win[1]);
    const lvl = this.botLevel;
    const mv = best(all, ([f, t]) => {
      const cap = this.b[t] === 1 - s ? 30 : 0;
      const adv = (s === 0 ? 7 - Math.floor(t / 8) : Math.floor(t / 8)) * 2;
      let safe = 0;
      if (lvl > 0) {
        const b2 = this.b.slice();
        b2[t] = s;
        b2[f] = -1;
        const att = this.attackers(b2, t, 1 - s);
        const def = this.attackers(b2, t, s) ;
        safe = att > def ? -40 : att ? -8 : 6;
      }
      return cap + adv + safe;
    }, this.byLevel(60, 6, 1));
    this.move(s, mv[0], mv[1]);
  }

  ui(role, side) {
    const hl = new Set(this.sel >= 0 && this.mine(side) ? this.targets(this.sel, side) : []);
    const cells = this.b.map((v, i) => ({
      g: v < 0 ? '' : this.G[v],
      bg: ((i % 8) + Math.floor(i / 8)) % 2 ? '#4a5aa0' : '#6a7ac8',
      sel: i === this.sel,
      last: i === this.last,
      hl: hl.has(i),
      clk: (v === side && this.targets(i, side).length > 0) || hl.has(i),
    }));
    const n = [this.b.filter((v) => v === 0).length, this.b.filter((v) => v === 1).length];
    return [...this.head(role, side, { glyphs: this.G, scores: n }), U.grid({ rows: 8, cols: 8, cells, click: this.mine(side) })];
  }
}

// =====================================================================================================================
// ISOLA
// =====================================================================================================================
const IN = 7;

export class Isola extends Duel {
  static meta = {
    id: 'isola',
    name: 'Isola',
    emoji: '🏝️',
    tagline: 'Déplace-toi, puis fais disparaître une case : isole l’autre !',
    desc: 'Chaque tour : 1) déplace ton pion d’une case, 2) retire n’importe quelle case libre du plateau. Celui qui ne peut plus bouger a perdu : piège ton adversaire sur son île !',
    rules: [
      'Étape 1 : touche une case voisine (même en diagonale) pour y déplacer ton pion.',
      'Étape 2 : touche une case libre pour la faire disparaître (elle devient un trou).',
      'Si un joueur ne peut plus se déplacer au début de son tour, il perd !',
    ],
    min: 2,
    max: 2,
    color: '#4a6fa5',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.tile = Array(IN * IN).fill(true);
    this.pos = [6 * IN + 3, 3];
    this.stage = 'move';
    this.last = -1;
    this.turn = 0;
  }

  neigh(i) {
    const r = Math.floor(i / IN);
    const c = i % IN;
    const out = [];
    for (const [dr, dc] of D8) if (inb(r + dr, c + dc, IN, IN)) out.push((r + dr) * IN + c + dc);
    return out;
  }

  dests(s, pos = this.pos, tile = this.tile) {
    return this.neigh(pos[s]).filter((j) => tile[j] && j !== pos[1 - s]);
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= IN * IN) return;
    if (this.stage === 'move') {
      if (!this.dests(s).includes(i)) return;
      this.pos[s] = i;
      this.stage = 'remove';
      this.sfxAll('place');
      this.upd();
    } else if (this.tile[i] && i !== this.pos[0] && i !== this.pos[1]) {
      this.tile[i] = false;
      this.last = i;
      this.sfxAll('crash');
      this.endTurn(s);
    }
  }

  endTurn(s) {
    this.stage = 'move';
    if (!this.dests(1 - s).length) return this.conclude(s, `${this.name(1 - s)} est bloqué : ${this.name(s)} gagne !`);
    this.next();
  }

  bot(s) {
    if (!this.mine(s)) return;
    if (this.stage === 'move') {
      const ds = this.dests(s);
      if (!ds.length) return;
      const mv = best(ds, (j) => {
        const pos = this.pos.slice();
        pos[s] = j;
        return this.dests(s, pos).length * 2 - this.dests(1 - s, pos).length * 3;
      }, this.byLevel(10, 1.5, 0.3));
      this.input(s, { a: 'cell', i: mv });
    }
    if (this.stage !== 'remove' || !this.mine(s)) return;
    const cand = [];
    for (let i = 0; i < IN * IN; i++) if (this.tile[i] && i !== this.pos[0] && i !== this.pos[1]) cand.push(i);
    const mv = best(cand, (i) => {
      const tile = this.tile.slice();
      tile[i] = false;
      return -this.dests(1 - s, this.pos, tile).length * 3 + this.dests(s, this.pos, tile).length;
    }, this.byLevel(40, 3, 0.2));
    this.input(s, { a: 'cell', i: mv });
  }

  ui(role, side) {
    const mine = this.mine(side);
    const hl = new Set(mine && this.stage === 'move' ? this.dests(side) : []);
    const cells = this.tile.map((on, i) => {
      const pawn = this.pos.indexOf(i);
      return {
        g: pawn >= 0 ? this.G[pawn] : '',
        bg: on ? (((i % IN) + Math.floor(i / IN)) % 2 ? '#3d6aa8' : '#4a7bc0') : '#10142d',
        dim: !on,
        hl: hl.has(i),
        last: i === this.last && on === false,
        clk: mine && (this.stage === 'move' ? hl.has(i) : on && pawn < 0),
      };
    });
    const status = this.phase === 'over' ? null : this.mine(side) ? (this.stage === 'move' ? '👉 1) Déplace ton pion' : '👉 2) Retire une case libre') : role === 'tv' ? `${this.name(this.turn)} : ${this.stage === 'move' ? 'déplace son pion' : 'retire une case'}` : `⏳ ${this.name(this.turn)} joue…`;
    return [...this.head(role, side, { glyphs: this.G, status }), U.grid({ rows: IN, cols: IN, cells, click: mine })];
  }
}

export { shuffle, pick, rnd };
