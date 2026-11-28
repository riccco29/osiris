import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('tank', `
.tk{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.tk .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.tk canvas{max-width:100%;max-height:100%;aspect-ratio:16/9;border-radius:1rem;box-shadow:0 0 0 .3rem #f77f0066,0 0 3rem #f77f0033;background:#14151f}
.tk .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.tk .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.tk .side{display:flex;flex-direction:column;gap:.5rem}
.tk .pr{display:flex;align-items:center;gap:.5rem;padding:.25rem .8rem .25rem .3rem;border-radius:99px;background:rgba(255,255,255,.07);font-weight:800;border-left:.4rem solid var(--c)}
.tk .pr.dead{opacity:.35;text-decoration:line-through}
.tk .pr .sc{margin-left:auto;color:var(--yel);font-weight:900}
.tk .hp{font-size:.9rem;letter-spacing:-.1rem}
.tkp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem;position:relative}
.tkp .st{text-align:center;font-weight:900;font-size:1.05rem}
.tkp .hpb{text-align:center;font-size:1.8rem;letter-spacing:.2rem}
.tkp .pad{flex:1;min-height:0;display:flex;align-items:flex-end;justify-content:space-between;padding:0 .3rem 1rem}
.tkp .joy{position:relative;width:11.5rem;height:11.5rem;border-radius:50%;background:rgba(255,255,255,.1);border:3px solid rgba(255,255,255,.25);touch-action:none}
.tkp .joy .knob{position:absolute;left:50%;top:50%;width:4.6rem;height:4.6rem;margin:-2.3rem 0 0 -2.3rem;border-radius:50%;background:var(--c);box-shadow:0 .3rem 0 #0006,0 0 1.4rem var(--c)}
.tkp .fire{width:9.5rem;height:9.5rem;border-radius:50%;border:0;background:radial-gradient(circle at 35% 30%,#ff8a5c,#e63946);font-size:3.6rem;box-shadow:0 .5rem 0 #7a1620;touch-action:none;user-select:none}
.tkp .fire:active,.tkp .fire.on{transform:translateY(.4rem);box-shadow:none;filter:brightness(1.2)}
.tkp.dead .pad{opacity:.2;pointer-events:none}
`);

const AW = 1600;
const AH = 900;
const PK = { h: '❤️', r: '⚡', s: '🛡️', t: '🔱' };

let raf = 0;
let cv;
let g;
let walls = [];
let cur = null;
let prev = null;
let tArrive = 0;
let colors = {};
let pk = [];
let booms = [];
let root;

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
  g.fillStyle = '#14151f';
  g.fillRect(0, 0, AW, AH);
  g.strokeStyle = '#ffffff0a';
  g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= AW; x += 100) { g.moveTo(x, 0); g.lineTo(x, AH); }
  for (let y = 0; y <= AH; y += 100) { g.moveTo(0, y); g.lineTo(AW, y); }
  g.stroke();
  for (const [x, y, w, h] of walls) {
    g.fillStyle = '#3b3f5c';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#5a5f86';
    g.fillRect(x, y, w, 6);
    g.strokeStyle = '#8087b8';
    g.lineWidth = 3;
    g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }
  g.font = '34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const bob = Math.sin(now / 250) * 4;
  for (const [x, y, t] of pk) {
    g.fillStyle = '#ffffff22';
    g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill();
    g.fillStyle = '#fff';
    g.fillText(PK[t], x, y + bob);
  }
  if (cur) {
    const a = Math.min(1.1, (now - tArrive) / 33);
    for (const t of cur.t) {
      const [idx, x, y, ang, hp, alive, fx] = t;
      if (!alive) continue;
      const p = prev?.t.find((q) => q[0] === idx);
      const px = p ? lerp(p[1], x, a) : x;
      const py = p ? lerp(p[2], y, a) : y;
      const pa = p ? lerpAng(p[3], ang, a) : ang;
      const c = colors[idx] ?? '#fff';
      g.save();
      g.translate(px, py);
      if (fx & 1) { g.strokeStyle = '#4cc9f0'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.stroke(); }
      g.rotate(pa);
      g.fillStyle = '#0006';
      g.fillRect(-22, -18, 48, 40);
      g.fillStyle = c;
      g.fillRect(-24, -20, 48, 40);
      g.fillStyle = '#00000044';
      g.fillRect(-24, -20, 48, 8);
      g.fillRect(-24, 12, 48, 8);
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
      g.fillStyle = c;
      g.fillRect(4, -5, 34, 10);
      g.restore();
      // pastilles de vie
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i < hp ? '#80ed99' : '#ffffff33';
        g.fillRect(px - 21 + i * 15, py - 40, 12, 6);
      }
      g.font = '800 20px system-ui, sans-serif';
      g.fillStyle = '#fff';
      g.fillText(colors[`n${idx}`] ?? '', px, py + 44);
      if (fx & 2) { g.font = '20px system-ui'; g.fillText('⚡', px + 30, py - 30); }
      if (fx & 4) { g.font = '20px system-ui'; g.fillText('🔱', px - 30, py - 30); }
    }
    for (const [x, y, o] of cur.b) {
      g.save();
      g.shadowColor = colors[o] ?? '#fff';
      g.shadowBlur = 16;
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill();
      g.restore();
    }
  }
  booms = booms.filter((b) => now - b.t < 700);
  for (const b of booms) {
    const k = (now - b.t) / 700;
    g.strokeStyle = b.c;
    g.globalAlpha = 1 - k;
    g.lineWidth = 8;
    g.beginPath(); g.arc(b.x, b.y, 20 + k * 110, 0, 7); g.stroke();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(b.x, b.y, 30 * (1 - k), 0, 7); g.fill();
    g.globalAlpha = 1;
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="tk"><div class="cvw"><canvas id="tkc" width="${AW}" height="${AH}"></canvas><div class="ov" id="tkov"></div></div><div class="side" id="tks"></div></div>`;
      cv = $('#tkc', el);
      g = cv.getContext('2d');
      root = el;
      walls = [];
      cur = prev = null;
      pk = [];
      booms = [];
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    event(e, d) {
      if (e === 'round') { walls = d.walls; cur = prev = null; pk = []; }
      else if (e === 'tick') {
        prev = cur;
        cur = d;
        tArrive = performance.now();
        if (d.pk) pk = d.pk;
      } else if (e === 'boom') booms.push({ x: d.x, y: d.y, c: colors[d.c] ?? '#fff', t: performance.now() });
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = {};
      v.players.forEach((p) => { colors[p.idx] = pm[p.id]?.color ?? '#fff'; colors[`n${p.idx}`] = pm[p.id]?.name ?? ''; });
      setHTML($('#tks', root), `<div class="h3">💥 Manche ${v.round} / ${v.R}</div>${[...v.players].sort((a, b) => b.score - a.score).map((p) => `<div class="pr ${p.alive ? '' : 'dead'}" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}<b>${esc(pm[p.id]?.name ?? '')}</b><span class="hp">${p.alive ? '❤️'.repeat(p.hp) : '💀'}</span><span class="sc">${p.score}</span></div>`).join('')}`);
      const ov = $('#tkov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">Manche ${v.round} — en position !</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'between') setHTML(ov, `<div class="h1">${v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} remporte la manche !` : 'Match nul 💥'}</div>`);
      else setHTML(ov, '');
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = `<div class="tkp" id="tkp"><div class="st" id="tkst"></div><div class="hpb" id="tkhp"></div>
        <div class="pad"><div class="joy" id="joy"><div class="knob" id="knob"></div></div><button class="fire" id="fire">🔥</button></div></div>`;
      root = $('#tkp', el);
      root.style.setProperty('--c', ctx.me?.color ?? '#f77f00');
      const st = { x: 0, y: 0, f: 0 };
      let last = 0;
      let pending = null;
      const push = (force) => {
        const now = performance.now();
        if (force || now - last > 40) {
          last = now;
          ctx.send({ a: 'i', x: Math.round(st.x * 100) / 100, y: Math.round(st.y * 100) / 100, f: st.f });
        } else if (!pending) {
          pending = setTimeout(() => { pending = null; push(true); }, 45);
        }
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
      const fire = $('#fire', root);
      fire.addEventListener('pointerdown', (e) => { e.preventDefault(); fire.setPointerCapture(e.pointerId); fire.classList.add('on'); st.f = 1; ctx.vibrate(10); push(true); });
      const stop = () => { fire.classList.remove('on'); st.f = 0; push(true); };
      fire.addEventListener('pointerup', stop);
      fire.addEventListener('pointercancel', stop);
    },
    update(v) {
      root.classList.toggle('dead', !v.alive && v.phase === 'play');
      $('#tkhp', root).textContent = v.alive ? '❤️'.repeat(v.hp) + '🖤'.repeat(Math.max(0, 3 - v.hp)) : '💀';
      $('#tkst', root).textContent = v.phase === 'countdown' ? `Manche ${v.round}/${v.R} — en position !` : v.phase === 'between' ? (v.winner ? '🏆 Tu gagnes la manche !' : `Manche terminée +${v.pts ?? 0}`) : v.alive ? `Manche ${v.round}/${v.R} • ${v.score} pts` : '💀 Détruit ! Regarde la TV';
    },
  },
};
