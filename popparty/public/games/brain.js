import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS, SHAPES, CHOICE_COLORS, CHOICE_CSS } from '/js/common.js';

injectCSS('choice', CHOICE_CSS);
injectCSS('brain', `
.br{height:100%;display:flex;flex-direction:column;gap:1rem}
.br .stage-q{flex:1.3;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;text-align:center;min-height:0}
.br .qt{font-size:2.8rem;font-weight:900}
.br .bigtxt{font-size:8rem;font-weight:900;line-height:1;text-shadow:0 0 2rem #ff9f1c55;letter-spacing:.05em}
.br .stroop{font-size:10rem;font-weight:900;line-height:1;text-shadow:0 .3rem 0 #0006}
.br .field{position:relative;width:70%;height:100%;max-height:26rem;background:rgba(255,255,255,.06);border-radius:1.5rem;border:2px solid var(--line)}
.br .field span{position:absolute;font-size:3rem;transform:translate(-50%,-50%)}
.br .ch-opts{flex:1;grid-auto-rows:1fr}
.br .ch-opt{font-size:2.4rem;justify-content:center}.br .ch-opt .sh{position:absolute;left:1.2rem}
.br .who{display:flex;gap:.2rem;position:absolute;right:1rem;bottom:.4rem}
.br .ansrow{display:flex;gap:.6rem;justify-content:center;min-height:3.4rem}
.br .ans-av{opacity:.3;transition:all .2s}.br .ans-av.on{opacity:1;transform:scale(1.15)}
.br .gn{color:var(--grn)}.br .lo{color:var(--pink)}
.ch-btn.big-lbl{font-size:1.6rem}
`);

let root;
export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="br" id="br"></div>';
      root = $('#br', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const reveal = v.phase === 'reveal';
      let visual = '';
      if (v.kind === 'stroop') visual = `<div class="stroop" style="color:${v.vis.color}">${esc(v.vis.word)}</div>`;
      else if (v.kind === 'count') visual = `<div class="field">${v.vis.items.map((it) => `<span style="left:${it.x}%;top:${it.y}%">${it.e}</span>`).join('')}</div>`;
      else if (v.big) visual = `<div class="bigtxt">${esc(v.text)}</div>`;
      const showText = !v.big;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">⚡ Défi ${v.i + 1} / ${v.n}</span><span class="h1">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      const opts = `<div class="ch-opts">${v.opts
        .map((o, k) => {
          const cls = reveal ? (k === v.correct ? 'right' : 'wrong') : '';
          const who = reveal ? `<span class="who">${v.who.filter(([, a]) => a === k).map(([id]) => avatarHTML(pm[id], 'sm')).join('')}</span>` : '';
          return `<div class="ch-opt ${cls}" style="--c:${CHOICE_COLORS[k]}"><span class="sh">${SHAPES[k]}</span><span class="tx" style="text-align:center">${esc(o)}</span>${who}</div>`;
        })
        .join('')}</div>`;
      const foot = reveal
        ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem .8rem">${v.board.slice(0, 8).map((r) => `<div class="prow" style="--c:${pm[r.id]?.color}">${avatarHTML(pm[r.id], 'sm')}<b>${esc(pm[r.id]?.name ?? '')}</b><span class="pts">${r.score} <span class="${v.gains[r.id] >= 0 ? 'gn' : 'lo'}">${v.gains[r.id] > 0 ? '+' : ''}${v.gains[r.id] || ''}</span></span></div>`).join('')}</div>`
        : `<div class="ansrow">${ctx.players.filter((p) => p.connected).map((p) => `<span class="ans-av ${v.answered.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'lg')}</span>`).join('')}</div>`;
      setHTML(root, `${head}<div class="stage-q">${showText ? `<div class="qt">${esc(v.text)}</div>` : ''}${visual}</div>${opts}${foot}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="brp"></div>';
      root = $('#brp', el);
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Défi ${v.i + 1}/${v.n}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      const q = `<div class="card tc ${v.big ? 'h1' : 'h3'}" style="line-height:1.15">${esc(v.text)}</div>`;
      if (v.phase === 'q') {
        if (v.chosen >= 0) {
          setHTML(root, `${head}${q}<div class="res-card grow"><div style="font-size:4rem">⚡</div><div class="h2">Envoyé !</div><div class="sub">${esc(v.opts[v.chosen])}</div></div>`);
          return;
        }
        setHTML(root, `${head}${q}<div class="ch-phone">${v.opts.map((o, k) => `<button class="ch-btn big-lbl" data-k="${k}" style="--c:${CHOICE_COLORS[k]}"><span class="sh">${SHAPES[k]}</span>${esc(o)}</button>`).join('')}</div>`);
        $$('.ch-btn', root).forEach((b) => (b.onclick = () => { ctx.vibrate(15); ctx.send({ a: Number(b.dataset.k) }); }));
      } else {
        const ok = v.chosen === v.correct;
        if (v.chosen >= 0) ctx.vibrate(ok ? [50, 30, 50] : 250);
        setHTML(root, `${head}<div class="res-card grow"><div style="font-size:5rem">${v.chosen < 0 ? '⌛' : ok ? '✅' : '❌'}</div>
          <div class="h1" style="color:${v.gain >= 0 ? 'var(--grn)' : 'var(--pink)'}">${v.gain > 0 ? '+' : ''}${v.gain || 0}</div>
          ${!ok ? `<div class="card">Réponse : <b>${esc(v.opts[v.correct])}</b></div>` : ''}<div class="sub">${v.score} pts</div></div>`);
      }
    },
  },
};
