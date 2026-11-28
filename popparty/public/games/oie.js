import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const GEESE = new Set([5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59]);
const EVENTS = new Set([8, 17, 26, 35, 47, 56]);
const ICON = { 6: '🌉', 19: '🏨', 31: '🕳️', 42: '🌀', 52: '⛓️', 58: '💀', 63: '🏆' };
const INFO = { 6: 'Pont → case 12', 19: 'Auberge : 1 tour de repos', 31: 'Puits : bloqué 2 tours', 42: 'Labyrinthe → case 30', 52: 'Prison : 2 tours', 58: 'Mort → retour case 1', 63: 'Arrivée !' };

injectCSS('oie', `
.oi{height:100%;display:grid;grid-template-columns:1fr 22rem;gap:1.2rem}
.oi .board{position:relative;display:grid;grid-template-columns:repeat(9,1fr);grid-template-rows:repeat(7,1fr);gap:.35rem;min-height:0;align-self:stretch}
.oi .c{position:relative;border-radius:.7rem;background:#232652;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;overflow:hidden}
.oi .c:nth-child(odd){background:#2b2f66}
.oi .c .n{position:absolute;top:.15rem;left:.35rem;font-size:.85rem;opacity:.55}
.oi .c .ic{font-size:2.4rem;line-height:1}
.oi .c.goose{background:linear-gradient(160deg,#2a6b4e,#1d4d38)}
.oi .c.sp{background:linear-gradient(160deg,#6b2a4e,#4d1d38)}
.oi .c.ev{background:linear-gradient(160deg,#7a5b1f,#4d3a12)}
.oi .c.end{background:linear-gradient(160deg,#b8901d,#7a5b12)}
.oi .tok{position:absolute;width:11.1%;height:14.28%;display:flex;align-items:center;justify-content:center;pointer-events:none;transition:left .7s cubic-bezier(.3,.7,.3,1),top .7s cubic-bezier(.3,.7,.3,1);z-index:3}
.oi .tok .av{box-shadow:0 0 0 .25rem var(--c),0 .4rem .8rem #000a}
.oi .side{display:flex;flex-direction:column;gap:.7rem;min-height:0}
.oi .dice{display:flex;gap:.6rem;font-size:6rem;justify-content:center;line-height:1;min-height:6.5rem}
.oi .dice span{animation:pop .4s both;filter:drop-shadow(0 0 .8rem #fff6)}
.oi .pr{display:flex;align-items:center;gap:.5rem;background:rgba(255,255,255,.07);border-radius:99px;padding:.25rem .9rem .25rem .3rem;font-weight:800;font-size:1.1rem;border:3px solid transparent}
.oi .pr.turn{border-color:var(--yel);background:#ffd16622}
.oi .lg{background:rgba(255,255,255,.08);border-radius:.8rem;padding:.35rem .7rem;font-weight:700;font-size:.95rem;animation:slidein .3s}
.oip{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.oip .roll{font-size:2.4rem;padding:2rem}
`);

let root;
let shown = {};
let animKey = '';
let animTimers = [];
let lastView = null;
let ctxRef;

function cellPos(n) {
  // n = 1..63 ; 0 = départ (hors plateau, en bas à gauche)
  if (n <= 0) return { x: -0.02, y: 7.05 };
  const i = n - 1;
  const row = Math.floor(i / 9);
  const col = row % 2 === 0 ? i % 9 : 8 - (i % 9);
  return { x: col, y: 6 - row };
}

function tokens(v, pm) {
  const groups = {};
  for (const id of v.order) (groups[shown[id] ?? v.pos[id]] ??= []).push(id);
  return v.order
    .map((id) => {
      const at = shown[id] ?? v.pos[id];
      const g = groups[at];
      const k = g.indexOf(id);
      const { x, y } = cellPos(at);
      const dx = (k - (g.length - 1) / 2) * 0.28;
      return `<div class="tok" data-id="${id}" style="left:${(x + dx) * 11.111}%;top:${y * 14.2857}%;--c:${pm[id]?.color}">${avatarHTML(pm[id], g.length > 2 ? 'sm' : '')}</div>`;
    })
    .join('');
}

function paintTokens() {
  if (!lastView || !root) return;
  const layer = $('#oitok', root);
  if (!layer) return;
  const pm = ctxRef.pmap;
  // mise à jour en place pour garder les transitions CSS
  const groups = {};
  for (const id of lastView.order) (groups[shown[id] ?? lastView.pos[id]] ??= []).push(id);
  for (const id of lastView.order) {
    let el = layer.querySelector(`[data-id="${id}"]`);
    if (!el) {
      layer.insertAdjacentHTML('beforeend', `<div class="tok" data-id="${id}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id])}</div>`);
      el = layer.querySelector(`[data-id="${id}"]`);
    }
    const at = shown[id] ?? lastView.pos[id];
    const g = groups[at];
    const { x, y } = cellPos(at);
    const dx = (g.indexOf(id) - (g.length - 1) / 2) * 0.28;
    el.style.left = `${(x + dx) * 11.111}%`;
    el.style.top = `${y * 14.2857}%`;
  }
}

export default {
  tv: {
    mount(el, ctx) {
      el.innerHTML = '<div class="oi" id="oi"></div>';
      root = $('#oi', el);
      shown = {};
      animKey = '';
      ctxRef = ctx;
      animTimers.forEach(clearTimeout);
      animTimers = [];
      let cells = '';
      for (let r = 6; r >= 0; r--) {
        for (let c = 0; c < 9; c++) {
          const n = r % 2 === 0 ? r * 9 + c + 1 : r * 9 + (8 - c) + 1;
          cells += `<div class="c ${GEESE.has(n) ? 'goose' : EVENTS.has(n) ? 'ev' : n === 63 ? 'end' : ICON[n] ? 'sp' : ''}"><span class="n">${n}</span><span class="ic">${GEESE.has(n) ? '🪿' : EVENTS.has(n) ? '❓' : (ICON[n] ?? '')}</span></div>`;
        }
      }
      root.innerHTML = `<div style="position:relative;display:flex;flex-direction:column;min-height:0"><div class="board" style="flex:1">${cells}<div id="oitok" style="position:absolute;inset:0"></div></div><div class="sub" style="padding-top:.3rem">⬅ Départ : bas-gauche • Arrivée : case 63 en haut</div></div><div class="side" id="oiside"></div>`;
    },
    unmount() {
      animTimers.forEach(clearTimeout);
    },
    update(v, ctx) {
      ctxRef = ctx;
      lastView = v;
      const pm = ctx.pmap;
      // animation pas à pas du dernier déplacement
      const key = v.last && v.last.seq ? JSON.stringify([v.last.id, v.last.d, v.last.seq, v.last.from]) : '';
      if (key && key !== animKey) {
        animKey = key;
        animTimers.forEach(clearTimeout);
        const id = v.last.id;
        shown[id] = v.last.from;
        const path = [v.last.from, ...v.last.seq.map((s) => s.to)];
        path.slice(1).forEach((to, i) => animTimers.push(setTimeout(() => { shown[id] = to; paintTokens(); }, 500 + i * 850)));
        animTimers.push(setTimeout(() => { delete shown[id]; paintTokens(); }, 500 + path.length * 850));
      } else if (!animTimers.length || !key) {
        for (const id of v.order) if (!(animKey && v.last && v.last.id === id && animTimers.length)) delete shown[id];
      }
      paintTokens();
      const dice = v.last?.d ? `<div class="dice"><span>${FACE[v.last.d[0]]}</span><span>${FACE[v.last.d[1]]}</span></div>` : '<div class="dice"></div>';
      setHTML($('#oiside', root), `${v.phase === 'over' ? `<div class="h2">🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !</div>` : `<div class="h3">Au tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> ${v.phase === 'roll' ? cdHTML(v.deadline) : ''}</div>`}
        ${v.phase === 'roll' ? barHTML(v.t0, v.deadline) : ''}${dice}
        ${v.order.map((id) => `<div class="pr ${id === v.turn && v.phase !== 'over' ? 'turn' : ''}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto;color:var(--yel)">case ${v.pos[id]}${v.skip[id] ? ` 💤${v.skip[id]}` : ''}</span></div>`).join('')}
        ${[...v.log].reverse().map((l) => `<div class="lg">${esc(l)}</div>`).join('')}`);
      void tokens;
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="oip" id="oip"></div>';
      root = $('#oip', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.mine && v.phase === 'roll';
      const here = v.pos[me];
      const html = `<div class="row" style="justify-content:space-between"><b>Ta case : ${here}</b><span class="h3">${v.phase === 'roll' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'roll' ? barHTML(v.t0, v.deadline) : ''}
        ${v.last?.d ? `<div class="tc" style="font-size:4.5rem;line-height:1">${FACE[v.last.d[0]]} ${FACE[v.last.d[1]]}</div><div class="tc sub">${esc(pm[v.last.id]?.name ?? '')} a fait ${v.last.d[0] + v.last.d[1]}</div>` : ''}
        ${v.phase === 'over' ? `<div class="res-card grow"><div style="font-size:4rem">${v.winner === me ? '🏆' : '🪿'}</div><div class="h2">${v.winner === me ? 'Victoire !' : `${esc(pm[v.winner]?.name ?? '')} gagne`}</div></div>`
          : mine ? '<button class="btn block roll pulse" id="roll" style="--c:var(--teal)">🎲 LANCER LES DÉS</button>'
          : `<div class="res-card grow"><div class="h3">${v.phase === 'anim' ? 'Les pions avancent…' : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div><div class="sub">${INFO[here] ?? ''}</div></div>`}
        <div class="col gap1">${v.order.map((id) => `<div class="row gap1" style="font-weight:800">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto;color:var(--yel)">case ${v.pos[id]}</span></div>`).join('')}</div>
        <div class="lgs">${[...v.log].reverse().slice(0, 3).map((l) => `<div class="sub" style="font-size:.85rem">${esc(l)}</div>`).join('')}</div>`;
      if (setHTML(root, html)) $('#roll', root)?.addEventListener('click', () => { ctx.vibrate([30, 30, 60]); ctx.send({ a: 'roll' }); });
    },
  },
};
