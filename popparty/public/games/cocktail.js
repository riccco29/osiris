import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('cocktail', `
.ck{height:100%;display:flex;flex-direction:column;gap:.8rem}
.ck .rec{display:flex;gap:1rem;justify-content:center;align-items:center;flex-wrap:wrap}
.ck .rec .ing{display:flex;align-items:center;gap:.5rem;padding:.3rem 1rem;border-radius:99px;background:#ffffff14;font-weight:800}
.ck .rec .ing i{width:1.3rem;height:1.3rem;border-radius:50%;background:var(--c)}
.ck .bar{flex:1;min-height:0;display:flex;gap:2rem;align-items:stretch;justify-content:space-around;padding:0 2rem}
.ck .col{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;gap:.5rem;max-width:26rem}
.ck .gslot{flex:1;min-height:0;width:100%;display:flex;justify-content:center}
.glass{position:relative;height:100%;aspect-ratio:2/3;max-width:100%;border:.35rem solid #ffffffaa;border-top-width:.2rem;border-radius:.4rem .4rem 2rem 2rem;background:#ffffff0d;overflow:hidden;clip-path:polygon(0 0,100% 0,88% 100%,12% 100%)}
.glass .lay{position:absolute;left:0;right:0}
.glass .mk{position:absolute;left:0;right:0;border-top:.22rem dashed #fff;opacity:.9}
.glass .mk b{position:absolute;left:50%;transform:translateX(-50%);top:.2rem;font-size:.9rem;background:#000b;border-radius:99px;padding:0 .6rem;white-space:nowrap}
.ck .nm{font-weight:900;display:flex;align-items:center;gap:.5rem}
.ck .res{display:flex;gap:.4rem;font-weight:900;min-height:2rem}
.ck .res i{font-style:normal;padding:.1rem .6rem;border-radius:99px;background:#ffffff1a}
.ckp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.ckp .gslot{flex:1;min-height:0;display:flex;justify-content:center}
.ckp .pour{flex:none;width:100%;height:7.5rem;border:0;border-radius:2rem;font-size:1.6rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff6b9d,#c9184a);box-shadow:0 .5rem 0 #6a0f2a;touch-action:none;user-select:none}
.ckp .pour:active{transform:translateY(.4rem);box-shadow:none}
.ckp .pour:disabled{opacity:.4}
`);

let root;
let raf = 0;
let last = null;
let ctxG = null;
let localDown = 0; // début local du versement (performance.now), 0 si relâché
let tvMode = true;

function glassHTML(v, id) {
  const s = v.st[id];
  const rec = v.recipe;
  let acc = 0;
  let html = '';
  s.layers.forEach((l, i) => {
    html += `<div class="lay" style="bottom:${acc}%;height:${l.amt}%;background:${rec.layers[i][2]}"></div>`;
    acc += l.amt;
  });
  const idx = s.layers.length;
  if (idx < 3 && v.phase === 'pour') {
    let extra = 0;
    if (tvMode && s.start) extra = (clock.now() - s.start) * v.rate;
    if (!tvMode && localDown) extra = (performance.now() - localDown) * v.rate;
    extra = Math.max(0, Math.min(extra, 100 - acc));
    if (extra > 0) html += `<div class="lay" style="bottom:${acc}%;height:${extra}%;background:${rec.layers[idx][2]}"></div>`;
    html += `<div class="mk" style="bottom:${Math.min(100, acc + rec.layers[idx][1])}%"><b>${esc(rec.layers[idx][0])}</b></div>`;
  }
  return `<div class="glass">${html}</div>`;
}

function fillGlasses() {
  if (!last || !root) return;
  for (const slot of $$('.gslot', root)) setHTML(slot, glassHTML(last, slot.dataset.id));
}

function loop() {
  raf = requestAnimationFrame(loop);
  fillGlasses();
}

export default {
  tv: {
    mount(el) {
      tvMode = true;
      el.innerHTML = '<div class="ck" id="ck"></div>';
      root = $('#ck', el);
      last = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    update(v, ctx) {
      ctxG = ctx;
      last = v;
      const pm = ctx.pmap;
      const cur = (id) => v.st[id].layers.length;
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">🍹 ${esc(v.recipe.e)} ${esc(v.recipe.name)} — cocktail ${v.round}/${v.N}</span><span class="h3">${v.phase === 'pour' ? cdHTML(v.deadline) : v.phase === 'countdown' ? 'Prêts ?' : '🏁 Servi !'}</span></div>
        <div class="rec">${v.recipe.layers.map((l) => `<span class="ing"><i style="--c:${l[2]}"></i>${esc(l[0])}</span>`).join('')}</div>
        <div class="bar">${v.ids.map((id) => `<div class="col"><div class="nm">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')} — ${v.pts[id]} pts</div><div class="gslot" data-id="${id}"></div><div class="res">${v.st[id].layers.map((l) => `<i>${l.pts}</i>`).join('')}${v.st[id].done ? ' ✅' : cur(id) < 3 && v.phase === 'pour' ? `<i style="opacity:.7">→ ${esc(v.recipe.layers[cur(id)][0])}</i>` : ''}</div></div>`).join('')}</div>`);
      fillGlasses();
    },
  },

  phone: {
    mount(el, ctx) {
      tvMode = false;
      ctxG = ctx;
      el.innerHTML = '<div class="ckp"><div class="row" style="justify-content:space-between" id="ckh"></div><div id="ckb"></div><div class="tc h3" id="ckt"></div><div class="gslot" id="ckg"></div><button class="pour" id="ckbtn">…</button></div>';
      root = el;
      last = null;
      localDown = 0;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
      const btn = $('#ckbtn', el);
      $('#ckg', el).dataset.id = ctx.me.id;
      const stop = () => {
        if (!localDown) return;
        localDown = 0;
        ctx.send({ a: 'up' });
      };
      btn.addEventListener('pointerdown', (e) => {
        if (btn.disabled || localDown) return;
        e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch { /* ignoré */ }
        localDown = performance.now();
        ctx.vibrate(15);
        ctx.send({ a: 'down' });
      });
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointercancel', stop);
      btn.addEventListener('lostpointercapture', stop);
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    update(v, ctx) {
      ctxG = ctx;
      const me = ctx.me.id;
      const s = v.st[me];
      if (!s.start) localDown = 0; // le serveur a arrêté le versement (verre plein / manche finie)
      last = v;
      const idx = s.layers.length;
      const nxt = idx < 3 ? v.recipe.layers[idx] : null;
      setHTML($('#ckh', root), `<b>${esc(v.recipe.e)} ${esc(v.recipe.name)} ${v.round}/${v.N}</b><span class="pill">${v.pts[me]} pts</span>`);
      setHTML($('#ckb', root), v.phase === 'pour' ? barHTML(v.t0, v.deadline) : '');
      $('#ckt', root).textContent = v.phase === 'countdown' ? 'Prépare-toi…' : v.phase === 'result' ? `Cocktail terminé : +${s.layers.reduce((a, l) => a + l.pts, 0)} pts` : s.done ? '✅ Servi ! Attends l’autre barman' : `Verse : ${nxt?.[0] ?? ''}`;
      const btn = $('#ckbtn', root);
      const off = v.phase !== 'pour' || s.done;
      btn.disabled = off;
      btn.textContent = off ? '…' : '🫗 MAINTIENS POUR VERSER';
      fillGlasses();
    },
  },
};
