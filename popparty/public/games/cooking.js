import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('cooking', `
.ck{height:100%;display:flex;flex-direction:column;gap:1rem}
.ck .goal{display:flex;align-items:center;justify-content:center;gap:1.4rem;background:var(--card);border-radius:1.4rem;padding:.6rem 1.6rem;align-self:center}
.ck .goal .food{font-size:4.4rem;line-height:1}
.ck .goal .tx{font-size:1.8rem;font-weight:900}
.ck .pans{flex:1;min-height:0;display:flex;gap:1.2rem}
.ck .pan{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.6rem;border-radius:1.6rem;background:radial-gradient(circle at 50% 60%,#2d2d38,#17171f);position:relative;border:4px solid transparent}
.ck .pan.st{border-color:var(--teal)}
.ck .pan .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.4rem}
.ck .pan .dish{font-size:9rem;line-height:1;transition:filter .1s}
.ck .pan .flame{position:absolute;bottom:.8rem;font-size:2.6rem;animation:pulse .5s infinite}
.ck .pan .res{font-weight:900;font-size:1.6rem;min-height:2.2rem}
.ck .meter{width:80%;height:.9rem;border-radius:99px;background:linear-gradient(90deg,#e8a0a0,#e2a54a 45%,#8a5a2b 70%,#111);position:relative}
.ck .meter i{position:absolute;top:-.4rem;width:.4rem;height:1.7rem;background:#fff;border-radius:3px;box-shadow:0 0 .5rem #fff}
.ck .meter b{position:absolute;top:-1.8rem;transform:translateX(-50%);font-size:1.2rem}
.ckp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem;align-items:center}
.ckp .dish{font-size:11rem;line-height:1;filter:drop-shadow(0 .5rem .6rem #0008)}
.ckp .big{width:100%;border:0;border-radius:1.8rem;padding:1.8rem;font-size:2.2rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .5rem 0 #7a2a1a;touch-action:none;user-select:none}
.ckp .big:active{transform:translateY(.4rem);box-shadow:none}
.ckp .big:disabled{opacity:.4}
`);

const END_P = 1.25;
let root;
let raf = 0;
let view = null;
const filt = (p) => `brightness(${(1.32 - 0.92 * Math.min(1, p)).toFixed(2)}) sepia(${(0.15 + 0.85 * Math.min(1, p)).toFixed(2)}) saturate(${(0.7 + 0.9 * Math.min(1, p)).toFixed(2)})${p > 1.0 ? ' grayscale(0.6) brightness(.5)' : ''}`;

function animate() {
  raf = requestAnimationFrame(animate);
  if (!root || !view || view.phase !== 'cook') return;
  const p = Math.min(END_P, ((clock.now() - view.t0) / view.D) * END_P);
  for (const el of root.querySelectorAll('[data-pan]')) {
    const id = el.dataset.pan;
    const frozen = view.stopsLive?.[id];
    el.style.filter = filt(frozen ?? p);
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="ck" id="ck"></div>';
      root = $('#ck', el);
      view = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(animate);
    },
    unmount() {
      cancelAnimationFrame(raf);
      root = null;
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      view = { ...v, stopsLive: v.stops };
      const pans = v.ids.map((id) => {
        const stopped = v.stopped.includes(id) || v.phase === 'result';
        const sp = v.stops?.[id];
        return `<div class="pan ${stopped && v.phase === 'cook' ? 'st' : ''}"><div class="who">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}</div>
          <div class="dish" data-pan="${id}" style="filter:${v.phase === 'result' ? filt(sp ?? 1.25) : filt(0)}">${v.dish.k}</div>
          ${v.phase === 'cook' && !stopped ? '<div class="flame">🔥</div>' : ''}
          <div class="res">${v.phase === 'result' ? (sp === undefined || sp >= 1.2 ? '🔥 Carbonisé ! +0' : `${Math.abs(sp - v.dish.tau) < 0.025 ? '🌟 PARFAIT ' : ''}+${v.gain[id]}`) : stopped ? '✋ Retiré !' : ''}</div>
          <div class="meter"><b style="left:${(v.dish.tau / END_P) * 100}%">🎯</b>${v.phase === 'result' && sp !== undefined ? `<i style="left:${(sp / END_P) * 100}%"></i>` : ''}</div></div>`;
      }).join('');
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">👨‍🍳 Plat ${v.round} / ${v.R}</span><span class="h2">${v.phase === 'ready' ? `Prêts ? ${cdHTML(v.deadline)}` : ''}</span></div>
        <div class="goal"><span class="food" style="filter:${filt(v.dish.tau)}">${v.dish.k}</span><div><div class="sub">Objectif : ${esc(v.dish.name)}</div><div class="tx">${esc(v.dish.label)}</div></div></div>
        <div class="pans">${pans}</div>
        <div class="row gap2 wrap" style="justify-content:center">${v.board.map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${avatarHTML(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}</span>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="ckp" id="ckp"></div>';
      root = $('#ckp', el);
      view = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(animate);
      root.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.big')) return;
        e.preventDefault();
        ctx.vibrate(30);
        ctx.send({ a: 'stop' });
      });
    },
    unmount() {
      cancelAnimationFrame(raf);
      root = null;
    },
    update(v, ctx) {
      view = { ...v, stopsLive: v.mine !== null ? { me: v.mine } : null };
      const me = ctx.me.id;
      view.stopsLive = v.mine !== null ? { [me]: v.mine } : null;
      const stopped = v.mine !== null;
      const html = `<div class="row" style="justify-content:space-between;width:100%"><b>Plat ${v.round}/${v.R}</b><span class="h3">${v.phase === 'cook' ? cdHTML(v.deadline) : ''}</span></div>
        <div class="card tc" style="width:100%"><span class="sub">Objectif</span> <b style="font-size:1.4rem">${esc(v.dish.name)} : ${esc(v.dish.label)}</b><br><span style="font-size:2.4rem;filter:${filt(v.dish.tau)}">${v.dish.k}</span></div>
        <div class="dish" data-pan="${me}" style="filter:${v.phase === 'result' ? filt(v.mine ?? 1.25) : stopped ? filt(v.mine) : filt(0)}">${v.dish.k}</div>
        ${v.phase === 'result' ? `<div class="h2" style="color:var(--grn)">+${v.gain}</div>` : ''}
        <button class="big" ${v.phase !== 'cook' || stopped ? 'disabled' : ''}>${v.phase === 'ready' ? 'Prépare-toi…' : stopped ? '✋ Retiré !' : v.phase === 'result' ? 'Résultat' : '🍽️ RETIRER !'}</button>`;
      setHTML(root, html);
    },
  },
};
