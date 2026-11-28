import { $, esc, setHTML, cdHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('cowboys', `
.cb{height:100%;display:flex;flex-direction:column;border-radius:2rem;overflow:hidden;background:linear-gradient(180deg,#ff9a3c 0%,#ff5e62 40%,#6b2a5e 70%,#2a1530 100%);position:relative}
.cb .sun{position:absolute;left:50%;top:22%;width:14rem;height:14rem;margin-left:-7rem;border-radius:50%;background:radial-gradient(circle,#fff6c0,#ffd166 60%,#ff9a3c);box-shadow:0 0 6rem #ffd166}
.cb .ground{position:absolute;left:0;right:0;bottom:0;height:34%;background:linear-gradient(180deg,#8a4a2a,#4a2514)}
.cb .head{position:relative;z-index:3;display:flex;justify-content:space-between;padding:1rem 1.6rem}
.cb .say{position:relative;z-index:3;text-align:center;font-size:5rem;font-weight:900;text-shadow:0 .3rem 0 #0006;min-height:6.5rem;margin-top:1rem}
.cb .say.fire{color:#fff;font-size:9rem;animation:pulse .3s infinite;text-shadow:0 0 3rem #ff0}
.cb .duelists{position:absolute;left:0;right:0;bottom:12%;display:flex;justify-content:space-around;z-index:3}
.cb .d{display:flex;flex-direction:column;align-items:center;gap:.4rem;transition:transform .3s}
.cb .d .cow{font-size:11rem;line-height:1;filter:drop-shadow(0 .6rem .4rem #0008)}
.cb .d.r .cow{transform:scaleX(-1)}
.cb .d.dead{opacity:.6}
.cb .d.dead .cow{transform:rotate(90deg) translateX(1rem);transition:transform .4s}
.cb .d .nm{font-weight:900;font-size:1.6rem;background:#0007;border-radius:99px;padding:.1rem 1rem}
.cb .d .flash{position:absolute;top:2rem;font-size:5rem;animation:pop .3s}
.cbp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.cbp .big{flex:1;min-height:0;border:0;border-radius:2rem;font-size:3rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .6rem 0 #7a2a1a;touch-action:none;user-select:none}
.cbp .big:active{transform:translateY(.5rem);box-shadow:none}
.cbp .big.fire{background:linear-gradient(160deg,#ffee58,#ff9800);color:#400}
`);

let root;

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="cb" id="cb"></div>';
      root = $('#cb', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const [a, b] = v.ids;
      const say = v.phase === 'ready' ? 'Face à face…' : v.phase === 'wait' ? (v.fake ?? 'Attendez le signal…') : v.phase === 'draw' ? 'FEU !' : v.falseStart ? `🚫 Faux départ de ${pm[v.fs]?.name ?? ''} !` : v.winnerRound ? `💥 ${pm[v.winnerRound]?.name ?? ''} dégaine le premier !` : 'Personne ne tire…';
      const duelist = (id, side) => {
        const lost = v.phase === 'result' && v.winnerRound && v.winnerRound !== id;
        return `<div class="d ${side} ${lost ? 'dead' : ''}">${v.phase === 'result' && v.winnerRound === id ? '<span class="flash">💥</span>' : ''}<div class="cow">${lost ? '💀' : '🤠'}</div><div class="nm" style="color:${pm[id]?.color}">${esc(pm[id]?.name ?? '')} ${'⭐'.repeat(v.wins[id])}</div>${v.rt[id] !== undefined ? `<div class="h3">${v.rt[id]} ms</div>` : ''}</div>`;
      };
      setHTML(root, `<div class="sun"></div><div class="ground"></div><div class="head"><span class="pill">🤠 Duel ${v.round} / ${v.total}</span><span></span></div><div class="say ${v.phase === 'draw' ? 'fire' : ''}">${esc(say)}</div><div class="duelists">${duelist(a, 'l')}${duelist(b, 'r')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="cbp" id="cbp"></div>';
      root = $('#cbp', el);
      root.addEventListener('pointerdown', (e) => {
        if (!e.target.closest('.big')) return;
        e.preventDefault();
        ctx.vibrate(40);
        ctx.send({ a: 'tap' });
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const html = `<div class="row" style="justify-content:space-between"><b>Duel ${v.round}/${v.total}</b><span class="pill">${'⭐'.repeat(v.wins[me])}</span></div>
        <div class="tc h3">${v.phase === 'result' ? (v.winnerRound === me ? '🏆 Tu as dégainé le premier !' : v.falseStart && v.fs === me ? '🚫 Faux départ !' : v.winnerRound ? '💀 Touché…' : 'Personne ne tire') : v.phase === 'draw' ? 'TIRE !' : 'Garde ton calme… ' + (v.fake ? esc(v.fake) : '')}</div>
        <button class="big ${v.phase === 'draw' ? 'fire' : ''}" ${v.phase === 'result' ? 'disabled' : ''}>${v.phase === 'draw' ? '🔫 FEU !' : v.phase === 'result' ? (v.rt[me] !== undefined ? `${v.rt[me]} ms` : '…') : '✋ Attends…'}</button>`;
      setHTML(root, html);
    },
  },
};
