import { Duel, U, best, rnd, shuffle, pick } from './_duel.js';

// =====================================================================================================================
// PIERRE · FEUILLE · CISEAUX · LÉZARD · SPOCK
// =====================================================================================================================
const RP = [
  { k: 'rock', e: '✊', n: 'Pierre' },
  { k: 'paper', e: '🖐️', n: 'Feuille' },
  { k: 'scissors', e: '✌️', n: 'Ciseaux' },
  { k: 'lizard', e: '🦎', n: 'Lézard' },
  { k: 'spock', e: '🖖', n: 'Spock' },
];
const RPK = Object.fromEntries(RP.map((x, i) => [x.k, i]));
const BEATS = { rock: ['scissors', 'lizard'], paper: ['rock', 'spock'], scissors: ['paper', 'lizard'], lizard: ['spock', 'paper'], spock: ['scissors', 'rock'] };
const VERB = {
  'scissors>paper': 'Les ciseaux coupent la feuille',
  'paper>rock': 'La feuille enveloppe la pierre',
  'rock>lizard': 'La pierre écrase le lézard',
  'lizard>spock': 'Le lézard empoisonne Spock',
  'spock>scissors': 'Spock casse les ciseaux',
  'scissors>lizard': 'Les ciseaux décapitent le lézard',
  'lizard>paper': 'Le lézard mange la feuille',
  'paper>spock': 'La feuille désavoue Spock',
  'spock>rock': 'Spock vaporise la pierre',
  'rock>scissors': 'La pierre écrase les ciseaux',
};
const RP_WIN = 3;

export class Rpsls extends Duel {
  static meta = {
    id: 'rpsls',
    name: 'Pierre-Feuille-Spock',
    emoji: '🖖',
    tagline: 'Le duel de The Big Bang Theory, à 5 symboles !',
    desc: 'Plus de nuls, plus de surprises : la version à 5 symboles de Pierre-Feuille-Ciseaux. Chacun choisit en secret, puis on révèle ! Le premier à 3 manches gagne. Observe les habitudes de ton adversaire…',
    rules: [
      'Choisis en secret un des 5 symboles : ✊ Pierre, 🖐️ Feuille, ✌️ Ciseaux, 🦎 Lézard, 🖖 Spock.',
      'Ciseaux coupent Feuille · Feuille enveloppe Pierre · Pierre écrase Lézard · Lézard empoisonne Spock · Spock casse Ciseaux · Ciseaux décapitent Lézard · Lézard mange Feuille · Feuille désavoue Spock · Spock vaporise Pierre · Pierre écrase Ciseaux.',
      'Le premier à gagner 3 manches remporte le duel.',
    ],
    min: 2,
    max: 2,
    color: '#7b6cf6',
    duration: '3 min',
    tags: ['reflexion', 'cartes', 'duo'],
    bots: true,
  };

  afterSetup() {
    this.turn = -1;
    this.pts = [0, 0];
    this.hist = [[], []];
    this.round = 0;
    this.newRound();
  }

  newRound() {
    this.step = 'pick';
    this.pickd = [null, null];
    this.line = '';
    this.round++;
    this.arm(12000, () => this.fill());
    for (let s = 0; s < 2; s++) {
      if (this.pl(s)?.bot) this.botThink(() => this.step === 'pick' && this.pickd[s] == null && this.choose(s, this.botPick(s)), 900, 4500);
    }
    this.upd();
  }

  botPick(s) {
    const lvl = this.botLevel;
    const o = this.hist[1 - s];
    if (lvl === 2 && o.length >= 2) {
      // le plus fréquent de l'adversaire : on joue ce qui le bat (avec un peu d'aléatoire)
      const freq = {};
      for (const k of o) freq[k] = (freq[k] ?? 0) + 1;
      const top = Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
      if (Math.random() < 0.7) {
        const counter = Object.keys(BEATS).filter((k) => BEATS[k].includes(top));
        return RPK[pick(counter)];
      }
    }
    if (lvl === 1 && this.hist[s].length) {
      const last = this.hist[s].at(-1);
      return pick(RP.map((x, i) => i).filter((i) => RP[i].k !== last));
    }
    return rnd(5);
  }

  fill() {
    for (let s = 0; s < 2; s++) if (this.pickd[s] == null) this.choose(s, rnd(5), true);
  }

  choose(s, i, auto = false) {
    if (this.step !== 'pick' || this.pickd[s] != null || !Number.isInteger(i) || i < 0 || i > 4) return;
    this.pickd[s] = i;
    this.sfxTo(this.pl(s), auto ? 'wrong' : 'click');
    if (this.pickd.every((v) => v != null)) this.reveal();
    else this.upd();
  }

  input(s, msg) {
    if (msg.a === 'btn') this.choose(s, RPK[msg.k]);
  }

  reveal() {
    this.cancel(this.timer);
    this.cancelBots();
    this.step = 'reveal';
    const [a, b] = this.pickd.map((i) => RP[i].k);
    this.hist[0].push(a);
    this.hist[1].push(b);
    let w = -1;
    if (a !== b) w = BEATS[a].includes(b) ? 0 : 1;
    this.sfxAll(w < 0 ? 'wrong' : 'tada');
    this.last = w;
    if (w < 0) this.line = 'Égalité ! On rejoue.';
    else {
      this.pts[w]++;
      const [x, y] = w === 0 ? [a, b] : [b, a];
      this.line = `${VERB[`${x}>${y}`]} — ${this.name(w)} marque !`;
    }
    if (this.pts.some((p) => p >= RP_WIN)) {
      const win = this.pts[0] >= RP_WIN ? 0 : 1;
      return this.conclude(win, `${this.name(win)} remporte le duel ${this.pts[win]} – ${this.pts[1 - win]} !`, [...this.pts], 'manches');
    }
    this.t0 = Date.now();
    this.deadline = this.dl(3600);
    this.timer = this.after(3600, () => this.newRound());
    this.upd();
  }

  ui(role, side) {
    const over = this.phase === 'over';
    const rev = this.step === 'reveal' || over;
    const out = [...this.head(role, side, { scores: this.pts, status: over ? null : rev ? this.line : role === 'phone' ? (this.pickd[side] != null ? '✔ Choix verrouillé…' : `Manche ${this.round} : choisis !`) : `Manche ${this.round} : choisissez !` })];
    out.push(
      U.items(
        [0, 1].map((s) => ({ e: rev ? RP[this.pickd[s]].e : this.pickd[s] != null ? '✅' : '❔', sub: this.name(s), on: rev && this.last === s })),
        { size: 'big' },
      ),
    );
    if (over) out.push(U.text(this.line, { size: 'sm' }));
    if (role === 'phone' && this.step === 'pick') {
      out.push(U.buttons(RP.map((x, i) => ({ k: x.k, e: x.e, t: x.n, sel: this.pickd[side] === i, off: this.pickd[side] != null, c: '#7b6cf6' })), { cols: 3 }));
    }
    return out;
  }
}

// =====================================================================================================================
// COCHON (Pig)
// =====================================================================================================================
const PIG_TARGET = 50;

export class Pig extends Duel {
  static meta = {
    id: 'pig',
    name: 'Cochon',
    emoji: '🐷',
    tagline: 'Lance le dé… mais sais t’arrêter à temps !',
    desc: 'Le jeu de dés du « juste un dernier ». À ton tour, lance le dé autant de fois que tu l’oses en cumulant les points… mais si tu fais 1, tu perds tout ton tour ! Garde tes points avant qu’il soit trop tard. Premier à 50 !',
    rules: [
      'Lance le dé : le résultat s’ajoute aux points de ton tour.',
      'Si tu fais 1, tu perds les points du tour et c’est à l’autre.',
      'Tu peux « Garder » à tout moment pour mettre les points du tour à l’abri. Premier à 50 points gagne.',
    ],
    min: 2,
    max: 2,
    color: '#f48fb1',
    duration: '3 min',
    tags: ['des', 'reflexion', 'duo'],
    bots: true,
  };
  turnMs = 20000;

  setup() {
    this.score = [0, 0];
    this.tp = 0;
    this.die = 0;
    this.bust = false;
    this.turn = 0;
  }

  roll(s) {
    if (!this.mine(s)) return;
    const d = rnd(6) + 1;
    this.die = d;
    this.sfxAll('dice');
    if (d === 1) {
      this.say(this.tp ? `${this.name(s)} fait 1 et perd ${this.tp} point${this.tp > 1 ? 's' : ''} !` : `${this.name(s)} fait 1 : tour perdu !`);
      this.tp = 0;
      this.bust = true;
      this.sfxAll('wrong');
      this.next();
      return;
    }
    this.bust = false;
    this.tp += d;
    if (this.score[s] + this.tp >= PIG_TARGET) return this.hold(s);
    this.armTurn();
  }

  hold(s) {
    if (!this.mine(s) || this.tp <= 0) return;
    this.score[s] += this.tp;
    this.say(`${this.name(s)} garde ${this.tp} points.`);
    this.tp = 0;
    this.sfxAll('coin');
    if (this.score[s] >= PIG_TARGET) return this.conclude(s, `${this.name(s)} atteint ${this.score[s]} points !`, [...this.score], 'pts');
    this.next();
  }

  input(s, msg) {
    if (msg.a !== 'btn') return;
    if (msg.k === 'roll') this.roll(s);
    else if (msg.k === 'hold') this.hold(s);
  }

  bot(s) {
    if (!this.mine(s)) return;
    const lvl = this.botLevel;
    const o = this.score[1 - s];
    let limit = this.byLevel(13, 20, 20);
    if (lvl === 2) {
      if (o >= 40) limit = 32;
      else if (this.score[s] >= o + 15) limit = 15;
      if (this.score[s] + this.tp >= PIG_TARGET - 0) limit = 0;
    }
    if (this.tp >= limit && this.tp > 0) this.hold(s);
    else this.roll(s);
  }

  ui(role, side) {
    const mine = this.mine(side);
    const face = this.die ? `${this.die}` : '🎲';
    const out = [
      ...this.head(role, side, { scores: this.score }),
      U.items([{ e: this.bust ? '💥' : face, sub: this.bust ? 'Cochon !' : this.die ? 'Dé' : '', on: this.bust }], { size: 'big' }),
      U.text(this.active ? `Points du tour : ${this.tp}` : '', { size: 'lg' }),
      U.bar(Math.round((Math.max(...this.score) / PIG_TARGET) * 100), '#f48fb1'),
      U.text(`Objectif : ${PIG_TARGET} points`, { size: 'sm' }),
    ];
    if (role === 'phone') {
      out.push(
        U.buttons(
          [
            { k: 'roll', e: '🎲', t: 'Lancer', off: !mine, c: '#ef476f' },
            { k: 'hold', e: '✋', t: this.tp ? `Garder (${this.tp})` : 'Garder', off: !mine || !this.tp, c: '#2ec4b6' },
          ],
          { cols: 2 },
        ),
      );
    }
    out.push(U.log(this.msgs.slice(-2)));
    return out;
  }
}

// =====================================================================================================================
// PLUS OU MOINS (course au nombre secret)
// =====================================================================================================================
const GN_MAX = 100;
const GN_TIME = 100000;

export class GuessNum extends Duel {
  static meta = {
    id: 'guessnum',
    name: 'Plus ou moins',
    emoji: '🔢',
    tagline: 'Trouve ton nombre secret avant l’autre !',
    desc: 'Chacun a un nombre secret entre 1 et 100 à deviner. À chaque essai on te dit « plus grand » ou « plus petit ». Les deux joueurs cherchent en même temps : le premier à trouver gagne ! Astuce : coupe toujours l’intervalle en deux.',
    rules: [
      'Tape un nombre entre 1 et 100 sur ton pavé, puis valide ✔.',
      'On te répond « plus grand » ou « plus petit ». Ton nombre secret n’est pas le même que celui de l’adversaire.',
      'Le premier à trouver son nombre gagne. Au bout de 100 secondes, celui qui a le plus réduit son intervalle l’emporte.',
    ],
    min: 2,
    max: 2,
    color: '#26a69a',
    duration: '2 min',
    tags: ['reflexion', 'duo'],
    bots: true,
  };

  afterSetup() {
    this.turn = -1;
    this.st = [0, 1].map(() => ({ secret: rnd(GN_MAX) + 1, lo: 1, hi: GN_MAX, hist: [], buf: '' }));
    this.arm(GN_TIME, () => this.timeout());
    for (let s = 0; s < 2; s++) if (this.pl(s)?.bot) this.botLoop(s);
    this.upd();
  }

  botLoop(s) {
    if (!this.active) return;
    this.botThink(() => {
      if (!this.active) return;
      const t = this.st[s];
      const lvl = this.botLevel;
      let n;
      if (lvl === 2) n = Math.floor((t.lo + t.hi) / 2);
      else if (lvl === 1) n = Math.max(t.lo, Math.min(t.hi, Math.floor((t.lo + t.hi) / 2) + rnd(7) - 3));
      else n = t.lo + rnd(t.hi - t.lo + 1);
      this.guess(s, n);
      this.botLoop(s);
    }, 2200 + this.byLevel(1500, 500, 0), 4200 + this.byLevel(2500, 800, 0));
  }

  guess(s, n) {
    if (!this.active) return;
    const t = this.st[s];
    if (!Number.isInteger(n) || n < 1 || n > GN_MAX) return;
    if (n === t.secret) {
      t.hist.push({ n, dir: '=' });
      const sc = [0, 0];
      sc[s] = 1;
      return this.conclude(s, `${this.name(s)} trouve ${t.secret} en ${t.hist.length} essai${t.hist.length > 1 ? 's' : ''} !`, sc);
    }
    const dir = n < t.secret ? '+' : '-';
    if (dir === '+') t.lo = Math.max(t.lo, n + 1);
    else t.hi = Math.min(t.hi, n - 1);
    t.hist.push({ n, dir });
    this.sfxTo(this.pl(s), 'click');
    this.upd();
  }

  input(s, msg) {
    if (!this.active || msg.a !== 'num') return;
    const t = this.st[s];
    const k = String(msg.k);
    if (k === 'del') t.buf = t.buf.slice(0, -1);
    else if (k === 'ok') {
      const n = Number(t.buf);
      t.buf = '';
      if (Number.isInteger(n) && n >= 1) return this.guess(s, n);
    } else if (/^[0-9]$/.test(k) && t.buf.length < 3) t.buf += k;
    this.upd();
  }

  bot() {}

  timeout() {
    const w = [0, 1].map((s) => this.st[s].hi - this.st[s].lo);
    if (w[0] === w[1]) return this.conclude(null, 'Temps écoulé : égalité !');
    const win = w[0] < w[1] ? 0 : 1;
    this.conclude(win, `Temps écoulé : ${this.name(win)} s’est le plus rapproché !`);
  }

  ui(role, side) {
    const over = this.phase === 'over';
    const out = [...this.head(role, side, { status: over ? null : 'Trouve ton nombre secret (1 à 100) !' })];
    if (role === 'tv' || over) {
      for (const s of [0, 1]) {
        const t = this.st[s];
        const last = t.hist.at(-1);
        out.push(U.text(`${this.name(s)} : ${t.hist.length} essai${t.hist.length > 1 ? 's' : ''} · entre ${t.lo} et ${t.hi}${last ? ` · dernier : ${last.n} ${last.dir === '+' ? '⬆️' : last.dir === '-' ? '⬇️' : '🎯'}` : ''}`, { size: 'md' }));
        out.push(U.bar(Math.round(((t.hi - t.lo + 1) / GN_MAX) * 100), s === 0 ? '#ef476f' : '#4cc9f0'));
        if (t.hist.length) out.push(U.text(t.hist.slice(-6).map((h) => `${h.n}${h.dir === '+' ? '⬆️' : h.dir === '-' ? '⬇️' : '🎯'}`).join('  '), { size: 'sm' }));
      }
      if (over) out.push(U.text(`Nombres secrets : ${this.st[0].secret} et ${this.st[1].secret}`, { size: 'sm' }));
      return out;
    }
    const t = this.st[side];
    const last = t.hist.at(-1);
    out.push(U.text(`Il est entre ${t.lo} et ${t.hi}`, { size: 'lg' }));
    out.push(U.numpad({ value: t.buf }));
    out.push(U.log(t.hist.slice(-4).map((h) => `${h.n} ➜ ${h.dir === '+' ? '⬆️ plus grand' : h.dir === '-' ? '⬇️ plus petit' : '🎯 trouvé !'}`)));
    void last;
    return out;
  }
}

// =====================================================================================================================
// 421 (dés)
// =====================================================================================================================
const rank421 = (d) => {
  const s = [...d].sort((a, b) => b - a);
  const k = s.join('');
  if (k === '421') return 1000;
  if (k === '111') return 900;
  if (s[0] === s[1] && s[1] === s[2]) return 800 + s[0];
  if (s[0] - s[1] === 1 && s[1] - s[2] === 1) return 700 + s[0];
  if (k === '221') return 1;
  return s[0] + s[1] + s[2];
};
const name421 = (d) => {
  const s = [...d].sort((a, b) => b - a);
  const k = s.join('');
  if (k === '421') return '4-2-1 !';
  if (k === '111') return 'Trois as';
  if (s[0] === s[1] && s[1] === s[2]) return `Brelan de ${s[0]}`;
  if (s[0] - s[1] === 1 && s[1] - s[2] === 1) return `Suite ${s[2]}-${s[1]}-${s[0]}`;
  if (k === '221') return 'Nénette';
  return `${s.join('-')} (${s[0] + s[1] + s[2]})`;
};
const D421_WIN = 2;

export class D421 extends Duel {
  static meta = {
    id: 'd421',
    name: '421',
    emoji: '🎲',
    tagline: 'Le grand classique des dés du café.',
    desc: 'Trois dés, trois lancers maximum. Tu choisis les dés à garder et tu relances les autres pour viser la meilleure combinaison : 4-2-1, trois as, brelans, suites… Le deuxième joueur ne peut pas relancer plus de fois que le premier. Premier à 2 manches !',
    rules: [
      'Tu as jusqu’à 3 lancers. Touche les dés à garder (ils se lèvent), puis « Relancer » les autres, ou « Garder » pour t’arrêter.',
      'Combinaisons : 4-2-1 > 1-1-1 > brelans (666 à 222) > suites (456 à 123) > autres (somme des dés) > 2-2-1 (Nénette).',
      'Le second joueur n’a pas droit à plus de lancers que le premier. Premier à 2 manches gagnées.',
    ],
    min: 2,
    max: 2,
    color: '#ff7043',
    duration: '4 min',
    tags: ['des', 'reflexion', 'duo'],
    bots: true,
  };
  turnMs = 30000;

  setup() {
    this.pts = [0, 0];
    this.round = 0;
    this.res = [null, null];
    this.step = 'roll';
    this.dice = [1, 1, 1];
    this.held = [false, false, false];
    this.rolls = 0;
    this.limit = 3;
    this.first = 1;
    this.line = '';
  }

  afterSetup() {
    this.newRound();
  }

  newRound() {
    this.round++;
    this.first = 1 - this.first;
    this.res = [null, null];
    this.step = 'roll';
    this.line = '';
    this.begin(this.first, 3);
  }

  begin(s, limit) {
    this.turn = s;
    this.dice = [rnd(6) + 1, rnd(6) + 1, rnd(6) + 1];
    this.held = [false, false, false];
    this.rolls = 1;
    this.limit = limit;
    this.sfxAll('dice');
    this.armTurn();
    if (this.rolls >= this.limit) this.after(1800, () => this.mine(s) && this.rolls >= this.limit && this.stop(s));
  }

  reroll(s) {
    if (!this.mine(s) || this.step !== 'roll' || this.rolls >= this.limit) return;
    if (this.held.every(Boolean)) return this.stop(s);
    this.dice = this.dice.map((v, i) => (this.held[i] ? v : rnd(6) + 1));
    this.rolls++;
    this.sfxAll('dice');
    this.armTurn();
    if (this.rolls >= this.limit) this.after(1800, () => this.mine(s) && this.rolls >= this.limit && this.stop(s));
  }

  stop(s) {
    if (!this.mine(s) || this.step !== 'roll') return;
    this.res[s] = { dice: [...this.dice], rank: rank421(this.dice), rolls: this.rolls };
    if (s === this.first) return this.begin(1 - s, this.rolls);
    this.resolve();
  }

  resolve() {
    this.cancel(this.timer);
    this.cancelBots();
    this.step = 'reveal';
    this.turn = -1;
    const [a, b] = this.res.map((r) => r.rank);
    let w = -1;
    if (a !== b) w = a > b ? 0 : 1;
    if (w >= 0) {
      this.pts[w]++;
      this.line = `${this.name(w)} gagne la manche : ${name421(this.res[w].dice)} contre ${name421(this.res[1 - w].dice)}`;
      this.sfxAll('tada');
    } else {
      this.line = `Égalité (${name421(this.res[0].dice)}) : personne ne marque.`;
      this.sfxAll('wrong');
    }
    const maxed = this.round >= 5;
    if (this.pts.some((p) => p >= D421_WIN) || maxed) {
      const win = this.pts[0] === this.pts[1] ? null : this.pts[0] > this.pts[1] ? 0 : 1;
      return this.conclude(win, win == null ? 'Égalité parfaite !' : `${this.name(win)} gagne ${this.pts[win]} – ${this.pts[1 - win]} !`, [...this.pts], 'manches');
    }
    this.t0 = Date.now();
    this.deadline = this.dl(4200);
    this.timer = this.after(4200, () => this.newRound());
    this.upd();
  }

  input(s, msg) {
    if (!this.mine(s) || this.step !== 'roll') return;
    if (msg.a === 'item') {
      const i = Number(msg.k);
      if (i >= 0 && i < 3 && this.rolls < this.limit) {
        this.held[i] = !this.held[i];
        this.sfxTo(this.pl(s), 'click');
        this.upd();
      }
    } else if (msg.a === 'btn') {
      if (msg.k === 'reroll') this.reroll(s);
      else if (msg.k === 'keep') this.stop(s);
    }
  }

  bot(s) {
    if (!this.mine(s) || this.step !== 'roll') return;
    const lvl = this.botLevel;
    const d = this.dice;
    const rk = rank421(d);
    const target = s !== this.first ? this.res[this.first].rank : 0;
    if (this.rolls >= this.limit) return this.stop(s);
    // on s'arrête si la main est déjà forte ou bat le premier joueur
    if (s !== this.first && rk > target) return this.stop(s);
    if (rk >= (lvl === 0 ? 800 : 700)) return this.stop(s);
    if (lvl === 0 && Math.random() < 0.3) return this.stop(s);
    const keep = [false, false, false];
    const cnt = {};
    for (const v of d) cnt[v] = (cnt[v] ?? 0) + 1;
    const pair = Object.keys(cnt).find((v) => cnt[v] >= 2);
    const want = [4, 2, 1].filter((v) => d.includes(v));
    if (lvl === 2 && want.length >= 2) {
      const used = new Set();
      d.forEach((v, i) => {
        if (want.includes(v) && !used.has(v)) {
          keep[i] = true;
          used.add(v);
        }
      });
    } else if (pair) {
      d.forEach((v, i) => {
        if (String(v) === pair) keep[i] = true;
      });
    } else if (lvl >= 1) {
      const hi = Math.max(...d);
      const i = d.indexOf(lvl === 2 && d.includes(1) ? 1 : hi);
      keep[i] = true;
    }
    this.held = keep;
    if (keep.every(Boolean)) return this.stop(s);
    this.reroll(s);
  }

  ui(role, side) {
    const over = this.phase === 'over';
    const rev = this.step === 'reveal' || over;
    const out = [...this.head(role, side, { scores: this.pts, status: over ? null : rev ? this.line : this.active ? (role === 'phone' ? (this.turn === side ? `👉 Lancer ${this.rolls}/${this.limit} : garde des dés ou relance` : `⏳ ${this.name(this.turn)} lance les dés…`) : `${this.name(this.turn)} lance (${this.rolls}/${this.limit})`) : null })];
    const show = (s) => {
      const r = this.res[s];
      const cur = this.turn === s && this.step === 'roll';
      const dice = r ? r.dice : cur ? this.dice : null;
      return [
        U.text(`${this.name(s)}${r ? ` — ${name421(r.dice)}` : cur ? ` — ${name421(this.dice)}` : ''}`, { size: 'sm' }),
        U.items((dice ?? ['', '', '']).map((v, i) => ({ e: v === '' ? '❔' : String(v), on: cur && this.held[i], dim: !dice, k: i })), { size: 'big', click: role === 'phone' && side === s && cur && this.rolls < this.limit }),
      ];
    };
    if (role === 'phone') {
      out.push(...show(side));
      const o = 1 - side;
      if (this.res[o]) out.push(...show(o));
      if (this.turn === side && this.step === 'roll') {
        out.push(
          U.buttons(
            [
              { k: 'reroll', e: '🎲', t: this.rolls >= this.limit ? 'Dernier lancer' : 'Relancer', off: this.rolls >= this.limit, c: '#ef476f' },
              { k: 'keep', e: '✅', t: 'Garder', c: '#2ec4b6' },
            ],
            { cols: 2 },
          ),
        );
      }
    } else {
      out.push(...show(0), ...show(1));
    }
    out.push(U.text(`Manche ${this.round}`, { size: 'sm' }));
    return out;
  }
}

export { shuffle };
