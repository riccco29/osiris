import { Game } from '../game.js';
import { shuffle, pick, rnd } from '../util.js';
import { U } from './_duel.js';
import { PRODUCTS, CATS, ROUNDS, HOST, FINALE } from '../data/prix.js';

// ---------------------------------------------------------------------------------------------------------------
// LE JUSTE PRIX — une émission complète : 8 types de manches (Juste Prix, Plus ou Moins, Bon Prix, Plus Cher,
// Bon ordre, Caddie, Grande Roue, Final), un animateur, des robots, de 2 à 12 joueurs.
// ---------------------------------------------------------------------------------------------------------------

const INTRO_MS = 7000;
const CARD_MS = 5500;
const REVEAL_MS = 9500;
const PLAY_MS = { juste: 30000, plusmoins: 45000, bonprix: 20000, pluscher: 18000, ordre: 32000, caddie: 45000, roue: 28000, final: 40000 };
const COL = ['#ef476f', '#4cc9f0', '#ffd166'];
const LET = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];

/** 12 345 → « 12 345 € » (avec espaces insécables, sans Intl : le serveur tourne aussi sur Android TV). */
export const eur = (n) => `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`;
/** Arrondi « étiquette » : 2 chiffres significatifs au-delà de 20 €. */
const nice = (x) => (x < 20 ? Math.max(1, Math.round(x)) : Number(x.toPrecision(2)));
const fill = (t, o = {}) => Object.entries(o).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t);
const gauss = () => Math.random() + Math.random() + Math.random() - 1.5; // ≈ loi normale réduite, bornée à ±1,5

export default class JustePrix extends Game {
  static meta = {
    id: 'justeprix',
    name: 'Le Juste Prix',
    emoji: '💰',
    tagline: 'L’émission culte : devine les prix, sans jamais les dépasser !',
    desc: 'Le grand jeu télé du Juste Prix chez vous ! Un animateur, des produits (courses, high-tech, voitures, vacances…) et 8 types de manches : Le Juste Prix (le plus proche SANS DÉPASSER), le Plus ou Moins, le Bon Prix, le Plus Cher, Dans le bon ordre, le Caddie, la Grande Roue… et un Final à points doubles. Des robots complètent la salle.',
    rules: [
      'Un produit apparaît : tape son prix sur ton téléphone. Le plus proche SANS DÉPASSER gagne ! Pile le bon prix = gros bonus.',
      'Autres manches : Plus ou Moins (on te guide), Bon Prix (3 étiquettes), Plus Cher, Dans le bon ordre, Caddie (approche le budget sans le dépasser), Grande Roue (le plus près de 100).',
      'Le Final vaut le double de points. Celui qui a le meilleur flair gagne la partie !',
    ],
    min: 2,
    max: 12,
    color: '#f9a825',
    duration: '8 min',
    tags: ['quiz', 'reflexion'],
    bots: true,
  };

  // ------------------------------------------------------------------ déroulement
  start() {
    const n = this.rounds(8); // 5 manches (court), 8 (normal), 12 (long)
    const mid = shuffle(['plusmoins', 'bonprix', 'pluscher', 'ordre', 'caddie', 'roue']);
    const sched = ['juste'];
    for (let i = 0; i < n - 2; i++) sched.push(i < mid.length ? mid[i] : pick(['juste', 'bonprix', 'pluscher', 'plusmoins']));
    sched.push('final');
    this.sched = sched;
    this.k = -1;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { exact: 0, over: 0, fast: 0, caddie: 0, wins: 0 }]));
    this.host = pick(HOST.welcome);
    this.phase = 'intro';
    this.t0 = Date.now();
    this.deadline = this.dl(INTRO_MS);
    this.timer = this.after(INTRO_MS, () => this.nextRound());
    this.sfx('start');
    this.upd();
  }

  nextRound() {
    this.k++;
    if (this.k >= this.sched.length) return this.wrapUp();
    const type = this.sched[this.k];
    this.type = type;
    this.rd = this.build(type);
    this.host = pick(HOST.roundIntro);
    this.phase = 'card';
    this.t0 = Date.now();
    this.deadline = this.dl(CARD_MS);
    this.cancelBots();
    this.timer = this.after(CARD_MS, () => this.openPlay());
    this.sfxAll('bell');
    this.upd();
  }

  openPlay() {
    this.phase = 'play';
    this.t0 = Date.now();
    this.deadline = this.dl(PLAY_MS[this.type]);
    this.timer = this.after(PLAY_MS[this.type], () => this.reveal());
    this.cancelBots();
    for (const p of this.players) if (p.bot) this.botPlay(p);
    this.upd();
  }

  // ------------------------------------------------------------------ construction des manches
  /** Tire des produits sans répétition dans le salon, selon un filtre. */
  products(n, filter = () => true) {
    return this.fresh('prix', PRODUCTS.filter(filter), n);
  }

  /** Tire n produits aux prix bien distincts (rapport d'au moins `ratio` entre deux prix voisins). */
  spread(n, ratio, filter = (p) => p.p >= 3) {
    let set = this.products(n, filter);
    for (let t = 0; t < 12; t++) {
      const sorted = [...set].sort((a, b) => a.p - b.p);
      const bad = sorted.findIndex((x, i) => i > 0 && x.p < sorted[i - 1].p * ratio);
      if (bad < 0) break;
      set[set.indexOf(sorted[bad])] = this.products(1, filter)[0];
    }
    return set;
  }

  build(type) {
    const rd = { type, buf: {}, ans: {} };
    switch (type) {
      case 'juste':
        rd.prod = this.products(1, (p) => p.p >= 3 && p.p <= 3000)[0];
        break;
      case 'final':
        rd.prod = this.products(1, (p) => p.p >= 3000)[0];
        break;
      case 'plusmoins': {
        const prod = this.products(1, (p) => p.p >= 8 && p.p <= 2500)[0];
        const mag = 10 ** Math.max(0, Math.floor(Math.log10(prod.p)) - 1);
        rd.prod = prod;
        rd.lo = Math.max(1, Math.floor((prod.p * 0.4) / mag) * mag);
        rd.hi = Math.ceil((prod.p * 2.4) / mag) * mag;
        for (const p of this.players) rd.ans[p.id] = { lo: rd.lo, hi: rd.hi, hist: [], found: false, t: 0 };
        rd.order = [];
        break;
      }
      case 'bonprix': {
        const prod = this.products(1, (p) => p.p >= 5 && p.p <= 5000)[0];
        let d1 = nice(prod.p * (0.5 + Math.random() * 0.2));
        let d2 = nice(prod.p * (1.4 + Math.random() * 0.5));
        if (d1 === prod.p) d1 = Math.max(1, prod.p - 2);
        if (d2 === prod.p || d2 === d1) d2 = prod.p + Math.max(2, Math.round(prod.p * 0.6));
        const choices = shuffle([prod.p, d1, d2]);
        rd.prod = prod;
        rd.choices = choices;
        rd.right = choices.indexOf(prod.p);
        break;
      }
      case 'pluscher': {
        const items = this.spread(3, 1.35);
        const most = Math.random() < 0.65;
        const sorted = [...items].sort((a, b) => a.p - b.p);
        rd.items = items;
        rd.most = most;
        rd.right = items.indexOf(most ? sorted[2] : sorted[0]);
        break;
      }
      case 'ordre': {
        const items = this.spread(4, 1.3);
        rd.items = items;
        rd.correct = [0, 1, 2, 3].sort((a, b) => items[a].p - items[b].p);
        for (const p of this.players) rd.ans[p.id] = { seq: [], t: 0 };
        break;
      }
      case 'caddie': {
        let items;
        let budget = 0;
        for (let t = 0; t < 6 && !(budget >= 25 && budget <= 150); t++) {
          items = this.products(7, (p) => p.p >= 1 && p.p <= 60);
          const sub = shuffle([0, 1, 2, 3, 4, 5, 6]).slice(0, 3 + rnd(2));
          budget = sub.reduce((s, i) => s + items[i].p, 0);
        }
        rd.items = items;
        rd.budget = budget;
        for (const p of this.players) rd.ans[p.id] = { set: [], locked: false };
        break;
      }
      case 'roue':
        for (const p of this.players) rd.ans[p.id] = { spins: [], done: false };
        break;
      default:
    }
    return rd;
  }

  // ------------------------------------------------------------------ actions des joueurs
  onAct(p, msg) {
    if (this.phase !== 'play' || !msg || typeof msg !== 'object') return;
    const rd = this.rd;
    const id = p.id;
    if (!this.player(id)) return;
    switch (this.type) {
      case 'juste':
      case 'final': {
        if (rd.ans[id] || msg.a !== 'num') return;
        const v = this.numKey(id, String(msg.k));
        if (v > 0) {
          rd.ans[id] = { v, t: Date.now() - this.t0 };
          this.sfxTo(p, 'click');
          this.checkDone();
        } else this.upd();
        break;
      }
      case 'plusmoins': {
        const a = rd.ans[id];
        if (!a || a.found || msg.a !== 'num') return;
        const v = this.numKey(id, String(msg.k));
        if (v > 0) this.guessPM(p, v);
        else this.upd();
        break;
      }
      case 'bonprix':
      case 'pluscher': {
        if (rd.ans[id] || msg.a !== 'btn') return;
        const k = Number(msg.k);
        const n = this.type === 'bonprix' ? 3 : 3;
        if (!Number.isInteger(k) || k < 0 || k >= n) return;
        rd.ans[id] = { k, t: Date.now() - this.t0 };
        this.sfxTo(p, 'click');
        this.checkDone();
        break;
      }
      case 'ordre': {
        const a = rd.ans[id];
        if (!a || msg.a !== 'btn') return;
        if (msg.k === 'undo') {
          if (a.seq.length < 4) a.seq.pop();
        } else {
          const k = Number(msg.k);
          if (!Number.isInteger(k) || k < 0 || k > 3 || a.seq.includes(k) || a.seq.length >= 4) return;
          a.seq.push(k);
          if (a.seq.length === 4) a.t = Date.now() - this.t0;
        }
        this.sfxTo(p, 'click');
        if (a.seq.length === 4) this.checkDone();
        else this.upd();
        break;
      }
      case 'caddie': {
        const a = rd.ans[id];
        if (!a || a.locked) return;
        if (msg.a === 'btn' && msg.k === 'ok') {
          a.locked = true;
          this.sfxTo(p, 'cash');
          return this.checkDone();
        }
        if (msg.a === 'btn') {
          const k = Number(msg.k);
          if (!Number.isInteger(k) || k < 0 || k >= rd.items.length) return;
          const i = a.set.indexOf(k);
          if (i >= 0) a.set.splice(i, 1);
          else a.set.push(k);
          this.sfxTo(p, 'click');
          this.upd();
        }
        break;
      }
      case 'roue': {
        const a = rd.ans[id];
        if (!a || a.done || msg.a !== 'btn') return;
        if (msg.k === 'spin' && a.spins.length < 2) this.spin(p);
        else if (msg.k === 'keep' && a.spins.length >= 1) {
          a.done = true;
          this.sfxTo(p, 'click');
          this.checkDone();
        }
        break;
      }
      default:
    }
  }

  /** Saisie au pavé numérique : renvoie le nombre validé (touche ✔), sinon undefined. */
  numKey(id, k) {
    const b = this.rd.buf;
    let s = b[id] ?? '';
    if (k === 'ok') return s ? Number(s) : undefined;
    if (k === 'del') s = s.slice(0, -1);
    else if (/^[0-9]$/.test(k) && s.length < 6 && !(s === '' && k === '0')) s += k;
    b[id] = s;
    return undefined;
  }

  guessPM(p, v) {
    const rd = this.rd;
    const a = rd.ans[p.id];
    this.rd.buf[p.id] = '';
    const price = rd.prod.p;
    if (v === price) {
      a.found = true;
      a.t = Date.now() - this.t0;
      a.hist.push({ v, d: '=' });
      rd.order.push(p.id);
      this.sfxTo(p, 'tada');
      return this.checkDone();
    }
    const d = v < price ? '+' : '-';
    if (d === '+') a.lo = Math.max(a.lo, v + 1);
    else a.hi = Math.min(a.hi, v - 1);
    a.hist.push({ v, d });
    this.sfxTo(p, 'click');
    this.upd();
  }

  spin(p) {
    const a = this.rd.ans[p.id];
    const v = (1 + rnd(20)) * 5;
    a.spins.push(v);
    const total = a.spins.reduce((s, x) => s + x, 0);
    this.sfxTo(p, 'dice');
    if (total >= 100 || a.spins.length >= 2) a.done = true;
    this.checkDone();
    this.upd();
  }

  /** Fin anticipée de la manche quand tout le monde a joué. */
  checkDone() {
    if (this.phase !== 'play') return;
    const rd = this.rd;
    const all = this.players.every((p) => {
      const a = rd.ans[p.id];
      switch (this.type) {
        case 'plusmoins': return !!a?.found;
        case 'ordre': return a?.seq.length === 4;
        case 'caddie': return !!a?.locked;
        case 'roue': return !!a?.done;
        default: return !!a;
      }
    });
    if (all) this.reveal();
    else this.upd();
  }

  // ------------------------------------------------------------------ robots
  botPlay(p) {
    const lvl = this.botLevel;
    const rd = this.rd;
    const id = p.id;
    switch (this.type) {
      case 'juste':
      case 'final': {
        const price = rd.prod.p;
        const sig = this.byLevel(0.6, 0.3, 0.1);
        let g = price * Math.exp(gauss() * sig * 1.4) * this.byLevel(0.93, 0.93, 0.96);
        g = g >= 2000 ? Math.round(g / 100) * 100 : g >= 200 ? Math.round(g / 10) * 10 : g >= 30 ? Math.round(g / 5) * 5 : Math.round(g);
        this.botThink(() => {
          rd.buf[id] = String(Math.max(1, g));
          this.onAct(p, { a: 'num', k: 'ok' });
        }, 4000, this.type === 'final' ? 26000 : 20000);
        break;
      }
      case 'plusmoins': {
        const loop = () => {
          if (this.phase !== 'play' || rd.ans[id].found) return;
          const a = rd.ans[id];
          const mid = Math.round((a.lo + a.hi) / 2);
          let g;
          if (lvl === 2) g = mid;
          else if (lvl === 1) g = Math.max(a.lo, Math.min(a.hi, mid + Math.round((Math.random() - 0.5) * (a.hi - a.lo) * 0.25)));
          else g = a.lo + rnd(a.hi - a.lo + 1);
          this.guessPM(p, Math.max(1, g));
          this.botThink(loop, 2600, 5200);
        };
        this.botThink(loop, 3000, 6500);
        break;
      }
      case 'bonprix':
      case 'pluscher': {
        const right = Math.random() < this.byLevel(0.45, 0.72, 0.93);
        const k = right ? rd.right : pick([0, 1, 2].filter((x) => x !== rd.right));
        this.botThink(() => this.onAct(p, { a: 'btn', k }), 2500, this.type === 'bonprix' ? 12000 : 10000);
        break;
      }
      case 'ordre': {
        const sig = this.byLevel(0.9, 0.4, 0.1);
        const est = [0, 1, 2, 3].map((i) => ({ i, v: rd.items[i].p * Math.exp(gauss() * sig * 1.4) }));
        const seq = est.sort((a, b) => a.v - b.v).map((e) => e.i);
        seq.forEach((k, j) => this.botThink(() => this.onAct(p, { a: 'btn', k }), 4000 + j * 2500, 8000 + j * 3500));
        break;
      }
      case 'caddie': {
        const budget = rd.budget;
        const prices = rd.items.map((x) => x.p);
        let set = [];
        if (lvl === 2) {
          // meilleur sous-ensemble (7 articles : on teste les 128 combinaisons)
          let bestSum = -1;
          for (let m = 1; m < 128; m++) {
            let s = 0;
            const cur = [];
            for (let i = 0; i < 7; i++) if (m & (1 << i)) { s += prices[i]; cur.push(i); }
            if (s <= budget && s > bestSum) { bestSum = s; set = cur; }
          }
        } else {
          // glouton avec un peu de désordre
          let s = 0;
          for (const i of shuffle([0, 1, 2, 3, 4, 5, 6])) {
            if (s + prices[i] <= budget && (lvl === 1 || Math.random() < 0.6)) { s += prices[i]; set.push(i); }
            if (s >= budget * (lvl === 1 ? 0.92 : 0.7)) break;
          }
        }
        set.forEach((k, j) => this.botThink(() => this.onAct(p, { a: 'btn', k }), 3500 + j * 1200, 6500 + j * 2200));
        this.botThink(() => this.onAct(p, { a: 'btn', k: 'ok' }), 16000, 26000);
        break;
      }
      case 'roue': {
        const a = rd.ans[id];
        const limit = this.byLevel(55, 62, 66);
        this.botThink(() => {
          this.onAct(p, { a: 'btn', k: 'spin' });
          const total = a.spins.reduce((s, x) => s + x, 0);
          if (!a.done) {
            if (total >= limit && (lvl > 0 || Math.random() < 0.7)) this.botThink(() => this.onAct(p, { a: 'btn', k: 'keep' }), 1500, 3500);
            else this.botThink(() => this.onAct(p, { a: 'btn', k: 'spin' }), 1800, 4000);
          }
        }, 2500, 7000);
        break;
      }
      default:
    }
  }

  // ------------------------------------------------------------------ résultats d'une manche
  reveal() {
    if (this.phase !== 'play') return;
    this.cancel(this.timer);
    this.cancelBots();
    const rd = this.rd;
    const gains = {};
    const rows = [];
    const lines = [];
    const comments = [];
    const name = (id) => this.player(id)?.name ?? '?';
    const addG = (id, g) => {
      gains[id] = (gains[id] ?? 0) + g;
    };
    let big = null;

    switch (this.type) {
      case 'juste':
      case 'final': {
        const price = rd.prod.p;
        const mult = this.type === 'final' ? 2 : 1;
        const got = this.ids.map((id) => ({ id, v: rd.ans[id]?.v ?? null })).filter((x) => x.v != null);
        const under = got.filter((x) => x.v <= price).sort((a, b) => price - a.v - (price - b.v));
        const over = got.filter((x) => x.v > price).sort((a, b) => a.v - price - (b.v - price));
        under.forEach((x, i) => addG(x.id, [1000, 600, 400, 250][i] ?? 150));
        over.forEach((x, i) => addG(x.id, under.length === 0 && i === 0 ? 500 : 100));
        const first = under[0] ?? over[0];
        if (under[0]?.v === price) {
          addG(under[0].id, 500);
          this.stats[under[0].id].exact++;
        }
        for (const x of over) this.stats[x.id].over++;
        if (first) this.stats[first.id].wins++;
        for (const id of Object.keys(gains)) gains[id] *= mult;
        [...under, ...over].forEach((x, i) =>
          rows.push({
            id: x.id,
            b: eur(x.v),
            tag: x.v === price ? '🎯 PILE !' : x.v < price ? `${eur(price - x.v)} en dessous` : `❌ dépasse de ${eur(x.v - price)}`,
            gain: gains[x.id],
            win: x === first,
            dim: x.v > price && under.length > 0,
          }),
        );
        for (const id of this.ids) if (!rd.ans[id]) rows.push({ id, b: '—', tag: 'pas de réponse', gain: 0, dim: true });
        big = eur(price);
        lines.push(`${rd.prod.e} ${rd.prod.n}`);
        if (!got.length) comments.push(pick(HOST.nobody));
        else {
          if (under[0]?.v === price) comments.push(fill(pick(HOST.exact), { nom: name(under[0].id) }));
          else if (!under.length) comments.push(pick(HOST.allOver));
          else comments.push(fill(pick(HOST.winner), { nom: name(under[0].id) }));
          const wild = got.find((x) => x.v > price * 3 || x.v < price / 3);
          if (wild) comments.push(fill(pick(HOST.wild), { nom: name(wild.id), x: eur(wild.v), prod: rd.prod.n.toLowerCase() }));
        }
        break;
      }
      case 'plusmoins': {
        const price = rd.prod.p;
        rd.order.forEach((id, i) => {
          addG(id, [1000, 700, 500, 300][i] ?? 200);
          if (i === 0) this.stats[id].wins++;
        });
        for (const id of this.ids) {
          const a = rd.ans[id];
          if (!a.found) addG(id, Math.round(250 * Math.max(0, 1 - (a.hi - a.lo) / Math.max(1, rd.hi - rd.lo))));
        }
        for (const id of rd.order) rows.push({ id, b: eur(price), tag: `🎯 trouvé en ${rd.ans[id].hist.length} essai${rd.ans[id].hist.length > 1 ? 's' : ''}`, gain: gains[id], win: id === rd.order[0] });
        for (const id of this.ids.filter((x) => !rd.order.includes(x))) rows.push({ id, b: '—', tag: `${rd.ans[id].hist.length} essai${rd.ans[id].hist.length > 1 ? 's' : ''} · entre ${eur(rd.ans[id].lo)} et ${eur(rd.ans[id].hi)}`, gain: gains[id] ?? 0, dim: true });
        big = eur(price);
        lines.push(`${rd.prod.e} ${rd.prod.n}`);
        comments.push(rd.order.length ? fill(pick(HOST.speed), { nom: name(rd.order[0]) }) : 'Personne n’a trouvé le prix exact : les étiquettes ont gagné cette manche !');
        break;
      }
      case 'bonprix':
      case 'pluscher': {
        const limit = PLAY_MS[this.type];
        const ok = this.ids.filter((id) => rd.ans[id]?.k === rd.right).sort((a, b) => rd.ans[a].t - rd.ans[b].t);
        for (const id of ok) addG(id, (this.type === 'bonprix' ? 500 : 500) + Math.round((this.type === 'bonprix' ? 500 : 400) * Math.max(0, 1 - rd.ans[id].t / limit)));
        if (ok[0]) {
          this.stats[ok[0]].fast++;
          this.stats[ok[0]].wins++;
        }
        for (const id of this.ids) {
          const a = rd.ans[id];
          const label = a ? (this.type === 'bonprix' ? eur(rd.choices[a.k]) : rd.items[a.k].n) : '—';
          rows.push({ id, b: label, tag: !a ? 'pas de réponse' : a.k === rd.right ? '✅ bonne réponse' : '❌ raté', gain: gains[id] ?? 0, win: id === ok[0], dim: !a || a.k !== rd.right });
        }
        if (this.type === 'bonprix') {
          big = eur(rd.prod.p);
          lines.push(`${rd.prod.e} ${rd.prod.n}`);
        } else {
          lines.push(`${rd.most ? 'Le plus cher' : 'Le moins cher'} : ${rd.items[rd.right].e} ${rd.items[rd.right].n}`);
          for (const it of [...rd.items].sort((a, b) => a.p - b.p)) lines.push(`${it.e} ${it.n} : ${eur(it.p)}`);
        }
        comments.push(ok[0] ? fill(pick(HOST.speed), { nom: name(ok[0]) }) : 'Aucune bonne réponse : l’animateur se sent un peu seul.');
        break;
      }
      case 'ordre': {
        const correct = rd.correct;
        let perfect = null;
        for (const id of this.ids) {
          const a = rd.ans[id];
          const match = a.seq.filter((x, i) => x === correct[i]).length;
          let g = match * 200;
          if (match === 4) {
            g += 400;
            perfect ??= id;
            this.stats[id].wins++;
          }
          if (g) addG(id, g);
          rows.push({ id, b: a.seq.length ? a.seq.map((x) => LET[x]).join(' → ') : '—', tag: a.seq.length ? `${match}/4 bien placé${match > 1 ? 's' : ''}` : 'pas de réponse', gain: gains[id] ?? 0, win: match === 4, dim: match < 4 });
        }
        lines.push(`Du moins cher au plus cher : ${correct.map((i) => `${LET[i]} ${rd.items[i].e} ${eur(rd.items[i].p)}`).join(' → ')}`);
        comments.push(perfect ? fill(pick(HOST.ordreOk), { nom: name(perfect) }) : fill(pick(HOST.ordreKo), { nom: name(pick(this.ids)) }));
        break;
      }
      case 'caddie': {
        const budget = rd.budget;
        const tot = (id) => rd.ans[id].set.reduce((s, i) => s + rd.items[i].p, 0);
        const valid = this.ids.filter((id) => rd.ans[id].set.length && tot(id) <= budget).sort((a, b) => budget - tot(a) - (budget - tot(b)));
        let lastT = null;
        let rank = -1;
        valid.forEach((id) => {
          if (tot(id) !== lastT) rank++;
          lastT = tot(id);
          addG(id, [1000, 700, 500, 300][rank] ?? 200);
          if (tot(id) === budget) addG(id, 300);
        });
        if (valid[0]) {
          this.stats[valid[0]].caddie++;
          this.stats[valid[0]].wins++;
        }
        for (const id of this.ids) {
          const a = rd.ans[id];
          const t = tot(id);
          rows.push({ id, b: a.set.length ? eur(t) : '—', tag: !a.set.length ? 'caddie vide' : t > budget ? `💥 dépasse de ${eur(t - budget)}` : t === budget ? '🎯 BUDGET PILE !' : `${eur(budget - t)} d’économie`, gain: gains[id] ?? 0, win: id === valid[0], dim: !valid.includes(id) });
        }
        big = eur(budget);
        lines.push('Le budget à ne pas dépasser');
        const bust = this.ids.find((id) => rd.ans[id].set.length && tot(id) > budget);
        if (valid[0] && tot(valid[0]) === budget) comments.push(fill(pick(HOST.caddieExact), { nom: name(valid[0]) }));
        else if (bust) comments.push(fill(pick(HOST.caddieBust), { nom: name(bust) }));
        else comments.push(valid[0] ? fill(pick(HOST.winner), { nom: name(valid[0]) }) : pick(HOST.nobody));
        break;
      }
      case 'roue': {
        const tot = (id) => rd.ans[id].spins.reduce((s, x) => s + x, 0);
        const valid = this.ids.filter((id) => rd.ans[id].spins.length && tot(id) <= 100).sort((a, b) => 100 - tot(a) - (100 - tot(b)));
        let lastT = null;
        let rank = -1;
        valid.forEach((id) => {
          if (tot(id) !== lastT) rank++;
          lastT = tot(id);
          addG(id, [1200, 800, 500][rank] ?? 200);
          if (tot(id) === 100) addG(id, 1000);
        });
        if (valid[0]) this.stats[valid[0]].wins++;
        for (const id of this.ids) {
          const a = rd.ans[id];
          const t = tot(id);
          rows.push({ id, b: a.spins.length ? `${a.spins.join(' + ')} = ${t}` : '—', tag: !a.spins.length ? 'n’a pas osé' : t > 100 ? '💥 plus de 100 !' : t === 100 ? '🎡 CENT PILE !' : `${100 - t} de moins que 100`, gain: gains[id] ?? 0, win: id === valid[0], dim: !valid.includes(id) });
        }
        lines.push('Le plus près de 100, sans dépasser');
        const jack = valid.find((id) => tot(id) === 100);
        const bust = this.ids.find((id) => tot(id) > 100);
        if (jack) comments.push(fill(pick(HOST.roueExact), { nom: name(jack) }));
        else if (bust) comments.push(fill(pick(HOST.roueBust), { nom: name(bust) }));
        else comments.push(valid[0] ? fill(pick(HOST.winner), { nom: name(valid[0]) }) : pick(HOST.nobody));
        break;
      }
      default:
    }

    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    // tri : les gains décroissants d'abord
    rows.sort((a, b) => (b.gain ?? 0) - (a.gain ?? 0));
    this.res = { big, lines, rows, comment: comments.join(' '), gains };
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(REVEAL_MS);
    this.timer = this.after(REVEAL_MS, () => this.nextRound());
    this.sfxAll('drum');
    this.after(1600, () => {
      if (this.phase !== 'reveal') return;
      const top = Math.max(0, ...Object.values(gains));
      this.sfxAll(top >= 1500 ? 'tada' : top > 0 ? 'cash' : 'wrong');
    });
    this.upd();
  }

  // ------------------------------------------------------------------ fin
  wrapUp() {
    const rk = this.rankByScore();
    const ranks = rk.map((r, i) => (i > 0 && r.score === rk[i - 1].score ? null : i + 1));
    ranks.forEach((v, i) => (ranks[i] = v ?? ranks[i - 1]));
    const nameOf = (id) => this.player(id)?.name ?? '?';
    const list = (ids) => ids.map(nameOf).join(', ').replace(/, ([^,]*)$/, ' et $1');
    const winners = rk.filter((_, i) => ranks[i] === 1).map((r) => r.id);
    // un titre spécial par joueur (statistiques de la partie)
    const awards = {};
    const taken = new Set();
    for (const [key, label] of [['exact', FINALE.awards.exact], ['caddie', FINALE.awards.caddie], ['fast', FINALE.awards.fast], ['wins', FINALE.awards.wins], ['over', FINALE.awards.over]]) {
      const id = this.ids.filter((x) => !taken.has(x) && this.stats[x][key] > 0).sort((a, b) => this.stats[b][key] - this.stats[a][key])[0];
      if (id) {
        awards[id] = label;
        taken.add(id);
      }
    }
    const L = FINALE.rankLabels;
    const phone = {};
    const ranking = rk.map((r, i) => {
      const rank = ranks[i];
      const last = i === rk.length - 1 && rk.length > 2 && rank > 1;
      const key = rank === 1 ? 1 : rank === 2 ? 2 : rank === 3 ? 3 : last ? 'last' : 'other';
      const label = key === 1 ? L[1] : key === 2 ? L[2] : key === 3 ? L[3] : key === 'last' ? L.last : L.other;
      const [h, lines] = FINALE.phone[key];
      phone[r.id] = { h, s: pick(lines) };
      return { ...r, note: [label, awards[r.id]].filter(Boolean).join(' · ') };
    });
    let title;
    let speech;
    if (winners.length === 1) {
      title = fill(pick(FINALE.titles), { nom: nameOf(winners[0]) });
      speech = fill(pick(FINALE.speeches), { nom: nameOf(winners[0]) });
    } else {
      title = fill(pick(FINALE.tieTitles), { noms: list(winners) });
      speech = fill(pick(FINALE.tieSpeeches), { noms: list(winners) });
    }
    this.sfx('win');
    this.finish(ranking, { title, extra: { speech, lines: phone } });
  }

  // ------------------------------------------------------------------ vues
  base() {
    return { phase: this.phase, t0: this.t0, deadline: this.deadline };
  }

  chips() {
    return U.players(this.ids.map((id) => ({ id, label: '', score: this.scores[id] ?? 0, turn: false, win: false })));
  }

  title() {
    const [e, n] = ROUNDS[this.type];
    return U.text(`${e} Manche ${this.k + 1}/${this.sched.length} · ${n}`, { size: 'sm' });
  }

  who() {
    // « a répondu / réfléchit » pour chaque joueur
    const rd = this.rd;
    const done = (id) => {
      const a = rd.ans[id];
      switch (this.type) {
        case 'plusmoins': return a.found ? '🎯 trouvé !' : `${a.hist.length} essai${a.hist.length > 1 ? 's' : ''}${a.hist.length ? ` · ${a.hist.at(-1).d === '+' ? '⬆️ plus' : '⬇️ moins'}` : ''}`;
        case 'ordre': return a.seq.length === 4 ? '✅ prêt' : `${a.seq.length}/4`;
        case 'caddie': return a.locked ? '✅ validé' : `${a.set.length} article${a.set.length > 1 ? 's' : ''}`;
        case 'roue': return a.spins.length ? `🎡 ${a.spins.join(' + ')} = ${a.spins.reduce((s, x) => s + x, 0)}${a.done ? ' ✋' : ''}` : '…';
        default: return a ? '✅ a répondu' : '⌛ réfléchit…';
      }
    };
    return U.rows(this.ids.map((id) => ({ id, b: done(id) })), { cols: this.ids.length > 5 ? 2 : 1 });
  }

  productCard(prod, extra = '') {
    const cat = CATS[prod.c];
    return [U.items([{ e: prod.e }], { size: 'huge' }), U.text(prod.n, { size: 'lg' }), U.text(`${cat?.[0] ?? ''} ${prod.d}${extra}`, { size: 'sm' })];
  }

  /** Corps de l'écran pendant la manche (TV si side === -1, sinon téléphone du joueur `p`). */
  playBody(p) {
    const rd = this.rd;
    const phone = !!p;
    const id = p?.id;
    const out = [];
    switch (this.type) {
      case 'juste':
      case 'final': {
        out.push(...this.productCard(rd.prod, this.type === 'final' ? ' · ⭐ points doubles' : ''));
        if (!phone) out.push(U.text('Le plus proche SANS DÉPASSER gagne !', { size: 'md' }), this.who());
        else if (rd.ans[id]) out.push(U.text(`✔ Pronostic envoyé : ${eur(rd.ans[id].v)}`, { size: 'lg', c: '#2ec4b6' }), U.text('On attend les autres…', { size: 'sm' }));
        else out.push(U.text('Combien ça coûte ?', { size: 'md' }), U.numpad({ value: rd.buf[id] ? eur(Number(rd.buf[id])) : '' }));
        break;
      }
      case 'plusmoins': {
        out.push(...this.productCard(rd.prod));
        out.push(U.text(`Le prix est entre ${eur(rd.lo)} et ${eur(rd.hi)}`, { size: 'md' }));
        if (!phone) out.push(this.who());
        else {
          const a = rd.ans[id];
          if (a.found) out.push(U.text(`🎯 Trouvé en ${a.hist.length} essai${a.hist.length > 1 ? 's' : ''} !`, { size: 'lg', c: '#2ec4b6' }));
          else {
            out.push(U.text(`Il est entre ${eur(a.lo)} et ${eur(a.hi)}`, { size: 'lg' }), U.numpad({ value: rd.buf[id] ? eur(Number(rd.buf[id])) : '' }));
          }
          out.push(U.log(a.hist.slice(-4).map((h) => `${eur(h.v)} ➜ ${h.d === '+' ? '⬆️ c’est plus' : h.d === '-' ? '⬇️ c’est moins' : '🎯 TROUVÉ !'}`)));
        }
        break;
      }
      case 'bonprix': {
        out.push(...this.productCard(rd.prod));
        const a = phone ? rd.ans[id] : null;
        out.push(
          U.buttons(
            rd.choices.map((c, i) => ({ k: i, e: LET[i], t: eur(c), c: COL[i], sel: a?.k === i, off: !!a && a.k !== i })),
            { cols: 3 },
          ),
        );
        out.push(!phone ? this.who() : U.text(a ? '✔ Étiquette choisie' : 'Quelle est la bonne étiquette ?', { size: 'sm' }));
        break;
      }
      case 'pluscher': {
        out.push(U.text(rd.most ? 'Lequel est le PLUS CHER ?' : 'Lequel est le MOINS CHER ?', { size: 'lg', c: '#ffd166' }));
        const a = phone ? rd.ans[id] : null;
        out.push(
          U.buttons(
            rd.items.map((it, i) => ({ k: i, e: it.e, t: it.n, c: COL[i], sel: a?.k === i, off: !!a && a.k !== i })),
            { cols: phone ? 1 : 3, dense: phone },
          ),
        );
        if (!phone) out.push(this.who());
        break;
      }
      case 'ordre': {
        out.push(U.text('Range-les du MOINS cher au PLUS cher', { size: 'lg', c: '#ffd166' }));
        const a = phone ? rd.ans[id] : null;
        out.push(
          U.buttons(
            rd.items.map((it, i) => {
              const pos = a ? a.seq.indexOf(i) : -1;
              return { k: i, e: it.e, t: `${LET[i]} · ${it.n}${pos >= 0 ? `  (n° ${pos + 1})` : ''}`, c: COL[i % 3], sel: pos >= 0, off: pos >= 0 };
            }),
            { cols: phone ? 1 : 2, dense: true },
          ),
        );
        if (phone) out.push(U.text(a.seq.length ? `Ton classement : ${a.seq.map((x) => LET[x]).join(' → ')}` : 'Touche d’abord le moins cher…', { size: 'sm' }), U.buttons([{ k: 'undo', e: '↩', t: 'Annuler le dernier', c: '#7c7ca8', off: !a.seq.length || a.seq.length === 4 }], { cols: 1, dense: true }));
        else out.push(this.who());
        break;
      }
      case 'caddie': {
        out.push(U.text(`Budget : ${eur(rd.budget)}`, { size: phone ? 'lg' : 'xl', c: '#ffd166' }), U.text('Approche-toi du budget SANS le dépasser', { size: 'sm' }));
        if (!phone) {
          out.push(U.buttons(rd.items.map((it, i) => ({ k: i, e: it.e, t: `${it.n} · ${eur(it.p)}`, c: COL[i % 3] })), { cols: 2, dense: true }), this.who());
        } else {
          const a = rd.ans[id];
          const total = a.set.reduce((s, i) => s + rd.items[i].p, 0);
          out.push(U.buttons(rd.items.map((it, i) => ({ k: i, e: it.e, t: `${it.n} · ${eur(it.p)}`, c: COL[i % 3], sel: a.set.includes(i), off: a.locked })), { cols: 1, dense: true }));
          out.push(U.text(`Ton caddie : ${eur(total)} / ${eur(rd.budget)}${total > rd.budget ? ' 💥 trop cher !' : total === rd.budget ? ' 🎯 PILE !' : ''}`, { size: 'md', c: total > rd.budget ? '#ff4d6d' : '#2ec4b6' }));
          out.push(U.buttons([{ k: 'ok', e: a.locked ? '✅' : '🛒', t: a.locked ? 'Caddie validé' : 'Valider mon caddie', c: '#2ec4b6', off: a.locked || !a.set.length }], { cols: 1, dense: true }));
        }
        break;
      }
      case 'roue': {
        const a = phone ? rd.ans[id] : null;
        if (!phone) {
          out.push(U.text('Le plus près de 100 sans dépasser !', { size: 'lg', c: '#ffd166' }), this.who());
        } else {
          const total = a.spins.reduce((s, x) => s + x, 0);
          if (a.spins.length) out.push(U.spin(String(a.spins.at(-1)), { key: `r${this.k}-${id}-${a.spins.length}` }));
          out.push(U.text(a.spins.length ? `${a.spins.join(' + ')} = ${total}${total > 100 ? ' 💥' : ''}` : 'Fais tourner la grande roue !', { size: 'lg' }));
          out.push(
            U.buttons(
              [
                { k: 'spin', e: '🎡', t: a.spins.length ? 'Relancer' : 'Lancer la roue', c: '#ef476f', off: a.done || a.spins.length >= 2 },
                { k: 'keep', e: '✋', t: 'Je garde', c: '#2ec4b6', off: a.done || !a.spins.length },
              ],
              { cols: 2 },
            ),
          );
        }
        break;
      }
      default:
    }
    return out;
  }

  revealBody(p) {
    const r = this.res;
    const out = [];
    if (r.big) out.push(U.spin(r.big, { key: `p${this.k}`, ms: 1500, size: 'big' }));
    for (const l of r.lines) out.push(U.text(l, { size: p ? 'sm' : 'md' }));
    if (!p) out.push(U.rows(r.rows.slice(0, 12), { cols: r.rows.length > 5 ? 2 : 1 }));
    else {
      const mine = r.rows.find((x) => x.id === p.id);
      if (mine) out.push(U.rows([mine]));
      const g = r.gains[p.id] ?? 0;
      out.push(U.text(g > 0 ? `+${g} points !` : 'Pas de points cette fois…', { size: 'lg', c: g > 0 ? '#ffd166' : '#9aa5b1' }));
    }
    out.push(U.text(`🎙️ ${r.comment}`, { size: p ? 'sm' : 'md' }));
    return out;
  }

  view(p) {
    const phone = !!p;
    let ui = [];
    switch (this.phase) {
      case 'intro':
        ui = [
          U.text('💰 LE JUSTE PRIX', { size: 'xl', c: '#ffd166' }),
          U.text(`🎙️ ${this.host}`, { size: phone ? 'md' : 'lg' }),
          U.items(this.sched.map((t) => ({ e: ROUNDS[t][0], sub: phone ? '' : ROUNDS[t][1] })), { size: 'sm' }),
          U.text(`${this.sched.length} manches · le Final compte double`, { size: 'sm' }),
        ];
        break;
      case 'card': {
        const [e, n, rule] = ROUNDS[this.type];
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.sched.length}`, { size: 'sm' }), U.items([{ e, sub: n }], { size: 'big' }), U.text(rule, { size: phone ? 'md' : 'lg' }), U.text(`🎙️ ${this.host}`, { size: 'sm' }), U.timer()];
        break;
      }
      case 'play':
        ui = [this.chips(), this.title(), U.timer(), ...this.playBody(p)];
        break;
      case 'reveal':
        ui = [this.chips(), this.title(), ...this.revealBody(p)];
        break;
      default:
        ui = [U.text('…', { size: 'md' })];
    }
    return { ...this.base(), ui };
  }

  tvView() {
    return this.view(null);
  }

  phoneView(p) {
    return this.view(p);
  }
}
