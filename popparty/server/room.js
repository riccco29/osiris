import { COLORS, AVATARS, uid, cleanText, shuffle, sample } from './util.js';
import { GAMES, CATALOG, CATALOG_BY_ID } from './games/index.js';

const MAX_PLAYERS = 12;
const INTRO_MS = 30000; // 30 s pour lire les règles ; on peut passer (bouton « Prêt » : démarre quand tout le monde est prêt)
const PODIUM_MS = 45000;
const GAINS = [10, 7, 5, 3];
const LENGTHS = { court: 0.6, normal: 1, long: 1.5 };

const BOT_NAMES = [['Robo Zip', '🤖', '#9aa5b1'], ['Robo Bip', '👾', '#7bd88f'], ['Robo Bop', '⚙️', '#f4a261'], ['Robo Zap', '🛸', '#c77dff'], ['Robo Pix', '🔧', '#4cc9f0'], ['Robo Zed', '🧿', '#ffd166']];
function makeBots(n) {
  return Array.from({ length: n }, (_, i) => ({ id: `bot${i + 1}`, name: BOT_NAMES[i][0], avatar: BOT_NAMES[i][1], color: BOT_NAMES[i][2], connected: true, bot: true, points: 0, ws: null }));
}

function send(ws, obj) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj));
}

/** Un salon = un écran TV + des téléphones + une partie en cours (ou le menu). */
export class Room {
  constructor(code, mgr) {
    this.seen = {}; // contenus déjà sortis dans ce salon, par banque (voir fresh)
    this.code = code;
    this.mgr = mgr;
    this.tv = null;
    this.tvToken = uid(16);
    /** Photos prises pendant les jeux photo : gardées en mémoire seulement, jamais écrites sur disque, effacées au retour au menu. */
    this.photos = new Map();
    this.players = new Map();
    this.vipId = null;
    this.mode = 'lobby'; // lobby | intro | game | podium
    this.selected = 'quiz';
    this.length = 'normal';
    this.adult = false; // mode 18+ (jeux marqués adult:true)
    this.botCount = 0; // robots ajoutés aux jeux qui les acceptent
    this.botLevel = 1; // niveau des robots : 0 facile, 1 moyen, 2 difficile
    this.bots = [];
    this.game = null;
    this.gameId = null;
    this.introEnds = 0;
    this.podium = null;
    this.phase = null; // timer intro / podium
    this.rosterDirty = true;
    this.scheduled = false;
    this.lastActive = Date.now();
    this.vipTimer = null;
    this.played = 0;
  }

  // ---------------------------------------------------------------- connexions
  attachTv(ws) {
    if (this.tv && this.tv !== ws) {
      try {
        send(this.tv, { t: 'replaced' });
        this.tv.close();
      } catch {
        /* déjà fermé */
      }
    }
    this.tv = ws;
    ws.role = 'tv';
    ws.room = this;
    ws._ls = null;
    send(ws, {
      t: 'hello',
      role: 'tv',
      code: this.code,
      tvToken: this.tvToken,
      catalog: CATALOG,
      info: this.mgr.info(),
      now: Date.now(),
    });
    this.rosterDirty = true;
    this.push();
    if (this.game && this.mode === 'game') this.safe(() => this.game.onTvSync());
  }

  join(ws, { name, avatar, token }) {
    let p = token ? [...this.players.values()].find((x) => x.token === token) : null;
    if (p) {
      if (p.ws && p.ws !== ws) {
        try {
          send(p.ws, { t: 'replaced' });
          p.ws.close();
        } catch {
          /* déjà fermé */
        }
      }
      p.ws = ws;
      p.connected = true;
      clearTimeout(p.dropTimer);
    } else {
      if (this.players.size >= MAX_PLAYERS) return { error: 'Le salon est complet (12 joueurs max).' };
      let n = cleanText(name, 14) || 'Joueur';
      const taken = new Set([...this.players.values()].map((x) => x.name.toLowerCase()));
      if (taken.has(n.toLowerCase())) {
        let i = 2;
        while (taken.has(`${n} ${i}`.toLowerCase())) i++;
        n = `${n} ${i}`;
      }
      const usedColors = new Set([...this.players.values()].map((x) => x.color));
      const color = COLORS.find((c) => !usedColors.has(c)) ?? COLORS[this.players.size % COLORS.length];
      const usedAv = new Set([...this.players.values()].map((x) => x.avatar));
      let av = AVATARS.includes(avatar) && !usedAv.has(avatar) ? avatar : null;
      av ??= shuffle(AVATARS).find((a) => !usedAv.has(a)) ?? AVATARS[0];
      p = {
        id: uid(6),
        token: uid(18),
        name: n,
        avatar: av,
        color,
        ws,
        connected: true,
        points: 0,
        dropTimer: null,
      };
      this.players.set(p.id, p);
    }
    ws.role = 'player';
    ws.pid = p.id;
    ws.room = this;
    ws._ls = null;
    if (!this.vipId || !this.players.get(this.vipId)?.connected) this.vipId = p.id;
    send(ws, {
      t: 'hello',
      role: 'player',
      id: p.id,
      token: p.token,
      code: this.code,
      catalog: CATALOG,
      now: Date.now(),
    });
    this.rosterDirty = true;
    this.push();
    if (this.game && this.mode === 'game' && this.game.has(p)) {
      this.safe(() => {
        this.game.onRejoin(p);
        this.game.onPlayerSync(p);
      });
    }
    return { player: p };
  }

  onClose(ws) {
    if (ws.role === 'tv') {
      if (this.tv === ws) this.tv = null;
      return;
    }
    const p = this.players.get(ws.pid);
    if (!p || p.ws !== ws) return;
    p.connected = false;
    p.ws = null;
    this.rosterDirty = true;
    const inGame = this.game && this.game.has(p) && this.mode !== 'lobby';
    if (inGame) this.safe(() => this.game.onLeave(p));
    else {
      // Dans le menu, un joueur déconnecté disparaît au bout d'une minute.
      p.dropTimer = setTimeout(() => {
        if (!p.connected && !(this.game && this.game.has(p))) {
          this.players.delete(p.id);
          this.rosterDirty = true;
          this.electVip();
          this.push();
        }
      }, 60000);
    }
    if (this.vipId === p.id) {
      clearTimeout(this.vipTimer);
      this.vipTimer = setTimeout(() => {
        if (!p.connected) {
          this.electVip(true);
          this.push();
        }
      }, 8000);
    }
    this.push();
  }

  electVip(force = false) {
    const cur = this.players.get(this.vipId);
    if (cur?.connected && !force) return;
    const next = [...this.players.values()].find((x) => x.connected);
    if (next) {
      this.vipId = next.id;
      this.rosterDirty = true;
    }
  }

  /**
   * Tire n éléments de la banque sans reposer ceux déjà sortis dans ce salon (même d'un jeu à l'autre).
   * Quand la banque est épuisée, on garde ce qui reste puis on repart à zéro.
   */
  fresh(key, pool, n = 1) {
    const seen = (this.seen[key] ??= new Set());
    const left = pool.filter((x) => !seen.has(x));
    let picked;
    if (left.length >= n) {
      picked = sample(left, n);
    } else {
      seen.clear();
      for (const x of left) seen.add(x);
      picked = [...left, ...sample(pool.filter((x) => !seen.has(x)), n - left.length)];
    }
    for (const x of picked) seen.add(x);
    return shuffle(picked);
  }

  get connectedCount() {
    let n = 0;
    for (const p of this.players.values()) if (p.connected) n++;
    return n;
  }

  // ------------------------------------------------------------------ messages
  onMessage(ws, msg) {
    this.lastActive = Date.now();
    const isTv = ws.role === 'tv';
    const p = isTv ? null : this.players.get(ws.pid);
    if (!isTv && !p) return;
    const admin = isTv || p.id === this.vipId;

    switch (msg.t) {
      case 'ping':
        send(ws, { t: 'pong', now: Date.now(), c: msg.c });
        return;
      case 'react':
        if (!p) return;
        if (typeof msg.e === 'string' && msg.e.length <= 4) {
          const now = Date.now();
          if (now - (p._lastReact ?? 0) < 250) return;
          p._lastReact = now;
          send(this.tv, { t: 'react', id: p.id, e: msg.e });
        }
        return;
      case 'act':
        if (p && this.mode === 'game' && this.game && this.game.has(p)) {
          this.safe(() => this.game.onAct(p, msg.d ?? {}));
        }
        return;
      case 'lobby:select':
        if (admin && this.mode === 'lobby' && CATALOG_BY_ID[msg.game]) {
          this.selected = msg.game;
          this.push();
        }
        return;
      case 'lobby:botlevel':
        if (admin && this.mode === 'lobby') {
          this.botLevel = [0, 1, 2].includes(Number(msg.v)) ? Number(msg.v) : 1;
          this.push();
        }
        return;
      case 'lobby:bots':
        if (admin && this.mode === 'lobby') {
          this.botCount = Math.max(0, Math.min(3, Number(msg.v) || 0));
          this.push();
        }
        return;
      case 'lobby:adult':
        if (admin && this.mode === 'lobby') {
          this.adult = !!msg.v;
          this.push();
        }
        return;
      case 'lobby:length':
        if (admin && this.mode === 'lobby' && LENGTHS[msg.v]) {
          this.length = msg.v;
          this.push();
        }
        return;
      case 'lobby:start':
        if (admin && this.mode === 'lobby') this.startGame();
        return;
      case 'lobby:kick':
        if (admin && this.mode === 'lobby' && msg.id !== this.vipId) {
          const k = this.players.get(msg.id);
          if (k) {
            send(k.ws, { t: 'kicked' });
            try {
              k.ws?.close();
            } catch {
              /* déjà fermé */
            }
            this.players.delete(k.id);
            this.rosterDirty = true;
            this.push();
          }
        }
        return;
      case 'vip:transfer': {
        // Le VIP (ou la TV) passe le rôle à un autre joueur connecté (celui indiqué, sinon le suivant dans la liste).
        if (!admin) return;
        const humans = [...this.players.values()].filter((x) => x.connected);
        const to = msg.to ? this.players.get(msg.to) : humans[(humans.findIndex((x) => x.id === this.vipId) + 1) % humans.length];
        if (!to || !to.connected || to.id === this.vipId) return;
        this.vipId = to.id;
        clearTimeout(this.vipTimer);
        this.rosterDirty = true;
        this.toastAll(`👑 ${to.name} est maintenant le VIP`);
        this.push();
        return;
      }
      case 'game:quit':
        if (admin && this.mode !== 'lobby') this.toLobby();
        return;
      case 'app:quit':
        // Arrêt de l'application Android TV (sinon elle continue en arrière plan) : la page TV demande à l'appli de se fermer.
        if (admin && this.tv) send(this.tv, { t: 'quit' });
        return;
      case 'intro:skip':
        if (admin && this.mode === 'intro') this.beginGame();
        return;
      case 'intro:ready':
        if (this.mode === 'intro' && p) {
          this.ready ??= new Set();
          this.ready.add(p.id);
          this.checkReady();
        }
        return;
      case 'podium:replay':
        if (admin && this.mode === 'podium') {
          this.toLobby();
          this.startGame();
        }
        return;
      case 'podium:menu':
        if (admin && this.mode === 'podium') this.toLobby();
        return;
      default:
    }
  }

  // ----------------------------------------------------------------- cycle jeu
  startGame() {
    const meta = CATALOG_BY_ID[this.selected];
    const parts = [...this.players.values()].filter((p) => p.connected);
    if (!meta) return;
    if (meta.adult && !this.adult) {
      this.toastAll(`${meta.name} est un jeu 18+ : active le mode 18+ dans le menu.`);
      return;
    }
    if (meta.bots) {
      // Jeux « à deux » : des robots complètent si besoin (ou si le VIP en a demandé).
      if (parts.length < 1) return;
      const want = Math.max(this.botCount, meta.min - parts.length, 0);
      const n = Math.max(0, Math.min(want, meta.max - parts.length));
      this.bots = makeBots(n);
      this.participants = [...parts, ...this.bots];
      this.mode = 'intro';
      this.gameId = meta.id;
      this.introEnds = Date.now() + INTRO_MS;
      this.ready = new Set();
      clearTimeout(this.phase);
      this.phase = setTimeout(() => this.beginGame(), INTRO_MS);
      this.rosterDirty = true;
      this.push();
      return;
    }
    this.bots = [];
    if (parts.length < meta.min) {
      this.toastAll(`${meta.name} : il faut au moins ${meta.min} joueurs.`);
      return;
    }
    if (parts.length > meta.max) {
      this.toastAll(`${meta.name} : ${meta.max} joueurs maximum.`);
      return;
    }
    this.participants = parts;
    this.mode = 'intro';
    this.gameId = meta.id;
    this.introEnds = Date.now() + INTRO_MS;
    this.ready = new Set();
    clearTimeout(this.phase);
    this.phase = setTimeout(() => this.beginGame(), INTRO_MS);
    this.rosterDirty = true;
    this.push();
  }

  /** Tout le monde (humains connectés) a appuyé sur « Prêt » → on démarre sans attendre la fin du décompte. */
  checkReady() {
    if (this.mode !== 'intro') return;
    const humans = [...this.players.values()].filter((p) => p.connected);
    if (humans.length && humans.every((p) => this.ready?.has(p.id))) this.beginGame();
    else this.push();
  }

  beginGame() {
    if (this.mode !== 'intro') return;
    clearTimeout(this.phase);
    const Cls = GAMES[this.gameId];
    const parts = (this.participants ?? []).filter((p) => p.bot || this.players.has(p.id));
    this.game = new Cls(this, parts, { factor: LENGTHS[this.length], adult: this.adult, botLevel: this.botLevel });
    this.mode = 'game';
    this.played++;
    this.safe(() => this.game.start());
    this.push();
  }

  gameFinished(ranking, opts = {}) {
    if (this.mode !== 'game') return;
    // Rangs : égalité si même score (sauf si le jeu demande un classement strict).
    const out = [];
    ranking.forEach((r, i) => {
      let rank = i + 1;
      if (!opts.strict && i > 0 && r.score === ranking[i - 1].score && r.score !== undefined) {
        rank = out[i - 1].rank;
      }
      const gain = GAINS[rank - 1] ?? 1;
      out.push({ id: r.id, score: r.score, note: r.note ?? '', rank, gain });
    });
    for (const r of out) {
      const p = this.players.get(r.id);
      if (p) p.points += r.gain;
    }
    this.podium = { game: this.gameId, ranking: out, title: opts.title ?? '', deadline: Date.now() + PODIUM_MS, extra: opts.extra ?? null };
    this.mode = 'podium';
    this.game = null;
    this.rosterDirty = true;
    clearTimeout(this.phase);
    this.phase = setTimeout(() => this.toLobby(), PODIUM_MS);
    this.push();
  }

  /** Enregistre une photo (data URL JPEG) et renvoie son identifiant, ou null si elle est invalide. */
  addPhoto(dataUrl) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl ?? ''));
    if (!m) return null;
    const buf = Buffer.from(m[1], 'base64');
    if (buf.length < 100 || buf.length > 150000 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
    if (this.photos.size >= 80) this.photos.delete(this.photos.keys().next().value);
    const id = uid(10);
    this.photos.set(id, buf);
    return id;
  }

  photoUrl(id) {
    return `/photo/${this.code}/${id}.jpg`;
  }

  toLobby() {
    clearTimeout(this.phase);
    this.photos.clear();
    if (this.game) {
      this.game.destroy();
      this.game = null;
    }
    this.mode = 'lobby';
    this.podium = null;
    this.bots = [];
    this.rosterDirty = true;
    this.push();
  }

  destroy() {
    this.photos.clear();
    clearTimeout(this.phase);
    clearTimeout(this.vipTimer);
    if (this.game) this.game.destroy();
    for (const p of this.players.values()) clearTimeout(p.dropTimer);
  }

  safe(fn) {
    try {
      fn();
    } catch (err) {
      console.error(`[${this.code}] erreur dans le jeu ${this.gameId}:`, err);
    }
  }

  // ------------------------------------------------------------------- envoi
  push() {
    if (this.scheduled) return;
    this.scheduled = true;
    setImmediate(() => {
      this.scheduled = false;
      this.flush();
    });
  }

  rosterMsg() {
    return {
      t: 'roster',
      code: this.code,
      vip: this.vipId,
      mode: this.mode,
      players: [
        ...[...this.players.values()].map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, color: p.color, connected: p.connected, points: p.points })),
        ...(this.mode === 'lobby' ? [] : this.bots.map((b) => ({ id: b.id, name: b.name, avatar: b.avatar, color: b.color, connected: true, points: 0, bot: true }))),
      ],
    };
  }

  screenFor(role, p) {
    const meta = CATALOG_BY_ID[this.selected];
    switch (this.mode) {
      case 'lobby':
        return {
          mode: 'lobby',
          view: { selected: this.selected, length: this.length, adult: this.adult, bots: this.botCount, botLevel: this.botLevel, vip: p?.id === this.vipId, n: this.connectedCount, min: meta.min, max: meta.max },
        };
      case 'intro':
        return { mode: 'intro', game: this.gameId, view: { deadline: this.introEnds, vip: p?.id === this.vipId, ready: p ? !!this.ready?.has(p.id) : false, rn: this.ready?.size ?? 0, rt: [...this.players.values()].filter((x) => x.connected).length } };
      case 'podium':
        return { mode: 'podium', game: this.podium.game, view: { ...this.podium, vip: p?.id === this.vipId } };
      case 'game': {
        if (!this.game) return { mode: 'lobby', view: {} };
        if (role === 'tv') return { mode: 'game', game: this.gameId, view: this.game.tvView() };
        if (!this.game.has(p)) return { mode: 'spectate', game: this.gameId, view: {} };
        return { mode: 'game', game: this.gameId, view: this.game.phoneView(p), vip: p.id === this.vipId };
      }
      default:
        return { mode: 'lobby', view: {} };
    }
  }

  flush() {
    const now = Date.now();
    if (this.rosterDirty) {
      this.rosterDirty = false;
      const r = this.rosterMsg();
      send(this.tv, r);
      for (const p of this.players.values()) send(p.ws, r);
    }
    const emit = (ws, role, p) => {
      if (!ws || ws.readyState !== 1) return;
      let screen;
      try {
        screen = this.screenFor(role, p);
      } catch (err) {
        console.error(`[${this.code}] vue ${role} (${this.gameId}):`, err);
        return;
      }
      const s = JSON.stringify(screen);
      if (ws._ls === s) return;
      ws._ls = s;
      ws.send(`{"t":"screen","now":${now},"s":${s}}`);
    };
    emit(this.tv, 'tv', null);
    for (const p of this.players.values()) emit(p.ws, 'player', p);
  }

  sendEvent(target, player, g, e, d) {
    const msg = { t: 'ev', g, e, d };
    if (target === 'tv') send(this.tv, msg);
    else if (target === 'player') send(player?.ws, msg);
    else if (target === 'players') {
      const s = JSON.stringify(msg);
      for (const p of this.players.values()) if (p.ws?.readyState === 1) p.ws.send(s);
    }
  }

  toast(player, text) {
    if (player) send(player.ws, { t: 'toast', text });
  }
  toastAll(text) {
    send(this.tv, { t: 'toast', text });
    for (const p of this.players.values()) send(p.ws, { t: 'toast', text });
  }
}
