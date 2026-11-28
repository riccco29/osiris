import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('compat', `
.cp{height:100%;display:flex;flex-direction:column;gap:1rem}
.cp .meter{display:flex;align-items:center;gap:1rem;justify-content:center}
.cp .meter .bar{flex:1;max-width:40rem;height:2rem;border-radius:99px;background:#ffffff1a;overflow:hidden}
.cp .meter .bar i{display:block;height:100%;background:linear-gradient(90deg,#ff4d6d,#ff9bb5);transition:width .8s}
.cp .meter b{font-size:2.6rem;color:#ff6b9d}
.cp .opts{flex:1;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:1.6rem}
.cp .opt{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;border-radius:2rem;padding:1.5rem;font-size:2.6rem;font-weight:900;text-align:center;line-height:1.15;border:.3rem solid transparent;transition:all .3s}
.cp .opt.a{background:linear-gradient(160deg,#c42a6a,#6e1a45)}
.cp .opt.b{background:linear-gradient(160deg,#2a6fc4,#154585)}
.cp .opt.win{border-color:#fff;box-shadow:0 0 3rem #ffffff66}
.cp .opt .who{display:flex;gap:.4rem;flex-wrap:wrap;justify-content:center;min-height:3.4rem}
.cp .done{display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;min-height:4.5rem}
.cp .ans-av{opacity:.3;transition:all .2s}.cp .ans-av.on{opacity:1;transform:scale(1.15)}
.cpp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.cpp .q{padding:1rem;border-radius:1.2rem;background:var(--card);text-align:center;font-weight:900}
.cpp .two{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.cpp .two button{padding:1.1rem .4rem;border:3px solid transparent;border-radius:1.2rem;font-size:1.05rem;font-weight:900;color:#fff;line-height:1.15}
.cpp .two button.a{background:linear-gradient(160deg,#c42a6a,#6e1a45)}
.cpp .two button.b{background:linear-gradient(160deg,#2a6fc4,#154585)}
.cpp .two button.sel{border-color:#fff;transform:scale(1.04)}
`);

let root;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="cp" id="cp"></div>';
      root = $('#cp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const ids = ctx.players.filter((p) => pm[p.id]).map((p) => p.id);
      const rev = v.phase === 'reveal';
      const who = (k) => (rev ? ids.filter((id) => v.mine[id] === k).map((id) => avatarHTML(pm[id], 'lg')).join('') : '');
      setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">💞 Question ${v.i + 1} / ${v.n}</span><span class="h2">${v.phase === 'answer' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'answer' ? barHTML(v.t0, v.deadline) : ''}
        <div class="meter"><span class="h3">Compatibilité</span><div class="bar"><i style="width:${v.pct}%"></i></div><b>${v.pct} %</b></div>
        <div class="h2 tc">Plutôt…</div>
        <div class="opts"><div class="opt a ${rev && v.roundMatches ? 'win' : ''}"><span>${esc(v.a)}</span><div class="who">${who(0)}</div></div><div class="opt b ${rev && v.roundMatches ? 'win' : ''}"><span>${esc(v.b)}</span><div class="who">${who(1)}</div></div></div>
        ${rev ? `<div class="h2 tc" style="color:#ff6b9d">${v.roundMatches ? '💞 Vous êtes raccord !' : '💔 Pas d’accord cette fois…'}</div>` : `<div class="done">${ids.map((id) => `<span class="ans-av ${v.done.includes(id) ? 'on' : ''}">${avatarHTML(pm[id], 'lg')}</span>`).join('')}</div>`}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="cpp" id="cpp"></div>';
      root = $('#cpp', el);
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const pn = pm[v.partner[me]];
      const sel = (cur, k) => (cur === k ? 'sel' : '');
      const html = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${v.phase === 'answer' ? cdHTML(v.deadline) : `💞 ${v.pct}%`}</span></div>${v.phase === 'answer' ? barHTML(v.t0, v.deadline) : ''}
        <div class="q">Plutôt…</div>
        ${v.phase === 'answer' ? `<div class="sub tc">Toi, tu choisis :</div><div class="two"><button class="a ${sel(v.myChoice, 0)}" data-m="0">${esc(v.a)}</button><button class="b ${sel(v.myChoice, 1)}" data-m="1">${esc(v.b)}</button></div>
          <div class="sub tc">Et ${esc(pn?.name ?? 'ton partenaire')} choisira :</div><div class="two"><button class="a ${sel(v.myGuess, 0)}" data-g="0">${esc(v.a)}</button><button class="b ${sel(v.myGuess, 1)}" data-g="1">${esc(v.b)}</button></div>`
          : `<div class="res-card grow"><div style="font-size:4rem">${v.gain >= 200 ? '💞' : v.gain > 0 ? '😉' : '💔'}</div><div class="h2">${v.gain > 0 ? '+' + v.gain : 'Aucun point'}</div><div class="sub">${esc(pn?.name ?? '')} a répondu : ${esc(v.mine[v.partner[me]] === 0 ? v.a : v.b)}</div></div>`}`;
      if (setHTML(root, html)) {
        root.querySelectorAll('button[data-m]').forEach((b) => (b.onclick = () => { ctx.vibrate(15); ctx.send({ a: 'mine', v: Number(b.dataset.m) }); }));
        root.querySelectorAll('button[data-g]').forEach((b) => (b.onclick = () => { ctx.vibrate(15); ctx.send({ a: 'guess', v: Number(b.dataset.g) }); }));
      }
    },
  },
};
