import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

const COLS = 7;
const ROWS = 6;
const TURN = 25000;

function winLine(board, c, r) {
  const who = board[c][r];
  const dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
  for (const [dc, dr] of dirs) {
    const cells = [[c, r]];
    for (const s of [1, -1]) {
      let x = c + dc * s;
      let y = r + dr * s;
      while (x >= 0 && x < COLS && y >= 0 && y < ROWS && board[x][y] === who) {
        cells.push([x, y]);
        x += dc * s;
        y += dr * s;
      }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

export default class C4 extends Game {
  static meta = {
    id: 'c4',
    name: 'Puissance 4',
    emoji: '🔴',
    tagline: 'Le classique en tournoi à élimination directe.',
    desc: 'Alignez 4 jetons pour gagner ! À 2 joueurs : meilleur des 3 manches. À plusieurs : tournoi à élimination directe, les matchs s’enchaînent sur la TV pendant que les autres regardent et encouragent.',
    rules: [
      'Deux joueurs s’affrontent : chacun son tour, choisis la colonne où lâcher ton jeton.',
      'Aligne 4 jetons (horizontal, vertical ou diagonal) pour remporter le match.',
      'À plusieurs : tournoi à élimination directe. Les autres regardent le match sur la TV !',
    ],
    min: 2,
    max: 12,
    color: '#e63946',
    duration: '6 min',
  };

  start() {
    this.alive = shuffle(this.ids);
    this.eliminated = []; // { id, round }
    this.roundNo = 0;
    this.duel = this.players.length === 2;
    this.nextRound();
  }

  nextRound() {
    if (this.alive.length === 1) return this.conclude();
    this.roundNo++;
    const ids = shuffle(this.alive);
    this.matches = [];
    for (let i = 0; i < ids.length; i += 2) this.matches.push({ a: ids[i], b: ids[i + 1] ?? null, winner: null, wins: { [ids[i]]: 0, [ids[i + 1]]: 0 } });
    this.mi = -1;
    this.nextMatch();
  }

  nextMatch() {
    this.mi++;
    if (this.mi >= this.matches.length) {
      this.alive = this.matches.map((m) => m.winner);
      return this.nextRound();
    }
    const m = this.matches[this.mi];
    this.m = m;
    if (!m.b) {
      m.winner = m.a; // qualifié d'office
      return this.nextMatch();
    }
    this.game = 0;
    this.newGame();
  }

  newGame() {
    const m = this.m;
    this.board = Array.from({ length: COLS }, () => []);
    this.first = this.game % 2 === 0 ? m.a : m.b;
    this.turnId = this.first;
    this.win = null;
    this.last = null;
    this.drawn = false;
    this.phase = 'intro';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4000;
    this.after(4000, () => this.beginPlay());
    this.sfx('start');
    this.upd();
  }

  beginPlay() {
    if (this.phase !== 'intro') return;
    this.phase = 'play';
    this.armTurn();
  }

  armTurn() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN;
    this.timer = this.after(TURN, () => {
      const free = [...Array(COLS).keys()].filter((c) => this.board[c].length < ROWS);
      this.drop(this.turnId, free[rnd(free.length)]);
    });
    this.upd();
  }

  colorOf(id) {
    return id === this.first ? 'red' : 'yellow';
  }

  onAct(p, msg) {
    if (msg.a === 'drop') this.drop(p.id, Number(msg.c));
  }

  drop(id, c) {
    if (this.phase !== 'play' || id !== this.turnId || !Number.isInteger(c) || c < 0 || c >= COLS || this.board[c].length >= ROWS) return;
    const col = this.colorOf(id);
    this.board[c].push(col);
    const r = this.board[c].length - 1;
    this.last = [c, r];
    this.sfx('pop');
    const line = winLine(this.board, c, r);
    if (line) {
      this.win = { id, cells: line };
      return this.endGame(id);
    }
    if (this.board.every((x) => x.length === ROWS)) {
      this.drawn = true;
      return this.endGame(null);
    }
    this.turnId = this.turnId === this.m.a ? this.m.b : this.m.a;
    this.armTurn();
  }

  endGame(winnerId) {
    this.cancel(this.timer);
    this.phase = 'result';
    this.t0 = Date.now();
    this.deadline = this.t0 + 4500;
    this.sfx(winnerId ? 'ok' : 'tick');
    const m = this.m;
    let matchOver = false;
    if (winnerId) {
      m.wins[winnerId]++;
      const need = this.duel ? 2 : 1;
      if (m.wins[winnerId] >= need) {
        m.winner = winnerId;
        matchOver = true;
      }
    }
    if (!winnerId) this.game++; // nul : on rejoue avec l'autre couleur
    else if (!matchOver) this.game++;
    this.after(4500, () => {
      if (matchOver) {
        const loser = m.winner === m.a ? m.b : m.a;
        this.eliminated.push({ id: loser, round: this.roundNo });
        this.nextMatch();
      } else this.newGame();
    });
    this.upd();
  }

  conclude() {
    const champion = this.alive[0];
    const score = (id) => (id === champion ? 100 : (this.eliminated.find((e) => e.id === id)?.round ?? 0) * 10);
    const rows = this.players.map((p) => ({ id: p.id, score: score(p.id), note: p.id === champion ? '🏆 champion' : '' }));
    rows.sort((a, b) => b.score - a.score);
    this.finish(rows, { title: 'Puissance 4 — résultats' });
  }

  bracket() {
    return { round: this.roundNo, mi: this.mi, matches: this.matches.map((m) => ({ a: m.a, b: m.b, winner: m.winner, wins: m.wins })), duel: this.duel };
  }

  tvView() {
    return {
      phase: this.phase,
      a: this.m.a,
      b: this.m.b,
      first: this.first,
      turn: this.turnId,
      board: this.board,
      last: this.last,
      win: this.win,
      drawn: this.drawn,
      wins: this.m.wins,
      t0: this.t0,
      deadline: this.deadline,
      bracket: this.bracket(),
      duel: this.duel,
      game: this.game,
    };
  }

  phoneView(p) {
    const inMatch = p.id === this.m.a || p.id === this.m.b;
    return {
      phase: this.phase,
      a: this.m.a,
      b: this.m.b,
      first: this.first,
      turn: this.turnId,
      board: this.board,
      last: this.last,
      win: this.win,
      drawn: this.drawn,
      wins: this.m.wins,
      inMatch,
      my: inMatch ? this.colorOf(p.id) : null,
      t0: this.t0,
      deadline: this.deadline,
      round: this.roundNo,
      eliminated: this.eliminated.some((e) => e.id === p.id),
    };
  }
}
