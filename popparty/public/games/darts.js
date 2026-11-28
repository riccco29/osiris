import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

injectCSS('darts', `
.dt{height:100%;display:grid;grid-template-columns:1fr 22rem;gap:1.4rem}
.dt .cvw{position:relative;display:flex;align-items:center;justify-content:center;min-height:0}
.dt canvas{height:100%;max-width:100%;aspect-ratio:1;border-radius:50%}
.dt .side{display:flex;flex-direction:column;gap:.6rem}
.dt .pr{display:flex;align-items:center;gap:.6rem;padding:.4rem .9rem .4rem .4rem;border-radius:1.2rem;background:rgba(255,255,255,.07);font-weight:900;border:3px solid transparent;border-left:.5rem solid var(--c)}
.dt .pr.turn{border-color:var(--yel);background:#ffd16622}
.dt .pr .rem{margin-left:auto;font-size:2.4rem}
.dt .dd{display:flex;gap:.5rem}
.dt .dd span{flex:1;text-align:center;background:#0006;border-radius:.8rem;padding:.4rem;font-weight:900;font-size:1.2rem;min-height:2.4rem}
.dtp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem;align-items:center}
.dtp canvas{width:100%;max-width:22rem;aspect-ratio:1;border-radius:50%;background:#111}
.dtp .big{width:100%;border:0;border-radius:1.6rem;padding:1.6rem;font-size:2rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .5rem 0 #7a2a1a;touch-action:none;user-select:none}
.dtp .big:active{transform:translateY(.4rem);box-shadow:none}
.dtp .big:disabled{opacity:.35}
`);

let root;
let raf = 0;
let cvs = [];
let view = null;
let dartsDrawn = [];

function drawBoard(g, S, v, showCross) {
  const R = (S / 2) * 0.86;
  const c = S / 2;
  g.clearRect(0, 0, S, S);
  g.fillStyle = '#1a1208';
  g.beginPath(); g.arc(c, c, S / 2, 0, 7); g.fill();
  const k = R / 170;
  const ring = (r0, r1, col, i) => {
    g.fillStyle = col;
    g.beginPath();
    g.arc(c, c, r1 * k, (i * Math.PI) / 10 - Math.PI / 2 - Math.PI / 20, ((i + 1) * Math.PI) / 10 - Math.PI / 2 - Math.PI / 20);
    g.arc(c, c, r0 * k, ((i + 1) * Math.PI) / 10 - Math.PI / 2 - Math.PI / 20, (i * Math.PI) / 10 - Math.PI / 2 - Math.PI / 20, true);
    g.closePath();
    g.fill();
  };
  for (let i = 0; i < 20; i++) {
    const dark = i % 2 === 0;
    const base = dark ? '#151515' : '#f2e6c4';
    const acc = dark ? '#c4161c' : '#1a8a3a';
    ring(15.9, 99, base, i);
    ring(99, 107, acc, i);
    ring(107, 162, base, i);
    ring(162, 170, acc, i);
  }
  g.fillStyle = '#1a8a3a'; g.beginPath(); g.arc(c, c, 15.9 * k, 0, 7); g.fill();
  g.fillStyle = '#c4161c'; g.beginPath(); g.arc(c, c, 6.35 * k, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = `800 ${S * 0.05}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
  SECTORS.forEach((n, i) => { const th = (i * Math.PI) / 10; g.fillText(n, c + Math.sin(th) * R * 1.09, c - Math.cos(th) * R * 1.09); });
  // fléchettes plantées
  for (const d of dartsDrawn) {
    g.save();
    g.translate(c + d.x * k, c + d.y * k);
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, S * 0.012, 0, 7); g.fill(); g.stroke();
    g.strokeStyle = '#ff4d6d'; g.lineWidth = S * 0.01;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(S * 0.05, -S * 0.05); g.stroke();
    g.restore();
  }
  if (showCross && v && v.aim && (v.phase === 'aimx' || v.phase === 'aimy')) {
    const s = (clock.now() - v.aim.t0) / 1000;
    const px = v.aim.A * Math.sin(2 * Math.PI * v.aim.fx * s + v.aim.px);
    const py = v.aim.A * Math.sin(2 * Math.PI * v.aim.fy * s + v.aim.py);
    const x = c + (v.phase === 'aimy' ? v.locked.x : px) * k;
    const y = c + py * k;
    g.strokeStyle = '#ffd166'; g.lineWidth = S * 0.008;
    g.beginPath(); g.arc(x, y, S * 0.04, 0, 7); g.moveTo(x - S * 0.07, y); g.lineTo(x + S * 0.07, y); g.moveTo(x, y - S * 0.07); g.lineTo(x, y + S * 0.07); g.stroke();
    if (v.phase === 'aimy') { g.strokeStyle = '#2ec4b6'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
  }
}

function loop() {
  raf = requestAnimationFrame(loop);
  for (const [cv, big] of cvs) if (cv.isConnected) drawBoard(cv.getContext('2d'), cv.width, view, big);
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="dt" id="dt"><div class="cvw"><canvas id="dtc" width="1000" height="1000"></canvas></div><div class="side" id="dts"></div></div>';
      root = $('#dt', el);
      cvs = [[$('#dtc', el), true]];
      view = null;
      dartsDrawn = [];
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    event(e, d) {
      if (e === 'dart') dartsDrawn.push({ x: d.x, y: d.y });
    },
    update(v, ctx) {
      view = v;
      if (v.darts.length === 0 && (v.phase === 'aimx')) dartsDrawn = [];
      const pm = ctx.pmap;
      setHTML($('#dts', root), `<div class="h3">🎯 ${v.start} → 0</div>${v.order.map((id) => `<div class="pr ${id === v.turn && v.phase !== 'over' ? 'turn' : ''}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span class="rem">${v.rem[id]}</span></div>`).join('')}
        <div class="h3">Fléchettes de ${esc(pm[v.turn]?.name ?? '')} ${['aimx', 'aimy'].includes(v.phase) ? cdHTML(v.deadline) : ''}</div>${['aimx', 'aimy'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}
        <div class="dd">${[0, 1, 2].map((i) => `<span>${v.darts[i] ? esc(v.darts[i].label) : '—'}</span>`).join('')}</div>
        <div class="sub" style="font-size:1.1rem;font-weight:800">${esc(v.log ?? '')}</div>${v.phase === 'over' ? `<div class="h1">🏆 ${esc(pm[v.winner]?.name ?? '')}</div>` : ''}`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="dtp" id="dtp"><div class="row" style="justify-content:space-between;width:100%"><b id="dst"></b><b id="drm"></b></div><canvas id="dpc" width="500" height="500"></canvas><div class="sub tc" id="dhint"></div><button class="big" id="dtap">TIRER</button></div>';
      root = $('#dtp', el);
      cvs = [[$('#dpc', el), true]];
      view = null;
      dartsDrawn = [];
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
      $('#dtap', root).addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.vibrate(25); ctx.send({ a: 'tap', t: ctx.clock.now() }); });
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    event(e, d) {
      if (e === 'dart') dartsDrawn.push(d);
    },
    update(v, ctx) {
      view = v;
      const me = ctx.me.id;
      const mine = v.turn === me && ['aimx', 'aimy'].includes(v.phase);
      if (v.darts.length === 0 && v.phase === 'aimx') dartsDrawn = v.darts.map((d) => ({ x: d.x, y: d.y }));
      else dartsDrawn = v.darts.map((d) => ({ x: d.x, y: d.y }));
      $('#dst', root).textContent = v.phase === 'over' ? (v.winner === me ? '🏆 Victoire !' : '😅 Fin') : v.turn === me ? '🎯 À toi !' : `Tour de ${ctx.pmap[v.turn]?.name ?? ''}`;
      $('#drm', root).textContent = `Reste : ${v.rem[me]}`;
      const btn = $('#dtap', root);
      btn.disabled = !mine;
      btn.textContent = mine ? (v.phase === 'aimx' ? '⏸ FIGER LE CÔTÉ' : '🎯 FIGER LA HAUTEUR') : v.phase === 'thrown' ? '…' : 'Patiente';
      $('#dhint', root).textContent = v.log ?? '';
    },
  },
};
