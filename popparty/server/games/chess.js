import { Game } from '../game.js';
import { rnd } from '../util.js';

const TURN_MS = 150000;
const VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

export function initial() {
  const back = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
  const b = Array(64).fill(null);
  for (let c = 0; c < 8; c++) {
    b[c] = 'b' + back[c];
    b[8 + c] = 'bP';
    b[48 + c] = 'wP';
    b[56 + c] = 'w' + back[c];
  }
  return { board: b, turn: 'w', cr: { wK: true, wQ: true, bK: true, bQ: true }, ep: -1, half: 0 };
}

export function attacked(b, sq, by) {
  const r = Math.floor(sq / 8);
  const c = sq % 8;
  const pr = by === 'w' ? r + 1 : r - 1;
  for (const dc of [-1, 1]) if (inb(pr, c + dc) && b[pr * 8 + c + dc] === by + 'P') return true;
  for (const [dr, dc] of KN) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'N') return true;
  for (const [dr, dc] of KG) if (inb(r + dr, c + dc) && b[(r + dr) * 8 + c + dc] === by + 'K') return true;
  for (const [dirs, kinds] of [[DIAG, 'BQ'], [ORTH, 'RQ']]) {
    for (const [dr, dc] of dirs) {
      let rr = r + dr;
      let cc = c + dc;
      while (inb(rr, cc)) {
        const p = b[rr * 8 + cc];
        if (p) { if (p[0] === by && kinds.includes(p[1])) return true; break; }
        rr += dr;
        cc += dc;
      }
    }
  }
  return false;
}

const kingSq = (b, col) => b.indexOf(col + 'K');
export const inCheck = (b, col) => attacked(b, kingSq(b, col), col === 'w' ? 'b' : 'w');

function pseudo(st, col) {
  const { board: b, cr, ep } = st;
  const out = [];
  const enemy = col === 'w' ? 'b' : 'w';
  for (let sq = 0; sq < 64; sq++) {
    const p = b[sq];
    if (!p || p[0] !== col) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const t = p[1];
    const push = (to, extra = {}) => out.push({ from: sq, to, ...extra });
    if (t === 'P') {
      const dr = col === 'w' ? -1 : 1;
      const start = col === 'w' ? 6 : 1;
      const last = col === 'w' ? 0 : 7;
      if (inb(r + dr, c) && !b[(r + dr) * 8 + c]) {
        push((r + dr) * 8 + c, r + dr === last ? { promo: 'Q' } : {});
        if (r === start && !b[(r + 2 * dr) * 8 + c]) push((r + 2 * dr) * 8 + c, { dbl: true });
      }
      for (const dc of [-1, 1]) {
        if (!inb(r + dr, c + dc)) continue;
        const to = (r + dr) * 8 + c + dc;
        if (b[to] && b[to][0] === enemy) push(to, r + dr === last ? { promo: 'Q' } : {});
        else if (to === ep) push(to, { enp: true });
      }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, dc] of t === 'N' ? KN : KG) {
        if (!inb(r + dr, c + dc)) continue;
        const to = (r + dr) * 8 + c + dc;
        if (!b[to] || b[to][0] === enemy) push(to);
      }
      if (t === 'K') {
        const home = col === 'w' ? 60 : 4;
        if (sq === home && !attacked(b, home, enemy)) {
          if (cr[col + 'K'] && !b[home + 1] && !b[home + 2] && b[home + 3] === col + 'R' && !attacked(b, home + 1, enemy) && !attacked(b, home + 2, enemy)) push(home + 2, { castle: 'K' });
          if (cr[col + 'Q'] && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === col + 'R' && !attacked(b, home - 1, enemy) && !attacked(b, home - 2, enemy)) push(home - 2, { castle: 'Q' });
        }
      }
    } else {
      const dirs = t === 'B' ? DIAG : t === 'R' ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, dc] of dirs) {
        let rr = r + dr;
        let cc = c + dc;
        while (inb(rr, cc)) {
          const to = rr * 8 + cc;
          if (!b[to]) push(to);
          else { if (b[to][0] === enemy) push(to); break; }
          rr += dr;
          cc += dc;
        }
      }
    }
  }
  return out;
}

export function apply(st, m) {
  const b = st.board.slice();
  const col = st.turn;
  const p = b[m.from];
  const cr = { ...st.cr };
  let ep = -1;
  let half = st.half + 1;
  if (b[m.to] || p[1] === 'P') half = 0;
  b[m.to] = m.promo ? col + m.promo : p;
  b[m.from] = null;
  if (m.enp) b[m.to + (col === 'w' ? 8 : -8)] = null;
  if (m.dbl) ep = (m.from + m.to) / 2;
  if (m.castle) {
    const home = col === 'w' ? 60 : 4;
    if (m.castle === 'K') { b[home + 1] = b[home + 3]; b[home + 3] = null; } else { b[home - 1] = b[home - 4]; b[home - 4] = null; }
  }
  if (p[1] === 'K') { cr[col + 'K'] = false; cr[col + 'Q'] = false; }
  for (const [sq, key] of [[56, 'wQ'], [63, 'wK'], [0, 'bQ'], [7, 'bK']]) if (m.from === sq || m.to === sq) cr[key] = false;
  return { board: b, turn: col === 'w' ? 'b' : 'w', cr, ep, half };
}

export function legal(st) {
  return pseudo(st, st.turn).filter((m) => !inCheck(apply(st, m).board, st.turn));
}

function evaluate(st, me) {
  let s = 0;
  for (let sq = 0; sq < 64; sq++) {
    const p = st.board[sq];
    if (!p) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const centre = 3.5 - Math.max(Math.abs(r - 3.5), Math.abs(c - 3.5));
    let v = VAL[p[1]] + (p[1] === 'P' ? (p[0] === 'w' ? 6 - r : r - 1) * 6 : p[1] === 'K' ? 0 : centre * 4);
    s += p[0] === me ? v : -v;
  }
  return s;
}

function negamax(st, depth, alpha, beta, me) {
  const ms = legal(st);
  if (!ms.length) return inCheck(st.board, st.turn) ? -99999 - depth : 0;
  if (depth === 0) return evaluate(st, st.turn);
  ms.sort((a, b) => (st.board[b.to] ? VAL[st.board[b.to][1]] : 0) - (st.board[a.to] ? VAL[st.board[a.to][1]] : 0));
  let best = -Infinity;
  for (const m of ms) {
    const v = -negamax(apply(st, m), depth - 1, -beta, -alpha, me);
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

export default class Chess extends Game {
  static meta = {
    id: 'chess',
    name: 'Échecs',
    emoji: '♞',
    tagline: 'Le roi des jeux de stratégie, avec toutes les règles.',
    desc: 'Les échecs complets en duel : roque, prise en passant, promotion automatique en dame, échec et mat. Touche une pièce puis sa case d’arrivée. Contre un robot ou un ami, sur la grande TV du salon.',
    rules: [
      'Touche une de tes pièces : ses déplacements possibles s’affichent. Touche la case d’arrivée pour jouer.',
      'Le roi en échec doit être protégé. Échec et mat = victoire. Pat ou manque de coups = nulle.',
      'Roque, prise en passant et promotion (en dame) sont gérés automatiquement.',
    ],
    min: 2,
    max: 2,
    color: '#8d6e63',
    duration: '15 min',
    tags: ['plateau', 'strategie', 'duo', 'reflexion'],
    bots: true,
  };

  start() {
    this.st = initial();
    this.colors = { [this.players[0].id]: 'w', [this.players[1].id]: 'b' };
    this.hist = new Map();
    this.captured = { w: [], b: [] };
    this.last = null;
    this.phase = 'play';
    this.record();
    this.armTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players.find((p) => this.colors[p.id] === this.st.turn);
  }

  record() {
    const k = this.st.board.map((x) => x ?? '.').join('') + this.st.turn + JSON.stringify(this.st.cr) + this.st.ep;
    this.hist.set(k, (this.hist.get(k) ?? 0) + 1);
    return this.hist.get(k);
  }

  armTurn() {
    this.cancel(this.timer);
    const ms = legal(this.st);
    if (!ms.length) return this.endGame(inCheck(this.st.board, this.st.turn) ? this.players.find((p) => this.colors[p.id] !== this.st.turn) : null, inCheck(this.st.board, this.st.turn) ? 'Échec et mat' : 'Pat : nulle');
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.play(ms[rnd(ms.length)]));
    if (this.cur.bot) this.botThink(() => this.botMove(), 700, 1600);
    this.upd();
  }

  botMove() {
    const ms = legal(this.st);
    if (!ms.length) return;
    let best = [];
    let bv = -Infinity;
    for (const m of ms) {
      const v = -negamax(apply(this.st, m), this.byLevel(1, 2, 3), -Infinity, Infinity, this.st.turn) + Math.random() * this.byLevel(60, 6, 1);
      if (v > bv) { bv = v; best = [m]; } else if (v === bv) best.push(m);
    }
    this.play(best[rnd(best.length)]);
  }

  onAct(p, msg) {
    if (this.phase !== 'play') return;
    if (msg.a === 'resign') return this.endGame(this.players.find((x) => x.id !== p.id), `${p.name} abandonne`);
    if (msg.a !== 'move' || p.id !== this.cur.id) return;
    const m = legal(this.st).find((x) => x.from === Number(msg.from) && x.to === Number(msg.to));
    if (m) this.play(m);
    else this.toast(p, 'Coup impossible');
  }

  play(m) {
    const cap = this.st.board[m.to] ?? (m.enp ? (this.st.turn === 'w' ? 'bP' : 'wP') : null);
    if (cap) this.captured[this.st.turn].push(cap);
    this.st = apply(this.st, m);
    this.last = { from: m.from, to: m.to };
    this.sfx(cap ? 'boom' : 'pop');
    const reps = this.record();
    const mat = this.st.board.filter(Boolean);
    if (reps >= 3) return this.endGame(null, 'Nulle par répétition');
    if (this.st.half >= 100) return this.endGame(null, 'Nulle (règle des 50 coups)');
    if (mat.length === 2) return this.endGame(null, 'Nulle (matériel insuffisant)');
    this.armTurn();
  }

  endGame(winner, why) {
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    this.why = why;
    this.sfx('win');
    const rows = this.players.map((p) => ({ id: p.id, score: p.id === this.winner ? 100 : this.winner ? 0 : 50, note: why })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(5000, () => this.finish(rows, { title: winner ? `${winner.name} gagne aux échecs !` : 'Partie nulle' }));
  }

  common() {
    return {
      phase: this.phase,
      board: this.st.board,
      turn: this.cur?.id,
      colors: this.colors,
      last: this.last,
      check: inCheck(this.st.board, this.st.turn) ? kingSq(this.st.board, this.st.turn) : -1,
      captured: this.captured,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
      why: this.why,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const v = this.common();
    if (this.phase === 'play' && this.cur?.id === p.id) v.moves = legal(this.st).map((m) => [m.from, m.to]);
    return v;
  }
}
