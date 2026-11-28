import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, toast } from '/js/common.js';
import { playingCard, backCard } from '/js/cards.js';
import { analyze } from '/js/rummy-lib.js';

injectCSS('rummy', `
.rm{height:100%;display:grid;grid-template-columns:15rem 1fr 18rem;gap:1.2rem}
.rm .piles{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4rem}
.rm .piles .pc{--w:6.4rem}
.rm .piles .lab{font-weight:800;color:var(--mut);text-align:center;font-size:1rem}
.rm .felt{border-radius:2rem;background:radial-gradient(ellipse at center,#7a5a14,#3d2c08 80%);box-shadow:inset 0 0 6rem #000a;padding:1rem;display:flex;flex-wrap:wrap;gap:.8rem;align-content:flex-start;overflow:hidden}
.rm .meld{display:flex;gap:.2rem;background:#0005;border-radius:.8rem;padding:.4rem;border-bottom:.3rem solid var(--c);animation:pop .3s}
.rm .meld .pc{--w:3.1rem}
.rm .side{display:flex;flex-direction:column;gap:.5rem}
.rm .pr{display:flex;align-items:center;gap:.5rem;padding:.3rem .8rem .3rem .3rem;border-radius:99px;background:rgba(255,255,255,.07);font-weight:800;border:3px solid transparent;border-left:.5rem solid var(--c)}
.rm .pr.turn{border-color:var(--yel);background:#ffd16622}
.rm .lg{background:rgba(255,255,255,.08);border-radius:.8rem;padding:.35rem .7rem;font-weight:700;font-size:.95rem}
.rmp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.4rem}
.rmp .tbl{display:flex;flex-wrap:wrap;gap:.3rem;max-height:7.4rem;overflow-y:auto;background:#3d2c08;border-radius:.8rem;padding:.3rem}
.rmp .meld{display:flex;background:#0005;border-radius:.5rem;padding:.15rem;gap:.1rem;border-bottom:.2rem solid var(--c);flex:none}
.rmp .meld .pc{--w:2.1rem}
.rmp .meld.tg{outline:.2rem solid var(--yel)}
.rmp .hand{flex:1;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;gap:.25rem;align-content:flex-start;justify-content:center;padding:.9rem 0 .3rem}
.rmp .hand .pc{--w:3.5rem}
.rmp .hand .pc.stg{opacity:.4;filter:grayscale(.7)}
.rmp .piles{display:flex;gap:.8rem;justify-content:center;align-items:center}
.rmp .piles .pc{--w:3.6rem}
.rmp .acts{display:grid;grid-template-columns:1fr 1fr;gap:.4rem}
.rmp .acts .btn{padding:.7rem .3rem;font-size:.95rem}
`);

let root;
let sel = new Set();
let staged = [];
let lastLen = -1;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="rm" id="rm"></div>';
      root = $('#rm', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const melds = v.table.map((m) => `<div class="meld" style="--c:${pm[m.owner]?.color}">${m.seq.map((s) => playingCard(s.c)).join('')}</div>`).join('');
      setHTML(root, `<div class="piles"><div>${backCard('lg')}<div class="lab">Pioche (${v.stockN})</div></div><div>${v.top ? playingCard(v.top, 'lg') : '<div class="pc" style="opacity:.2"></div>'}<div class="lab">Défausse</div></div></div>
        <div class="felt">${melds || '<div class="sub h2" style="margin:auto">Aucune combinaison posée</div>'}</div>
        <div class="side"><div class="h3">${v.phase === 'over' ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : `Tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> ${cdHTML(v.deadline)}`}</div>${v.phase !== 'over' ? barHTML(v.t0, v.deadline) : ''}
        ${v.order.map((id) => `<div class="pr ${id === v.turn && v.phase !== 'over' ? 'turn' : ''}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto">🃏 ${v.counts[id]}${v.opened[id] ? ' ✅' : ''}</span></div>`).join('')}
        <div class="lg">${esc(v.log ?? '')}</div><div class="sub" style="font-size:.9rem">✅ = a ouvert (51 pts)</div></div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="rmp" id="rmp"></div>';
      root = $('#rmp', el);
      sel = new Set();
      staged = [];
      lastLen = -1;
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = ctx.me.id;
      if (v.hand.length !== lastLen) { sel = new Set(); staged = []; lastLen = v.hand.length; }
      if (!v.mine || v.phase !== 'play') { sel = new Set(); staged = []; }
      const stagedSet = new Set(staged.flat());
      const selCards = [...sel].map((i) => v.hand[i]);
      const selA = selCards.length >= 3 ? analyze(selCards) : null;
      const stagedPts = staged.reduce((a, g) => a + (analyze(g.map((i) => v.hand[i]))?.pts ?? 0), 0);
      const canSend = staged.length > 0 || !!selA;
      const total = stagedPts + (staged.length ? 0 : selA?.pts ?? 0);
      const opened = v.opened[me];
      const melds = v.table.map((m, k) => `<div class="meld ${v.mine && v.phase === 'play' && opened && sel.size ? 'tg' : ''}" data-m="${k}" style="--c:${pm[m.owner]?.color}">${m.seq.map((s) => playingCard(s.c)).join('')}</div>`).join('');
      let body;
      if (v.phase === 'over') body = `<div class="res-card grow"><div style="font-size:4rem">${v.winner === me ? '🏆' : '🂡'}</div><div class="h2">${v.winner === me ? 'Tu as gagné !' : `${esc(pm[v.winner]?.name ?? '')} a gagné`}</div></div>`;
      else {
        body = `<div class="piles">${v.mine && v.phase === 'draw' ? `<button data-d="stock" style="background:none;border:0">${backCard()}</button><button data-d="discard" style="background:none;border:0">${v.top ? playingCard(v.top) : ''}</button>` : `${backCard()}${v.top ? playingCard(v.top) : ''}`}
          <div class="tc"><div class="h3" style="color:${v.mine ? 'var(--grn)' : 'var(--mut)'}">${v.mine ? (v.phase === 'draw' ? '👉 Pioche ou prends la défausse' : '🃏 Pose / défausse') + ' ' + cdHTML(v.deadline) : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div></div></div>
          <div class="hand">${v.hand.map((c, i) => playingCard(c, `${sel.has(i) ? 'sel' : ''} ${stagedSet.has(i) ? 'stg' : ''}`, `data-i="${i}"`)).join('')}</div>
          ${v.mine && v.phase === 'play' ? `<div class="sub tc" style="font-size:.85rem">${opened ? 'Tu as ouvert ✅' : `Ouverture : ${total}/${v.open} pts`}${staged.length ? ` • ${staged.length} groupe(s) prêt(s)` : ''}</div>
          <div class="acts"><button class="btn ${selA ? '' : 'dis'}" id="grp" style="--c:var(--blue)" ${selA ? '' : 'disabled'}>➕ Groupe${selA ? ` (${selA.pts})` : ''}</button>
          <button class="btn ${canSend && (opened || total >= v.open) ? '' : 'dis'}" id="lay" style="--c:var(--teal)" ${canSend ? '' : 'disabled'}>✅ Poser</button>
          <button class="btn ${sel.size === 1 ? '' : 'dis'}" id="dis" style="--c:var(--pink)" ${sel.size === 1 ? '' : 'disabled'}>↘ Défausser</button>
          <button class="btn ghost" id="clr">✖ Désélectionner</button></div>` : ''}`;
      }
      const html = `<div class="row" style="justify-content:space-between"><b>🂡 Rami</b><span class="sub">${v.order.filter((id) => id !== me).map((id) => `${esc(pm[id]?.name ?? '')} ${v.counts[id]}🃏`).join(' • ')}</span></div><div class="tbl">${melds || '<span class="sub">Table vide</span>'}</div>${body}`;
      if (setHTML(root, html)) {
        const rerender = () => { root._html = null; this.update(v, ctx); };
        $$('.hand .pc', root).forEach((e) => (e.onclick = () => {
          if (!(v.mine && v.phase === 'play')) return;
          const i = Number(e.dataset.i);
          if (stagedSet.has(i)) return;
          if (sel.has(i)) sel.delete(i); else sel.add(i);
          ctx.vibrate(8);
          rerender();
        }));
        $$('button[data-d]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'draw', from: b.dataset.d }); }));
        $('#grp', root)?.addEventListener('click', () => { staged.push([...sel]); sel = new Set(); rerender(); });
        $('#clr', root)?.addEventListener('click', () => { sel = new Set(); staged = []; rerender(); });
        $('#lay', root)?.addEventListener('click', () => {
          const groups = staged.length ? staged : selA ? [[...sel]] : [];
          if (!groups.length) return;
          const pts = groups.reduce((a, g) => a + (analyze(g.map((i) => v.hand[i]))?.pts ?? 0), 0);
          if (!opened && pts < v.open) return toast(`Il faut ${v.open} points pour ouvrir (tu as ${pts})`);
          ctx.vibrate(30);
          ctx.send({ a: 'meld', groups });
          sel = new Set();
          staged = [];
        });
        $('#dis', root)?.addEventListener('click', () => { ctx.vibrate(20); ctx.send({ a: 'discard', idx: [...sel][0] }); sel = new Set(); });
        $$('.tbl .meld', root).forEach((e) => (e.onclick = () => {
          if (!(v.mine && v.phase === 'play' && opened && sel.size)) return;
          const m = Number(e.dataset.m);
          for (const i of [...sel].sort((a, b) => b - a)) ctx.send({ a: 'layoff', idx: i, meld: m });
          sel = new Set();
        }));
      }
    },
  },
};
