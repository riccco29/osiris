import { $, $$, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

const COL = ['#e63946', '#ffd166', '#2ec4b6', '#2a7de1', '#9b5de5', '#ff9f1c'];

injectCSS('mastermind', `
.mm{height:100%;display:flex;flex-direction:column;gap:1rem}
.mm .boards{flex:1;min-height:0;display:flex;gap:2rem;justify-content:center}
.mm .b{display:flex;flex-direction:column;align-items:center;gap:.5rem;min-width:0;flex:1;max-width:36rem;padding:.8rem;border-radius:1.4rem;background:rgba(255,255,255,.06)}
.mm .b .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.5rem}
.mm .rowg{display:flex;align-items:center;gap:1rem;background:#0004;border-radius:99px;padding:.2rem 1rem}
.mm .pegs,.mmp .pegs{display:flex;gap:.4rem}
.mm .peg,.mmp .peg{width:2.2rem;height:2.2rem;border-radius:50%;background:var(--c);box-shadow:inset 0 -.2rem 0 #0004,0 .15rem .3rem #0007}
.mm .peg.e,.mmp .peg.e{background:#ffffff14;box-shadow:inset 0 .15rem .3rem #0008}
.mm .fb,.mmp .fb{display:grid;grid-template-columns:repeat(2,.8rem);gap:.2rem}
.mm .fb i,.mmp .fb i{width:.8rem;height:.8rem;border-radius:50%;background:#ffffff1a}
.mm .fb i.k,.mmp .fb i.k{background:#111;box-shadow:0 0 0 1px #fff}.mm .fb i.w,.mmp .fb i.w{background:#fff}
.mmp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.mmp .hist{flex:1;min-height:0;overflow-y:auto;display:flex;flex-direction:column-reverse;gap:.3rem}
.mmp .rowg{display:flex;align-items:center;justify-content:space-between;background:#0004;border-radius:99px;padding:.2rem .8rem}
.mmp .peg{width:2.3rem;height:2.3rem}
.mmp .cur{display:flex;gap:.6rem;justify-content:center}
.mmp .cur button{width:4rem;height:4rem;border-radius:50%;border:3px solid #fff5;background:#ffffff14;padding:0}
.mmp .pal{display:grid;grid-template-columns:repeat(6,1fr);gap:.4rem}
.mmp .pal button{aspect-ratio:1;border-radius:50%;border:3px solid #fff;background:var(--c);padding:0;box-shadow:0 .25rem 0 #0006}
`);

let root;
let cur = [-1, -1, -1, -1];
let slot = 0;

const peg = (c) => `<span class="peg ${c < 0 ? 'e' : ''}" style="--c:${COL[c] ?? '#fff'}"></span>`;
const fb = (r) => `<div class="fb">${[...Array(4)].map((_, i) => `<i class="${i < r.black ? 'k' : i < r.black + r.white ? 'w' : ''}"></i>`).join('')}</div>`;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="mm" id="mm"></div>';
      root = $('#mm', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const board = (id) => `<div class="b"><div class="who">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')} <span class="sub">${v.rows[id].length}/${v.max}</span></div>
        ${[...Array(v.max)].map((_, i) => { const r = v.rows[id][i]; return `<div class="rowg"><div class="pegs">${(r ? r.g : [-1, -1, -1, -1]).map(peg).join('')}</div>${r ? fb(r) : '<div class="fb"><i></i><i></i><i></i><i></i></div>'}</div>`; }).join('')}
        ${v.secret ? `<div class="sub">Code à trouver :</div><div class="pegs">${v.secret[v.order.find((x) => x !== id)].map(peg).join('')}</div>` : ''}</div>`;
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">🔐 Mastermind Duel</span><span class="h2">${v.phase === 'over' ? (v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} casse le code !` : 'Égalité') : `${cdHTML(v.deadline)} s`}</span></div>
        <div class="boards">${v.order.map(board).join('')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="mmp" id="mmp"></div>';
      root = $('#mmp', el);
      cur = [-1, -1, -1, -1];
      slot = 0;
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.rows[me];
      const full = cur.every((c) => c >= 0);
      const html = `<div class="row" style="justify-content:space-between"><b>Trouve le code de ${esc(pm[v.oid]?.name ?? '')}</b><span class="h3">${mine.length}/${v.max}</span></div>
        ${v.phase === 'over' ? `<div class="res-card"><div style="font-size:3rem">${v.winner === me ? '🏆' : v.winner ? '😅' : '🤝'}</div><div class="h3">${v.winner === me ? 'Code cassé !' : v.winner ? 'L’adversaire a été plus rapide' : 'Égalité'}</div><div class="pegs">${v.secret[v.oid].map(peg).join('')}</div></div>` : ''}
        <div class="hist">${mine.map((r) => `<div class="rowg"><div class="pegs">${r.g.map(peg).join('')}</div>${fb(r)}</div>`).reverse().join('')}</div>
        ${v.phase === 'play' && mine.length < v.max ? `<div class="cur">${cur.map((c, i) => `<button data-s="${i}" style="background:${c >= 0 ? COL[c] : ''};${i === slot ? 'border-color:#ffd166' : ''}"></button>`).join('')}</div>
        <div class="pal">${COL.map((c, i) => `<button data-c="${i}" style="--c:${c}"></button>`).join('')}</div>
        <div class="row gap1"><button class="btn ghost grow" id="clr">⌫ Effacer</button><button class="btn grow ${full ? '' : 'dis'}" id="ok" style="--c:var(--teal)" ${full ? '' : 'disabled'}>✓ Valider</button></div>` : ''}`;
      if (setHTML(root, html)) {
        $$('.cur button', root).forEach((b) => (b.onclick = () => { slot = Number(b.dataset.s); root._html = null; this.update(v, ctx); }));
        $$('.pal button', root).forEach((b) => (b.onclick = () => {
          cur[slot] = Number(b.dataset.c);
          const nx = cur.findIndex((c) => c < 0);
          slot = nx >= 0 ? nx : Math.min(3, slot + 1);
          ctx.vibrate(10);
          root._html = null;
          this.update(v, ctx);
        }));
        $('#clr', root)?.addEventListener('click', () => { cur = [-1, -1, -1, -1]; slot = 0; root._html = null; this.update(v, ctx); });
        $('#ok', root)?.addEventListener('click', () => { ctx.vibrate(30); ctx.send({ a: 'guess', g: cur }); cur = [-1, -1, -1, -1]; slot = 0; });
      }
    },
  },
};
