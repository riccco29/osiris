import { Game } from '../game.js';
import { shuffle, pick, norm, cleanText } from '../util.js';
import { SPY_PAIRS } from '../data/spy.js';

const CLUE = 25000;
const DISCUSS = 60000;
const VOTE = 35000;
const RESULT = 7000;
const GUESS = 25000;

export default class Spy extends Game {
  static meta = {
    id: 'spy',
    name: 'L’Imposteur',
    emoji: '🕵️',
    tagline: 'Un mot secret, un intrus parmi vous.',
    desc: 'Tout le monde reçoit le même mot… sauf l’imposteur qui en reçoit un proche (ou aucun !). À tour de rôle, donnez un indice d’un mot sans trahir le vôtre. Puis votez pour démasquer l’intrus.',
    rules: [
      'Chacun reçoit un mot secret sur son téléphone. Mais un joueur a un mot légèrement différent !',
      'À tour de rôle, donne un indice d’UN seul mot qui prouve que tu connais le mot… sans le dire.',
      'Débattez puis votez : éliminez l’imposteur. Attention, « Mr White » n’a aucun mot et bluffe !',
    ],
    min: 3,
    max: 12,
    color: '#2ec4b6',
    duration: '10 min',
  };

  start() {
    const [civ, imp] = pick(SPY_PAIRS);
    const swap = Math.random() < 0.5;
    this.words = swap ? { civ: imp, und: civ } : { civ, und: imp };
    const n = this.players.length;
    const nWhite = n >= 6 ? 1 : 0;
    const nUnd = n >= 9 ? 2 : 1;
    const roles = shuffle([...Array(nUnd).fill('und'), ...Array(nWhite).fill('white'), ...Array(n - nUnd - nWhite).fill('civ')]);
    this.role = Object.fromEntries(this.players.map((p, i) => [p.id, roles[i]]));
    this.alive = new Set(this.ids);
    this.clues = Object.fromEntries(this.ids.map((id) => [id, []]));
    this.round = 0;
    this.setPhase('reveal', 9000, () => this.startClues());
    this.sfx('start');
  }

  wordFor(p) {
    const r = this.role[p.id];
    return r === 'white' ? null : this.words[r];
  }

  setPhase(phase, ms, next) {
    this.cancel(this.timer);
    this.phase = phase;
    this.t0 = Date.now();
    this.deadline = this.t0 + ms;
    this.timer = ms && next ? this.after(ms, next) : null;
    this.upd();
  }

  aliveList() {
    return this.players.filter((p) => this.alive.has(p.id));
  }

  startClues() {
    this.round++;
    this.queue = shuffle(this.aliveList().map((p) => p.id));
    this.speaker = -1;
    this.nextSpeaker();
  }

  nextSpeaker() {
    this.speaker++;
    if (this.speaker >= this.queue.length) return this.startDiscuss();
    const id = this.queue[this.speaker];
    this.cur = id;
    this.setPhase('clues', CLUE, () => {
      this.clues[id].push('…');
      this.nextSpeaker();
    });
    this.sfx('whoosh');
  }

  startDiscuss() {
    this.skip = new Set();
    this.cur = null;
    this.setPhase('discuss', DISCUSS, () => this.startVote());
  }

  startVote() {
    this.votes = {};
    this.setPhase('vote', VOTE, () => this.tally());
  }

  onAct(p, msg) {
    if (this.phase === 'clues' && p.id === this.cur && msg.a === 'clue') {
      const t = cleanText(msg.text, 22);
      if (!t) return;
      const w = this.wordFor(p);
      if (w && norm(t) === norm(w)) {
        this.toast(p, 'Tu ne peux pas dire ton mot !');
        return;
      }
      this.clues[p.id].push(t);
      this.sfx('pop');
      this.nextSpeaker();
    } else if (this.phase === 'discuss' && msg.a === 'skip' && this.alive.has(p.id)) {
      if (this.skip.has(p.id)) this.skip.delete(p.id);
      else this.skip.add(p.id);
      if (this.skip.size >= Math.floor(this.aliveList().filter((x) => x.connected).length / 2) + 1) this.startVote();
      else this.upd();
    } else if (this.phase === 'vote' && msg.a === 'vote' && this.alive.has(p.id)) {
      if (!this.alive.has(msg.id) || msg.id === p.id) return;
      this.votes[p.id] = msg.id;
      if (this.aliveList().filter((x) => x.connected).every((x) => this.votes[x.id])) this.tally();
      else this.upd();
    } else if (this.phase === 'guess' && p.id === this.out && msg.a === 'guess') {
      this.resolveGuess(cleanText(msg.text, 30));
    }
  }

  tally() {
    this.cancel(this.timer);
    const c = {};
    for (const [vid, tid] of Object.entries(this.votes)) if (this.alive.has(vid)) c[tid] = (c[tid] ?? 0) + 1;
    let best = [];
    let top = 0;
    for (const [id, n] of Object.entries(c)) {
      if (n > top) { top = n; best = [id]; } else if (n === top) best.push(id);
    }
    this.counts = c;
    this.out = best.length === 1 ? best[0] : null;
    // Garde-fou : si personne n'est éliminé 3 tours de suite (égalités, joueurs inactifs), les imposteurs l'emportent.
    this.stale = this.out ? 0 : (this.stale ?? 0) + 1;
    if (this.out) {
      this.alive.delete(this.out);
      this.outRole = this.role[this.out];
    }
    this.sfx(this.out ? 'boom' : 'tick');
    this.setPhase('result', RESULT, () => this.afterResult());
  }

  afterResult() {
    if (this.out && this.outRole === 'white') {
      this.setPhase('guess', GUESS, () => this.resolveGuess(''));
      return;
    }
    this.checkEnd();
  }

  resolveGuess(text) {
    if (this.phase !== 'guess') return;
    this.cancel(this.timer);
    if (text && norm(text) === norm(this.words.civ)) {
      this.winner = 'white';
      this.guessOk = true;
      return this.endGame();
    }
    this.guessOk = false;
    this.checkEnd();
  }

  checkEnd() {
    const al = this.aliveList();
    const imp = al.filter((p) => this.role[p.id] !== 'civ').length;
    const civ = al.length - imp;
    if (imp === 0) this.winner = 'civ';
    else if (imp >= civ || (this.stale ?? 0) >= 3) this.winner = 'imp';
    if (this.winner) return this.endGame();
    this.startClues();
  }

  endGame() {
    this.setPhase('end', 12000, () => {
      const win = (p) => (this.winner === 'civ' ? this.role[p.id] === 'civ' : this.winner === 'white' ? this.role[p.id] === 'white' : this.role[p.id] !== 'civ');
      const rows = this.players.map((p) => ({ id: p.id, score: (win(p) ? 100 : 0) + (this.alive.has(p.id) ? 20 : 0), note: { civ: '🙂 Civil', und: '🕵️ Imposteur', white: '❓ Mr White' }[this.role[p.id]] }));
      rows.sort((a, b) => b.score - a.score);
      this.finish(rows, { title: { civ: 'Les civils ont gagné !', imp: 'Les imposteurs ont gagné !', white: 'Mr White a deviné le mot !' }[this.winner] });
    });
    this.sfx('win');
  }

  tvView() {
    const v = {
      phase: this.phase,
      round: this.round,
      t0: this.t0,
      deadline: this.deadline,
      cur: this.cur,
      players: this.players.map((p) => ({ id: p.id, alive: this.alive.has(p.id), clues: this.clues[p.id], role: !this.alive.has(p.id) || this.phase === 'end' ? this.role[p.id] : null })),
    };
    if (this.phase === 'discuss') {
      v.skip = this.skip.size;
      v.need = Math.floor(this.aliveList().filter((x) => x.connected).length / 2) + 1;
    }
    if (this.phase === 'vote') v.voted = Object.keys(this.votes);
    if (this.phase === 'result' || this.phase === 'guess') {
      v.counts = this.counts;
      v.out = this.out;
      v.outRole = this.outRole;
    }
    if (this.phase === 'end') {
      v.winner = this.winner;
      v.words = this.words;
      v.guessOk = this.guessOk;
    }
    return v;
  }

  phoneView(p) {
    const v = { phase: this.phase, round: this.round, t0: this.t0, deadline: this.deadline, word: this.wordFor(p), alive: this.alive.has(p.id), cur: this.cur, me: p.id };
    v.players = this.players.map((x) => ({ id: x.id, alive: this.alive.has(x.id), clues: this.clues[x.id] }));
    if (this.phase === 'discuss') v.skipped = this.skip.has(p.id);
    if (this.phase === 'vote') v.mine = this.votes[p.id] ?? null;
    if (this.phase === 'result' || this.phase === 'guess') {
      v.out = this.out;
      v.outRole = this.outRole;
      v.isOut = this.out === p.id;
    }
    if (this.phase === 'end') {
      v.winner = this.winner;
      v.role = this.role[p.id];
      v.words = this.words;
    }
    return v;
  }
}
