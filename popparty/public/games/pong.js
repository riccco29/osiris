import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('pong', `
.pg{height:100%;display:grid;grid-template-columns:1fr 18rem;gap:1.2rem}
.pg .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.pg canvas{height:100%;max-width:100%;aspect-ratio:1/1;border-radius:1rem;box-shadow:0 0 0 .3rem #4cc9f055,0 0 3rem #4cc9f033;background:#05061a}
.pg .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.pg .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.pg .side{display:flex;flex-direction:column;gap:.6rem}
.pg .pr{display:flex;align-items:center;gap:.5rem;padding:.3rem .8rem .3rem .3rem;border-radius:1rem;background:rgba(255,255,255,.07);font-weight:800;border-left:.4rem solid var(--c)}
.pg .pr.dead{opacity:.35;text-decoration:line-through}
.pg .pr small{display:block;font-weight:700;color:var(--mut)}
.pgp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.pgp .st{text-align:center;font-weight:900;font-size:1.1rem}
.pgp .area{flex:1;min-height:0;border-radius:1.4rem;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 25%,#10102c),#0c0c28);border:3px solid var(--c);position:relative;touch-action:none;overflow:hidden}
.pgp .area .hint{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:4rem;opacity:.25;pointer-events:none;font-weight:900}
.pgp .area .pad{position:absolute;background:var(--c);border-radius:99px;box-shadow:0 0 1.5rem var(--c)}
.pgp.dead .area{opacity:.3}
`);

const SIDE_NAME = ['à gauche', 'à droite', 'en haut', 'en bas'];
let raf = 0;
let cv;
let g;
let cfg = { S: 1000, PL: 190, PT: 22, BR: 14 };
let cur = null;
let prev = null;
let tArrive = 0;
let colors = {};
let goals = [];
let root;
let lerp = (a, b, t) => a + (b - a) * t;

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  const { S, PL, PT, BR } = cfg;
  g.fillStyle = '#05061a';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = '#ffffff10';
  g.lineWidth = 3;
  g.setLineDash([16, 16]);
  g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
  g.setLineDash([]);
  if (cur) {
    const a = Math.min(1.1, (now - tArrive) / 33);
    // murs pour les côtés vides / éliminés
    const sidesAlive = new Set(cur.p.filter((p) => p[2] > 0).map((p) => p[0]));
    for (let s = 0; s < 4; s++) {
      if (sidesAlive.has(s)) continue;
      g.fillStyle = '#5a5f86';
      if (s === 0) g.fillRect(0, 0, PT, S);
      if (s === 1) g.fillRect(S - PT, 0, PT, S);
      if (s === 2) g.fillRect(0, 0, S, PT);
      if (s === 3) g.fillRect(0, S - PT, S, PT);
    }
    for (const [side, pos, lives] of cur.p) {
      if (lives <= 0) continue;
      const pp = prev?.p.find((q) => q[0] === side);
      const p = pp ? lerp(pp[1], pos, a) : pos;
      const c = S * (0.1 + 0.8 * p);
      g.save();
      g.shadowColor = colors[side];
      g.shadowBlur = 24;
      g.fillStyle = colors[side] ?? '#fff';
      if (side === 0) g.fillRect(0, c - PL / 2, PT, PL);
      if (side === 1) g.fillRect(S - PT, c - PL / 2, PT, PL);
      if (side === 2) g.fillRect(c - PL / 2, 0, PL, PT);
      if (side === 3) g.fillRect(c - PL / 2, S - PT, PL, PT);
      g.restore();
    }
    cur.b.forEach((b, i) => {
      const pb = prev?.b[i];
      const x = pb ? lerp(pb[0], b[0], a) : b[0];
      const y = pb ? lerp(pb[1], b[1], a) : b[1];
      g.save();
      g.shadowColor = '#fff';
      g.shadowBlur = 30;
      g.globalAlpha = b[2] ? 0.5 + 0.5 * Math.sin(now / 80) : 1;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x, y, BR, 0, 7); g.fill();
      g.restore();
    });
  }
  goals = goals.filter((x) => now - x.t < 500);
  for (const gl of goals) {
    g.fillStyle = `rgba(255,77,109,${0.6 * (1 - (now - gl.t) / 500)})`;
    if (gl.side === 0) g.fillRect(0, 0, 90, S);
    if (gl.side === 1) g.fillRect(S - 90, 0, 90, S);
    if (gl.side === 2) g.fillRect(0, 0, S, 90);
    if (gl.side === 3) g.fillRect(0, S - 90, S, 90);
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="pg"><div class="cvw"><canvas id="pgc" width="1000" height="1000"></canvas><div class="ov" id="pgov"></div></div><div class="side" id="pgs"></div></div>`;
      cv = $('#pgc', el);
      g = cv.getContext('2d');
      root = el;
      cur = prev = null;
      goals = [];
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'init') cfg = d;
      else if (e === 'tick') { prev = cur; cur = d; tArrive = performance.now(); }
      else if (e === 'goal') goals.push({ side: d.side, t: performance.now() });
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = {};
      v.paddles.forEach((p) => (colors[p.side] = pm[p.id]?.color ?? '#fff'));
      setHTML($('#pgs', root), `<div class="h3">🏓 Pong Battle</div>${v.paddles.map((p) => `<div class="pr ${p.lives > 0 ? '' : 'dead'}" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}<div><b>${esc(pm[p.id]?.name ?? '')}</b><small>${SIDE_NAME[p.side]} • ${p.hits} renvois</small></div><span style="margin-left:auto;font-size:1.1rem">${p.lives > 0 ? '❤️'.repeat(p.lives) : '💀'}</span></div>`).join('')}`);
      const ov = $('#pgov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">En position !</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'over') setHTML(ov, '<div class="h1">🏆 Fin du match !</div>');
      else setHTML(ov, '');
    },
  },

  phone: {
    mount(el, ctx) {
      root = null;
      el.innerHTML = `<div class="pgp" id="pgp"><div class="st" id="pst"></div><div class="area" id="parea"><div class="hint" id="phint"></div><div class="pad" id="ppad"></div></div></div>`;
      const wrap = $('#pgp', el);
      wrap.style.setProperty('--c', ctx.me?.color ?? '#4cc9f0');
      const area = $('#parea', wrap);
      let side = 0;
      let last = 0;
      let pending = null;
      let val = 0.5;
      const horizontal = () => side === 2 || side === 3;
      const send = (force) => {
        const now = performance.now();
        if (force || now - last > 33) { last = now; ctx.send({ a: 'p', v: Math.round(val * 1000) / 1000 }); }
        else if (!pending) pending = setTimeout(() => { pending = null; send(true); }, 36);
      };
      const place = () => {
        const pad = $('#ppad', area);
        const r = area.getBoundingClientRect();
        if (horizontal()) { pad.style.cssText = `left:${val * 100}%;top:auto;bottom:${side === 3 ? '6px' : 'auto'};${side === 2 ? 'top:6px;' : ''}width:30%;height:14px;transform:translateX(-50%)`; }
        else { pad.style.cssText = `top:${val * 100}%;left:${side === 0 ? '6px' : 'auto'};${side === 1 ? 'right:6px;' : ''}height:30%;width:14px;transform:translateY(-50%)`; }
        void r;
      };
      const move = (e) => {
        const r = area.getBoundingClientRect();
        val = horizontal() ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
        val = Math.max(0, Math.min(1, val));
        place();
        send(false);
      };
      let down = false;
      area.addEventListener('pointerdown', (e) => { e.preventDefault(); down = true; area.setPointerCapture(e.pointerId); move(e); });
      area.addEventListener('pointermove', (e) => down && move(e));
      area.addEventListener('pointerup', () => (down = false));
      area.addEventListener('pointercancel', () => (down = false));
      wrap._setSide = (s) => { side = s; place(); };
      root = wrap;
    },
    update(v) {
      root._setSide(v.side);
      root.classList.toggle('dead', v.lives <= 0);
      $('#phint', root).textContent = v.side === 0 || v.side === 1 ? '↕' : '↔';
      $('#pst', root).textContent = v.lives > 0 ? `${'❤️'.repeat(v.lives)} • ${v.hits} renvois • côté ${SIDE_NAME[v.side]}` : '💀 Éliminé — regarde la TV';
    },
  },
};
