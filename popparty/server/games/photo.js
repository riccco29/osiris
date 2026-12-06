import { Game } from '../game.js';
import { shuffle, pick, rnd, cleanText } from '../util.js';
import { U } from './_duel.js';
import { SAFARI, GRIMACE, LEGENDE_HINTS, BOT_CAPTIONS, BOT_EMOJI, BOT_BG, HOST, FINALE } from '../data/photo.js';

// ---------------------------------------------------------------------------------------------------------------
// JEUX PHOTO — les téléphones prennent les photos, la TV les affiche. Les photos restent en mémoire le temps de la
// partie (jamais enregistrées) ; les robots « photographient » un gros emoji.
//   Chasse aux photos · Concours de grimaces · Photo-Légende · Zoom mystère
// ---------------------------------------------------------------------------------------------------------------

const CARD_MS = 5000;
const fill = (t, o = {}) => Object.entries(o).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), t);

// ---- réponses libres : comparaison tolérante (accents, articles, pluriels, petites fautes)
const fold = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[àâäáãå]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îïíì]/g, 'i')
    .replace(/[ôöóòõ]/g, 'o')
    .replace(/[ûüùú]/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/ñ/g, 'n')
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const ART = /^(un|une|le|la|les|l|des|du|de|d|mon|ma|mes|ton|ta|tes|son|sa|ses)\s/;
export const norm = (s) => {
  let t = fold(s);
  for (let i = 0; i < 2; i++) t = t.replace(ART, '');
  return t;
};
export function lev(a, b) {
  const m = a.length;
  const n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
/** La proposition g correspond-elle à la réponse a ? (« chaussettes » ≈ « une chaussette », « chaise » ≈ « chaise de bureau »). */
export function matches(g, a) {
  const G = norm(g);
  const A = norm(a);
  if (!G || !A) return false;
  if (G === A) return true;
  const tol = A.length >= 8 ? 2 : A.length >= 5 ? 1 : 0;
  if (lev(G, A) <= tol) return true;
  if (G.length >= 4 && A.split(' ').includes(G)) return true;
  if (A.length >= 4 && G.split(' ').includes(A)) return true;
  return false;
}

class PhotoBase extends Game {
  get humans() {
    return this.players.filter((p) => !p.bot);
  }

  /** Enregistre une photo (salon : en mémoire, servie par /photo ; tests : en ligne). */
  save(img) {
    if (this.room?.addPhoto) return this.room.addPhoto(img);
    if (typeof img !== 'string' || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]{40,}$/.test(img) || img.length > 150000) return null;
    this.inline ??= new Map();
    const id = `m${this.inline.size}`;
    this.inline.set(id, img);
    return id;
  }

  src(id) {
    if (id == null) return null;
    return String(id).startsWith('m') && this.inline?.has(id) ? this.inline.get(id) : this.room?.photoUrl?.(id) ?? null;
  }

  name(id) {
    return this.player(id)?.name ?? '?';
  }

  chips() {
    return U.players(this.ids.map((id) => ({ id, label: '', score: this.scores[id] ?? 0, turn: false, win: false })));
  }

  /** Photo d'un robot : un gros emoji sur fond de couleur. */
  botShot() {
    return { emoji: pick(BOT_EMOJI), bg: pick(BOT_BG) };
  }

  /** Podium : étiquettes selon le rang, titre spécial par joueur, annonce de l'animateur. */
  podium(awards) {
    const rk = this.rankByScore();
    const ranks = rk.map((r, i) => (i > 0 && r.score === rk[i - 1].score ? null : i + 1));
    ranks.forEach((v, i) => (ranks[i] = v ?? ranks[i - 1]));
    const list = (ids) => ids.map((id) => this.name(id)).join(', ').replace(/, ([^,]*)$/, ' et $1');
    const winners = rk.filter((_, i) => ranks[i] === 1).map((r) => r.id);
    const L = FINALE.rank;
    const phone = {};
    const ranking = rk.map((r, i) => {
      const rank = ranks[i];
      const last = i === rk.length - 1 && rk.length > 2 && rank > 1;
      const key = rank === 1 ? 1 : rank === 2 ? 2 : rank === 3 ? 3 : last ? 'last' : 'other';
      const [h, lines] = FINALE.phone[key];
      phone[r.id] = { h, s: pick(lines) };
      return { ...r, note: [L[key], awards[r.id]].filter(Boolean).join(' · ') };
    });
    let title;
    let speech;
    if (winners.length === 1) {
      title = fill(pick(FINALE.title), { nom: this.name(winners[0]) });
      speech = fill(pick(FINALE.speech), { nom: this.name(winners[0]) });
    } else {
      title = fill(pick(FINALE.tieTitle), { noms: list(winners) });
      speech = fill(pick(FINALE.tieSpeech), { noms: list(winners) });
    }
    this.sfx('win');
    this.finish(ranking, { title, extra: { speech, lines: phone } });
  }

  /** Un titre spécial par joueur, d'après des compteurs { id: { clé: n } } (ordre de priorité des clés). */
  awardsFrom(stats, keys) {
    const out = {};
    const taken = new Set();
    for (const [key, label] of keys) {
      const id = this.ids.filter((x) => !taken.has(x) && (stats[x]?.[key] ?? 0) > 0).sort((a, b) => stats[b][key] - stats[a][key])[0];
      if (id) {
        out[id] = label;
        taken.add(id);
      }
    }
    return out;
  }

  base() {
    return { phase: this.phase, t0: this.t0, deadline: this.deadline };
  }

  tvView() {
    return this.view(null);
  }

  phoneView(p) {
    return this.view(p);
  }

  who(rows, cols = 0) {
    return U.rows(rows, { cols: cols || (rows.length > 5 ? 2 : 1) });
  }
}

// =====================================================================================================================
// CHASSE AUX PHOTOS et CONCOURS DE GRIMACES : chacun prend une photo, puis on vote pour la meilleure
// =====================================================================================================================
const SHOOT_MS = 60000;
const VOTE_MS = 25000;
const REVEAL_MS = 11000;

class PhotoVote extends PhotoBase {
  /** À surcharger : { key, prompts, lead, facing, intro } */
  static cfg = {};

  start() {
    const c = this.constructor.cfg;
    this.n = this.rounds(4); // 3 manches (court), 4 (normal), 6 (long)
    this.prompts = this.fresh(c.key, c.prompts, this.n);
    this.k = -1;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { votes: 0, wins: 0, first: 0 }]));
    this.nextRound();
  }

  nextRound() {
    this.k++;
    if (this.k >= this.n) return this.podium(this.awardsFrom(this.stats, [['wins', FINALE.awards.wins], ['votes', FINALE.awards.votes], ['first', FINALE.awards.first]]));
    this.rd = { prompt: this.prompts[this.k], shots: {}, first: null, gal: [], votes: {}, res: null };
    this.phase = 'card';
    this.host = pick(HOST[this.constructor.cfg.intro]);
    this.t0 = Date.now();
    this.deadline = this.dl(CARD_MS);
    this.cancelBots();
    this.timer = this.after(CARD_MS, () => this.openShoot());
    this.sfxAll('bell');
    this.upd();
  }

  openShoot() {
    this.phase = 'shoot';
    this.t0 = Date.now();
    this.deadline = this.dl(SHOOT_MS);
    this.timer = this.after(SHOOT_MS, () => this.closeShoot());
    for (const p of this.players) if (p.bot) this.botThink(() => this.addShot(p, this.botShot()), 5000, 40000);
    this.upd();
  }

  addShot(p, shot) {
    if (this.phase !== 'shoot') return;
    const mine = this.rd.shots[p.id];
    this.rd.shots[p.id] = { ...shot, t: mine?.t ?? Date.now() - this.t0 };
    if (!mine && !this.rd.first) this.rd.first = p.id;
    if (!p.bot) this.sfxTo(p, 'sparkle');
    this.checkShoot();
  }

  checkShoot() {
    if (this.humans.every((p) => this.rd.shots[p.id])) {
      for (const b of this.players.filter((x) => x.bot && !this.rd.shots[x.id])) this.rd.shots[b.id] = { ...this.botShot(), t: Date.now() - this.t0 };
      return this.closeShoot();
    }
    this.upd();
  }

  closeShoot() {
    if (this.phase !== 'shoot') return;
    this.cancel(this.timer);
    this.cancelBots();
    const rd = this.rd;
    for (const b of this.players.filter((x) => x.bot && !rd.shots[x.id])) rd.shots[b.id] = { ...this.botShot(), t: this.t0 };
    rd.gal = shuffle(Object.keys(rd.shots)).map((by, k) => ({ k, by, ...rd.shots[by] }));
    if (rd.gal.length < 2) return this.reveal();
    this.phase = 'vote';
    this.t0 = Date.now();
    this.deadline = this.dl(VOTE_MS);
    this.timer = this.after(VOTE_MS, () => this.reveal());
    for (const p of this.players.filter((x) => x.bot)) {
      this.botThink(() => {
        const opts = rd.gal.filter((g) => g.by !== p.id);
        if (opts.length) this.vote(p, pick(opts).k);
      }, 3000, 14000);
    }
    this.upd();
  }

  vote(p, k) {
    const rd = this.rd;
    if (this.phase !== 'vote' || rd.votes[p.id] !== undefined || !Number.isInteger(k) || !rd.gal[k] || rd.gal[k].by === p.id) return;
    rd.votes[p.id] = k;
    if (!p.bot) this.sfxTo(p, 'click');
    if (this.players.every((x) => rd.votes[x.id] !== undefined || !rd.gal.some((g) => g.by !== x.id))) return this.reveal();
    this.upd();
  }

  onAct(p, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (this.phase === 'shoot' && msg.a === 'photo') {
      const id = this.save(msg.img);
      if (!id) return this.sfxTo(p, 'wrong');
      this.addShot(p, { id });
    } else if (this.phase === 'vote' && msg.a === 'item') this.vote(p, Number(msg.k));
  }

  reveal() {
    if (this.phase !== 'vote' && this.phase !== 'shoot') return;
    this.cancel(this.timer);
    this.cancelBots();
    const rd = this.rd;
    if (!rd.gal.length) for (const id of Object.keys(rd.shots)) rd.gal.push({ k: rd.gal.length, by: id, ...rd.shots[id] });
    const votes = rd.gal.map(() => 0);
    for (const k of Object.values(rd.votes)) votes[k]++;
    const top = Math.max(0, ...votes);
    const gains = {};
    rd.gal.forEach((g, i) => {
      let gain = votes[i] * 300 + (top > 0 && votes[i] === top ? 500 : 0) + (rd.first === g.by ? 100 : 0) + 100; // 100 : une photo envoyée
      if (rd.gal.length < 2) gain = 300;
      gains[g.by] = gain;
      this.stats[g.by].votes += votes[i];
      if (top > 0 && votes[i] === top) this.stats[g.by].wins++;
      if (rd.first === g.by) this.stats[g.by].first++;
    });
    for (const id of Object.keys(rd.votes)) gains[id] = (gains[id] ?? 0) + 50; // voter est récompensé
    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    const winners = rd.gal.filter((g, i) => top > 0 && votes[i] === top);
    this.res = { votes, gains, winners: winners.map((w) => w.by) };
    this.comment = !rd.gal.length ? pick(HOST.nobody) : winners.length > 1 ? fill(pick(HOST.tie), { nom: winners.map((w) => this.name(w.by)).join(' et ') }) : winners.length ? fill(pick(HOST.winner), { nom: this.name(winners[0].by) }) : 'Pas de vote cette fois : tout le monde repart avec un sourire.';
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(REVEAL_MS);
    this.timer = this.after(REVEAL_MS, () => this.nextRound());
    this.sfxAll(winners.length ? 'tada' : 'click');
    this.upd();
  }

  /** Éléments de galerie d'une photo (selon le rôle de l'écran). */
  galItems(p, { reveal = false } = {}) {
    const rd = this.rd;
    const voted = p ? rd.votes[p.id] : undefined;
    return rd.gal.map((g) => {
      const own = p && g.by === p.id;
      return {
        k: g.k,
        n: g.k + 1,
        src: g.id ? this.src(g.id) : null,
        emoji: g.emoji,
        bg: g.bg,
        label: reveal ? this.name(g.by) : own ? '(ta photo)' : '',
        sub: reveal ? `${'❤️'.repeat(Math.min(6, this.res.votes[g.k]))} ${this.res.votes[g.k]} vote${this.res.votes[g.k] > 1 ? 's' : ''}` : '',
        win: reveal && this.res.winners.includes(g.by),
        sel: voted === g.k,
        off: !reveal && p && (own || (voted !== undefined && voted !== g.k)),
      };
    });
  }

  view(p) {
    const phone = !!p;
    const rd = this.rd;
    const c = this.constructor.cfg;
    let ui = [];
    switch (this.phase) {
      case 'card':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.text(c.title, { size: 'md', c: '#ffd166' }), U.text(`${c.lead} ${rd.prompt}`, { size: 'xl' }), U.text(`🎙️ ${this.host}`, { size: 'sm' }), U.timer()];
        break;
      case 'shoot': {
        const head = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.text(`${c.lead} ${rd.prompt}`, { size: phone ? 'lg' : 'xl' }), U.timer()];
        if (!phone) ui = [...head, this.who(this.ids.map((id) => ({ id, b: rd.shots[id] ? '📸 prête !' : '⌛ cherche…' })))];
        else {
          const mine = rd.shots[p.id];
          ui = [...head];
          if (mine?.id) ui.push(U.photo(this.src(mine.id), { size: 'md' }), U.text('✅ Photo envoyée ! Tu peux la refaire.', { size: 'sm', c: '#2ec4b6' }));
          ui.push(U.camera({ act: 'photo', facing: c.facing, done: !!mine, label: mine ? '🔄 Reprendre la photo' : c.facing === 'user' ? '🤳 Prendre mon selfie' : '📸 Prendre la photo', note: mine ? '' : c.note }));
        }
        break;
      }
      case 'vote': {
        const m = rd.gal.length;
        const voted = phone ? rd.votes[p.id] !== undefined : false;
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n} · ${c.lead} ${rd.prompt}`, { size: 'sm' }), U.text(phone ? (voted ? '✔ Vote enregistré !' : 'Vote pour la meilleure photo !') : '🗳️ Vote sur ton téléphone : quelle est la meilleure ?', { size: phone ? 'md' : 'lg', c: '#ffd166' }), U.timer(), U.gallery(this.galItems(p), { click: phone, cols: phone ? 2 : m <= 4 ? 2 : m <= 6 ? 3 : 4 })];
        if (!phone) ui.push(U.text(`${Object.keys(rd.votes).length}/${this.players.length} ont voté`, { size: 'sm' }));
        break;
      }
      case 'reveal': {
        const m = rd.gal.length;
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n} · ${c.lead} ${rd.prompt}`, { size: 'sm' })];
        if (m) ui.push(U.gallery(this.galItems(p, { reveal: true }), { cols: phone ? 2 : m <= 4 ? 2 : m <= 6 ? 3 : 4 }));
        if (phone) {
          const g = this.res.gains[p.id] ?? 0;
          ui.push(U.text(g > 0 ? `+${g} points !` : 'Pas de points cette fois…', { size: 'lg', c: g > 0 ? '#ffd166' : '#9aa5b1' }));
        }
        ui.push(U.text(`🎙️ ${this.comment}`, { size: phone ? 'sm' : 'md' }));
        break;
      }
      default:
        ui = [U.text('…', { size: 'md' })];
    }
    return { ...this.base(), ui };
  }
}

export class PhotoSafari extends PhotoVote {
  static meta = {
    id: 'photosafari',
    name: 'Chasse aux photos',
    emoji: '📸',
    tagline: 'Trouve et photographie le défi : le jury vote pour la meilleure !',
    desc: 'Un défi s’affiche (« Prends en photo quelque chose de rond »…). Chacun fouille la pièce et prend sa photo avec son téléphone ! Les photos apparaissent sur la TV sans nom, tout le monde vote pour sa préférée. Les photos ne sont jamais enregistrées : elles disparaissent à la fin de la partie.',
    rules: [
      'Un défi apparaît : prends-le en photo avec ton téléphone (autorise l’appareil photo si on te le demande).',
      'Les photos sont affichées sur la TV, sans nom : vote pour la meilleure (pas la tienne !).',
      'Photo envoyée +100 · chaque vote +300 · la photo la plus votée +500. Aucune photo n’est enregistrée.',
    ],
    min: 2,
    max: 12,
    color: '#26c6da',
    duration: '8 min',
    tags: ['photo', 'drole'],
    bots: true,
  };
  static cfg = { key: 'photosafari', prompts: SAFARI, lead: 'Prends en photo', title: '🔎 Le défi', facing: 'environment', intro: 'safariIntro', note: 'Autorise l’appareil photo de ton téléphone si on te le demande.' };
}

export class PhotoGrimace extends PhotoVote {
  static meta = {
    id: 'photogrimace',
    name: 'Concours de grimaces',
    emoji: '🤪',
    tagline: 'Un selfie, une grimace : fais la meilleure tête !',
    desc: 'Un personnage à imiter s’affiche (« Fais la tête de quelqu’un qui mord dans un citron »…). Prends un selfie avec ta plus belle grimace ! Les selfies sont montrés sans nom sur la TV et tout le monde vote pour le plus drôle. Les photos ne sont jamais enregistrées.',
    rules: [
      'Une situation s’affiche : fais la tête qui va avec et prends un selfie avec ton téléphone.',
      'Les selfies sont affichés sur la TV, sans nom : vote pour le plus drôle (pas le tien !).',
      'Photo envoyée +100 · chaque vote +300 · la grimace la plus votée +500. Aucune photo n’est enregistrée.',
    ],
    min: 2,
    max: 12,
    color: '#ab47bc',
    duration: '8 min',
    tags: ['photo', 'drole'],
    bots: true,
  };
  static cfg = { key: 'photogrimace', prompts: GRIMACE, lead: 'Fais la tête de quelqu’un qui', title: '🤪 La grimace', facing: 'user', intro: 'grimaceIntro', note: 'Autorise l’appareil photo de ton téléphone si on te le demande.' };
}

// =====================================================================================================================
// PHOTO-LÉGENDE : un photographe, des légendes, un vote
// =====================================================================================================================
const WRITE_MS = 40000;

export class PhotoCaption extends PhotoBase {
  static meta = {
    id: 'photolegende',
    name: 'Photo-Légende',
    emoji: '💬',
    tagline: 'Une photo drôle, des légendes, et le public tranche !',
    desc: 'À tour de rôle, un joueur est le photographe : il prend une photo drôle (un objet, une pose, un animal…). Les autres écrivent la légende la plus drôle ! Les légendes sont affichées sans nom et tout le monde vote pour la meilleure. Les photos ne sont jamais enregistrées.',
    rules: [
      'Le photographe prend une photo drôle avec son téléphone.',
      'Les autres écrivent une légende (80 caractères maximum). Les légendes sont anonymes.',
      'Vote pour la légende la plus drôle (pas la tienne !). Chaque vote = +400 pour l’auteur, +100 pour le photographe.',
    ],
    min: 2,
    max: 12,
    color: '#ffa726',
    duration: '8 min',
    tags: ['photo', 'drole'],
    bots: true,
  };

  start() {
    this.n = this.rounds(4);
    const hs = this.humans;
    this.order = shuffle(hs.map((p) => p.id));
    this.hints = this.fresh('photolegende', LEGENDE_HINTS, this.n);
    this.k = -1;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { funny: 0, votes: 0, wins: 0 }]));
    this.nextRound();
  }

  nextRound() {
    this.k++;
    if (this.k >= this.n) return this.podium(this.awardsFrom(this.stats, [['funny', FINALE.awards.funny], ['wins', FINALE.awards.wins], ['votes', FINALE.awards.votes]]));
    this.rd = { ph: this.order[this.k % this.order.length], hint: this.hints[this.k], img: null, caps: {}, gal: [], votes: {} };
    this.phase = 'card';
    this.host = pick(HOST.legendeIntro);
    this.t0 = Date.now();
    this.deadline = this.dl(CARD_MS);
    this.cancelBots();
    this.timer = this.after(CARD_MS, () => this.openShoot());
    this.sfxAll('bell');
    this.upd();
  }

  openShoot() {
    this.phase = 'shoot';
    this.t0 = Date.now();
    this.deadline = this.dl(45000);
    this.timer = this.after(45000, () => this.skipRound());
    this.sfxTo(this.player(this.rd.ph), 'turn');
    this.upd();
  }

  skipRound() {
    if (this.phase !== 'shoot') return;
    this.res = { skipped: true };
    this.comment = `${this.name(this.rd.ph)} n’a pas pris de photo à temps : on passe à la manche suivante !`;
    this.toReveal();
  }

  toReveal() {
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(this.res.skipped ? 4500 : 11000);
    this.timer = this.after(this.res.skipped ? 4500 : 11000, () => this.nextRound());
    this.upd();
  }

  openWrite() {
    this.cancel(this.timer);
    this.phase = 'write';
    this.t0 = Date.now();
    this.deadline = this.dl(WRITE_MS);
    this.timer = this.after(WRITE_MS, () => this.openVote());
    for (const b of this.players.filter((x) => x.bot && x.id !== this.rd.ph)) this.botThink(() => this.setCaption(b, pick(BOT_CAPTIONS)), 6000, 32000);
    this.upd();
  }

  setCaption(p, text) {
    const rd = this.rd;
    if (this.phase !== 'write' || p.id === rd.ph) return;
    const t = cleanText(text, 80);
    if (t.length < 2) return;
    rd.caps[p.id] = t;
    if (!p.bot) this.sfxTo(p, 'click');
    if (this.players.filter((x) => x.id !== rd.ph).every((x) => rd.caps[x.id])) return this.openVote();
    this.upd();
  }

  openVote() {
    if (this.phase !== 'write') return;
    this.cancel(this.timer);
    this.cancelBots();
    const rd = this.rd;
    rd.gal = shuffle(Object.keys(rd.caps)).map((by, k) => ({ k, by, text: rd.caps[by] }));
    if (rd.gal.length < 2) {
      this.res = { votes: rd.gal.map(() => 0), gains: {}, winners: [] };
      if (rd.gal[0]) this.addScore(rd.gal[0].by, 200), (this.res.gains[rd.gal[0].by] = 200);
      this.comment = rd.gal.length ? 'Une seule légende : elle gagne par forfait… et par audace.' : pick(HOST.nobody);
      return this.toReveal();
    }
    this.phase = 'vote';
    this.t0 = Date.now();
    this.deadline = this.dl(VOTE_MS);
    this.timer = this.after(VOTE_MS, () => this.reveal());
    for (const b of this.players.filter((x) => x.bot)) {
      this.botThink(() => {
        const opts = rd.gal.filter((g) => g.by !== b.id);
        if (opts.length) this.vote(b, pick(opts).k);
      }, 3000, 14000);
    }
    this.upd();
  }

  vote(p, k) {
    const rd = this.rd;
    if (this.phase !== 'vote' || rd.votes[p.id] !== undefined || !Number.isInteger(k) || !rd.gal[k] || rd.gal[k].by === p.id) return;
    rd.votes[p.id] = k;
    if (!p.bot) this.sfxTo(p, 'click');
    if (this.players.every((x) => rd.votes[x.id] !== undefined || !rd.gal.some((g) => g.by !== x.id))) return this.reveal();
    this.upd();
  }

  onAct(p, msg) {
    if (!msg || typeof msg !== 'object') return;
    const rd = this.rd;
    if (this.phase === 'shoot' && msg.a === 'photo' && p.id === rd.ph) {
      const id = this.save(msg.img);
      if (!id) return this.sfxTo(p, 'wrong');
      rd.img = id;
      this.sfxTo(p, 'sparkle');
      this.openWrite();
    } else if (this.phase === 'write' && msg.a === 'caption') this.setCaption(p, msg.text);
    else if (this.phase === 'vote' && msg.a === 'item') this.vote(p, Number(msg.k));
  }

  reveal() {
    if (this.phase !== 'vote') return;
    const rd = this.rd;
    const votes = rd.gal.map(() => 0);
    for (const k of Object.values(rd.votes)) votes[k]++;
    const top = Math.max(0, ...votes);
    const gains = {};
    rd.gal.forEach((g, i) => {
      gains[g.by] = votes[i] * 400 + (top > 0 && votes[i] === top ? 300 : 0) + 50;
      this.stats[g.by].votes += votes[i];
      if (top > 0 && votes[i] === top) {
        this.stats[g.by].wins++;
        this.stats[g.by].funny++;
      }
    });
    const total = votes.reduce((a, b) => a + b, 0);
    if (total) gains[rd.ph] = (gains[rd.ph] ?? 0) + total * 100;
    for (const id of Object.keys(rd.votes)) gains[id] = (gains[id] ?? 0) + 50;
    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    const winners = rd.gal.filter((g, i) => top > 0 && votes[i] === top).map((g) => g.by);
    this.res = { votes, gains, winners };
    this.comment = winners.length > 1 ? fill(pick(HOST.tie), { nom: winners.map((w) => this.name(w)).join(' et ') }) : winners.length ? fill(pick(HOST.funny), { nom: this.name(winners[0]) }) : 'Aucun vote : le jury était mort de rire (ou de sommeil).';
    this.sfxAll(winners.length ? 'tada' : 'click');
    this.toReveal();
  }

  view(p) {
    const phone = !!p;
    const rd = this.rd;
    const ph = this.player(rd.ph);
    const isPh = phone && p.id === rd.ph;
    const photo = rd.img ? U.photo(this.src(rd.img), { size: phone ? 'md' : 'lg' }) : null;
    let ui = [];
    switch (this.phase) {
      case 'card':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.text('💬 Photo-Légende', { size: 'md', c: '#ffd166' }), U.text(`📷 Photographe : ${ph?.name ?? '?'}`, { size: 'xl' }), U.text(`🎙️ ${this.host}`, { size: 'sm' }), U.timer()];
        break;
      case 'shoot':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.timer()];
        if (isPh) ui.push(U.text('📷 C’est toi le photographe !', { size: 'lg', c: '#ffd166' }), U.text(`Prends une photo drôle : ${rd.hint}.`, { size: 'md' }), U.camera({ act: 'photo', facing: 'environment', label: '📸 Prendre la photo', note: 'Les autres vont écrire une légende dessus !' }));
        else ui.push(U.text(`📷 ${ph?.name ?? '?'} prépare sa photo…`, { size: phone ? 'lg' : 'xl' }), U.text(`Idée : ${rd.hint}`, { size: 'sm' }), U.text('Prépare ton humour !', { size: 'md', c: '#ffd166' }));
        break;
      case 'write': {
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n} · Écris la légende la plus drôle !`, { size: 'sm' }), U.timer(), photo];
        if (!phone) ui.push(this.who(this.players.filter((x) => x.id !== rd.ph).map((x) => ({ id: x.id, b: rd.caps[x.id] ? '✍️ prête !' : '⌛ cherche…' }))));
        else if (isPh) ui.push(U.text('Les autres écrivent leur légende…', { size: 'md' }), U.text(`${Object.keys(rd.caps).length} légende${Object.keys(rd.caps).length > 1 ? 's' : ''} déjà écrite${Object.keys(rd.caps).length > 1 ? 's' : ''}`, { size: 'sm' }));
        else ui.push(...(rd.caps[p.id] ? [U.text(`✅ Ta légende : « ${rd.caps[p.id]} »`, { size: 'md', c: '#2ec4b6' }), U.text('Tu peux la changer avant la fin du temps.', { size: 'sm' })] : []), U.input({ act: 'caption', ph: 'Ta légende drôle…', max: 80 }));
        break;
      }
      case 'vote':
        ui = [this.chips(), U.text(phone ? (rd.votes[p.id] !== undefined ? '✔ Vote enregistré !' : 'Vote pour la légende la plus drôle !') : '🗳️ Vote sur ton téléphone : la légende la plus drôle !', { size: phone ? 'md' : 'lg', c: '#ffd166' }), U.timer(), photo];
        ui.push(
          U.buttons(
            rd.gal.map((g) => ({ k: g.k, e: String(g.k + 1), t: g.text, c: ['#ef476f', '#4cc9f0', '#ffd166', '#2ec4b6'][g.k % 4], sel: phone && rd.votes[p.id] === g.k, off: phone && (g.by === p.id || (rd.votes[p.id] !== undefined && rd.votes[p.id] !== g.k)) })),
            { cols: phone ? 1 : 2, dense: true },
          ),
        );
        if (!phone) ui.push(U.text(`${Object.keys(rd.votes).length}/${this.players.length} ont voté`, { size: 'sm' }));
        break;
      case 'reveal': {
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' })];
        if (!this.res.skipped) {
          ui.push(photo);
          const order = [...rd.gal].sort((a, b) => this.res.votes[b.k] - this.res.votes[a.k]);
          for (const g of order.slice(0, phone ? 4 : 6)) ui.push(U.text(`« ${g.text} » — ${this.name(g.by)} · ${this.res.votes[g.k]} ❤️ · +${this.res.gains[g.by] ?? 0}`, { size: phone ? 'sm' : 'md', c: this.res.winners.includes(g.by) ? '#ffd166' : undefined }));
          if (phone) {
            const g = this.res.gains[p.id] ?? 0;
            ui.push(U.text(g > 0 ? `+${g} points !` : 'Pas de points cette fois…', { size: 'lg', c: g > 0 ? '#ffd166' : '#9aa5b1' }));
          }
        }
        ui.push(U.text(`🎙️ ${this.comment}`, { size: phone ? 'sm' : 'md' }));
        break;
      }
      default:
        ui = [U.text('…', { size: 'md' })];
    }
    return { ...this.base(), ui: ui.filter(Boolean) };
  }
}

// =====================================================================================================================
// ZOOM MYSTÈRE : une photo en gros plan se « développe », il faut deviner ce que c'est
// =====================================================================================================================
const ZSHOOT_MS = 55000;
const ZGUESS_MS = 40000;
const ZREVEAL_MS = 9000;

export class PhotoZoom extends PhotoBase {
  static meta = {
    id: 'photozoom',
    name: 'Zoom mystère',
    emoji: '🔍',
    tagline: 'Une photo floue qui se précise : devine ce que c’est avant les autres !',
    desc: 'À tour de rôle, un joueur photographie un objet en très gros plan et tape son nom. La photo apparaît très floue sur la TV et se précise peu à peu : les autres tapent leur réponse sur leur téléphone. Plus tu trouves tôt, plus tu gagnes de points ! Les photos ne sont jamais enregistrées.',
    rules: [
      'Le photographe prend un gros plan d’un objet (une texture, un détail…) et tape ce que c’est.',
      'La photo est floue et devient nette peu à peu : tape ta réponse dès que tu as une idée (accents et petites fautes acceptés).',
      'Plus tu trouves tôt, plus tu marques (jusqu’à 1000). Le photographe gagne des points à chaque joueur qui trouve.',
    ],
    min: 2,
    max: 12,
    color: '#5c6bc0',
    duration: '8 min',
    tags: ['photo', 'reflexion'],
    bots: true,
  };

  start() {
    this.n = this.rounds(4);
    this.order = shuffle(this.humans.map((p) => p.id));
    this.k = -1;
    this.stats = Object.fromEntries(this.ids.map((id) => [id, { solved: 0, author: 0 }]));
    this.nextRound();
  }

  nextRound() {
    this.k++;
    if (this.k >= this.n) return this.podium(this.awardsFrom(this.stats, [['solved', FINALE.awards.solved], ['author', FINALE.awards.author]]));
    this.rd = { ph: this.order[this.k % this.order.length], img: null, answer: '', solved: {}, wrong: {} };
    this.phase = 'card';
    this.host = pick(HOST.zoomIntro);
    this.t0 = Date.now();
    this.deadline = this.dl(CARD_MS);
    this.cancelBots();
    this.timer = this.after(CARD_MS, () => this.openShoot());
    this.sfxAll('bell');
    this.upd();
  }

  openShoot() {
    this.phase = 'shoot';
    this.t0 = Date.now();
    this.deadline = this.dl(ZSHOOT_MS);
    this.timer = this.after(ZSHOOT_MS, () => this.skipRound());
    this.sfxTo(this.player(this.rd.ph), 'turn');
    this.upd();
  }

  skipRound() {
    if (this.phase !== 'shoot') return;
    this.res = { skipped: true, rows: [], gains: {} };
    this.comment = `${this.name(this.rd.ph)} n’a pas terminé sa photo mystère à temps : on passe à la suite !`;
    this.toReveal(4500);
  }

  toReveal(ms) {
    this.cancel(this.timer);
    this.cancelBots();
    this.phase = 'reveal';
    this.t0 = Date.now();
    this.deadline = this.dl(ms);
    this.timer = this.after(ms, () => this.nextRound());
    this.upd();
  }

  readyShoot() {
    const rd = this.rd;
    if (!rd.img || !rd.answer) return this.upd();
    this.cancel(this.timer);
    this.phase = 'guess';
    this.t0 = Date.now();
    this.deadline = this.dl(ZGUESS_MS);
    this.timer = this.after(ZGUESS_MS, () => this.reveal());
    for (const b of this.players.filter((x) => x.bot && x.id !== rd.ph)) {
      if (Math.random() < this.byLevel(0.4, 0.65, 0.9)) this.botThink(() => this.solve(b), ZGUESS_MS * 0.3, ZGUESS_MS * 0.92);
    }
    this.sfxAll('whoosh');
    this.upd();
  }

  onAct(p, msg) {
    if (!msg || typeof msg !== 'object') return;
    const rd = this.rd;
    if (this.phase === 'shoot' && p.id === rd.ph) {
      if (msg.a === 'photo') {
        const id = this.save(msg.img);
        if (!id) return this.sfxTo(p, 'wrong');
        rd.img = id;
        this.sfxTo(p, 'sparkle');
        this.readyShoot();
      } else if (msg.a === 'answer') {
        const t = cleanText(msg.text, 40);
        if (norm(t).length < 2) return this.sfxTo(p, 'wrong');
        rd.answer = t;
        this.sfxTo(p, 'click');
        this.readyShoot();
      }
    } else if (this.phase === 'guess' && msg.a === 'guess' && p.id !== rd.ph && !rd.solved[p.id]) {
      if (matches(cleanText(msg.text, 60), rd.answer)) this.solve(p);
      else {
        rd.wrong[p.id] = (rd.wrong[p.id] ?? 0) + 1;
        this.sfxTo(p, 'wrong');
        this.upd();
      }
    }
  }

  solve(p) {
    const rd = this.rd;
    if (this.phase !== 'guess' || rd.solved[p.id] || p.id === rd.ph) return;
    const f = Math.min(1, (Date.now() - this.t0) / ZGUESS_MS);
    rd.solved[p.id] = { t: Date.now() - this.t0, pts: Math.max(300, Math.round(1000 * (1 - 0.7 * f))) };
    this.sfxTo(p, 'tada');
    if (this.players.filter((x) => x.id !== rd.ph).every((x) => rd.solved[x.id])) return this.reveal();
    this.upd();
  }

  reveal() {
    if (this.phase !== 'guess') return;
    const rd = this.rd;
    const gains = {};
    const rows = Object.entries(rd.solved)
      .sort((a, b) => a[1].t - b[1].t)
      .map(([id, s]) => {
        gains[id] = s.pts;
        this.stats[id].solved++;
        return { id, b: `${(s.t / 1000).toFixed(1)} s`, tag: 'trouvé !', gain: s.pts, win: false };
      });
    if (rows[0]) rows[0].win = true;
    const bonus = rows.length * 150;
    if (bonus) {
      gains[rd.ph] = bonus;
      this.stats[rd.ph].author += rows.length;
    }
    for (const x of this.players.filter((q) => q.id !== rd.ph && !rd.solved[q.id])) rows.push({ id: x.id, b: '—', tag: rd.wrong[x.id] ? `${rd.wrong[x.id]} essai${rd.wrong[x.id] > 1 ? 's' : ''} raté${rd.wrong[x.id] > 1 ? 's' : ''}` : 'n’a pas trouvé', gain: 0, dim: true });
    if (bonus) rows.push({ id: rd.ph, b: '📷', tag: 'photographe', gain: bonus });
    for (const [id, g] of Object.entries(gains)) this.addScore(id, g);
    this.res = { rows, gains };
    this.comment = rows.some((r) => r.win) ? fill(pick(HOST.solved), { nom: this.name(rows[0].id) }) : pick(HOST.nosolve);
    this.sfxAll(rows.some((r) => r.win) ? 'tada' : 'wrong');
    this.toReveal(ZREVEAL_MS);
  }

  view(p) {
    const phone = !!p;
    const rd = this.rd;
    const ph = this.player(rd.ph);
    const isPh = phone && p.id === rd.ph;
    let ui = [];
    switch (this.phase) {
      case 'card':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.text('🔍 Zoom mystère', { size: 'md', c: '#ffd166' }), U.text(`📷 Photographe : ${ph?.name ?? '?'}`, { size: 'xl' }), U.text(`🎙️ ${this.host}`, { size: 'sm' }), U.timer()];
        break;
      case 'shoot':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' }), U.timer()];
        if (isPh) {
          ui.push(U.text('📷 À toi de créer le mystère !', { size: 'lg', c: '#ffd166' }), U.text('1. Prends un GROS PLAN d’un objet (un détail, une texture…).', { size: 'sm' }));
          if (rd.img) ui.push(U.photo(this.src(rd.img), { size: 'md' }));
          ui.push(U.camera({ act: 'photo', facing: 'environment', done: !!rd.img, label: rd.img ? '🔄 Reprendre la photo' : '📸 Prendre la photo', note: '' }));
          ui.push(U.text(rd.answer ? `✅ Réponse : « ${rd.answer} »` : '2. Tape ce que c’est (par exemple : « une chaussette »).', { size: 'sm', c: rd.answer ? '#2ec4b6' : undefined }), U.input({ act: 'answer', ph: 'Ce que c’est…', max: 40 }));
        } else ui.push(U.text(`📷 ${ph?.name ?? '?'} prépare un mystère…`, { size: phone ? 'lg' : 'xl' }), U.text('Un gros plan, une réponse secrète : à toi de deviner !', { size: 'md', c: '#ffd166' }));
        break;
      case 'guess': {
        const blur = { t0: this.t0, deadline: this.deadline, px: 26 };
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n} · Qu’est-ce que c’est ?`, { size: 'sm' }), U.timer(), U.photo(this.src(rd.img), { size: 'lg', blur })];
        if (!phone) {
          ui.push(this.who(this.players.filter((x) => x.id !== rd.ph).map((x) => ({ id: x.id, b: rd.solved[x.id] ? '✅ trouvé !' : rd.wrong[x.id] ? `✖ ${rd.wrong[x.id]} essai${rd.wrong[x.id] > 1 ? 's' : ''}` : '🤔 cherche…' }))));
        } else if (isPh) ui.push(U.text(`Ta réponse : « ${rd.answer} »`, { size: 'md', c: '#ffd166' }), U.text(`${Object.keys(rd.solved).length} joueur${Object.keys(rd.solved).length > 1 ? 's' : ''} a${Object.keys(rd.solved).length > 1 ? 'ont' : ''} trouvé`, { size: 'sm' }));
        else if (rd.solved[p.id]) ui.push(U.text(`✅ Trouvé ! +${rd.solved[p.id].pts} points`, { size: 'lg', c: '#2ec4b6' }), U.text('On attend les autres…', { size: 'sm' }));
        else ui.push(U.text(rd.wrong[p.id] ? `✖ Pas ça ! (${rd.wrong[p.id]} essai${rd.wrong[p.id] > 1 ? 's' : ''})` : 'Tape ta réponse dès que tu as une idée :', { size: 'sm', c: rd.wrong[p.id] ? '#ff4d6d' : undefined }), U.input({ act: 'guess', ph: 'Je pense que c’est…', max: 40 }));
        break;
      }
      case 'reveal':
        ui = [this.chips(), U.text(`Manche ${this.k + 1}/${this.n}`, { size: 'sm' })];
        if (this.res.skipped) ui.push(U.text(`🎙️ ${this.comment}`, { size: 'md' }));
        else {
          ui.push(U.photo(this.src(rd.img), { size: 'lg' }), U.text(`C’était : ${rd.answer}`, { size: 'lg', c: '#ffd166' }));
          if (!phone) ui.push(U.rows(this.res.rows.slice(0, 8), { cols: this.res.rows.length > 5 ? 2 : 1 }));
          else {
            const mine = this.res.rows.find((r) => r.id === p.id);
            if (mine) ui.push(U.rows([mine]));
          }
          ui.push(U.text(`🎙️ ${this.comment}`, { size: phone ? 'sm' : 'md' }));
        }
        break;
      default:
        ui = [U.text('…', { size: 'md' })];
    }
    return { ...this.base(), ui: ui.filter(Boolean) };
  }
}
