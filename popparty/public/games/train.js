import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS, SHAPES, CHOICE_COLORS } from '/js/common.js';

// Le Train des Révélations — rail des gares animé, cartes de personnalité et selfies, questions, « qui est le plus
// susceptible de… », jokers, confessions, contrôle des billets et finale « portrait » (dessin sur le selfie d'un autre).
injectCSS('train', `
.tr{height:100%;display:flex;flex-direction:column;gap:.8rem}
.tr-rail{position:relative;height:5.6rem;flex:none;margin:0 2.4rem}
.tr-track{position:absolute;left:0;right:0;top:3.5rem;height:.5rem;border-radius:99px;background:repeating-linear-gradient(90deg,#ffffff38 0 1.3rem,transparent 1.3rem 1.8rem)}
.tr-prog{position:absolute;left:0;top:3.5rem;height:.5rem;border-radius:99px;background:linear-gradient(90deg,#ff9f1c,#e76f51);transition:width 1.8s cubic-bezier(.5,0,.2,1)}
.tr-node{position:absolute;top:2.5rem;width:2.5rem;height:2.5rem;margin-left:-1.25rem;border-radius:50%;background:#222a55;border:.25rem solid #ffffff44;display:grid;place-items:center;font-size:1.2rem;transition:background .4s,transform .4s,border-color .4s}
.tr-node.done{background:#2ec4b6;border-color:#fff}
.tr-node.now{background:#ffd166;border-color:#fff;transform:scale(1.3)}
.tr-train{position:absolute;top:-.1rem;width:4rem;margin-left:-2rem;text-align:center;font-size:3.3rem;line-height:1;transition:left 1.8s cubic-bezier(.5,0,.2,1)}
.tr-train span{display:inline-block;transform:scaleX(-1)}
.tr-body{flex:1;min-height:0;display:flex;flex-direction:column;gap:.9rem}
.tr-head{display:flex;justify-content:space-between;align-items:center;gap:1rem}
.tr-q{font-size:3rem;font-weight:900;text-align:center;line-height:1.15;padding:0 3rem;text-wrap:balance}
.tr-q small{display:block;font-size:1.6rem;color:var(--org,#ff9f1c);margin-bottom:.3rem}
.tr-q.small{font-size:2.2rem}
.tr-sub{text-align:center;font-size:1.35rem;opacity:.85;font-weight:700}
.tr-opts{display:grid;grid-template-columns:1fr 1fr;gap:.9rem}
.tr-opt{--c:#fff;display:flex;align-items:center;gap:.9rem;padding:1rem 1.3rem;border-radius:1.1rem;background:color-mix(in srgb,var(--c) 68%,#10102c);font-size:1.9rem;font-weight:900;position:relative;box-shadow:0 .35rem 0 color-mix(in srgb,var(--c) 40%,#000);transition:opacity .3s,transform .3s}
.tr-opt .sh{font-size:2rem;width:2.4rem;text-align:center;flex:none}
.tr-opt .tx{flex:1;line-height:1.1}
.tr-opt.pic .tx{font-size:3.6rem;text-align:center}
.tr-opt .who{display:flex;gap:.15rem;flex-wrap:wrap;margin-left:auto}
.tr-opt .ct{font-size:1.5rem;background:#0006;border-radius:99px;padding:.1rem .7rem;min-width:2.8rem;text-align:center}
.tr-opt.dim{opacity:.35;transform:scale(.97)}
.tr-opt.right{outline:.4rem solid #fff;transform:scale(1.03);box-shadow:0 0 3rem var(--c)}
.tr-who{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center;min-height:3.6rem}
.tr-av{opacity:.3;transition:opacity .2s,transform .2s}.tr-av.on{opacity:1;transform:scale(1.12)}
.tr-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.4rem;text-align:center;padding:0 4rem}
.tr-sign{font-size:4.6rem;font-weight:900;background:#fff;color:#14143c;border-radius:1.2rem;padding:.6rem 2.2rem;border:.5rem solid #14143c;box-shadow:0 0 0 .35rem #fff,0 1rem 2rem #0007;animation:trpop .5s}
.tr-ann{font-size:2.2rem;font-weight:800;opacity:.95;max-width:62rem;line-height:1.25}
.tr-kind{font-size:1.6rem;font-weight:900;color:var(--yel)}
.tr-spot{display:flex;align-items:center;justify-content:center;gap:1.2rem;font-size:2.4rem;font-weight:900}
.tr-spot .beam{padding:.6rem 1.6rem;border-radius:99px;background:radial-gradient(ellipse at center,#fff6,#fff0 75%);border:.2rem solid #ffffff55}
.tr-spot small{display:block;font-size:1.2rem;font-weight:700;opacity:.8}
.tr-bubble{background:#0008;border-radius:1.2rem;padding:.7rem 1.4rem;font-size:1.5rem;font-weight:800;text-align:center;line-height:1.3}
.tr-chips{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center}
.tr-chips .gain,.tr .gain{color:var(--grn);font-weight:900}
.tr-cards{display:grid;grid-template-columns:1fr 1fr;gap:.9rem;flex:1;min-height:0;align-content:center}
.tr-card{background:#ffffff14;border:.2rem solid #ffffff30;border-radius:1.2rem;padding:1rem 1.3rem;font-size:1.7rem;font-weight:800;line-height:1.2;display:flex;flex-direction:column;gap:.5rem;justify-content:space-between}
.tr-card .ltr{display:inline-grid;place-items:center;width:2.3rem;height:2.3rem;border-radius:50%;background:var(--org,#ff9f1c);color:#14143c;font-weight:900;margin-right:.6rem}
.tr-card .by{display:flex;align-items:center;gap:.5rem;font-size:1.2rem;opacity:.95}
.tr-card.win{border-color:var(--yel);background:#ffd16622;box-shadow:0 0 2rem #ffd16655}
.tr-cand{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:900;font-size:1.2rem;padding:.6rem .9rem;border-radius:1rem;border:.25rem solid transparent}
.tr-cand.right{border-color:#fff;background:#2ec4b655}
.tr-cand.dim{opacity:.35}
.tr-cands{display:flex;flex-wrap:wrap;gap:.9rem;justify-content:center;flex:1;align-content:center}
.tr-board{max-width:46rem;margin:0 auto;width:100%}
.tr-bars{display:flex;align-items:flex-end;justify-content:center;gap:1.4rem;flex:1;min-height:0;padding-bottom:.5rem}
.tr-col{display:flex;flex-direction:column;align-items:center;gap:.3rem;justify-content:flex-end;height:100%;width:8.5rem}
.tr-col .bar{width:100%;border-radius:1rem 1rem 0 0;background:linear-gradient(180deg,var(--c),color-mix(in srgb,var(--c) 40%,#000));transition:height 1s cubic-bezier(.2,.9,.3,1);display:flex;align-items:flex-start;justify-content:center;font-size:2.2rem;font-weight:900;padding-top:.3rem;min-height:2.6rem}
.tr-col.win .bar{box-shadow:0 0 2.5rem var(--c)}
.tr-col .crown{font-size:2.6rem;animation:pulse .8s infinite}
.tr-col .nm{font-weight:900;font-size:1.1rem}
.tr-pl{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-content:center;flex:1}
.tr-pt{width:14rem;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.9rem .6rem;border-radius:1.2rem;background:#ffffff12;border:.2rem solid #ffffff22;text-align:center;font-weight:900}
.tr-pt.ok{border-color:var(--grn);background:#2ec4b622}
.tr-pt .tc2{font-size:1.05rem;font-weight:700;opacity:.9;line-height:1.15;min-height:2.4rem}
.tr-pt .tc2 b{display:block;font-size:2rem}
.tr-pairs{display:grid;grid-template-columns:1fr 1fr;gap:1rem;flex:1;align-content:center}
.tr-pair{display:flex;align-items:center;gap:1rem;padding:.8rem 1.2rem;border-radius:1.2rem;background:#ffffff12;border:.2rem solid #ffffff22;font-size:1.4rem;font-weight:800;line-height:1.2}
.tr-pair.ok{border-color:var(--grn);background:#2ec4b622}
.tr-pair .arr{font-size:2rem}
.tr-pics{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-content:center;flex:1;min-height:0}
.tr-pic{width:15rem;display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800;font-size:1.05rem;text-align:center;line-height:1.15;padding:.5rem;border-radius:1rem;border:.25rem solid #ffffff22;background:#ffffff10}
.tr-pic img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:.7rem;background:#000}
.tr-pic .ltr{font-size:1.4rem;font-weight:900;color:var(--org,#ff9f1c)}
.tr-pic.win{border-color:var(--yel);background:#ffd16622;box-shadow:0 0 2rem #ffd16655}
.tr-pic .by{display:flex;align-items:center;gap:.3rem;font-size:1.1rem}
.tr-jk{font-size:1.1rem;margin-left:.3rem}
.av.tr-face{background-position:center;background-size:cover;font-size:0}
@keyframes trpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
/* ---- manette ---- */
#trp{overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding-bottom:1rem}
.trp-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem}
.trp-card{--c:#888;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.1rem;min-height:5.2rem;padding:.4rem .25rem;border-radius:.9rem;border:.2rem solid #ffffff2a;background:#ffffff10;color:#fff;font-weight:800;font-size:.8rem;line-height:1.15;text-align:center}
.trp-card b{font-size:.78rem;line-height:1.1}
.trp-card .em{font-size:1.7rem;line-height:1}
.trp-card.sel{border-color:#fff;background:color-mix(in srgb,var(--c) 45%,#14143c)}
.trp-card.off{opacity:.35}
.trp-card small{font-weight:600;opacity:.85}
.trp-canvas{width:min(100%,36vh);margin:0 auto;aspect-ratio:1;border-radius:1rem;background:#222;touch-action:none;display:block}
.trp-pal{display:flex;gap:.5rem;justify-content:center;align-items:center;flex-wrap:wrap}
.trp-pal button{width:2.4rem;height:2.4rem;border-radius:50%;border:.2rem solid #fff5;padding:0}
.trp-pal button.sel{border-color:#fff;transform:scale(1.15)}
.trp-pics{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.trp-pics button{border:.25rem solid transparent;border-radius:.9rem;padding:.3rem;background:#ffffff12;color:#fff;font-weight:800;font-size:.8rem;line-height:1.1}
.trp-pics button img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:.6rem;display:block;margin-bottom:.2rem}
.trp-pics button.sel{border-color:#fff}
.trp-pics button:disabled{opacity:.4}
.trp-emo{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;flex:1;min-height:0}
.trp-emo button{border:0;border-radius:1.2rem;font-size:3.6rem;color:#fff;box-shadow:0 .4rem 0 #0006}
`);

const ICON = { gare: '🚉', confess: '🍹', ctrl: '🎫', portrait: '📸' };
const KIND_TXT = {
  gare: '🎯 Gare : réponds sur toi, devine les autres, vote pour le plus susceptible de…',
  confess: '🍹 Wagon-bar : une confession drôle à écrire !',
  ctrl: '🎫 Contrôle des billets : qui a répondu quoi pendant le voyage ?',
  portrait: '📸 Finale : dessine sur le selfie d’un autre voyageur !',
};
/** Réponse entre guillemets, sans doubler ceux qu'elle contient déjà. */
const quote = (s) => esc(String(s).trimStart().startsWith('«') ? String(s) : `« ${s} »`);
const pct = (i, total) => 4 + (i / Math.max(1, total - 1)) * 92;
const LET = 'ABCDEFGH';

let root;
let rail;
let body;
let railTotal = 0;
let faces = {}; // selfies par joueur (reçus de la TV à la fin de l'embarquement)
let lastV = null;
let lastCtx = null;
let arch = [];
let mySelfie = null; // aperçu du selfie sur la manette
let drawTimer = null;

/** Visage d'un joueur : son selfie s'il en a pris un, sinon son avatar. */
function face(p, cls = '') {
  const img = p && faces[p.id];
  if (!img) return avatarHTML(p, cls);
  return `<span class="av tr-face ${cls}" style="--c:${p.color};background-image:url('${img}')"></span>`;
}
const cardOf = (id, v) => (arch.length ? arch : v?.arch ?? []).find((c) => c.id === v?.cards?.[id]);

function ensureRail(v) {
  if (railTotal !== v.total) {
    railTotal = v.total;
    rail.innerHTML = `<div class="tr-track"></div><div class="tr-prog"></div>${v.kinds
      .map((k, i) => `<div class="tr-node" style="left:${pct(i, v.total)}%">${ICON[k]}</div>`)
      .join('')}<div class="tr-train"><span>🚂</span></div>`;
  }
  $$('.tr-node', rail).forEach((n, i) => {
    n.classList.toggle('done', i < v.k);
    n.classList.toggle('now', i === v.k);
  });
  const x = pct(Math.max(0, v.k), v.total);
  $('.tr-train', rail).style.left = `${x}%`;
  $('.tr-prog', rail).style.width = `${v.k < 0 ? 0 : x}%`;
}

function whoRow(list, on, size = 'lg') {
  return `<div class="tr-who">${list.filter((p) => p.connected).map((p) => `<span class="tr-av ${on.includes(p.id) ? 'on' : ''}">${face(p, size)}</span>`).join('')}</div>`;
}

function tvRender(v, ctx) {
  const pm = ctx.pmap;
  ensureRail(v);
  body.dataset.ph = v.phase; // repère de phase (utile aux tests automatiques)
  if (v.faces) faces = { ...faces, ...v.faces };
  if (v.arch?.length) arch = v.arch;
  const timed = ['boarding', 'ask', 'guess', 'who', 'write', 'vote', 'ctrl', 'pdraw', 'pvote'].includes(v.phase);
  const wag = v.wagon ? `${v.wagon[0]} ${v.wagon[1]}` : `${ICON[v.kinds[Math.max(0, v.k)]] ?? '🚂'} ${v.phase === 'boarding' ? 'Embarquement' : v.kinds[v.k] === 'ctrl' ? 'Terminus' : 'En route'}`;
  const sub = v.gn ? ` · question ${v.gi + 1}/${v.gn}` : '';
  const title = v.phase === 'boarding' ? 'Embarquement immédiat !' : `Gare ${v.k + 1} / ${v.total} — ${v.route[v.k]}${sub}`;
  const head = `<div class="tr-head"><span class="pill">${esc(wag)}</span><span class="h3">${esc(title)}</span><span class="h1">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
  const players = ctx.players;
  const jkBadge = (id, list) => (list?.includes(id) ? '<span class="tr-jk">🃏×2</span>' : '');
  const opts = (list, { right = -1, counts = null, whoBy = null, pic = false } = {}) => `<div class="tr-opts">${list
    .map((o, k) => `<div class="tr-opt ${pic ? 'pic' : ''} ${right >= 0 ? (k === right ? 'right' : 'dim') : ''}" style="--c:${CHOICE_COLORS[k]}">${pic ? '' : `<span class="sh">${SHAPES[k]}</span>`}<span class="tx">${esc(o)}</span>${
      whoBy ? `<span class="who">${whoBy[k].map((id) => (pm[id] ? face(pm[id], 'sm') : '')).join('')}</span><span class="ct">${counts[k]}</span>` : ''
    }</div>`)
    .join('')}</div>`;

  switch (v.phase) {
    case 'boarding':
      setHTML(body, `${head}<div class="tr-sub">Sur ton téléphone : choisis ta carte de personnalité et prends un selfie (ou garde ton avatar) !</div>
        <div class="tr-pl">${players.filter((p) => p.connected).map((p) => {
          const c = (arch.length ? arch : v.arch).find((x) => x.id === v.cards[p.id]);
          const ok = v.ready.includes(p.id);
          return `<div class="tr-pt ${ok ? 'ok' : ''}">${face(p, 'xl')}<div>${esc(p.name)}${ok ? ' ✅' : ''}</div><div class="tc2">${c ? `<b>${c.e}</b>${esc(c.n)}` : '…'}</div></div>`;
        }).join('')}</div>`);
      break;
    case 'travel':
      setHTML(body, `<div class="tr-center"><div class="tr-sign">🚉 ${esc(v.route[v.k])}</div><div class="tr-ann">« ${esc(v.announce)} »</div><div class="tr-kind">${KIND_TXT[v.kind]}</div></div>`);
      break;
    case 'ask':
      setHTML(body, `${head}<div class="tr-q">${esc(v.q)}</div><div class="tr-sub">Question sur TOI : réponds en secret sur ton téléphone !</div>${opts(v.o, { pic: v.pic })}${whoRow(players, v.answered)}`);
      break;
    case 'guess': {
      const t = pm[v.target];
      const c = cardOf(v.target, v);
      setHTML(body, `${head}<div class="tr-spot"><div class="beam">🔦 ${t ? face(t, 'xl') : ''}</div><div>Que va répondre ${esc(t?.name ?? '?')} ?${c ? `<small>${c.e} ${esc(c.n)}</small>` : ''}</div></div><div class="tr-q small">« ${esc(v.q)} »</div>${opts(v.o, { pic: v.pic })}${whoRow(players.filter((p) => v.guessers.includes(p.id)), v.answered)}`);
      break;
    }
    case 'reveal': {
      const t = pm[v.target];
      const r = v.res;
      const gain = (id) => (r.gains[id] ? ` <span class="gain">+${r.gains[id]}</span>` : '');
      const guessers = players.filter((p) => v.guessers?.includes(p.id));
      setHTML(body, `${head}<div class="tr-spot"><div>${t ? face(t, 'xl') : ''}</div><div>${esc(t?.name ?? '?')} a répondu ${quote(v.o[r.tAns])}${gain(v.target)}</div></div>
        ${opts(v.o, { right: r.tAns, counts: r.counts, whoBy: r.who, pic: v.pic })}
        <div class="tr-chips">${guessers.map((p) => `<span class="chip" style="--c:${p.color}">${r.right.includes(p.id) ? '✅' : '❌'} ${face(p, 'sm')}<b>${esc(p.name)}</b>${gain(p.id)}${jkBadge(p.id, r.jokers)}</span>`).join('')}</div>
        ${r.lines.map((l) => `<div class="tr-bubble">🎙️ ${esc(l)}</div>`).join('')}
        <div class="tr-board">${boardHTML(v.board, pm, { max: 5, fmt: (b) => `${b.score}` })}</div>`);
      break;
    }
    case 'who':
      setHTML(body, `${head}<div class="tr-q"><small>Qui est le plus susceptible de…</small>${esc(v.text)} ?</div><div class="tr-sub">Vote sur ton téléphone : plus vous êtes nombreux à choisir le même, plus vous marquez ! 🃏 Un joker double tes points.</div><div class="tr-cands">${players.filter((p) => p.connected).map((p) => `<div class="tr-cand ${v.voted.includes(p.id) ? '' : 'dim'}">${face(p, 'xl')}${esc(p.name)}${v.voted.includes(p.id) ? '<span>✅ a composté son vote</span>' : ''}</div>`).join('')}</div>`);
      break;
    case 'whores': {
      const r = v.res;
      const max = Math.max(1, ...Object.values(r.counts));
      setHTML(body, `${head}<div class="tr-q small"><small>Qui est le plus susceptible de…</small>${esc(v.text)} ?</div>
        <div class="tr-bars">${players.filter((p) => pm[p.id]).map((p) => {
          const n = r.counts[p.id] ?? 0;
          const win = r.winners.includes(p.id);
          return `<div class="tr-col ${win ? 'win' : ''}" style="--c:${p.color}">${win ? '<span class="crown">👑</span>' : ''}${face(p, 'lg')}<div class="nm">${esc(p.name)}</div><div class="bar" style="height:${n ? 3 + (n / max) * 10 : 0}rem">${n || ''}</div></div>`;
        }).join('')}</div>
        <div class="tr-chips">${v.board.slice(0, 8).map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${face(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}${r.gains[b.id] ? ` <span class="gain">+${r.gains[b.id]}</span>` : ''}${jkBadge(b.id, r.jokers)}</span>`).join('')}</div>`);
      break;
    }
    case 'write':
      setHTML(body, `${head}<div class="tr-center"><div class="tr-q">${esc(v.prompt)}</div><div class="tr-sub">Écris ta réponse la plus drôle sur ton téléphone : le wagon votera !</div>${whoRow(players, v.done)}</div>`);
      break;
    case 'vote':
      setHTML(body, `${head}<div class="tr-q small">${esc(v.prompt)}</div><div class="tr-sub">Vote pour la plus drôle sur ton téléphone (pas pour la tienne !)</div>
        <div class="tr-cards">${v.entries.map((e) => `<div class="tr-card"><div><span class="ltr">${LET[e.k]}</span>${esc(e.text)}</div></div>`).join('')}</div>${whoRow(players, v.voted)}`);
      break;
    case 'cres': {
      const c = v.cres;
      const sorted = [...c.entries].sort((a, b) => b.votes - a.votes);
      setHTML(body, `<div class="tr-q small">${esc(v.prompt)}</div>
        <div class="tr-cards">${sorted.map((e) => `<div class="tr-card ${c.winners.includes(e.id) ? 'win' : ''}"><div>« ${esc(e.text)} »</div><div class="by">${pm[e.id] ? face(pm[e.id], 'sm') : ''}<b>${esc(pm[e.id]?.name ?? '?')}</b> · ❤️ ${e.votes}${c.gains[e.id] ? ` <span class="gain">+${c.gains[e.id]}</span>` : ''}${c.winners.includes(e.id) ? ' 👑' : ''}</div></div>`).join('')}</div>
        <div class="tr-board">${boardHTML(v.board, pm, { max: 5 })}</div>`);
      break;
    }
    case 'ctrl':
    case 'ctrlres': {
      const c = v.c;
      const res = v.phase === 'ctrlres';
      const subj = pm[c.subject];
      const h2 = `<div class="tr-head"><span class="pill">🎫 Contrôle des billets ${c.i + 1} / ${c.n}</span><span class="h3">${subj ? `${esc(subj.name)} ne joue pas cette question` : ''}</span><span class="h1">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
      const picks = res ? v.picks : {};
      let choices;
      if (c.kind === 'who') {
        choices = `<div class="tr-cands">${c.ids.map((id, k) => `<div class="tr-cand ${res ? (k === v.correct ? 'right' : 'dim') : ''}">${pm[id] ? face(pm[id], 'xl') : ''}${esc(pm[id]?.name ?? '?')}${res ? `<span class="tr-chips">${Object.entries(picks).filter(([, i]) => i === k).map(([pid]) => (pm[pid] ? face(pm[pid], 'sm') : '')).join('')}</span>` : ''}</div>`).join('')}</div>`;
      } else {
        choices = opts(c.opts, res ? { right: v.correct, counts: c.opts.map((_, k) => Object.values(picks).filter((i) => i === k).length), whoBy: c.opts.map((_, k) => Object.entries(picks).filter(([, i]) => i === k).map(([pid]) => pid)) } : {});
      }
      const board = res ? `<div class="tr-board">${boardHTML(v.board, pm, { max: 5, fmt: (b) => `${b.score}${v.gains[b.id] ? ` <span class="gain">+${v.gains[b.id]}</span>` : ''}${jkBadge(b.id, v.jokers)}` })}</div>` : whoRow(players.filter((p) => p.id !== c.subject), v.answered ?? []);
      setHTML(body, `${h2}<div class="tr-q small">${esc(c.text)}</div>${choices}${board}`);
      break;
    }
    case 'pdraw':
      setHTML(body, `${head}<div class="tr-sub">Finale ! Sur ton téléphone, dessine sur le selfie de ton voisin : fais-en ce que la consigne demande !</div>
        <div class="tr-pairs">${v.pairs.filter((x) => pm[x.artist] && pm[x.victim]).map((x) => `<div class="tr-pair ${x.done ? 'ok' : ''}">${face(pm[x.artist], 'lg')}<span class="arr">✏️ ➜</span>${face(pm[x.victim], 'lg')}<div>${esc(pm[x.artist].name)} transforme ${esc(pm[x.victim].name)} en <b>${esc(x.prompt)}</b>${x.done ? ' ✅' : ''}</div></div>`).join('')}</div>`);
      break;
    case 'pvote':
      setHTML(body, `${head}<div class="tr-sub">Vote pour le portrait le plus réussi sur ton téléphone (pas pour le tien !)</div>
        <div class="tr-pics">${v.entries.map((e) => `<div class="tr-pic"><span class="ltr">${LET[e.k]}</span><img src="${e.img}" alt=""><span>${pm[e.victim] ? esc(pm[e.victim].name) : ''} en ${esc(e.prompt)}</span></div>`).join('')}</div>${whoRow(players, v.voted)}`);
      break;
    case 'pres': {
      const r = v.pres;
      const sorted = [...r.entries].sort((a, b) => b.votes - a.votes);
      setHTML(body, `<div class="tr-q small">📸 Les portraits du voyage</div>
        <div class="tr-pics">${sorted.map((e) => `<div class="tr-pic ${r.winners.includes(e.artist) ? 'win' : ''}"><img src="${e.img}" alt=""><span>${pm[e.victim] ? esc(pm[e.victim].name) : ''} en ${esc(e.prompt)}</span><span class="by">${pm[e.artist] ? face(pm[e.artist], 'sm') : ''}<b>${esc(pm[e.artist]?.name ?? '?')}</b> ❤️ ${e.votes}${r.gains[e.artist] ? ` <span class="gain">+${r.gains[e.artist]}</span>` : ''}${r.winners.includes(e.artist) ? ' 👑' : ''}</span></div>`).join('')}</div>
        <div class="tr-board">${boardHTML(v.board, pm, { max: 5 })}</div>`);
      break;
    }
    default:
  }
}

// ------------------------------------------------------------- outils manette
/** Réduit une photo (fichier) en carré de 128 px (JPEG) : léger à envoyer par le réseau local. */
async function selfieFrom(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const S = 128;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const m = Math.min(img.naturalWidth, img.naturalHeight);
    c.getContext('2d').drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, S, S);
    return c.toDataURL('image/jpeg', 0.6);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function jokerRow(jk) {
  if (!jk || (!jk.left && !jk.armed)) return '';
  return `<button class="btn ${jk.armed ? '' : 'ghost'}" id="trjk" style="--c:var(--yel)">🃏 Joker ×2 ${jk.armed ? 'activé !' : `(${jk.left} restant${jk.left > 1 ? 's' : ''})`}</button>`;
}

/** Dessin sur le selfie : canvas tactile, palette, annuler, envoi automatique avant la fin du temps. */
function startDrawing(v, ctx) {
  const SIZE = 224;
  const cv = $('#trc', root);
  if (!cv) return;
  const g = cv.getContext('2d');
  cv.width = SIZE;
  cv.height = SIZE;
  const strokes = [];
  let color = '#ff4d6d';
  let width = 8;
  let base = null;
  let sent = false;
  const paintBase = () => {
    g.fillStyle = v.victim?.color ?? '#444';
    g.fillRect(0, 0, SIZE, SIZE);
    if (base) g.drawImage(base, 0, 0, SIZE, SIZE);
    else {
      g.font = '120px system-ui, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(v.victim?.avatar ?? '🙂', SIZE / 2, SIZE / 2 + 8);
    }
  };
  const redraw = () => {
    paintBase();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const s of strokes) {
      g.strokeStyle = s.c;
      g.lineWidth = s.w;
      g.beginPath();
      s.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      if (s.p.length === 1) g.lineTo(s.p[0][0] + 0.1, s.p[0][1]);
      g.stroke();
    }
  };
  if (v.base) {
    base = new Image();
    base.onload = redraw;
    base.src = v.base;
  }
  redraw();
  const pos = (e) => {
    const r = cv.getBoundingClientRect();
    return [((e.clientX - r.left) * SIZE) / r.width, ((e.clientY - r.top) * SIZE) / r.height];
  };
  let cur = null;
  cv.onpointerdown = (e) => {
    e.preventDefault();
    try { cv.setPointerCapture(e.pointerId); } catch { /* ignoré */ }
    cur = { c: color, w: width, p: [pos(e)] };
    strokes.push(cur);
    redraw();
  };
  cv.onpointermove = (e) => {
    if (!cur) return;
    cur.p.push(pos(e));
    redraw();
  };
  cv.onpointerup = cv.onpointercancel = () => { cur = null; };
  $$('.trp-pal button[data-col]', root).forEach((b) => (b.onclick = () => {
    color = b.dataset.col;
    $$('.trp-pal button[data-col]', root).forEach((x) => x.classList.toggle('sel', x === b));
  }));
  $('#trw', root).onclick = () => { width = width === 8 ? 16 : 8; $('#trw', root).textContent = width === 8 ? '✏️ fin' : '🖌️ gros'; };
  $('#trundo', root).onclick = () => { strokes.pop(); redraw(); };
  const send = () => {
    if (sent) return;
    sent = true;
    ctx.send({ a: 'portrait', img: cv.toDataURL('image/jpeg', 0.6) });
  };
  $('#trdone', root).onclick = () => { ctx.vibrate(25); send(); };
  clearTimeout(drawTimer);
  drawTimer = setTimeout(send, Math.max(500, v.deadline - ctx.clock.now() - 1500));
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="tr" id="tr"><div class="tr-rail" id="trrail"></div><div class="tr-body" id="trbody"></div></div>';
      root = $('#tr', el);
      rail = $('#trrail', el);
      body = $('#trbody', el);
      railTotal = 0;
      faces = {};
      lastV = null;
    },
    update(v, ctx) {
      if (!root) return;
      lastV = v;
      lastCtx = ctx;
      tvRender(v, ctx);
    },
    event(e, d) {
      // fin de l'embarquement : les selfies sont mémorisés et remplacent les avatars dans les écrans suivants
      if (e === 'faces') {
        faces = { ...faces, ...(d ?? {}) };
        if (root && lastV && lastCtx) tvRender(lastV, lastCtx);
      }
    },
    unmount() {
      root = rail = body = null;
      railTotal = 0;
      faces = {};
      lastV = null;
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="trp" style="min-height:0"></div>';
      root = $('#trp', el);
      mySelfie = null;
    },
    update(v, ctx) {
      if (!root) return;
      const pm = ctx.pmap;
      const me = ctx.me.id;
      const timed = ['boarding', 'ask', 'guess', 'who', 'write', 'vote', 'ctrl', 'pdraw', 'pvote'].includes(v.phase);
      const head = `<div class="row" style="justify-content:space-between"><b>${v.phase === 'boarding' ? '🚂 Embarquement' : `🚂 Gare ${v.k + 1}/${v.total}`}</b><span class="h3">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
      const wait = (emoji, title, sub = '') => `<div class="res-card grow"><div style="font-size:4rem">${emoji}</div><div class="h2">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
      const choose = (list, mine, { attrs = 'data-i', pic = false } = {}) => (pic
        ? `<div class="trp-emo">${list.map((o, k) => `<button ${attrs}="${k}" style="background:${CHOICE_COLORS[k % 4]};${mine === k ? 'outline:.3rem solid #fff;' : mine !== null && mine !== undefined ? 'opacity:.45;' : ''}">${esc(o)}</button>`).join('')}</div>`
        : `<div class="col gap1 grow" style="min-height:0">${list
          .map((o, k) => `<button class="btn block" ${attrs}="${k}" style="--c:${CHOICE_COLORS[k % 4]};color:${k % 4 === 2 ? '#14143c' : '#fff'};flex:1;text-align:left;font-size:1.1rem;line-height:1.2;justify-content:flex-start;gap:.7rem;${mine === k ? 'outline:.3rem solid #fff;' : mine !== null && mine !== undefined ? 'opacity:.45;' : ''}"><span style="font-size:1.6rem">${SHAPES[k % 4]}</span><span>${esc(o)}</span></button>`)
          .join('')}</div>`);
      const bind = (attr, kind) => $$(`button[${attr}]`, root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: kind, i: Number(b.getAttribute(attr)) }); }));
      const bindJoker = () => { const b = $('#trjk', root); if (b) b.onclick = () => { ctx.vibrate(30); ctx.send({ a: 'joker' }); }; };
      const scoreLine = v.score !== undefined ? `<div class="sub">${v.score} pts</div>` : '';
      clearTimeout(drawTimer);

      switch (v.phase) {
        case 'boarding': {
          const cards = v.arch.map((c) => {
            const taken = c.by && c.by !== me;
            return `<button class="trp-card ${v.mine === c.id ? 'sel' : ''} ${taken ? 'off' : ''}" data-card="${c.id}" ${taken ? 'disabled' : ''} title="${esc(c.d)}" style="--c:${pm[c.by]?.color ?? '#ffd166'}"><span class="em">${c.e}</span><b>${esc(c.n)}</b>${taken ? `<small>Prise par ${esc(pm[c.by]?.name ?? '?')}</small>` : ''}</button>`;
          }).join('');
          const mine = v.arch.find((c) => c.id === v.mine);
          const selfie = `<div class="card row gap1" style="align-items:center;padding:.5rem .7rem">
            ${mySelfie ? `<img src="${mySelfie}" alt="" style="width:3.6rem;height:3.6rem;border-radius:50%;object-fit:cover;border:.2rem solid #fff;flex:none">` : `<div style="font-size:2.4rem;flex:none">${esc(pm[me]?.avatar ?? '🙂')}</div>`}
            <input type="file" id="trfile" accept="image/*" capture="user" hidden>
            <div class="col gap1 grow" style="min-width:0"><div class="sub">Ton visage pour le voyage</div>
            <div class="row gap1" style="flex-wrap:wrap"><button class="btn sm" id="trcam" style="--c:var(--blue)">📸 ${mySelfie ? 'Reprendre' : 'Selfie'}</button><button class="btn sm ghost" id="trskip">${v.skipped ? '✅ ' : ''}Mon avatar</button></div></div></div>`;
          const changed = setHTML(root, `${head}${selfie}<div class="h3 tc" style="font-size:1.05rem">Choisis ta carte de personnalité</div><div class="trp-cards">${cards}</div><div class="sub tc" style="min-height:2.4rem">${mine ? `${mine.e} <b>${esc(mine.n)}</b> — ${esc(mine.d)}` : 'Touche une carte pour la choisir'}</div>${v.ready ? '<div class="sub tc">✅ Billet composté ! On attend les retardataires<span class="dots"></span></div>' : ''}`);
          if (changed) {
            $$('button[data-card]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'card', c: b.dataset.card }); }));
            $('#trcam', root).onclick = () => $('#trfile', root).click();
            $('#trfile', root).onchange = async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              try {
                mySelfie = await selfieFrom(f);
                ctx.send({ a: 'selfie', img: mySelfie });
              } catch { /* photo illisible : on garde l'avatar */ }
            };
            $('#trskip', root).onclick = () => { mySelfie = null; ctx.send({ a: 'skip' }); };
          }
          break;
        }
        case 'travel':
          setHTML(root, `${head}${wait('🚉', esc(v.route[v.k]), esc(v.announce))}`);
          break;
        case 'ask': {
          const t = pm[v.target];
          setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">${v.wagon[0]} ${esc(v.wagon[1])} · question sur TOI</span><br>${esc(v.q)}</div>${choose(v.o, v.mine, { pic: v.pic })}${v.mine !== null ? `<div class="sub tc">✅ Réponse validée par le contrôleur — on attend les voyageurs lents<span class="dots"></span></div>` : `<div class="sub tc">Réponds en toute sincérité… ou presque. 😏${t ? ` (${esc(t.name)} sera sous les projecteurs !)` : ''}</div>`}`);
          if (v.mine === null) bind('data-i', 'ans');
          break;
        }
        case 'guess': {
          const t = pm[v.target];
          if (v.isTarget) {
            setHTML(root, `${head}${wait('🔦', 'Tu es sous les projecteurs !', `Les autres devinent ta réponse…<br>Tu as répondu : ${quote(v.o[v.tAns] ?? '?')}`)}`);
          } else {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">🔦 Que va répondre ${esc(t?.name ?? '?')} ?</span><br>${esc(v.q)}</div>${jokerRow(v.jk)}${choose(v.o, v.mine, { pic: v.pic })}${v.mine !== null ? `<div class="sub tc">✅ Pronostic composté : le contrôleur hoche la tête<span class="dots"></span></div>` : ''}`);
            if (v.mine === null) bind('data-i', 'guess');
            bindJoker();
          }
          break;
        }
        case 'reveal': {
          const t = pm[v.target];
          const isT = v.target === me;
          const emoji = isT ? '🔦' : v.right ? '🎯' : '😅';
          const title = isT ? (v.gain ? 'On te connaît bien !' : 'Mystère total !') : v.right ? 'Bien vu !' : 'Raté…';
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${emoji}</div><div class="h2">${title}</div>
            <div class="sub">${esc(t?.name ?? '?')} a répondu ${quote(v.o[v.tAns] ?? '?')}</div>${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}
            ${v.lines.map((l) => `<div class="sub">🎙️ ${esc(l)}</div>`).join('')}${scoreLine}</div>`);
          break;
        }
        case 'who': {
          if (v.mine) {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">Qui est le plus susceptible de…</span><br>${esc(v.text)} ?</div>${jokerRow(v.jk)}<div class="res-card grow"><div style="font-size:4rem">🗳️</div><div class="h2">Tu as voté pour</div>${pm[v.mine] ? avatarHTML(pm[v.mine], 'xl') : ''}<div class="h2">${esc(pm[v.mine]?.name ?? '')}</div></div>`);
          } else {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">Qui est le plus susceptible de…</span><br>${esc(v.text)} ?</div>${jokerRow(v.jk)}<div class="sub tc">Plus vous êtes nombreux à choisir pareil, plus vous marquez !</div><div class="pickgrid">${v.cands.map((id) => `<button class="pickbtn" data-id="${id}" style="--c:${pm[id]?.color ?? '#888'}">${pm[id] ? avatarHTML(pm[id], 'lg') : ''}<b>${esc(pm[id]?.name ?? '?')}${id === me ? ' (moi)' : ''}</b></button>`).join('')}</div>`);
            $$('.pickbtn', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: 'who', id: b.dataset.id }); }));
          }
          bindJoker();
          break;
        }
        case 'whores': {
          const won = v.winners.includes(me);
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${won ? '👑' : v.gain ? '🤝' : '🤷'}</div>
            <div class="h2">${won ? 'C’est toi, le plus susceptible !' : v.winners.length ? `${v.winners.map((id) => esc(pm[id]?.name ?? '?')).join(' & ')} remporte${v.winners.length > 1 ? 'nt' : ''} le titre` : 'Aucun consensus'}</div>
            <div class="sub">${v.votes} vote${v.votes > 1 ? 's' : ''} pour toi${v.mine ? ` · ${v.same} autre${v.same > 1 ? 's' : ''} ${v.same > 1 ? 'ont' : 'a'} voté comme toi` : ''}</div>${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}${scoreLine}</div>`);
          break;
        }
        case 'write': {
          if (v.mine !== null) {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(v.prompt)}</div>${wait('✅', 'Confession déposée au wagon-bar !', 'On attend les autres bavards<span class="dots"></span>')}`);
            break;
          }
          const changed = setHTML(root, `${head}<div class="card tc h3" style="line-height:1.25">${esc(v.prompt)}</div>
            <textarea class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="trt" maxlength="90" rows="3" placeholder="Ta réponse la plus drôle…"></textarea>
            <button class="btn block xl" id="trok" style="--c:var(--pink)">Envoyer 😂</button>`);
          if (changed) {
            const send = () => { const x = $('#trt', root).value.trim(); if (x.length >= 2) { ctx.vibrate(20); ctx.send({ a: 'text', text: x }); } };
            $('#trok', root).onclick = send;
            $('#trt', root).onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
          }
          break;
        }
        case 'vote': {
          const list = v.entries
            .map((e) => `<button class="btn block" data-k="${e.k}" ${e.own ? 'disabled' : ''} style="--c:${e.own ? '#555' : CHOICE_COLORS[e.k % 4]};color:${!e.own && e.k % 4 === 2 ? '#14143c' : '#fff'};flex:1;text-align:left;font-size:1.1rem;line-height:1.2;${v.mine === e.k ? 'outline:.3rem solid #fff;' : v.mine !== null ? 'opacity:.45;' : ''}">${LET[e.k]} — ${esc(e.text)}${e.own ? ' <small>(la tienne)</small>' : ''}</button>`)
            .join('');
          setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(v.prompt)}</div><div class="sub tc">${v.mine !== null ? '✅ Vote composté, merci voyageur' : 'Laquelle est la plus drôle ?'}</div><div class="col gap1 grow" style="min-height:0">${list}</div>`);
          if (v.mine === null) $$('button[data-k]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: 'vote', k: Number(b.dataset.k) }); }));
          break;
        }
        case 'cres': {
          const mine = v.entries.find((e) => e.id === me);
          const won = v.winners.includes(me);
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${won ? '👑' : '😄'}</div>
            <div class="h2">${won ? 'Tu as fait rire le wagon !' : v.winners.length ? `${v.winners.map((id) => esc(pm[id]?.name ?? '?')).join(' & ')} remporte${v.winners.length > 1 ? 'nt' : ''} la manche` : 'Aucun vote cette fois'}</div>
            ${mine ? `<div class="sub">Ta réponse : ${mine.votes} vote${mine.votes > 1 ? 's' : ''}</div>` : ''}${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}${scoreLine}</div>`);
          break;
        }
        case 'ctrl': {
          const c = v.c;
          if (v.excluded) {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(c.text)}</div>${wait('🤐', 'Cette question parle de toi', 'Tu laisses les autres chercher !')}`);
            break;
          }
          let list;
          if (c.kind === 'who') {
            list = `<div class="pickgrid grow" style="align-content:start">${c.ids.map((id, k) => `<button class="pickbtn ${v.mine === k ? 'sel' : v.mine !== null ? 'off' : ''}" data-c="${k}" style="--c:${pm[id]?.color ?? '#888'}">${pm[id] ? avatarHTML(pm[id], 'lg') : ''}<b>${esc(pm[id]?.name ?? '?')}</b></button>`).join('')}</div>`;
          } else list = choose(c.opts, v.mine, { attrs: 'data-c' });
          setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(c.text)}</div>${jokerRow(v.jk)}${list}${v.mine !== null ? '<div class="sub tc">✅ Réponse validée par le contrôleur<span class="dots"></span></div>' : ''}`);
          if (v.mine === null) bind('data-c', 'ctrl');
          bindJoker();
          break;
        }
        case 'ctrlres': {
          const ok = v.mine === v.correct;
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${v.excluded ? '🤐' : ok ? '🎯' : '😅'}</div><div class="h2">${v.excluded ? 'C’était à propos de toi !' : ok ? 'Bonne mémoire !' : 'Raté…'}</div>${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}${scoreLine}</div>`);
          break;
        }
        case 'pdraw': {
          if (!v.mine) {
            setHTML(root, `${head}${wait('🎨', 'Les artistes dessinent…', 'Regarde la TV !')}`);
            break;
          }
          if (v.done) {
            setHTML(root, `${head}${wait('✅', 'Chef-d’œuvre livré au wagon !', 'On attend les autres artistes<span class="dots"></span>')}`);
            break;
          }
          const COLORS = ['#ff4d6d', '#ffd166', '#4cc9f0', '#2ec4b6', '#ffffff', '#111111'];
          const changed = setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">Transforme ${esc(v.victim?.name ?? '?')} en…</span><br>${esc(v.prompt ?? '')}</div>
            <canvas id="trc" class="trp-canvas"></canvas>
            <div class="trp-pal">${COLORS.map((c, i) => `<button data-col="${c}" class="${i === 0 ? 'sel' : ''}" style="background:${c}"></button>`).join('')}<button class="btn sm" id="trw" style="width:auto;border-radius:.8rem;height:2.4rem;padding:0 .7rem">✏️ fin</button><button class="btn sm ghost" id="trundo" style="width:auto;border-radius:.8rem;height:2.4rem;padding:0 .7rem">↩︎</button></div>
            <button class="btn block xl" id="trdone" style="--c:var(--teal)">Terminé ✅</button>`);
          if (changed) startDrawing(v, ctx);
          break;
        }
        case 'pvote': {
          const list = v.entries.map((e) => `<button data-k="${e.k}" ${e.own ? 'disabled' : ''} class="${v.mine === e.k ? 'sel' : ''}"><img src="${e.img}" alt="">${LET[e.k]} — ${esc(e.prompt)}${e.own ? ' (le tien)' : ''}</button>`).join('');
          setHTML(root, `${head}<div class="sub tc">${v.mine !== null ? '✅ Vote composté, merci voyageur' : 'Quel portrait est le plus réussi ?'}</div><div class="trp-pics">${list}</div>`);
          if (v.mine === null) $$('button[data-k]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: 'pvote', k: Number(b.dataset.k) }); }));
          break;
        }
        case 'pres': {
          const won = v.pres.winners.includes(me);
          const mine = v.pres.entries.find((e) => e.artist === me);
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${won ? '👑' : '🎨'}</div><div class="h2">${won ? 'Meilleur portrait !' : v.pres.winners.length ? `${v.pres.winners.map((id) => esc(pm[id]?.name ?? '?')).join(' & ')} gagne${v.pres.winners.length > 1 ? 'nt' : ''} la finale` : 'Pas de vainqueur'}</div>
            ${mine ? `<div class="sub">Ton portrait : ${mine.votes} vote${mine.votes > 1 ? 's' : ''}</div>` : ''}${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}${scoreLine}</div>`);
          break;
        }
        default:
      }
    },
    unmount() {
      clearTimeout(drawTimer);
      root = null;
    },
  },
};
