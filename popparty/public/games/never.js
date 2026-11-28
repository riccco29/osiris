import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS } from '/js/common.js';

injectCSS('never', `
.nv2{height:100%;display:grid;grid-template-columns:1fr 22rem;gap:1.4rem}
.nv2 .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4rem;text-align:center;min-height:0}
.nv2 .st{max-width:62rem;font-size:3.6rem;font-weight:900;line-height:1.15;padding:2rem 3rem;border-radius:2rem;background:linear-gradient(160deg,#4a2a8a,#241454);border:.3rem solid #b388ff;box-shadow:0 0 4rem #b388ff55;animation:pop .4s}
.nv2 .grp{display:flex;gap:2rem;width:100%;justify-content:center}
.nv2 .grp > div{flex:1;max-width:28rem;border-radius:1.4rem;padding:.8rem;background:rgba(255,255,255,.06);min-height:10rem}
.nv2 .grp .yes{background:#a2334844;border:2px solid #ff4d6d}
.nv2 .grp .no{background:#1d7a4a33;border:2px solid #2ec4b6}
.nv2 .grp .t{font-weight:900;font-size:1.4rem;margin-bottom:.4rem}
.nv2 .grp .av-row{display:flex;gap:.5rem;flex-wrap:wrap;justify-content:center}
.nv2 .grp .av-row .a{display:flex;flex-direction:column;align-items:center;font-weight:800;animation:pop .4s both}
.nv2 .ans-av{opacity:.3;transition:all .2s}.nv2 .ans-av.on{opacity:1;transform:scale(1.15)}
.nv2 .side{display:flex;flex-direction:column;gap:.8rem}
.nvp2{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.nvp2 .stp{padding:1.2rem;border-radius:1.4rem;font-weight:900;font-size:1.5rem;line-height:1.25;text-align:center;background:linear-gradient(160deg,#4a2a8a,#241454);border:2px solid #b388ff}
.nvp2 .two{flex:1;min-height:0;display:grid;grid-template-rows:1fr 1fr;gap:.8rem}
.nvp2 .two button{border:0;border-radius:1.6rem;font-size:2.2rem;font-weight:900;color:#fff}
`);

let root;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="nv2" id="nv2"></div>';
      root = $('#nv2', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const players = ctx.players.filter((p) => p.connected || pm[p.id]);
      let body;
      if (v.phase === 'answer') body = `<div class="row" style="width:100%;justify-content:center;gap:1rem"><span class="h1">${cdHTML(v.deadline)}</span></div><div class="row gap2 wrap" style="justify-content:center">${players.map((p) => `<span class="ans-av ${v.answered.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'xl')}</span>`).join('')}</div>`;
      else {
        const yes = players.filter((p) => v.ans[p.id]);
        const no = players.filter((p) => v.ans[p.id] === false);
        const grp = (list) => list.map((p) => `<div class="a">${avatarHTML(p, 'xl')}${esc(p.name)}</div>`).join('');
        body = `<div class="grp"><div class="yes"><div class="t">🙋 Moi si ! (${yes.length})</div><div class="av-row">${grp(yes)}</div></div><div class="no"><div class="t">😇 Jamais (${no.length})</div><div class="av-row">${grp(no)}</div></div></div>`;
      }
      setHTML(root, `<div class="stage"><div class="pill" style="font-size:1.3rem">🙈 Question ${v.i + 1} / ${v.n}</div><div class="st">${esc(v.text)}</div>${v.phase === 'answer' ? barHTML(v.t0, v.deadline) : ''}${body}</div>
        <div class="side"><div class="h3">🏆 Aveux</div>${boardHTML(v.board, pm, { max: 10 })}<div class="sub" style="font-size:.95rem">⚠️ Jeu 18+ — chacun répond comme il veut.</div></div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="nvp2" id="nvp2"></div>';
      root = $('#nvp2', el);
    },
    update(v, ctx) {
      const html = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${v.phase === 'answer' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'answer' ? barHTML(v.t0, v.deadline) : ''}
        <div class="stp">${esc(v.text)}</div>
        ${v.phase === 'answer' ? (v.mine !== undefined ? `<div class="res-card grow"><div style="font-size:4rem">${v.mine ? '🙋' : '😇'}</div><div class="h2">${v.mine ? 'Tu avoues !' : 'Tu nies…'}</div><div class="sub">Réponse enregistrée</div></div>` : '<div class="two"><button id="yes" style="background:linear-gradient(160deg,#c42a4a,#7a1a2f)">🙋 MOI SI !</button><button id="no" style="background:linear-gradient(160deg,#1d8a5a,#0f5a3a)">😇 JAMAIS</button></div>')
          : `<div class="res-card grow"><div style="font-size:4rem">${v.mine ? '🙋' : '😇'}</div><div class="h2">${v.count} personne${v.count > 1 ? 's' : ''} avoue${v.count > 1 ? 'nt' : ''}</div></div>`}`;
      if (setHTML(root, html)) {
        $('#yes', root)?.addEventListener('click', () => { ctx.vibrate(30); ctx.send({ a: 'yes' }); });
        $('#no', root)?.addEventListener('click', () => { ctx.vibrate(15); ctx.send({ a: 'no' }); });
      }
    },
  },
};
