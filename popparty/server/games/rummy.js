import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

const TURN_MS = 120000;
const OPEN_PTS = 51;

import { analyze, J, rankPts } from '../../public/js/rummy-lib.js';

const sortHand = (h) => h.sort((a, b) => (J(a) ? 1 : 0) - (J(b) ? 1 : 0) || a.s - b.s || a.r - b.r);
const cardPts = (c) => (J(c) ? 25 : rankPts(c.r));

export default class Rummy extends Game {
  static meta = {
    id: 'rummy',
    name: 'Rami',
    emoji: '🂡',
    tagline: 'Pioche, pose tes combinaisons (51 points pour ouvrir) et vide ta main.',
    desc: 'Le Rami français : 2 jeux de cartes + jokers. À ton tour, pioche (dans la pioche ou la défausse), pose des combinaisons — brelans/carrés de même valeur ou suites de même couleur — puis défausse une carte. Pour ouvrir, tes premières combinaisons doivent totaliser au moins 51 points. Le premier sans carte gagne !',
    rules: [
      'Chaque tour : 1) pioche une carte, 2) pose des combinaisons si tu peux, 3) défausse UNE carte.',
      'Combinaisons : 3-4 cartes de même valeur et de couleurs différentes, ou 3+ cartes qui se suivent dans la même couleur. Le joker 🃏 remplace n’importe quelle carte.',
      'Pour ouvrir, pose d’un coup des combinaisons totalisant 51 points ou plus. Ensuite tu peux compléter les combinaisons de la table. Vide ta main pour gagner !',
    ],
    min: 2,
    max: 4,
    color: '#c9a227',
    duration: '10 min',
    tags: ['cartes', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    let id = 0;
    const deck = [];
    for (let d = 0; d < 2; d++) {
      for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) deck.push({ id: id++, s, r });
      deck.push({ id: id++, j: true }, { id: id++, j: true });
    }
    this.stock = shuffle(deck);
    const n = this.players.length;
    const per = n <= 3 ? 14 : 13;
    this.hands = Object.fromEntries(this.ids.map((p) => [p, sortHand(this.stock.splice(0, per))]));
    this.discardPile = [this.stock.pop()];
    this.opened = Object.fromEntries(this.ids.map((p) => [p, false]));
    this.table = [];
    this.turn = rnd(n);
    this.log = '';
    this.beginTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }

  beginTurn() {
    this.cancel(this.timer);
    this.phase = 'draw';
    this.fromDiscard = null;
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.autoTurn());
    if (this.cur.bot) this.botThink(() => this.botTurn(), 1200, 2200);
    this.upd();
  }

  autoTurn() {
    const p = this.cur;
    if (this.phase === 'draw') this.draw(p, 'stock');
    const h = this.hands[p.id];
    if (h.length) this.discard(p, h.reduce((bi, c, i, a) => (cardPts(c) > cardPts(a[bi]) ? i : bi), 0));
  }

  onAct(p, msg) {
    if (p.id !== this.cur.id) return;
    if (msg.a === 'draw' && this.phase === 'draw') this.draw(p, msg.from === 'discard' ? 'discard' : 'stock');
    else if (this.phase !== 'play') return;
    else if (msg.a === 'meld') this.meld(p, msg.groups);
    else if (msg.a === 'layoff') this.layoff(p, Number(msg.idx), Number(msg.meld));
    else if (msg.a === 'discard') this.discard(p, Number(msg.idx));
  }

  draw(p, from) {
    if (this.phase !== 'draw') return;
    let c;
    if (from === 'discard' && this.discardPile.length) {
      c = this.discardPile.pop();
      this.fromDiscard = c.id;
    } else {
      if (!this.stock.length) {
        const top = this.discardPile.pop();
        this.stock = shuffle(this.discardPile);
        this.discardPile = top ? [top] : [];
      }
      c = this.stock.pop();
      if (!c) return this.endGame(null);
    }
    this.hands[p.id].push(c);
    sortHand(this.hands[p.id]);
    this.log = `${p.name} ${from === 'discard' ? 'prend la défausse' : 'pioche'}`;
    this.phase = 'play';
    this.sfx('pop');
    this.upd();
  }

  meld(p, groups) {
    if (!Array.isArray(groups) || !groups.length) return;
    const h = this.hands[p.id];
    const used = new Set();
    const analyzed = [];
    for (const g of groups) {
      if (!Array.isArray(g)) return;
      const cards = [];
      for (const i of g.map(Number)) {
        if (!Number.isInteger(i) || i < 0 || i >= h.length || used.has(i)) return this.toast(p, 'Sélection invalide');
        used.add(i);
        cards.push(h[i]);
      }
      const a = analyze(cards);
      if (!a) return this.toast(p, 'Une des combinaisons n’est pas valide');
      analyzed.push({ ...a, cards });
    }
    const total = analyzed.reduce((s, a) => s + a.pts, 0);
    if (!this.opened[p.id] && total < OPEN_PTS) return this.toast(p, `Il faut ${OPEN_PTS} points pour ouvrir (tu as ${total})`);
    // une carte au moins doit rester pour défausser, sauf si on sort
    this.hands[p.id] = h.filter((_, i) => !used.has(i));
    for (const a of analyzed) this.table.push({ kind: a.kind, seq: a.seq, owner: p.id, pts: a.pts });
    this.opened[p.id] = true;
    this.log = `${p.name} pose ${analyzed.length} combinaison${analyzed.length > 1 ? 's' : ''} (${total} pts)`;
    this.sfx('ok');
    if (!this.hands[p.id].length) return this.endGame(p);
    this.upd();
  }

  layoff(p, idx, mi) {
    if (!this.opened[p.id]) return this.toast(p, 'Ouvre d’abord avec 51 points');
    const h = this.hands[p.id];
    const m = this.table[mi];
    if (!m || !(idx >= 0 && idx < h.length)) return;
    const card = h[idx];
    const a = analyze([...m.seq.map((s) => s.c), card]);
    if (!a || a.kind !== m.kind) return this.toast(p, 'Cette carte ne complète pas cette combinaison');
    h.splice(idx, 1);
    this.table[mi] = { kind: a.kind, seq: a.seq, owner: m.owner, pts: a.pts };
    this.log = `${p.name} complète une combinaison`;
    this.sfx('pop');
    if (!h.length) return this.endGame(p);
    this.upd();
  }

  discard(p, idx) {
    const h = this.hands[p.id];
    if (!(idx >= 0 && idx < h.length) || this.phase !== 'play') return;
    if (h[idx].id === this.fromDiscard && h.length > 1) return this.toast(p, 'Tu ne peux pas défausser la carte prise dans la défausse');
    const [c] = h.splice(idx, 1);
    this.discardPile.push(c);
    this.log = `${p.name} défausse`;
    this.sfx('tick');
    if (!h.length) return this.endGame(p);
    this.turn = (this.turn + 1) % this.players.length;
    this.beginTurn();
  }

  // ------------------------------------------------------------------ robot
  findMelds(hand) {
    // Recherche gloutonne : suites puis brelans sur les cartes réelles, jokers pour compléter.
    const idx = hand.map((_, i) => i);
    const used = new Set();
    const out = [];
    const jokers = idx.filter((i) => J(hand[i]));
    for (let s = 0; s < 4; s++) {
      const byRank = new Map();
      for (const i of idx) if (!J(hand[i]) && hand[i].s === s && !byRank.has(hand[i].r)) byRank.set(hand[i].r, i);
      const tryRun = (order) => {
        let run = [];
        const flush = () => { if (run.length >= 3) { out.push(run.map((r) => byRank.get(r))); run.forEach((r) => used.add(byRank.get(r))); } run = []; };
        for (const r of order) { if (byRank.has(r) && !used.has(byRank.get(r))) run.push(r); else flush(); }
        flush();
      };
      tryRun([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0].slice(0, 13));
    }
    for (let r = 0; r < 13; r++) {
      const cs = idx.filter((i) => !used.has(i) && !J(hand[i]) && hand[i].r === r);
      const bySuit = new Map();
      for (const i of cs) if (!bySuit.has(hand[i].s)) bySuit.set(hand[i].s, i);
      const g = [...bySuit.values()];
      if (g.length >= 3) { out.push(g); g.forEach((i) => used.add(i)); }
      else if (g.length === 2 && jokers.some((j) => !used.has(j))) {
        const j = jokers.find((x) => !used.has(x));
        used.add(j);
        g.forEach((i) => used.add(i));
        out.push([...g, j]);
      }
    }
    return out.filter((g) => analyze(g.map((i) => hand[i])));
  }

  botTurn() {
    const p = this.cur;
    if (!p.bot || this.phase !== 'draw') return;
    const h = this.hands[p.id];
    // prend la défausse si elle complète une combinaison avec la main
    let from = 'stock';
    const top = this.discardPile.at(-1);
    if (top && this.findMelds([...h, top]).some((g) => g.includes(h.length))) from = 'discard';
    this.draw(p, from);
    this.after(900, () => this.botPlay(p));
  }

  botPlay(p) {
    if (this.phase !== 'play' || this.cur !== p) return;
    let h = this.hands[p.id];
    const groups = this.findMelds(h);
    const total = groups.reduce((s, g) => s + analyze(g.map((i) => h[i])).pts, 0);
    const leaving = h.length - groups.reduce((s, g) => s + g.length, 0);
    if (groups.length && (this.opened[p.id] || total >= OPEN_PTS) && leaving >= 0) {
      this.meld(p, groups);
      if (this.over) return;
    }
    h = this.hands[p.id];
    // compléter les combinaisons de la table
    if (this.opened[p.id]) {
      for (let i = h.length - 1; i >= 0 && this.table.length; i--) {
        for (let mi = 0; mi < this.table.length; mi++) {
          if (analyze([...this.table[mi].seq.map((s) => s.c), h[i]])) { this.layoff(p, i, mi); if (this.over) return; h = this.hands[p.id]; break; }
        }
      }
    }
    h = this.hands[p.id];
    if (!h.length) return;
    // défausse la carte la plus isolée et la plus chère
    const score = (c, i) => {
      if (J(c)) return -100;
      const mates = h.filter((o, k) => k !== i && !J(o) && ((o.r === c.r) || (o.s === c.s && Math.abs(o.r - c.r) <= 2))).length;
      return cardPts(c) - mates * 7 + Math.random();
    };
    let bi = 0;
    h.forEach((c, i) => { if (score(c, i) > score(h[bi], bi) && !(c.id === this.fromDiscard && h.length > 1)) bi = i; });
    if (h[bi].id === this.fromDiscard && h.length > 1) bi = (bi + 1) % h.length;
    this.discard(p, bi);
  }

  // --------------------------------------------------------------------- fin
  endGame(winner) {
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner?.id ?? null;
    this.sfx('win');
    const left = (id) => this.hands[id].reduce((a, c) => a + cardPts(c), 0);
    const rows = this.players.map((x) => ({ id: x.id, score: x.id === this.winner ? 100 : -left(x.id), note: x.id === this.winner ? 'main vide !' : `${left(x.id)} points en main` })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(4500, () => this.finish(rows, { title: winner ? `${winner.name} gagne au Rami !` : 'Pioche épuisée', strict: true }));
  }

  common() {
    return {
      phase: this.phase,
      turn: this.cur.id,
      stockN: this.stock.length,
      top: this.discardPile.at(-1) ?? null,
      table: this.table.map((m) => ({ kind: m.kind, owner: m.owner, pts: m.pts, seq: m.seq.map((s) => ({ c: s.c, v: s.v })) })),
      opened: this.opened,
      counts: Object.fromEntries(this.ids.map((id) => [id, this.hands[id].length])),
      order: this.ids,
      log: this.log,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }
  tvView() {
    return this.common();
  }
  phoneView(p) {
    return { ...this.common(), hand: this.hands[p.id], mine: this.cur.id === p.id, fromDiscard: this.fromDiscard, open: OPEN_PTS };
  }
}
