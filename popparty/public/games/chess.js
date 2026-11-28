import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const G = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };

injectCSS('chess', `
.cs{height:100%;display:grid;grid-template-columns:19rem 1fr 19rem;gap:1.4rem;align-items:center}
.cs .pl{display:flex;flex-direction:column;align-items:center;gap:.5rem;padding:1.2rem;border-radius:1.4rem;background:rgba(255,255,255,.07);border:3px solid transparent;transition:all .3s}
.cs .pl.turn{border-color:var(--yel);background:#ffd16622;transform:scale(1.04)}
.cs .cap{font-size:1.6rem;min-height:2.2rem;letter-spacing:-.1rem}
.csb{position:relative;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);aspect-ratio:1;border-radius:.8rem;overflow:hidden;box-shadow:0 1rem 3rem #000a,0 0 0 .5rem #4a3326}
.csb .sq{position:relative;display:flex;align-items:center;justify-content:center;line-height:1}
.csb .sq.l{background:#f0d9b5}.csb .sq.d{background:#b58863}
.csb .sq.lm{background:#cdd26a}.csb .sq.d.lm{background:#aaa23a}
.csb .sq.ck{background:radial-gradient(circle,#ff4d6d,#b58863 75%)}
.csb .sq.sel{background:#7fd1ff !important}
.csb .sq.tg::after{content:'';width:30%;height:30%;border-radius:50%;background:#1d7a4acc;position:absolute}
.csb .sq.tg.cp::after{width:86%;height:86%;background:none;border:.3em solid #1d7a4acc}
.csb .pc2{font-size:1.9em;text-shadow:0 .05em .1em #0006}
.csb .pc2.w{color:#fff;-webkit-text-stroke:.03em #222}
.csb .pc2.b{color:#1a1a1a;-webkit-text-stroke:.02em #aaa}
.csp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem;align-items:center}
.csp .csb{width:100%;font-size:.9rem}
`);

let root;
let selected = -1;

function boardHTML(v, interactive, targets) {
  const flip = false;
  let out = '';
  for (let i = 0; i < 64; i++) {
    const sq = flip ? 63 - i : i;
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const p = v.board[sq];
    const cls = [(r + c) % 2 ? 'd' : 'l', v.last && (v.last.from === sq || v.last.to === sq) ? 'lm' : '', v.check === sq ? 'ck' : '', sq === selected ? 'sel' : '', targets?.includes(sq) ? `tg ${p ? 'cp' : ''}` : ''].join(' ');
    out += `<div class="sq ${cls}" data-sq="${sq}">${p ? `<span class="pc2 ${p[0]}">${G[p[1]]}</span>` : ''}</div>`;
  }
  return `<div class="csb" style="${interactive ? '' : 'font-size:2.4rem;width:min(100%,calc(100vh - 12rem))'}">${out}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="cs" id="cs"></div>';
      root = $('#cs', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const ids = Object.keys(v.colors);
      const card = (id) => {
        const col = v.colors[id];
        return `<div class="pl ${v.turn === id && v.phase === 'play' ? 'turn' : ''}">${avatarHTML(pm[id], 'xl')}<div class="h3">${esc(pm[id]?.name ?? '')}</div><div class="h2" style="color:${col === 'w' ? '#fff' : '#999'}">${col === 'w' ? '⚪ Blancs' : '⚫ Noirs'}</div><div class="cap">${v.captured[col].map((p) => `<span style="color:${p[0] === 'w' ? '#fff' : '#555'}">${G[p[1]]}</span>`).join('')}</div>${v.turn === id && v.phase === 'play' ? `<div class="h2">${cdHTML(v.deadline)}</div>` : ''}</div>`;
      };
      setHTML(root, `${card(ids[0])}<div style="display:flex;flex-direction:column;gap:.5rem;align-items:center;min-height:0">${v.phase === 'over' ? `<div class="h2">${v.winner ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : '🤝 Nulle'} <span class="sub">${esc(v.why ?? '')}</span></div>` : v.check >= 0 ? '<div class="h2" style="color:var(--pink)">♚ Échec !</div>' : '<div class="h2">&nbsp;</div>'}${boardHTML(v, false)}</div>${card(ids[1])}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="csp" id="csp"></div>';
      root = $('#csp', el);
      selected = -1;
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.phase === 'play' && v.turn === me;
      const from = new Set((v.moves ?? []).map((m) => m[0]));
      if (!mine || !from.has(selected)) selected = -1;
      const targets = selected >= 0 ? (v.moves ?? []).filter((m) => m[0] === selected).map((m) => m[1]) : [];
      const html = `<div class="row" style="justify-content:space-between;width:100%"><b>Tu joues les ${v.colors[me] === 'w' ? 'blancs ⚪' : 'noirs ⚫'}</b><span class="h3">${v.phase === 'play' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}
        <div class="h3 tc" style="color:${v.check >= 0 && mine ? 'var(--pink)' : mine ? 'var(--grn)' : 'var(--mut)'}">${v.phase === 'over' ? (v.winner === me ? '🏆 Gagné !' : v.winner ? '😅 Perdu' : '🤝 Nulle') : mine ? (v.check >= 0 ? '⚠️ Ton roi est en échec !' : '👉 À toi de jouer') : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>
        ${boardHTML(v, true, targets)}${v.phase === 'play' ? '<button class="btn ghost sm" id="rs">🏳️ Abandonner</button>' : ''}`;
      if (setHTML(root, html)) {
        $$('.sq', root).forEach((e) => (e.onclick = () => {
          if (!mine) return;
          const sq = Number(e.dataset.sq);
          if (from.has(sq)) { selected = sq; ctx.vibrate(10); root._html = null; this.update(v, ctx); return; }
          if (selected >= 0 && targets.includes(sq)) { ctx.vibrate(25); ctx.send({ a: 'move', from: selected, to: sq }); selected = -1; }
        }));
        $('#rs', root)?.addEventListener('click', () => { if (confirm('Abandonner la partie ?')) ctx.send({ a: 'resign' }); });
      }
    },
  },
};
