import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS, clock } from '/js/common.js';

const FACE = { n: '🐹', g: '🌟', b: '💣' };

injectCSS('mole', `
.ml{height:100%;display:grid;grid-template-columns:1fr 22rem;gap:1.4rem}
.ml .field{display:flex;flex-direction:column;gap:1rem;min-height:0}
.ml .holes{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:1.2rem;padding:1.2rem;border-radius:2rem;background:linear-gradient(180deg,#3d6b2a,#2a4d1c);box-shadow:inset 0 0 3rem #0008}
.ml .hole{position:relative;border-radius:50%;background:radial-gradient(ellipse at 50% 60%,#1a0f08 55%,#3a2512 56%);display:flex;align-items:center;justify-content:center;overflow:hidden;box-shadow:inset 0 -1rem 2rem #000a}
.ml .hole .num{position:absolute;bottom:.6rem;font-size:1.2rem;font-weight:900;color:#ffffff44}
.ml .hole .m{position:absolute;font-size:8rem;line-height:1;bottom:-9rem;transition:bottom .12s ease-out;filter:drop-shadow(0 .3rem .3rem #0008)}
.ml .hole.up .m{bottom:1.2rem}
.ml .hole.g .m{filter:drop-shadow(0 0 1.5rem #ffd166)}
.ml .hole .fx{position:absolute;top:.4rem;font-size:1.8rem;font-weight:900;animation:floatfx .9s forwards;pointer-events:none;text-shadow:0 0 .5rem #000}
@keyframes floatfx{from{transform:translateY(0);opacity:1}to{transform:translateY(-3rem);opacity:0}}
.ml .side{display:flex;flex-direction:column;gap:1rem;min-height:0}
.ml .feed{display:flex;flex-direction:column;gap:.3rem;font-weight:800;font-size:1.05rem}
.ml .feed div{background:rgba(255,255,255,.07);border-radius:99px;padding:.2rem .8rem}
.ml .gp{color:var(--grn)}.ml .gm{color:var(--pink)}
.mlp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.mlp .st{text-align:center;font-weight:900;font-size:1.1rem}
.mlp .gridp{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:.6rem}
.mlp .gridp button{border:0;border-radius:1.2rem;background:linear-gradient(180deg,#6b4a2e,#4a321d);color:#ffffff66;font-size:2.4rem;font-weight:900;box-shadow:0 .4rem 0 #2a1a0d;touch-action:manipulation}
.mlp .gridp button:active{transform:translateY(.3rem);box-shadow:none;background:#8d5a3b}
.mlp.locked .gridp{opacity:.35;pointer-events:none}
`);

let root;
let seen = new Set();

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="ml"><div class="field"><div class="row" style="justify-content:space-between"><span class="pill">🐹 Chasse aux Taupes</span><span class="h1" id="mtime"></span></div><div id="mbar"></div><div class="holes" id="mh">${Array.from({ length: 9 }, (_, i) => `<div class="hole" data-h="${i}"><span class="num">${i + 1}</span><span class="m"></span></div>`).join('')}</div></div><div class="side" id="ms"></div></div>`;
      root = el;
      seen = new Set();
    },
    event(e, d, ctx) {
      if (e === 'hit') {
        const hole = $(`.hole[data-h="${d.h}"]`, root);
        if (!hole) return;
        const f = document.createElement('div');
        f.className = 'fx';
        f.style.color = d.pts > 0 ? '#80ed99' : '#ff4d6d';
        f.textContent = `${d.pts > 0 ? '+' : ''}${d.pts} ${ctx.pmap[d.by]?.name ?? ''}`;
        hole.appendChild(f);
        setTimeout(() => f.remove(), 950);
      }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      setHTML($('#mtime', root), v.phase === 'over' ? '🏁' : cdHTML(v.deadline));
      setHTML($('#mbar', root), v.phase === 'play' ? barHTML(v.t0, v.deadline) : '');
      for (const h of $$('.hole', root)) {
        const m = v.moles.find((x) => x.hole === Number(h.dataset.h));
        h.classList.toggle('up', !!m);
        h.classList.toggle('g', m?.type === 'g');
        $('.m', h).textContent = m ? FACE[m.type] : '';
      }
      setHTML($('#ms', root), `<div class="h3">🏆 Scores</div>${boardHTML(v.board, pm, { max: 8 })}
        <div class="feed">${[...v.feed].reverse().map((f) => `<div>${esc(pm[f.id]?.name ?? '')} <span class="${f.pts > 0 ? 'gp' : 'gm'}">${f.pts > 0 ? '+' : ''}${f.pts}</span> ${f.kind === 'miss' ? '(à côté !)' : f.kind === 'b' ? '💣' : f.kind === 'g' ? '🌟' : '🐹'}</div>`).join('')}</div>
        ${v.phase === 'countdown' ? `<div class="h2 tc">Prêts ? ${cdHTML(v.deadline)}</div>` : ''}`);
      void clock;
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = `<div class="mlp" id="mlp"><div class="st" id="mst"></div><div id="mbp"></div><div class="gridp">${Array.from({ length: 9 }, (_, i) => `<button data-h="${i}">${i + 1}</button>`).join('')}</div></div>`;
      root = $('#mlp', el);
      $$('.gridp button', root).forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); ctx.send({ a: 'hit', h: Number(b.dataset.h) }); ctx.vibrate(10); }));
    },
    update(v, ctx) {
      setHTML($('#mbp', root), v.phase === 'play' ? barHTML(v.t0, v.deadline) : '');
      $('#mst', root).textContent = v.phase === 'countdown' ? 'Prépare-toi…' : v.phase === 'over' ? 'Terminé !' : `${v.score} pts • ${v.rank}${v.rank === 1 ? 'er' : 'e'} • regarde la TV !`;
      root.classList.toggle('locked', v.phase !== 'play');
      // blocage temporaire après une fausse frappe
      const left = v.locked - ctx.clock.now();
      if (left > 0) {
        root.classList.add('locked');
        setTimeout(() => root.classList.toggle('locked', v.phase !== 'play'), left);
      }
    },
  },
};
