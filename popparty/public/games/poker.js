import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';
import { playingCard, backCard } from '/js/cards.js';

injectCSS('poker', `
.pk{height:100%;display:flex;flex-direction:column;gap:.8rem;border-radius:2rem;background:radial-gradient(ellipse at 50% 40%,#1f7a4a,#0d3d26 78%);box-shadow:inset 0 0 6rem #000a;padding:1rem 1.4rem}
.pk .mid{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem}
.pk .pkb{display:flex;gap:.6rem;min-height:10rem}
.pk .pkb .pc{--w:6.6rem;animation:pop .3s both}
.pk .pkb .ph{width:6.6rem;height:9.4rem;border-radius:.8rem;border:.2rem dashed #ffffff33}
.pk .pot{font-size:2.2rem;font-weight:900;color:var(--yel);background:#0007;border-radius:99px;padding:.2rem 1.6rem}
.pk .seats{display:flex;gap:1rem;justify-content:center;align-items:flex-end}
.pk .seat{position:relative;display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:13rem;padding:.6rem .8rem;border-radius:1.2rem;background:#0005;border:3px solid transparent}
.pk .seat.act{border-color:var(--yel);background:#ffd16622}
.pk .seat.fold{opacity:.4}
.pk .seat .cs{display:flex;gap:.3rem}
.pk .seat .cs .pc{--w:3.8rem}
.pk .seat .who{display:flex;align-items:center;gap:.5rem;font-weight:900;font-size:1.2rem}
.pk .seat .ch{font-weight:900;color:var(--yel)}
.pk .seat .bt{position:absolute;top:-1.1rem;right:.4rem;background:var(--teal);color:#032;font-weight:900;border-radius:99px;padding:.1rem .8rem}
.pk .seat .dl{position:absolute;top:-1.1rem;left:.4rem;background:#fff;color:#111;font-weight:900;border-radius:50%;width:1.8rem;height:1.8rem;display:grid;place-items:center}
.pk .seat .ev{font-weight:800;color:var(--grn);font-size:1rem}
.pkp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.pkp .cards{display:flex;gap:.4rem;justify-content:center}
.pkp .cards .pc{--w:5rem}
.pkp .bd{display:flex;gap:.2rem;justify-content:center}
.pkp .bd .pc{--w:2.9rem}
.pkp .acts{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
`);

let root;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="pk" id="pk"></div>';
      root = $('#pk', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const board = [0, 1, 2, 3, 4].map((i) => (v.board[i] ? playingCard(v.board[i]) : '<div class="ph"></div>')).join('');
      const seats = v.order.map((id) => {
        const hc = v.hole[id];
        return `<div class="seat ${v.actor === id ? 'act' : ''} ${v.folded.includes(id) ? 'fold' : ''}">${v.dealer === id ? '<span class="dl">D</span>' : ''}${v.bets[id] ? `<span class="bt">${v.bets[id]}</span>` : ''}
          <div class="who">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}</div><div class="cs">${hc ? hc.map((c) => playingCard(c)).join('') : `${backCard()}${backCard()}`}</div>
          <div class="ch">💰 ${v.chips[id]}${v.allin.includes(id) ? ' • TAPIS' : ''}${v.folded.includes(id) ? ' • couché' : ''}</div>${v.evals?.[id] ? `<div class="ev">${esc(v.evals[id])}</div>` : ''}</div>`;
      }).join('');
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">♠️ Main ${v.hand} / ${v.hands} — ${{ preflop: 'avant le flop', flop: 'flop', turn: 'turn', river: 'river', showdown: 'abattage' }[v.stage]}</span><span class="h3">${v.phase === 'act' ? `${esc(pm[v.actor]?.name ?? '')} ${cdHTML(v.deadline)}` : ''}</span></div>${v.phase === 'act' ? barHTML(v.t0, v.deadline) : ''}
        <div class="mid"><div class="pot">Pot : ${v.pot}</div><div class="pkb">${board}</div><div class="h3" style="text-align:center;min-height:2.4rem">${esc(v.log ?? '')}</div></div><div class="seats">${seats}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="pkp" id="pkp"></div>';
      root = $('#pkp', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const out = v.folded.includes(me);
      const html = `<div class="row" style="justify-content:space-between"><b>Main ${v.hand}/${v.hands}</b><b>💰 ${v.chips[me]}</b></div>${v.phase === 'act' ? barHTML(v.t0, v.deadline) : ''}
        <div class="tc"><span class="pill" style="font-size:1.1rem">Pot ${v.pot}</span></div>
        <div class="bd">${[0, 1, 2, 3, 4].map((i) => (v.board[i] ? playingCard(v.board[i]) : '<div class="pc" style="opacity:.15"></div>')).join('')}</div>
        <div class="cards">${v.hole.map((c) => playingCard(c)).join('')}</div>
        ${v.result ? `<div class="res-card"><div class="h3" style="color:${v.result.winners.includes(me) ? 'var(--grn)' : 'var(--pink)'}">${v.result.winners.includes(me) ? '🏆 Tu remportes le pot !' : `${esc(v.result.winners.map((id) => pm[id]?.name ?? '').join(' & '))} gagne`}</div><div class="sub">${esc(v.log ?? '')}</div></div>`
          : v.mine ? `<div class="h3 tc" style="color:var(--grn)">👉 À toi ${cdHTML(v.deadline)}</div><div class="acts"><button class="btn" id="fold" style="--c:var(--pink)">🏳️ Se coucher</button><button class="btn" id="call" style="--c:var(--blue)">${v.toCall > 0 ? `Suivre ${v.toCall}` : 'Checker'}</button>
              ${v.canRaise ? `<button class="btn" data-r="40" style="--c:var(--teal)">Relancer +40</button><button class="btn" data-r="100" style="--c:var(--org)">Relancer +100</button><button class="btn" data-r="1000000000" style="grid-column:1/3;--c:var(--vio)">🔥 TAPIS</button>` : ''}</div>`
          : `<div class="res-card"><div class="h3">${out ? 'Tu t’es couché' : v.actor ? `Tour de ${esc(pm[v.actor]?.name ?? '')}` : '…'}</div><div class="sub">${esc(v.log ?? '')}</div></div>`}`;
      if (setHTML(root, html)) {
        $('#fold', root)?.addEventListener('click', () => ctx.send({ a: 'fold' }));
        $('#call', root)?.addEventListener('click', () => { ctx.vibrate(20); ctx.send({ a: v.toCall > 0 ? 'call' : 'check' }); });
        $$('button[data-r]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(30); ctx.send({ a: 'raise', v: Number(b.dataset.r) }); }));
      }
    },
  },
};
