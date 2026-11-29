import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const TEAM = { red: ['Rouge', '#e63946'], blue: ['Bleue', '#2a7de1'] };
const KIND_BG = { red: '#e63946', blue: '#2a7de1', neutral: '#cdbb94', assassin: '#0d0d0d' };

injectCSS('code', `
.cn{height:100%;display:grid;grid-template-columns:17rem 1fr 17rem;gap:1.2rem}
.cn .tm{display:flex;flex-direction:column;gap:.6rem;padding:1rem;border-radius:1.2rem;background:color-mix(in srgb,var(--c) 22%,#10102c);border:3px solid color-mix(in srgb,var(--c) 60%,transparent);transition:all .3s}
.cn .tm.act{border-color:#fff;box-shadow:0 0 2.5rem color-mix(in srgb,var(--c) 70%,transparent)}
.cn .tm .big{font-size:5rem;font-weight:900;line-height:1;text-align:center}
.cn .tm .pl{display:flex;align-items:center;gap:.5rem;font-weight:800;font-size:1.1rem}
.cn .tm .sp{font-size:.8rem;background:#0008;border-radius:99px;padding:0 .5rem}
.cn .mid{display:flex;flex-direction:column;gap:.8rem;min-height:0}
.cn .grid{flex:1;min-height:0;display:grid;grid-template-columns:repeat(5,1fr);grid-template-rows:repeat(5,1fr);gap:.6rem}
.cn .kc{position:relative;display:flex;align-items:center;justify-content:center;border-radius:.9rem;background:linear-gradient(180deg,#f4ead2,#e2d3ae);color:#2a2418;font-size:2rem;font-weight:900;text-transform:uppercase;text-align:center;box-shadow:0 .25rem 0 #8a7c58;transition:all .4s;padding:.2rem}
.cn .kc.open{color:#fff;box-shadow:none;transform:scale(.96)}
.cn .kc.open.neutral{color:#3a3020}
.cn .kc.key{outline:.25rem dashed color-mix(in srgb,var(--k) 90%,#fff)}
.cn .kc.last{animation:pop .5s}
.cn .kc .vs{position:absolute;bottom:.2rem;left:.3rem;display:flex;gap:.1rem}
.cn .banner{display:flex;align-items:center;justify-content:center;gap:1.4rem;min-height:5rem;font-weight:900;text-align:center;border-radius:1rem;background:var(--card);padding:.3rem 1rem}
.cn .banner .cl{font-size:3.4rem;text-transform:uppercase;letter-spacing:.05em}
.cn .banner .num{background:#fff;color:#111;border-radius:50%;width:4.4rem;height:4.4rem;display:grid;place-items:center;font-size:2.6rem}
.cp-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:.3rem;flex:1;min-height:0}
.cp-c{position:relative;display:flex;align-items:center;justify-content:center;border:3px solid transparent;border-radius:.6rem;background:#efe4c8;color:#2a2418;font-weight:900;font-size:.68rem;text-transform:uppercase;line-height:1;padding:.1rem;overflow:hidden;min-height:3rem}
.cp-c.open{color:#fff}.cp-c.open.neutral{color:#3a3020}
.cp-c.sel{border-color:var(--yel);box-shadow:0 0 0 2px var(--yel)}
.cp-c.k{border-color:var(--k);background:color-mix(in srgb,var(--k) 55%,#14143c);color:#fff}
.cp-c.k.neutral{background:#6c6044;color:#fff}
.cp-c.done{opacity:.28;text-decoration:line-through}
.cp-c .vn{position:absolute;top:0;right:2px;font-size:.7rem;background:var(--yel);color:#000;border-radius:99px;padding:0 .3rem}
`);

let root;
let key = '';

function cardsHTML(v, pm, tv) {
  return v.cards
    .map((c, i) => {
      const voters = Object.entries(v.votes ?? {}).filter(([, ci]) => ci === i).map(([id]) => id);
      const open = c.open;
      const bg = open ? KIND_BG[c.kind] : '';
      return `<div class="kc ${open ? 'open ' + c.kind : ''} ${!open && c.kind ? 'key' : ''} ${v.last?.i === i ? 'last' : ''}" style="${open ? `background:${bg}` : ''};--k:${KIND_BG[c.kind] ?? '#fff'}">${open && c.kind === 'assassin' ? '☠️ ' : ''}${esc(c.w)}
        <span class="vs">${voters.map((id) => avatarHTML(pm[id], 'sm')).join('')}</span></div>`;
    })
    .join('');
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="cn" id="cn"></div>';
      root = $('#cn', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const teamBox = (t) => `<div class="tm ${v.turn === t && v.phase !== 'teams' ? 'act' : ''}" style="--c:${TEAM[t][1]}"><div class="h2 tc">Équipe ${TEAM[t][0]}</div><div class="big">${v.left[t]}</div><div class="sub tc">mot${v.left[t] > 1 ? 's' : ''} à trouver</div>
        ${v.teams[t].map((id) => `<div class="pl">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}${id === v.spy[t] ? '<span class="sp">🕵️ chef</span>' : ''}</div>`).join('')}</div>`;
      let banner;
      if (v.phase === 'teams') banner = `<div class="h2">Les équipes sont formées ! L’équipe <span style="color:${TEAM[v.first][1]}">${TEAM[v.first][0]}</span> commence (9 mots)</div>`;
      else if (v.phase === 'end') banner = `<div class="h1" style="color:${TEAM[v.winner][1]}">🏆 Équipe ${TEAM[v.winner][0]} gagne ! ${v.why === 'assassin' ? '(l’assassin a frappé ☠️)' : ''}</div>`;
      else if (v.phase === 'clue') banner = `<div class="h2" style="color:${TEAM[v.turn][1]}">Équipe ${TEAM[v.turn][0]} — le chef espion cherche un indice… ${cdHTML(v.deadline)}</div>${v.note ? `<div class="pill">${esc(v.note)}</div>` : ''}`;
      else banner = `<span class="cl" style="color:${TEAM[v.turn][1]}">${esc(v.clue.word)}</span><span class="num">${v.clue.n || '∞'}</span><span class="sub h3">${cdHTML(v.deadline)}${v.endVotes ? ` • ⏭ ${v.endVotes} veulent finir` : ''}</span>`;
      setHTML(root, `${teamBox('red')}<div class="mid"><div class="banner">${banner}</div><div class="grid">${cardsHTML(v, pm, true)}</div></div>${teamBox('blue')}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap1" id="cnp" style="overflow-y:auto"></div>';
      root = $('#cnp', el);
      key = '';
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const col = TEAM[v.team][1];
      const mine = v.turn === v.team;
      const head = `<div class="row" style="justify-content:space-between"><b style="color:${col}">Équipe ${TEAM[v.team][0]} ${v.isSpy ? '🕵️ chef espion' : '🔎 agent'}</b><span class="h3">${['clue', 'guess'].includes(v.phase) ? cdHTML(v.deadline) : ''}</span></div>${['clue', 'guess'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}`;
      const k = `${v.phase}${v.turn}${v.clue?.word}${v.clue?.left}${v.myVote}${JSON.stringify(v.votes)}${v.iEnd}${v.endVotes}${v.cards.map((c) => (c.open ? 1 : 0)).join('')}${v.winner}`;
      if (k === key) {
        const bar = $('.cdbar', root);
        if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
        return;
      }
      const saved = { w: $('#cw', root)?.value ?? '', n: $('#cnn', root)?.value ?? '1' };
      key = k;
      const grid = `<div class="cp-grid">${v.cards
        .map((c, i) => {
          const vn = Object.values(v.votes).filter((x) => x === i).length;
          const kc = v.isSpy || c.open ? c.kind : null;
          const style = c.open ? `background:${KIND_BG[c.kind]};color:${c.kind === 'neutral' ? '#3a3020' : '#fff'}` : '';
          return `<button class="cp-c ${c.open ? 'open ' + c.kind : ''} ${v.isSpy && !c.open ? 'k ' + c.kind : ''} ${v.myVote === i ? 'sel' : ''}" data-i="${i}" style="${style};--k:${KIND_BG[kc] ?? '#fff'}" ${v.isSpy || c.open || !(mine && v.phase === 'guess') ? 'disabled' : ''}>${esc(c.w)}${vn ? `<span class="vn">${vn}</span>` : ''}</button>`;
        })
        .join('')}</div>`;
      let top = '';
      if (v.phase === 'teams') top = `<div class="card tc"><b style="color:${col}">Tu es dans l’équipe ${TEAM[v.team][0]}</b><br>${v.isSpy ? '🕵️ Tu es le chef espion : tu vois la grille secrète. Ne montre pas ton écran !' : '🔎 Tu es agent : trouve les mots de ton équipe grâce aux indices du chef.'}</div>`;
      else if (v.phase === 'end') top = `<div class="card tc h3" style="color:${TEAM[v.winner][1]}">Équipe ${TEAM[v.winner][0]} gagne !</div>`;
      else if (v.phase === 'clue') {
        if (mine && v.isSpy) top = `<div class="card"><div class="sub" style="margin-bottom:.4rem">Ton indice (un mot) + nombre de mots</div><div class="row gap1"><input class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="cw" maxlength="24" autocomplete="off" placeholder="Indice" value="${esc(saved.w)}" style="flex:1"><select id="cnn" class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" style="width:4.5rem;padding:.9rem .4rem">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<option ${String(n) === saved.n ? 'selected' : ''}>${n}</option>`).join('')}</select></div><button class="btn block" id="cs" style="--c:${col};margin-top:.5rem">Donner l’indice 🗝️</button></div>`;
        else top = `<div class="card tc sub">${mine ? 'Le chef espion réfléchit à un indice' : 'Équipe adverse : le chef cherche un indice'}<span class="dots"></span></div>`;
      } else if (v.phase === 'guess') {
        top = `<div class="card tc"><span class="sub">Indice</span> <b style="font-size:1.6rem;text-transform:uppercase">${esc(v.clue.word)}</b> <span class="pill">${v.clue.n || '∞'}</span></div>`;
        if (mine && !v.isSpy) top += `<button class="btn block sm ${v.iEnd ? 'sel' : 'ghost'}" id="end">${v.iEnd ? '✅' : '⏭'} Terminer le tour (${v.endVotes}/${v.need})</button>`;
        else if (mine) top += '<div class="sub tc">Ton équipe cherche… ne dis rien 🤐</div>';
        else top += '<div class="sub tc">C’est au tour de l’équipe adverse</div>';
      }
      setHTML(root, `${head}${top}${grid}`);
      $$('.cp-c', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'pick', i: Number(b.dataset.i) }); }));
      $('#end', root)?.addEventListener('click', () => ctx.send({ a: 'end' }));
      const send = () => { const w = $('#cw', root).value.trim(); if (w) ctx.send({ a: 'clue', word: w, n: Number($('#cnn', root).value) }); };
      $('#cs', root)?.addEventListener('click', send);
      $('#cw', root)?.addEventListener('keydown', (e) => e.key === 'Enter' && send());
    },
  },
};
