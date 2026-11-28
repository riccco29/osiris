import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('uttt', `
.ut{height:100%;display:grid;grid-template-columns:18rem 1fr 18rem;gap:1.4rem;align-items:center}
.ut .pl{display:flex;flex-direction:column;align-items:center;gap:.6rem;padding:1.2rem;border-radius:1.4rem;background:rgba(255,255,255,.07);border:3px solid transparent;transition:all .3s}
.ut .pl.turn{border-color:var(--yel);background:#ffd16622;transform:scale(1.05)}
.ut .mk{font-size:4rem;font-weight:900;line-height:1}
.utb{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:.6rem;aspect-ratio:1;padding:.6rem;border-radius:1.2rem;background:#14143c;box-shadow:0 1rem 3rem #000a}
.utb .sb{position:relative;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:.2rem;padding:.25rem;border-radius:.7rem;background:#232652;transition:all .3s}
.utb .sb.act{background:#3a3480;box-shadow:0 0 0 .2rem var(--yel),0 0 1.5rem #ffd16688}
.utb .sb.x{background:#4d1d38}.utb .sb.o{background:#1d3a5e}
.utb .uc{display:flex;align-items:center;justify-content:center;font-weight:900;border-radius:.3rem;background:#ffffff0d;font-size:1.5em;line-height:1}
.utb .uc.x{color:#ff6b7a}.utb .uc.o{color:#4cc9f0}
.utb .uc.lastc{background:#ffd16655}
.utb .big{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:5em;font-weight:900;border-radius:.7rem;background:#0009;animation:pop .4s}
.utb .big.x{color:#ff6b7a}.utb .big.o{color:#4cc9f0}.utb .big.d{color:#aaa;font-size:3em}
.utp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.utp .utb{width:100%;font-size:.75rem}
`);

let root;
const SYM = { 1: '✕', 2: '◯' };

function boardHTML(v, small) {
  let out = '';
  for (let b = 0; b < 9; b++) {
    const act = v.phase === 'play' && !v.bw[b] && (v.forced < 0 || v.forced === b);
    out += `<div class="sb ${act ? 'act' : ''} ${v.bw[b] === 1 ? 'x' : v.bw[b] === 2 ? 'o' : ''}">`;
    for (let i = 0; i < 9; i++) {
      const c = v.cells[b][i];
      out += `<div class="uc ${c === 1 ? 'x' : c === 2 ? 'o' : ''} ${v.last && v.last[0] === b && v.last[1] === i ? 'lastc' : ''}" data-b="${b}" data-i="${i}">${c ? SYM[c] : ''}</div>`;
    }
    if (v.bw[b]) out += `<div class="big ${v.bw[b] === 1 ? 'x' : v.bw[b] === 2 ? 'o' : 'd'}">${v.bw[b] === 3 ? '=' : SYM[v.bw[b]]}</div>`;
    out += '</div>';
  }
  return `<div class="utb" style="${small ? '' : 'font-size:1.3rem;height:100%'}">${out}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="ut" id="ut"></div>';
      root = $('#ut', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const ids = Object.keys(v.marks);
      const card = (id) => `<div class="pl ${v.turn === id && v.phase === 'play' ? 'turn' : ''}">${avatarHTML(pm[id], 'xl')}<div class="h3">${esc(pm[id]?.name ?? '')}</div><div class="mk" style="color:${v.marks[id] === 1 ? '#ff6b7a' : '#4cc9f0'}">${SYM[v.marks[id]]}</div>${v.turn === id && v.phase === 'play' ? `<div class="h2">${cdHTML(v.deadline)}</div>` : ''}</div>`;
      setHTML(root, `${card(ids[0])}<div style="display:flex;flex-direction:column;gap:.5rem;min-height:0;height:100%;align-items:center;justify-content:center">${v.phase === 'over' ? `<div class="h2">${v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : '🤝 Match nul'}</div>` : `<div class="sub h3">${v.forced < 0 ? 'Joue dans le morpion de ton choix' : 'Doit jouer dans le morpion en surbrillance'}</div>`}${boardHTML(v, false)}</div>${card(ids[1])}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="utp" id="utp"></div>';
      root = $('#utp', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.phase === 'play' && v.turn === me;
      const html = `<div class="row" style="justify-content:space-between"><b>Tu es ${SYM[v.marks[me]]}</b><span class="h3">${v.phase === 'play' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}
        <div class="h3 tc" style="color:${mine ? 'var(--grn)' : 'var(--mut)'}">${v.phase === 'over' ? (v.winner === me ? '🏆 Gagné !' : v.winner ? '😅 Perdu' : '🤝 Nul') : mine ? (v.forced < 0 ? '👉 Joue où tu veux' : '👉 Joue dans le morpion jaune') : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>${boardHTML(v, true)}`;
      if (setHTML(root, html)) {
        $$('.uc', root).forEach((e) => (e.onclick = () => {
          if (!mine) return;
          ctx.vibrate(20);
          ctx.send({ a: 'place', b: Number(e.dataset.b), i: Number(e.dataset.i) });
        }));
      }
    },
  },
};
