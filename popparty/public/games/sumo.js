import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('sumo', `
.sm2{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.sm2 .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.sm2 canvas{height:100%;max-width:100%;aspect-ratio:1;border-radius:1.4rem;background:radial-gradient(circle,#2a1f5e,#0a0a1f 75%)}
.sm2 .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.sm2 .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.sm2 .side{display:flex;flex-direction:column;gap:.6rem}
.sm2 .pr{display:flex;align-items:center;gap:.6rem;padding:.3rem .9rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.08);font-weight:900;border-left:.5rem solid var(--c)}
.sm2 .pr.dead{opacity:.35;text-decoration:line-through}
.smp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem;position:relative}
.smp .st{text-align:center;font-weight:900;font-size:1.1rem}
.smp .pad{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:space-between;padding:0 .3rem 1rem}
.smp .joy{position:relative;width:11.5rem;height:11.5rem;border-radius:50%;background:rgba(255,255,255,.1);border:3px solid rgba(255,255,255,.25);touch-action:none}
.smp .joy .knob{position:absolute;left:50%;top:50%;width:4.6rem;height:4.6rem;margin:-2.3rem 0 0 -2.3rem;border-radius:50%;background:var(--c);box-shadow:0 .3rem 0 #0006,0 0 1.4rem var(--c)}
.smp .dash{width:9.5rem;height:9.5rem;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#ffb86b,#ff6b35);font-size:2.6rem;box-shadow:0 .5rem 0 #7a3a1a;touch-action:none;user-select:none}
.smp .dash:active{transform:translateY(.4rem);box-shadow:none}
`);

let raf = 0;
let cv;
let g;
let cur = null;
let prev = null;
let tArrive = 0;
let colors = [];
let faces = [];
let fall = {};
let cfg = { C: 500, RING: 400, PR: 42 };
let curRing = 400;
let root;
const lerp = (a, b, t) => a + (b - a) * t;

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  g.clearRect(0, 0, 1000, 1000);
  const { C, PR } = cfg;
  const RING = curRing;
  g.fillStyle = '#00000066';
  g.beginPath(); g.arc(C + 14, C + 26, RING + 22, 0, 7); g.fill();
  const gr = g.createRadialGradient(C, C, 30, C, C, RING + 20);
  gr.addColorStop(0, '#e8c27a');
  gr.addColorStop(1, '#b8863a');
  g.fillStyle = gr;
  g.beginPath(); g.arc(C, C, RING + 16, 0, 7); g.fill();
  g.strokeStyle = '#8a5a1e'; g.lineWidth = 12;
  g.beginPath(); g.arc(C, C, RING + 10, 0, 7); g.stroke();
  g.strokeStyle = '#fff6'; g.lineWidth = 5;
  g.beginPath(); g.arc(C, C, 90, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(C - 60, C); g.lineTo(C + 60, C); g.stroke();
  if (cur) {
    const a = Math.min(1.1, (now - tArrive) / 33);
    for (const t of cur) {
      const [idx, x, y, alive, dashing, cd] = t;
      const p = prev?.find((q) => q[0] === idx);
      let px = p ? lerp(p[1], x, a) : x;
      let py = p ? lerp(p[2], y, a) : y;
      let scale = 1;
      if (!alive) {
        fall[idx] ??= now;
        scale = Math.max(0, 1 - (now - fall[idx]) / 700);
        if (scale <= 0) continue;
      } else delete fall[idx];
      g.save();
      g.translate(px, py);
      g.scale(scale, scale);
      if (dashing) { g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.arc(0, 0, PR + 14, 0, 7); g.stroke(); }
      g.fillStyle = '#0005'; g.beginPath(); g.ellipse(6, 10, PR, PR * 0.9, 0, 0, 7); g.fill();
      g.fillStyle = colors[idx] ?? '#fff'; g.beginPath(); g.arc(0, 0, PR, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
      g.font = `${PR * 1.2}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff';
      g.fillText(faces[idx] ?? '🤼', 0, 3);
      if (alive && cd > 0) { g.fillStyle = '#0008'; g.fillRect(-PR, PR + 8, PR * 2, 8); g.fillStyle = '#ffb703'; g.fillRect(-PR, PR + 8, PR * 2 * (1 - Math.min(20, cd) / 20), 8); }
      g.restore();
    }
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="sm2"><div class="cvw"><canvas id="smc" width="1000" height="1000"></canvas><div class="ov" id="smov"></div></div><div class="side" id="sms"></div></div>';
      cv = $('#smc', el);
      g = cv.getContext('2d');
      root = el;
      cur = prev = null;
      fall = {};
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'round') { cfg = d; fall = {}; cur = prev = null; curRing = d.RING; }
      else if (e === 'tick') { prev = cur; cur = d.p; curRing += (d.r - curRing) * 0.5; tArrive = performance.now(); }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = v.order.map((id) => pm[id]?.color ?? '#fff');
      faces = v.order.map((id) => pm[id]?.avatar ?? '');
      setHTML($('#sms', root), `<div class="h3">🤼 Manche ${v.round} / ${v.R}</div>${v.order.map((id, i) => `<div class="pr ${v.alive[i] || v.phase === 'countdown' ? '' : 'dead'}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">🏆 ${v.wins[id]}</span></div>`).join('')}`);
      const ov = $('#smov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">Prêts ?</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'between') setHTML(ov, `<div class="h1">${v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne la manche !` : 'Match nul'}</div>`);
      else setHTML(ov, '');
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="smp" id="smp"><div class="st" id="smst"></div><div class="pad"><div class="joy" id="joy"><div class="knob" id="knob"></div></div><button class="dash" id="dash">💥</button></div></div>';
      root = $('#smp', el);
      root.style.setProperty('--c', ctx.me?.color ?? '#ff9f1c');
      const st = { x: 0, y: 0 };
      let last = 0;
      let pending = null;
      const push = (force, d = 0) => {
        const now = performance.now();
        if (force || d || now - last > 40) { last = now; ctx.send({ a: 'i', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, d }); }
        else if (!pending) pending = setTimeout(() => { pending = null; push(true); }, 45);
      };
      const joy = $('#joy', root);
      const knob = $('#knob', root);
      const R = 56;
      let active = null;
      const upd = (e) => {
        const r = joy.getBoundingClientRect();
        let dx = e.clientX - (r.left + r.width / 2);
        let dy = e.clientY - (r.top + r.height / 2);
        const m = Math.hypot(dx, dy);
        if (m > R) { dx = (dx / m) * R; dy = (dy / m) * R; }
        knob.style.transform = `translate(${dx}px,${dy}px)`;
        st.x = dx / R;
        st.y = dy / R;
        push(false);
      };
      joy.addEventListener('pointerdown', (e) => { e.preventDefault(); joy.setPointerCapture(e.pointerId); active = e.pointerId; upd(e); });
      joy.addEventListener('pointermove', (e) => { if (active === e.pointerId) upd(e); });
      const end = (e) => { if (active !== e.pointerId) return; active = null; knob.style.transform = ''; st.x = 0; st.y = 0; push(true); };
      joy.addEventListener('pointerup', end);
      joy.addEventListener('pointercancel', end);
      $('#dash', root).addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.vibrate(30); push(true, 1); });
    },
    update(v) {
      $('#smst', root).textContent = v.phase === 'countdown' ? `Manche ${v.round}/${v.R} — en position !` : v.phase === 'between' ? (v.mine ? '🏆 Tu gagnes la manche !' : 'Manche terminée') : `Manche ${v.round}/${v.R} • ${v.alive[v.me] ? 'pousse-les dehors !' : '💀 Tu es tombé'}`;
    },
  },
};
