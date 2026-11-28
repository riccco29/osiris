import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const W = 800;
const WORLD = 1600;
const WL = { shell: '🔹 Obus', big: '💣 Gros obus', triple: '🔱 Triple tir' };

injectCSS('artillery', `
.ar{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.ar .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.ar canvas{max-width:100%;max-height:100%;aspect-ratio:16/9;border-radius:1rem;box-shadow:0 0 0 .3rem #8d5a3b88}
.ar .side{display:flex;flex-direction:column;gap:.6rem}
.ar .pr{display:flex;flex-direction:column;gap:.3rem;padding:.5rem .8rem;border-radius:1rem;background:rgba(255,255,255,.07);font-weight:800;border-left:.5rem solid var(--c);border-top:3px solid transparent}
.ar .pr.turn{border-top-color:var(--yel);background:#ffd16622}
.ar .pr .hpb{height:.7rem;border-radius:99px;background:#fff2;overflow:hidden}
.ar .pr .hpb i{display:block;height:100%;background:linear-gradient(90deg,#e63946,#80ed99);transition:width .6s}
.arp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.arp .rg{display:flex;flex-direction:column;gap:.1rem}
.arp .rg label{display:flex;justify-content:space-between;font-weight:900}
.arp input[type=range]{width:100%;height:2.6rem;accent-color:var(--org)}
.arp .wp{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem}
.arp .wp button{border:3px solid transparent;border-radius:.9rem;padding:.5rem .2rem;background:rgba(255,255,255,.1);font-weight:800;font-size:.85rem;color:#fff}
.arp .wp button.sel{border-color:var(--yel);background:#ffd16633}
.arp .wp button:disabled{opacity:.3}
.arp .mv{display:flex;gap:.5rem}
`);

let raf = 0;
let cv;
let g;
let terrain = null;
let tanks = [];
let colors = {};
let names = {};
let shotAnim = null;
let booms = [];
let root;
let aim = {};

function frame(now) {
  raf = requestAnimationFrame(frame);
  if (!g) return;
  const sky = g.createLinearGradient(0, 0, 0, 900);
  sky.addColorStop(0, '#2a1f5e');
  sky.addColorStop(0.6, '#d9718a');
  sky.addColorStop(1, '#ffb88a');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1600, 900);
  g.fillStyle = '#fff6';
  for (let i = 0; i < 40; i++) g.fillRect((i * 337) % 1600, (i * 191) % 340, 2, 2);
  if (terrain) {
    g.beginPath();
    g.moveTo(0, 900);
    for (let i = 0; i < W; i++) g.lineTo(i * 2, 900 - terrain[i]);
    g.lineTo(1600, 900);
    g.closePath();
    const gr = g.createLinearGradient(0, 300, 0, 900);
    gr.addColorStop(0, '#5aa84a');
    gr.addColorStop(0.12, '#3d7a35');
    gr.addColorStop(0.13, '#7a5230');
    gr.addColorStop(1, '#3a2614');
    g.fillStyle = gr;
    g.fill();
  }
  for (const t of tanks) {
    if (!t.alive) { if (t.x) { g.font = '40px system-ui'; g.textAlign = 'center'; g.fillText('💀', t.x, 900 - (terrain ? terrain[Math.min(W - 1, Math.floor(t.x / 2))] : 300) - 4); } continue; }
    const y = 900 - (terrain ? terrain[Math.min(W - 1, Math.max(0, Math.floor(t.x / 2)))] : 300);
    const a = aim[t.idx] ?? { angle: t.angle, power: t.power };
    g.save();
    g.translate(t.x, y - 10);
    g.fillStyle = colors[t.idx] ?? '#fff';
    g.beginPath(); g.roundRect(-26, -4, 52, 18, 7); g.fill();
    g.fillStyle = '#0006'; g.fillRect(-26, 8, 52, 6);
    g.beginPath(); g.arc(0, -4, 14, Math.PI, 0); g.fill();
    g.rotate((-a.angle * Math.PI) / 180);
    g.fillStyle = '#222'; g.fillRect(0, -3.5, 36, 7);
    g.restore();
    if (t.turn) {
      g.strokeStyle = '#ffffff99'; g.lineWidth = 3; g.setLineDash([8, 10]);
      g.beginPath();
      const ang = (a.angle * Math.PI) / 180;
      g.moveTo(t.x + Math.cos(ang) * 40, y - 10 - Math.sin(ang) * 40);
      g.lineTo(t.x + Math.cos(ang) * (40 + a.power * 2.2), y - 10 - Math.sin(ang) * (40 + a.power * 2.2));
      g.stroke(); g.setLineDash([]);
    }
    g.fillStyle = '#fff'; g.font = '800 18px system-ui'; g.textAlign = 'center';
    g.fillText(names[t.idx] ?? '', t.x, y - 52);
    g.fillStyle = '#0008'; g.fillRect(t.x - 28, y - 46, 56, 8);
    g.fillStyle = t.hp > 50 ? '#80ed99' : t.hp > 25 ? '#ffd166' : '#ff4d6d'; g.fillRect(t.x - 28, y - 46, 56 * (t.hp / 100), 8);
  }
  if (shotAnim) {
    const elapsed = now - shotAnim.t0;
    for (const s of shotAnim.shots) {
      const n = Math.max(0, Math.min(s.path.length - 1, Math.floor(elapsed / 22)));
      g.fillStyle = '#ffffff44';
      for (let i = Math.max(0, n - 25); i < n; i++) { g.beginPath(); g.arc(s.path[i][0], 900 - s.path[i][1], 3, 0, 7); g.fill(); }
      if (n < s.path.length - 1) { g.fillStyle = '#fff'; g.beginPath(); g.arc(s.path[n][0], 900 - s.path[n][1], 7, 0, 7); g.fill(); }
      else if (s.imp && !s.done) { s.done = true; booms.push({ x: s.imp.x, y: 900 - s.imp.y, r: s.imp.r, t: now }); }
    }
    if (shotAnim.shots.every((s) => s.done) && !shotAnim.applied) {
      shotAnim.applied = true;
      terrain = shotAnim.terrain;
      tanks.forEach((t, i) => { t.hp = shotAnim.hp[i]; t.x = shotAnim.tx[i]; t.alive = t.hp > 0; });
    }
  }
  booms = booms.filter((b) => now - b.t < 600);
  for (const b of booms) {
    const k = (now - b.t) / 600;
    g.globalAlpha = 1 - k;
    g.fillStyle = '#ffb703'; g.beginPath(); g.arc(b.x, b.y, b.r * (0.5 + k), 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * 0.4 * (1 - k), 0, 7); g.fill();
    g.globalAlpha = 1;
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="ar"><div class="cvw"><canvas id="arc" width="1600" height="900"></canvas></div><div class="side" id="ars"></div></div>`;
      cv = $('#arc', el);
      g = cv.getContext('2d');
      root = el;
      terrain = null;
      tanks = [];
      shotAnim = null;
      booms = [];
      aim = {};
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'terrain') terrain = d.t;
      else if (e === 'aim') aim[d.idx] = { angle: d.angle, power: d.power };
      else if (e === 'shot') shotAnim = { t0: performance.now() + 150, shots: d.shots.map((s) => ({ ...s, done: false })), terrain: d.terrain, hp: d.hp, tx: d.tx, applied: false };
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const prevAlive = new Map(tanks.map((t) => [t.idx, t.alive]));
      colors = {};
      names = {};
      v.tanks.forEach((t) => { colors[t.idx] = pm[t.id]?.color; names[t.idx] = pm[t.id]?.name; });
      const fresh = v.tanks.map((t) => ({ ...t, turn: t.id === v.turn && v.phase === 'aim' }));
      // pendant l'animation, on garde l'état affiché jusqu'à la fin du tir
      if (!shotAnim || shotAnim.applied || !tanks.length) tanks = fresh;
      else tanks.forEach((t, i) => { t.turn = fresh[i].turn; t.x = shotAnim.applied ? fresh[i].x : t.x; });
      void prevAlive;
      setHTML($('#ars', root), `<div class="h3">💣 Artillerie</div><div class="pill" style="font-size:1.2rem">🌬️ Vent : ${v.wind === 0 ? 'nul' : `${Math.abs(v.wind)} ${v.wind > 0 ? '➡' : '⬅'}`}</div>
        ${v.phase === 'aim' ? `<div class="h2">${cdHTML(v.deadline)}</div>${barHTML(v.t0, v.deadline)}` : ''}
        ${v.tanks.map((t) => `<div class="pr ${t.id === v.turn && v.phase === 'aim' ? 'turn' : ''}" style="--c:${pm[t.id]?.color}"><div class="row gap1">${avatarHTML(pm[t.id], 'sm')}${esc(pm[t.id]?.name ?? '')}<span style="margin-left:auto">${t.hp} PV</span></div><div class="hpb"><i style="width:${t.hp}%"></i></div><div class="sub" style="font-size:.85rem">${WL[t.weapon]}</div></div>`).join('')}
        <div class="sub" style="font-size:1.05rem;font-weight:700">${esc(v.log ?? '')}</div>${v.phase === 'over' ? `<div class="h2">🏆 ${esc(pm[v.winner]?.name ?? 'Personne')} gagne !</div>` : ''}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="arp" id="arp"></div>';
      root = $('#arp', el);
      root._sent = 0;
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const t = v.tanks.find((x) => x.id === me);
      const pm = ctx.pmap;
      if (!v.mine) {
        setHTML(root, `<div class="res-card grow"><div style="font-size:4rem">${v.phase === 'fly' ? '💥' : v.phase === 'over' ? (v.winner === me ? '🏆' : '💀') : '🎯'}</div><div class="h2">${v.phase === 'over' ? (v.winner === me ? 'Victoire !' : 'Terminé') : v.phase === 'fly' ? 'L’obus est parti…' : `${esc(pm[v.turn]?.name ?? '')} vise…`}</div><div class="sub">❤️ ${t?.hp ?? 0} PV • 🌬️ vent ${v.wind}</div></div>`);
        root._built = false;
        return;
      }
      if (root._built) {
        // on met seulement à jour les munitions / le carburant, pas les curseurs (pour ne pas les réinitialiser)
        $$('.wp button', root).forEach((b) => { const w = b.dataset.w; b.disabled = w !== 'shell' && t.ammo[w] <= 0; b.classList.toggle('sel', t.weapon === w); });
        const bar = $('.cdbar', root);
        if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
        return;
      }
      root._built = true;
      root.innerHTML = `<div class="row" style="justify-content:space-between"><b>🎯 À toi de tirer !</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}
        <div class="pill tc" style="align-self:center">🌬️ Vent : ${v.wind === 0 ? 'nul' : `${Math.abs(v.wind)} ${v.wind > 0 ? '➡' : '⬅'}`}</div>
        <div class="rg"><label><span>Angle</span><span id="av">${t.angle}°</span></label><input type="range" id="ang" min="5" max="175" value="${t.angle}"></div>
        <div class="rg"><label><span>Puissance</span><span id="pv">${t.power}</span></label><input type="range" id="pow" min="10" max="100" value="${t.power}"></div>
        <div class="wp">${Object.keys(WL).map((w) => `<button data-w="${w}" class="${t.weapon === w ? 'sel' : ''}" ${w !== 'shell' && t.ammo[w] <= 0 ? 'disabled' : ''}>${WL[w]}${w !== 'shell' ? ` (${t.ammo[w]})` : ''}</button>`).join('')}</div>
        <div class="mv"><button class="btn ghost grow" id="ml">◀ Avancer</button><button class="btn ghost grow" id="mr">Avancer ▶</button></div>
        <button class="btn block xl" id="fire" style="--c:var(--pink)">🔥 TIRER !</button>`;
      const send = () => {
        const now = performance.now();
        if (now - root._sent < 40) return;
        root._sent = now;
        ctx.send({ a: 'aim', angle: Number($('#ang', root).value), power: Number($('#pow', root).value) });
      };
      $('#ang', root).oninput = () => { $('#av', root).textContent = `${$('#ang', root).value}°`; send(); };
      $('#pow', root).oninput = () => { $('#pv', root).textContent = $('#pow', root).value; send(); };
      $('#ang', root).onchange = () => ctx.send({ a: 'aim', angle: Number($('#ang', root).value), power: Number($('#pow', root).value) });
      $('#pow', root).onchange = $('#ang', root).onchange;
      $$('.wp button', root).forEach((b) => (b.onclick = () => ctx.send({ a: 'weapon', w: b.dataset.w })));
      $('#ml', root).onclick = () => ctx.send({ a: 'move', dir: -1 });
      $('#mr', root).onclick = () => ctx.send({ a: 'move', dir: 1 });
      $('#fire', root).onclick = () => {
        ctx.send({ a: 'aim', angle: Number($('#ang', root).value), power: Number($('#pow', root).value) });
        ctx.vibrate([40, 30, 80]);
        ctx.send({ a: 'fire' });
      };
    },
  },
};
