import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const COLS = 7;
const ROWS = 6;
const CLR = { red: '#e63946', yellow: '#ffd166' };

injectCSS('c4', `
.c4{height:100%;display:grid;grid-template-columns:1fr 20rem;gap:1.4rem}
.c4 .bw{display:flex;flex-direction:column;gap:.8rem;min-height:0;align-items:center}
.c4 .vs{display:flex;align-items:center;justify-content:center;gap:2rem;width:100%}
.c4 .pl{display:flex;align-items:center;gap:.7rem;padding:.4rem 1.2rem .4rem .4rem;border-radius:99px;background:rgba(255,255,255,.08);border:3px solid transparent;font-weight:900;font-size:1.5rem;transition:all .3s}
.c4 .pl.turn{border-color:var(--c);background:color-mix(in srgb,var(--c) 25%,transparent);transform:scale(1.07)}
.c4 .pl .disc{width:1.6rem;height:1.6rem;border-radius:50%;background:var(--c)}
.c4 .bwrap{flex:1;min-height:0;width:100%;display:flex;justify-content:center;align-items:flex-start}

.c4 .board{width:min(100%,calc((100vh - 16rem)*7/6));aspect-ratio:7/6;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));gap:.5rem;padding:.8rem;background:linear-gradient(180deg,#2a4fd6,#1c36a0);border-radius:1.4rem;box-shadow:0 1rem 3rem #000a,inset 0 -.4rem 0 #0006}
.c4 .cell{border-radius:50%;background:#0a0a1f;box-shadow:inset 0 .3rem .6rem #000a;position:relative}
.c4 .cell i{position:absolute;inset:6%;border-radius:50%;background:var(--c);box-shadow:inset 0 -.4rem 0 #0004,inset 0 .3rem .3rem #fff4}
.c4 .cell i.new{animation:c4drop .55s cubic-bezier(.5,0,.9,.5)}
.c4 .cell i.w{animation:pulse .6s infinite;box-shadow:0 0 1.6rem #fff,inset 0 -.4rem 0 #0004}
@keyframes c4drop{from{transform:translateY(-480%)}to{transform:none}}
.c4 .br{display:flex;flex-direction:column;gap:1rem;overflow:hidden}
.c4 .rd{display:flex;flex-direction:column;gap:.4rem}
.c4 .mt{display:flex;align-items:center;gap:.4rem;background:rgba(255,255,255,.07);border-radius:.8rem;padding:.3rem .5rem;font-size:1rem;font-weight:800}
.c4 .mt.cur{outline:2px solid var(--yel)}
.c4 .mt .w{color:var(--grn)}.c4 .mt .l{opacity:.4;text-decoration:line-through}
.c4 .msg{font-size:2rem;font-weight:900;text-align:center;min-height:2.6rem}
.c4p-board{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(6,minmax(0,1fr));gap:.25rem;padding:.4rem;background:linear-gradient(180deg,#2a4fd6,#1c36a0);border-radius:.9rem;aspect-ratio:7/6;width:100%}
.c4p-board .cell{border-radius:50%;background:#0a0a1f;position:relative}
.c4p-board .cell i{position:absolute;inset:8%;border-radius:50%;background:var(--c)}
.c4p-board .cell i.w{box-shadow:0 0 .8rem #fff}
.c4p-cols{display:grid;grid-template-columns:repeat(7,1fr);gap:.25rem}
.c4p-cols button{height:4rem;border-radius:.7rem;border:0;background:var(--c);color:#fff;font-size:1.6rem;font-weight:900}
.c4p-cols button:disabled{opacity:.25}
`);

let root;
let prevCount = 0;

function boardHTML(v, small) {
  const winSet = new Set((v.win?.cells ?? []).map(([c, r]) => `${c},${r}`));
  let out = '';
  for (let r = ROWS - 1; r >= 0; r--) {
    for (let c = 0; c < COLS; c++) {
      const col = v.board[c][r];
      const isLast = v.last && v.last[0] === c && v.last[1] === r;
      out += `<div class="cell">${col ? `<i class="${isLast && !small ? 'new' : ''} ${winSet.has(`${c},${r}`) ? 'w' : ''}" style="--c:${CLR[col]}"></i>` : ''}</div>`;
    }
  }
  return out;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="c4" id="c4"></div>';
      root = $('#c4', el);
      prevCount = -1;
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const colorOf = (id) => (id === v.first ? 'red' : 'yellow');
      const pl = (id) => `<div class="pl ${v.phase === 'play' && v.turn === id ? 'turn' : ''}" style="--c:${CLR[colorOf(id)]}"><span class="disc"></span>${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}${v.duel ? ` <span style="color:var(--yel)">${v.wins[id]}</span>` : ''}</div>`;
      let msg = '';
      if (v.phase === 'intro') msg = `Match : ${esc(pm[v.a]?.name ?? '')} vs ${esc(pm[v.b]?.name ?? '')}`;
      else if (v.phase === 'play') msg = `${cdHTML(v.deadline)} s`;
      else if (v.drawn) msg = 'Match nul ! On rejoue 🔁';
      else msg = `🏆 ${esc(pm[v.win.id]?.name ?? '')} gagne !`;
      const count = v.board.reduce((a, c) => a + c.length, 0);
      const br = v.bracket;
      const rounds = `<div class="h3">🏆 ${v.duel ? 'Duel — premier à 2' : `Tour ${br.round}`}</div><div class="rd">${br.matches
        .map((m, i) => `<div class="mt ${i === br.mi ? 'cur' : ''}">${avatarHTML(pm[m.a], 'sm')}<span class="${m.winner && m.winner !== m.a ? 'l' : m.winner === m.a ? 'w' : ''}">${esc(pm[m.a]?.name ?? '')}</span><span class="sub">vs</span>${m.b ? `${avatarHTML(pm[m.b], 'sm')}<span class="${m.winner && m.winner !== m.b ? 'l' : m.winner === m.b ? 'w' : ''}">${esc(pm[m.b]?.name ?? '')}</span>` : '<span class="sub">qualifié(e)</span>'}</div>`)
        .join('')}</div>`;
      setHTML(root, `<div class="bw"><div class="vs">${pl(v.a)}<span class="h2 sub">VS</span>${pl(v.b)}</div>${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}
        <div class="msg">${msg}</div><div class="bwrap"><div class="board">${boardHTML(v)}</div></div></div><div class="br">${rounds}</div>`);
      prevCount = count;
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="c4p"></div>';
      root = $('#c4p', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = ctx.me.id;
      const myTurn = v.phase === 'play' && v.turn === me;
      let status;
      if (v.inMatch) {
        status = v.phase === 'intro' ? `<div class="h2 tc">À toi de jouer contre ${esc(pm[me === v.a ? v.b : v.a]?.name ?? '')} !</div><div class="tc"><span class="pill" style="background:${CLR[v.my]};color:#000">Tu es ${v.my === 'red' ? 'rouge' : 'jaune'}</span></div>`
          : v.phase === 'play' ? `<div class="h2 tc" style="color:${myTurn ? 'var(--grn)' : 'var(--mut)'}">${myTurn ? '👉 À toi ! ' + cdHTML(v.deadline) : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</div>`
          : `<div class="h2 tc">${v.drawn ? 'Match nul 🔁' : v.win.id === me ? '🏆 Tu gagnes !' : '😅 Perdu…'}</div>`;
      } else {
        status = `<div class="h3 tc">${v.eliminated ? '😢 Tu es éliminé(e)' : '⏳ Ton match arrive bientôt'}</div><div class="sub tc">Match en cours : ${esc(pm[v.a]?.name ?? '')} vs ${esc(pm[v.b]?.name ?? '')}</div>`;
      }
      setHTML(root, `${v.phase === 'play' ? barHTML(v.t0, v.deadline) : ''}${status}<div class="c4p-board">${boardHTML(v, true)}</div>
        ${v.inMatch ? `<div class="c4p-cols">${Array.from({ length: COLS }, (_, c) => `<button data-c="${c}" style="--c:${CLR[v.my]}" ${myTurn && v.board[c].length < ROWS ? '' : 'disabled'}>▼</button>`).join('')}</div>` : ''}`);
      $$('.c4p-cols button', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: 'drop', c: Number(b.dataset.c) }); }));
    },
  },
};
