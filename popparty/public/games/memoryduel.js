import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('memoryduel', `
.md2{height:100%;display:grid;grid-template-columns:1fr 18rem;gap:1.2rem}
.md2 .gridw{min-height:0;display:flex;align-items:center;justify-content:center}
.mdg{display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,1fr);gap:.7rem;height:100%;aspect-ratio:6/4;max-width:100%}
.mdc{position:relative;border-radius:1rem;perspective:60rem;border:0;background:none;padding:0;cursor:pointer;min-width:0}
.mdc .in{position:absolute;inset:0;transition:transform .35s;transform-style:preserve-3d}
.mdc.up .in{transform:rotateY(180deg)}
.mdc .f,.mdc .b{position:absolute;inset:0;border-radius:1rem;backface-visibility:hidden;display:grid;place-items:center}
.mdc .b{background:repeating-linear-gradient(45deg,#4b3fbf,#4b3fbf .8rem,#5b4fd8 .8rem,#5b4fd8 1.6rem);border:.25rem solid #ffffff44;font-size:2rem;color:#fff6}
.mdc .f{transform:rotateY(180deg);background:#fff;font-size:min(7rem,9vh);border:.3rem solid var(--o,#ddd)}
.mdc.won .f{background:color-mix(in srgb,var(--o) 30%,#fff)}
.mdc.won{opacity:.95}
.md2 .side{display:flex;flex-direction:column;gap:.7rem}
.md2 .pr{display:flex;align-items:center;gap:.6rem;padding:.5rem 1rem .5rem .5rem;border-radius:99px;background:rgba(255,255,255,.08);font-weight:900;border-left:.5rem solid var(--c)}
.md2 .pr.act{background:rgba(255,209,102,.25);outline:.2rem solid var(--yel)}
.mdp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.mdp .mdg{flex:1;height:auto;width:100%;aspect-ratio:auto;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(6,1fr);gap:.4rem}
.mdp .mdc .f{font-size:min(3rem,6.5vh)}
`);

let root;

function grid(v, pm, interactive) {
  return `<div class="mdg">${v.cells.map((c, i) => `<button class="mdc ${c.s ? 'up' : ''} ${c.s === 2 ? 'won' : ''}" data-i="${i}" ${interactive ? '' : 'tabindex="-1"'} style="--o:${c.o ? pm[c.o]?.color : '#ddd'}"><div class="in"><div class="b">?</div><div class="f">${c.c ?? ''}</div></div></button>`).join('')}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="md2"><div class="gridw" id="mdg"></div><div class="side" id="mds"></div></div>';
      root = el;
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      setHTML($('#mdg', root), grid(v, pm, false));
      setHTML($('#mds', root), `<div class="h3">🧠 Memory Duel</div>${v.ids.map((id) => `<div class="pr ${v.turn === id && v.phase === 'play' ? 'act' : ''}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">🃏 ${v.pairs[id]}</span></div>`).join('')}${v.phase === 'play' ? `<div class="h3">À ${esc(pm[v.turn]?.name ?? '')} de jouer ${cdHTML(v.deadline)}</div>${barHTML(v.t0, v.deadline)}` : ''}<div class="sub">${esc(v.log)}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="mdp" id="mdp"></div>';
      root = $('#mdp', el);
      root.addEventListener('click', (e) => {
        const b = e.target.closest('.mdc');
        if (!b || b.dataset.i === undefined) return;
        ctx.vibrate(15);
        ctx.send({ a: 'flip', i: Number(b.dataset.i) });
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const mine = v.turn === me && v.phase === 'play';
      setHTML(root, `<div class="row" style="justify-content:space-between"><b>${mine ? '👉 À toi !' : `Tour de ${esc(ctx.pmap[v.turn]?.name ?? '')}`}</b><span class="pill">🃏 ${v.pairs[me]} · ${v.ids.filter((i) => i !== me).map((i) => v.pairs[i]).join('')}</span></div>${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}${grid(v, ctx.pmap, mine)}`);
    },
  },
};
