import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const BG = { r: '#e63946', b: '#2a7de1', g: '#2ec4b6', y: '#ffd166', w: '#1b1b2f' };
const SYM = { skip: '⛔', rev: '🔄', '+2': '+2', '+4': '+4', wild: '🌈' };
const COLORS = ['r', 'b', 'g', 'y'];

injectCSS('kolor', `
.kc{--w:4.6rem;position:relative;width:var(--w);height:calc(var(--w)*1.5);border-radius:calc(var(--w)*.14);background:var(--cc);border:calc(var(--w)*.06) solid #fff;box-shadow:0 .3rem .8rem #0008;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;flex:none;overflow:hidden;text-shadow:0 2px 0 #0004}
.kc::before{content:'';position:absolute;width:150%;height:62%;background:#ffffff26;border-radius:50%;transform:rotate(-35deg)}
.kc b{position:relative;font-size:calc(var(--w)*.55);line-height:1}
.kc i{position:absolute;font-style:normal;font-size:calc(var(--w)*.2);font-weight:900}
.kc i.tl{top:.15rem;left:.25rem}.kc i.br{bottom:.15rem;right:.25rem;transform:rotate(180deg)}
.kc.w{background:conic-gradient(#e63946 0 25%,#2a7de1 0 50%,#2ec4b6 0 75%,#ffd166 0)}
.kc.back{background:linear-gradient(135deg,#1b1b2f,#3b2a6b);--cc:#222}
.kc.back::after{content:'KOLOR';position:absolute;transform:rotate(-30deg);font-size:calc(var(--w)*.2);color:var(--pink);font-weight:900}
.kc.xl{--w:11rem}.kc.sm{--w:3.2rem}
.kg{height:100%;display:grid;grid-template-columns:1fr 24rem;gap:1.4rem}
.kg .table{position:relative;display:flex;align-items:center;justify-content:center;gap:3rem;border-radius:2rem;background:radial-gradient(ellipse at center,#1f6b4a,#0f3d2b 70%);box-shadow:inset 0 0 6rem #0008}
.kg .colorring{position:absolute;width:15rem;height:20rem;border-radius:2.4rem;box-shadow:0 0 5rem var(--cc),0 0 0 .6rem var(--cc);opacity:.9}
.kg .dir{position:absolute;top:1.2rem;font-size:3rem;animation:spin 6s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.kg .opps{position:absolute;left:0;right:0;bottom:1.2rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap}
.kg .op{display:flex;align-items:center;gap:.5rem;background:#0008;border-radius:99px;padding:.25rem 1rem .25rem .3rem;font-weight:900;font-size:1.2rem;border:3px solid transparent}
.kg .op.turn{border-color:var(--yel);background:#ffd16633;transform:scale(1.1)}
.kg .op.call{border-color:var(--pink);animation:pulse .5s infinite}
.kg .side{display:flex;flex-direction:column;gap:.5rem}
.kg .lg{background:rgba(255,255,255,.08);border-radius:.8rem;padding:.4rem .8rem;font-weight:700;font-size:1.05rem;animation:slidein .3s}
.kp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.kp .hand{flex:1;min-height:0;overflow-y:auto;display:flex;flex-wrap:wrap;gap:.35rem;align-content:flex-start;justify-content:center;padding:.3rem 0 .6rem}
.kp .hand .kc{--w:4.1rem;border:0;padding:0;transition:transform .15s}
.kp .hand .kc.dim{filter:brightness(.45) saturate(.6)}
.kp .hand .kc.ok{transform:translateY(-.4rem);box-shadow:0 0 1rem #fff8}
.kp .acts{display:flex;gap:.5rem}
.kp .acts .btn{flex:1}
.kp .pick{position:absolute;inset:0;background:#0a0a1ff0;z-index:5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem}
.kp .pick .row{gap:.8rem}.kp .pick button{width:6rem;height:6rem;border-radius:1.2rem;border:4px solid #fff;font-size:0}
`);

function card(c, cls = '', extra = '') {
  const sym = SYM[c.v] ?? c.v;
  return `<div class="kc ${c.c === 'w' ? 'w' : ''} ${cls}" style="--cc:${BG[c.c]}" ${extra}><i class="tl">${sym}</i><b>${sym}</b><i class="br">${sym}</i></div>`;
}

let root;
let pendingWild = -1;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="kg" id="kg"></div>';
      root = $('#kg', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const opps = v.players.map((p) => `<div class="op ${p.id === v.turn && v.phase !== 'over' ? 'turn' : ''} ${v.call?.id === p.id && !v.call.called ? 'call' : ''}">${avatarHTML(pm[p.id], 'sm')}${esc(pm[p.id]?.name ?? '')} <span style="color:var(--yel)">🃏 ${p.n}</span>${p.n === 1 ? ' <b style="color:var(--pink)">KOLOR ?</b>' : ''}</div>`).join('');
      setHTML(root, `<div class="table"><div class="dir">${v.dir > 0 ? '🔃' : '🔄'}</div><div class="colorring" style="--cc:${BG[v.color]}"></div>
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:.5rem"><div class="kc xl back"></div><div class="sub h3">${v.deckN} cartes</div></div>
        <div style="position:relative">${card(v.top, 'xl popin')}</div><div class="opps">${opps}</div></div>
        <div class="side"><div class="h3">${v.phase === 'over' ? `🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !` : `Au tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> ${cdHTML(v.deadline)}`}</div>${v.phase !== 'over' ? barHTML(v.t0, v.deadline) : ''}
        ${[...v.log].reverse().map((l) => `<div class="lg">${esc(l)}</div>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="kp" id="kp"></div>';
      root = $('#kp', el);
      pendingWild = -1;
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const oppsHTML = v.players.filter((p) => p.id !== me).map((p) => `<span class="chip" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}<b>${p.n}</b></span>`).join('');
      const catchable = v.call && !v.call.called && v.call.id !== me;
      const mustCall = v.call && v.call.id === me && !v.call.called;
      const html = `<div class="row" style="justify-content:space-between;gap:.5rem"><div class="row gap1" style="flex-wrap:wrap">${oppsHTML}</div>${card(v.top, 'sm')}<span style="width:1.6rem;height:1.6rem;border-radius:50%;background:${BG[v.color]};box-shadow:0 0 .8rem ${BG[v.color]}"></span></div>
        ${v.phase === 'over' ? `<div class="res-card grow"><div style="font-size:4rem">${v.winner === me ? '🏆' : '🃏'}</div><div class="h2">${v.winner === me ? 'Tu as gagné !' : `${esc(pm[v.winner]?.name ?? '')} a gagné`}</div></div>` : `
        <div class="tc h3" style="color:${v.mine ? 'var(--grn)' : 'var(--mut)'}">${v.mine ? (v.phase === 'drawn' ? 'Joue la carte piochée ou passe' : '👉 À toi de jouer ! ') + cdHTML(v.deadline) : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>
        <div class="hand">${v.hand.map((c, i) => card(c, `${v.mine && v.ok[i] ? 'ok' : 'dim'}`, `data-i="${i}"`)).join('')}</div>
        <div class="acts">${v.mine && v.phase === 'play' ? '<button class="btn" id="draw" style="--c:var(--blue)">🃏 Piocher</button>' : ''}${v.mine && v.phase === 'drawn' ? '<button class="btn" id="pass" style="--c:var(--blue)">Passer</button>' : ''}
        ${mustCall ? '<button class="btn pulse" id="kolor" style="--c:var(--pink)">KOLOR !</button>' : ''}${catchable ? '<button class="btn pulse" id="catch" style="--c:var(--org)">✋ Contre !</button>' : ''}</div>`}
        ${pendingWild >= 0 ? `<div class="pick"><div class="h2">Choisis une couleur</div><div class="row">${COLORS.map((c) => `<button data-c="${c}" style="background:${BG[c]}"></button>`).join('')}</div></div>` : ''}`;
      if (setHTML(root, html)) {
        $$('.hand .kc', root).forEach((e) => (e.onclick = () => {
          const i = Number(e.dataset.i);
          if (!v.mine || !v.ok[i]) return;
          if (v.hand[i].c === 'w') { pendingWild = i; root._html = null; this.update(v, ctx); } else { ctx.vibrate(20); ctx.send({ a: 'play', i }); }
        }));
        $$('.pick button', root).forEach((b) => (b.onclick = () => { const i = pendingWild; pendingWild = -1; ctx.vibrate(20); ctx.send({ a: 'play', i, color: b.dataset.c }); }));
        $('#draw', root)?.addEventListener('click', () => ctx.send({ a: 'draw' }));
        $('#pass', root)?.addEventListener('click', () => ctx.send({ a: 'pass' }));
        $('#kolor', root)?.addEventListener('click', () => { ctx.vibrate(40); ctx.send({ a: 'kolor' }); });
        $('#catch', root)?.addEventListener('click', () => { ctx.vibrate(40); ctx.send({ a: 'catch' }); });
      }
    },
  },
};
