import { Game } from '../game.js';
import { rnd, shuffle } from '../util.js';

const MAX_LEN = 25;

export default class Simon extends Game {
  static meta = {
    id: 'simon',
    name: 'Mémoire Lumineuse',
    emoji: '🎹',
    tagline: 'Le Simon en relais : répète… puis rallonge la suite.',
    desc: 'La TV joue une suite de couleurs et de sons. À ton tour, répète-la dans l’ordre sans te tromper, puis ajoute une nouvelle couleur de ton choix pour piéger le suivant ! Une erreur et tu es éliminé.',
    rules: [
      'La TV joue une suite de lumières et de notes. Observe et écoute bien.',
      'À ton tour, répète toute la suite dans l’ordre, puis ajoute une couleur de ton choix.',
      'Une erreur (ou trop de temps) et tu es éliminé. Le dernier joueur en lice gagne !',
    ],
    min: 2,
    max: 12,
    color: '#b388ff',
    duration: '5 min',
    bots: true,
  };

  start() {
    this.alive = shuffle(this.ids);
    this.out = [];
    this.seq = [rnd(4)];
    this.best = Object.fromEntries(this.ids.map((id) => [id, 0]));
    this.cur = 0;
    this.pos = 0;
    this.phase = 'intro';
    this.t0 = Date.now();
    this.deadline = this.t0 + 3500;
    this.sfx('start');
    this.after(3500, () => this.show());
    this.upd();
  }

  get current() {
    return this.alive[this.cur % this.alive.length];
  }

  show() {
    this.cancel(this.timer);
    this.phase = 'show';
    this.pos = 0;
    this.t0 = Date.now();
    this.deadline = this.t0 + 1;
    const step = Math.max(300, 700 - this.seq.length * 18);
    this.seq.forEach((k, i) => {
      this.after(700 + i * step, () => this.emitAll('flash', { k, press: false }));
    });
    this.after(700 + this.seq.length * step + 300, () => this.input());
    this.upd();
  }

  input() {
    this.phase = 'input';
    this.pos = 0;
    this.armInput();
    this.sfx('tick');
    this.upd();
  }

  armInput() {
    this.cancel(this.timer);
    this.t0 = Date.now();
    this.deadline = this.t0 + 7000 + Math.min(this.seq.length, 10) * 400;
    this.timer = this.after(this.deadline - this.t0, () => this.fail());
    const cp = this.player(this.current);
    if (cp?.bot) {
      this.cancelBots();
      // le robot se trompe de plus en plus quand la suite s'allonge
      this.botThink(() => {
        const right = this.seq[this.pos];
        const err = Math.random() < Math.max(0, (this.seq.length - 5) * this.byLevel(0.09, 0.05, 0.02));
        this.onAct(cp, { a: 'pad', k: err ? (right + 1 + rnd(3)) % 4 : right });
      }, 450, 900);
    }
    this.upd();
  }

  onAct(p, msg) {
    if (p.id !== this.current || msg.a !== 'pad') return;
    const k = Number(msg.k);
    if (!Number.isInteger(k) || k < 0 || k > 3) return;
    if (this.phase === 'input') {
      this.emitAll('flash', { k, press: true });
      if (k !== this.seq[this.pos]) return this.fail();
      this.pos++;
      this.best[p.id] = Math.max(this.best[p.id], this.pos);
      if (this.pos >= this.seq.length) {
        // suite répétée : au joueur d'ajouter une couleur
        this.phase = 'add';
        this.cancel(this.timer);
        this.t0 = Date.now();
        this.deadline = this.t0 + 9000;
        this.timer = this.after(9000, () => this.add(rnd(4)));
        if (p.bot) this.botThink(() => this.onAct(p, { a: 'pad', k: rnd(4) }), 700, 1600);
        this.sfx('ok');
        this.upd();
      } else this.armInput();
    } else if (this.phase === 'add') {
      this.emitAll('flash', { k, press: true });
      this.add(k);
    }
  }

  add(k) {
    if (this.phase !== 'add') return;
    this.cancel(this.timer);
    this.failed = null;
    this.seq.push(k);
    if (this.seq.length > MAX_LEN) return this.end();
    this.cur = (this.cur + 1) % this.alive.length;
    this.after(900, () => this.show());
    this.phase = 'pause';
    this.upd();
  }

  fail() {
    if (this.phase !== 'input') return;
    this.cancel(this.timer);
    const id = this.current;
    this.out.push(id);
    this.alive = this.alive.filter((x) => x !== id);
    this.failed = id;
    this.sfx('buzz');
    this.emitAll('wrong', {});
    if (this.alive.length <= 1) return this.end();
    // le suivant joue à la même place dans le cycle
    this.cur = this.cur % this.alive.length;
    this.phase = 'pause';
    this.upd();
    this.after(2200, () => this.show());
  }

  end() {
    const winner = this.alive[0];
    const order = [winner, ...[...this.out].reverse()];
    const rows = order.map((id, i) => ({ id, score: this.best[id], note: i === 0 ? 'dernier en lice' : 'suite max' }));
    this.phase = 'over';
    this.upd();
    this.after(1500, () => this.finish(rows, { title: 'Mémoire Lumineuse — résultats', strict: true }));
  }

  tvView() {
    return { phase: this.phase, len: this.seq.length, current: this.current, alive: this.alive, out: this.out, order: this.ids, pos: this.pos, t0: this.t0, deadline: this.deadline, failed: this.failed };
  }

  phoneView(p) {
    return { phase: this.phase, len: this.seq.length, current: this.current, mine: this.current === p.id, alive: this.alive.includes(p.id), pos: this.pos, t0: this.t0, deadline: this.deadline };
  }
}
