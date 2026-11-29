import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('bac', `
.bc{height:100%;display:flex;flex-direction:column;gap:1rem}
.bc .letter{font-size:14rem;font-weight:900;line-height:.9;color:var(--grn);text-shadow:0 0 3rem #80ed9966;animation:pop .5s}
.bc .cats{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.bc .cat{background:var(--card);border:2px solid var(--line);border-radius:1rem;padding:.6rem 1.4rem;font-size:1.7rem;font-weight:900}
.bc .prog{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.bc .pg{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800}
.bc .dots5{display:flex;gap:.2rem}.bc .dots5 i{width:.9rem;height:.9rem;border-radius:50%;background:#fff3}.bc .dots5 i.on{background:var(--grn)}
.bc .pg.fin{opacity:.6}
table.tb{border-collapse:separate;border-spacing:.3rem;width:100%;table-layout:fixed;font-size:1.15rem}
.tb th{font-weight:900;padding:.2rem;text-align:center}
.tb th.cat{text-align:left;width:9rem;color:var(--grn);font-size:1rem}
.tb td{background:rgba(255,255,255,.08);border-radius:.6rem;padding:.35rem .4rem;text-align:center;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tb td.ok{background:#1d7a4a99}.tb td.dup{background:#b58a1a88}.tb td.rejected,.tb td.badletter{background:#a2334888;text-decoration:line-through;opacity:.8}
.tb td.empty{opacity:.3}.tb td small{display:block;color:var(--yel);font-size:.8rem}
.tb tr.tot td{background:none;font-size:1.5rem;color:var(--yel);font-weight:900}
.bf{display:flex;flex-direction:column;gap:.6rem;flex:1;overflow-y:auto;padding-bottom:5rem}
.bf label{display:flex;flex-direction:column;gap:.2rem;font-weight:800;font-size:.95rem;color:var(--grn)}
.bf input{font-size:1.15rem;padding:.7rem .9rem}
.bf-foot{position:sticky;bottom:0;padding-top:.4rem;background:linear-gradient(0deg,var(--bg) 65%,transparent)}
.rv-cat{margin-bottom:.4rem;font-weight:900;color:var(--grn)}
.rv-ans{display:flex;align-items:center;gap:.5rem;padding:.45rem .7rem;border-radius:.8rem;background:rgba(255,255,255,.08);margin-bottom:.35rem;font-weight:800;cursor:pointer;border:2px solid transparent}
.rv-ans .x{margin-left:auto;font-size:1.2rem;opacity:.35}
.rv-ans.rj{background:#a2334866;border-color:#ff4d6d;text-decoration:line-through}.rv-ans.rj .x{opacity:1}
.rv-ans.bad{opacity:.5}.rv-ans.empty{opacity:.3;pointer-events:none}
`);

let root;
let key = '';
const fmtName = (p) => esc(p?.name ?? '');

function patchTimer(el, v) {
  const bar = $('.cdbar', el);
  if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
  const cd = $('.cd', el);
  if (cd) cd.dataset.dl = v.deadline;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="bc" id="bc"></div>';
      root = $('#bc', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const head = `<div class="row" style="justify-content:space-between"><span class="pill">✏️ Manche ${v.round} / ${v.R}</span><span class="h3">${v.phase === 'write' ? (v.grace ? '⏰ Dépêchez-vous !' : 'Écrivez vos mots !') : v.phase === 'review' ? 'Validez les réponses des autres' : 'Résultats'}</span><span class="h1">${v.phase !== 'results' ? cdHTML(v.deadline) : ''}</span></div>${v.phase !== 'results' ? barHTML(v.t0, v.deadline) : ''}`;
      if (v.phase === 'write') {
        setHTML(root, `${head}<div class="col center grow gap2"><div class="letter">${esc(v.letter)}</div>
          <div class="cats">${v.cats.map((c) => `<span class="cat">${esc(c)}</span>`).join('')}</div>
          <div class="prog">${ctx.players.filter((p) => p.connected).map((p) => `<div class="pg ${v.finished.includes(p.id) ? 'fin' : ''}">${avatarHTML(p, 'lg')}<div class="dots5">${[0, 1, 2, 3, 4].map((i) => `<i class="${i < (v.filled[p.id] ?? 0) ? 'on' : ''}"></i>`).join('')}</div>${v.finished.includes(p.id) ? '<small>✔ terminé</small>' : ''}</div>`).join('')}</div></div>`);
        return;
      }
      const cols = v.ids.map((id) => `<th>${avatarHTML(pm[id], v.ids.length > 8 ? '' : 'lg')}<div style="font-size:.9rem">${fmtName(pm[id])}</div></th>`).join('');
      const rows = v.cats
        .map((c, ci) => `<tr><th class="cat">${esc(c)}</th>${v.ids
          .map((id) => {
            const cell = v.phase === 'review' ? { text: v.table[ci][id], status: v.table[ci][id] ? 'pending' : 'empty' } : v.table[ci][id];
            const cls = cell.status === 'ok' ? (cell.dup ? 'dup' : 'ok') : cell.status;
            return `<td class="${cls}">${esc(cell.text || '—')}${cell.pts ? `<small>+${cell.pts}</small>` : ''}</td>`;
          })
          .join('')}</tr>`)
        .join('');
      const tot = v.phase === 'results' ? `<tr class="tot"><th class="cat">Total manche</th>${v.ids.map((id) => `<td>+${v.gain[id]}</td>`).join('')}</tr>` : '';
      const foot = v.phase === 'review'
        ? `<div class="done" style="display:flex;gap:.6rem;justify-content:center">${ctx.players.filter((p) => p.connected).map((p) => `<span style="opacity:${v.done.includes(p.id) ? 1 : 0.35}">${avatarHTML(p)}</span>`).join('')}</div>`
        : `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem .8rem">${v.board.slice(0, 8).map((r) => `<div class="prow" style="--c:${pm[r.id]?.color}">${avatarHTML(pm[r.id], 'sm')}<b>${fmtName(pm[r.id])}</b><span class="pts">${r.score}</span></div>`).join('')}</div>`;
      setHTML(root, `${head}<div class="row" style="justify-content:center;gap:2rem"><div class="letter" style="font-size:5rem;animation:none">${esc(v.letter)}</div></div>
        <div class="grow" style="overflow:hidden"><table class="tb"><tr><th class="cat"></th>${cols}</tr>${rows}${tot}</table></div>${foot}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap1" id="bcp"></div>';
      root = $('#bcp', el);
      key = '';
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Manche ${v.round}/${v.R} — lettre <span style="color:var(--grn);font-size:1.6rem">${esc(v.letter)}</span></b><span class="h3">${v.phase !== 'results' ? cdHTML(v.deadline) : ''}</span></div>${v.phase !== 'results' ? barHTML(v.t0, v.deadline) : ''}`;
      if (v.phase === 'write') {
        const k = `w${v.round}${v.done}`;
        if (key === k) { patchTimer(root, v); return; }
        const saved = $$('.bf input', root).map((i) => i.value);
        key = k;
        setHTML(root, `${head}<div class="bf">${v.cats.map((c, i) => `<label>${esc(c)}<input class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" data-i="${i}" maxlength="40" autocomplete="off" ${v.done ? 'disabled' : ''} placeholder="${esc(v.letter)}…" value="${esc(saved[i] ?? '')}"></label>`).join('')}</div>
          <div class="bf-foot">${v.done ? '<div class="tc sub">✅ Terminé — on attend les autres<span class="dots"></span></div>' : '<button class="btn block xl" id="fin" style="--c:var(--teal)">Terminé ✔</button>'}</div>`);
        const timers = {};
        $$('.bf input', root).forEach((inp) => {
          inp.oninput = () => { clearTimeout(timers[inp.dataset.i]); timers[inp.dataset.i] = setTimeout(() => ctx.send({ a: 'ans', i: Number(inp.dataset.i), v: inp.value }), 250); };
          inp.onblur = () => ctx.send({ a: 'ans', i: Number(inp.dataset.i), v: inp.value });
        });
        $('#fin', root)?.addEventListener('click', () => {
          $$('.bf input', root).forEach((inp) => ctx.send({ a: 'ans', i: Number(inp.dataset.i), v: inp.value }));
          ctx.send({ a: 'done' });
        });
      } else if (v.phase === 'review') {
        const k = `r${v.round}${v.done}${v.rej.join()}`;
        if (key === k) { patchTimer(root, v); return; }
        key = k;
        const pm = ctx.pmap;
        setHTML(root, `${head}<div class="sub tc">Touche les réponses bidon ou fausses pour les refuser</div><div class="bf">${v.cats.map((c, ci) => `<div><div class="rv-cat">${esc(c)}</div>${v.table[ci]
          .map((a) => `<div class="rv-ans ${a.text ? '' : 'empty'} ${a.bad ? 'bad' : ''} ${v.rej.includes(`${ci}:${a.pid}`) ? 'rj' : ''}" data-c="${ci}" data-p="${a.pid}">${avatarHTML(pm[a.pid], 'sm')}<span>${a.text ? esc(a.text) : '—'}</span><span class="x">✕</span></div>`)
          .join('')}</div>`).join('')}</div>
          <div class="bf-foot">${v.done ? '<div class="tc sub">✅ Validé<span class="dots"></span></div>' : '<button class="btn block xl" id="rd" style="--c:var(--teal)">J’ai fini ✔</button>'}</div>`);
        $$('.rv-ans', root).forEach((d) => (d.onclick = () => ctx.send({ a: 'rej', c: Number(d.dataset.c), pid: d.dataset.p })));
        $('#rd', root)?.addEventListener('click', () => ctx.send({ a: 'revdone' }));
      } else {
        key = `x${v.round}`;
        setHTML(root, `${head}<div class="bf" style="padding-bottom:1rem">${v.mine.map((m, i) => `<div class="rv-ans" style="cursor:default;${m.status === 'ok' ? '' : 'opacity:.6'}"><span>${esc(v.cats[i])}</span><b style="margin-left:auto">${esc(m.text || '—')}</b>${
          m.status === 'ok' ? `<b style="color:var(--grn)">+${m.pts}</b>` : m.status === 'empty' ? '' : '<span>❌</span>'
        }</div>`).join('')}
          <div class="res-card" style="margin-top:1rem"><div class="h1" style="color:var(--grn)">+${v.gain}</div><div class="sub">${v.score} pts au total</div></div></div>`);
      }
    },
  },
};
