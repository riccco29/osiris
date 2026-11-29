import { Game } from '../game.js';
import { shuffle, rnd, pick } from '../util.js';

const ROLES = {
  loup: { name: 'Loup-garou', emoji: '🐺', team: 'loups', desc: 'Chaque nuit, avec les autres loups, tu dévores un villageois. Le jour, fais semblant d’être innocent !' },
  villageois: { name: 'Villageois', emoji: '👨‍🌾', team: 'village', desc: 'Tu n’as aucun pouvoir. Débusque les loups pendant le jour et vote pour les éliminer.' },
  voyante: { name: 'Voyante', emoji: '🔮', team: 'village', desc: 'Chaque nuit, tu peux découvrir si un joueur est un loup-garou. Utilise ce savoir avec prudence.' },
  sorciere: { name: 'Sorcière', emoji: '🧙‍♀️', team: 'village', desc: 'Tu as une potion de vie (sauver la victime des loups) et une potion de mort (éliminer quelqu’un). Une seule fois chacune.' },
  chasseur: { name: 'Chasseur', emoji: '🏹', team: 'village', desc: 'Si tu meurs, tu emportes immédiatement un joueur de ton choix avec toi.' },
};

const T = { roles: 11000, voyante: 11000, loups: 20000, sorciere: 15000, dawn: 7000, hunter: 15000, vote: 35000, lynch: 7500, end: 0 };

function distribution(n) {
  const wolves = n <= 6 ? 1 : n <= 9 ? 2 : 3;
  const list = Array(wolves).fill('loup');
  list.push('voyante');
  if (n >= 5) list.push('sorciere');
  if (n >= 6) list.push('chasseur');
  while (list.length < n) list.push('villageois');
  return list;
}

export default class Wolf extends Game {
  static meta = {
    id: 'wolf',
    name: 'Loup-Garou',
    emoji: '🐺',
    tagline: 'Le village dort… les loups se réveillent.',
    desc: 'Jeu de déduction sociale : chacun reçoit un rôle secret sur son téléphone. La nuit, les loups dévorent un villageois ; le jour, tout le monde débat et vote pour éliminer un suspect. Le village survivra-t-il ?',
    rules: [
      'Chacun reçoit un rôle secret sur son téléphone : Loup, Voyante, Sorcière, Chasseur ou Villageois.',
      'La nuit, les loups choisissent une victime, la voyante enquête, la sorcière agit.',
      'Le jour, discutez à voix haute puis votez pour éliminer un suspect. Les villageois gagnent s’il n’y a plus de loups.',
    ],
    min: 4,
    max: 12,
    color: '#8d6fd1',
    duration: '15 min',
    bots: true,
  };

  start() {
    const roles = shuffle(distribution(this.players.length));
    this.role = Object.fromEntries(this.players.map((p, i) => [p.id, roles[i]]));
    this.alive = new Set(this.ids);
    this.night = 0;
    this.potions = { heal: true, poison: true };
    this.log = []; // morts annoncées
    this.skip = new Set();
    this.votes = {};
    this.comp = Object.entries(roles.reduce((a, r) => ((a[r] = (a[r] ?? 0) + 1), a), {})).map(([r, n]) => ({ r, n }));
    this.setPhase('roles', T.roles, () => this.startNight());
    this.sfx('moon');
  }

  setPhase(phase, ms, next) {
    this.cancel(this.timer);
    this.phase = phase;
    this.t0 = Date.now();
    this.deadline = this.t0 + ms;
    if (next) this.timer = this.after(ms, next);
    this.upd();
    this.botPhase();
  }

  /** Planifie les actions des robots selon la phase (nuit : voyante / loups / sorcière, jour : débat puis vote, chasseur). */
  botPhase() {
    this.cancelBots();
    const aliveBots = this.aliveList().filter((p) => p.bot);
    const others = (p) => this.aliveList().filter((x) => x.id !== p.id);
    this.know ??= {};
    if (this.phase === 'night') {
      if (this.sub === 'voyante') {
        const p = this.withRole('voyante');
        if (p?.bot && this.alive.has(p.id)) {
          this.botThink(() => {
            const cand = others(p).filter((x) => this.know[x.id] === undefined);
            const t = pick(cand.length ? cand : others(p));
            if (!t) return;
            this.onAct(p, { a: 'see', id: t.id });
            this.know[t.id] = this.role[t.id] === 'loup';
          }, 2500, 8000);
        }
      } else if (this.sub === 'loups') {
        for (const w of aliveBots.filter((x) => this.role[x.id] === 'loup')) {
          this.botThink(() => {
            const t = pick(this.aliveList().filter((x) => this.role[x.id] !== 'loup'));
            if (t) this.onAct(w, { a: 'wolf', id: t.id });
          }, 3000, 12000);
        }
      } else if (this.sub === 'sorciere') {
        const p = this.withRole('sorciere');
        if (p?.bot && this.alive.has(p.id)) {
          this.botThink(() => {
            if (this.potions.heal && this.n.victim && Math.random() < 0.65) return this.onAct(p, { a: 'heal' });
            const wolf = others(p).find((x) => this.know[x.id] === true);
            if (this.potions.poison && (wolf || Math.random() < 0.12)) return this.onAct(p, { a: 'poison', id: (wolf ?? pick(others(p))).id });
            this.onAct(p, { a: 'pass' });
          }, 3500, 10000);
        }
      }
    } else if (this.phase === 'hunter') {
      const h = this.player(this.hunter);
      if (h?.bot) this.botThink(() => this.shoot((this.aliveList().find((x) => this.know[x.id] === true) ?? pick(this.aliveList())).id), 3000, 8000);
    } else if (this.phase === 'discuss') {
      for (const p of aliveBots) this.botThink(() => this.onAct(p, { a: 'skip' }), 20000, 42000);
    } else if (this.phase === 'vote') {
      for (const p of aliveBots) {
        this.botThink(() => {
          const o = others(p);
          const knownWolf = this.role[p.id] === 'voyante' ? o.find((x) => this.know[x.id] === true) : null;
          const pool = this.role[p.id] === 'loup' ? o.filter((x) => this.role[x.id] !== 'loup') : o;
          const t = knownWolf ?? pick(pool.length ? pool : o);
          if (t) this.onAct(p, { a: 'vote', id: t.id });
        }, 3500, 16000);
      }
    }
  }

  wolves() {
    return this.players.filter((p) => this.role[p.id] === 'loup');
  }
  aliveList() {
    return this.players.filter((p) => this.alive.has(p.id));
  }
  withRole(r) {
    return this.players.find((p) => this.role[p.id] === r);
  }

  // ----------------------------------------------------------------- nuit
  startNight() {
    this.night++;
    this.n = { wolfVotes: {}, victim: null, healed: false, poisoned: null, seen: null, acted: false };
    this.deaths = [];
    this.sfx('moon');
    this.sub = 'voyante';
    this.setPhase('night', T.voyante, () => this.subLoups());
  }
  subLoups() {
    this.sub = 'loups';
    this.setPhase('night', T.loups, () => this.endWolves());
    this.sfx('moon');
  }
  endWolves() {
    // Décision des loups : le plus voté, au hasard en cas d'égalité ou d'absence de vote.
    const tally = {};
    for (const [wid, tid] of Object.entries(this.n.wolfVotes)) {
      if (this.alive.has(wid) && this.alive.has(tid)) tally[tid] = (tally[tid] ?? 0) + 1;
    }
    let best = [];
    let top = 0;
    for (const [id, c] of Object.entries(tally)) {
      if (c > top) { top = c; best = [id]; } else if (c === top) best.push(id);
    }
    if (!best.length) best = this.aliveList().filter((p) => this.role[p.id] !== 'loup').map((p) => p.id);
    this.n.victim = best.length ? pick(best) : null;
    this.sub = 'sorciere';
    this.setPhase('night', T.sorciere, () => this.dawn());
  }

  // ----------------------------------------------------------------- aube
  kill(id, cause) {
    if (!this.alive.has(id)) return;
    this.alive.delete(id);
    this.deaths.push({ id, cause, role: this.role[id] });
    this.log.push({ id, cause, role: this.role[id], night: this.night });
  }

  dawn() {
    const { victim, healed, poisoned } = this.n;
    if (victim && !healed) this.kill(victim, 'loups');
    if (poisoned) this.kill(poisoned, 'poison');
    this.sfx(this.deaths.length ? 'bad' : 'sun');
    this.setPhase('dawn', T.dawn, () => this.afterDeaths(() => this.startDay()));
  }

  /** Gère un éventuel tir du chasseur puis vérifie la victoire. */
  afterDeaths(cont) {
    const hunter = this.deaths.find((d) => d.role === 'chasseur' && !d.shot);
    if (hunter) {
      hunter.shot = true;
      this.hunter = hunter.id;
      this.hunterCont = cont;
      this.setPhase('hunter', T.hunter, () => this.shoot(pick(this.aliveList().map((p) => p.id))));
      return;
    }
    if (this.checkEnd()) return;
    cont();
  }

  shoot(targetId) {
    if (this.phase !== 'hunter' || !this.alive.has(targetId)) return;
    this.kill(targetId, 'chasseur');
    this.cancel(this.timer);
    this.sfx('boom');
    const cont = this.hunterCont;
    this.hunter = null;
    this.setPhase('dawn', 5500, () => this.afterDeaths(cont));
  }

  checkEnd() {
    const alive = this.aliveList();
    const w = alive.filter((p) => this.role[p.id] === 'loup').length;
    const v = alive.length - w;
    let winner = null;
    if (w === 0) winner = 'village';
    else if (w >= v) winner = 'loups';
    if (!winner) return false;
    this.winner = winner;
    this.setPhase('end', 12000, () => this.conclude());
    this.sfx('win');
    return true;
  }

  conclude() {
    const win = (p) => ROLES[this.role[p.id]].team === (this.winner === 'village' ? 'village' : 'loups');
    const rows = this.players.map((p) => ({ id: p.id, score: (win(p) ? 100 : 0) + (this.alive.has(p.id) ? 20 : 0), note: `${ROLES[this.role[p.id]].emoji} ${ROLES[this.role[p.id]].name}` }));
    rows.sort((a, b) => b.score - a.score);
    this.finish(rows, { title: this.winner === 'village' ? 'Le village a gagné ! 🏡' : 'Les loups-garous ont gagné ! 🐺', strict: false });
  }

  // ------------------------------------------------------------------ jour
  startDay() {
    this.skip = new Set();
    this.votes = {};
    const ms = Math.min(150000, Math.max(60000, this.aliveList().length * 22000));
    this.setPhase('discuss', ms, () => this.startVote());
    this.sfx('sun');
  }

  startVote() {
    this.votes = {};
    this.setPhase('vote', T.vote, () => this.tally());
  }

  tally() {
    this.cancel(this.timer);
    const c = {};
    for (const [vid, tid] of Object.entries(this.votes)) if (tid && this.alive.has(vid) && this.alive.has(tid)) c[tid] = (c[tid] ?? 0) + 1;
    let best = [];
    let top = 0;
    for (const [id, n] of Object.entries(c)) {
      if (n > top) { top = n; best = [id]; } else if (n === top) best.push(id);
    }
    this.counts = c;
    this.deaths = [];
    this.lynched = best.length === 1 ? best[0] : null;
    if (this.lynched) this.kill(this.lynched, 'vote');
    this.sfx(this.lynched ? 'boom' : 'tick');
    this.setPhase('lynch', T.lynch, () => this.afterDeaths(() => this.startNight()));
  }

  // --------------------------------------------------------------- actions
  onAct(p, msg) {
    const me = this.role[p.id];
    const alive = this.alive.has(p.id);
    if (!alive && this.phase !== 'hunter') return;

    if (this.phase === 'night') {
      if (this.sub === 'voyante' && me === 'voyante' && msg.a === 'see' && !this.n.seen && this.alive.has(msg.id) && msg.id !== p.id) {
        this.n.seen = { id: msg.id, wolf: this.role[msg.id] === 'loup' };
        this.upd();
      } else if (this.sub === 'loups' && me === 'loup' && msg.a === 'wolf') {
        const t = msg.id;
        if (this.alive.has(t) && this.role[t] !== 'loup') {
          this.n.wolfVotes[p.id] = t;
          this.upd();
        }
      } else if (this.sub === 'sorciere' && me === 'sorciere' && !this.n.acted) {
        if (msg.a === 'heal' && this.potions.heal && this.n.victim) {
          this.potions.heal = false;
          this.n.healed = true;
          this.n.acted = true;
        } else if (msg.a === 'poison' && this.potions.poison && this.alive.has(msg.id) && msg.id !== p.id) {
          this.potions.poison = false;
          this.n.poisoned = msg.id;
          this.n.acted = true;
        } else if (msg.a === 'pass') this.n.acted = true;
        this.upd();
      }
    } else if (this.phase === 'discuss' && msg.a === 'skip') {
      if (this.skip.has(p.id)) this.skip.delete(p.id);
      else this.skip.add(p.id);
      const need = Math.floor(this.aliveList().filter((x) => x.connected).length / 2) + 1;
      if (this.skip.size >= need) this.startVote();
      else this.upd();
    } else if (this.phase === 'vote' && msg.a === 'vote') {
      this.votes[p.id] = msg.id && this.alive.has(msg.id) && msg.id !== p.id ? msg.id : '';
      const al = this.aliveList().filter((x) => x.connected);
      if (al.every((x) => this.votes[x.id] !== undefined)) this.tally();
      else this.upd();
    } else if (this.phase === 'hunter' && p.id === this.hunter && msg.a === 'shoot') {
      this.shoot(msg.id);
    }
  }

  // ----------------------------------------------------------------- vues
  publicPlayers() {
    return this.players.map((p) => {
      const dead = !this.alive.has(p.id);
      const l = this.log.find((x) => x.id === p.id);
      return { id: p.id, dead, role: dead ? this.role[p.id] : null, cause: l?.cause ?? null };
    });
  }

  tvView() {
    const v = { phase: this.phase, sub: this.sub, night: this.night, t0: this.t0, deadline: this.deadline, players: this.publicPlayers(), comp: this.comp };
    if (this.phase === 'dawn' || this.phase === 'lynch') {
      v.deaths = this.deaths.map((d) => ({ id: d.id, cause: d.cause, role: d.role }));
      v.counts = this.counts;
      v.lynched = this.lynched;
      v.noLynch = this.phase === 'lynch' && !this.lynched;
      v.hunterShot = this.deaths.some((d) => d.cause === 'chasseur');
    }
    if (this.phase === 'hunter') v.hunter = this.hunter;
    if (this.phase === 'discuss') {
      v.skip = this.skip.size;
      v.need = Math.floor(this.aliveList().filter((x) => x.connected).length / 2) + 1;
    }
    if (this.phase === 'vote') v.voted = Object.keys(this.votes);
    if (this.phase === 'lynch') v.votes = this.votes;
    if (this.phase === 'end') {
      v.winner = this.winner;
      v.roles = Object.fromEntries(this.ids.map((id) => [id, this.role[id]]));
    }
    return v;
  }

  phoneView(p) {
    const me = this.role[p.id];
    const alive = this.alive.has(p.id);
    const v = { phase: this.phase, sub: this.sub, night: this.night, t0: this.t0, deadline: this.deadline, role: me, alive, players: this.publicPlayers() };
    if (me === 'loup') v.mates = this.wolves().map((w) => w.id);
    if (!alive || this.phase === 'end') v.roles = Object.fromEntries(this.ids.map((id) => [id, this.role[id]]));
    if (this.phase === 'dawn' || this.phase === 'lynch') {
      v.deaths = this.deaths.map((d) => ({ id: d.id, cause: d.cause, role: d.role }));
      v.noLynch = this.phase === 'lynch' && !this.lynched;
    }
    if (this.phase === 'night' && alive) {
      if (this.sub === 'voyante' && me === 'voyante') v.seen = this.n.seen;
      if (this.sub === 'loups' && me === 'loup') v.wolfVotes = this.n.wolfVotes;
      if (this.sub === 'sorciere' && me === 'sorciere') {
        v.victim = this.n.victim;
        v.potions = this.potions;
        v.acted = this.n.acted;
        v.healed = this.n.healed;
        v.poisoned = this.n.poisoned;
      }
    }
    if (this.phase === 'discuss') v.skipped = this.skip.has(p.id);
    if (this.phase === 'vote') v.mine = this.votes[p.id];
    if (this.phase === 'hunter') v.isHunter = p.id === this.hunter;
    if (this.phase === 'end') v.winner = this.winner;
    return v;
  }
}

export { ROLES };
