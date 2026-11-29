import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

const COLORS = ['r', 'b', 'g', 'y'];
const TURN_MS = 40000;
const CALL_MS = 3500;

function buildDeck() {
  const d = [];
  for (const c of COLORS) {
    d.push({ c, v: '0' });
    for (let k = 0; k < 2; k++) {
      for (let n = 1; n <= 9; n++) d.push({ c, v: String(n) });
      for (const v of ['skip', 'rev', '+2']) d.push({ c, v });
    }
  }
  for (let k = 0; k < 4; k++) {
    d.push({ c: 'w', v: 'wild' });
    d.push({ c: 'w', v: '+4' });
  }
  return shuffle(d);
}
const points = (c) => (c.c === 'w' ? 50 : /^\d$/.test(c.v) ? Number(c.v) : 20);

export default class Kolor extends Game {
  static meta = {
    id: 'kolor',
    name: 'Kolor',
    emoji: '🃏',
    tagline: 'Le jeu de cartes colorées où l’on se débarrasse de tout.',
    desc: 'Le jeu de cartes colorées par excellence : chacun reçoit 7 cartes et le premier à se débarrasser de toutes les siennes gagne. Pose une carte de la même couleur ou du même chiffre/symbole que celle du dessus, utilise les cartes spéciales pour embêter l’autre, et crie KOLOR quand il ne te reste qu’une carte !',
    rules: [
      'But : être le premier à poser toutes ses cartes (7 au départ). À ton tour, pose une carte de la MÊME COULEUR ou du MÊME CHIFFRE/SYMBOLE que celle du dessus de la défausse.',
      'Aucune carte jouable ? Tu piches 1 carte : si elle peut se jouer, tu peux la poser tout de suite, sinon tu passes.',
      'Cartes spéciales : ⛔ le joueur suivant passe son tour · 🔄 le sens s’inverse (à 2 joueurs, tu rejoues) · +2 : le suivant pioche 2 cartes ET passe son tour.',
      '🌈 Joker : à poser quand tu veux, tu choisis la nouvelle couleur. +4 : le suivant pioche 4 cartes et passe, mais tu ne peux le jouer que si tu n’as AUCUNE carte de la couleur en cours !',
      'Il te reste 1 seule carte ? Appuie vite sur KOLOR ! Si l’adversaire te surprend avant, tu piches 2 cartes. Les points des cartes restantes vont au vainqueur (chiffre = sa valeur, spéciale = 20, joker = 50).',
    ],
    min: 2,
    max: 6,
    color: '#e63946',
    duration: '6 min',
    tags: ['cartes', 'duo'],
    bots: true,
  };

  start() {
    this.deck = buildDeck();
    this.hands = Object.fromEntries(this.ids.map((id) => [id, this.deck.splice(0, 7)]));
    let first;
    do {
      first = this.deck.shift();
      if (first.c === 'w') this.deck.push(first);
    } while (first.c === 'w');
    this.discard = [first];
    this.color = first.c;
    this.dir = 1;
    this.phase = 'play';
    this.log = [];
    this.callWin = null;
    this.drawnIdx = -1;
    // Effet de la première carte retournée : comme si le donneur venait de la jouer.
    const n = this.players.length;
    const dealer = rnd(n);
    this.turn = dealer;
    let steps = 1;
    this.say(`Première carte : ${this.label(first)}`);
    if (first.v === 'skip') { steps = 2; this.say('⛔ Le premier joueur passe son tour'); }
    else if (first.v === 'rev') {
      this.dir = -1;
      if (n === 2) steps = 2;
      this.say('🔄 Le sens est inversé');
    } else if (first.v === '+2') {
      this.draw(this.players[(dealer + 1) % n].id, 2);
      steps = 2;
      this.say('+2 : le premier joueur pioche 2 cartes et passe');
    }
    this.advance(steps);
    this.sfx('start');
  }

  get top() {
    return this.discard.at(-1);
  }
  get cur() {
    return this.players[this.turn];
  }

  say(t) {
    this.log.push(t);
    if (this.log.length > 5) this.log.shift();
  }

  name(id) {
    return this.player(id)?.name ?? '?';
  }

  armTurn() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    this.timer = this.after(TURN_MS, () => this.autoPlay());
    if (this.cur.bot) this.botThink(() => this.botMove(), 900, 1900);
    this.upd();
  }

  bestColor(h) {
    const counts = {};
    for (const c of h) if (c.c !== 'w') counts[c.c] = (counts[c.c] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? COLORS[rnd(4)];
  }

  /** Robot : joue une carte (les non-jokers d'abord), sinon pioche. */
  botMove() {
    const p = this.cur;
    if (!p?.bot || this.over || this.phase === 'over') return;
    const h = this.hands[p.id];
    if (this.phase === 'drawn') return this.play(p, this.drawnIdx, this.bestColor(h));
    const opts = h.map((c, i) => i).filter((i) => this.playable(h[i], h));
    if (!opts.length) return this.onAct(p, { a: 'draw' });
    opts.sort((a, b) => (h[a].c === 'w') - (h[b].c === 'w') || (/^\d$/.test(h[a].v) ? 1 : 0) - (/^\d$/.test(h[b].v) ? 1 : 0));
    const i = opts[0];
    this.play(p, i, this.bestColor(h.filter((_, k) => k !== i)));
  }

  /** Carte jouable ? Le +4 n'est permis que si l'on n'a aucune carte de la couleur en cours (règle officielle). */
  playable(card, hand = []) {
    if (card.v === '+4') return !hand.some((c) => c.c === this.color);
    if (card.c === 'w') return true;
    if (card.c === this.color) return true;
    return this.top.c !== 'w' && card.v === this.top.v;
  }

  draw(id, n) {
    const h = this.hands[id];
    for (let k = 0; k < n; k++) {
      if (!this.deck.length) {
        const keep = this.discard.pop();
        this.deck = shuffle(this.discard);
        this.discard = [keep];
        if (!this.deck.length) return;
      }
      h.push(this.deck.shift());
    }
  }

  advance(steps = 1) {
    const n = this.players.length;
    this.turn = (((this.turn + this.dir * steps) % n) + n) % n;
    this.phase = 'play';
    this.drawnIdx = -1;
    this.armTurn();
  }

  autoPlay() {
    const p = this.cur;
    const h = this.hands[p.id];
    const i = h.findIndex((c) => this.playable(c, h));
    if (i >= 0 && this.phase === 'play') {
      const counts = {};
      for (const c of h) if (c.c !== 'w') counts[c.c] = (counts[c.c] ?? 0) + 1;
      const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? COLORS[rnd(4)];
      return this.play(p, i, best);
    }
    if (this.phase === 'play') {
      this.draw(p.id, 1);
      this.say(`${p.name} pioche`);
    }
    this.advance();
  }

  onAct(p, msg) {
    if (msg.a === 'kolor') {
      if (this.callWin && this.callWin.id === p.id) {
        this.callWin.called = true;
        this.say(`${p.name} crie KOLOR !`);
        this.sfx('ding');
        this.upd();
      }
      return;
    }
    if (msg.a === 'catch') {
      const w = this.callWin;
      if (w && !w.called && w.id !== p.id) {
        this.draw(w.id, 2);
        this.say(`${p.name} a surpris ${this.name(w.id)} sans KOLOR : +2 cartes !`);
        this.callWin = null;
        this.sfx('buzz');
        this.upd();
      }
      return;
    }
    if (p.id !== this.cur.id) return;
    if (msg.a === 'play') this.play(p, Number(msg.i), msg.color);
    else if (msg.a === 'draw' && this.phase === 'play') {
      this.draw(p.id, 1);
      this.say(`${p.name} pioche`);
      const i = this.hands[p.id].length - 1;
      if (this.playable(this.hands[p.id][i], this.hands[p.id])) {
        this.phase = 'drawn';
        this.drawnIdx = i;
        this.armTurn();
      } else this.advance();
      this.sfx('tick');
    } else if (msg.a === 'pass' && this.phase === 'drawn') this.advance();
  }

  play(p, i, color) {
    const h = this.hands[p.id];
    const card = h[i];
    if (!card || !this.playable(card, h)) return this.toast(p, card?.v === '+4' ? 'Le +4 est interdit tant que tu as une carte de la couleur en cours' : 'Cette carte ne peut pas être jouée');
    if (this.phase === 'drawn' && i !== this.drawnIdx) return this.toast(p, 'Joue la carte piochée ou passe');
    if (card.c === 'w' && !COLORS.includes(color)) return this.toast(p, 'Choisis une couleur');
    h.splice(i, 1);
    this.discard.push(card);
    this.color = card.c === 'w' ? color : card.c;
    this.sfx('pop');
    let steps = 1;
    const nextId = () => this.players[(((this.turn + this.dir) % this.players.length) + this.players.length) % this.players.length].id;
    this.say(`${p.name} joue ${this.label(card)}`);
    if (card.v === 'skip') steps = 2;
    else if (card.v === 'rev') {
      this.dir = -this.dir;
      if (this.players.length === 2) steps = 2;
    } else if (card.v === '+2') {
      this.draw(nextId(), 2);
      steps = 2;
    } else if (card.v === '+4') {
      this.draw(nextId(), 4);
      steps = 2;
    }
    if (h.length === 0) return this.end(p);
    if (h.length === 1) {
      this.callWin = { id: p.id, called: p.bot ? Math.random() < 0.8 : false };
      if (!p.bot) {
        // Un robot peut surprendre un humain qui oublie de crier KOLOR.
        for (const b of this.players.filter((x) => x.bot)) {
          if (Math.random() < 0.65) this.after(1300 + Math.random() * 1200, () => this.onAct(b, { a: 'catch' }));
        }
      }
      this.after(CALL_MS, () => {
        if (this.callWin?.id === p.id) {
          this.callWin = null;
          this.upd();
        }
      });
    } else if (this.callWin?.id === p.id) this.callWin = null;
    this.advance(steps);
  }

  label(c) {
    const col = { r: 'rouge', b: 'bleu', g: 'vert', y: 'jaune', w: '' }[c.c];
    const v = { skip: '⛔', rev: '🔄', wild: 'joker', '+4': '+4', '+2': '+2' }[c.v] ?? c.v;
    return `${v} ${col}`.trim();
  }

  end(winner) {
    this.phase = 'over';
    this.winner = winner.id;
    const pts = this.players.filter((x) => x.id !== winner.id).reduce((a, x) => a + this.hands[x.id].reduce((s, c) => s + points(c), 0), 0);
    const rows = [{ id: winner.id, score: pts, note: 'a posé toutes ses cartes' }];
    for (const x of this.players.filter((q) => q.id !== winner.id).sort((a, b) => this.hands[a.id].length - this.hands[b.id].length)) {
      rows.push({ id: x.id, score: -this.hands[x.id].reduce((s, c) => s + points(c), 0), note: `${this.hands[x.id].length} cartes` });
    }
    this.sfx('win');
    this.upd();
    this.after(4500, () => this.finish(rows, { title: 'Kolor — résultats', strict: true }));
  }

  tvView() {
    return {
      phase: this.phase,
      top: this.top,
      color: this.color,
      dir: this.dir,
      deckN: this.deck.length,
      turn: this.cur.id,
      players: this.players.map((p) => ({ id: p.id, n: this.hands[p.id].length })),
      log: this.log,
      call: this.callWin ? { id: this.callWin.id, called: this.callWin.called } : null,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }

  phoneView(p) {
    const hand = this.hands[p.id];
    return {
      phase: this.phase,
      top: this.top,
      color: this.color,
      turn: this.cur.id,
      mine: this.cur.id === p.id,
      hand,
      ok: hand.map((c, i) => this.playable(c, hand) && (this.phase !== 'drawn' || i === this.drawnIdx)),
      drawnIdx: this.drawnIdx,
      players: this.players.map((x) => ({ id: x.id, n: this.hands[x.id].length })),
      call: this.callWin ? { id: this.callWin.id, called: this.callWin.called } : null,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }
}
