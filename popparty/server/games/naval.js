import { Game } from '../game.js';
import { rnd, shuffle } from '../util.js';

const LENS = [5, 4, 3, 3, 2];
const NAMES = ['Porte-avions', 'Croiseur', 'Sous-marin', 'Destroyer', 'Patrouilleur'];
const PLACE_MS = 80000;
const SHOT_MS = 25000;

function cellsOf(s) {
  return Array.from({ length: s.len }, (_, k) => (s.h ? { x: s.x + k, y: s.y } : { x: s.x, y: s.y + k }));
}

function validFleet(fleet) {
  if (!Array.isArray(fleet) || fleet.length !== LENS.length) return null;
  const occ = new Set();
  const out = [];
  for (let i = 0; i < LENS.length; i++) {
    const f = fleet[i];
    const s = { len: LENS[i], x: Number(f?.x), y: Number(f?.y), h: !!f?.h };
    if (!Number.isInteger(s.x) || !Number.isInteger(s.y)) return null;
    for (const c of cellsOf(s)) {
      if (c.x < 0 || c.y < 0 || c.x > 9 || c.y > 9 || occ.has(c.y * 10 + c.x)) return null;
      occ.add(c.y * 10 + c.x);
    }
    out.push(s);
  }
  return out;
}

function randomFleet() {
  for (;;) {
    const fleet = LENS.map((len) => {
      const h = Math.random() < 0.5;
      return { x: rnd(h ? 11 - len : 10), y: rnd(h ? 10 : 11 - len), h };
    });
    const ok = validFleet(fleet);
    if (ok) return ok;
  }
}

export default class Naval extends Game {
  static meta = {
    id: 'naval',
    name: 'Bataille Navale',
    emoji: '🚢',
    tagline: 'Place ta flotte en secret, coule celle de l’adversaire.',
    desc: 'Le grand classique en duel : chacun place sa flotte de 5 navires sur sa grille secrète (sur son téléphone), puis on se tire dessus tour à tour. Touché = tu rejoues ! Le premier à couler toute la flotte adverse gagne.',
    rules: [
      'Place tes 5 navires sur ta grille 10×10 (ou touche « Aléatoire »), puis valide.',
      'À ton tour, choisis une case de la grille adverse. 💥 Touché ou coulé = tu rejoues, 💧 à l’eau = c’est à l’autre.',
      'Coule les 5 navires adverses avant qu’il ne coule les tiens !',
    ],
    min: 2,
    max: 2,
    color: '#1d70e3',
    duration: '8 min',
    tags: ['plateau', 'strategie', 'duo'],
    bots: true,
  };

  start() {
    this.fleet = {};
    this.shots = Object.fromEntries(this.ids.map((id) => [id, Array(100).fill(0)])); // tirs reçus par chaque joueur : 1 eau, 2 touché
    this.ready = {};
    for (const p of this.players) if (p.bot) {
      this.fleet[p.id] = randomFleet();
      this.ready[p.id] = true;
    }
    this.hunt = {};
    this.phase = 'place';
    this.t0 = Date.now();
    this.deadline = this.t0 + PLACE_MS;
    this.timer = this.after(PLACE_MS, () => this.beginBattle());
    this.sfx('start');
    this.upd();
    this.checkReady();
  }

  checkReady() {
    if (this.players.every((p) => this.ready[p.id])) this.beginBattle();
  }

  onAct(p, msg) {
    if (this.phase === 'place') {
      if (msg.a === 'random') {
        this.fleet[p.id] = randomFleet();
        this.ready[p.id] = true;
      } else if (msg.a === 'ready') {
        const f = validFleet(msg.fleet);
        if (!f) return this.toast(p, 'Flotte invalide : navires hors grille ou qui se touchent');
        this.fleet[p.id] = f;
        this.ready[p.id] = true;
      } else return;
      this.sfx('tick');
      this.upd();
      this.checkReady();
    } else if (this.phase === 'battle' && msg.a === 'fire' && p.id === this.cur.id) this.fire(p, Number(msg.x), Number(msg.y));
  }

  beginBattle() {
    if (this.phase !== 'place') return;
    this.cancel(this.timer);
    for (const p of this.players) if (!this.fleet[p.id]) this.fleet[p.id] = randomFleet();
    this.turn = rnd(2);
    this.phase = 'battle';
    this.log = '';
    this.armTurn();
    this.sfx('whoosh');
  }

  get cur() {
    return this.players[this.turn];
  }
  opp(id) {
    return this.players.find((p) => p.id !== id);
  }

  armTurn() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + SHOT_MS;
    this.timer = this.after(SHOT_MS, () => {
      const free = [];
      const sh = this.shots[this.opp(this.cur.id).id];
      sh.forEach((v, i) => !v && free.push(i));
      const i = free[rnd(free.length)];
      this.fire(this.cur, i % 10, Math.floor(i / 10));
    });
    if (this.cur.bot) this.botThink(() => this.botShot(), 900, 1700);
    this.upd();
  }

  botShot() {
    const me = this.cur.id;
    const sh = this.shots[this.opp(me).id];
    // mode « cible » : voisins d'un touché non coulé
    const sunk = this.sunkCells(this.opp(me).id);
    const targets = [];
    sh.forEach((v, i) => {
      if (v !== 2 || sunk.has(i)) return;
      const x = i % 10;
      const y = Math.floor(i / 10);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx > 9 || ny > 9 || sh[ny * 10 + nx]) continue;
        // privilégie l'alignement avec un autre touché
        const aligned = sh[(y + dy * -1) * 10 + (x + dx * -1)] === 2 ? 2 : 1;
        for (let k = 0; k < aligned; k++) targets.push(ny * 10 + nx);
      }
    });
    let i;
    if (targets.length && (this.botLevel > 0 || Math.random() < 0.5)) i = targets[rnd(targets.length)];
    else {
      const free = [];
      sh.forEach((v, k) => !v && free.push(k));
      const par = this.botLevel === 0 ? [] : free.filter((k) => ((k % 10) + Math.floor(k / 10)) % 2 === 0);
      const pool = par.length ? par : free;
      i = pool[rnd(pool.length)];
    }
    this.fire(this.cur, i % 10, Math.floor(i / 10));
  }

  sunkCells(targetId) {
    const set = new Set();
    for (const s of this.fleet[targetId]) {
      const cs = cellsOf(s).map((c) => c.y * 10 + c.x);
      if (cs.every((c) => this.shots[targetId][c] === 2)) cs.forEach((c) => set.add(c));
    }
    return set;
  }

  fire(p, x, y) {
    if (this.phase !== 'battle' || !(x >= 0 && x < 10 && y >= 0 && y < 10)) return;
    const tid = this.opp(p.id).id;
    const i = y * 10 + x;
    if (this.shots[tid][i]) return;
    const hit = this.fleet[tid].some((s) => cellsOf(s).some((c) => c.x === x && c.y === y));
    this.shots[tid][i] = hit ? 2 : 1;
    let res = hit ? 'touché' : 'à l’eau';
    let again = hit;
    if (hit) {
      const ship = this.fleet[tid].findIndex((s) => cellsOf(s).some((c) => c.x === x && c.y === y));
      const cs = cellsOf(this.fleet[tid][ship]);
      if (cs.every((c) => this.shots[tid][c.y * 10 + c.x] === 2)) {
        res = `coulé : ${NAMES[ship]} !`;
        this.sfx('boom');
      } else this.sfx('hit');
    } else this.sfx('tick');
    this.log = `${p.name} tire en ${'ABCDEFGHIJ'[x]}${y + 1} : ${res}`;
    this.lastShot = { by: p.id, x, y, hit };
    if (this.fleet[tid].every((s) => cellsOf(s).every((c) => this.shots[tid][c.y * 10 + c.x] === 2))) return this.end(p);
    if (!again) this.turn = 1 - this.turn;
    this.armTurn();
  }

  end(winner) {
    this.cancel(this.timer);
    this.phase = 'over';
    this.winner = winner.id;
    this.sfx('win');
    const rows = this.players.map((p) => ({ id: p.id, score: p.id === winner.id ? 100 : 100 - this.fleet[p.id].filter((s) => cellsOf(s).every((c) => this.shots[p.id][c.y * 10 + c.x] === 2)).length * 0, note: p.id === winner.id ? 'flotte adverse coulée' : `${5 - this.fleet[this.opp(p.id).id].filter((s) => cellsOf(s).every((c) => this.shots[this.opp(p.id).id][c.y * 10 + c.x] === 2)).length} navires adverses restants` }));
    rows.find((r) => r.id !== winner.id).score = 0;
    this.upd();
    this.after(4500, () => this.finish(rows, { title: `${winner.name} gagne la bataille !` }));
  }

  boardPublic(id) {
    const sunk = this.phase === 'place' ? new Set() : this.sunkCells(id);
    const ships = this.phase === 'over' ? this.fleet[id].map((s) => cellsOf(s)) : this.phase === 'battle' ? this.fleet[id].map((s) => cellsOf(s)).filter((cs) => cs.every((c) => sunk.has(c.y * 10 + c.x))) : [];
    return { shots: this.shots[id], ships };
  }

  tvView() {
    return {
      phase: this.phase,
      ready: this.ready,
      turn: this.cur?.id,
      boards: Object.fromEntries(this.ids.map((id) => [id, this.phase === 'place' ? { shots: Array(100).fill(0), ships: [] } : this.boardPublic(id)])),
      log: this.log,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
      order: this.ids,
      last: this.lastShot,
    };
  }

  phoneView(p) {
    const oid = this.opp(p.id).id;
    return {
      phase: this.phase,
      ready: this.ready[p.id] ?? false,
      oppReady: this.ready[oid] ?? false,
      mine: this.phase === 'battle' && this.cur.id === p.id,
      turn: this.cur?.id,
      fleet: this.fleet[p.id] ? this.fleet[p.id] : null,
      incoming: this.shots[p.id],
      enemy: this.phase === 'place' ? { shots: Array(100).fill(0), ships: [] } : this.boardPublic(oid),
      log: this.log,
      t0: this.t0,
      deadline: this.deadline,
      winner: this.winner,
      oid,
      lens: LENS,
      names: NAMES,
    };
  }
}

export { shuffle };
