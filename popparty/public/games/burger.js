import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

const INGR = { bun: '🍞', steak: '🥩', cheese: '🧀', salad: '🥬', tomato: '🍅', bacon: '🥓', onion: '🧅', pickle: '🥒', egg: '🍳' };
const NAME = { bun: 'Pain', steak: 'Steak', cheese: 'Fromage', salad: 'Salade', tomato: 'Tomate', bacon: 'Bacon', onion: 'Oignon', pickle: 'Cornichon', egg: 'Œuf' };
const KEYS = ['bun', 'steak', 'cheese', 'salad', 'tomato', 'bacon', 'onion', 'pickle', 'egg'];

injectCSS('burger', `
.bg{height:100%;display:flex;flex-direction:column;gap:1rem}
.bg .order{display:flex;align-items:center;justify-content:center;gap:.8rem;background:#fff;color:#222;border-radius:1.4rem;padding:.8rem 1.6rem;box-shadow:0 .5rem 0 #c9a46a;flex-wrap:wrap}
.bg .order .t{font-weight:900;font-size:1.4rem;color:#a2334a}
.bg .order .it{display:flex;flex-direction:column;align-items:center;font-size:3rem;line-height:1;font-weight:800;background:#f4ecdc;border-radius:1rem;padding:.4rem .7rem}
.bg .order .it small{font-size:.8rem;margin-top:.2rem}
.bg .order .it.n{outline:.25rem solid var(--teal)}
.bg .kitchens{flex:1;min-height:0;display:flex;gap:1.2rem}
.bg .k{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:.5rem;border-radius:1.4rem;background:rgba(255,255,255,.06);padding:.8rem;border:4px solid transparent;position:relative}
.bg .k.done{border-color:var(--grn);background:#1d7a4a33}
.bg .k .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.4rem}
.bg .stack{flex:1;min-height:0;display:flex;flex-direction:column-reverse;align-items:center;justify-content:flex-start;gap:0;overflow:hidden;width:100%}
.bg .stack span{font-size:3.6rem;line-height:.62;animation:pop .25s;filter:drop-shadow(0 .2rem .2rem #0006)}
.bg .k .badge{position:absolute;top:.6rem;right:.8rem;font-size:2rem}
.bg .gn{color:var(--grn);font-weight:900}
.bgp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.bgp .ord{display:flex;gap:.3rem;flex-wrap:wrap;justify-content:center;background:#fff;border-radius:1rem;padding:.5rem}
.bgp .ord span{font-size:1.9rem;background:#f4ecdc;border-radius:.6rem;padding:.1rem .3rem;opacity:.35}
.bgp .ord span.ok{opacity:1;background:#c8f0d0}
.bgp .ord span.nx{opacity:1;outline:.2rem solid #2ec4b6}
.bgp .keys{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:.5rem}
.bgp .keys button{border:0;border-radius:1.1rem;background:linear-gradient(160deg,#3b3560,#241f45);font-size:2.6rem;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 .3rem 0 #0006;touch-action:manipulation}
.bgp .keys button small{font-size:.7rem;font-weight:800;opacity:.7}
.bgp .keys button:active{transform:translateY(.25rem);box-shadow:none;background:#4a4285}
.bgp.lock .keys{opacity:.35;pointer-events:none}
`);

let root;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bg" id="bg"></div>';
      root = $('#bg', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">🍔 Commande ${v.round} / ${v.R}</span><span class="h1">${v.phase === 'cook' || v.phase === 'ready' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'cook' ? barHTML(v.t0, v.deadline) : ''}`;
      const order = `<div class="order"><span class="t">COMMANDE :</span>${v.order.map((k) => `<span class="it">${INGR[k]}<small>${NAME[k]}</small></span>`).join('')}</div>`;
      const ks = v.ids.map((id) => {
        const p = v.prog[id];
        const stack = v.order.slice(0, p).map((k) => `<span>${INGR[k]}</span>`).join('');
        const done = v.done.includes(id);
        return `<div class="k ${done ? 'done' : ''}"><div class="who">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}</div>${done ? `<span class="badge">${['🥇', '🥈', '🥉', '4'][v.done.indexOf(id)]}</span>` : ''}
          <div class="sub">${p}/${v.order.length}${(v.lock[id] ?? 0) > clock.now() ? ' 💥 raté !' : ''}</div><div class="stack">${stack}</div>${v.gain[id] !== undefined ? `<div class="gn">+${v.gain[id]}</div>` : ''}</div>`;
      }).join('');
      setHTML(root, `${head}${v.phase === 'ready' ? '<div class="h1 tc">Prépare-toi à cuisiner !</div>' : order}<div class="kitchens">${ks}</div>
        <div class="row gap2 wrap" style="justify-content:center">${v.board.map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${avatarHTML(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}</span>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="bgp" id="bgp"></div>';
      root = $('#bgp', el);
      root.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button[data-k]');
        if (!b) return;
        e.preventDefault();
        ctx.vibrate(12);
        ctx.send({ a: 'tap', k: b.dataset.k });
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const p = v.prog[me];
      const locked = (v.lock[me] ?? 0) > ctx.clock.now() || v.phase !== 'cook' || v.done.includes(me);
      const html = `<div class="row" style="justify-content:space-between"><b>Commande ${v.round}/${v.R}</b><span class="h3">${v.phase === 'cook' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'cook' ? barHTML(v.t0, v.deadline) : ''}
        <div class="ord">${v.order.map((k, i) => `<span class="${i < p ? 'ok' : i === p ? 'nx' : ''}">${INGR[k]}</span>`).join('')}</div>
        <div class="tc h3" style="color:${v.done.includes(me) ? 'var(--grn)' : '#fff'}">${v.phase === 'ready' ? 'Prépare-toi…' : v.done.includes(me) ? `✅ Terminé ! +${v.gain[me] ?? 0}` : v.phase === 'result' ? `+${v.gain[me] ?? 0}` : `Étape ${p + 1} / ${v.order.length}`}</div>
        <div class="keys">${KEYS.map((k) => `<button data-k="${k}">${INGR[k]}<small>${NAME[k]}</small></button>`).join('')}</div>`;
      root.classList.toggle('lock', locked);
      setHTML(root, html);
      const left = (v.lock[me] ?? 0) - ctx.clock.now();
      if (left > 0) setTimeout(() => root.classList.toggle('lock', v.phase !== 'cook' || v.done.includes(me)), left);
    },
  },
};
