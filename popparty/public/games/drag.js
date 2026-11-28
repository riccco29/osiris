import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('drag', `
.dr{height:100%;display:flex;flex-direction:column;gap:.8rem}
.dr .lights{display:flex;gap:1.2rem;justify-content:center;background:#111;padding:.8rem 2rem;border-radius:1.2rem;align-self:center;box-shadow:0 0 0 .3rem #333}
.dr .lights i{width:4rem;height:4rem;border-radius:50%;background:#2a1010;box-shadow:inset 0 0 1rem #000}
.dr .lights i.a{background:#ffb703;box-shadow:0 0 2rem #ffb703}
.dr .lights.go i{background:#2ec4b6;box-shadow:0 0 2.5rem #2ec4b6}
.dr .lane{position:relative;flex:1;min-height:0;border-radius:1.2rem;background:linear-gradient(180deg,#2b2d3a,#1f212c);overflow:hidden;border:3px solid transparent}
.dr .lane.win{border-color:var(--yel)}
.dr .road{position:absolute;left:0;right:0;top:55%;height:.3rem;background:repeating-linear-gradient(90deg,#fff6 0 3rem,transparent 3rem 6rem)}
.dr .finish{position:absolute;right:3%;top:0;bottom:0;width:1.2rem;background:repeating-linear-gradient(0deg,#fff 0 1rem,#111 1rem 2rem)}
.dr .car{position:absolute;bottom:22%;font-size:5.5rem;line-height:1;transform:scaleX(-1);transition:left .05s linear;filter:drop-shadow(0 .4rem .4rem #000a)}
.dr .name{position:absolute;left:1rem;top:.6rem;display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.5rem}
.dr .gauge{position:absolute;right:2rem;top:.6rem;width:15rem}
.dr .gauge .bar{height:1.4rem;border-radius:99px;background:linear-gradient(90deg,#2a6b4e 0 78%,#2ec4b6 78% 96%,#e63946 96%);position:relative;overflow:visible}
.dr .gauge .needle{position:absolute;top:-.4rem;width:.4rem;height:2.2rem;background:#fff;border-radius:3px;box-shadow:0 0 .6rem #fff;transition:left .05s linear}
.dr .info{position:absolute;left:1rem;bottom:.6rem;font-weight:800;font-size:1.3rem}
.dr .tm{position:absolute;right:2rem;bottom:.6rem;font-weight:900;font-size:2rem;color:var(--yel)}
.drp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.drp .lights{display:flex;gap:.8rem;justify-content:center;background:#111;padding:.6rem 1.2rem;border-radius:1rem;align-self:center}
.drp .lights i{width:3rem;height:3rem;border-radius:50%;background:#2a1010}
.drp .lights i.a{background:#ffb703;box-shadow:0 0 1.5rem #ffb703}
.drp .lights.go i{background:#2ec4b6;box-shadow:0 0 1.5rem #2ec4b6}
.drp .gauge{position:relative;height:3rem;border-radius:99px;background:linear-gradient(90deg,#2a6b4e 0 78%,#2ec4b6 78% 96%,#e63946 96%);margin:.6rem 0}
.drp .gauge .needle{position:absolute;top:-.5rem;width:.5rem;height:4rem;background:#fff;border-radius:3px;box-shadow:0 0 .8rem #fff}
.drp .big{flex:1;min-height:0;border:0;border-radius:2rem;font-size:3.4rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .6rem 0 #7a2a1a;touch-action:none;user-select:none}
.drp .big:active{transform:translateY(.5rem);box-shadow:none}
`);

const SPOT = 0.86;
let root;
let tick = null;
let raf = 0;
let view = null;
let colors = {};

function rpmOf(c) {
  if (!c.launched) return 0;
  if (c.gear >= 4) return 0.8;
  return Math.min(1.1, c.r0 + (c.rate * (clock.now() - c.tg)) / 1000);
}

function animate() {
  raf = requestAnimationFrame(animate);
  if (!root || !view) return;
  for (const n of root.querySelectorAll('[data-needle]')) {
    const c = view.cars[n.dataset.needle];
    if (c) n.style.left = `${Math.min(1.05, rpmOf(c)) * 95}%`;
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="dr" id="dr"></div>';
      root = $('#dr', el);
      tick = null;
      view = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(animate);
    },
    unmount() {
      cancelAnimationFrame(raf);
      root = null;
    },
    event(e, d) {
      if (e === 'tick' && root) {
        tick = d;
        view?.order.forEach((id, i) => {
          const car = root.querySelector(`[data-car="${id}"]`);
          if (car) car.style.left = `${3 + (d[i][0] / 400) * 80}%`;
          const t = root.querySelector(`[data-spd="${id}"]`);
          if (t) t.textContent = `${Math.round(d[i][1] * 3.6)} km/h • rapport ${d[i][2]}`;
        });
      }
    },
    update(v, ctx) {
      view = v;
      const pm = ctx.pmap;
      const lights = `<div class="lights ${v.green ? 'go' : ''}">${[1, 2, 3].map((k) => `<i class="${v.green ? '' : v.lights >= k ? 'a' : ''}"></i>`).join('')}</div>`;
      const lane = (id, i) => {
        const c = v.cars[id];
        return `<div class="lane ${v.phase === 'result' && v.winnerRace === id ? 'win' : ''}"><div class="road"></div><div class="finish"></div>
          <div class="name">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')} <span class="pill">🏆 ${v.wins[id]}</span></div>
          <div class="gauge"><div class="bar"><div class="needle" data-needle="${id}"></div></div></div>
          <div class="car" data-car="${id}" style="left:3%;color:${pm[id]?.color}">🏎️</div>
          <div class="info"><span data-spd="${id}">0 km/h</span> ${esc(c.msg ?? '')}${c.fs ? ' 🚫' : ''}</div>
          <div class="tm">${c.fin !== null ? `${c.fin.toFixed(2)} s` : c.rt !== null ? `réaction ${c.rt.toFixed(2)} s` : ''}</div></div>`;
      };
      const head = v.phase === 'result' ? `<div class="h2 tc">${v.winnerRace ? `🏁 ${esc(pm[v.winnerRace]?.name ?? '')} remporte la manche !` : 'Égalité !'}</div>` : `<div class="h3 tc">Manche ${v.raceNo} / ${v.total}${v.phase === 'stage' ? ' — approchez de la ligne…' : v.green ? ' — GO GO GO !' : v.phase === 'lights' ? ' — attendez le vert…' : ''}</div>`;
      setHTML(root, `${head}${lights}${v.order.map((id, i) => lane(id, i)).join('')}`);
      if (tick) v.order.forEach((id, i) => { const car = root.querySelector(`[data-car="${id}"]`); if (car) car.style.left = `${3 + (tick[i][0] / 400) * 80}%`; });
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="drp" id="drp"></div>';
      root = $('#drp', el);
      root.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.big');
        if (!b) return;
        e.preventDefault();
        ctx.vibrate(25);
        ctx.send({ a: 'tap' });
      });
      view = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(animate);
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    update(v, ctx) {
      view = v;
      const me = ctx.me.id;
      const c = v.cars[me];
      const label = v.phase === 'lights' ? (c.fs ? '🚫 Faux départ !' : 'Attends le VERT…') : v.phase === 'go' ? (!c.launched ? '🟢 GO !' : c.gear >= 4 ? '🔥 Dernier rapport !' : '⚙️ SHIFT !') : v.phase === 'result' ? (v.winnerRace === me ? '🏆 Gagné !' : v.winnerRace ? '😅 Perdu' : 'Égalité') : 'Prépare-toi…';
      const html = `<div class="row" style="justify-content:space-between"><b>Manche ${v.raceNo}/${v.total}</b><span class="pill">🏆 ${v.wins[me]}</span></div>
        <div class="lights ${v.green ? 'go' : ''}">${[1, 2, 3].map((k) => `<i class="${v.green ? '' : v.lights >= k ? 'a' : ''}"></i>`).join('')}</div>
        <div class="tc h3">${esc(c.msg ?? '')}</div>
        <div class="gauge"><div class="needle" data-needle="${me}"></div></div><div class="tc sub">Zone verte = passage de vitesse parfait</div>
        <button class="big" ${v.phase === 'result' ? 'disabled' : ''}>${label}</button>`;
      setHTML(root, html);
      void SPOT;
    },
  },
};
