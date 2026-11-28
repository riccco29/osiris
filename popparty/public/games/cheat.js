import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';
import { playingCard, backCard, RANKS } from '/js/cards.js';

injectCSS('cheat', `
.ch2{height:100%;display:grid;grid-template-columns:1fr 24rem;gap:1.4rem}
.ch2 .table{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2rem;border-radius:2rem;background:radial-gradient(ellipse at center,#6b2a1f,#3a140e 75%);box-shadow:inset 0 0 6rem #000a}
.ch2 .want{font-size:1.6rem;font-weight:800;color:#ffd9b0}
.ch2 .rankbig{font-size:9rem;font-weight:900;line-height:1;color:#fff;text-shadow:0 0 2rem #ff9f1c}
.ch2 .pile{position:relative;height:11rem;width:14rem}
.ch2 .pile .pc{position:absolute;left:50%;top:50%;margin:-5.5rem 0 0 -3.5rem}
.ch2 .claim{font-size:2.2rem;font-weight:900;background:#0007;border-radius:99px;padding:.4rem 1.6rem}
.ch2 .rev{display:flex;gap:.8rem}
.ch2 .rev .pc{animation:pop .4s both}
.ch2 .seats{position:absolute;left:0;right:0;bottom:1rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap}
.ch2 .seat{display:flex;align-items:center;gap:.5rem;background:#0008;border-radius:99px;padding:.25rem 1rem .25rem .3rem;font-weight:900;font-size:1.2rem;border:3px solid transparent}
.ch2 .seat.turn{border-color:var(--yel);background:#ffd16633;transform:scale(1.1)}
.ch2 .side{display:flex;flex-direction:column;gap:.5rem}
.ch2 .lg{background:rgba(255,255,255,.08);border-radius:.8rem;padding:.4rem .8rem;font-weight:700;font-size:1.05rem;animation:slidein .3s}
.chp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.chp .hand{flex:1;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;gap:.3rem;align-content:flex-start;justify-content:center;padding:1rem 0 .4rem}
.chp .hand .pc{--w:3.6rem}
.chp .big-liar{font-size:2rem;padding:1.4rem}
`);

let root;
let sel = new Set();

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="ch2" id="ch2"></div>';
      root = $('#ch2', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const pileCards = Array.from({ length: Math.min(8, v.pileN) }, (_, i) => backCard(`lg" style="transform:rotate(${(i * 37) % 50 - 25}deg) translate(${(i * 7) % 20 - 10}px,${(i * 5) % 14 - 7}px)`)).join('');
      let center;
      if (v.phase === 'reveal' && v.reveal) {
        const r = v.reveal;
        center = `<div class="claim" style="background:${r.truth ? '#1d7a4acc' : '#a23348cc'}">${esc(pm[r.caller]?.name ?? '')} crie « MENTEUR ! » — ${r.truth ? 'c’était vrai !' : 'c’était un bluff !'}</div>
          <div class="rev">${r.cards.map((c) => playingCard(c, 'lg')).join('')}</div><div class="h3">${esc(pm[r.loser]?.name ?? '')} ramasse ${r.n} cartes 😬</div>`;
      } else if (v.phase === 'over') center = `<div class="h1">🏆 ${esc(pm[v.winner]?.name ?? '')} a gagné !</div>`;
      else {
        center = `<div class="want">On annonce des…</div><div class="rankbig">${esc(v.rankName)}</div>
          <div class="pile">${pileCards}</div><div class="sub h3">${v.pileN} carte${v.pileN > 1 ? 's' : ''} dans la pile</div>
          ${v.last && v.phase === 'challenge' ? `<div class="claim">${esc(pm[v.last.id]?.name ?? '')} pose ${v.last.n} × ${esc(v.rankName)} — ${cdHTML(v.deadline)} s pour crier « MENTEUR ! »</div>` : `<div class="claim">${esc(pm[v.turn]?.name ?? '')} doit jouer ${cdHTML(v.deadline)}</div>`}`;
      }
      setHTML(root, `<div class="table">${center}<div class="seats">${v.order.map((id) => `<div class="seat ${id === v.turn && v.phase === 'play' ? 'turn' : ''}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')} 🃏 ${v.counts[id]}</div>`).join('')}</div></div>
        <div class="side">${v.phase === 'play' || v.phase === 'challenge' ? barHTML(v.t0, v.deadline) : ''}<div class="h3">Journal</div>${[...v.log].reverse().map((l) => `<div class="lg">${esc(l)}</div>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="chp" id="chp"></div>';
      root = $('#chp', el);
      sel = new Set();
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      if (v.hand.length < sel.size || [...sel].some((i) => i >= v.hand.length)) sel = new Set();
      if (v.phase !== 'play') sel = new Set();
      const canLiar = v.phase === 'challenge' && v.last && v.last.id !== me;
      let top;
      if (v.phase === 'over') top = `<div class="res-card"><div style="font-size:4rem">${v.winner === me ? '🏆' : '🃏'}</div><div class="h2">${v.winner === me ? 'Tu as gagné !' : `${esc(pm[v.winner]?.name ?? '')} a gagné`}</div></div>`;
      else if (v.phase === 'reveal' && v.reveal) top = `<div class="res-card"><div class="h3">${v.reveal.truth ? 'C’était vrai !' : 'C’était un bluff !'}</div><div class="row gap1">${v.reveal.cards.map((c) => playingCard(c, 'sm')).join('')}</div><div class="h3" style="color:var(--pink)">${esc(pm[v.reveal.loser]?.name ?? '')} ramasse la pile</div></div>`;
      else if (canLiar) top = `<div class="tc h3">${esc(pm[v.last.id]?.name ?? '')} annonce ${v.last.n} × ${esc(v.rankName)} ${cdHTML(v.deadline)}</div><button class="btn block big-liar pulse" id="liar" style="--c:var(--pink)">🤥 MENTEUR !</button>`;
      else if (v.phase === 'challenge') top = `<div class="tc sub">Tu as annoncé ${v.last.n} × ${esc(v.rankName)}… on attend les contestations ${cdHTML(v.deadline)}</div>`;
      else top = `<div class="tc h3" style="color:${v.mine ? 'var(--grn)' : 'var(--mut)'}">${v.mine ? `👉 À toi ! Annonce des <b>${esc(v.rankName)}</b> ` + cdHTML(v.deadline) : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>`;
      const html = `${top}${v.phase === 'play' && v.mine ? `<div class="sub tc">Touche 1 à 4 cartes (vraies ou fausses !)</div>` : ''}
        <div class="hand">${v.hand.map((c, i) => playingCard(c, sel.has(i) ? 'sel' : '', `data-i="${i}"`)).join('')}</div>
        ${v.phase === 'play' && v.mine ? `<button class="btn block xl ${sel.size ? '' : 'dis'}" id="go" style="--c:var(--org)" ${sel.size ? '' : 'disabled'}>Poser ${sel.size || ''} carte${sel.size > 1 ? 's' : ''} comme « ${esc(v.rankName)} »</button>` : ''}`;
      if (setHTML(root, html)) {
        $$('.hand .pc', root).forEach((e) => (e.onclick = () => {
          if (!(v.phase === 'play' && v.mine)) return;
          const i = Number(e.dataset.i);
          if (sel.has(i)) sel.delete(i);
          else if (sel.size < 4) sel.add(i);
          ctx.vibrate(10);
          root._html = null;
          this.update(v, ctx);
        }));
        $('#go', root)?.addEventListener('click', () => { ctx.vibrate(30); ctx.send({ a: 'play', idx: [...sel] }); sel = new Set(); });
        $('#liar', root)?.addEventListener('click', () => { ctx.vibrate(60); ctx.send({ a: 'liar' }); });
      }
      void RANKS;
    },
  },
};
