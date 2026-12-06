// Bibliothèque commune TV + manette : WebSocket, horloge serveur, sons, composants UI.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Mode léger : pas de 3D, effets réduits, musique coupée par défaut. Pour les télés à peu de mémoire.
 * Ordre de priorité : choix de l'utilisateur (touche L sur la TV, mémorisé) > conseil de l'appli Android
 * (?liteHint=1 quand la télé a peu de RAM) > mémoire annoncée par le navigateur (≤ 1 Go).
 */
export const LITE = (() => {
  try {
    const saved = localStorage.getItem('pp_lite');
    if (saved === '1' || saved === '0') return saved === '1';
    const hint = new URLSearchParams(location.search).get('liteHint');
    if (hint === '1' || hint === '0') return hint === '1';
  } catch { /* stockage indisponible */ }
  return typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 1;
})();
if (LITE) document.documentElement.classList.add('lite');
/** Bascule le mode léger (mémorisé) et recharge la page. */
export function toggleLite() {
  try { localStorage.setItem('pp_lite', LITE ? '0' : '1'); } catch { /* ignoré */ }
  location.reload();
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ------------------------------------------------------------------ horloge
export const clock = {
  offset: 0,
  now() {
    return Date.now() + this.offset;
  },
  sync(serverNow) {
    if (typeof serverNow === 'number') this.offset = serverNow - Date.now();
  },
};

// ---------------------------------------------------------------- connexion
/**
 * WebSocket avec reconnexion automatique.
 * handlers : { open(), message(msg), close() } ; link.send(obj)
 */
export function createLink(handlers) {
  let ws = null;
  let retry = 0;
  let closed = false;
  let pingTimer = null;
  const queue = [];
  const link = {
    connected: false,
    send(obj) {
      const s = JSON.stringify(obj);
      if (ws && ws.readyState === 1) ws.send(s);
      else if (queue.length < 50) queue.push(s);
    },
    close() {
      closed = true;
      ws?.close();
    },
  };
  function open() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => {
      retry = 0;
      link.connected = true;
      handlers.open?.();
      while (queue.length) ws.send(queue.shift());
      clearInterval(pingTimer);
      pingTimer = setInterval(() => link.send({ t: 'ping', c: Date.now() }), 8000);
    };
    ws.onmessage = (ev) => {
      let msg;
      try {
        msg = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (msg.t === 'pong') {
        // Compense la moitié de l'aller-retour.
        const rtt = Date.now() - (msg.c ?? Date.now());
        clock.sync(msg.now + rtt / 2);
        return;
      }
      if (msg.now) clock.sync(msg.now);
      handlers.message?.(msg);
    };
    ws.onclose = () => {
      link.connected = false;
      clearInterval(pingTimer);
      handlers.close?.();
      if (closed) return;
      retry++;
      setTimeout(open, Math.min(500 * retry, 4000));
    };
    ws.onerror = () => {};
  }
  open();
  return link;
}

// -------------------------------------------------------------------- sons
let audioCtx = null;
let muted = false;
try {
  muted = localStorage.getItem('pp_muted') === '1';
} catch {
  /* stockage indisponible */
}
function ac() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}
/** Contexte audio partagé (utilisé par le moteur de musique). */
export function getAudio() {
  return ac();
}
function tone(freq, dur, { type = 'sine', vol = 0.15, delay = 0, slide = 0 } = {}) {
  const a = ac();
  if (!a || muted) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
function noise(dur, { vol = 0.2, delay = 0 } = {}) {
  const a = ac();
  if (!a || muted) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource();
  const g = a.createGain();
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(g).connect(a.destination);
  s.start(a.currentTime + delay);
}
const SFX = {
  tick: () => tone(880, 0.06, { type: 'square', vol: 0.06 }),
  tock: () => tone(520, 0.06, { type: 'square', vol: 0.06 }),
  pop: () => tone(520, 0.12, { type: 'triangle', slide: 500, vol: 0.18 }),
  ok: () => {
    tone(660, 0.12, { type: 'triangle' });
    tone(990, 0.2, { type: 'triangle', delay: 0.1 });
  },
  bad: () => {
    tone(220, 0.25, { type: 'sawtooth', slide: -120, vol: 0.12 });
  },
  buzz: () => tone(140, 0.35, { type: 'sawtooth', vol: 0.14 }),
  ding: () => tone(1318, 0.5, { type: 'sine', vol: 0.18 }),
  start: () => {
    tone(440, 0.15, { type: 'square', vol: 0.08 });
    tone(660, 0.15, { type: 'square', vol: 0.08, delay: 0.15 });
    tone(880, 0.3, { type: 'square', vol: 0.08, delay: 0.3 });
  },
  win: () => {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, { type: 'triangle', delay: i * 0.12 }));
  },
  boom: () => {
    noise(0.6, { vol: 0.35 });
    tone(90, 0.5, { type: 'sawtooth', slide: -60, vol: 0.2 });
  },
  shoot: () => tone(900, 0.08, { type: 'square', slide: -600, vol: 0.06 }),
  hit: () => noise(0.12, { vol: 0.2 }),
  whoosh: () => tone(300, 0.25, { type: 'sine', slide: 600, vol: 0.08 }),
  moon: () => {
    tone(330, 0.8, { type: 'sine', vol: 0.1 });
    tone(247, 1.0, { type: 'sine', vol: 0.1, delay: 0.2 });
  },
  sun: () => {
    tone(523, 0.3, { type: 'triangle', vol: 0.12 });
    tone(784, 0.5, { type: 'triangle', vol: 0.12, delay: 0.2 });
  },
  // ---- nouveaux sons (jeux à deux, interface, train…)
  click: () => tone(1200, 0.03, { type: 'square', vol: 0.03 }),
  place: () => {
    tone(180, 0.08, { type: 'triangle', slide: -80, vol: 0.2 });
    noise(0.04, { vol: 0.08 });
  },
  flip: () => {
    noise(0.05, { vol: 0.1 });
    tone(700, 0.05, { type: 'triangle', vol: 0.08, delay: 0.03 });
  },
  coin: () => {
    tone(988, 0.07, { type: 'square', vol: 0.07 });
    tone(1319, 0.28, { type: 'square', vol: 0.07, delay: 0.07 });
  },
  laser: () => tone(1500, 0.18, { type: 'sawtooth', slide: -1300, vol: 0.06 }),
  zap: () => tone(1000, 0.15, { type: 'sawtooth', slide: -700, vol: 0.06 }),
  jump: () => tone(280, 0.18, { type: 'square', slide: 420, vol: 0.07 }),
  eat: () => tone(600, 0.06, { type: 'square', slide: 300, vol: 0.07 }),
  splash: () => {
    noise(0.35, { vol: 0.18 });
    tone(300, 0.3, { type: 'sine', slide: -200, vol: 0.08 });
  },
  whistle: () => {
    tone(1800, 0.25, { type: 'sine', slide: 600, vol: 0.1 });
    tone(2400, 0.2, { type: 'sine', vol: 0.08, delay: 0.22 });
  },
  fanfare: () => {
    [523, 523, 523, 659, 784, 659, 784, 1046].forEach((f, i) => tone(f, i < 3 ? 0.12 : 0.28, { type: 'square', vol: 0.07, delay: i * 0.13 }));
  },
  lose: () => {
    [392, 349, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.14, delay: i * 0.22, slide: i === 3 ? -80 : 0 }));
  },
  tada: () => {
    [523, 659, 784].forEach((f, i) => tone(f, 0.18, { type: 'triangle', delay: i * 0.1 }));
    tone(1046, 0.6, { type: 'triangle', vol: 0.18, delay: 0.32 });
  },
  drum: () => {
    for (let i = 0; i < 8; i++) noise(0.05, { vol: 0.14, delay: i * 0.07 });
  },
  swoosh: () => {
    noise(0.2, { vol: 0.1 });
    tone(500, 0.2, { type: 'sine', slide: -300, vol: 0.05 });
  },
  bubble: () => tone(400, 0.12, { type: 'sine', slide: 600, vol: 0.12 }),
  bell: () => {
    tone(1568, 0.7, { type: 'sine', vol: 0.12 });
    tone(2349, 0.5, { type: 'sine', vol: 0.06 });
  },
  beep: () => tone(660, 0.12, { type: 'square', vol: 0.07 }),
  go: () => tone(1320, 0.35, { type: 'square', vol: 0.09 }),
  clap: () => {
    for (let i = 0; i < 6; i++) noise(0.04, { vol: 0.18, delay: i * 0.05 });
  },
  sparkle: () => [1568, 1976, 2349, 3136].forEach((f, i) => tone(f, 0.15, { type: 'sine', vol: 0.06, delay: i * 0.05 })),
  cash: () => {
    tone(1500, 0.06, { type: 'square', vol: 0.06 });
    tone(2000, 0.3, { type: 'square', vol: 0.06, delay: 0.07 });
  },
  chug: () => {
    noise(0.07, { vol: 0.12 });
    noise(0.07, { vol: 0.12, delay: 0.16 });
  },
  horn: () => {
    tone(330, 0.5, { type: 'sawtooth', vol: 0.09 });
    tone(392, 0.5, { type: 'sawtooth', vol: 0.07, delay: 0.05 });
  },
  thud: () => tone(80, 0.2, { type: 'sine', slide: -30, vol: 0.3 }),
  wood: () => {
    tone(900, 0.04, { type: 'square', vol: 0.08 });
    tone(600, 0.06, { type: 'triangle', vol: 0.1, delay: 0.02 });
  },
  dice: () => {
    for (let i = 0; i < 5; i++) noise(0.04, { vol: 0.12, delay: i * 0.06 });
    tone(500, 0.06, { type: 'triangle', vol: 0.1, delay: 0.32 });
  },
  crash: () => {
    noise(0.5, { vol: 0.3 });
    tone(120, 0.4, { type: 'sawtooth', slide: -80, vol: 0.15 });
  },
  wrong: () => tone(160, 0.22, { type: 'square', vol: 0.09 }),
  turn: () => {
    tone(880, 0.07, { type: 'triangle', vol: 0.1 });
    tone(1320, 0.1, { type: 'triangle', vol: 0.1, delay: 0.08 });
  },
};
// Notes pour les jeux musicaux (Simon) : do, mi, sol, do aigu.
export const NOTES = [329.6, 261.6, 392.0, 523.3];

/** Notes : [[hauteur en demi-tons depuis le La 440 Hz, durée en temps], …] ; hauteur null = silence. */
const midiHz = (n) => 440 * 2 ** (n / 12);
export const sfx = {
  /** Joue une mélodie (liste de [demi-tons par rapport au La 440, durée en temps]) au tempo bpm. Renvoie sa durée en ms. */
  melody(notes, bpm = 110) {
    try {
      if (!Array.isArray(notes)) return 0;
      const beat = 60 / Math.max(40, Math.min(220, Number(bpm) || 110));
      let t = 0.05;
      for (const [n, d] of notes.slice(0, 200)) {
        const dur = Math.max(0.05, Number(d) || 1) * beat;
        if (n !== null && n !== undefined) {
          tone(midiHz(Number(n)), dur * 0.92, { type: 'triangle', vol: 0.22, delay: t });
          tone(midiHz(Number(n)) * 2, dur * 0.6, { type: 'sine', vol: 0.05, delay: t });
        }
        t += dur;
      }
      return Math.round(t * 1000);
    } catch {
      return 0;
    }
  },
  play(name, arg) {
    try {
      if (name === 'note') tone(NOTES[arg % 4], 0.35, { type: 'triangle', vol: 0.2 });
      else SFX[name]?.();
    } catch {
      /* audio indisponible */
    }
  },
  unlock() {
    ac();
  },
  get muted() {
    return muted;
  },
  setMuted(v) {
    muted = v;
    try {
      localStorage.setItem('pp_muted', v ? '1' : '0');
    } catch {
      /* ignoré */
    }
  },
};

export function vibrate(p) {
  try {
    navigator.vibrate?.(p);
  } catch {
    /* ignoré */
  }
}

// --------------------------------------------------------------------- UI
export function setHTML(el, html) {
  if (el._html === html) return false;
  el._html = html;
  // Si le joueur est en train de taper dans un champ, on le retrouve après le rendu (texte, focus, curseur conservés)
  const a = document.activeElement;
  let keep = null;
  if (a && a !== document.body && el.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'range' && (a.id || a.dataset.i !== undefined)) {
    keep = { id: a.id, i: a.dataset.i, tag: a.tagName.toLowerCase(), v: a.value, s: a.selectionStart, e: a.selectionEnd };
  }
  el.innerHTML = html;
  if (keep) {
    const n = keep.id ? el.querySelector(`#${CSS.escape(keep.id)}`) : el.querySelector(`${keep.tag}[data-i="${keep.i}"]`);
    if (n && !n.disabled) {
      if (keep.v && n.value !== keep.v) n.value = keep.v;
      n.focus({ preventScroll: true });
      try { n.setSelectionRange(keep.s, keep.e); } catch { /* type sans sélection */ }
    }
  }
  return true;
}

export const avatarHTML = (p, cls = '') =>
  `<span class="av ${cls}" style="--c:${p?.color ?? '#888'}">${esc(p?.avatar ?? '❔')}</span>`;

export const chipHTML = (p, extra = '') =>
  `<span class="chip" style="--c:${p?.color ?? '#888'}">${avatarHTML(p)}<b>${esc(p?.name ?? '?')}</b>${extra}</span>`;

/** Compte à rebours en secondes, mis à jour automatiquement. */
export const cdHTML = (deadline, cls = '') => `<span class="cd ${cls}" data-dl="${deadline}"></span>`;
/** Barre de progression qui se vide jusqu'à l'échéance. */
export const barHTML = (start, end, cls = '') =>
  `<div class="timebar ${cls}"><i class="cdbar" data-s="${start}" data-e="${end}"></i></div>`;

/** Classement : rows = [{id, score, ...}] ; players = map id → joueur */
export function boardHTML(rows, pmap, { unit = '', max = 8, hl = null, fmt } = {}) {
  const top = Math.max(1, ...rows.map((r) => r.score ?? 0));
  return `<div class="board">${rows
    .slice(0, max)
    .map((r, i) => {
      const p = pmap[r.id];
      if (!p) return '';
      const w = Math.max(4, ((r.score ?? 0) / top) * 100);
      return `<div class="brow ${hl === r.id ? 'me' : ''}" style="--c:${p.color}">
        <span class="rk">${i + 1}</span>${avatarHTML(p)}<b class="nm">${esc(p.name)}</b>
        <span class="bar"><i style="width:${w}%"></i></span>
        <span class="sc">${fmt ? fmt(r) : (r.score ?? 0) + unit}</span></div>`;
    })
    .join('')}</div>`;
}

let tickerStarted = false;
export function startTicker() {
  if (tickerStarted) return;
  tickerStarted = true;
  setInterval(() => {
    const now = clock.now();
    for (const el of document.querySelectorAll('.cd')) {
      const dl = Number(el.dataset.dl);
      const s = Math.max(0, Math.ceil((dl - now) / 1000));
      const t = String(s);
      if (el._t !== t) {
        el._t = t;
        el.textContent = t;
        el.classList.toggle('low', s <= 5);
        // Sur la TV : petit bip pendant les 3 dernières secondes du premier minuteur de l'écran.
        if (s >= 1 && s <= 3 && el === document.querySelector('.tvwrap .cd')) sfx.play('beep');
      }
    }
    for (const el of document.querySelectorAll('.cdbar')) {
      const s = Number(el.dataset.s);
      const e = Number(el.dataset.e);
      const f = clamp((e - now) / Math.max(1, e - s), 0, 1);
      el.style.transform = `scaleX(${f})`;
      el.classList.toggle('low', f < 0.25);
    }
  }, 100);
}

export function toast(text, ms = 2800) {
  let host = document.getElementById('toasts');
  if (!host) {
    host = document.createElement('div');
    host.id = 'toasts';
    document.body.appendChild(host);
  }
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = text;
  host.appendChild(d);
  setTimeout(() => d.classList.add('out'), ms);
  setTimeout(() => d.remove(), ms + 400);
}

export const ui = { esc, setHTML, avatarHTML, chipHTML, cdHTML, barHTML, boardHTML, clamp, lerp, toast };

/** Charge dynamiquement le module client d'un jeu. */
const modCache = new Map();
export function loadGame(id) {
  if (!modCache.has(id)) modCache.set(id, import(`/games/${id}.js?v=${window.PP_VERSION ?? 1}`).then((m) => m.default));
  return modCache.get(id);
}

/** Injecte une feuille de style propre à un jeu (une seule fois). */
export function injectCSS(id, css) {
  if (document.getElementById(`css-${id}`)) return;
  const s = document.createElement('style');
  s.id = `css-${id}`;
  s.textContent = css;
  document.head.appendChild(s);
}

export const SHAPES = ['▲', '◆', '●', '■'];
export const CHOICE_COLORS = ['#ff4d6d', '#4cc9f0', '#ffd166', '#2ec4b6'];

/** Style commun aux jeux à 4 réponses colorées (Quiz, Cerveau turbo…). */
export const CHOICE_CSS = `
.ch-opts{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
.ch-opt{--c:#fff;display:flex;align-items:center;gap:1rem;padding:1.1rem 1.4rem;border-radius:1.1rem;background:color-mix(in srgb,var(--c) 70%,#10102c);font-size:2rem;font-weight:900;position:relative;transition:opacity .3s,transform .3s;box-shadow:0 .35rem 0 color-mix(in srgb,var(--c) 40%,#000)}
.ch-opt .sh{font-size:2.2rem;opacity:.9;flex:none;width:2.6rem;text-align:center}
.ch-opt .tx{flex:1;line-height:1.1}
.ch-opt .ct{font-size:1.6rem;background:#0006;border-radius:99px;padding:.1rem .8rem;min-width:3rem;text-align:center}
.ch-opt.wrong{opacity:.28;transform:scale(.97)}
.ch-opt.right{outline:.4rem solid #fff;transform:scale(1.03);box-shadow:0 0 3rem var(--c)}
.ch-opt.right::after{content:'✔';position:absolute;right:-.8rem;top:-.9rem;background:#fff;color:#0b0;border-radius:50%;width:2.6rem;height:2.6rem;display:grid;place-items:center;font-size:1.7rem}
.ch-phone{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:.7rem;flex:1;min-height:0}
.ch-btn{--c:#fff;border:0;border-radius:1.2rem;color:#fff;background:var(--c);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3rem;padding:.6rem;font-weight:900;font-size:1.1rem;box-shadow:0 .4rem 0 color-mix(in srgb,var(--c) 50%,#000);text-shadow:0 1px 0 #0005;line-height:1.1}
.ch-btn .sh{font-size:2.8rem}
.ch-btn:active{transform:translateY(.3rem);box-shadow:none}
.ch-btn.off{opacity:.3}
.ch-btn.sel{outline:.3rem solid #fff}
`;
