import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS } from '/js/common.js';

injectCSS('bluff', `
.bl{height:100%;display:flex;flex-direction:column;gap:1rem}
.bl .qtext{display:flex;align-items:center;justify-content:center;text-align:center;font-size:3rem;font-weight:900;line-height:1.15;padding:0 3rem;text-wrap:balance;flex:.8}
.bl .opts{flex:1.3;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:.9rem}
.bl .opt{position:relative;display:flex;align-items:center;gap:1rem;padding:.8rem 1.4rem;border-radius:1.1rem;background:linear-gradient(120deg,#3a2d7a,#262061);font-size:1.9rem;font-weight:900;border:3px solid transparent;transition:all .4s}
.bl .opt .n{width:2.6rem;height:2.6rem;flex:none;border-radius:50%;background:var(--vio);color:#201050;display:grid;place-items:center;font-size:1.5rem}
.bl .opt .meta{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:.2rem;font-size:1rem;font-weight:800}
.bl .opt .row{gap:.2rem}
.bl .opt.truth{background:linear-gradient(120deg,#1d7a4a,#14583a);border-color:#fff;box-shadow:0 0 2.5rem #80ed9966}
.bl .opt.lie{opacity:.9}.bl .opt.dim{opacity:.55}
.bl .opt .tag{font-size:.9rem;background:#0006;border-radius:99px;padding:.1rem .6rem}
.bl .done{display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;min-height:4.5rem}
.bl .ans-av{opacity:.3;transition:all .2s}.bl .ans-av.on{opacity:1;transform:scale(1.15)}
.bl .gn{color:var(--grn);font-weight:900}
`);

let root;
export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bl" id="bl"></div>';
      root = $('#bl', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">🎭 ${v.phase === 'write' ? 'Écris un mensonge !' : v.phase === 'vote' ? 'Trouve la vraie réponse !' : 'La vérité…'}</span><span class="h3">Question ${v.i + 1} / ${v.n}</span><span class="h1">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      const q = `<div class="qtext">${esc(v.text)}</div>`;
      if (v.phase === 'write') {
        setHTML(root, `${head}${q}<div class="col center gap2 grow"><div class="h2 sub">Invente une fausse réponse sur ton téléphone ✍️</div>
          <div class="done">${ctx.players.filter((p) => p.connected).map((p) => `<span class="ans-av ${v.done.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'xl')}</span>`).join('')}</div></div>`);
      } else if (v.phase === 'vote') {
        setHTML(root, `${head}${q}<div class="opts">${v.opts.map((o) => `<div class="opt popin"><span class="n">${o.k + 1}</span><span>${esc(o.text)}</span></div>`).join('')}</div>
          <div class="done">${ctx.players.filter((p) => p.connected).map((p) => `<span class="ans-av ${v.voted.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'lg')}</span>`).join('')}</div>`);
      } else {
        setHTML(root, `${head}${q}<div class="opts">${v.opts
          .map((o) => {
            const own = o.owners.map((id) => `<span class="chip" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}<b>${esc(pm[id]?.name ?? '')}</b></span>`).join('');
            return `<div class="opt ${o.truth ? 'truth' : o.owners.length ? 'lie' : 'dim'}"><span class="n">${o.k + 1}</span><span>${esc(o.text)}</span>
              <span class="meta">${o.truth ? '<span class="tag">✔ LA VÉRITÉ</span>' : o.owners.length ? `<span class="row">${own}</span>` : '<span class="tag">leurre</span>'}
              <span class="row">${o.voters.map((id) => avatarHTML(pm[id], 'sm')).join('')}</span></span></div>`;
          })
          .join('')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem .8rem">${v.board.slice(0, 8).map((r) => `<div class="prow" style="--c:${pm[r.id]?.color}">${avatarHTML(pm[r.id], 'sm')}<b>${esc(pm[r.id]?.name ?? '')}</b><span class="pts">${r.score}${v.gains[r.id] ? ` <span class="gn">+${v.gains[r.id]}</span>` : ''}</span></div>`).join('')}</div>`);
      }
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="blp"></div>';
      root = $('#blp', el);
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      if (v.phase === 'write') {
        const changed = setHTML(root, `${head}<div class="card tc" style="font-size:1.2rem;font-weight:800">${esc(v.text)}</div>
          <div class="sub tc">Invente une fausse réponse crédible pour piéger les autres 😈</div>
          ${v.mine ? `<div class="tc sub">✅ Envoyé : <b style="color:#fff">${esc(v.mine)}</b> (modifiable)</div>` : ''}
          <textarea class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="t" maxlength="45" rows="2" placeholder="Ton mensonge…">${esc(v.mine ?? '')}</textarea>
          <button class="btn block xl" id="ok" style="--c:var(--vio)">${v.mine ? 'Modifier ✏️' : 'Envoyer 😈'}</button>`);
        if (changed) {
          const send = () => { const t = $('#t', root).value.trim(); if (t) { ctx.vibrate(20); ctx.send({ a: 'fake', text: t }); } };
          $('#ok', root).onclick = send;
          $('#t', root).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } };
        }
      } else if (v.phase === 'vote') {
        if (v.chosen >= 0) {
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4rem">🗳️</div><div class="h2">Vote enregistré</div><div class="card">${esc(v.opts[v.chosen].text)}</div><div class="sub">Suspense<span class="dots"></span></div></div>`);
          return;
        }
        setHTML(root, `${head}<div class="sub tc">Laquelle est la VRAIE réponse ?</div><div class="col gap1 grow" style="overflow:auto">${v.opts
          .map((o) => `<button class="btn block ${o.own ? 'dis' : ''}" data-k="${o.k}" style="--c:var(--vio);justify-content:flex-start;text-align:left" ${o.own ? 'disabled' : ''}>${esc(o.text)}${o.own ? ' <small>(la tienne)</small>' : ''}</button>`)
          .join('')}</div>`);
        $$('button[data-k]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'vote', k: Number(b.dataset.k) }); }));
      } else {
        const truthIdx = v.opts.findIndex((o) => o.truth);
        const ok = v.chosen === truthIdx;
        setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.5rem">${ok ? '🧠' : v.fooled ? '😈' : '🤷'}</div>
          <div class="sub">La vérité était</div><div class="card h3" style="border-color:var(--grn)">${esc(v.opts[truthIdx].text)}</div>
          <div class="h3">${ok ? 'Bien vu ! +1000' : v.chosen >= 0 ? 'Tu t’es fait avoir 😅' : 'Pas de vote'}</div>
          ${v.fooled ? `<div class="h3" style="color:var(--yel)">😈 Tu as piégé ${v.fooled} joueur${v.fooled > 1 ? 's' : ''} !</div>` : ''}
          <div class="h2" style="color:var(--grn)">${v.gain ? '+' + v.gain : ''}</div><div class="sub">${v.score} pts</div></div>`);
      }
    },
  },
};
