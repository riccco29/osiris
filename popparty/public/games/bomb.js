import { $, $$, esc, setHTML, avatarHTML, injectCSS, sfx } from '/js/common.js';

injectCSS('bomb', `
.bm{height:100%;display:flex;flex-direction:column;gap:1rem;position:relative}
.bm .ring{flex:1;min-height:0;position:relative}
.bm .seat{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:.2rem;font-weight:900;font-size:1.2rem;transition:all .35s}
.bm .seat.has{transform:translate(-50%,-50%) scale(1.25)}
.bm .seat.has .av{box-shadow:0 0 0 .4rem var(--org),0 0 3rem var(--pink)}
.bm .seat.out{opacity:.25;filter:grayscale(1)}
.bm .bomb{position:absolute;left:50%;top:50%;font-size:10rem;transform:translate(-50%,-50%);line-height:1;transition:left .45s cubic-bezier(.4,0,.2,1),top .45s cubic-bezier(.4,0,.2,1);filter:drop-shadow(0 0 1.5rem #ff9f1c88);z-index:3}
.bm .bomb.hot{animation:bshake .12s infinite}
@keyframes bshake{0%{transform:translate(-50%,-50%) rotate(-6deg)}50%{transform:translate(-50%,-50%) rotate(6deg) scale(1.08)}100%{transform:translate(-50%,-50%) rotate(-6deg)}}
.bm .msg{text-align:center;font-size:2.4rem;font-weight:900;min-height:3.2rem}
.bm .boom{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;background:radial-gradient(circle,#ff9f1ccc,#e63946aa 50%,#0a0a1fee 80%);z-index:9;animation:pop .35s;text-align:center}
.bm .boom .e{font-size:14rem;line-height:1}
.bmp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.bmp .big{font-size:7rem;text-align:center;animation:bshake2 .25s infinite;line-height:1}
@keyframes bshake2{0%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.1)}100%{transform:rotate(-8deg)}}
.bmp .tg{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;overflow-y:auto}
.bmp .tg button{display:flex;align-items:center;gap:.5rem;border:3px solid var(--c);border-radius:1rem;background:color-mix(in srgb,var(--c) 25%,#14143c);padding:.6rem;font-weight:900;font-size:1.05rem;text-align:left}
.bmp .tg button:active{background:var(--c)}
`);

let root;
let heat = 0;
let timer = 0;
let bombEl;

/** Bip de la bombe : de plus en plus rapide avec la « chaleur » reçue du serveur. */
function schedule() {
  clearTimeout(timer);
  const period = 900 - heat * 780; // 900 ms → 120 ms
  timer = setTimeout(() => {
    sfx.play(Math.random() < 0.5 ? 'tick' : 'tock');
    if (bombEl) bombEl.classList.toggle('hot', heat > 0.55);
    schedule();
  }, Math.max(110, period));
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bm" id="bm"></div>';
      root = $('#bm', el);
      root._key = '';
      heat = 0;
      bombEl = null;
      timer = 0;
    },
    unmount() {
      clearTimeout(timer);
      timer = 0;
      root = null;
    },
    event(e, d) {
      if (e === 'heat') {
        heat = d;
        if (!timer) schedule();
      } else if (e === 'pass') sfx.play('whoosh');
    },
    update(v, ctx) {
      if (!root) return;
      const pm = ctx.pmap;
      if (v.phase === 'boom') {
        clearTimeout(timer);
        timer = 0;
        heat = 0;
      } else if (!timer && v.phase === 'play') {
        heat = 0;
        schedule();
      }
      const n = v.order.length;
      const pos = v.order.map((id, i) => {
        const a = (i / n) * Math.PI * 2 - Math.PI / 2;
        return { id, x: 50 + Math.cos(a) * 38, y: 50 + Math.sin(a) * 38 };
      });
      const key = v.order.join() + Object.keys(pm).length;
      if (root._key !== key) {
        root._key = key;
        root.innerHTML = `<div class="row" style="justify-content:space-between"><span class="pill" id="bround"></span><span class="pill" id="balive"></span></div>
          <div class="msg" id="bmsg"></div>
          <div class="ring">${pos.map((s) => `<div class="seat" data-id="${s.id}" style="left:${s.x}%;top:${s.y}%">${avatarHTML(pm[s.id], 'xl')}<span>${esc(pm[s.id]?.name ?? '')}</span><span class="sk"></span></div>`).join('')}<div class="bomb" id="bomb">💣</div></div><div id="bboom"></div>`;
        bombEl = $('#bomb', root);
      }
      $('#bround', root).textContent = `💣 Manche ${v.round}`;
      $('#balive', root).textContent = `${v.alive.length} en vie`;
      $('#bmsg', root).textContent = v.phase === 'play' ? (Date.now() < v.prep ? 'La bombe est armée… 🔥' : `${pm[v.holder]?.name ?? ''} a la bombe !`) : '';
      for (const s of $$('.seat', root)) {
        const id = s.dataset.id;
        const out = !v.alive.includes(id);
        s.classList.toggle('has', id === v.holder && v.phase === 'play');
        s.classList.toggle('out', out);
        $('.sk', s).textContent = out ? '💀' : '';
      }
      const h = pos.find((x) => x.id === v.holder);
      if (h && bombEl) {
        bombEl.style.left = `${50 + (h.x - 50) * 0.62}%`;
        bombEl.style.top = `${50 + (h.y - 50) * 0.62}%`;
      }
      const ex = v.exploded ? pm[v.exploded] : null;
      setHTML($('#bboom', root), v.phase === 'boom' && ex ? `<div class="boom"><div class="e">💥</div><div class="h1">${esc(ex.name)} explose !</div>${avatarHTML(ex, 'xxl')}<div class="h3">${v.alive.length > 1 ? `${v.alive.length} joueurs restent…` : ''}</div></div>` : '');
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="bmp" id="bmp"></div>';
      root = $('#bmp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      let html;
      if (!v.alive) html = `<div class="res-card grow"><div style="font-size:4rem">💀</div><div class="h2">Éliminé !</div><div class="sub">${v.left} joueur(s) en jeu — regarde la TV</div></div>`;
      else if (v.phase === 'boom') html = `<div class="res-card grow"><div style="font-size:5rem">💥</div><div class="h2">${esc(pm[v.exploded]?.name ?? '')} a explosé !</div><div class="sub">${v.exploded === ctx.me.id ? '' : 'Phew, tu survis 😅'}</div></div>`;
      else if (v.isHolder) {
        html = `<div class="big">💣</div><div class="h2 tc" style="color:var(--org)">Tu l’as ! Refile-la vite !</div><div class="tg">${v.targets.map((id) => `<button data-id="${id}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}</button>`).join('')}</div>`;
      } else html = `<div class="res-card grow"><div style="font-size:4rem">😰</div><div class="h2">${esc(pm[v.holder]?.name ?? '')} a la bombe</div><div class="sub">Prie pour ne pas la recevoir<span class="dots"></span></div></div>`;
      if (setHTML(root, html)) {
        $$('.tg button', root).forEach((b) => (b.onclick = () => { ctx.vibrate(30); ctx.send({ a: 'pass', id: b.dataset.id }); }));
        if (v.isHolder) ctx.vibrate([80, 40, 80]);
      }
    },
  },
};
