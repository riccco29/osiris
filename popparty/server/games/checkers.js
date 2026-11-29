import { Game } from '../game.js';
import { rnd } from '../util.js';

const TURN_MS = 45000;

const inb = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

/** Séquences de coups légaux (dames anglaises : prise obligatoire, prises multiples). */
export function legalMoves(board, side) {
  const jumps = [];
  const steps = [];
  for (let sq = 0; sq < 64; sq++) {
    const v = board[sq];
    if (!v || Math.sign(v) !== side) continue;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const king = Math.abs(v) === 2;
    const dirs = king ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : side === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
    for (const [dr, dc] of dirs) {
      const r1 = r + dr;
      const c1 = c + dc;
      if (inb(r1, c1) && !board[r1 * 8 + c1]) steps.push({ path: [sq, r1 * 8 + c1], caps: [] });
    }
    const chain = (from, path, caps, b, isKing) => {
      let any = false;
      const fr = Math.floor(from / 8);
      const fc = from % 8;
      const ds = isKing ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : side === 1 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]];
      for (const [dr, dc] of ds) {
        const or = fr + dr;
        const oc = fc + dc;
        const lr = fr + 2 * dr;
        const lc = fc + 2 * dc;
        if (!inb(lr, lc)) continue;
        const over = b[or * 8 + oc];
        if (!over || Math.sign(over) === side || caps.includes(or * 8 + oc)) continue;
        if (b[lr * 8 + lc]) continue;
        any = true;
        const nb = b.slice();
        nb[or * 8 + oc] = 0;
        const crowned = !isKing && (side === 1 ? lr === 0 : lr === 7);
        const np = [...path, lr * 8 + lc];
        const nc = [...caps, or * 8 + oc];
        if (crowned) jumps.push({ path: np, caps: nc });
        else chain(lr * 8 + lc, np, nc, nb, isKing);
      }
      if (!any && path.length > 1) jumps.push({ path, caps });
    };
    const b0 = board.slice();
    b0[sq] = 0; // la case de départ devient libre pendant la chaîne
    chain(sq, [sq], [], b0, king);
  }
  return jumps.length ? jumps : steps;
}

export function applyMove(board, side, m) {
  const b = board.slice();
  const from = m.path[0];
  const to = m.path.at(-1);
  let v = b[from];
  b[from] = 0;
  for (const c of m.caps) b[c] = 0;
  const row = Math.floor(to / 8);
  if (Math.abs(v) === 1 && (side === 1 ? row === 0 : row === 7)) v = side * 2;
  b[to] = v;
  return b;
}

function evaluate(b, side) {
  let s = 0;
  for (let sq = 0; sq < 64; sq++) {
    const v = b[sq];
    if (!v) continue;
    const row = Math.floor(sq / 8);
    const adv = Math.sign(v) === 1 ? 7 - row : row;
    s += Math.sign(v) * (Math.abs(v) === 2 ? 1.8 : 1 + adv * 0.04);
  }
  return s * side;
}

function search(b, side, depth, me, alpha, beta) {
  const moves = legalMoves(b, side);
  if (!moves.length) return side === me ? -100 : 100;
  if (depth === 0) return evaluate(b, me);
  if (side === me) {
    let best = -Infinity;
    for (const m of moves) {
      best = Math.max(best, search(applyMove(b, side, m), -side, depth - 1, me, alpha, beta));
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const m of moves) {
    best = Math.min(best, search(applyMove(b, side, m), -side, depth - 1, me, alpha, beta));
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

export default class Checkers extends Game {
  static meta = {
    id: 'checkers',
    name: 'Dames',
    emoji: '⚪',
    tagline: 'Prises obligatoires, rafles, dames couronnées.',
    desc: 'Le jeu de dames classique en duel. Déplace tes pions en diagonale, capture ceux de l’adversaire en sautant par-dessus (c’est obligatoire !) et fais couronner tes pions pour devenir une dame qui peut reculer.',
    rules: [
      'Un pion avance d’une case en diagonale. Une dame peut aussi reculer.',
      'Si tu peux capturer, tu dois le faire (en sautant par-dessus un pion adverse). Les rafles sont possibles.',
      'Arrive sur la dernière rangée pour couronner ton pion. Plus aucun coup possible = défaite.',
    ],
    min: 2,
    max: 2,
    color: '#c9a227',
    duration: '8 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    this.board = Array(64).fill(0);
    for (let sq = 0; sq < 64; sq++) {
      const r = Math.floor(sq / 8);
      const c = sq % 8;
      if ((r + c) % 2 === 1) {
        if (r < 3) this.board[sq] = -1;
        else if (r > 4) this.board[sq] = 1;
      }
    }
    this.side = { [this.players[0].id]: 1, [this.players[1].id]: -1 };
    this.turn = 0;
    this.last = null;
    this.quiet = 0;
    this.caps = { [this.players[0].id]: 0, [this.players[1].id]: 0 };
    this.phase = 'play';
    this.armTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }

  armTurn() {
    this.cancel(this.timer);
    const moves = legalMoves(this.board, this.side[this.cur.id]);
    if (!moves.length) return this.end(this.players[1 - this.turn], 'Plus aucun coup possible');
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.doMove(moves[rnd(moves.length)]));
    if (this.cur.bot) this.botThink(() => this.botMove(), 900, 1800);
    this.upd();
  }

  botMove() {
    const side = this.side[this.cur.id];
    const moves = legalMoves(this.board, side);
    let best = [];
    let bv = -Infinity;
    for (const m of moves) {
      const v = search(applyMove(this.board, side, m), -side, this.byLevel(1, 3, 4), side, -Infinity, Infinity) + Math.random() * this.byLevel(2, 0.05, 0.01);
      if (v > bv) { bv = v; best = [m]; } else if (Math.abs(v - bv) < 1e-9) best.push(m);
    }
    this.doMove(best[rnd(best.length)] ?? moves[0]);
  }

  onAct(p, msg) {
    if (this.phase !== 'play' || p.id !== this.cur.id || msg.a !== 'move') return;
    const from = Number(msg.from);
    const to = Number(msg.to);
    const m = legalMoves(this.board, this.side[p.id]).find((x) => x.path[0] === from && x.path.at(-1) === to);
    if (!m) return this.toast(p, 'Coup impossible (prise obligatoire ?)');
    this.doMove(m);
  }

  doMove(m) {
    const p = this.cur;
    const side = this.side[p.id];
    const wasMan = Math.abs(this.board[m.path[0]]) === 1;
    this.board = applyMove(this.board, side, m);
    this.caps[p.id] += m.caps.length;
    this.last = { path: m.path, caps: m.caps };
    this.quiet = m.caps.length || wasMan ? 0 : this.quiet + 1;
    this.sfx(m.caps.length ? 'boom' : 'pop');
    if (this.quiet >= 40) return this.end(null, 'Match nul (40 coups sans prise)');
    this.turn = 1 - this.turn;
    this.armTurn();
  }

  end(winner, why) {
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    this.why = why;
    this.sfx('win');
    const rows = this.players.map((p) => ({ id: p.id, score: p.id === this.winner ? 100 : this.winner ? 0 : 50, note: `${this.caps[p.id]} pions pris` })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(4000, () => this.finish(rows, { title: winner ? `${winner.name} gagne aux dames !` : 'Match nul' }));
  }

  common() {
    return { phase: this.phase, board: this.board, turn: this.cur.id, side: this.side, last: this.last, caps: this.caps, t0: this.t0, deadline: this.deadline, winner: this.winner, why: this.why };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    const v = this.common();
    if (this.phase === 'play' && p.id === this.cur.id) v.moves = legalMoves(this.board, this.side[p.id]).map((m) => [m.path[0], m.path.at(-1)]);
    return v;
  }
}
