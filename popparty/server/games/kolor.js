import { Game } from '../game.js';
import { shuffle, rnd } from '../util.js';

// Règles officielles du UNO (Kolor = UNO) :
// - 108 cartes, 7 cartes chacun, on pose une carte de même couleur / même chiffre / même symbole.
// - Pas de carte jouable : on pioche UNE carte, et on peut la jouer si elle va. Sinon on passe.
// - ⛔ passe : le suivant saute son tour · 🔄 inverse le sens (à 2 : rejoue) · +2 : le suivant pioche 2 et saute.
// - 🌈 joker : on choisit la couleur · +4 : le suivant pioche 4 et saute ; il n'est LÉGAL que si on n'a aucune carte de la
//   couleur en cours, mais on peut bluffer : le suivant peut alors DÉFIER (si on bluffait, on pioche 4 ; sinon il pioche 6).
// - Dire KOLOR (UNO) à l'avant-dernière carte, sinon un adversaire qui nous démasque nous fait piocher 2 cartes.
// - Premier gagnant de la manche : il marque les points des cartes restantes des autres (chiffre = valeur, ⛔🔄+2 = 20, jokers = 50).
//   La partie se joue en plusieurs manches jusqu'à un score cible (100 / 200 / 500 selon la durée choisie).
const COLORS = ['r', 'b', 'g', 'y'];
const TURN_MS = 40000;
const CALL_MS = 3500;
const CHAL_MS = 14000;
const ROUND_END_MS = 9000;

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
    tagline: 'Le UNO : débarrasse-toi de toutes tes cartes, bluffe avec le +4 et crie KOLOR !',
    desc: 'Les règles officielles du UNO. Chacun reçoit 7 cartes : pose une carte de la même couleur, du même chiffre ou du même symbole que celle du dessus. Cartes spéciales : passe-tour, inversion, +2, joker et +4 (qui peut être défié !). N’oublie pas de crier KOLOR à ta dernière carte. Les manches s’enchaînent jusqu’au score cible.',
    rules: [
      'But : poser toutes tes cartes (7 au départ). Pose une carte de la MÊME COULEUR, du MÊME CHIFFRE ou du MÊME SYMBOLE que la carte du dessus. Aucune carte jouable ? Tu pioches 1 carte : si elle va, tu peux la poser, sinon tu passes.',
      '⛔ Passe : le joueur suivant saute son tour · 🔄 Inversion : le sens du jeu change (à 2 joueurs, tu rejoues) · +2 : le suivant pioche 2 cartes et saute son tour.',
      '🌈 Joker : tu choisis la couleur. +4 : le suivant pioche 4 cartes et saute son tour. Mais tu ne devrais le jouer que si tu n’as AUCUNE carte de la couleur en cours : sinon le suivant peut te DÉFIER ! Si tu bluffais, tu pioches 4 ; si tu étais honnête, c’est lui qui pioche 6.',
      'Il te reste UNE carte ? Appuie vite sur KOLOR ! Si un adversaire te démasque avant que le suivant joue, tu pioches 2 cartes.',
      'Le gagnant de la manche marque les points des cartes restantes des autres (chiffre = sa valeur, ⛔🔄+2 = 20, jokers = 50). On enchaîne les manches jusqu’au score cible (100 / 200 / 500 points selon la durée).',
    ],
    min: 2,
    max: 6,
    color: '#e63946',
    duration: '8 min',
    tags: ['cartes', 'duo'],
    bots: true,
  };

  start() {
    this.target = this.factor < 1 ? 100 : this.factor > 1 ? 500 : 200;
    this.total = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.round = 0;
    this.dealer = rnd(this.players.length);
    this.roundRes = null;
    this.newRound();
  }

  get top() {
    return this.discard.at(-1);
  }
  get cur() {
    return this.players[this.turn];
  }
  say(t) {
    this.log.push(t);
    if (this.log.length > 6) this.log.shift();
  }
  name(id) {
    return this.player(id)?.name ?? '?';
  }
  nextIdx(from = this.turn, steps = 1) {
    const n = this.players.length;
    return (((from + this.dir * steps) % n) + n) % n;
  }

  // -------------------------------------------------------------- manche
  newRound() {
    this.round++;
    this.deck = buildDeck();
    this.hands = Object.fromEntries(this.ids.map((id) => [id, this.deck.splice(0, 7)]));
    let first;
    do {
      first = this.deck.shift();
      if (first.v === '+4') this.deck.push(first); // un +4 retourné en premier est remis sous le paquet
    } while (first.v === '+4');
    this.discard = [first];
    this.color = first.c === 'w' ? null : first.c;
    this.dir = 1;
    this.log = [];
    this.callWin = null;
    this.pend = null;
    this.drawnIdx = -1;
    this.winner = null;
    this.roundRes = null;
    const n = this.players.length;
    this.dealer = (this.dealer + 1) % n;
    this.say(`Manche ${this.round} — première carte : ${this.label(first)}`);
    if (first.c === 'w') {
      // joker retourné en premier : le joueur à gauche du donneur choisit la couleur
      this.turn = (this.dealer + 1) % n;
      this.phase = 'firstcolor';
      this.armTimer(() => this.chooseFirstColor(this.cur, COLORS[rnd(4)]));
      if (this.cur.bot) this.botThink(() => this.chooseFirstColor(this.cur, this.bestColor(this.hands[this.cur.id])), 1200, 2200);
      this.sfx('start');
      this.upd();
      return;
    }
    // effet de la première carte : comme si le donneur venait de la jouer
    this.turn = this.dealer;
    let steps = 1;
    if (first.v === 'skip') { steps = 2; this.say('⛔ Le premier joueur passe son tour'); }
    else if (first.v === 'rev') {
      this.dir = -1;
      if (n === 2) steps = 2;
      this.say('🔄 Le sens est inversé');
    } else if (first.v === '+2') {
      this.draw(this.players[this.nextIdx()].id, 2);
      steps = 2;
      this.say('+2 : le premier joueur pioche 2 cartes et passe');
    }
    this.advance(steps);
    this.sfx('start');
  }

  chooseFirstColor(p, color) {
    if (this.phase !== 'firstcolor' || p.id !== this.cur.id || !COLORS.includes(color)) return;
    this.color = color;
    this.say(`${p.name} choisit la couleur : ${{ r: 'rouge', b: 'bleu', g: 'vert', y: 'jaune' }[color]}`);
    this.phase = 'play';
    this.armTurn();
  }

  endRound(winner) {
    this.cancel(this.timer);
    this.cancelBots();
    const others = this.players.filter((x) => x.id !== winner.id);
    const pts = others.reduce((a, x) => a + this.hands[x.id].reduce((s, c) => s + points(c), 0), 0);
    this.total[winner.id] += pts;
    this.winner = winner.id;
    this.roundRes = { winner: winner.id, pts, left: Object.fromEntries(this.ids.map((id) => [id, this.hands[id].reduce((s, c) => s + points(c), 0)])) };
    this.phase = 'roundover';
    this.t0 = Date.now();
    const matchOver = this.total[winner.id] >= this.target;
    this.deadline = this.t0 + ROUND_END_MS;
    this.say(`🏆 ${winner.name} gagne la manche : +${pts} points`);
    this.sfx('win');
    this.upd();
    this.after(ROUND_END_MS, () => {
      if (!matchOver) return this.newRound();
      const rows = this.players
        .map((p) => ({ id: p.id, score: this.total[p.id], note: `${this.total[p.id]} points` }))
        .sort((a, b) => b.score - a.score);
      this.phase = 'over';
      this.finish(rows, { title: 'Kolor — résultats', strict: true });
    });
  }

  // ----------------------------------------------------------------- tour
  armTimer(fn, ms = TURN_MS) {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + ms;
    this.timer = this.after(ms, fn);
  }

  armTurn() {
    this.armTimer(() => this.autoPlay());
    this.cancelBots();
    if (this.cur.bot) this.botThink(() => this.botMove(), 900, 2100);
    this.upd();
  }

  advance(steps = 1) {
    this.turn = this.nextIdx(this.turn, steps);
    this.phase = 'play';
    this.drawnIdx = -1;
    this.armTurn();
  }

  bestColor(h) {
    const counts = {};
    for (const c of h) if (c.c !== 'w') counts[c.c] = (counts[c.c] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? COLORS[rnd(4)];
  }

  /** Carte jouable selon les règles : couleur / chiffre / symbole, joker toujours, +4 seulement sans carte de la couleur en cours. */
  legal(card, hand = []) {
    if (card.v === '+4') return !hand.some((c) => c !== card && c.c !== 'w' && c.c === this.color);
    if (card.c === 'w') return true;
    if (card.c === this.color) return true;
    return this.top.c !== 'w' && card.v === this.top.v;
  }

  hasLegal(h) {
    return h.some((c) => this.legal(c, h));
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

  autoPlay() {
    if (this.phase === 'challenge') return this.resolveChallenge(false);
    const p = this.cur;
    const h = this.hands[p.id];
    if (this.phase === 'play') {
      const i = h.findIndex((c) => this.legal(c, h));
      if (i >= 0) return this.play(p, i, this.bestColor(h.filter((_, k) => k !== i)));
      this.draw(p.id, 1);
      this.say(`${p.name} pioche`);
    }
    this.advance();
  }

  // ------------------------------------------------------------- robots
  botMove() {
    const p = this.cur;
    if (!p?.bot || this.over) return;
    const h = this.hands[p.id];
    if (this.phase === 'drawn') {
      const c = h[this.drawnIdx];
      if (c && this.legal(c, h)) return this.play(p, this.drawnIdx, this.bestColor(h.filter((_, k) => k !== this.drawnIdx)));
      return this.onAct(p, { a: 'pass' });
    }
    if (this.phase !== 'play') return;
    const opts = h.map((c, i) => i).filter((i) => this.legal(h[i], h));
    if (!opts.length) return this.onAct(p, { a: 'draw' });
    const lvl = this.botLevel;
    const num = (c) => (/^\d$/.test(c.v) ? 1 : 0);
    const minOpp = Math.min(...this.players.filter((x) => x.id !== p.id).map((x) => this.hands[x.id].length));
    let pickIdx;
    if (lvl === 0) pickIdx = opts[rnd(opts.length)];
    else if (lvl === 1) {
      opts.sort((a, b) => (h[a].c === 'w') - (h[b].c === 'w') || num(h[a]) - num(h[b]));
      pickIdx = opts[0];
    } else {
      // difficile : attaque quand un adversaire est presque sorti, sinon garde les jokers et se défait des grosses cartes
      const score = (i) => {
        const c = h[i];
        let s = points(c) * 0.1;
        if (c.c === 'w') s -= minOpp <= 2 ? -2 : 6;
        if (['skip', '+2', 'rev'].includes(c.v) && minOpp <= 2) s += 6;
        if (c.v === '+2' && minOpp <= 2) s += 3;
        const sameColor = h.filter((x) => x.c === c.c).length;
        s += sameColor * 0.3;
        return s;
      };
      opts.sort((a, b) => score(b) - score(a));
      pickIdx = opts[0];
    }
    // difficile : petit bluff au +4 (si on a la couleur en cours)
    if (lvl === 2 && Math.random() < 0.08) {
      const bl = h.findIndex((c) => c.v === '+4' && !this.legal(c, h));
      if (bl >= 0) pickIdx = bl;
    }
    this.play(p, pickIdx, this.bestColor(h.filter((_, k) => k !== pickIdx)));
  }

  // ---------------------------------------------------------------- actions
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
        this.say(`${p.name} a démasqué ${this.name(w.id)} sans KOLOR : +2 cartes !`);
        this.callWin = null;
        this.sfx('buzz');
        this.upd();
      }
      return;
    }
    if (this.phase === 'challenge') {
      if (p.id !== this.pend?.target) return;
      if (msg.a === 'challenge') this.resolveChallenge(true);
      else if (msg.a === 'accept') this.resolveChallenge(false);
      return;
    }
    if (p.id !== this.cur.id) return;
    if (this.phase === 'firstcolor' && msg.a === 'color') return this.chooseFirstColor(p, msg.c);
    if (msg.a === 'play') this.play(p, Number(msg.i), msg.color);
    else if (msg.a === 'draw' && this.phase === 'play') {
      const h = this.hands[p.id];
      if (this.hasLegal(h)) return this.toast(p, 'Tu as une carte jouable : tu dois la poser (on ne pioche que si on ne peut pas jouer)');
      this.draw(p.id, 1);
      this.say(`${p.name} pioche`);
      const i = h.length - 1;
      if (this.legal(h[i], h)) {
        this.phase = 'drawn';
        this.drawnIdx = i;
        this.armTurn();
      } else this.advance();
      this.sfx('tick');
    } else if (msg.a === 'pass' && this.phase === 'drawn') this.advance();
  }

  play(p, i, color) {
    if (this.phase !== 'play' && this.phase !== 'drawn') return;
    const h = this.hands[p.id];
    const card = h[i];
    if (!card) return;
    const legal = this.legal(card, h);
    const bluff = card.v === '+4' && !legal; // +4 posé alors qu'on a la couleur : bluff, le suivant peut défier
    if (!legal && !bluff) return this.toast(p, 'Cette carte ne peut pas être jouée');
    if (this.phase === 'drawn' && i !== this.drawnIdx) return this.toast(p, 'Joue la carte piochée ou passe');
    if (card.c === 'w' && !COLORS.includes(color)) return this.toast(p, 'Choisis une couleur');
    const prevColor = this.color;
    const hadColor = card.v === '+4' && h.some((c) => c !== card && c.c !== 'w' && c.c === prevColor);
    h.splice(i, 1);
    this.discard.push(card);
    this.color = card.c === 'w' ? color : card.c;
    this.sfx('pop');
    this.say(`${p.name} joue ${this.label(card)}`);
    const n = this.players.length;
    const nxt = this.players[this.nextIdx()];
    let steps = 1;
    if (card.v === 'skip') steps = 2;
    else if (card.v === 'rev') {
      this.dir = -this.dir;
      if (n === 2) steps = 2;
    } else if (card.v === '+2') {
      this.draw(nxt.id, 2);
      steps = 2;
    } else if (card.v === '+4') {
      if (h.length === 0) { this.draw(nxt.id, 4); steps = 2; }
      else steps = 0; // le suivant doit d'abord accepter ou défier
    }
    // appel KOLOR
    if (h.length === 1) {
      this.callSeq = (this.callSeq ?? 0) + 1; // numéro d'appel : le téléphone place les boutons au hasard une fois par appel
      this.callWin = { id: p.id, n: this.callSeq, called: p.bot ? Math.random() < this.byLevel(0.6, 0.8, 0.95) : false };
      if (!p.bot) {
        for (const b of this.players.filter((x) => x.bot && x.id !== p.id)) {
          if (Math.random() < this.byLevel(0.3, 0.6, 0.85)) this.botThink(() => this.onAct(b, { a: 'catch' }), 1300, 2600);
        }
      }
      this.after(CALL_MS, () => {
        if (this.callWin?.id === p.id) { this.callWin = null; this.upd(); }
      });
    } else if (this.callWin?.id === p.id) this.callWin = null;
    if (h.length === 0) return this.endRound(p);
    if (steps === 0) return this.startChallenge(p, nxt, hadColor, prevColor);
    this.advance(steps);
  }

  startChallenge(by, target, hadColor, prevColor) {
    this.pend = { by: by.id, target: target.id, hadColor, prevColor };
    this.turn = this.players.indexOf(target);
    this.phase = 'challenge';
    this.say(`${by.name} joue +4 : ${target.name} peut défier ou piocher 4`);
    this.armTimer(() => this.resolveChallenge(false), CHAL_MS);
    this.cancelBots();
    if (target.bot) this.botThink(() => this.onAct(target, { a: Math.random() < this.byLevel(0.1, 0.25, 0.4) ? 'challenge' : 'accept' }), 1500, 3500);
    this.upd();
  }

  resolveChallenge(challenge) {
    if (this.phase !== 'challenge' || !this.pend) return;
    const { by, target, hadColor } = this.pend;
    this.pend = null;
    this.cancel(this.timer);
    this.cancelBots();
    if (!challenge) {
      this.draw(target, 4);
      this.say(`${this.name(target)} pioche 4 cartes`);
      return this.advance(1);
    }
    if (hadColor) {
      this.draw(by, 4);
      this.say(`✅ Défi réussi ! ${this.name(by)} bluffait : il pioche 4 cartes. ${this.name(target)} joue normalement.`);
      this.sfx('ok');
      this.phase = 'play';
      this.drawnIdx = -1;
      return this.armTurn();
    }
    this.draw(target, 6);
    this.say(`❌ Défi raté ! ${this.name(by)} était honnête : ${this.name(target)} pioche 6 cartes.`);
    this.sfx('bad');
    this.advance(1);
  }

  label(c) {
    const col = { r: 'rouge', b: 'bleu', g: 'vert', y: 'jaune', w: '' }[c.c];
    const v = { skip: '⛔', rev: '🔄', wild: 'joker', '+4': '+4', '+2': '+2' }[c.v] ?? c.v;
    return `${v} ${col}`.trim();
  }

  // ------------------------------------------------------------------ vues
  common() {
    return {
      phase: this.phase,
      top: this.top,
      color: this.color,
      dir: this.dir,
      turn: this.cur.id,
      players: this.players.map((p) => ({ id: p.id, n: this.hands[p.id].length })),
      call: this.callWin ? { id: this.callWin.id, called: this.callWin.called, n: this.callWin.n } : null,
      pend: this.pend ? { by: this.pend.by, target: this.pend.target } : null,
      total: this.total,
      target: this.target,
      round: this.round,
      roundRes: this.roundRes,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
    };
  }
  tvView() {
    return { ...this.common(), deckN: this.deck.length, log: this.log };
  }
  phoneView(p) {
    const hand = this.hands[p.id];
    const mineTurn = this.cur.id === p.id;
    return {
      ...this.common(),
      mine: mineTurn,
      hand,
      ok: hand.map((c, i) => mineTurn && (this.phase === 'play' || this.phase === 'drawn') && (this.legal(c, hand) || c.v === '+4') && (this.phase !== 'drawn' || i === this.drawnIdx)),
      bluff: hand.map((c) => c.v === '+4' && !this.legal(c, hand)),
      canDraw: mineTurn && this.phase === 'play' && !this.hasLegal(hand),
      drawnIdx: this.drawnIdx,
      log: this.log.slice(-3),
    };
  }
}
