import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('basket', `
.bk{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.bk .cvw{min-height:0;display:flex;align-items:center;justify-content:center}
.bk canvas{height:100%;max-width:100%;aspect-ratio:10/7;border-radius:1.6rem;background:linear-gradient(180deg,#2b2d6e,#14143a)}
.bk .side{display:flex;flex-direction:column;gap:.6rem}
.bk .pr{padding:.5rem .9rem .5rem .5rem;border-radius:1.4rem;background:rgba(255,255,255,.08);font-weight:900;border-left:.5rem solid var(--c)}
.bk .pr.act{background:rgba(255,209,102,.25);outline:.2rem solid var(--yel)}
.bk .pr .top{display:flex;align-items:center;gap:.6rem}
.bk .pr .dots{display:flex;gap:.3rem;margin-top:.3rem;flex-wrap:wrap}
.bk .pr .dots i{font-style:normal;width:1.7rem;height:1.7rem;border-radius:50%;display:grid;place-items:center;font-size:1rem;background:#fff2}
.bk .pr .dots i.s3{background:var(--grn);color:#052}
.bk .pr .dots i.s2{background:var(--teal);color:#032}
.bk .pr .dots i.s1{background:var(--yel);color:#420}
.bk .pr .dots i.s0{background:#ff4d6d55}
.bkp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.bkp .meter{position:relative;flex:1;min-height:0;border-radius:2rem;background:linear-gradient(180deg,#2b2d6e,#14143a);touch-action:none;overflow:hidden}
.bkp .meter .aim{position:absolute;top:0;bottom:0;width:.5rem;margin-left:-.25rem;background:var(--yel);box-shadow:0 0 1.4rem var(--yel)}
.bkp .meter .hoop{position:absolute;top:.6rem;font-size:3rem;margin-left:-1.5rem;filter:drop-shadow(0 .2rem .2rem #000a)}
.bkp .meter .ball{position:absolute;bottom:1.4rem;font-size:4rem;margin-left:-2rem;transition:left .05s}
.bkp .meter .hint{position:absolute;inset:0;display:grid;place-items:center;font-weight:900;font-size:1.3rem;color:#fff8;text-align:center;padding:1rem;pointer-events:none}
`);

let raf = 0;
let g;
let hoop = { base: 0, ph: 0 };
let shot = null; // {x, hx, pts, t, flight, id}
let pmapC = {};
let lastShooter = null;
let root;

const hx = (t) => 500 + Math.sin(t / 900 + hoop.ph) * 300 + Math.sin(t / 370 + hoop.ph * 2) * 90;

function frame() {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  const now = performance.now();
  g.clearRect(0, 0, 1000, 700);
  // tribune
  g.fillStyle = '#ffffff10';
  for (let i = 0; i < 20; i++) g.fillRect(i * 52 + 6, 30 + (i % 3) * 8, 40, 60);
  // sol
  const fl = g.createLinearGradient(0, 560, 0, 700);
  fl.addColorStop(0, '#b3763a');
  fl.addColorStop(1, '#6b3f1a');
  g.fillStyle = fl;
  g.fillRect(0, 580, 1000, 120);
  g.strokeStyle = '#fff8'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 580); g.lineTo(1000, 580); g.stroke();
  const t = clock.now() - hoop.base;
  const x = hx(t);
  // panneau + cercle
  g.fillStyle = '#e8ecff';
  g.fillRect(x - 70, 100, 140, 90);
  g.strokeStyle = '#e63946'; g.lineWidth = 6; g.strokeRect(x - 28, 150, 56, 36);
  g.fillStyle = '#0003'; g.fillRect(x - 70, 190, 140, 6);
  g.strokeStyle = '#ff6b35'; g.lineWidth = 9;
  g.beginPath(); g.ellipse(x, 206, 52, 13, 0, 0, 7); g.stroke();
  g.strokeStyle = '#ffffffaa'; g.lineWidth = 2;
  for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(x + i * 12, 210); g.lineTo(x + i * 7, 275); g.stroke(); }
  // ballon
  if (shot) {
    const k = Math.min(1, (now - shot.t) / shot.flight);
    const bx = shot.x + (shot.hx - shot.x) * k + (shot.pts ? 0 : (shot.x - shot.hx > 0 ? 1 : -1) * 55 * k);
    const by = 560 - (560 - 206) * k - Math.sin(k * Math.PI) * 180;
    const sz = 36 - k * 8;
    g.fillStyle = '#ff8a3c'; g.beginPath(); g.arc(bx, by, sz, 0, 7); g.fill();
    g.strokeStyle = '#6b2a0a'; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(bx - sz, by); g.lineTo(bx + sz, by); g.moveTo(bx, by - sz); g.lineTo(bx, by + sz); g.stroke();
    if (k >= 1) {
      g.font = '900 90px system-ui'; g.textAlign = 'center'; g.fillStyle = shot.pts ? '#06d6a0' : '#ff4d6d';
      g.fillText(shot.pts ? `+${shot.pts}` : 'RATÉ', shot.hx, 90);
    }
  } else if (lastShooter) {
    g.fillStyle = '#ff8a3c'; g.beginPath(); g.arc(500, 548, 36, 0, 7); g.fill();
    g.strokeStyle = '#6b2a0a'; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.moveTo(464, 548); g.lineTo(536, 548); g.moveTo(500, 512); g.lineTo(500, 584); g.stroke();
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bk"><div class="cvw"><canvas id="bkc" width="1000" height="700"></canvas></div><div class="side" id="bks"></div></div>';
      g = $('#bkc', el).getContext('2d');
      root = el;
      shot = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'hoop') hoop = { base: d.base, ph: d.ph };
      else if (e === 'shot') { shot = { ...d, t: performance.now() }; }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      pmapC = pm;
      lastShooter = v.shooter;
      if (v.hoop) hoop = v.hoop;
      if (v.phase === 'aim') shot = null;
      setHTML($('#bks', root), `<div class="h3">🏀 Tir ${Math.min(v.N, Math.floor(v.idx / v.ids.length) + 1)} / ${v.N}</div>${v.ids.map((id) => `<div class="pr ${v.shooter === id ? 'act' : ''}" style="--c:${pm[id]?.color}"><div class="top">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">${v.pts[id]} pts</span></div><div class="dots">${v.shots[id].map((s) => `<i class="s${s}">${s || '✕'}</i>`).join('')}</div></div>`).join('')}${v.phase === 'aim' ? `<div class="h3">${esc(pm[v.shooter]?.name ?? '')} vise… ${cdHTML(v.deadline)}</div>` : ''}`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="bkp" id="bkp"></div>';
      root = $('#bkp', el);
      let x = 500;
      let active = false;
      const mk = () => {
        const m = $('.meter', root);
        if (!m) return;
        const pos = (e) => {
          const r = m.getBoundingClientRect();
          x = Math.max(0, Math.min(1000, ((e.clientX - r.left) / r.width) * 1000));
          $('.aim', m).style.left = `${x / 10}%`;
          $('.ball', m).style.left = `${x / 10}%`;
        };
        m.onpointerdown = (e) => { if (m.dataset.on !== '1') return; active = true; m.setPointerCapture(e.pointerId); pos(e); };
        m.onpointermove = (e) => { if (active) pos(e); };
        m.onpointerup = () => { if (!active) return; active = false; ctx.vibrate(40); ctx.send({ a: 'shoot', x: Math.round(x) }); };
        m.onpointercancel = () => { active = false; };
      };
      root._mk = mk;
      const hloop = () => {
        raf = requestAnimationFrame(hloop);
        const h = $('#bkh', root);
        if (h && hoop.base) h.style.left = `${hx(clock.now() - hoop.base) / 10}%`;
      };
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(hloop);
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    update(v, ctx) {
      if (v.hoop) hoop = v.hoop;
      const me = ctx.me.id;
      const mine = v.shooter === me && v.phase === 'aim';
      const changed = setHTML(root, `<div class="row" style="justify-content:space-between"><b>Tir ${Math.min(v.N, Math.floor(v.idx / v.ids.length) + 1)}/${v.N}</b><span class="pill">🏀 ${v.pts[me]} pts</span></div>
        ${v.phase === 'aim' ? barHTML(v.t0, v.deadline) : ''}
        <div class="tc h3">${mine ? '🎯 Vise et relâche pour tirer !' : v.phase === 'aim' ? `${esc(ctx.pmap[v.shooter]?.name ?? '')} prépare son tir…` : v.res ? (v.res.pts ? `+${v.res.pts} pour ${esc(ctx.pmap[v.res.id]?.name ?? '')} !` : `Raté de ${esc(ctx.pmap[v.res.id]?.name ?? '')}…`) : '…'}</div>
        <div class="meter" data-on="${mine ? 1 : 0}"><div class="hoop" id="bkh">🥅</div><div class="aim" style="left:50%;opacity:${mine ? 1 : 0.15}"></div><div class="ball" style="left:50%">🏀</div><div class="hint">${mine ? 'Glisse le doigt puis relâche' : ''}</div></div>`);
      if (changed) root._mk();
    },
  },
};
