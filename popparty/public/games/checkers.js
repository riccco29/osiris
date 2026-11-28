import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('checkers', `
.dm{height:100%;display:grid;grid-template-columns:18rem 1fr 18rem;gap:1.4rem;align-items:center}
.dm .pl{display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:1.2rem;border-radius:1.4rem;background:rgba(255,255,255,.07);border:3px solid transparent;transition:all .3s}
.dm .pl.turn{border-color:var(--yel);background:#ffd16622;transform:scale(1.05)}
.dm .pl .pc2{width:3rem;height:3rem;border-radius:50%}
.dmb{position:relative;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);aspect-ratio:1;border-radius:1rem;overflow:hidden;box-shadow:0 1rem 3rem #000a,0 0 0 .6rem #5a3a1c;background:#5a3a1c}
.dmb .sq{position:relative;display:flex;align-items:center;justify-content:center}
.dmb .sq.l{background:#f0d9b5}.dmb .sq.d{background:#a77b4e}
.dmb .sq.hl{box-shadow:inset 0 0 0 .3rem #ffd166}
.dmb .sq.tg::after{content:'';width:34%;height:34%;border-radius:50%;background:#2ec4b6cc;position:absolute}
.dmb .sq.sel{background:#d6b96a}
.dmb .sq.lastm{background:#c9b44a88}
.pcs{width:78%;height:78%;border-radius:50%;box-shadow:inset 0 -.3rem .2rem #0005,0 .25rem .4rem #0008;display:flex;align-items:center;justify-content:center;font-size:1.6em;line-height:1}
.pcs.a{background:radial-gradient(circle at 35% 30%,#fff,#d8d8e4 60%,#9a9ab0);color:#c9a227}
.pcs.b{background:radial-gradient(circle at 35% 30%,#ff8a95,#d62839 60%,#7a1020);color:#ffd166}
.dmb .sq.canmove .pcs{animation:pulse 1s infinite}
.dmp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem;align-items:center}
.dmp .dmb{width:100%;font-size:.8rem}
`);

let root;
let selected = -1;

function boardHTML(v, interactive, movesFrom, targets) {
  let out = '';
  const lastSet = new Set(v.last?.path ?? []);
  for (let sq = 0; sq < 64; sq++) {
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const dark = (r + c) % 2 === 1;
    const val = v.board[sq];
    const piece = val ? `<div class="pcs ${val > 0 ? 'a' : 'b'}">${Math.abs(val) === 2 ? '♛' : ''}</div>` : '';
    out += `<div class="sq ${dark ? 'd' : 'l'} ${lastSet.has(sq) ? 'lastm' : ''} ${sq === selected ? 'sel' : ''} ${targets?.includes(sq) ? 'tg' : ''} ${interactive && movesFrom?.has(sq) ? 'canmove' : ''}" data-sq="${sq}">${piece}</div>`;
  }
  return `<div class="dmb" style="${interactive ? '' : 'font-size:2rem;width:min(100%,calc(100vh - 14rem))'}">${out}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="dm" id="dm"></div>';
      root = $('#dm', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const ids = Object.keys(v.side);
      const card = (id) => `<div class="pl ${v.turn === id && v.phase === 'play' ? 'turn' : ''}">${avatarHTML(pm[id], 'xl')}<div class="h3">${esc(pm[id]?.name ?? '')}</div><div class="pcs ${v.side[id] > 0 ? 'a' : 'b'}" style="width:3rem;height:3rem"></div><div class="sub">${v.caps[id]} pion(s) pris</div>${v.turn === id && v.phase === 'play' ? `<div class="h2">${cdHTML(v.deadline)}</div>` : ''}</div>`;
      setHTML(root, `${card(ids[0])}<div style="display:flex;flex-direction:column;gap:.6rem;align-items:center;min-height:0">${v.phase === 'over' ? `<div class="h2">${v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : '🤝 Match nul'} <span class="sub">${esc(v.why ?? '')}</span></div>` : ''}${boardHTML(v, false)}</div>${card(ids[1])}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="dmp" id="dmp"></div>';
      root = $('#dmp', el);
      selected = -1;
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.phase === 'play' && v.turn === me;
      const movesFrom = new Set((v.moves ?? []).map((m) => m[0]));
      if (!mine || !movesFrom.has(selected)) selected = -1;
      const targets = selected >= 0 ? (v.moves ?? []).filter((m) => m[0] === selected).map((m) => m[1]) : [];
      const html = `<div class="row" style="justify-content:space-between;width:100%"><b style="color:${v.side[me] > 0 ? '#ddd' : '#ff6b7a'}">Tu joues les ${v.side[me] > 0 ? 'blancs ⚪' : 'rouges 🔴'}</b><span class="h3">${v.phase === 'play' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}
        <div class="h3 tc" style="color:${mine ? 'var(--grn)' : 'var(--mut)'}">${v.phase === 'over' ? (v.winner === me ? '🏆 Gagné !' : v.winner ? '😅 Perdu' : '🤝 Nul') : mine ? '👉 À toi de jouer' : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>
        ${boardHTML(v, true, mine ? movesFrom : null, targets)}`;
      if (setHTML(root, html)) {
        $$('.sq', root).forEach((e) => (e.onclick = () => {
          if (!mine) return;
          const sq = Number(e.dataset.sq);
          if (movesFrom.has(sq)) { selected = sq; ctx.vibrate(10); root._html = null; this.update(v, ctx); return; }
          if (selected >= 0 && targets.includes(sq)) { ctx.vibrate(25); ctx.send({ a: 'move', from: selected, to: sq }); selected = -1; }
        }));
      }
    },
  },
};
