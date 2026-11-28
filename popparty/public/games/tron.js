import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('tron', `
.tr{height:100%;display:grid;grid-template-columns:1fr 17rem;gap:1.2rem}
.tr .cvw{position:relative;min-height:0;display:flex;align-items:center;justify-content:center}
.tr canvas{max-width:100%;max-height:100%;aspect-ratio:16/9;border-radius:1rem;box-shadow:0 0 0 .3rem #2ec4b655,0 0 3rem #2ec4b633;background:#04040f}
.tr .ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;pointer-events:none;text-shadow:0 0 1.5rem #000}
.tr .ov .n{font-size:14rem;font-weight:900;line-height:1;animation:pop .5s}
.tr .side{display:flex;flex-direction:column;gap:.5rem}
.tr .pr{display:flex;align-items:center;gap:.5rem;padding:.25rem .8rem .25rem .3rem;border-radius:99px;background:rgba(255,255,255,.07);font-weight:800;border-left:.4rem solid var(--c)}
.tr .pr.dead{opacity:.35;text-decoration:line-through}
.tr .pr .sc{margin-left:auto;color:var(--yel);font-weight:900}
.trp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.trp .st{text-align:center;font-weight:900;font-size:1.1rem}
.trp .ctl{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:.8rem}
.trp .ctl button{border:0;border-radius:1.6rem;font-size:6rem;font-weight:900;color:#fff;background:color-mix(in srgb,var(--c) 70%,#10102c);box-shadow:0 .5rem 0 color-mix(in srgb,var(--c) 40%,#000);touch-action:none;user-select:none}
.trp .ctl button:active{transform:translateY(.4rem);box-shadow:none;filter:brightness(1.3)}
.trp.dead .ctl{opacity:.25;pointer-events:none}
`);

const W = 64;
const H = 36;
const CS = 20;
let raf = 0;
let S = null;
let root;
let cv;
let g;
let colors = {};
let idToIdx = {};
let tvPlayers = [];

function frame() {
  raf = requestAnimationFrame(frame);
  if (!S || !g) return;
  g.fillStyle = '#04040f';
  g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#ffffff0d';
  g.lineWidth = 1;
  g.beginPath();
  for (let x = 0; x <= W; x += 4) { g.moveTo(x * CS, 0); g.lineTo(x * CS, H * CS); }
  for (let y = 0; y <= H; y += 4) { g.moveTo(0, y * CS); g.lineTo(W * CS, y * CS); }
  g.stroke();
  for (let i = 0; i < S.grid.length; i++) {
    const o = S.grid[i];
    if (!o) continue;
    const c = colors[o] ?? '#fff';
    const x = (i % W) * CS;
    const y = Math.floor(i / W) * CS;
    g.fillStyle = c;
    g.globalAlpha = S.alive[o] ? 0.85 : 0.4;
    g.fillRect(x + 1, y + 1, CS - 2, CS - 2);
  }
  g.globalAlpha = 1;
  g.font = `${CS * 1.3}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [x, y, t] of S.pk) g.fillText({ b: '⚡', s: '🛡️', e: '✂️' }[t], x * CS + CS / 2, y * CS + CS / 2 + 1);
  for (const h of S.heads) {
    const [idx, x, y] = h;
    const c = colors[idx] ?? '#fff';
    g.save();
    g.shadowColor = c;
    g.shadowBlur = S.alive[idx] ? 24 : 0;
    g.fillStyle = S.alive[idx] ? '#fff' : '#555';
    g.fillRect(x * CS - 1, y * CS - 1, CS + 2, CS + 2);
    g.restore();
    if (S.fx[idx] & 2) { g.strokeStyle = '#4cc9f0'; g.lineWidth = 3; g.strokeRect(x * CS - 4, y * CS - 4, CS + 8, CS + 8); }
    if (S.fx[idx] & 1) { g.strokeStyle = '#ffd166'; g.lineWidth = 3; g.beginPath(); g.arc(x * CS + CS / 2, y * CS + CS / 2, CS * 1.1, 0, 7); g.stroke(); }
  }
}

function applySnap(d) {
  S = { grid: Uint8Array.from(d.grid), heads: d.heads.map((h) => [h[0], h[1], h[2], h[3]]), alive: {}, pk: d.pk ?? [], fx: {} };
  for (const h of d.heads) S.alive[h[0]] = !!h[4];
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="tr"><div class="cvw"><canvas id="trc" width="${W * CS}" height="${H * CS}"></canvas><div class="ov" id="trov"></div></div><div class="side" id="trs"></div></div>`;
      cv = $('#trc', el);
      g = cv.getContext('2d');
      root = el;
      S = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(frame);
    },
    unmount() {
      cancelAnimationFrame(raf);
      S = null;
      g = null;
    },
    event(e, d) {
      if (e === 'snap') applySnap(d);
      else if (e === 'tick' && S) {
        for (const [idx, x, y, dir] of d.m) {
          S.grid[y * W + x] = idx;
          const h = S.heads.find((q) => q[0] === idx);
          if (h) { h[1] = x; h[2] = y; h[3] = dir; }
        }
        for (const idx of d.d) S.alive[idx] = false;
        for (const idx of d.er) {
          const h = S.heads.find((q) => q[0] === idx);
          for (let i = 0; i < S.grid.length; i++) if (S.grid[i] === idx && !(h && i === h[2] * W + h[1])) S.grid[i] = 0;
        }
        if (d.pk) S.pk = d.pk;
        d.bs.forEach((b, i) => (S.fx[i + 1] = b));
      }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      colors = {};
      v.players.forEach((p) => (colors[p.idx] = pm[p.id]?.color ?? '#fff'));
      tvPlayers = v.players;
      setHTML($('#trs', root), `<div class="h3">🏍️ Manche ${v.round} / ${v.R}</div>${[...v.players].sort((a, b) => b.score - a.score).map((p) => `<div class="pr ${p.alive ? '' : 'dead'}" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}<b>${esc(pm[p.id]?.name ?? '')}</b><span class="sc">${p.score}</span></div>`).join('')}`);
      const ov = $('#trov', root);
      if (v.phase === 'countdown') setHTML(ov, `<div class="h1">Manche ${v.round} — prépare-toi !</div><div class="n">${cdHTML(v.deadline)}</div>`);
      else if (v.phase === 'between') {
        const w = pm[v.winner];
        setHTML(ov, `<div class="h1">${w ? `🏆 ${esc(w.name)} remporte la manche !` : 'Personne ne gagne cette manche 💥'}</div>`);
      } else setHTML(ov, '');
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="trp" id="trp"></div>';
      root = $('#trp', el);
    },
    update(v, ctx) {
      const me = ctx.me;
      root.style.setProperty('--c', me?.color ?? '#2ec4b6');
      root.classList.toggle('dead', !v.alive && v.phase === 'play');
      const msg = v.phase === 'countdown' ? `Manche ${v.round}/${v.R} — prépare-toi ! ${''}` : v.phase === 'between' ? (v.winner ? '🏆 Tu gagnes la manche !' : `Manche terminée +${v.pts ?? 0}`) : v.alive ? 'Tourne pour survivre !' : '💀 Tu es éliminé(e)';
      if (!root.firstChild) {
        root.innerHTML = '<div class="st" id="tst"></div><div class="ctl"><button id="tl">↶</button><button id="tr">↷</button></div>';
        const press = (d) => (e) => { e.preventDefault(); ctx.vibrate(12); ctx.send({ a: 't', d }); };
        $('#tl', root).addEventListener('pointerdown', press(-1));
        $('#tr', root).addEventListener('pointerdown', press(1));
      }
      $('#tst', root).textContent = `${msg} • ${v.score} pts`;
    },
  },
};
