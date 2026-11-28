import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('likely', `
.lk{height:100%;display:flex;flex-direction:column;gap:1rem}
.lk .q{font-size:3.4rem;font-weight:900;text-align:center;line-height:1.15;padding:0 3rem;text-wrap:balance}
.lk .q small{display:block;font-size:1.8rem;color:var(--org);margin-bottom:.4rem}
.lk .main{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.lk .cand{display:flex;gap:1.2rem;flex-wrap:wrap;justify-content:center}
.lk .cd2{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:900;font-size:1.3rem;opacity:.4;transition:all .2s}
.lk .cd2.on{opacity:1;transform:scale(1.12)}
.lk .res{display:flex;align-items:flex-end;justify-content:center;gap:1.4rem;height:100%;padding-bottom:1rem}
.lk .col2{display:flex;flex-direction:column;align-items:center;gap:.4rem;justify-content:flex-end;height:100%;width:9rem}
.lk .col2 .bar{width:100%;border-radius:1rem 1rem 0 0;background:linear-gradient(180deg,var(--c),color-mix(in srgb,var(--c) 40%,#000));transition:height 1s cubic-bezier(.2,.9,.3,1);display:flex;align-items:flex-start;justify-content:center;font-size:2.2rem;font-weight:900;padding-top:.3rem;min-height:2.6rem}
.lk .col2.win .bar{box-shadow:0 0 2.5rem var(--c)}
.lk .col2 .crown{font-size:3rem;animation:pulse .8s infinite}
.lk .col2 .nm{font-weight:900;font-size:1.1rem}
.lk .gn{color:var(--grn);font-weight:900}
`);

let root;
export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="lk" id="lk"></div>';
      root = $('#lk', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">👀 Question ${v.i + 1} / ${v.n}</span><span class="h1">${v.phase === 'vote' ? cdHTML(v.deadline) : ''}</span></div>${barHTML(v.t0, v.deadline)}`;
      const q = `<div class="q"><small>Qui est le plus susceptible de…</small>${esc(v.text)} ?</div>`;
      if (v.phase === 'vote') {
        setHTML(root, `${head}${q}<div class="main"><div class="cand">${ctx.players.filter((p) => p.connected).map((p) => `<div class="cd2 ${v.voted.includes(p.id) ? 'on' : ''}">${avatarHTML(p, 'xl')}${esc(p.name)}${v.voted.includes(p.id) ? '<span>✅ a voté</span>' : ''}</div>`).join('')}</div></div>`);
        return;
      }
      const r = v.res;
      const max = Math.max(1, ...Object.values(r.counts));
      const cols = ctx.players.map((p) => p.id).filter((id) => pm[id]);
      setHTML(root, `${head}${q}<div class="main"><div class="res">${cols
        .map((id) => {
          const n = r.counts[id] ?? 0;
          const win = r.winners.includes(id);
          return `<div class="col2 ${win ? 'win' : ''}" style="--c:${pm[id].color}">${win ? '<span class="crown">👑</span>' : ''}${avatarHTML(pm[id], 'lg')}<div class="nm">${esc(pm[id].name)}</div>
            <div class="bar" style="height:${n ? 4 + (n / max) * 14 : 0}rem">${n || ''}</div></div>`;
        })
        .join('')}</div></div>
        <div class="row gap2 wrap" style="justify-content:center">${v.board.slice(0, 8).map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${avatarHTML(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}${r.gains[b.id] ? ` <span class="gn">+${r.gains[b.id]}</span>` : ''}</span>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="lkp"></div>';
      root = $('#lkp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = ctx.me.id;
      const head = `<div class="row" style="justify-content:space-between"><b>Question ${v.i + 1}/${v.n}</b><span class="h3">${v.phase === 'vote' ? cdHTML(v.deadline) : ''}</span></div>${barHTML(v.t0, v.deadline)}`;
      const q = `<div class="card tc" style="font-weight:800"><span class="sub">Qui est le plus susceptible de…</span><br>${esc(v.text)} ?</div>`;
      if (v.phase === 'vote') {
        if (v.mine) {
          setHTML(root, `${head}${q}<div class="res-card grow"><div style="font-size:4rem">🗳️</div><div class="h2">Tu as voté pour</div>${avatarHTML(pm[v.mine], 'xl')}<div class="h2">${esc(pm[v.mine]?.name ?? '')}</div></div>`);
          return;
        }
        setHTML(root, `${head}${q}<div class="pickgrid">${ctx.players.filter((p) => p.id !== me).map((p) => `<button class="pickbtn" data-id="${p.id}" style="--c:${p.color}">${avatarHTML(p, 'lg')}<b>${esc(p.name)}</b></button>`).join('')}</div>`);
        $$('.pickbtn', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ id: b.dataset.id }); }));
      } else {
        const won = v.winners.includes(me);
        setHTML(root, `${head}${q}<div class="res-card grow"><div style="font-size:4.5rem">${won ? '👑' : v.gain ? '🎯' : '🤷'}</div>
          <div class="h2">${won ? 'C’est toi !' : v.winners.map((id) => esc(pm[id]?.name ?? '')).join(' & ') + ' gagne' + (v.winners.length > 1 ? 'nt' : '')}</div>
          <div class="sub">Tu as reçu ${v.count} vote${v.count > 1 ? 's' : ''}</div>${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}<div class="sub">${v.score} pts</div></div>`);
      }
    },
  },
};
