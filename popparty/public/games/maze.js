import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('maze', `
.mz{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.mz .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.mz canvas{max-width:100%;max-height:100%;aspect-ratio:5/3;border-radius:1rem;background:#10122e;box-shadow:0 0 0 .3rem #2ec4b655,0 0 3rem #2ec4b633}
.mz .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.mz .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.mz .side{display:flex;flex-direction:column;gap:.6rem}
.mz .pr{display:flex;align-items:center;gap:.6rem;padding:.3rem .9rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.08);font-weight:800;border-left:.5rem solid var(--c)}
.mzp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.mzp .st{text-align:center;font-weight:900;font-size:1.1rem}
.mzp .dpad{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr 1fr;gap:.6rem;max-height:26rem;align-self:stretch}
.mzp .dpad button{border:0;border-radius:1.4rem;font-size:3rem;color:#fff;background:color-mix(in srgb,var(--c) 70%,#10102c);box-shadow:0 .4rem 0 color-mix(in srgb,var(--c) 40%,#000);touch-action:none;user-select:none}
.mzp .dpad button.on,.mzp .dpad button:active{transform:translateY(.3rem);box-shadow:none;filter:brightness(1.3)}
`);

let root;
let raf = 0;
let cv;
let g;
let maze = null;
let pos = [];
let colors = [];
let emojis = [];
let trails = {};
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

function draw() {
  raf = requestAnimationFrame(draw);
  if (!g || !maze) return;
  const { cells, W, H, bolts } = maze;
  const cs = cv.width / W;
  g.fillStyle = '#10122e';
  g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#2ec4b622';
  g.fillRect((W - 1) * cs, (H - 1) * cs, cs, cs);
  for (const [i, t] of Object.entries(trails)) {
    g.fillStyle = `${colors[i] ?? '#fff'}33`;
    for (const k of t) g.fillRect((k % W) * cs + cs * 0.3, Math.floor(k / W) * cs + cs * 0.3, cs * 0.4, cs * 0.4);
  }
  g.strokeStyle = '#7c8cff';
  g.lineWidth = Math.max(3, cs * 0.09);
  g.lineCap = 'round';
  g.beginPath();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const c = cells[y * W + x];
    if (!(c & 1)) { g.moveTo(x * cs, y * cs); g.lineTo((x + 1) * cs, y * cs); }
    if (!(c & 8)) { g.moveTo(x * cs, y * cs); g.lineTo(x * cs, (y + 1) * cs); }
    if (y === H - 1 && !(c & 4)) { g.moveTo(x * cs, (y + 1) * cs); g.lineTo((x + 1) * cs, (y + 1) * cs); }
    if (x === W - 1 && !(c & 2)) { g.moveTo((x + 1) * cs, y * cs); g.lineTo((x + 1) * cs, (y + 1) * cs); }
  }
  g.stroke();
  g.font = `${cs * 0.7}px system-ui`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('🚩', (W - 0.5) * cs, (H - 0.5) * cs);
  for (const [bx, by] of bolts) g.fillText('⚡', (bx + 0.5) * cs, (by + 0.5) * cs);
  for (const [i, x, y, b] of pos) {
    const cx = (x + 0.5) * cs + (i - (pos.length - 1) / 2) * cs * 0.12;
    const cy = (y + 0.5) * cs;
    g.save();
    g.shadowColor = colors[i];
    g.shadowBlur = b ? 22 : 8;
    g.fillStyle = colors[i];
    g.beginPath(); g.arc(cx, cy, cs * 0.34, 0, 7); g.fill();
    g.restore();
    g.font = `${cs * 0.42}px system-ui`;
    g.fillStyle = '#fff';
    g.fillText(emojis[i] ?? '', cx, cy + 1);
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="mz"><div class="cvw"><canvas id="mzc" width="1500" height="900"></canvas><div class="ov" id="mzov"></div></div><div class="side" id="mzs"></div></div>`;
      cv = $('#mzc', el);
      g = cv.getContext('2d');
      root = el;
      maze = null;
      pos = [];
      trails = {};
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'maze') {
        if (!maze || maze.cells !== d.cells) trails = {};
        maze = d;
      } else if (e === 'pos') {
        pos = d;
        for (const [i, x, y] of d) (trails[i] ??= new Set()).add(y * (maze?.W ?? 25) + x);
      }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = v.ids.map((id) => pm[id]?.color ?? '#fff');
      emojis = v.ids.map((id) => pm[id]?.avatar ?? '');
      setHTML($('#mzs', root), `<div class="h3">🌀 Manche ${v.round} / ${v.R}</div>${v.phase === 'run' ? `<div class="h2">${cdHTML(v.deadline)}</div>${barHTML(v.t0, v.deadline)}` : ''}
        ${v.ids.map((id) => `<div class="pr" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">${v.finished.includes(id) ? ['🥇', '🥈', '🥉', '4'][v.finished.indexOf(id)] : ''} ${v.board.find((b) => b.id === id)?.score ?? 0} pts</span></div>`).join('')}`);
      const ov = $('#mzov', root);
      if (v.phase === 'ready') setHTML(ov, `<div class="h1">Prêts ?</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'result') setHTML(ov, '<div class="h1">🏁 Manche terminée !</div>');
      else setHTML(ov, '');
      void DX; void DY;
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = `<div class="mzp" id="mzp"><div class="st" id="mst"></div><div class="dpad"><span></span><button data-d="0">▲</button><span></span><button data-d="3">◀</button><span></span><button data-d="1">▶</button><span></span><button data-d="2">▼</button><span></span></div></div>`;
      root = $('#mzp', el);
      root.style.setProperty('--c', ctx.me?.color ?? '#2ec4b6');
      $$('.dpad button', root).forEach((b) => {
        let t = null;
        const d = Number(b.dataset.d);
        const go = () => ctx.send({ a: 'move', d });
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); ctx.vibrate(8); go(); t = setInterval(go, 80); });
        const up = () => { b.classList.remove('on'); clearInterval(t); };
        b.addEventListener('pointerup', up);
        b.addEventListener('pointercancel', up);
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      $('#mst', root).textContent = v.phase === 'ready' ? 'Prépare-toi…' : v.finished.includes(me) ? `🏁 Arrivé ${v.finished.indexOf(me) + 1}ᵉ !` : v.phase === 'result' ? 'Manche terminée' : `Manche ${v.round}/${v.R} — regarde la TV !`;
    },
  },
};
