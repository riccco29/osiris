import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('quip', `
.qp{height:100%;display:flex;flex-direction:column;gap:1rem}
.qp .prompt{font-size:3rem;font-weight:900;text-align:center;line-height:1.15;padding:.5rem 3rem;text-wrap:balance}
.qp .duel{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:1.4rem;align-items:stretch}
.qp .side{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;padding:2rem;border-radius:1.6rem;background:linear-gradient(150deg,#5a2a6a,#2d1b55);font-size:2.4rem;font-weight:900;text-align:center;line-height:1.2;transition:all .5s;border:4px solid transparent}
.qp .side .ab{position:absolute;top:-1.1rem;left:50%;transform:translateX(-50%);background:var(--pink);width:3rem;height:3rem;border-radius:50%;display:grid;place-items:center;font-size:1.6rem}
.qp .side.win{border-color:#fff;box-shadow:0 0 3rem #ff8fabaa;transform:scale(1.03)}
.qp .side.lose{opacity:.55}
.qp .side .who{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-size:1.2rem}
.qp .side .vt{font-size:2rem;color:var(--yel)}
.qp .side .gn{color:var(--grn);font-size:1.6rem}
.qp .side .punch{background:var(--yel);color:#401;border-radius:99px;padding:.2rem 1rem;font-size:1.3rem;animation:pulse .8s infinite}
.qp .done{display:flex;gap:.7rem;justify-content:center;flex-wrap:wrap;min-height:4.5rem}
.qp .ans-av{opacity:.3;transition:all .2s}.qp .ans-av.on{opacity:1;transform:scale(1.15)}
`);

let root;
export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="qp" id="qp"></div>';
      root = $('#qp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      if (v.phase === 'write') {
        setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">😂 Manche ${v.round} / ${v.R}</span><span class="h1">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}
          <div class="col center grow gap2"><div class="h1">Réponds à tes 2 questions !</div><div class="h3 sub">Sois drôle, sois original — les autres voteront ✍️</div>
          <div class="done">${ctx.players.filter((p) => p.connected).map((p) => `<span class="ans-av ${v.done.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'xl')}</span>`).join('')}</div></div>`);
        return;
      }
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">😂 Manche ${v.round} / ${v.R}</span><span class="h3">Duel ${v.i + 1} / ${v.n}</span><span class="h1">${v.phase === 'duel' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'duel' ? barHTML(v.t0, v.deadline) : ''}`;
      let sides;
      if (v.phase === 'duel') {
        sides = v.answers.map((a, k) => `<div class="side popin"><span class="ab">${'AB'[k]}</span>${esc(a)}</div>`).join('');
        sides = `<div class="duel">${sides}</div><div class="done">${v.voters.map((id) => `<span class="ans-av ${v.voted.includes(id) ? 'on' : ''}">${avatarHTML(pm[id], 'lg')}</span>`).join('')}</div>`;
      } else {
        const best = Math.max(...v.result.map((r) => r.votes));
        sides = `<div class="duel">${v.answers
          .map((a, k) => {
            const r = v.result[k];
            const cls = v.forfeit ? (a ? 'win' : 'lose') : r.votes === best && best > 0 && v.result[0].votes !== v.result[1].votes ? 'win' : 'lose';
            return `<div class="side ${cls}"><span class="ab">${'AB'[k]}</span>${a ? esc(a) : '<i class="sub">(pas de réponse)</i>'}
              <div class="who">${avatarHTML(pm[r.id], 'xl')}<b>${esc(pm[r.id]?.name ?? '')}</b></div>
              ${v.forfeit ? '' : `<div class="vt">${r.votes} vote${r.votes > 1 ? 's' : ''}</div>`}
              <div class="gn">+${r.gain}</div>${r.punch ? '<div class="punch">🔥 PUNCHLINE ! 🔥</div>' : ''}</div>`;
          })
          .join('')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem .8rem">${v.board.slice(0, 8).map((r) => `<div class="prow" style="--c:${pm[r.id]?.color}">${avatarHTML(pm[r.id], 'sm')}<b>${esc(pm[r.id]?.name ?? '')}</b><span class="pts">${r.score}</span></div>`).join('')}</div>`;
      }
      setHTML(root, `${head}<div class="prompt">${esc(v.prompt)}</div>${sides}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="qpp"></div>';
      root = $('#qpp', el);
    },
    update(v, ctx) {
      if (v.phase === 'write') {
        const head = `<div class="row" style="justify-content:space-between"><b>Manche ${v.round}/${v.R}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
        if (!v.todo.length) {
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4rem">✅</div><div class="h2">Tes réponses sont prêtes !</div><div class="sub">On attend les autres<span class="dots"></span></div></div>`);
          return;
        }
        const t = v.todo[0];
        const changed = setHTML(root, `${head}<div class="sub tc">Question ${v.total - v.todo.length + 1} / ${v.total}</div>
          <div class="card tc h3" style="line-height:1.2">${esc(t.prompt)}</div>
          <textarea class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="t" maxlength="90" rows="3" placeholder="Ta réponse drôle…"></textarea>
          <button class="btn block xl" id="ok" style="--c:var(--pink)">Envoyer 😂</button>`);
        if (changed) {
          const send = () => { const x = $('#t', root).value.trim(); if (x) { ctx.vibrate(20); ctx.send({ a: 'answer', k: t.k, text: x }); } };
          $('#ok', root).onclick = send;
          $('#t', root).onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
        }
        return;
      }
      const head = `<div class="row" style="justify-content:space-between"><b>Duel</b><span class="h3">${v.phase === 'duel' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'duel' ? barHTML(v.t0, v.deadline) : ''}`;
      const prompt = `<div class="card tc" style="font-weight:800">${esc(v.prompt)}</div>`;
      if (v.phase === 'duel') {
        if (v.author) {
          setHTML(root, `${head}${prompt}<div class="res-card grow"><div style="font-size:4rem">🙈</div><div class="h2">C’est ta réponse !</div><div class="sub">Tu ne votes pas. Croise les doigts<span class="dots"></span></div></div>`);
        } else if (v.chosen >= 0) {
          setHTML(root, `${head}${prompt}<div class="res-card grow"><div style="font-size:4rem">🗳️</div><div class="h2">Vote enregistré</div></div>`);
        } else {
          setHTML(root, `${head}${prompt}<div class="sub tc">Laquelle est la plus drôle ?</div><div class="col gap2 grow">${v.answers
            .map((a, k) => `<button class="btn block" data-s="${k}" style="--c:${k ? 'var(--blue)' : 'var(--pink)'};flex:1;font-size:1.3rem;line-height:1.2">${'AB'[k]} — ${esc(a)}</button>`)
            .join('')}</div>`);
          $$('button[data-s]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'vote', s: Number(b.dataset.s) }); }));
        }
      } else {
        const me = v.result[v.mySide];
        setHTML(root, `${head}${prompt}<div class="res-card grow">${
          me
            ? `<div style="font-size:4rem">${me.punch ? '🔥' : me.gain > 0 ? '😄' : '😅'}</div><div class="h2">${me.votes} vote${me.votes > 1 ? 's' : ''}</div><div class="h1" style="color:var(--grn)">+${me.gain}</div>${me.punch ? '<div class="pill">PUNCHLINE !</div>' : ''}`
            : `<div style="font-size:3rem">👀</div><div class="sub">${v.chosen >= 0 ? 'Merci pour ton vote' : ''}</div>`
        }<div class="sub">${v.score} pts</div></div>`);
      }
    },
  },
};
