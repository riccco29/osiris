import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS } from '/js/common.js';

injectCSS('truthdare', `
.td{height:100%;display:grid;grid-template-columns:1fr 22rem;gap:1.4rem}
.td .stage{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2rem;text-align:center;min-height:0}
.td .card2{max-width:62rem;padding:2rem 3rem;border-radius:2rem;font-size:2.8rem;font-weight:900;line-height:1.2;background:linear-gradient(160deg,#7a1f4a,#3a0f2a);border:.3rem solid #ff4d6d;box-shadow:0 0 4rem #ff4d6d55;animation:pop .4s}
.td .card2.dare{background:linear-gradient(160deg,#1f4a7a,#0f2a3a);border-color:#4cc9f0;box-shadow:0 0 4rem #4cc9f055}
.td .lv{font-size:2rem}
.td .big-e{font-size:7rem;line-height:1}
.td .side{display:flex;flex-direction:column;gap:.8rem}
.tdp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.tdp .two{display:grid;grid-template-columns:1fr 1fr;gap:.8rem}
.tdp .two button{padding:2rem .5rem;border:0;border-radius:1.4rem;font-size:1.6rem;font-weight:900;color:#fff}
.tdp .cardp{padding:1.2rem;border-radius:1.4rem;font-weight:800;font-size:1.25rem;line-height:1.3;text-align:center;background:linear-gradient(160deg,#7a1f4a,#3a0f2a);border:2px solid #ff4d6d}
.tdp .cardp.dare{background:linear-gradient(160deg,#1f4a7a,#0f2a3a);border-color:#4cc9f0}
`);

let root;
const HOT = ['', '🌶', '🌶🌶', '🌶🌶🌶'];

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="td" id="td"></div>';
      root = $('#td', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const a = pm[v.actor];
      let main;
      if (v.phase === 'choose') main = `${avatarHTML(a, 'xxl')}<div class="h1">${esc(a?.name ?? '')}</div><div class="h2">Action 🔥 ou Vérité 😈 ?</div><div class="h2">${cdHTML(v.deadline)}</div>`;
      else if (v.phase === 'card') main = `<div class="row gap2">${avatarHTML(a, 'xl')}<div class="h2">${esc(a?.name ?? '')} — ${v.kind === 'truth' ? '😈 VÉRITÉ' : '🔥 ACTION'} <span class="lv">${HOT[v.level]}</span></div></div><div class="card2 ${v.kind}">${esc(v.card)}</div><div class="sub h3">Quand c’est fait, ${esc(a?.name ?? '')} appuie sur « Fait ! » ${cdHTML(v.deadline)}</div>`;
      else if (v.phase === 'vote') main = `<div class="card2 ${v.kind}" style="font-size:2rem">${esc(v.card)}</div><div class="h2">Les autres jugent : ✅ ou ❌ ?</div><div class="row gap1">${v.votes.map((id) => avatarHTML(pm[id], 'lg')).join('')}</div><div class="h2">${cdHTML(v.deadline)}</div>`;
      else main = `<div class="big-e">${v.result.d > 0 ? '🔥' : v.result.d < 0 ? '🐔' : '😶'}</div><div class="h1">${esc(v.result.text)}</div><div class="h2" style="color:${v.result.d > 0 ? 'var(--grn)' : 'var(--pink)'}">${v.result.d > 0 ? '+' : ''}${v.result.d}</div>${v.result.yes !== undefined ? `<div class="sub h3">✅ ${v.result.yes} • ❌ ${v.result.no}</div>` : ''}`;
      setHTML(root, `<div class="stage"><div class="pill" style="font-size:1.3rem">🌶️ Tour ${v.i} / ${v.turns} — piquant ${HOT[v.level]}</div>${main}</div>
        <div class="side"><div class="h3">🏆 Scores</div>${boardHTML(v.board, pm, { max: 8 })}<div class="sub" style="font-size:.95rem">⚠️ Jeu 18+ : on joue dans le respect de chacun. Chacun peut passer.</div></div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="tdp" id="tdp"></div>';
      root = $('#tdp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const cls = v.kind === 'dare' ? 'dare' : '';
      let html = `<div class="row" style="justify-content:space-between"><b>Tour ${v.i}/${v.turns} ${HOT[v.level]}</b><span class="h3">${['choose', 'card', 'vote'].includes(v.phase) ? cdHTML(v.deadline) : ''}</span></div>${['choose', 'card', 'vote'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}`;
      if (v.phase === 'choose') html += v.isActor ? `<div class="h2 tc">À toi : Action ou Vérité ?</div><div class="two"><button id="dare" style="background:linear-gradient(160deg,#1f6fb8,#124a85)">🔥<br>ACTION</button><button id="truth" style="background:linear-gradient(160deg,#c42a6a,#7a1a45)">😈<br>VÉRITÉ</button></div>` : `<div class="res-card grow"><div style="font-size:4rem">🤔</div><div class="h2">${esc(pm[v.actor]?.name ?? '')} choisit…</div></div>`;
      else if (v.phase === 'card') html += `<div class="cardp ${cls}">${esc(v.card)}</div>${v.isActor ? '<button class="btn block xl" id="done" style="--c:var(--teal)">✅ Fait !</button><button class="btn block ghost" id="skip">🙈 Passer (−100)</button>' : `<div class="res-card grow"><div class="h3">${esc(pm[v.actor]?.name ?? '')} s’y colle…</div><div class="sub">Tu jugeras ensuite</div></div>`}`;
      else if (v.phase === 'vote') html += `<div class="cardp ${cls}">${esc(v.card)}</div>${v.isActor ? '<div class="res-card grow"><div class="h3">Les autres jugent…<span class="dots"></span></div></div>' : v.voted !== undefined ? `<div class="res-card grow"><div style="font-size:3rem">${v.voted ? '✅' : '❌'}</div><div class="h3">Vote enregistré</div></div>` : '<div class="h3 tc">A-t-il/elle joué le jeu ?</div><div class="two"><button id="yes" style="background:#1d7a4a">✅<br>Validé</button><button id="no" style="background:#a23348">❌<br>Dégonflé</button></div>'}`;
      else html += `<div class="res-card grow"><div style="font-size:4rem">${v.result.d > 0 ? '🔥' : v.result.d < 0 ? '🐔' : '😶'}</div><div class="h2">${esc(v.result.text)}</div><div class="h2" style="color:${v.result.d > 0 ? 'var(--grn)' : 'var(--pink)'}">${v.result.d > 0 ? '+' : ''}${v.result.d}</div></div>`;
      if (setHTML(root, html)) {
        $('#truth', root)?.addEventListener('click', () => ctx.send({ a: 'truth' }));
        $('#dare', root)?.addEventListener('click', () => ctx.send({ a: 'dare' }));
        $('#done', root)?.addEventListener('click', () => ctx.send({ a: 'done' }));
        $('#skip', root)?.addEventListener('click', () => ctx.send({ a: 'skip' }));
        $('#yes', root)?.addEventListener('click', () => { ctx.vibrate(20); ctx.send({ a: 'yes' }); });
        $('#no', root)?.addEventListener('click', () => { ctx.vibrate(20); ctx.send({ a: 'no' }); });
      }
    },
  },
};
