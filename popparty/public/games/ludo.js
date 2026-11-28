import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const SEATC = ['#e63946', '#2ec4b6', '#2a7de1', '#ffd166'];
const START = [1, 14, 27, 40];

// Tracé de 52 cases (ligne, colonne) sur une grille 15×15, dans le sens horaire.
const TRACK = (() => {
  const t = [];
  for (let c = 0; c <= 5; c++) t.push([6, c]);
  for (let r = 5; r >= 0; r--) t.push([r, 6]);
  t.push([0, 7]);
  for (let r = 0; r <= 5; r++) t.push([r, 8]);
  for (let c = 9; c <= 14; c++) t.push([6, c]);
  t.push([7, 14]);
  for (let c = 14; c >= 9; c--) t.push([8, c]);
  for (let r = 9; r <= 14; r++) t.push([r, 8]);
  t.push([14, 7]);
  for (let r = 14; r >= 9; r--) t.push([r, 6]);
  for (let c = 5; c >= 0; c--) t.push([8, c]);
  t.push([7, 0]);
  return t;
})();
const HOME = [
  [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
];
const YARD = [
  [[2, 2], [2, 4], [4, 2], [4, 4]],
  [[2, 10], [2, 12], [4, 10], [4, 12]],
  [[10, 10], [10, 12], [12, 10], [12, 12]],
  [[10, 2], [10, 4], [12, 2], [12, 4]],
];

function coord(seat, pos, k) {
  if (pos < 0) return YARD[seat][k];
  if (pos <= 50) return TRACK[(START[seat] + pos) % 52];
  if (pos <= 55) return HOME[seat][pos - 51];
  return [7, 7];
}

injectCSS('ludo', `
.ld2{height:100%;display:grid;grid-template-columns:1fr 20rem;gap:1.4rem}
.ld2 .bd{position:relative;aspect-ratio:1;height:100%;max-width:100%;margin:0 auto;background:#1b1d44;border-radius:1.4rem;box-shadow:0 1rem 3rem #000a;padding:.4rem}
.ld2 .cell{position:absolute;width:6.6667%;height:6.6667%;padding:.12rem}
.ld2 .cell i{display:block;width:100%;height:100%;border-radius:.4rem;background:#2d3170}
.ld2 .cell.st i{box-shadow:inset 0 0 0 .2rem #fff6}
.ld2 .yard{position:absolute;width:40%;height:40%;border-radius:1.4rem;opacity:.35}
.ld2 .tok{position:absolute;width:6.6667%;height:6.6667%;display:flex;align-items:center;justify-content:center;transition:left .5s cubic-bezier(.3,.7,.3,1),top .5s cubic-bezier(.3,.7,.3,1);z-index:3}
.ld2 .tok b{width:78%;height:78%;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff9,var(--c) 55%);box-shadow:0 .25rem .4rem #000a;display:flex;align-items:center;justify-content:center;font-size:1.4em;border:.18rem solid #fff}
.ld2 .tok.mv b{animation:pulse .7s infinite;box-shadow:0 0 1.2rem #fff}
.ld2 .center{position:absolute;left:40%;top:40%;width:20%;height:20%;border-radius:1rem;background:conic-gradient(#e63946 0 25%,#2ec4b6 0 50%,#2a7de1 0 75%,#ffd166 0);display:flex;align-items:center;justify-content:center;font-size:3em}
.ld2 .side{display:flex;flex-direction:column;gap:.8rem}
.ld2 .pr{display:flex;align-items:center;gap:.6rem;padding:.3rem .9rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.07);font-weight:800;border:3px solid transparent;border-left:.6rem solid var(--c)}
.ld2 .pr.turn{border-color:var(--yel);background:#ffd16622}
.ld2 .dice{font-size:7rem;text-align:center;line-height:1;min-height:7rem}
.ldp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.ldp .pcs{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.ldp .pcs button{border:3px solid var(--c);border-radius:1rem;background:color-mix(in srgb,var(--c) 25%,#14143c);padding:.8rem;font-weight:900;font-size:1rem;color:#fff}
.ldp .pcs button.ok{animation:pulse .8s infinite;background:var(--c)}
.ldp .pcs button:disabled{opacity:.35}
`);

let root;

function boardHTML(v, pm, interactive) {
  const seats = Object.values(v.seat);
  let cells = '';
  TRACK.forEach(([r, c], i) => {
    const st = START.indexOf(i);
    cells += `<div class="cell ${st >= 0 ? 'st' : ''}" style="left:${c * 6.6667}%;top:${r * 6.6667}%"><i style="${st >= 0 ? `background:${SEATC[st]}88` : ''}"></i></div>`;
  });
  HOME.forEach((h, s) => h.forEach(([r, c]) => (cells += `<div class="cell" style="left:${c * 6.6667}%;top:${r * 6.6667}%"><i style="background:${SEATC[s]}${seats.includes(s) ? 'cc' : '33'}"></i></div>`)));
  const yards = [[0, 0], [60, 0], [60, 60], [0, 60]].map(([x, y], s) => `<div class="yard" style="left:${x}%;top:${y}%;background:${SEATC[s]};opacity:${seats.includes(s) ? 0.4 : 0.1}"></div>`).join('');
  let toks = '';
  for (const [id, pcs] of Object.entries(v.pieces)) {
    const seat = v.seat[id];
    pcs.forEach((pos, k) => {
      const [r, c] = coord(seat, pos, k);
      const mv = interactive && v.phase === 'move' && v.turn === id && v.movable.includes(k);
      toks += `<div class="tok ${mv ? 'mv' : ''}" data-id="${id}" data-k="${k}" style="left:${c * 6.6667}%;top:${r * 6.6667}%;--c:${SEATC[seat]}"><b>🐴</b></div>`;
    });
  }
  return `<div class="bd">${yards}${cells}<div class="center">🏁</div>${toks}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="ld2" id="ld2"></div>';
      root = $('#ld2', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const ids = Object.keys(v.seat);
      setHTML(root, `${boardHTML(v, pm, false)}<div class="side"><div class="h3">${v.phase === 'over' ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : `Au tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> ${['roll', 'move'].includes(v.phase) ? cdHTML(v.deadline) : ''}`}</div>
        <div class="dice">${v.d ? FACE[v.d] : ''}</div>
        ${ids.map((id) => `<div class="pr ${id === v.turn && v.phase !== 'over' ? 'turn' : ''}" style="--c:${SEATC[v.seat[id]]}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">${v.pieces[id].filter((q) => q === 56).length}/4 🏁</span></div>`).join('')}
        <div class="sub" style="font-size:1.1rem;font-weight:700">${esc(v.log ?? '')}</div></div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="ldp" id="ldp"></div>';
      root = $('#ldp', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.turn === me;
      const seat = v.seat[me];
      const pcs = v.pieces[me];
      const label = (pos) => (pos < 0 ? '🏠 Écurie' : pos === 56 ? '🏁 Arrivé' : pos > 50 ? `🏡 Maison ${pos - 50}/5` : `Case ${pos + 1}`);
      const html = `<div class="row" style="justify-content:space-between"><b style="color:${SEATC[seat]}">Tes chevaux 🐴</b><span class="h3">${['roll', 'move'].includes(v.phase) ? cdHTML(v.deadline) : ''}</span></div>${['roll', 'move'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}
        <div class="tc" style="font-size:5rem;line-height:1">${v.d ? FACE[v.d] : '🎲'}</div><div class="tc sub">${esc(v.log ?? '')}</div>
        ${v.phase === 'over' ? `<div class="res-card grow"><div style="font-size:4rem">${v.winner === me ? '🏆' : '🐴'}</div><div class="h2">${v.winner === me ? 'Victoire !' : `${esc(pm[v.winner]?.name ?? '')} gagne`}</div></div>`
          : mine && v.phase === 'roll' ? '<button class="btn block xl pulse" id="roll" style="--c:var(--org);padding:2rem;font-size:2rem">🎲 LANCER LE DÉ</button>'
          : mine && v.phase === 'move' ? '<div class="h3 tc" style="color:var(--grn)">Choisis le cheval à avancer</div>'
          : `<div class="tc h3 sub">Tour de ${esc(pm[v.turn]?.name ?? '')}</div>`}
        <div class="pcs" style="--c:${SEATC[seat]}">${pcs.map((pos, k) => `<button data-k="${k}" class="${mine && v.phase === 'move' && v.movable.includes(k) ? 'ok' : ''}" ${mine && v.phase === 'move' && v.movable.includes(k) ? '' : 'disabled'}>🐴 ${k + 1}<br><small>${label(pos)}</small></button>`).join('')}</div>`;
      if (setHTML(root, html)) {
        $('#roll', root)?.addEventListener('click', () => { ctx.vibrate([30, 30, 60]); ctx.send({ a: 'roll' }); });
        $$('.pcs button', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: 'move', k: Number(b.dataset.k) }); }));
      }
    },
  },
};
