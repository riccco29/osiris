import { $, $$, esc, setHTML, cdHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('cooking', `
.ck{height:100%;display:flex;flex-direction:column;gap:1rem}
.ck .goal{display:flex;align-items:center;justify-content:center;gap:1.4rem;background:var(--card);border-radius:1.4rem;padding:.6rem 1.6rem;align-self:center}
.ck .goal .food{font-size:4.4rem;line-height:1}
.ck .goal .tx{font-size:1.8rem;font-weight:900}
.ck .pans{flex:1;min-height:0;display:flex;gap:1.2rem}
.ck .pan{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.7rem;border-radius:1.6rem;background:radial-gradient(circle at 50% 60%,#2d2d38,#17171f);position:relative;border:4px solid transparent;padding:.6rem}
.ck .pan.st{border-color:var(--teal)}
.ck .pan .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.4rem}
.ck .pan .dish{font-size:8rem;line-height:1;transition:filter .1s}
.ck .pan .flame{position:absolute;bottom:.8rem;font-size:2.6rem;animation:pulse .5s infinite}
.ck .pan .res{font-weight:900;font-size:1.6rem;min-height:2.2rem;text-align:center}
.ck .pan .stt{font-weight:900;font-size:1.7rem;min-height:2.2rem;text-align:center}
/* jauge de cuisson : cru → parfait → brûlé */
.gauge{position:relative;width:92%;height:2.2rem;border-radius:99px;background:linear-gradient(90deg,#f4b6b6 0%,#eab66a 40%,#b06a2c 68%,#4a2a14 82%,#111 100%);box-shadow:inset 0 0 0 .2rem #ffffff22;margin:.9rem 0 .5rem}
.gauge .z{position:absolute;top:-.25rem;bottom:-.25rem;border-radius:.6rem}
.gauge .good{background:#2ec4b655;border:.2rem solid #2ec4b6}
.gauge .perfect{background:#ffd166cc;border:.2rem solid #fff;box-shadow:0 0 1rem #ffd166}
.gauge .needle{position:absolute;top:-.8rem;bottom:-.8rem;width:.5rem;margin-left:-.25rem;border-radius:3px;background:#fff;box-shadow:0 0 .8rem #fff,0 0 0 .1rem #000}
.gauge .needle::after{content:'▼';position:absolute;top:-1.5rem;left:50%;transform:translateX(-50%);font-size:1.2rem;color:#fff}
.gauge .lab{position:absolute;top:2.5rem;font-size:.9rem;font-weight:900;opacity:.8;transform:translateX(-50%);white-space:nowrap}
.ckp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem;align-items:center}
.ckp .dish{font-size:8rem;line-height:1;filter:drop-shadow(0 .5rem .6rem #0008)}
.ckp .stt{font-weight:900;font-size:1.7rem;text-align:center;min-height:2.3rem}
.ckp .stt.now{color:#ffd166;animation:pulse .35s infinite}
.ckp .big{width:100%;border:0;border-radius:1.8rem;padding:1.8rem;font-size:2.2rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .5rem 0 #7a2a1a;touch-action:none;user-select:none}
.ckp .big:active{transform:translateY(.4rem);box-shadow:none}
.ckp .big:disabled{opacity:.4}
`);

const END_P = 1.25;
const PERFECT = 0.05; // demi-largeur de la zone dorée
const GOOD = 0.15; // demi-largeur de la zone verte
let root;
let raf = 0;
let view = null;
let phoneMode = false;
let ctxRef = null;
let wasPerfect = false;
const filt = (p) => `brightness(${(1.32 - 0.92 * Math.min(1, p)).toFixed(2)}) sepia(${(0.15 + 0.85 * Math.min(1, p)).toFixed(2)}) saturate(${(0.7 + 0.9 * Math.min(1, p)).toFixed(2)})${p > 1.0 ? ' grayscale(0.6) brightness(.5)' : ''}`;
const pct = (x) => `${Math.max(0, Math.min(100, (x / END_P) * 100)).toFixed(2)}%`;

function gaugeHTML(tau, id, frozen) {
  const L = (x) => (x / END_P) * 100;
  return `<div class="gauge"><div class="z good" style="left:${pct(tau - GOOD)};width:${(L(tau + GOOD) - L(tau - GOOD)).toFixed(2)}%"></div><div class="z perfect" style="left:${pct(tau - PERFECT)};width:${(L(tau + PERFECT) - L(tau - PERFECT)).toFixed(2)}%"></div>
    <div class="needle" data-needle="${id}" style="left:${pct(frozen ?? 0)}"></div></div>`;
}

function statusText(p, tau) {
  const d = p - tau;
  if (d < -GOOD) return ['Ça cuit…', ''];
  if (d < -PERFECT) return ['Presque…', ''];
  if (d <= PERFECT) return ['🌟 MAINTENANT !', 'now'];
  if (d <= GOOD) return ['Un peu trop…', ''];
  if (d <= 0.32) return ['🔥 Ça brûle !', ''];
  return ['💀 Carbonisé…', ''];
}

function animate() {
  raf = requestAnimationFrame(animate);
  if (!root || !view || view.phase !== 'cook') return;
  const p = Math.min(END_P, ((clock.now() - view.t0) / view.D) * END_P);
  for (const el of $$('[data-pan]', root)) {
    const id = el.dataset.pan;
    el.style.filter = filt(view.stopsLive?.[id] ?? p);
  }
  for (const el of $$('[data-needle]', root)) {
    const id = el.dataset.needle;
    el.style.left = pct(view.stopsLive?.[id] ?? p);
  }
  for (const el of $$('[data-stt]', root)) {
    const id = el.dataset.stt;
    const frozen = view.stopsLive?.[id];
    if (frozen !== undefined) continue;
    const [txt, cls] = statusText(p, view.dish.tau);
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('now', cls === 'now');
  }
  if (phoneMode) {
    const perfect = Math.abs(p - view.dish.tau) <= PERFECT && view.stopsLive?.[ctxRef?.me?.id] === undefined;
    if (perfect && !wasPerfect) ctxRef?.vibrate?.([40, 40, 40]);
    wasPerfect = perfect;
  }
}

export default {
  tv: {
    mount(el) {
      phoneMode = false;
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
        const err = sp === undefined ? null : Math.abs(sp - v.dish.tau);
        return `<div class="pan ${stopped && v.phase === 'cook' ? 'st' : ''}"><div class="who">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}</div>
          <div class="dish" data-pan="${id}" style="filter:${v.phase === 'result' ? filt(sp ?? 1.25) : filt(0)}">${v.dish.k}</div>
          ${v.phase === 'cook' && !stopped ? '<div class="flame">🔥</div>' : ''}
          <div class="stt" data-stt="${id}">${v.phase === 'cook' ? (stopped ? '✋ Retiré !' : '') : ''}</div>
          ${gaugeHTML(v.dish.tau, id, v.phase === 'result' ? sp : undefined)}
          <div class="res">${v.phase === 'result' ? (sp === undefined || err > 0.4 ? '🔥 Carbonisé ! +0' : `${err < PERFECT ? '🌟 PARFAIT ! ' : err < GOOD ? '👍 Bien cuit ' : ''}+${v.gain[id]}`) : ''}</div></div>`;
      }).join('');
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">👨‍🍳 Plat ${v.round} / ${v.R}</span><span class="h2">${v.phase === 'ready' ? `Prêts ? ${cdHTML(v.deadline)}` : ''}</span></div>
        <div class="goal"><span class="food" style="filter:${filt(v.dish.tau)}">${v.dish.k}</span><div><div class="sub">Objectif : ${esc(v.dish.name)}</div><div class="tx">${esc(v.dish.label)}</div><div class="sub">Retire-le quand l’aiguille est dans la zone <b style="color:var(--yel)">dorée</b></div></div></div>
        <div class="pans">${pans}</div>
        <div class="row gap2 wrap" style="justify-content:center">${v.board.map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${avatarHTML(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}</span>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      phoneMode = true;
      ctxRef = ctx;
      wasPerfect = false;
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
      ctxRef = ctx;
      const me = ctx.me.id;
      view = { ...v, stopsLive: v.mine !== null ? { [me]: v.mine } : null };
      const stopped = v.mine !== null;
      const err = stopped ? Math.abs(v.mine - v.dish.tau) : null;
      const html = `<div class="row" style="justify-content:space-between;width:100%"><b>Plat ${v.round}/${v.R}</b><span class="h3">${v.phase === 'cook' ? cdHTML(v.deadline) : ''}</span></div>
        <div class="card tc" style="width:100%"><span class="sub">Objectif</span> <b style="font-size:1.35rem">${esc(v.dish.name)} : ${esc(v.dish.label)}</b><br><span class="sub">Appuie quand l’aiguille est dans la zone dorée 🌟</span></div>
        <div class="dish" data-pan="${me}" style="filter:${v.phase === 'result' ? filt(v.mine ?? 1.25) : stopped ? filt(v.mine) : filt(0)}">${v.dish.k}</div>
        ${gaugeHTML(v.dish.tau, me, v.phase === 'result' || stopped ? v.mine ?? undefined : undefined)}
        <div class="stt" data-stt="${me}">${v.phase === 'result' ? (v.mine === null || err > 0.4 ? '🔥 Carbonisé !' : err < PERFECT ? '🌟 PARFAIT !' : err < GOOD ? '👍 Bien cuit' : 'Raté de peu') : stopped ? '✋ Retiré !' : ''}</div>
        ${v.phase === 'result' ? `<div class="h2" style="color:var(--grn)">+${v.gain}</div>` : ''}
        <button class="big" ${v.phase !== 'cook' || stopped ? 'disabled' : ''}>${v.phase === 'ready' ? 'Prépare-toi…' : stopped ? '✋ Retiré !' : v.phase === 'result' ? 'Résultat' : '🍽️ RETIRER !'}</button>`;
      setHTML(root, html);
    },
  },
};
