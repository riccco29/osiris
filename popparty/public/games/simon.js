import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, sfx, CHOICE_COLORS } from '/js/common.js';

injectCSS('simon', `
.sm{height:100%;display:grid;grid-template-columns:1fr 20rem;gap:1.4rem}
.sm .pads{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:1.2rem;min-height:0;aspect-ratio:1/1;height:100%;max-width:100%;margin:0 auto}
.sm .pad{border-radius:2rem;background:color-mix(in srgb,var(--c) 38%,#10102c);transition:all .12s;box-shadow:0 .6rem 0 color-mix(in srgb,var(--c) 25%,#000)}
.sm .pad.lit{background:var(--c);box-shadow:0 0 5rem var(--c),0 .6rem 0 color-mix(in srgb,var(--c) 40%,#000);transform:scale(1.03)}
.sm .mid{display:flex;flex-direction:column;gap:1rem;min-height:0;align-items:center;justify-content:center;position:relative}
.sm .info{text-align:center;font-size:2.4rem;font-weight:900;min-height:7rem;display:flex;flex-direction:column;gap:.4rem;align-items:center;justify-content:center}
.sm .len{font-size:1.4rem;color:var(--vio)}
.sm .side{display:flex;flex-direction:column;gap:.5rem}
.sm .pr{display:flex;align-items:center;gap:.5rem;padding:.3rem .8rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.07);font-weight:800;border:3px solid transparent}
.sm .pr.cur{border-color:var(--vio);background:#b388ff33}
.sm .pr.out{opacity:.3;text-decoration:line-through}
.smp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.smp .st{text-align:center;font-weight:900;font-size:1.2rem;min-height:3rem}
.smp .pp{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:.7rem}
.smp .pp button{border:0;border-radius:1.5rem;background:color-mix(in srgb,var(--c) 40%,#10102c);box-shadow:0 .4rem 0 color-mix(in srgb,var(--c) 25%,#000);touch-action:manipulation;transition:all .1s}
.smp .pp button.lit,.smp .pp button:active:not(:disabled){background:var(--c);box-shadow:0 0 2.5rem var(--c)}
.smp .pp button:disabled{opacity:.9}
.smp.off .pp button:not(.lit){opacity:.45}
`);

let root;
let tvRoot;

function flashPad(el, k, ms = 380) {
  const p = $(`[data-k="${k}"]`, el);
  if (!p) return;
  p.classList.add('lit');
  setTimeout(() => p.classList.remove('lit'), ms);
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="sm"><div class="mid"><div class="info" id="sinfo"></div><div class="pads" id="spads">${[0, 1, 2, 3].map((k) => `<div class="pad" data-k="${k}" style="--c:${CHOICE_COLORS[k]}"></div>`).join('')}</div></div><div class="side" id="sside"></div></div>`;
      tvRoot = el;
    },
    event(e, d) {
      if (e === 'flash') {
        flashPad(tvRoot, d.k);
        sfx.play('note', d.k);
      } else if (e === 'wrong') sfx.play('buzz');
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const cur = pm[v.current];
      let info;
      switch (v.phase) {
        case 'intro': info = '<div>Mémorise la suite…</div>'; break;
        case 'show': info = `<div>👀 Regarde et écoute !</div><div class="len">Suite de ${v.len}</div>`; break;
        case 'input': info = `<div style="color:${cur?.color}">${esc(cur?.name ?? '')}, à toi !</div><div class="len">${v.pos} / ${v.len} ${cdHTML(v.deadline)} s</div>`; break;
        case 'add': info = `<div style="color:${cur?.color}">${esc(cur?.name ?? '')}, ajoute une couleur !</div><div class="len">Bravo, suite répétée ✔ ${cdHTML(v.deadline)} s</div>`; break;
        case 'pause': info = v.failed && v.out.includes(v.failed) && v.out.at(-1) === v.failed ? `<div>💥 ${esc(pm[v.failed]?.name ?? '')} est éliminé(e) !</div>` : '<div>Suite rallongée… 🎵</div>'; break;
        default: info = '<div>Terminé !</div>';
      }
      setHTML($('#sinfo', tvRoot), info);
      setHTML($('#sside', tvRoot), `<div class="h3">🎹 Joueurs</div>${v.order.map((id) => `<div class="pr ${v.current === id && ['input', 'add'].includes(v.phase) ? 'cur' : ''} ${v.alive.includes(id) ? '' : 'out'}">${avatarHTML(pm[id], 'sm')}<b>${esc(pm[id]?.name ?? '')}</b>${v.alive.includes(id) ? '' : '<span style="margin-left:auto">💀</span>'}</div>`).join('')}`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = `<div class="smp" id="smp"><div class="st" id="smst"></div><div id="smb"></div><div class="pp">${[0, 1, 2, 3].map((k) => `<button data-k="${k}" style="--c:${CHOICE_COLORS[k]}"></button>`).join('')}</div></div>`;
      root = $('#smp', el);
      $$('.pp button', root).forEach((b) => b.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (b.disabled) return;
        ctx.vibrate(15);
        ctx.send({ a: 'pad', k: Number(b.dataset.k) });
      }));
    },
    event(e, d) {
      if (e === 'flash') flashPad(root, d.k, 300);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const mine = v.mine && ['input', 'add'].includes(v.phase);
      $$('.pp button', root).forEach((b) => (b.disabled = !mine));
      root.classList.toggle('off', !mine);
      setHTML($('#smb', root), mine ? barHTML(v.t0, v.deadline) : '');
      $('#smst', root).textContent = !v.alive ? '💀 Éliminé — regarde la TV'
        : v.phase === 'show' ? '👀 Regarde la TV et mémorise…'
        : v.phase === 'input' ? (mine ? `🎯 À toi ! ${v.pos}/${v.len}` : `${pm[v.current]?.name ?? ''} répète la suite…`)
        : v.phase === 'add' ? (mine ? '➕ Ajoute une couleur de ton choix !' : `${pm[v.current]?.name ?? ''} ajoute une couleur…`)
        : v.phase === 'intro' ? 'Prépare-toi !' : '…';
    },
  },
};
