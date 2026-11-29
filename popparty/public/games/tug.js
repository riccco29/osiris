import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const TEAM = { red: ['Rouge', '#e63946'], blue: ['Bleue', '#2a7de1'] };

injectCSS('tug', `
.tg{height:100%;display:flex;flex-direction:column;gap:1rem}
.tg .arena{flex:1;min-height:0;display:grid;grid-template-columns:16rem 1fr 16rem;gap:1.2rem;align-items:center}
.tg .team{display:flex;flex-direction:column;gap:.6rem;padding:1rem;border-radius:1.2rem;background:color-mix(in srgb,var(--c) 22%,#10102c);border:3px solid color-mix(in srgb,var(--c) 60%,transparent)}
.tg .team .stars{font-size:2.4rem;text-align:center;min-height:3rem}
.tg .team .cnt{font-size:4rem;font-weight:900;text-align:center;line-height:1}
.tg .team .pl{display:flex;align-items:center;gap:.5rem;font-weight:800}
.tg .track{position:relative;height:22rem}
.tg .ropeline{position:absolute;left:0;right:0;top:50%;height:1.2rem;transform:translateY(-50%);border-radius:99px;background:repeating-linear-gradient(90deg,#c9a46a 0 1.2rem,#a07c45 1.2rem 2.4rem);box-shadow:0 .4rem 0 #0006}
.tg .zone{position:absolute;top:0;bottom:0;width:14%;border-radius:1rem;opacity:.28}
.tg .zone.l{left:0;background:#e63946}.tg .zone.r{right:0;background:#2a7de1}
.tg .mid{position:absolute;left:50%;top:0;bottom:0;width:.3rem;background:#fff4;transform:translateX(-50%)}
.tg .flag{position:absolute;top:50%;font-size:6rem;transform:translate(-50%,-62%);transition:left .12s linear;filter:drop-shadow(0 .4rem .6rem #000a)}
.tg .banner{text-align:center;font-size:3rem;font-weight:900;min-height:4rem}
.tgp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.tgp .st{text-align:center;font-weight:900;font-size:1.1rem}
.tgp .btns{flex:1;min-height:0;display:grid;gap:.8rem}
.tgp .btns.one{grid-template-columns:1fr}.tgp .btns.two{grid-template-columns:1fr 1fr}
.tgp .btns button{border:0;border-radius:1.8rem;font-size:3.2rem;font-weight:900;color:#fff;background:var(--c);box-shadow:0 .6rem 0 color-mix(in srgb,var(--c) 45%,#000);touch-action:none;user-select:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.4rem}
.tgp .btns button small{font-size:1.1rem;opacity:.85}
.tgp .btns button:active,.tgp .btns button.hit{transform:translateY(.5rem);box-shadow:none;filter:brightness(1.25)}
.tgp .btns button.next{outline:.4rem solid #fff}
`);

let root;
let state = { p: 0, t: { red: 0, blue: 0 } };

function paint() {
  const flag = $('#tflag', root);
  if (flag) flag.style.left = `${50 + state.p * 43}%`;
  const r = $('#tcr', root);
  const b = $('#tcb', root);
  if (r) r.textContent = state.t.red;
  if (b) b.textContent = state.t.blue;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="tg" id="tg"></div>';
      root = $('#tg', el);
      root._key = '';
      state = { p: 0, t: { red: 0, blue: 0 } };
    },
    event(e, d) {
      if (e === 'rope' && root) { state = d; paint(); }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const key = `${v.round}${v.phase}${v.wins.red}${v.wins.blue}${v.teams.red}${v.teams.blue}${v.result}`;
      if (v.phase === 'countdown') state = { p: 0, t: { red: 0, blue: 0 } };
      if (root._key !== key) {
        root._key = key;
        const team = (t) => `<div class="team" style="--c:${TEAM[t][1]}"><div class="h2 tc">Équipe ${TEAM[t][0]}</div><div class="stars">${'⭐'.repeat(v.wins[t])}</div><div class="cnt" id="tc${t[0]}">0</div><div class="sub tc">taps</div>${v.teams[t].map((id) => `<div class="pl">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}</div>`).join('')}</div>`;
        const banner = v.phase === 'countdown' ? `Manche ${v.round}${v.round > v.R ? ' (décisive !)' : ` / ${v.R}`} — ${v.mode === 'alt' ? 'ALTERNEZ gauche / droite !' : 'TAPEZ TAPEZ TAPEZ !'}`
          : v.phase === 'play' ? (v.mode === 'alt' ? '🔀 Alternez gauche / droite !' : '👆 Tapez le plus vite possible !')
          : v.result ? `🏆 L’équipe ${TEAM[v.result][0]} remporte la manche !` : '🤝 Égalité parfaite !';
        setHTML(root, `<div class="row" style="justify-content:space-between"><span class="pill">🧵 Manche ${v.round}</span><span class="h1">${v.phase === 'play' ? cdHTML(v.deadline) : v.phase === 'countdown' ? cdHTML(v.deadline) : ''}</span></div>
          ${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}<div class="banner" style="${v.result ? `color:${TEAM[v.result][1]}` : ''}">${banner}</div>
          <div class="arena">${team('red')}<div class="track"><div class="zone l"></div><div class="zone r"></div><div class="ropeline"></div><div class="mid"></div><div class="flag" id="tflag" style="left:50%">🚩</div></div>${team('blue')}</div>`);
        paint();
      }
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="tgp" id="tgp"></div>';
      root = $('#tgp', el);
      root._key = '';
    },
    update(v, ctx) {
      const col = TEAM[v.team][1];
      root.style.setProperty('--c', col);
      const key = `${v.phase}${v.mode}${v.round}`;
      if (root._key !== key) {
        root._key = key;
        const active = v.phase === 'play';
        setHTML(root, `<div class="st" id="tst"></div>${v.phase === 'countdown' ? barHTML(v.t0, v.deadline) : ''}
          <div class="btns ${v.mode === 'alt' ? 'two' : 'one'}">${v.mode === 'alt'
            ? `<button data-s="0" ${active ? '' : 'disabled'}>◀<small>gauche</small></button><button data-s="1" ${active ? '' : 'disabled'}>▶<small>droite</small></button>`
            : `<button data-s="0" ${active ? '' : 'disabled'}>${active ? '👆 TAPE !' : v.phase === 'between' ? (v.result ? (v.result === v.team ? '🏆 Gagné !' : '😅 Perdu') : '🤝 Égalité') : 'Prêt ?'}</button>`}</div>`);
        let last = -1;
        $$('.btns button', root).forEach((b) => {
          b.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            const s = Number(b.dataset.s);
            ctx.vibrate(8);
            ctx.send({ a: 'tap', s });
            b.classList.add('hit');
            setTimeout(() => b.classList.remove('hit'), 70);
            if (v.mode === 'alt') {
              last = s;
              $$('.btns button', root).forEach((x) => x.classList.toggle('next', Number(x.dataset.s) !== last));
            }
          });
        });
      }
      $('#tst', root).textContent = `Équipe ${TEAM[v.team][0]} • Manche ${v.round} • ${v.taps} taps`;
    },
  },
};
