import { Game } from '../game.js';
import { rnd, pick } from '../util.js';

const END = 63;
const GEESE = new Set([5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59]);
const EVENTS = new Set([8, 17, 26, 35, 47, 56]);
const TURN_MS = 30000;

export const SQUARE_INFO = { 6: '🌉 Le Pont : file à la case 12', 19: '🏨 L’Auberge : repos, tu passes 1 tour', 31: '🕳️ Le Puits : bloqué 2 tours (ou jusqu’à l’arrivée d’un autre joueur)', 42: '🌀 Le Labyrinthe : retour à la case 30', 52: '⛓️ La Prison : tu passes 2 tours', 58: '💀 La Mort : retour à la case 1' };

export default class Oie extends Game {
  static meta = {
    id: 'oie',
    name: 'Jeu de l’Oie',
    emoji: '🪿',
    tagline: 'Le grand classique avec ponts, puits, labyrinthe… et surprises.',
    desc: 'Lance les dés et avance jusqu’à la case 63 ! Les oies te font rejouer, le pont te fait gagner du terrain, mais attention à l’auberge, au puits, à la prison et à la mort. Les cases « ? » cachent des événements imprévisibles.',
    rules: [
      'À ton tour, lance les deux dés et avance du total.',
      '🪿 Case oie : avance encore du même nombre. 🌉 Pont (6) : direct case 12. 🕳️ Puits, ⛓️ prison, 🏨 auberge : tu passes des tours. 💀 Mort : retour case 1.',
      'Il faut tomber pile sur la case 63 : sinon tu rebondis en arrière ! Les cases ❓ déclenchent un événement.',
    ],
    min: 2,
    max: 6,
    color: '#2ec4b6',
    duration: '8 min',
    tags: ['plateau', 'duo', 'course'],
    bots: true,
  };

  start() {
    this.pos = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.skip = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.stuck = {};
    this.turn = 0;
    this.last = null;
    this.log = [];
    this.phase = 'roll';
    this.begin();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }
  say(t) {
    this.log.push(t);
    if (this.log.length > 5) this.log.shift();
  }
  nm(id) {
    return this.player(id)?.name ?? '?';
  }

  begin() {
    this.cancel(this.timer);
    this.phase = 'roll';
    this.t0 = Date.now();
    this.deadline = this.t0 + TURN_MS;
    const p = this.cur;
    // Tour passé ?
    if (this.skip[p.id] > 0) {
      this.skip[p.id]--;
      this.say(`${p.name} passe son tour`);
      this.last = { id: p.id, skipped: true };
      return this.nextTurn(900);
    }
    this.timer = this.after(TURN_MS, () => this.roll(p));
    if (p.bot) this.botThink(() => this.roll(p), 900, 1700);
    this.upd();
  }

  nextTurn(delay = 600) {
    this.turn = (this.turn + 1) % this.players.length;
    this.after(delay, () => this.begin());
    this.upd();
  }

  onAct(p, msg) {
    if (msg.a === 'roll' && this.phase === 'roll' && p.id === this.cur.id) this.roll(p);
  }

  roll(p) {
    if (this.phase !== 'roll' || p.id !== this.cur.id) return;
    this.cancel(this.timer);
    const d = [1 + rnd(6), 1 + rnd(6)];
    const total = d[0] + d[1];
    const seq = [];
    let at = this.pos[p.id];
    let to = at + total;
    // rebond sur la case finale
    if (to > END) to = END - (to - END);
    seq.push({ to, why: 'dice' });
    let again = false;
    let guard = 0;
    while (guard++ < 12) {
      if (GEESE.has(to) && to !== END) {
        to = Math.min(END, to + total);
        if (to > END) to = END - (to - END);
        seq.push({ to, why: 'goose' });
        continue;
      }
      if (to === 6) { to = 12; seq.push({ to, why: 'bridge' }); continue; }
      if (to === 42) { to = 30; seq.push({ to, why: 'maze' }); continue; }
      if (to === 58) { to = 1; seq.push({ to, why: 'death' }); }
      break;
    }
    let msg = `${p.name} fait ${d[0]} + ${d[1]} = ${total}`;
    if (to === 19) { this.skip[p.id] = 1; msg += ' → auberge'; }
    if (to === 52) { this.skip[p.id] = 2; msg += ' → prison'; }
    if (to === 31) {
      for (const [id, s] of Object.entries(this.stuck)) if (s) { this.stuck[id] = false; this.skip[id] = 0; }
      this.stuck[p.id] = true;
      this.skip[p.id] = 2;
      msg += ' → dans le puits';
    }
    if (EVENTS.has(to)) {
      const ev = this.randomEvent(p, to, total);
      seq.push(...ev.seq);
      to = ev.to;
      again = ev.again;
      msg += ` → ${ev.text}`;
    }
    if (GEESE.has(seq.at(-2)?.to ?? -1) || seq.some((s) => s.why === 'goose')) again = true;
    this.pos[p.id] = to;
    this.say(msg);
    this.last = { id: p.id, d, seq, from: at, again };
    this.phase = 'anim';
    this.t0 = Date.now();
    const dur = 900 + seq.length * 850;
    this.deadline = this.t0 + dur;
    this.sfx('whoosh');
    this.upd();
    this.after(dur, () => {
      if (to === END) return this.win(p);
      if (again) {
        this.say(`${p.name} rejoue !`);
        return this.begin();
      }
      this.nextTurn(200);
    });
  }

  randomEvent(p, at, total) {
    const kinds = ['fwd', 'back', 'skip', 'again', 'swap'];
    const k = pick(kinds);
    if (k === 'fwd') return { to: Math.min(END - 1, at + 3), seq: [{ to: Math.min(END - 1, at + 3), why: 'event' }], text: '🍀 chance : +3 cases', again: false };
    if (k === 'back') return { to: Math.max(1, at - 3), seq: [{ to: Math.max(1, at - 3), why: 'event' }], text: '🍌 glissade : −3 cases', again: false };
    if (k === 'skip') { this.skip[p.id] = Math.max(this.skip[p.id], 1); return { to: at, seq: [], text: '😴 sieste : passe 1 tour', again: false }; }
    if (k === 'again') return { to: at, seq: [], text: '🎁 bonus : rejoue !', again: true };
    // échange avec le dernier
    const others = this.players.filter((x) => x.id !== p.id);
    const last = others.sort((a, b) => this.pos[a.id] - this.pos[b.id])[0];
    if (last && this.pos[last.id] < at) {
      const to = this.pos[last.id];
      this.pos[last.id] = at;
      return { to, seq: [{ to, why: 'swap' }], text: `🔀 échange de place avec ${last.name}`, again: false };
    }
    void total;
    return { to: at, seq: [], text: '🎲 rien ne se passe', again: false };
  }

  win(p) {
    this.phase = 'over';
    this.winner = p.id;
    this.sfx('win');
    const rows = this.players.map((x) => ({ id: x.id, score: this.pos[x.id], note: `case ${this.pos[x.id]}` })).sort((a, b) => b.score - a.score);
    this.upd();
    this.after(4000, () => this.finish(rows, { title: 'Jeu de l’Oie — résultats', strict: true }));
  }

  tvView() {
    return { phase: this.phase, pos: this.pos, turn: this.cur.id, last: this.last, log: this.log, skip: this.skip, stuck: this.stuck, order: this.ids, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  phoneView(p) {
    return { phase: this.phase, pos: this.pos, turn: this.cur.id, mine: this.cur.id === p.id, last: this.last, log: this.log, order: this.ids, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
}
