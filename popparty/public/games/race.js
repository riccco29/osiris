import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('race', `
.rc{height:100%;display:grid;grid-template-columns:1fr 18rem;gap:1.2rem}
.rc .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.rc canvas{max-width:100%;max-height:100%;aspect-ratio:16/9;border-radius:1rem;background:#16301f;box-shadow:0 0 0 .3rem #ff4d6d55,0 0 3rem #ff4d6d33}
.rc .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.rc .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.rc .side{display:flex;flex-direction:column;gap:.6rem}
.rc .pr{display:flex;align-items:center;gap:.6rem;padding:.3rem .9rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.08);font-weight:900;border-left:.6rem solid var(--c);font-size:1.15rem}
.rc .pr .rk{font-size:1.5rem;width:1.8rem;text-align:center}
.rcp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.rcp .st{text-align:center;font-weight:900;font-size:1.1rem}
.rcp .ctl{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr auto;gap:.8rem}
.rcp .ctl button{border:0;border-radius:1.6rem;font-size:5rem;font-weight:900;color:#fff;background:color-mix(in srgb,var(--c) 70%,#10102c);box-shadow:0 .5rem 0 color-mix(in srgb,var(--c) 40%,#000);touch-action:none;user-select:none}
.rcp .ctl button:active,.rcp .ctl button.on{transform:translateY(.4rem);box-shadow:none;filter:brightness(1.3)}
.rcp .ctl .nitro{grid-column:1 / 3;font-size:2rem;padding:1.4rem;background:linear-gradient(90deg,#ff9f1c,#ff4d6d);box-shadow:0 .5rem 0 #7a2a1a}
.rcp .ctl .nitro:disabled{opacity:.4}
`);

let raf = 0;
let cv;
let g;
let track = null;
let cur = null;
let prev = null;
let tArrive = 0;
let colors = {};
let names = {};
let root;
let trail = [];

const lerp = (a, b, t) => a + (b - a) * t;
function lerpAng(a, b, t) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  g.fillStyle = '#16301f';
  g.fillRect(0, 0, 1600, 900);
  // herbe rayée
  g.fillStyle = '#1a3a25';
  for (let x = 0; x < 1600; x += 160) g.fillRect(x, 0, 80, 900);
  if (!track) return;
  const path = () => { g.beginPath(); track.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  g.lineJoin = 'round';
  g.lineCap = 'round';
  path(); g.strokeStyle = '#e8e8f0'; g.lineWidth = track.half * 2 + 26; g.stroke();
  path(); g.strokeStyle = '#d62839'; g.lineWidth = track.half * 2 + 26; g.setLineDash([26, 26]); g.stroke(); g.setLineDash([]);
  path(); g.strokeStyle = '#3b3d4a'; g.lineWidth = track.half * 2; g.stroke();
  path(); g.strokeStyle = '#ffffff55'; g.lineWidth = 4; g.setLineDash([28, 36]); g.stroke(); g.setLineDash([]);
  // ligne de départ
  const st = track.start;
  g.save(); g.translate(st.x, st.y); g.rotate(st.ang + Math.PI / 2);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#111'; g.fillRect(-track.half + (i * track.half * 2) / 8, -9, (track.half * 2) / 8, 9); g.fillStyle = i % 2 ? '#111' : '#fff'; g.fillRect(-track.half + (i * track.half * 2) / 8, 0, (track.half * 2) / 8, 9); }
  g.restore();
  for (const o of track.obst) {
    g.save(); g.translate(o.x, o.y); g.rotate(o.ang);
    if (o.t === 'o') { g.fillStyle = '#0b0b12'; g.beginPath(); g.ellipse(0, 0, 34, 22, 0.3, 0, 7); g.fill(); g.fillStyle = '#5a4fcf55'; g.beginPath(); g.ellipse(-6, -4, 14, 8, 0.3, 0, 7); g.fill(); }
    else { g.fillStyle = '#ffd16688'; g.fillRect(-26, -26, 52, 52); g.fillStyle = '#ff9f1c'; g.font = '900 40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⏩', 0, 2); }
    g.restore();
  }
  if (cur) {
    const a = Math.min(1.1, (now - tArrive) / 33);
    for (const c of cur.c) {
      const [idx, x, y, ang, v, fx] = c;
      const p = prev?.c.find((q) => q[0] === idx);
      const px = p ? lerp(p[1], x, a) : x;
      const py = p ? lerp(p[2], y, a) : y;
      const pa = p ? lerpAng(p[3], ang, a) : ang;
      const col = colors[idx] ?? '#fff';
      if (fx & 2) trail.push({ x: px, y: py, t: now, c: '#ff9f1c' });
      else if (v > 200 && Math.random() < 0.3) trail.push({ x: px, y: py, t: now, c: '#ffffff55' });
      g.save(); g.translate(px, py); g.rotate(pa);
      g.fillStyle = '#0006'; g.fillRect(-24, -13, 52, 30);
      g.fillStyle = col; g.beginPath(); g.roundRect(-26, -15, 52, 30, 8); g.fill();
      g.fillStyle = '#ffffffcc'; g.beginPath(); g.roundRect(-6, -10, 18, 20, 4); g.fill();
      g.fillStyle = '#111'; g.fillRect(-26, -17, 10, 5); g.fillRect(-26, 12, 10, 5); g.fillRect(14, -17, 10, 5); g.fillRect(14, 12, 10, 5);
      g.fillStyle = '#ffee99'; g.fillRect(24, -12, 4, 7); g.fillRect(24, 5, 4, 7);
      if (fx & 2) { g.fillStyle = '#ff9f1c'; g.beginPath(); g.moveTo(-26, -6); g.lineTo(-62, 0); g.lineTo(-26, 6); g.fill(); }
      if (fx & 4) { g.fillStyle = '#000a'; g.fillRect(-10, -8, 20, 16); }
      g.restore();
      g.font = '800 20px system-ui'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(names[idx] ?? '', px, py - 28);
    }
  }
  trail = trail.filter((t) => now - t.t < 500);
  for (const t of trail) { g.globalAlpha = 1 - (now - t.t) / 500; g.fillStyle = t.c; g.beginPath(); g.arc(t.x, t.y, 6, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="rc"><div class="cvw"><canvas id="rcc" width="1600" height="900"></canvas><div class="ov" id="rcov"></div></div><div class="side" id="rcs"></div></div>`;
      cv = $('#rcc', el);
      g = cv.getContext('2d');
      root = el;
      cur = prev = null;
      track = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'track') track = d;
      else if (e === 'tick') { prev = cur; cur = d; tArrive = performance.now(); }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = {};
      names = {};
      v.order.forEach((id) => { colors[v.idx[id]] = pm[id]?.color ?? '#fff'; names[v.idx[id]] = pm[id]?.name ?? ''; });
      const rank = cur ? [...cur.c].sort((a, b) => (b[8] - a[8]) || (b[9] - a[9])) : v.order.map((id) => [v.idx[id], 0, 0, 0, 0, 0, 1]);
      const idOf = (idx) => v.order.find((id) => v.idx[id] === idx);
      setHTML($('#rcs', root), `<div class="h3">🏎️ Tour max : ${track?.laps ?? ''}</div>${rank.map((c, i) => { const id = idOf(c[0]); return `<div class="pr" style="--c:${pm[id]?.color}"><span class="rk">${['🥇', '🥈', '🥉', '4'][i]}</span>${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto;color:var(--yel)">${c[8] ? '🏁' : `T${c[6] ?? 1}`}</span></div>`; }).join('')}`);
      const ov = $('#rcov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">Prêts ?</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'over') setHTML(ov, '<div class="h1">🏁 Course terminée !</div>');
      else setHTML(ov, '');
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="rcp" id="rcp"><div class="st" id="rst"></div><div class="ctl" id="rctl"><button id="rl">◀</button><button id="rr">▶</button><button class="nitro" id="rn">🔥 NITRO</button></div></div>';
      root = $('#rcp', el);
      root.style.setProperty('--c', ctx.me?.color ?? '#ff4d6d');
      let l = 0;
      let r = 0;
      const send = (n = 0) => ctx.send({ a: 'i', st: r - l, n });
      const hold = (btn, set) => {
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); btn.classList.add('on'); set(1); send(); ctx.vibrate(8); });
        const up = () => { btn.classList.remove('on'); set(0); send(); };
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
      };
      hold($('#rl', root), (v) => (l = v));
      hold($('#rr', root), (v) => (r = v));
      $('#rn', root).addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.vibrate(40); send(1); });
    },
    update(v) {
      const n = $('#rn', root);
      n.disabled = v.nitros <= 0 || v.phase !== 'race';
      n.textContent = `🔥 NITRO ×${v.nitros}`;
      $('#rst', root).textContent = v.phase === 'countdown' ? 'Prêt ? Le départ approche…' : v.phase === 'over' ? 'Course terminée !' : `Tour ${v.lap}/${v.laps} • ${v.finished.length ? 'dernière ligne droite !' : 'à fond !'}`;
    },
  },
};
