import { Duel, U, best, rnd, shuffle, pick } from './_duel.js';

// =====================================================================================================================
// AWALÉ (Oware)
// =====================================================================================================================
export class Awale extends Duel {
  static meta = {
    id: 'awale',
    name: 'Awalé',
    emoji: '🌰',
    tagline: 'Sème les graines, capture celles de l’adversaire.',
    desc: 'Le jeu de semailles africain : prends les graines d’un de tes trous et sème-les une par une, dans le sens inverse des aiguilles d’une montre. Si ta dernière graine tombe chez l’adversaire sur un trou à 2 ou 3 graines, tu les captures !',
    rules: [
      'Touche un de tes trous (rangée du bas) : les graines sont semées dans les trous suivants, sens inverse des aiguilles d’une montre.',
      'Si la dernière graine tombe chez l’adversaire et porte son trou à 2 ou 3 graines, tu captures ce trou (et les précédents qui en ont 2 ou 3).',
      'Le premier qui capture 25 graines gagne. Si l’adversaire n’a plus de graines, tu dois lui en donner si tu peux.',
    ],
    min: 2,
    max: 2,
    color: '#8d6e63',
    duration: '6 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  setup() {
    this.p = Array(12).fill(4);
    this.store = [0, 0];
    this.last = -1;
    this.plies = 0;
    this.turn = 0;
  }

  own(s, i) {
    return s === 0 ? i < 6 : i >= 6;
  }

  /** Simule un coup : renvoie { p, cap, last } ou null si illégal. */
  sim(p0, s, i) {
    if (!this.own(s, i) || p0[i] === 0) return null;
    const p = p0.slice();
    let n = p[i];
    p[i] = 0;
    let k = i;
    while (n > 0) {
      k = (k + 1) % 12;
      if (k === i) continue;
      p[k]++;
      n--;
    }
    let cap = 0;
    if (!this.own(s, k)) {
      const take = [];
      let j = k;
      while (!this.own(s, j) && (p[j] === 2 || p[j] === 3)) {
        take.push(j);
        j = (j + 11) % 12;
      }
      const left = p.filter((v, x) => !this.own(s, x) && !take.includes(x)).reduce((a, b) => a + b, 0);
      if (take.length && left > 0) {
        for (const x of take) {
          cap += p[x];
          p[x] = 0;
        }
      }
    }
    return { p, cap, last: k };
  }

  legal(s) {
    const mine = [];
    for (let i = 0; i < 12; i++) if (this.own(s, i) && this.p[i] > 0) mine.push(i);
    const oppEmpty = this.p.every((v, i) => this.own(s, i) || v === 0);
    if (!oppEmpty) return mine;
    return mine.filter((i) => {
      const r = this.sim(this.p, s, i);
      return r.p.some((v, x) => !this.own(s, x) && v > 0);
    });
  }

  play(s, i) {
    if (!this.mine(s) || !Number.isInteger(i) || i < 0 || i > 11 || !this.legal(s).includes(i)) return false;
    const r = this.sim(this.p, s, i);
    this.p = r.p;
    this.last = r.last;
    this.store[s] += r.cap;
    this.sfxAll(r.cap ? 'coin' : 'place');
    if (r.cap) this.say(`${this.name(s)} capture ${r.cap} graines !`);
    if (this.store[s] >= 25) return this.conclude(s, `${this.name(s)} gagne avec ${this.store[s]} graines`, [...this.store], 'graines');
    const o = 1 - s;
    if (!this.legal(o).length) return this.settle();
    // parties sans fin : chacun garde les graines de son côté (règle de la répétition)
    if (++this.plies >= 120) return this.settle();
    this.next();
    return true;
  }

  /** Fin de partie sans 25 graines : chacun ramasse les graines restées de son côté. */
  settle() {
    for (const side of [0, 1]) this.store[side] += this.p.filter((v, x) => this.own(side, x)).reduce((a, b) => a + b, 0);
    this.p = Array(12).fill(0);
    const [a, b] = this.store;
    return this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? `Égalité ${a} – ${b}` : `${this.name(a > b ? 0 : 1)} gagne ${Math.max(a, b)} – ${Math.min(a, b)}`, [a, b], 'graines');
  }

  input(s, msg) {
    if (msg.a === 'cell') this.play(s, this.fromCell(s, Number(msg.i)));
  }

  /** Les 12 trous sont affichés en 2 lignes ; chaque joueur voit SA rangée en bas. */
  cellOf(side, k) {
    // k = indice de trou (0..11) → indice dans la grille 2×6 vue par `side` (-1 : TV = côté 0)
    const v = side === 1 ? 1 : 0;
    const r = k < 6 ? 1 : 0; // rangée de côté 0 en bas
    const c = k < 6 ? k : 11 - k;
    return v === 0 ? r * 6 + c : (1 - r) * 6 + (5 - c);
  }

  fromCell(side, i) {
    for (let k = 0; k < 12; k++) if (this.cellOf(side, k) === i) return k;
    return -1;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const mv = this.legal(s);
    if (!mv.length) return;
    const lvl = this.botLevel;
    const pickMove = best(mv, (i) => {
      const r = this.sim(this.p, s, i);
      if (lvl === 0) return Math.random() * 5;
      let sc = r.cap * 10;
      if (lvl === 2) {
        // 2 coups d'avance : on retranche la meilleure capture de l'adversaire
        let worst = 0;
        const tmp = this.p;
        this.p = r.p;
        for (const j of this.legal(1 - s)) worst = Math.max(worst, this.sim(this.p, 1 - s, j).cap);
        this.p = tmp;
        sc -= worst * 9;
      }
      return sc + (this.p[i] > 8 ? 1 : 0);
    }, lvl === 1 ? 6 : 1);
    this.play(s, pickMove);
  }

  ui(role, side) {
    const sd = side === 1 ? 1 : 0;
    const cells = Array(12);
    for (let k = 0; k < 12; k++) {
      const mine = this.own(sd, k);
      cells[this.cellOf(sd, k)] = {
        g: String(this.p[k]),
        bg: mine ? '#8d6e63' : '#6d4c41',
        last: k === this.last,
        clk: this.mine(side) && this.own(side, k) && this.p[k] > 0 && this.legal(side).includes(k),
        dim: this.p[k] === 0,
      };
    }
    return [...this.head(role, side, { scores: this.store }), U.grid({ rows: 2, cols: 6, cells, click: this.mine(side) }), U.text('Greniers : ' + this.store.map((v, s) => `${this.name(s)} ${v}`).join(' · '), { size: 'sm' }), U.log(this.msgs.slice(-2))];
  }
}

// =====================================================================================================================
// ALLUMETTES (Nim, version Marienbad : celui qui prend la dernière perd)
// =====================================================================================================================
export class Nim extends Duel {
  static meta = {
    id: 'nim',
    name: 'Allumettes',
    emoji: '🕯️',
    tagline: 'Ne prends surtout pas la dernière !',
    desc: 'Le jeu de Marienbad : des bougies alignées en rangées. À ton tour, choisis une bougie : elle disparaît avec toutes celles de sa rangée situées à sa droite. Celui qui prend la dernière bougie a perdu.',
    rules: [
      'Touche une bougie : elle est retirée, ainsi que toutes celles qui sont à sa droite dans la même rangée.',
      'Tu dois retirer au moins une bougie par tour, dans une seule rangée.',
      'Celui qui prend la dernière bougie perd !',
    ],
    min: 2,
    max: 2,
    color: '#a07c46',
    duration: '3 min',
    tags: ['plateau', 'reflexion', 'duo'],
    bots: true,
  };

  setup() {
    this.rows = [1, 3, 5, 7];
    this.last = null;
    this.turn = 0;
  }

  total() {
    return this.rows.reduce((a, b) => a + b, 0);
  }

  play(s, r, c) {
    if (!this.mine(s) || !Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r > 3 || c < 0 || c >= this.rows[r]) return false;
    this.rows[r] = c;
    this.last = r;
    this.sfxAll('wood');
    if (this.total() === 0) return this.conclude(1 - s, `${this.name(s)} prend la dernière bougie : ${this.name(1 - s)} gagne !`);
    this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a !== 'cell') return;
    const i = Number(msg.i);
    this.play(s, Math.floor(i / 7), i % 7);
  }

  bot(s) {
    if (!this.mine(s)) return;
    const moves = [];
    this.rows.forEach((n, r) => {
      for (let c = 0; c < n; c++) moves.push([r, c]);
    });
    if (!moves.length) return;
    const lvl = this.botLevel;
    const optimal = Math.random() < [0.15, 0.7, 1][lvl];
    let mv = null;
    if (optimal) {
      // stratégie de la version « misère » : jeu normal tant qu'il y a une rangée de plus d'une bougie
      const big = this.rows.filter((n) => n >= 2).length;
      for (const [r, c] of moves) {
        const rows = this.rows.slice();
        rows[r] = c;
        const bigAfter = rows.filter((n) => n >= 2).length;
        const ones = rows.filter((n) => n === 1).length;
        const tot = rows.reduce((a, b) => a + b, 0);
        if (tot === 0) continue; // on évite de prendre la dernière
        const ok = bigAfter === 0 ? ones % 2 === 1 : rows.reduce((a, b) => a ^ b, 0) === 0;
        if (ok) {
          mv = [r, c];
          break;
        }
      }
      void big;
    }
    mv ??= pick(moves.filter(([r, c]) => this.total() - (this.rows[r] - c) > 0).concat(moves.length === 1 ? moves : []));
    mv ??= moves[0];
    this.play(s, mv[0], mv[1]);
  }

  ui(role, side) {
    const cells = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) cells.push({ g: c < this.rows[r] ? '🕯️' : '', bg: c < this.rows[r] ? '#3a2e1e' : '#ffffff08', last: r === this.last && c === this.rows[r], clk: c < this.rows[r] });
    }
    return [...this.head(role, side), U.grid({ rows: 4, cols: 7, cells, click: this.mine(side) }), U.text(`Bougies restantes : ${this.total()}`, { size: 'sm' })];
  }
}

// =====================================================================================================================
// PETITS CARRÉS (Dots and Boxes)
// =====================================================================================================================
const BN = 5;
const BW = BN * 2 + 1;

export class Boxes extends Duel {
  static meta = {
    id: 'boxes',
    name: 'Petits carrés',
    emoji: '🔲',
    tagline: 'Ferme des carrés pour les gagner !',
    desc: 'Relie les points un trait à la fois. Celui qui ferme le 4ᵉ côté d’un carré le gagne et rejoue. Attention : ne donne pas le 3ᵉ côté à l’adversaire ! Le plus de carrés remporte la partie.',
    rules: [
      'Touche un trait entre deux points pour le tracer.',
      'Si ton trait ferme un carré, il est à toi et tu rejoues.',
      'Évite de tracer le 3ᵉ côté d’un carré : l’adversaire le fermerait ! Le plus de carrés gagne.',
    ],
    min: 2,
    max: 2,
    color: '#4c6ef5',
    duration: '5 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  G = ['🔴', '🔵'];

  setup() {
    this.e = Array(BW * BW).fill(-1); // arêtes : propriétaire du trait
    this.box = Array(BN * BN).fill(-1);
    this.score = [0, 0];
    this.last = -1;
    this.turn = 0;
  }

  kind(i) {
    const r = Math.floor(i / BW);
    const c = i % BW;
    if (r % 2 === 0 && c % 2 === 0) return 'dot';
    if (r % 2 === 0) return 'h';
    if (c % 2 === 0) return 'v';
    return 'box';
  }

  nSides(br, bc, e = this.e) {
    // les 4 arêtes du carré (br, bc)
    const r = br * 2 + 1;
    const c = bc * 2 + 1;
    return [(r - 1) * BW + c, (r + 1) * BW + c, r * BW + c - 1, r * BW + c + 1].filter((x) => e[x] >= 0).length;
  }

  boxesOf(i) {
    const r = Math.floor(i / BW);
    const c = i % BW;
    const out = [];
    if (this.kind(i) === 'h') {
      if (r > 0) out.push([(r - 2) / 2, (c - 1) / 2]);
      if (r < BW - 1) out.push([r / 2, (c - 1) / 2]);
    } else {
      if (c > 0) out.push([(r - 1) / 2, (c - 2) / 2]);
      if (c < BW - 1) out.push([(r - 1) / 2, c / 2]);
    }
    return out;
  }

  play(s, i) {
    if (!this.mine(s) || !Number.isInteger(i) || i < 0 || i >= BW * BW || !['h', 'v'].includes(this.kind(i)) || this.e[i] >= 0) return false;
    this.e[i] = s;
    this.last = i;
    let got = 0;
    for (const [br, bc] of this.boxesOf(i)) {
      if (this.box[br * BN + bc] < 0 && this.nSides(br, bc) === 4) {
        this.box[br * BN + bc] = s;
        this.score[s]++;
        got++;
      }
    }
    this.sfxAll(got ? 'coin' : 'wood');
    if (this.box.every((v) => v >= 0)) {
      const [a, b] = this.score;
      return this.conclude(a === b ? null : a > b ? 0 : 1, a === b ? `Égalité ${a} – ${b}` : `${this.name(a > b ? 0 : 1)} gagne ${Math.max(a, b)} – ${Math.min(a, b)}`, [a, b], 'carrés');
    }
    if (got) this.armTurn(); // on rejoue
    else this.next();
    return true;
  }

  input(s, msg) {
    if (msg.a === 'cell') this.play(s, Number(msg.i));
  }

  free() {
    const out = [];
    for (let i = 0; i < BW * BW; i++) if (['h', 'v'].includes(this.kind(i)) && this.e[i] < 0) out.push(i);
    return out;
  }

  /** Nombre de carrés que l'adversaire pourrait enchaîner après ce trait (capture gloutonne). */
  gift(i, s) {
    const e = this.e.slice();
    const bx = this.box.slice();
    e[i] = s;
    let taken = 0;
    for (const [br, bc] of this.boxesOf(i)) if (bx[br * BN + bc] < 0 && this.nSides(br, bc, e) === 4) bx[br * BN + bc] = s;
    let again = true;
    while (again) {
      again = false;
      for (let br = 0; br < BN && !again; br++) {
        for (let bc = 0; bc < BN && !again; bc++) {
          if (bx[br * BN + bc] >= 0 || this.nSides(br, bc, e) !== 3) continue;
          // l'adversaire ferme ce carré
          const r = br * 2 + 1;
          const c = bc * 2 + 1;
          const miss = [(r - 1) * BW + c, (r + 1) * BW + c, r * BW + c - 1, r * BW + c + 1].find((x) => e[x] < 0);
          e[miss] = 1 - s;
          bx[br * BN + bc] = 1 - s;
          taken++;
          for (const [r2, c2] of this.boxesOf(miss)) if (bx[r2 * BN + c2] < 0 && this.nSides(r2, c2, e) === 4) {
            bx[r2 * BN + c2] = 1 - s;
            taken++;
          }
          again = true;
        }
      }
    }
    return taken;
  }

  bot(s) {
    if (!this.mine(s)) return;
    const free = this.free();
    if (!free.length) return;
    const lvl = this.botLevel;
    // 1) fermer un carré quand c'est possible
    const closing = free.filter((i) => this.boxesOf(i).some(([br, bc]) => this.box[br * BN + bc] < 0 && this.nSides(br, bc) === 3));
    if (closing.length && (lvl > 0 || Math.random() < 0.7)) return void this.play(s, pick(closing));
    if (lvl === 0) return void this.play(s, pick(free));
    // 2) tracer un trait « sûr » (qui ne crée pas de 3ᵉ côté)
    const safe = free.filter((i) => this.boxesOf(i).every(([br, bc]) => this.nSides(br, bc) < 2));
    if (safe.length) return void this.play(s, pick(safe));
    // 3) sinon, offrir le moins de carrés possible
    const mv = best(free, (i) => -this.gift(i, s), lvl === 1 ? 1.5 : 0.1);
    this.play(s, mv);
  }

  ui(role, side) {
    const cells = this.e.map((own, i) => {
      const k = this.kind(i);
      if (k === 'dot') return { k: 'dot' };
      if (k === 'box') {
        const o = this.box[((Math.floor(i / BW) - 1) / 2) * BN + (i % BW - 1) / 2];
        return { k: 'box', g: o >= 0 ? this.G[o] : '', bg: o >= 0 ? (o === 0 ? '#ef476f66' : '#4cc9f066') : '#ffffff0d', clk: false };
      }
      return { k, bg: own >= 0 ? (own === 0 ? '#ef476f' : '#4cc9f0') : '#ffffff2a', last: i === this.last, clk: own < 0 };
    });
    const w = [];
    const h = [];
    for (let i = 0; i < BW; i++) {
      w.push(i % 2 ? 1 : 0.4);
      h.push(i % 2 ? 1 : 0.4);
    }
    return [...this.head(role, side, { glyphs: this.G, scores: this.score }), U.grid({ rows: BW, cols: BW, cells, tracks: { c: w, r: h }, click: this.mine(side) })];
  }
}

// =====================================================================================================================
// RENARD ET POULES (Fox and Geese)
// =====================================================================================================================
const FN = 7;
const GOOSE_LIMIT = 100;
const validF = (r, c) => r >= 0 && r < FN && c >= 0 && c < FN && !((r < 2 || r > 4) && (c < 2 || c > 4));

export class FoxGeese extends Duel {
  static meta = {
    id: 'foxgeese',
    name: 'Renard et poules',
    emoji: '🦊',
    tagline: 'Un renard rusé contre treize poules solidaires.',
    desc: 'Un joueur est le renard, l’autre mène les poules (rôles tirés au sort). Le renard saute par-dessus une poule pour la manger. Les poules avancent ensemble pour l’encercler : si le renard ne peut plus bouger, les poules gagnent !',
    rules: [
      'Le renard 🦊 se déplace d’une case dans toutes les directions et peut sauter par-dessus une poule voisine (vers une case vide) pour la capturer.',
      'Les poules 🐔 avancent d’une case vers le haut ou sur le côté (jamais en arrière) : elles doivent rester groupées.',
      'Le renard gagne en capturant 6 poules (ou si les poules n’ont pas piégé le renard en 100 coups) ; les poules gagnent si le renard est bloqué.',
    ],
    min: 2,
    max: 2,
    color: '#e67e22',
    duration: '7 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  setup() {
    this.foxSide = rnd(2);
    this.fox = 3 * FN + 3;
    this.geese = new Set();
    for (let r = 4; r < FN; r++) for (let c = 0; c < FN; c++) if (validF(r, c)) this.geese.add(r * FN + c);
    this.caught = 0;
    this.gmoves = 0;
    this.sel = -1;
    this.last = -1;
    this.turn = this.foxSide; // le renard commence
  }

  isFox(s) {
    return s === this.foxSide;
  }

  foxMoves(fox = this.fox, geese = this.geese) {
    const out = [];
    const r = Math.floor(fox / FN);
    const c = fox % FN;
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const y = r + dr;
      const x = c + dc;
      if (!validF(y, x)) continue;
      const j = y * FN + x;
      if (!geese.has(j)) out.push({ to: j });
      else {
        const y2 = y + dr;
        const x2 = c + dc * 2;
        if (validF(y2, x2) && !geese.has(y2 * FN + x2)) out.push({ to: y2 * FN + x2, cap: j });
      }
    }
    return out;
  }

  gooseMoves(g, fox = this.fox, geese = this.geese) {
    const r = Math.floor(g / FN);
    const c = g % FN;
    const out = [];
    for (const [dr, dc] of [[-1, 0], [0, -1], [0, 1]]) {
      const y = r + dr;
      const x = c + dc;
      if (validF(y, x) && !geese.has(y * FN + x) && y * FN + x !== fox) out.push(y * FN + x);
    }
    return out;
  }

  /** Surface atteignable par le renard sans franchir de poule (plus elle est petite, plus il est coincé). */
  area(from, geese) {
    const seen = new Set([from]);
    const st = [from];
    while (st.length) {
      const k = st.pop();
      const r = Math.floor(k / FN);
      const c = k % FN;
      for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const y = r + dr;
        const x = c + dc;
        const j = y * FN + x;
        if (validF(y, x) && !geese.has(j) && !seen.has(j)) {
          seen.add(j);
          st.push(j);
        }
      }
    }
    return seen.size;
  }

  anyGooseMove() {
    for (const g of this.geese) if (this.gooseMoves(g).length) return true;
    return false;
  }

  moveFox(s, to) {
    if (!this.mine(s) || !this.isFox(s)) return false;
    const m = this.foxMoves().find((x) => x.to === to);
    if (!m) return false;
    this.fox = to;
    this.last = to;
    if (m.cap !== undefined) {
      this.geese.delete(m.cap);
      this.caught++;
      this.sfxAll('hit');
      this.say(`${this.name(s)} mange une poule ! (${this.caught}/6)`);
      if (this.caught >= 6) return this.conclude(s, `Le renard a mangé 6 poules : ${this.name(s)} gagne !`);
    } else this.sfxAll('place');
    this.sel = -1;
    this.finishTurn(s);
    return true;
  }

  moveGoose(s, from, to) {
    if (!this.mine(s) || this.isFox(s) || !this.geese.has(from) || !this.gooseMoves(from).includes(to)) return false;
    this.geese.delete(from);
    this.geese.add(to);
    this.last = to;
    this.sel = -1;
    this.gmoves++;
    this.sfxAll('place');
    if (!this.foxMoves().length) return this.conclude(s, `Le renard est piégé : ${this.name(s)} gagne !`);
    if (this.gmoves >= GOOSE_LIMIT) return this.conclude(1 - s, `Les poules ont tourné en rond : ${this.name(1 - s)} (renard) gagne !`);
    this.next();
    return true;
  }

  finishTurn(s) {
    if (this.isFox(s)) {
      if (!this.anyGooseMove()) return this.conclude(s, 'Les poules sont bloquées : le renard gagne !');
    } else if (!this.foxMoves().length) return this.conclude(s, `Le renard est piégé : ${this.name(s)} gagne !`);
    this.next();
  }

  input(s, msg) {
    if (msg.a !== 'cell' || !this.mine(s)) return;
    const i = Number(msg.i);
    if (!Number.isInteger(i) || i < 0 || i >= FN * FN || !validF(Math.floor(i / FN), i % FN)) return;
    if (this.isFox(s)) return void this.moveFox(s, i);
    if (this.geese.has(i)) {
      this.sel = this.gooseMoves(i).length ? i : -1;
      this.upd();
    } else if (this.sel >= 0) this.moveGoose(s, this.sel, i);
  }

  bot(s) {
    if (!this.mine(s)) return;
    const lvl = this.botLevel;
    if (this.isFox(s)) {
      const ms = this.foxMoves();
      if (!ms.length) return;
      const pickM = best(ms, (m) => {
        const geese = new Set(this.geese);
        if (m.cap !== undefined) geese.delete(m.cap);
        const next = this.foxMoves(m.to, geese);
        const caps = next.filter((x) => x.cap !== undefined).length;
        return (m.cap !== undefined ? 50 : 0) + caps * 8 + next.length - (lvl === 0 ? 0 : 0);
      }, this.byLevel(40, 4, 0.5));
      return void this.moveFox(s, pickM.to);
    }
    const all = [];
    for (const g of this.geese) for (const t of this.gooseMoves(g)) all.push([g, t]);
    if (!all.length) return;
    // Petite recherche : coup de poule, réponse du renard, (coup de poule, réponse) pour les niveaux supérieurs.
    const depth = this.byLevel(1, 2, 3);
    const evalPos = (geese, fox, caught) => {
      const threats = this.foxMoves(fox, geese).filter((x) => x.cap !== undefined).length;
      let adv = 0;
      for (const g of geese) adv += Math.floor(g / FN);
      return -caught * 150 - threats * 60 - this.area(fox, geese) * 1.2 - adv * 2;
    };
    const foxPly = (geese, fox, caught, d) => {
      const ms = this.foxMoves(fox, geese);
      if (!ms.length) return 1e6;
      let worst = Infinity;
      for (const m of ms) {
        let sc;
        let g2 = geese;
        let c2 = caught;
        if (m.cap !== undefined) {
          g2 = new Set(geese);
          g2.delete(m.cap);
          c2++;
        }
        if (c2 >= 6) sc = -1e6;
        else if (d <= 0) sc = evalPos(g2, m.to, c2);
        else sc = goosePly(g2, m.to, c2, d - 1);
        if (sc < worst) worst = sc;
      }
      return worst;
    };
    const goosePly = (geese, fox, caught, d) => {
      let top = -Infinity;
      for (const g of geese) {
        for (const t of this.gooseMoves(g, fox, geese)) {
          const g2 = new Set(geese);
          g2.delete(g);
          g2.add(t);
          const sc = foxPly(g2, fox, caught, d - 1);
          if (sc > top) top = sc;
        }
      }
      return top === -Infinity ? evalPos(geese, fox, caught) : top;
    };
    const pickM = best(all, ([g, t]) => {
      const geese = new Set(this.geese);
      geese.delete(g);
      geese.add(t);
      const sc = foxPly(geese, this.fox, this.caught, depth - 1);
      return sc + (Math.floor(t / FN) < Math.floor(g / FN) ? 1 : 0);
    }, this.byLevel(60, 6, 0.1));
    this.moveGoose(s, pickM[0], pickM[1]);
  }

  ui(role, side) {
    const mine = this.mine(side);
    let hl = new Set();
    if (mine) {
      if (this.isFox(side)) hl = new Set(this.foxMoves().map((m) => m.to));
      else if (this.sel >= 0) hl = new Set(this.gooseMoves(this.sel));
    }
    const cells = [];
    for (let r = 0; r < FN; r++) {
      for (let c = 0; c < FN; c++) {
        const i = r * FN + c;
        if (!validF(r, c)) {
          cells.push({ k: 'none' });
          continue;
        }
        cells.push({
          g: i === this.fox ? '🦊' : this.geese.has(i) ? '🐔' : '',
          bg: (r + c) % 2 ? '#5d4a8a' : '#6e5a9e',
          sel: i === this.sel,
          last: i === this.last,
          hl: hl.has(i),
          clk: mine && (hl.has(i) || (!this.isFox(side) && this.geese.has(i) && this.gooseMoves(i).length > 0)),
        });
      }
    }
    const glyphs = [this.isFox(0) ? '🦊' : '🐔', this.isFox(1) ? '🦊' : '🐔'];
    const scores = [this.isFox(0) ? `${this.caught}/6` : `${this.geese.size} poules`, this.isFox(1) ? `${this.caught}/6` : `${this.geese.size} poules`];
    return [...this.head(role, side, { glyphs, scores }), U.grid({ rows: FN, cols: FN, cells, click: mine }), U.text(this.isFox(side) ? `Poules restantes : ${this.geese.size}` : `Coups de poules : ${this.gmoves}/${GOOSE_LIMIT}`, { size: 'sm' }), U.log(this.msgs.slice(-1))];
  }
}

export { shuffle, pick, rnd };
