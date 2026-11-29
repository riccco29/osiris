import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

// Client universel des jeux d'arcade « à deux » : le serveur envoie une scène (liste de formes) 25 fois par seconde,
// ce fichier la dessine sur un canvas (TV : les deux aires côte à côte ; téléphone : son aire + ses commandes).
injectCSS('arc', `
.ar{height:100%;display:flex;flex-direction:column;gap:.5rem;min-height:0;position:relative}
.ar-ps{flex:1;min-height:0;display:flex;gap:1.2rem;justify-content:center}
.ar-bx{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;gap:.35rem;max-width:calc(50% - .6rem)}
.ar.sh .ar-bx{max-width:100%}
.ar-hd{display:flex;align-items:center;gap:.6rem;padding:.25rem 1rem .25rem .3rem;border-radius:99px;background:#ffffff14;font-weight:900;font-size:1.5rem;border-left:.45rem solid var(--c)}
.ar-hd .sc{color:var(--yel);margin-left:.4rem}
.ar-cv{flex:1;min-height:0;max-width:100%;width:auto;border-radius:1rem;background:#05061a;box-shadow:0 0 0 .25rem color-mix(in srgb,var(--c) 70%,#000),0 0 2rem color-mix(in srgb,var(--c) 30%,transparent)}
.ar-ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.8rem;pointer-events:none;text-shadow:0 0 1.5rem #000;text-align:center;padding:1rem}
.ar-ov .n{font-size:12rem;font-weight:900;line-height:1;animation:pop .5s}
.ar-ov .t{font-size:3rem;font-weight:900;color:var(--yel)}
.ar-top{text-align:center;font-weight:800;font-size:1.3rem;color:var(--mut)}
.arq{height:100%;display:flex;flex-direction:column;align-items:center;gap:.5rem;min-height:0;position:relative;--c:#4cc9f0}
.arq .ar-ct{width:100%}
.arq .ar-hd{align-self:center;font-size:1.1rem}
.arq .ar-cv{flex:1;min-height:0}
.arq .ar-ov .n{font-size:7rem}.arq .ar-ov .t{font-size:1.8rem}
.ar-ct{flex:none;display:flex;gap:.6rem;height:min(30vh,15rem);touch-action:none;user-select:none;-webkit-user-select:none}
.ar-ct button,.ar-ct .pad{flex:1;border:0;border-radius:1.2rem;background:color-mix(in srgb,var(--c) 55%,#10102c);color:#fff;font-size:3rem;font-weight:900;box-shadow:0 .35rem 0 #0007;touch-action:none}
.ar-ct button:active,.ar-ct button.on{filter:brightness(1.5);transform:translateY(.15rem);box-shadow:0 .15rem 0 #0007}
.ar-ct.dp{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(2,1fr);gap:.4rem}
.ar-ct.dp .u{grid-column:2}.ar-ct.dp .l{grid-column:1;grid-row:2}.ar-ct.dp .d{grid-column:2;grid-row:2}.ar-ct.dp .r{grid-column:3;grid-row:2}
.ar-ct .pad{display:flex;align-items:center;justify-content:center;font-size:1.4rem;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 30%,#10102c),#0c0c28);border:3px solid var(--c)}
.ar-ct.ln button{font-size:1.6rem}
`);

const FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
let K = 2; // résolution interne du canvas (×2 pour rester net ; ×1 en mode léger pour les télés modestes)

let cfg = { w: 400, h: 600, shared: false, ctl: 'tap' };
let root = null;
let role = 'tv';
let myctx = null;
let canv = [];
let gs = [];
let last = null;
let dirty = false;
let raf = 0;
let me = 0;
let built = '';

function draw(g, items) {
  const W = cfg.w;
  const H = cfg.h;
  g.setTransform(K, 0, 0, K, 0, 0);
  g.clearRect(0, 0, W, H);
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const it of items) {
    switch (it[0]) {
      case 'r':
        g.fillStyle = it[5];
        g.fillRect(it[1], it[2], it[3], it[4]);
        break;
      case 'c':
        g.fillStyle = it[4];
        g.beginPath();
        g.arc(it[1], it[2], it[3], 0, 7);
        g.fill();
        break;
      case 'o':
        g.strokeStyle = it[4];
        g.lineWidth = it[5] ?? 2;
        g.beginPath();
        g.arc(it[1], it[2], it[3], 0, 7);
        g.stroke();
        break;
      case 'l':
        g.strokeStyle = it[5];
        g.lineWidth = it[6] ?? 2;
        g.beginPath();
        g.moveTo(it[1], it[2]);
        g.lineTo(it[3], it[4]);
        g.stroke();
        break;
      case 'e':
        g.font = `${it[3]}px ${FONT}`;
        g.fillText(it[4], it[1], it[2]);
        break;
      case 't':
        g.font = `900 ${it[3]}px system-ui,sans-serif`;
        g.fillStyle = it[4];
        g.fillText(it[5], it[1], it[2]);
        break;
      case 'a':
        g.globalAlpha = it[1];
        break;
      default:
    }
  }
  g.globalAlpha = 1;
}

function frame() {
  raf = requestAnimationFrame(frame);
  if (!dirty || !last) return;
  dirty = false;
  if (role === 'phone') {
    if (gs[0]) draw(gs[0], last.p[cfg.shared ? 0 : me] ?? []);
  } else {
    last.p.forEach((items, i) => gs[i] && draw(gs[i], items));
  }
  const hs = root?.querySelectorAll('[data-hud]');
  hs?.forEach((el) => {
    const t = String(last.s[Number(el.dataset.hud)] ?? '');
    if (el.textContent !== t) el.textContent = t;
  });
  const top = root?.querySelector('#artop');
  if (top && top.dataset.v !== String(last.c)) {
    top.dataset.v = String(last.c);
    top.textContent = `⏱️ ${last.c} s`;
  }
}

function box(i, pm, id) {
  const p = pm[id];
  const color = p?.color ?? '#fff';
  return `<div class="ar-bx" style="--c:${color}"><div class="ar-hd">${p ? avatarHTML(p, 'sm') : ''}<span>${esc(p?.name ?? '?')}</span><span class="sc" data-hud="${i}"></span></div><canvas class="ar-cv" width="${cfg.w * K}" height="${cfg.h * K}"></canvas></div>`;
}

function build(v, ctx) {
  const key = JSON.stringify([cfg, role, v.ids]);
  if (key === built) return;
  built = key;
  const pm = ctx.pmap;
  if (role === 'tv') {
    const ids = cfg.shared ? [v.ids[0]] : v.ids;
    setHTML(
      root,
      `<div class="ar ${cfg.shared ? 'sh' : ''}"><div class="ar-top" id="artop"></div><div class="ar-ps">${cfg.shared ? sharedBox(v, pm) : ids.map((id, i) => box(i, pm, id)).join('')}</div><div class="ar-ov" id="arov"></div></div>`,
    );
  } else {
    setHTML(root, `<div class="arq"><div class="ar-hd" id="arme"></div><canvas class="ar-cv" width="${cfg.w * K}" height="${cfg.h * K}"></canvas><div id="arct"></div><div class="ar-ov" id="arov"></div></div>`);
  }
  canv = [...root.querySelectorAll('canvas')];
  gs = canv.map((c) => c.getContext('2d'));
  if (role === 'phone') {
    const p = pm[v.ids[me]];
    const hd = $('#arme', root);
    hd.style.setProperty('--c', p?.color ?? '#4cc9f0');
    hd.innerHTML = `${p ? avatarHTML(p, 'sm') : ''}<span>${esc(p?.name ?? '')}</span><span class="sc" data-hud="${me}"></span>`;
    $('.arq', root).style.setProperty('--c', p?.color ?? '#4cc9f0');
    buildControls(ctx);
  }
}

function sharedBox(v, pm) {
  const a = pm[v.ids[0]];
  const b = pm[v.ids[1]];
  const chip = (p, i) => `<span class="ar-hd" style="--c:${p?.color ?? '#fff'}">${p ? avatarHTML(p, 'sm') : ''}<span>${esc(p?.name ?? '?')}</span><span class="sc" data-hud="${i}"></span></span>`;
  return `<div class="ar-bx" style="--c:#fff"><div style="display:flex;gap:1rem">${chip(a, 0)}${chip(b, 1)}</div><canvas class="ar-cv" width="${cfg.w * K}" height="${cfg.h * K}"></canvas></div>`;
}

function buildControls(ctx) {
  const el = $('#arct', root);
  const send = (m) => {
    ctx.send(m);
  };
  const buzz = () => ctx.vibrate?.(8);
  const ctl = cfg.ctl;
  const hold = (b, down, up) => {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      b.classList.add('on');
      down();
    });
    const rel = () => {
      if (!b.classList.contains('on')) return;
      b.classList.remove('on');
      up?.();
    };
    b.addEventListener('pointerup', rel);
    b.addEventListener('pointercancel', rel);
    b.addEventListener('lostpointercapture', rel);
  };
  if (ctl === 'lr') {
    el.className = 'ar-ct';
    el.innerHTML = '<button>◀</button><button>▶</button>';
    const [l, r] = el.querySelectorAll('button');
    hold(l, () => send({ a: 'dir', d: -1 }), () => send({ a: 'dir', d: 0 }));
    hold(r, () => send({ a: 'dir', d: 1 }), () => send({ a: 'dir', d: 0 }));
  } else if (ctl === 'dpad') {
    el.className = 'ar-ct dp';
    el.innerHTML = '<button class="u">▲</button><button class="l">◀</button><button class="d">▼</button><button class="r">▶</button>';
    for (const [c, d] of [['u', 'u'], ['l', 'l'], ['d', 'd'], ['r', 'r']]) {
      const b = el.querySelector('.' + c);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        buzz();
        send({ a: 'dir', d });
      });
    }
  } else if (ctl === 'lanes') {
    el.className = 'ar-ct ln';
    const cols = ['#ef476f', '#ffd166', '#2ec4b6', '#4cc9f0'];
    el.innerHTML = cols.map((c, i) => `<button style="--c:${c};background:${c}" data-i="${i}"></button>`).join('');
    el.querySelectorAll('button').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        b.classList.add('on');
        buzz();
        send({ a: 'lane', i: Number(b.dataset.i) });
      });
      const off = () => b.classList.remove('on');
      b.addEventListener('pointerup', off);
      b.addEventListener('pointercancel', off);
    });
  } else if (ctl === 'slide') {
    el.className = 'ar-ct';
    el.innerHTML = '<div class="pad">↔ Glisse ton doigt</div>';
    const pad = el.firstElementChild;
    let down = false;
    let lastT = 0;
    const mv = (e) => {
      const r = pad.getBoundingClientRect();
      const v = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      const now = performance.now();
      if (now - lastT > 30) {
        lastT = now;
        send({ a: 'x', v: Math.round(v * 1000) / 1000 });
      }
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      down = true;
      pad.setPointerCapture(e.pointerId);
      mv(e);
    });
    pad.addEventListener('pointermove', (e) => down && mv(e));
    pad.addEventListener('pointerup', () => (down = false));
    pad.addEventListener('pointercancel', () => (down = false));
  } else {
    el.className = 'ar-ct';
    el.innerHTML = '<button style="font-size:2rem">👆 TAPE !</button>';
    const b = el.firstElementChild;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('on');
      buzz();
      send({ a: 'tap' });
    });
    const off = () => b.classList.remove('on');
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
  }
}

function overlay(v) {
  const ov = $('#arov', root);
  if (!ov) return;
  if (v.phase === 'countdown') setHTML(ov, `<div class="t">${esc(v.name ?? '')}</div><div class="n">${cdHTML(v.deadline)}</div>`);
  else if (v.phase === 'over') setHTML(ov, `<div class="t">${v.result?.win == null ? '🤝' : '🏆'} ${esc(v.result?.text ?? 'Fin !')}</div>`);
  else setHTML(ov, '');
}

function common(el, r, ctx) {
  K = document.documentElement.classList.contains('lite') ? 1 : 2;
  role = r;
  myctx = ctx;
  built = '';
  last = null;
  dirty = false;
  el.innerHTML = '<div id="arroot" style="height:100%"></div>';
  root = $('#arroot', el);
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(frame);
}

function onEvent(e, d) {
  if (e === 'tick') {
    last = d;
    dirty = true;
  }
}

export default {
  tv: {
    mount(el, ctx) {
      common(el, 'tv', ctx);
    },
    unmount() {
      cancelAnimationFrame(raf);
      root = null;
    },
    event: onEvent,
    update(v, ctx) {
      if (!root) return;
      cfg = v.cfg;
      build(v, ctx);
      overlay(v);
    },
  },
  phone: {
    mount(el, ctx) {
      common(el, 'phone', ctx);
    },
    unmount() {
      cancelAnimationFrame(raf);
      root = null;
    },
    event: onEvent,
    update(v, ctx) {
      if (!root) return;
      cfg = v.cfg;
      me = Math.max(0, v.side ?? 0);
      build(v, ctx);
      overlay(v);
      void myctx;
    },
  },
};
