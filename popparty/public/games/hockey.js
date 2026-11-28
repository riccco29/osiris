import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('hockey', `
.hk{height:100%;display:flex;flex-direction:column;gap:.8rem}
.hk .sc{display:flex;align-items:center;justify-content:center;gap:2rem}
.hk .sc .pl{display:flex;align-items:center;gap:.8rem;font-weight:900;font-size:1.8rem}
.hk .sc .n{font-size:6rem;font-weight:900;line-height:1;min-width:5rem;text-align:center}
.hk .cvw{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.hk canvas{max-width:100%;max-height:100%;aspect-ratio:2/1;border-radius:2rem;box-shadow:0 0 0 .4rem #4cc9f055,0 0 4rem #4cc9f033}
.hk .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-shadow:0 0 1.5rem #000}
.hk .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.hkp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.hkp .pad{position:relative;flex:1;min-height:0;border-radius:1.4rem;background:radial-gradient(circle at 50% 100%,#1d70e366,#0c0c28);border:3px solid var(--c);touch-action:none;overflow:hidden}
.hkp .pad::before{content:'⬆ vers le filet adverse';position:absolute;top:.6rem;left:0;right:0;text-align:center;font-weight:800;opacity:.45}
.hkp .mal{position:absolute;width:5.5rem;height:5.5rem;margin:-2.75rem 0 0 -2.75rem;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff9,var(--c) 55%);box-shadow:0 0 1.5rem var(--c);pointer-events:none}
.hkp .st{text-align:center;font-weight:900;font-size:1.2rem}
`);

let raf = 0;
let cv;
let g;
let cur = null;
let prev = null;
let tArrive = 0;
let colors = ['#4cc9f0', '#ff4d6d'];
let flash = null;
let root;
const lerp = (a, b, t) => a + (b - a) * t;

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  const W = 1600;
  const H = 800;
  g.fillStyle = '#0a1230';
  g.fillRect(0, 0, W, H);
  const grd = g.createRadialGradient(W / 2, H / 2, 50, W / 2, H / 2, 900);
  grd.addColorStop(0, '#173a7a');
  grd.addColorStop(1, '#091431');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  g.strokeStyle = '#ffffff55';
  g.lineWidth = 6;
  g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
  g.beginPath(); g.arc(W / 2, H / 2, 130, 0, 7); g.stroke();
  g.fillStyle = '#ffffff22'; g.beginPath(); g.arc(W / 2, H / 2, 14, 0, 7); g.fill();
  // buts
  g.lineWidth = 10;
  g.strokeStyle = colors[0]; g.beginPath(); g.moveTo(4, 250); g.lineTo(4, 550); g.stroke();
  g.strokeStyle = colors[1]; g.beginPath(); g.moveTo(W - 4, 250); g.lineTo(W - 4, 550); g.stroke();
  if (flash && now - flash.t < 700) {
    g.fillStyle = `rgba(255,255,255,${0.5 * (1 - (now - flash.t) / 700)})`;
    g.fillRect(flash.by === 0 ? W - 200 : 0, 0, 200, H);
  }
  if (cur) {
    const a = Math.min(1.1, (now - tArrive) / 33);
    cur.m.forEach((m, i) => {
      const pm = prev?.m[i];
      const x = pm ? lerp(pm[0], m[0], a) : m[0];
      const y = pm ? lerp(pm[1], m[1], a) : m[1];
      g.save();
      g.shadowColor = colors[i];
      g.shadowBlur = 30;
      const gr = g.createRadialGradient(x - 14, y - 14, 4, x, y, 50);
      gr.addColorStop(0, '#fff');
      gr.addColorStop(0.35, colors[i]);
      gr.addColorStop(1, '#00000088');
      g.fillStyle = gr;
      g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill();
      g.restore();
    });
    const px = prev ? lerp(prev.p[0], cur.p[0], a) : cur.p[0];
    const py = prev ? lerp(prev.p[1], cur.p[1], a) : cur.p[1];
    g.save();
    g.shadowColor = '#fff'; g.shadowBlur = 30;
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(px, py, 26, 0, 7); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(px, py, 14, 0, 7); g.fill();
    g.restore();
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="hk" id="hk"><div class="sc" id="hsc"></div><div class="cvw"><canvas id="hkc" width="1600" height="800"></canvas><div class="ov" id="hov"></div></div></div>';
      cv = $('#hkc', el);
      g = cv.getContext('2d');
      root = $('#hk', el);
      cur = prev = null;
      flash = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'tick') { prev = cur; cur = d; tArrive = performance.now(); }
      else if (e === 'goal') flash = { by: d.by, t: performance.now() };
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = v.ids.map((id) => pm[id]?.color ?? '#fff');
      setHTML($('#hsc', root), `<div class="pl" style="color:${colors[0]}">${avatarHTML(pm[v.ids[0]], 'lg')}${esc(pm[v.ids[0]]?.name ?? '')}</div><div class="n" style="color:${colors[0]}">${v.score[0]}</div><div class="sub h3">premier à ${v.target}</div><div class="n" style="color:${colors[1]}">${v.score[1]}</div><div class="pl" style="color:${colors[1]}">${esc(pm[v.ids[1]]?.name ?? '')}${avatarHTML(pm[v.ids[1]], 'lg')}</div>`);
      const ov = $('#hov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">Prêts ?</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'goal') setHTML(ov, `<div class="h1" style="font-size:6rem">⚽ BUT !</div><div class="h2">${esc(pm[v.ids[v.scorer]]?.name ?? '')}</div>`);
      else if (v.phase === 'over') setHTML(ov, `<div class="h1" style="font-size:5rem">🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !</div>`);
      else setHTML(ov, '');
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="hkp" id="hkp"><div class="st" id="hst"></div><div class="pad" id="hpad"><div class="mal" id="hmal" style="left:50%;top:80%"></div></div></div>';
      root = $('#hkp', el);
      root.style.setProperty('--c', ctx.me?.color ?? '#4cc9f0');
      const pad = $('#hpad', root);
      const mal = $('#hmal', root);
      let last = 0;
      let pending = null;
      let u = 0.5;
      let v = 0.2;
      const send = (force) => {
        const now = performance.now();
        if (force || now - last > 25) { last = now; ctx.send({ a: 'm', u: Math.round(u * 1000) / 1000, v: Math.round(v * 1000) / 1000 }); }
        else if (!pending) pending = setTimeout(() => { pending = null; send(true); }, 28);
      };
      const move = (e) => {
        const r = pad.getBoundingClientRect();
        u = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        v = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)); // 0 = haut (filet), 1 = bas (notre but)
        mal.style.left = `${u * 100}%`;
        mal.style.top = `${v * 100}%`;
        send(false);
      };
      let down = false;
      pad.addEventListener('pointerdown', (e) => { e.preventDefault(); down = true; pad.setPointerCapture(e.pointerId); move(e); });
      pad.addEventListener('pointermove', (e) => down && move(e));
      pad.addEventListener('pointerup', () => (down = false));
      pad.addEventListener('pointercancel', () => (down = false));
    },
    update(v, ctx) {
      const me = ctx.me.id;
      $('#hst', root).textContent = v.phase === 'over' ? (v.winner === me ? '🏆 Victoire !' : '😅 Défaite') : `${v.score[v.side]} - ${v.score[1 - v.side]} • premier à ${v.target}`;
    },
  },
};
