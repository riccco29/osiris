import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS, SHAPES, CHOICE_COLORS, CHOICE_CSS } from '/js/common.js';

injectCSS('choice', CHOICE_CSS);
injectCSS('quiz', `
.qz{height:100%;display:flex;flex-direction:column;gap:1.1rem}
.qz .ch-opts{flex:1.2;grid-auto-rows:1fr}.qz .ch-opt{font-size:2.4rem}
.qz .qtext{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;font-size:3.2rem;font-weight:900;line-height:1.15;padding:0 4rem;text-wrap:balance}
.qz .qfoot{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center;min-height:3.2rem}
.qz .ans-av{opacity:.3;transition:opacity .2s,transform .2s}.qz .ans-av.on{opacity:1;transform:scale(1.15)}
.qz .rv{display:grid;grid-template-columns:1fr 1fr;gap:1.4rem}
.qz .gain{color:var(--grn);font-weight:900}
.qz .who{display:flex;gap:.2rem;flex-wrap:wrap;margin-left:auto}
`);

let root;
export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="qz" id="qz"></div>';
      root = $('#qz', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between">
        <span class="pill">${v.cat?.[0] ?? ''} ${esc(v.cat?.[1] ?? '')}</span>
        <span class="h3">Question ${v.i + 1} / ${v.n}</span>
        <span class="h1">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      const reveal = v.phase === 'reveal';
      const opts = `<div class="ch-opts">${v.opts
        .map((o, k) => {
          const cls = reveal ? (k === v.correct ? 'right' : 'wrong') : '';
          const who = reveal ? v.who.filter(([, a]) => a === k).map(([id]) => avatarHTML(pm[id], 'sm')).join('') : '';
          return `<div class="ch-opt ${cls}" style="--c:${CHOICE_COLORS[k]}"><span class="sh">${SHAPES[k]}</span><span class="tx">${esc(o)}</span>${
            reveal ? `<span class="who">${who}</span><span class="ct">${v.counts[k]}</span>` : ''
          }</div>`;
        })
        .join('')}</div>`;
      let foot;
      if (!reveal) {
        foot = `<div class="qfoot">${ctx.players
          .filter((p) => p.connected)
          .map((p) => `<span class="ans-av ${v.answered.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'lg')}</span>`)
          .join('')}</div>`;
      } else {
        const rows = v.board.slice(0, 5);
        foot = `<div class="rv"><div>${boardHTML(rows, pm, { max: 5, fmt: (r) => `${r.score}${v.gains[r.id] ? ` <span class="gain">+${v.gains[r.id]}</span>` : ''}` })}</div>
          <div class="col gap1" style="justify-content:center">${v.board
            .filter((r) => (v.streaks[r.id] ?? 0) >= 3)
            .map((r) => `<span class="pill" style="font-size:1.2rem">🔥 ${esc(pm[r.id]?.name ?? '')} : série de ${v.streaks[r.id]} !</span>`)
            .join('')}</div></div>`;
      }
      setHTML(root, `${head}<div class="qtext">${esc(v.text)}</div>${opts}${foot}`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="col grow gap2" id="qp" style="min-height:0"></div>';
      root = $('#qp', el);
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      if (v.phase === 'q') {
        if (v.chosen >= 0) {
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4rem">✅</div><div class="h2">Réponse envoyée !</div>
            <div class="ch-btn sel" style="--c:${CHOICE_COLORS[v.chosen]};min-width:12rem;flex:none"><span class="sh">${SHAPES[v.chosen]}</span>${esc(v.opts[v.chosen])}</div>
            <div class="sub">On attend les autres<span class="dots"></span></div></div>`);
          return;
        }
        setHTML(root, `${head}<div class="ch-phone">${v.opts
          .map((o, k) => `<button class="ch-btn" data-k="${k}" style="--c:${CHOICE_COLORS[k]}"><span class="sh">${SHAPES[k]}</span>${esc(o)}</button>`)
          .join('')}</div>`);
        $$('.ch-btn', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: Number(b.dataset.k) }); }));
      } else {
        const ok = v.chosen === v.correct;
        if (ok) ctx.vibrate([60, 40, 60]); else if (v.chosen >= 0) ctx.vibrate(200);
        setHTML(root, `${head}<div class="res-card grow"><div style="font-size:5rem">${v.chosen < 0 ? '⌛' : ok ? '🎉' : '😬'}</div>
          <div class="h2">${v.chosen < 0 ? 'Trop tard !' : ok ? 'Bonne réponse !' : 'Raté…'}</div>
          ${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}
          ${v.streak >= 3 ? `<div class="pill">🔥 série de ${v.streak}</div>` : ''}
          ${!ok ? `<div class="card">Bonne réponse : <b>${esc(v.opts[v.correct])}</b></div>` : ''}
          <div class="sub">${v.score} pts • ${v.rank}${v.rank === 1 ? 'er' : 'e'}</div></div>`);
      }
    },
  },
};
