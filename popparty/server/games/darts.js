import { Game } from '../game.js';
import { rndRange, rnd } from '../util.js';

const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const R = 170;
const AMP = 195;
const DART_MS = 16000;

export function score(x, y) {
  const r = Math.hypot(x, y);
  if (r > R) return { pts: 0, label: 'Raté', ring: 'miss' };
  if (r <= 6.35) return { pts: 50, label: 'Bulle', ring: 'bull' };
  if (r <= 15.9) return { pts: 25, label: '25', ring: 'outer' };
  const th = Math.atan2(x, -y);
  const idx = Math.floor((((th + Math.PI / 20) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (Math.PI / 10)) % 20;
  const n = SECTORS[idx];
  if (r >= 99 && r <= 107) return { pts: n * 3, label: `Triple ${n}`, ring: 'triple', n };
  if (r >= 162) return { pts: n * 2, label: `Double ${n}`, ring: 'double', n };
  return { pts: n, label: `${n}`, ring: 'single', n };
}

function targetFor(rem) {
  // case visée par un « joueur » : T20 par défaut, double/simple pour finir
  if (rem >= 100) return { x: 0, y: -103 }; // triple 20
  if (rem === 50) return { x: 0, y: 0 };
  const sectorPos = (n, radius) => {
    const i = SECTORS.indexOf(n);
    const th = (i * Math.PI) / 10;
    return { x: Math.sin(th) * radius, y: -Math.cos(th) * radius };
  };
  if (rem <= 40 && rem % 2 === 0) return sectorPos(rem / 2, 166); // double
  if (rem <= 20) return sectorPos(rem, 135); // simple
  if (rem <= 60) return sectorPos(rem - 40 > 0 && rem - 40 <= 20 ? rem - 40 : 20, 135);
  return { x: 0, y: -103 };
}

export default class Darts extends Game {
  static meta = {
    id: 'darts',
    name: 'Fléchettes',
    emoji: '🎯',
    tagline: 'Verrouille le viseur au bon moment et finis à zéro pile.',
    desc: 'Le grand classique des bars : descends de 201 à zéro. Un viseur balaie la cible : appuie une première fois pour figer l’horizontale, une seconde fois pour la verticale ! 3 fléchettes par tour. Il faut finir pile à zéro (sinon c’est « bust » et le tour est annulé).',
    rules: [
      'Un viseur se balade sur la cible. 1er appui : tu figes le côté, 2ᵉ appui : tu figes la hauteur, la fléchette part !',
      'Triple = ×3, double = ×2, bulle = 50. Tu enlèves ton score à ton total (201 par défaut).',
      'Il faut arriver pile à 0. Si tu dépasses ou tombes à 1, le tour est annulé (bust).',
    ],
    min: 2,
    max: 4,
    color: '#e63946',
    duration: '6 min',
    tags: ['action', 'duo', 'reflexion'],
    bots: true,
  };

  start() {
    this.start0 = this.factor < 1 ? 101 : this.factor > 1 ? 301 : 201;
    this.rem = Object.fromEntries(this.ids.map((id) => [id, this.start0]));
    this.skill = Object.fromEntries(this.players.filter((p) => p.bot).map((p) => [p.id, this.byLevel(rndRange(0.5, 0.7), rndRange(0.75, 1.1), rndRange(1.2, 1.6))]));
    this.turn = 0;
    this.history = Object.fromEntries(this.ids.map((id) => [id, []]));
    this.newTurn();
    this.sfx('start');
  }

  get cur() {
    return this.players[this.turn];
  }

  newTurn() {
    this.darts = [];
    this.turnStart = this.rem[this.cur.id];
    this.log = '';
    this.nextDart();
  }

  nextDart() {
    this.cancel(this.timer);
    this.locked = null;
    this.phase = 'aimx';
    this.t0 = Date.now();
    this.deadline = this.t0 + DART_MS;
    this.aim = { t0: this.t0, fx: rndRange(0.45, 0.75), fy: rndRange(0.6, 1.0), px: rndRange(0, 6.28), py: rndRange(0, 6.28), A: AMP };
    this.timer = this.after(DART_MS, () => this.autoThrow());
    if (this.cur.bot) this.botThrow();
    this.upd();
  }

  pos(t) {
    const s = (t - this.aim.t0) / 1000;
    return { x: this.aim.A * Math.sin(2 * Math.PI * this.aim.fx * s + this.aim.px), y: this.aim.A * Math.sin(2 * Math.PI * this.aim.fy * s + this.aim.py) };
  }

  onAct(p, msg) {
    if (p.id !== this.cur.id || msg.a !== 'tap') return;
    const now = Date.now();
    let t = Number(msg.t);
    if (!Number.isFinite(t) || t > now || t < now - 400) t = now;
    if (this.phase === 'aimx') {
      this.locked = { x: this.pos(t).x };
      this.phase = 'aimy';
      this.sfx('tick');
      this.upd();
    } else if (this.phase === 'aimy') this.throwAt(this.locked.x, this.pos(t).y);
  }

  autoThrow() {
    const t = Date.now();
    const x = this.locked ? this.locked.x : this.pos(t).x;
    this.throwAt(x, this.pos(t).y);
  }

  botThrow() {
    const p = this.cur;
    const tg = targetFor(this.rem[p.id] - this.darts.reduce((a, d) => a + d.pts, 0));
    const sd = 34 / (this.skill[p.id] ?? 1);
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.6;
    this.botThink(() => this.throwAt(tg.x + gauss() * sd, tg.y + gauss() * sd), 1300, 2400);
  }

  throwAt(x, y) {
    if (this.phase !== 'aimx' && this.phase !== 'aimy') return;
    this.cancel(this.timer);
    const p = this.cur;
    const r = score(x, y);
    const d = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...r };
    this.darts.push(d);
    this.phase = 'thrown';
    this.sfx(r.pts ? 'pop' : 'tick');
    this.emitTv('dart', { x: d.x, y: d.y });
    const spent = this.darts.reduce((a, q) => a + q.pts, 0);
    const left = this.turnStart - spent;
    this.log = `${p.name} : ${r.label}${r.pts ? ` (${r.pts})` : ''}`;
    let bust = false;
    let won = false;
    if (left < 0 || left === 1) bust = true;
    else if (left === 0) won = true;
    this.rem[p.id] = bust ? this.turnStart : left;
    this.t0 = Date.now();
    this.deadline = this.t0 + 1400;
    this.upd();
    this.after(1400, () => {
      if (won) return this.win(p);
      if (bust) {
        this.log = `${p.name} : BUST ! Le tour est annulé`;
        this.sfx('buzz');
        this.history[p.id].push(0);
        return this.after(700, () => this.endTurn());
      }
      if (this.darts.length >= 3) {
        this.history[p.id].push(spent);
        return this.endTurn();
      }
      this.nextDart();
    });
  }

  endTurn() {
    this.turn = (this.turn + 1) % this.players.length;
    this.newTurn();
  }

  win(p) {
    this.phase = 'over';
    this.winner = p.id;
    this.sfx('win');
    const rows = this.players.map((x) => ({ id: x.id, score: x.id === p.id ? 0 : this.rem[x.id], note: x.id === p.id ? 'a fini à 0' : 'restant' })).sort((a, b) => a.score - b.score);
    this.upd();
    this.after(4000, () => this.finish(rows.map((r, i) => ({ ...r, score: rows.length - i })).map((r, i) => ({ ...r, note: rows[i].note })), { title: `${p.name} gagne aux fléchettes !`, strict: true }));
  }

  common() {
    return { phase: this.phase, turn: this.cur.id, rem: this.rem, darts: this.darts, aim: this.aim, locked: this.locked, log: this.log, history: this.history, start: this.start0, order: this.ids, t0: this.t0, deadline: this.deadline, winner: this.winner };
  }
  tvView() {
    return this.common();
  }
  phoneView() {
    return this.common();
  }
}

export { rnd };
