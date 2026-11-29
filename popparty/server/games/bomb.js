import { Game } from '../game.js';
import { rnd, rndRange, pick } from '../util.js';

const MIN_HOLD = 550;

export default class Bomb extends Game {
  static meta = {
    id: 'bomb',
    name: 'La Patate Chaude',
    emoji: '💣',
    tagline: 'Refile la bombe avant qu’elle n’explose !',
    desc: 'Une bombe à retardement passe de main en main. Choisis vite à qui la refiler : le bip s’accélère sur la TV… et celui qui l’a quand elle explose est éliminé. Le dernier survivant gagne !',
    rules: [
      'Quand tu as la bombe, ton téléphone vibre : touche le nom d’un joueur pour la lui envoyer.',
      'Le bip de la TV s’accélère à l’approche de l’explosion — mais personne ne sait quand !',
      'Celui qui tient la bombe quand elle explose est éliminé. Dernier survivant = vainqueur.',
    ],
    min: 3,
    max: 12,
    color: '#e63946',
    duration: '4 min',
    bots: true,
  };

  start() {
    this.alive = this.ids.slice();
    this.out = [];
    this.round = 0;
    this.nextRound();
  }

  nextRound() {
    this.round++;
    if (this.alive.length <= 1) return this.end();
    this.holder = pick(this.alive);
    this.prevHolder = null;
    this.passes = 0;
    const base = rndRange(8000, 20000);
    this.fuse = Date.now() + 2500 + base; // 2,5 s de préparation
    this.started = Date.now() + 2500;
    this.total = base;
    this.got = Date.now();
    this.phase = 'play';
    this.exploded = null;
    this.after(2500, () => {
      this.sfx('start');
      this.heat = this.every(250, () => this.tickHeat());
      this.watch = this.after(this.fuse - Date.now(), () => this.explode());
      this.botHold();
    });
    this.upd();
  }

  tickHeat() {
    const left = this.fuse - Date.now();
    const f = Math.max(0, Math.min(1, 1 - left / this.total));
    // On évite de trahir l'instant exact : un peu de bruit sur la valeur.
    this.emitTv('heat', Math.max(0, Math.min(1, f + rndRange(-0.04, 0.04))));
    const h = this.player(this.holder);
    if (h?.connected) this.emitPlayer(h, 'vibrate', f > 0.7 ? [60, 40, 60] : 40);
  }

  onAct(p, msg) {
    if (this.phase !== 'play' || p.id !== this.holder || msg.a !== 'pass') return;
    if (Date.now() - this.got < MIN_HOLD || Date.now() < this.started) return;
    const t = msg.id;
    if (t === p.id || !this.alive.includes(t)) return;
    this.prevHolder = p.id;
    this.holder = t;
    this.got = Date.now();
    this.passes++;
    this.sfx('whoosh');
    this.emitTv('pass', { from: p.id, to: t });
    this.upd();
    this.botHold();
  }

  /** Si la patate est chez un robot, il la refile au bout de 1 à 3 s (jamais à celui qui vient de la lui passer si possible). */
  botHold() {
    const h = this.player(this.holder);
    if (!h?.bot) return;
    this.cancelBots();
    this.botThink(() => {
      if (this.phase !== 'play' || this.holder !== h.id) return;
      const opts = this.alive.filter((x) => x !== h.id);
      const fresh = opts.filter((x) => x !== this.prevHolder);
      const pool = fresh.length ? fresh : opts;
      this.onAct(h, { a: 'pass', id: pool[Math.floor(Math.random() * pool.length)] });
    }, MIN_HOLD + 500, 3000);
  }

  explode() {
    if (this.phase !== 'play') return;
    this.cancel(this.heat);
    this.cancelBots();
    const id = this.holder;
    this.alive = this.alive.filter((x) => x !== id);
    this.out.push(id);
    this.exploded = id;
    this.phase = 'boom';
    this.sfx('boom');
    this.upd();
    this.after(4500, () => this.nextRound());
  }

  end() {
    const winner = this.alive[0];
    const order = [winner, ...[...this.out].reverse()];
    const rows = order.map((id, i) => ({ id, score: this.players.length - i, note: i === 0 ? 'dernier survivant' : '' }));
    this.finish(rows, { title: 'La Patate Chaude — résultats', strict: true });
  }

  tvView() {
    return {
      phase: this.phase,
      round: this.round,
      holder: this.holder,
      alive: this.alive,
      out: this.out,
      exploded: this.exploded,
      order: this.ids,
      prep: this.started,
      passes: this.passes,
    };
  }

  phoneView(p) {
    const alive = this.alive.includes(p.id);
    return {
      phase: this.phase,
      round: this.round,
      holder: this.holder,
      isHolder: this.holder === p.id && this.phase === 'play',
      alive,
      targets: this.alive.filter((x) => x !== p.id),
      exploded: this.exploded,
      prep: this.started,
      left: this.alive.length,
    };
  }
}
