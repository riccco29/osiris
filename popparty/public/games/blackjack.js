import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';
import { playingCard, backCard } from '/js/cards.js';

injectCSS('blackjack', `
.bj{height:100%;display:flex;flex-direction:column;gap:.6rem;border-radius:2rem;background:radial-gradient(ellipse at 50% 30%,#1f7a4a,#0d3d26 75%);box-shadow:inset 0 0 6rem #000a;padding:1rem 1.4rem}
.bj .dl{display:flex;flex-direction:column;align-items:center;gap:.3rem;min-height:14rem}
.bj .cards{display:flex;gap:.4rem;justify-content:center;min-height:9rem}
.bj .cards .pc{--w:6rem;animation:pop .3s both}
.bj .tot{font-weight:900;font-size:1.6rem;background:#0008;border-radius:99px;padding:.1rem 1rem}
.bj .seats{flex:1;min-height:0;display:flex;gap:1rem;justify-content:center;align-items:flex-end}
.bj .seat{display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:0;flex:1;max-width:22rem;padding:.6rem;border-radius:1.2rem;background:#0004;border:3px solid transparent;position:relative}
.bj .seat.act{border-color:var(--yel);background:#ffd16622}
.bj .seat .who{display:flex;align-items:center;gap:.5rem;font-weight:900;font-size:1.2rem}
.bj .seat .cards .pc{--w:4.4rem}
.bj .seat .cards{min-height:6.4rem;flex-wrap:wrap}
.bj .chips{font-weight:900;color:var(--yel)}
.bj .tag{position:absolute;top:-1rem;font-size:1.3rem;font-weight:900;border-radius:99px;padding:.15rem .9rem;background:#444;animation:pop .3s}
.bj .tag.w{background:#1d7a4a}.bj .tag.l{background:#a23348}.bj .tag.p{background:#6b6b6b}.bj .tag.b{background:#b8901d}
.bjp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.bjp .cards{display:flex;gap:.3rem;justify-content:center;flex-wrap:wrap}
.bjp .cards .pc{--w:4.4rem}
.bjp .chipsrow{display:grid;grid-template-columns:repeat(4,1fr);gap:.5rem}
.bjp .chipsrow button{aspect-ratio:1;border-radius:50%;border:.4rem dashed #fff;font-weight:900;font-size:1.3rem;color:#fff;background:var(--c);box-shadow:0 .3rem 0 #0006}
`);

let root;
const TAGS = { blackjack: ['BLACKJACK !', 'b'], bust: ['BUST', 'l'], stand: ['', ''] };

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bj" id="bj"></div>';
      root = $('#bj', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const dealer = v.dealer.map((c) => (c ? playingCard(c) : backCard())).join('');
      const seats = v.ids.map((id) => {
        const r = v.result?.[id];
        const st = v.status[id];
        const tag = r ? [`${r.label}${r.d ? ` ${r.d > 0 ? '+' : ''}${r.d}` : ''}`, r.d > 0 ? 'w' : r.d < 0 ? 'l' : 'p'] : st ? TAGS[st] : ['', ''];
        return `<div class="seat ${v.acting === id ? 'act' : ''}">${tag[0] ? `<span class="tag ${tag[1]}">${esc(tag[0])}</span>` : ''}<div class="who">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}</div>
          <div class="cards">${v.hands[id].map((c) => playingCard(c)).join('')}</div>
          ${v.hands[id].length ? `<div class="tot">${v.totals[id]}</div>` : ''}<div class="chips">🪙 ${v.chips[id]}${v.bets[id] ? ` • mise ${v.bets[id]}` : ''}${v.phase === 'bet' && !v.bets[id] ? ' ⏳' : ''}</div></div>`;
      }).join('');
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">🎰 Main ${v.hand} / ${v.R}</span><span class="h3">${v.phase === 'bet' ? `Placez vos mises ${cdHTML(v.deadline)}` : v.phase === 'act' ? `${esc(pm[v.acting]?.name ?? '')} joue ${cdHTML(v.deadline)}` : v.phase === 'dealer' ? 'Le croupier joue…' : v.phase === 'result' ? 'Résultats' : ''}</span></div>
        <div class="dl"><div class="sub">Croupier</div><div class="cards">${dealer}</div>${v.dealer.length ? `<div class="tot">${v.dealerTotal}</div>` : ''}</div><div class="seats">${seats}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="bjp" id="bjp"></div>';
      root = $('#bjp', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const mine = v.acting === me;
      const hand = v.hands[me];
      const r = v.result?.[me];
      const html = `<div class="row" style="justify-content:space-between"><b>Main ${v.hand}/${v.R}</b><b>🪙 ${v.chips[me]}</b></div>${['bet', 'act'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}
        <div class="tc sub">Croupier : ${v.dealer.length ? `${v.dealer[0] ? '' : ''}${v.dealerTotal}${v.phase === 'bet' || v.phase === 'deal' || v.phase === 'act' ? ' + ?' : ''}` : '—'}</div>
        ${v.phase === 'bet' ? (v.bets[me] ? `<div class="res-card grow"><div style="font-size:3rem">🪙</div><div class="h2">Mise : ${v.bets[me]}</div><div class="sub">On attend les autres<span class="dots"></span></div></div>` : `<div class="h3 tc">Combien tu mises ?</div><div class="chipsrow">${[25, 50, 100, 250].map((c, i) => `<button data-v="${c}" style="--c:${['#2a7de1', '#2ec4b6', '#e63946', '#9b5de5'][i]}" ${v.chips[me] < c ? 'disabled' : ''}>${c}</button>`).join('')}</div>`)
          : `<div class="cards">${hand.map((c) => playingCard(c)).join('')}</div><div class="tc h1">${v.totals[me]}</div>
            <div class="tc h3" style="color:${r ? (r.d > 0 ? 'var(--grn)' : r.d < 0 ? 'var(--pink)' : 'var(--mut)') : '#fff'}">${r ? `${r.label} ${r.d ? (r.d > 0 ? '+' : '') + r.d : ''}` : v.status[me] === 'bust' ? '💥 Dépassé !' : v.status[me] === 'blackjack' ? '🂡 BLACKJACK !' : mine ? '👉 À toi ' + cdHTML(v.deadline) : v.status[me] === 'stand' ? '✋ Tu restes' : 'Patiente…'}</div>
            ${mine ? `<div class="col gap1"><button class="btn block xl" id="hit" style="--c:var(--teal)">🃏 Carte</button><div class="row gap1"><button class="btn grow" id="stand" style="--c:var(--blue)">✋ Rester</button><button class="btn grow ${v.canDouble ? '' : 'dis'}" id="dbl" style="--c:var(--org)" ${v.canDouble ? '' : 'disabled'}>×2 Doubler</button></div></div>` : ''}`}`;
      if (setHTML(root, html)) {
        $$('.chipsrow button', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'bet', v: Number(b.dataset.v) }); }));
        $('#hit', root)?.addEventListener('click', () => { ctx.vibrate(20); ctx.send({ a: 'hit' }); });
        $('#stand', root)?.addEventListener('click', () => ctx.send({ a: 'stand' }));
        $('#dbl', root)?.addEventListener('click', () => ctx.send({ a: 'double' }));
      }
    },
  },
};
