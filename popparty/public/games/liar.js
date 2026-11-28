import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function validBid(prev, qty, face, total) {
  if (qty < 1 || qty > total) return false;
  if (!prev) return true;
  const { qty: q0, face: f0 } = prev;
  if (f0 !== 1 && face !== 1) return qty > q0 || (qty === q0 && face > f0);
  if (f0 !== 1 && face === 1) return qty >= Math.ceil(q0 / 2);
  if (f0 === 1 && face !== 1) return qty >= q0 * 2 + 1;
  return qty > q0;
}

injectCSS('liar', `
.ld{height:100%;display:flex;flex-direction:column;gap:1rem}
.ld .seats{display:flex;gap:1rem;justify-content:center;flex-wrap:wrap}
.ld .seat{position:relative;display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.7rem 1rem;min-width:11rem;border-radius:1.2rem;background:rgba(255,255,255,.07);border:3px solid transparent;transition:all .3s}
.ld .seat.turn{border-color:var(--yel);background:#ffd16622;transform:scale(1.07);box-shadow:0 0 2rem #ffd16655}
.ld .seat.out{opacity:.3;filter:grayscale(1)}
.ld .seat.loser{border-color:var(--pink);background:#e6394633}
.ld .seat .nm{font-weight:900;font-size:1.15rem}
.ld .cups{font-size:1.5rem;letter-spacing:.1rem;min-height:2rem}
.ld .shown{display:flex;gap:.15rem;font-size:2.8rem;line-height:1;min-height:3rem;color:#fff}
.ld .shown .hit{color:var(--yel);text-shadow:0 0 1rem var(--yel);animation:pulse .6s infinite}
.ld .center{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:3rem}
.ld .bidbox{text-align:center}
.ld .bidbox .q{font-size:9rem;font-weight:900;line-height:1}
.ld .bidbox .f{font-size:11rem;line-height:1;color:var(--yel);text-shadow:0 0 2rem #ffd16655}
.ld .hist{display:flex;flex-direction:column;gap:.4rem;min-width:18rem}
.ld .hist .h{display:flex;align-items:center;gap:.6rem;background:rgba(255,255,255,.08);border-radius:99px;padding:.2rem .9rem .2rem .3rem;font-size:1.3rem;font-weight:800;animation:slidein .3s}
.ld .hist .h b{margin-left:auto}
.ld .banner{text-align:center;font-size:3rem;font-weight:900}
.lp-dice{display:flex;gap:.4rem;justify-content:center;flex-wrap:wrap;font-size:4.2rem;line-height:1;padding:.6rem;background:rgba(255,255,255,.08);border-radius:1.2rem}
.lp-ctl{display:flex;flex-direction:column;gap:.7rem}
.lp-step{display:flex;align-items:center;gap:.6rem;justify-content:center}
.lp-step button{width:3.4rem;height:3.4rem;border-radius:50%;border:0;background:rgba(255,255,255,.15);font-size:1.8rem;font-weight:900}
.lp-step .v{font-size:3.2rem;font-weight:900;min-width:4.5rem;text-align:center}
.lp-faces{display:grid;grid-template-columns:repeat(6,1fr);gap:.35rem}
.lp-faces button{font-size:2.3rem;line-height:1;padding:.3rem 0;border-radius:.8rem;border:3px solid transparent;background:rgba(255,255,255,.1);color:#fff}
.lp-faces button.sel{border-color:var(--yel);background:#ffd16633}
`);

let root;
let key = '';
let qty = 1;
let face = 2;

const dice = (arr, hit) => arr.map((d) => `<span class="${hit && (d === hit || (hit !== 1 && d === 1)) ? 'hit' : ''}">${FACE[d]}</span>`).join('');

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="ld" id="ld"></div>';
      root = $('#ld', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const res = v.result;
      const seats = `<div class="seats">${v.order
        .map((id) => {
          const p = pm[id];
          const n = v.count[id];
          const cls = [n === 0 ? 'out' : '', v.phase === 'bid' && v.turn === id ? 'turn' : '', res && res.loser === id ? 'loser' : ''].join(' ');
          return `<div class="seat ${cls}">${avatarHTML(p, 'lg')}<div class="nm">${esc(p?.name ?? '')}</div>
            ${res && n + (res.loser === id ? 1 : 0) > 0 && res.dice[id] ? `<div class="shown">${dice(res.dice[id], res.face)}</div>` : `<div class="cups">${n ? '🎲'.repeat(n) : '💀'}</div>`}</div>`;
        })
        .join('')}</div>`;
      let center;
      if (v.phase === 'reveal') {
        const loser = pm[res.loser];
        center = `<div class="bidbox"><div class="banner">${esc(pm[res.caller]?.name ?? '')} crie « MENTEUR ! » 🤥</div>
          <div class="h1" style="margin-top:1rem">Enchère : ${res.qty} × <span style="font-size:4rem">${FACE[res.face]}</span> — il y en avait <span style="color:var(--yel)">${res.actual}</span></div>
          <div class="banner" style="color:var(--pink);margin-top:1rem">${res.bidTrue ? `${esc(pm[res.caller]?.name ?? '')} s’est trompé(e)` : `${esc(pm[res.bidder]?.name ?? '')} bluffait !`} → ${esc(loser?.name ?? '')} perd un dé${res.eliminated ? ' et est éliminé(e) 💀' : ''}</div></div>`;
      } else {
        center = `<div class="bidbox">${v.bid ? `<div class="sub h3">Enchère de ${esc(pm[v.bid.by]?.name ?? '')}</div><div class="q">${v.bid.qty} ×</div><div class="f">${FACE[v.bid.face]}</div>` : `<div class="h1">${esc(pm[v.turn]?.name ?? '')} ouvre les enchères</div><div class="h3 sub">${v.total} dés en jeu</div>`}</div>
          <div class="hist"><div class="sub">Historique — ${v.total} dés en jeu</div>${v.history.map((h) => `<div class="h">${avatarHTML(pm[h.id], 'sm')}${esc(pm[h.id]?.name ?? '')}<b>${h.qty} × ${FACE[h.face]}</b></div>`).join('')}</div>`;
      }
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">🎲 Manche ${v.round}</span>
        <span class="h2">${v.phase === 'bid' ? `À ${esc(pm[v.turn]?.name ?? '')} de jouer — ${cdHTML(v.deadline)} s` : ''}</span><span></span></div>${barHTML(v.t0, v.deadline)}${seats}<div class="center">${center}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="ldp" style="overflow-y:auto"></div>';
      root = $('#ldp', el);
      key = '';
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = ctx.me.id;
      const myTurn = v.phase === 'bid' && v.turn === me && v.alive;
      const head = `<div class="row" style="justify-content:space-between"><b>Manche ${v.round}</b><span class="h3">${v.phase === 'bid' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'bid' ? barHTML(v.t0, v.deadline) : ''}`;
      const k = `${v.phase}${v.turn}${v.round}${v.mine.join('')}${v.bid ? v.bid.qty + '' + v.bid.face : ''}${v.alive}`;
      if (k === key) {
        const bar = $('.cdbar', root);
        if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
        return;
      }
      key = k;
      const mine = v.alive ? `<div class="sub tc">Tes dés (secrets 🤫)</div><div class="lp-dice">${v.mine.map((d) => FACE[d]).join(' ')}</div>` : '<div class="res-card"><div style="font-size:3rem">💀</div><div class="h3">Tu es éliminé(e)</div></div>';
      if (v.phase === 'reveal') {
        const r = v.result;
        setHTML(root, `${head}${mine}<div class="res-card"><div class="h2">« Menteur ! »</div><div class="card">Enchère ${r.qty} × ${FACE[r.face]} → il y en avait <b style="color:var(--yel)">${r.actual}</b></div>
          <div class="h3" style="color:${r.loser === me ? 'var(--pink)' : 'var(--grn)'}">${r.loser === me ? (r.eliminated ? 'Tu es éliminé(e) 💀' : 'Tu perds un dé…') : `${esc(pm[r.loser]?.name ?? '')} perd un dé`}</div></div>`);
        return;
      }
      if (!myTurn) {
        setHTML(root, `${head}${mine}<div class="res-card"><div class="h3">${v.bid ? `Enchère : ${v.bid.qty} × ${FACE[v.bid.face]}` : 'Aucune enchère'}</div><div class="sub">C’est à <b style="color:#fff">${esc(pm[v.turn]?.name ?? '')}</b> de jouer<span class="dots"></span></div></div>`);
        return;
      }
      if (!v.bid) { qty = 1; face = 2; }
      else if (!validBid(v.bid, qty, face, v.total)) {
        qty = v.bid.face === 1 ? v.bid.qty + 1 : v.bid.qty;
        face = v.bid.face === 6 || v.bid.face === 1 ? 2 : v.bid.face + 1;
        if (!validBid(v.bid, qty, face, v.total)) { qty = v.bid.qty + 1; face = v.bid.face; }
      }
      const draw = () => {
        const ok = validBid(v.bid, qty, face, v.total);
        setHTML(root, `${head}${mine}<div class="h3 tc" style="color:var(--yel)">À toi de jouer !</div>
          ${v.bid ? `<div class="sub tc">Enchère actuelle : <b style="color:#fff">${v.bid.qty} × ${FACE[v.bid.face]}</b> (${esc(pm[v.bid.by]?.name ?? '')})</div>` : '<div class="sub tc">Ouvre les enchères</div>'}
          <div class="lp-ctl"><div class="lp-step"><button id="qm">−</button><span class="v">${qty}</span><button id="qp">+</button><span class="sub">dé(s) de</span></div>
          <div class="lp-faces">${[1, 2, 3, 4, 5, 6].map((f) => `<button data-f="${f}" class="${f === face ? 'sel' : ''}">${FACE[f]}</button>`).join('')}</div>
          <button class="btn block xl ${ok ? '' : 'dis'}" id="bid" style="--c:var(--teal)" ${ok ? '' : 'disabled'}>Annoncer ${qty} × ${FACE[face]}</button>
          ${v.bid ? '<button class="btn block xl" id="liar" style="--c:var(--pink)">🤥 MENTEUR !</button>' : ''}</div>`);
        key = '';
        $('#qm', root).onclick = () => { qty = Math.max(1, qty - 1); draw(); };
        $('#qp', root).onclick = () => { qty = Math.min(v.total, qty + 1); draw(); };
        $$('.lp-faces button', root).forEach((b) => (b.onclick = () => { face = Number(b.dataset.f); draw(); }));
        $('#bid', root).onclick = () => { ctx.vibrate(30); ctx.send({ a: 'bid', qty, face }); };
        $('#liar', root)?.addEventListener('click', () => { ctx.vibrate(60); ctx.send({ a: 'liar' }); });
      };
      draw();
      key = k;
    },
  },
};
