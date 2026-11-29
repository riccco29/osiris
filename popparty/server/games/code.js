import { Game } from '../game.js';
import { shuffle, sample, norm, cleanText } from '../util.js';
import { CODE_WORDS } from '../data/code.js';
import { CODE_CATS } from '../data/codebot.js';

const CLUE_T = 90000;
const GUESS_T = 150000;
const REVEAL = 4500;

export default class Code extends Game {
  static meta = {
    id: 'code',
    name: 'Noms de Code',
    emoji: '🗝️',
    tagline: 'Deux équipes, un indice, 25 mots.',
    desc: 'Deux équipes d’espions. Chaque chef d’équipe connaît les mots de son camp et donne un indice d’un mot pour les faire deviner à ses coéquipiers. Attention à ne pas toucher l’assassin !',
    rules: [
      'Deux équipes (rouge et bleue). Un chef espion par équipe voit la grille secrète sur son téléphone.',
      'Le chef donne un indice (UN mot + un nombre) pour faire deviner plusieurs mots de son équipe.',
      'Les coéquipiers touchent les mots sur leur téléphone. Mauvais mot = tour perdu. L’assassin = défaite immédiate !',
    ],
    min: 4,
    max: 12,
    color: '#ff4d6d',
    duration: '12 min',
    bots: true,
  };

  start() {
    const ps = shuffle(this.players);
    const half = Math.ceil(ps.length / 2);
    this.team = {};
    ps.forEach((p, i) => (this.team[p.id] = i < half ? 'red' : 'blue'));
    this.spy = { red: ps.find((p) => this.team[p.id] === 'red').id, blue: ps.find((p) => this.team[p.id] === 'blue').id };
    this.first = Math.random() < 0.5 ? 'red' : 'blue';
    const words = this.fresh('code', [...new Set(CODE_WORDS)], 25);
    const kinds = shuffle([...Array(9).fill(this.first), ...Array(8).fill(this.first === 'red' ? 'blue' : 'red'), ...Array(7).fill('neutral'), 'assassin']);
    this.cards = words.map((w, i) => ({ w, kind: kinds[i], open: false }));
    this.turn = this.first;
    this.clue = null;
    this.votes = {};
    this.endVotes = new Set();
    this.lastFlip = null;
    this.setPhase('teams', 9000, () => this.startClue());
    this.sfx('start');
  }

  setPhase(phase, ms, next) {
    this.cancel(this.timer);
    this.phase = phase;
    this.t0 = Date.now();
    this.deadline = this.t0 + ms;
    this.timer = ms && next ? this.after(ms, next) : null;
    this.upd();
    this.botPhase();
  }

  /** Robots : le chef donne le nom d'un thème comme indice, les équipiers devinent les mots de ce thème. */
  botPhase() {
    this.cancelBots();
    if (this.phase === 'clue') {
      const sp = this.player(this.spy[this.turn]);
      if (sp?.bot) this.botThink(() => this.botClue(sp), 3000, 8000);
    } else if (this.phase === 'guess') {
      for (const p of this.ops(this.turn)) if (p.bot) this.botThink(() => this.botGuess(p), 3500, 9000);
    }
  }

  botClue(sp) {
    if (this.phase !== 'clue' || this.spy[this.turn] !== sp.id) return;
    const team = this.team[sp.id];
    const opp = team === 'red' ? 'blue' : 'red';
    const open = this.cards.filter((c) => !c.open);
    let best = null;
    let bs = -Infinity;
    for (const cat of CODE_CATS) {
      if (open.some((c) => norm(c.w) === cat.name)) continue; // l'indice ne doit pas être un mot de la grille
      const inCat = open.filter((c) => cat.set.has(norm(c.w)));
      const mine = inCat.filter((c) => c.kind === team).length;
      if (!mine) continue;
      const bad = inCat.filter((c) => c.kind === opp).length + inCat.filter((c) => c.kind === 'neutral').length * 0.4 + (inCat.some((c) => c.kind === 'assassin') ? 3 : 0);
      const sc = Math.min(mine, 3) * 2 - bad * 2.2 + Math.random();
      if (sc > bs) { bs = sc; best = { name: cat.name, n: Math.min(mine, 3) }; }
    }
    if (!best) best = { name: 'hasard', n: 1 };
    this.onAct(sp, { a: 'clue', word: best.name, n: best.n });
  }

  botGuess(p) {
    if (this.phase !== 'guess' || this.turn !== this.team[p.id] || !this.clue) return;
    const key = norm(this.clue.word);
    const cat = CODE_CATS.find((c) => c.name === key || c.alias.includes(key));
    const open = this.cards.map((c, i) => ({ c, i })).filter(({ c }) => !c.open);
    // choix déterministe : tous les robots d'une équipe désignent la même carte (il faut une majorité pour la retourner)
    const h = (i) => (i * 2654435761 + key.length * 97 + this.clue.left * 31) % 1009;
    let pick = null;
    if (cat) pick = open.filter(({ c }) => cat.set.has(norm(c.w))).sort((a, b) => a.i - b.i)[0] ?? null;
    if (!pick) {
      const firstGuess = this.clue.left >= (this.clue.n === 0 ? 99 : this.clue.n + 1);
      if (firstGuess && open.length) pick = [...open].sort((a, b) => h(a.i) - h(b.i))[0];
    }
    if (pick) this.onAct(p, { a: 'pick', i: pick.i });
    else this.onAct(p, { a: 'end' });
  }

  remaining(team) {
    return this.cards.filter((c) => c.kind === team && !c.open).length;
  }
  ops(team) {
    return this.players.filter((p) => this.team[p.id] === team && p.id !== this.spy[team]);
  }

  startClue() {
    this.clue = null;
    this.votes = {};
    this.endVotes = new Set();
    this.setPhase('clue', CLUE_T, () => this.passTurn('Temps écoulé pour le chef espion', true));
    this.sfx('whoosh');
  }

  passTurn(msg, idle = false) {
    this.cancel(this.timer);
    // Garde-fou : 4 tours consécutifs sans aucune action (joueurs absents) → l'équipe la plus avancée gagne.
    this.idle = idle ? (this.idle ?? 0) + 1 : 0;
    if (this.idle >= 4) return this.end(this.remaining('red') <= this.remaining('blue') ? 'red' : 'blue', 'cards');
    this.turn = this.turn === 'red' ? 'blue' : 'red';
    this.note = msg;
    this.startClue();
  }

  onAct(p, msg) {
    const team = this.team[p.id];
    if (team !== this.turn) return;
    if (this.phase === 'clue' && p.id === this.spy[team] && msg.a === 'clue') {
      const word = cleanText(msg.word, 24);
      const n = Math.max(0, Math.min(9, Math.floor(Number(msg.n) || 0)));
      if (!word || /\s/.test(word)) return this.toast(p, 'Un seul mot, sans espace !');
      if (this.cards.some((c) => !c.open && norm(c.w) === norm(word))) return this.toast(p, 'Cet indice est un mot de la grille !');
      this.clue = { word, n, left: n === 0 ? 99 : n + 1 };
      this.note = '';
      this.setPhase('guess', GUESS_T, () => this.passTurn('Temps écoulé pour l’équipe', !this.clue || this.clue.left >= (this.clue.n === 0 ? 99 : this.clue.n + 1)));
      this.sfx('pop');
    } else if (this.phase === 'guess' && p.id !== this.spy[team]) {
      if (msg.a === 'pick') {
        const i = Number(msg.i);
        if (!this.cards[i] || this.cards[i].open) return;
        if (this.votes[p.id] === i) delete this.votes[p.id];
        else this.votes[p.id] = i;
        this.checkVotes(i);
      } else if (msg.a === 'end') {
        if (this.endVotes.has(p.id)) this.endVotes.delete(p.id);
        else this.endVotes.add(p.id);
        const need = Math.floor(this.ops(team).filter((x) => x.connected).length / 2) + 1;
        if (this.endVotes.size >= need) this.passTurn('L’équipe a terminé son tour');
        else this.upd();
      }
    }
  }

  checkVotes(i) {
    const need = Math.floor(this.ops(this.turn).filter((x) => x.connected).length / 2) + 1;
    const n = Object.values(this.votes).filter((x) => x === i).length;
    if (n >= need) this.flip(i);
    else this.upd();
  }

  flip(i) {
    const c = this.cards[i];
    c.open = true;
    this.votes = {};
    this.endVotes = new Set();
    this.lastFlip = { i, team: this.turn };
    this.cancel(this.timer);
    if (c.kind === 'assassin') {
      this.sfx('boom');
      return this.end(this.turn === 'red' ? 'blue' : 'red', 'assassin');
    }
    // victoire par épuisement de l'une des équipes
    for (const t of ['red', 'blue']) if (this.remaining(t) === 0) return this.end(t, 'cards');
    if (c.kind === this.turn) {
      this.clue.left--;
      this.sfx('ok');
      if (this.clue.left <= 0) return this.passTurn('Tous les mots de l’indice ont été trouvés');
      this.setPhase('guess', GUESS_T, () => this.passTurn('Temps écoulé pour l’équipe', !this.clue || this.clue.left >= (this.clue.n === 0 ? 99 : this.clue.n + 1)));
    } else {
      this.sfx('bad');
      this.passTurn(c.kind === 'neutral' ? 'Mot neutre : le tour passe' : 'Mot de l’équipe adverse : le tour passe');
    }
  }

  end(winner, why) {
    this.winner = winner;
    this.why = why;
    this.cards.forEach((c) => (c.show = true));
    this.setPhase('end', 12000, () => {
      const rows = this.players.map((p) => ({ id: p.id, score: (this.team[p.id] === winner ? 100 : 0) + (p.id === this.spy[this.team[p.id]] ? 5 : 0), note: this.team[p.id] === winner ? 'équipe gagnante' : '' }));
      rows.sort((a, b) => b.score - a.score);
      this.finish(rows, { title: `L’équipe ${winner === 'red' ? 'rouge' : 'bleue'} a gagné !` });
    });
    this.sfx('win');
  }

  cardView(reveal) {
    return this.cards.map((c) => ({ w: c.w, open: c.open, kind: c.open || reveal || c.show ? c.kind : null }));
  }

  tvView() {
    return {
      phase: this.phase,
      turn: this.turn,
      t0: this.t0,
      deadline: this.deadline,
      cards: this.cardView(false),
      left: { red: this.remaining('red'), blue: this.remaining('blue') },
      teams: { red: this.players.filter((p) => this.team[p.id] === 'red').map((p) => p.id), blue: this.players.filter((p) => this.team[p.id] === 'blue').map((p) => p.id) },
      spy: this.spy,
      clue: this.clue,
      votes: this.votes,
      endVotes: this.endVotes.size,
      note: this.note,
      first: this.first,
      winner: this.winner,
      why: this.why,
      last: this.lastFlip,
    };
  }

  phoneView(p) {
    const team = this.team[p.id];
    const isSpy = p.id === this.spy[team];
    return {
      phase: this.phase,
      turn: this.turn,
      t0: this.t0,
      deadline: this.deadline,
      team,
      isSpy,
      cards: this.cardView(isSpy),
      clue: this.clue,
      left: { red: this.remaining('red'), blue: this.remaining('blue') },
      myVote: this.votes[p.id] ?? -1,
      votes: team === this.turn ? this.votes : {},
      endVotes: this.endVotes.size,
      iEnd: this.endVotes.has(p.id),
      need: Math.floor(this.ops(team).filter((x) => x.connected).length / 2) + 1,
      note: this.note,
      winner: this.winner,
      teams: { red: this.players.filter((x) => this.team[x.id] === 'red').map((x) => x.id), blue: this.players.filter((x) => this.team[x.id] === 'blue').map((x) => x.id) },
    };
  }
}
