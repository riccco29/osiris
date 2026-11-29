import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('estim', `
.es{height:100%;display:flex;flex-direction:column;gap:1.1rem}
.es .qtext{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:3.4rem;font-weight:900;line-height:1.15;padding:0 4rem;text-wrap:balance;gap:1rem}
.es .unit{font-size:1.6rem;color:var(--yel)}
.es .answers{display:flex;gap:.8rem;justify-content:center;flex-wrap:wrap;min-height:5rem}
.es .ans-av{opacity:.3;transition:all .2s}.es .ans-av.on{opacity:1;transform:scale(1.15)}
.es .truth{font-size:7rem;font-weight:900;color:var(--yel);text-align:center;line-height:1;text-shadow:0 0 2rem #ffd16688;animation:pop .5s}
.es .line{position:relative;height:9rem;margin:1rem 4rem 0}
.es .line::before{content:'';position:absolute;left:0;right:0;top:50%;height:.4rem;background:rgba(255,255,255,.2);border-radius:9px}
.es .mk{position:absolute;top:50%;transform:translate(-50%,-50%);transition:left .8s cubic-bezier(.2,.9,.3,1)}
.es .mk.t{font-size:3.2rem;z-index:3;filter:drop-shadow(0 0 .6rem #ffd166)}
.es .mk.t::after{content:'';position:absolute;left:50%;top:-3rem;height:6rem;width:.25rem;background:var(--yel);transform:translateX(-50%)}
.es .res{display:grid;grid-template-columns:repeat(2,1fr);gap:.5rem 2rem}
.es .rrow{display:flex;align-items:center;gap:.7rem;background:rgba(255,255,255,.07);border-radius:99px;padding:.25rem 1rem .25rem .3rem;font-size:1.3rem;animation:slidein .4s both}
.es .rrow.first{background:linear-gradient(90deg,#ffd16655,#ffd16611);outline:2px solid var(--yel)}
.es .rrow .v{font-weight:900;margin-left:auto}.es .rrow .g{color:var(--grn);font-weight:900;min-width:4.5rem;text-align:right}
.es .rrow .rk{font-weight:900;color:var(--mut);width:1.6rem;text-align:center}
.es-disp{display:flex;align-items:baseline;justify-content:center;gap:.6rem;min-height:4.4rem;font-size:2.8rem;font-weight:900;background:#ffffff14;border:2px solid var(--line);border-radius:1rem;padding:.4rem 1rem;word-break:break-all}
.es-disp small{font-size:1rem;color:var(--yel);font-weight:800}
.esk{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem}
.esk button{border:0;border-radius:1rem;background:linear-gradient(160deg,#3b3560,#241f45);color:#fff;font-size:2rem;font-weight:900;box-shadow:0 .25rem 0 #0006;touch-action:manipulation;min-height:3.4rem}
.esk button:active{transform:translateY(.2rem);box-shadow:none;background:#4a4285}
.esk .wide2{grid-column:span 1;font-size:1.1rem}
.esk .ok{grid-column:span 2;background:linear-gradient(160deg,#2ec4b6,#1d8f85);font-size:1.4rem}
`);

const fmt = (n) => (Number.isInteger(n) ? n.toLocaleString('fr-FR') : String(n).replace('.', ','));
let root;
let typed = '';
let padKey = '';

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="es" id="es"></div>';
      root = $('#es', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">🎯 Le Juste Chiffre</span><span class="h3">Question ${v.i + 1} / ${v.n}</span><span class="h1">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      if (v.phase === 'q') {
        setHTML(root, `${head}<div class="qtext">${esc(v.text)}${v.unit ? `<div class="unit">Réponse en ${esc(v.unit)}</div>` : ''}</div>
          <div class="answers">${ctx.players.filter((p) => p.connected).map((p) => `<span class="ans-av ${v.answered.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'xl')}</span>`).join('')}</div>`);
        return;
      }
      const all = v.results.map((r) => r.v).concat(v.truth);
      const min = Math.min(...all);
      const max = Math.max(...all);
      const span = max - min || 1;
      const pos = (x) => 6 + ((x - min) / span) * 88;
      const markers = v.results.map((r, k) => `<span class="mk" style="left:${pos(r.v)}%;margin-top:${(k % 3 - 1) * 2.6}rem">${avatarHTML(pm[r.id], 'lg')}</span>`).join('');
      const rows = v.results
        .map((r, k) => `<div class="rrow ${k === 0 ? 'first' : ''}" style="animation-delay:${k * 0.12}s"><span class="rk">${k + 1}</span>${avatarHTML(pm[r.id])}<b>${esc(pm[r.id]?.name ?? '')}</b><span class="v">${fmt(r.v)}</span><span class="g">+${r.gain}</span></div>`)
        .join('');
      const silent = v.silent.map((id) => `<span class="rrow" style="opacity:.5">${avatarHTML(pm[id])}<b>${esc(pm[id]?.name ?? '')}</b><span class="v">—</span></span>`).join('');
      setHTML(root, `${head}<div class="qtext" style="flex:.6;font-size:2.2rem">${esc(v.text)}</div>
        <div class="truth">${fmt(v.truth)} <span style="font-size:2.4rem">${esc(v.unit)}</span></div>
        <div class="line">${v.results.length ? markers : ''}<span class="mk t" style="left:${pos(v.truth)}%">🎯</span></div>
        <div class="res">${rows}${silent}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="esp"></div>';
      root = $('#esp', el);
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}`;
      if (v.phase === 'q') {
        // Clavier numérique intégré (le clavier du téléphone bascule/se ferme et n'a ni « - » ni « , » partout)
        const key = `q${v.i}|${v.mine}`;
        if (padKey !== key) { padKey = key; typed = v.mine !== null ? String(v.mine).replace('.', ',') : ''; }
        const changed = setHTML(root, `${head}<div class="card tc" style="font-size:1.25rem;font-weight:800">${esc(v.text)}</div>
          ${v.mine !== null ? `<div class="tc sub">✅ Ta réponse : <b style="color:#fff">${fmt(v.mine)}</b> — tu peux la modifier</div>` : ''}
          <div class="es-disp" id="disp"><span id="dv"></span><small>${esc(v.unit ?? '')}</small></div>
          <div class="esk" id="kp">${['7', '8', '9', '4', '5', '6', '1', '2', '3', '±', '0', ','].map((k) => `<button data-k="${k}">${k}</button>`).join('')}<button data-k="del" class="wide2">⌫ Effacer</button><button data-k="ok" class="ok">${v.mine !== null ? 'Modifier ✏️' : 'Valider ✔'}</button></div>`);
        const show = () => { $('#dv', root).textContent = typed || '…'; $('#dv', root).style.opacity = typed ? 1 : 0.4; };
        if (changed) {
          $('#kp', root).onpointerdown = (e) => {
            const b = e.target.closest('button');
            if (!b) return;
            e.preventDefault();
            const k = b.dataset.k;
            ctx.vibrate(10);
            if (k === 'ok') { if (typed.trim() && typed !== '-') { ctx.vibrate(20); ctx.send({ v: typed }); } return; }
            if (k === 'del') typed = typed.slice(0, -1);
            else if (k === '±') typed = typed.startsWith('-') ? typed.slice(1) : `-${typed}`;
            else if (k === ',') { if (!typed.includes(',') && typed.replace('-', '')) typed += ','; }
            else if (typed.replace(/[-,]/g, '').length < 12) typed += k;
            show();
          };
        }
        show();
        return;
      }
      const medal = v.rank === 1 ? '🏆' : v.rank > 0 ? '🎯' : '⌛';
      setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.5rem">${medal}</div>
        <div class="sub">La réponse était</div><div class="h1" style="color:var(--yel)">${fmt(v.truth)} ${esc(v.unit)}</div>
        ${v.mine !== null ? `<div class="card">Ta réponse : <b>${fmt(v.mine)}</b></div>` : '<div class="card">Tu n’as pas répondu</div>'}
        ${v.rank ? `<div class="h2">${v.rank}${v.rank === 1 ? 'er' : 'e'} / ${v.total}</div><div class="h2" style="color:var(--grn)">+${v.gain}</div>` : ''}
        <div class="sub">${v.score} pts au total</div></div>`);
    },
  },
};
