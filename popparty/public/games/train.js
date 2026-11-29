import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, boardHTML, injectCSS, SHAPES, CHOICE_COLORS } from '/js/common.js';

// Le Train des Révélations — écran TV : rail des gares animé, question, devinette, confession, contrôle des billets.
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
.tr-q.small{font-size:2.2rem}
.tr-sub{text-align:center;font-size:1.35rem;opacity:.85;font-weight:700}
.tr-opts{display:grid;grid-template-columns:1fr 1fr;gap:.9rem}
.tr-opt{--c:#fff;display:flex;align-items:center;gap:.9rem;padding:1rem 1.3rem;border-radius:1.1rem;background:color-mix(in srgb,var(--c) 68%,#10102c);font-size:1.9rem;font-weight:900;position:relative;box-shadow:0 .35rem 0 color-mix(in srgb,var(--c) 40%,#000);transition:opacity .3s,transform .3s}
.tr-opt .sh{font-size:2rem;width:2.4rem;text-align:center;flex:none}
.tr-opt .tx{flex:1;line-height:1.1}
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
.tr-bubble{background:#0008;border-radius:1.2rem;padding:.7rem 1.4rem;font-size:1.5rem;font-weight:800;text-align:center;line-height:1.3}
.tr-chips{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center}
.tr-chips .gain{color:var(--grn);font-weight:900}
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
@keyframes trpop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
`);

const ICON = { quiz: '🚉', confess: '🍹', ctrl: '🏁' };
const KIND_TXT = {
  quiz: '🎯 Gare « question » : réponds sur toi, puis devine les autres !',
  confess: '🍹 Wagon-bar : une confession drôle à écrire !',
  ctrl: '🏁 Terminus : le contrôleur vérifie ta mémoire !',
};
/** Réponse entre guillemets, sans doubler ceux qu'elle contient déjà. */
const quote = (s) => esc(String(s).trimStart().startsWith('«') ? String(s) : `« ${s} »`);
const pct = (i, total) => 4 + (i / Math.max(1, total - 1)) * 92;

let root;
let rail;
let body;
let railTotal = 0;

function ensureRail(v) {
  if (railTotal !== v.total) {
    railTotal = v.total;
    rail.innerHTML = `<div class="tr-track"></div><div class="tr-prog"></div>${v.kinds
      .map((k, i) => `<div class="tr-node" style="left:${pct(i, v.total)}%">${ICON[k]}</div>`)
      .join('')}<div class="tr-train"><span>🚂</span></div>`;
  }
  const nodes = $$('.tr-node', rail);
  nodes.forEach((n, i) => {
    n.classList.toggle('done', i < v.k);
    n.classList.toggle('now', i === v.k);
  });
  const x = pct(v.k, v.total);
  $('.tr-train', rail).style.left = `${x}%`;
  $('.tr-prog', rail).style.width = `${x}%`;
}

function who(list, pm, on, size = 'lg') {
  return `<div class="tr-who">${list.filter((p) => p.connected).map((p) => `<span class="tr-av ${on.includes(p.id) ? 'on' : ''}">${avatarHTML(p, size)}</span>`).join('')}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="tr" id="tr"><div class="tr-rail" id="trrail"></div><div class="tr-body" id="trbody"></div></div>';
      root = $('#tr', el);
      rail = $('#trrail', el);
      body = $('#trbody', el);
      railTotal = 0;
    },
    update(v, ctx) {
      if (!root) return;
      const pm = ctx.pmap;
      ensureRail(v);
      const timed = ['ask', 'guess', 'write', 'vote', 'ctrl'].includes(v.phase);
      const wag = v.wagon ? `${v.wagon[0]} ${v.wagon[1]}` : `${ICON[v.kinds[v.k]]} ${v.kinds[v.k] === 'ctrl' ? 'Terminus' : 'En route'}`;
      const head = `<div class="tr-head"><span class="pill">${esc(wag)}</span><span class="h3">Gare ${v.k + 1} / ${v.total} — ${esc(v.route[v.k])}</span><span class="h1">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
      const players = ctx.players;
      const opts = (list, { right = -1, counts = null, whoBy = null } = {}) => `<div class="tr-opts">${list
        .map((o, k) => `<div class="tr-opt ${right >= 0 ? (k === right ? 'right' : 'dim') : ''}" style="--c:${CHOICE_COLORS[k]}"><span class="sh">${SHAPES[k]}</span><span class="tx">${esc(o)}</span>${
          whoBy ? `<span class="who">${whoBy[k].map((id) => (pm[id] ? avatarHTML(pm[id], 'sm') : '')).join('')}</span><span class="ct">${counts[k]}</span>` : ''
        }</div>`)
        .join('')}</div>`;

      switch (v.phase) {
        case 'travel':
          setHTML(body, `<div class="tr-center"><div class="tr-sign">🚉 ${esc(v.route[v.k])}</div><div class="tr-ann">« ${esc(v.announce)} »</div><div class="tr-kind">${KIND_TXT[v.kind]}</div></div>`);
          break;
        case 'ask':
          setHTML(body, `${head}<div class="tr-q">${esc(v.q)}</div><div class="tr-sub">Question sur TOI : réponds en secret sur ton téléphone !</div>${opts(v.o)}${who(players, pm, v.answered)}`);
          break;
        case 'guess': {
          const t = pm[v.target];
          setHTML(body, `${head}<div class="tr-spot"><div class="beam">🔦 ${t ? avatarHTML(t, 'xl') : ''}</div><div>Que va répondre ${esc(t?.name ?? '?')} ?</div></div><div class="tr-q small">« ${esc(v.q)} »</div>${opts(v.o)}${who(players.filter((p) => v.guessers.includes(p.id)), pm, v.answered)}`);
          break;
        }
        case 'reveal': {
          const t = pm[v.target];
          const r = v.res;
          const gain = (id) => (r.gains[id] ? ` <span class="gain">+${r.gains[id]}</span>` : '');
          const guessers = players.filter((p) => v.guessers?.includes(p.id));
          setHTML(body, `${head}<div class="tr-spot"><div>${t ? avatarHTML(t, 'xl') : ''}</div><div>${esc(t?.name ?? '?')} a répondu ${quote(v.o[r.tAns])}${gain(v.target)}</div></div>
            ${opts(v.o, { right: r.tAns, counts: r.counts, whoBy: r.who })}
            <div class="tr-chips">${guessers.map((p) => `<span class="chip" style="--c:${p.color}">${r.right.includes(p.id) ? '✅' : '❌'} ${avatarHTML(p, 'sm')}<b>${esc(p.name)}</b>${gain(p.id)}</span>`).join('')}</div>
            ${r.lines.map((l) => `<div class="tr-bubble">🎙️ ${esc(l)}</div>`).join('')}
            <div class="tr-board">${boardHTML(v.board, pm, { max: 5, fmt: (b) => `${b.score}` })}</div>`);
          break;
        }
        case 'write':
          setHTML(body, `${head}<div class="tr-center"><div class="tr-q">${esc(v.prompt)}</div><div class="tr-sub">Écris ta réponse la plus drôle sur ton téléphone : le wagon votera !</div>${who(players, pm, v.done)}</div>`);
          break;
        case 'vote':
          setHTML(body, `${head}<div class="tr-q small">${esc(v.prompt)}</div><div class="tr-sub">Vote pour la plus drôle sur ton téléphone (pas pour la tienne !)</div>
            <div class="tr-cards">${v.entries.map((e) => `<div class="tr-card"><div><span class="ltr">${'ABCDEFGH'[e.k]}</span>${esc(e.text)}</div></div>`).join('')}</div>${who(players, pm, v.voted)}`);
          break;
        case 'cres': {
          const c = v.cres;
          const sorted = [...c.entries].sort((a, b) => b.votes - a.votes);
          setHTML(body, `<div class="tr-q small">${esc(v.prompt)}</div>
            <div class="tr-cards">${sorted.map((e) => `<div class="tr-card ${c.winners.includes(e.id) ? 'win' : ''}"><div>« ${esc(e.text)} »</div><div class="by">${pm[e.id] ? avatarHTML(pm[e.id], 'sm') : ''}<b>${esc(pm[e.id]?.name ?? '?')}</b> · ❤️ ${e.votes}${c.gains[e.id] ? ` <span class="gain" style="color:var(--grn)">+${c.gains[e.id]}</span>` : ''}${c.winners.includes(e.id) ? ' 👑' : ''}</div></div>`).join('')}</div>
            <div class="tr-board">${boardHTML(v.board, pm, { max: 5 })}</div>`);
          break;
        }
        case 'ctrl':
        case 'ctrlres': {
          const c = v.c;
          const res = v.phase === 'ctrlres';
          const subj = pm[c.subject];
          const h2 = `<div class="tr-head"><span class="pill">🏁 Contrôle des billets ${c.i + 1} / ${c.n}</span><span class="h3">${subj ? `${esc(subj.name)} ne joue pas cette question` : ''}</span><span class="h1">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
          const picks = res ? v.picks : {};
          let choices;
          if (c.kind === 'who') {
            choices = `<div class="tr-cands">${c.ids.map((id, k) => `<div class="tr-cand ${res ? (k === v.correct ? 'right' : 'dim') : ''}">${pm[id] ? avatarHTML(pm[id], 'xl') : ''}${esc(pm[id]?.name ?? '?')}${res ? `<span class="tr-chips">${Object.entries(picks).filter(([, i]) => i === k).map(([pid]) => (pm[pid] ? avatarHTML(pm[pid], 'sm') : '')).join('')}</span>` : ''}</div>`).join('')}</div>`;
          } else {
            choices = opts(c.opts, res ? { right: v.correct, counts: c.opts.map((_, k) => Object.values(picks).filter((i) => i === k).length), whoBy: c.opts.map((_, k) => Object.entries(picks).filter(([, i]) => i === k).map(([pid]) => pid)) } : {});
          }
          const board = res ? `<div class="tr-board">${boardHTML(v.board, pm, { max: 5, fmt: (b) => `${b.score}${v.gains[b.id] ? ` <span class="gain" style="color:var(--grn)">+${v.gains[b.id]}</span>` : ''}` })}</div>` : who(players.filter((p) => p.id !== c.subject), pm, v.answered ?? []);
          setHTML(body, `${h2}<div class="tr-q small">${esc(c.text)}</div>${choices}${board}`);
          break;
        }
        default:
      }
    },
    unmount() {
      root = rail = body = null;
      railTotal = 0;
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="trp" style="min-height:0"></div>';
      root = $('#trp', el);
    },
    update(v, ctx) {
      if (!root) return;
      const pm = ctx.pmap;
      const me = ctx.me.id;
      const timed = ['ask', 'guess', 'write', 'vote', 'ctrl'].includes(v.phase);
      const head = `<div class="row" style="justify-content:space-between"><b>🚂 Gare ${v.k + 1}/${v.total}</b><span class="h3">${timed ? cdHTML(v.deadline) : ''}</span></div>${timed ? barHTML(v.t0, v.deadline) : ''}`;
      const wait = (emoji, title, sub = '') => `<div class="res-card grow"><div style="font-size:4rem">${emoji}</div><div class="h2">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`;
      const choose = (list, mine, attrs = 'data-i') => `<div class="col gap1 grow" style="min-height:0">${list
        .map((o, k) => `<button class="btn block" ${attrs}="${k}" style="--c:${CHOICE_COLORS[k % 4]};color:${k % 4 === 2 ? '#14143c' : '#fff'};flex:1;text-align:left;font-size:1.1rem;line-height:1.2;justify-content:flex-start;gap:.7rem;${mine === k ? 'outline:.3rem solid #fff;' : mine !== null && mine !== undefined ? 'opacity:.45;' : ''}"><span style="font-size:1.6rem">${SHAPES[k % 4]}</span><span>${esc(o)}</span></button>`)
        .join('')}</div>`;
      const bind = (attr, kind) => $$(`button[${attr}]`, root).forEach((b) => (b.onclick = () => { ctx.vibrate(25); ctx.send({ a: kind, i: Number(b.getAttribute(attr)) }); }));
      const scoreLine = v.score !== undefined ? `<div class="sub">${v.score} pts</div>` : '';

      switch (v.phase) {
        case 'travel':
          setHTML(root, `${head}${wait('🚉', esc(v.route[v.k]), esc(v.announce))}`);
          break;
        case 'ask': {
          const t = pm[v.target];
          setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">${v.wagon[0]} ${esc(v.wagon[1])} · question sur TOI</span><br>${esc(v.q)}</div>${choose(v.o, v.mine)}${v.mine !== null ? `<div class="sub tc">✅ Réponse enregistrée — on attend les autres<span class="dots"></span></div>` : `<div class="sub tc">Réponds en toute sincérité… ou presque. 😏${t ? ` (${esc(t.name)} sera sous les projecteurs !)` : ''}</div>`}`);
          if (v.mine === null) bind('data-i', 'ans');
          break;
        }
        case 'guess': {
          const t = pm[v.target];
          if (v.isTarget) {
            setHTML(root, `${head}${wait('🔦', 'Tu es sous les projecteurs !', `Les autres devinent ta réponse…<br>Tu as répondu : ${quote(v.o[v.tAns] ?? '?')}`)}`);
          } else {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800"><span class="sub">🔦 Que va répondre ${esc(t?.name ?? '?')} ?</span><br>${esc(v.q)}</div>${choose(v.o, v.mine)}${v.mine !== null ? `<div class="sub tc">✅ Pronostic enregistré<span class="dots"></span></div>` : ''}`);
            if (v.mine === null) bind('data-i', 'guess');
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
        case 'write': {
          if (v.mine !== null) {
            setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(v.prompt)}</div>${wait('✅', 'Confession envoyée !', 'On attend les autres<span class="dots"></span>')}`);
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
            .map((e) => `<button class="btn block" data-k="${e.k}" ${e.own ? 'disabled' : ''} style="--c:${e.own ? '#555' : CHOICE_COLORS[e.k % 4]};color:${!e.own && e.k % 4 === 2 ? '#14143c' : '#fff'};flex:1;text-align:left;font-size:1.1rem;line-height:1.2;${v.mine === e.k ? 'outline:.3rem solid #fff;' : v.mine !== null ? 'opacity:.45;' : ''}">${'ABCDEFGH'[e.k]} — ${esc(e.text)}${e.own ? ' <small>(la tienne)</small>' : ''}</button>`)
            .join('');
          setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(v.prompt)}</div><div class="sub tc">${v.mine !== null ? '✅ Vote enregistré' : 'Laquelle est la plus drôle ?'}</div><div class="col gap1 grow" style="min-height:0">${list}</div>`);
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
          } else list = choose(c.opts, v.mine, 'data-c');
          setHTML(root, `${head}<div class="card tc" style="font-weight:800">${esc(c.text)}</div>${list}${v.mine !== null ? '<div class="sub tc">✅ Réponse enregistrée<span class="dots"></span></div>' : ''}`);
          if (v.mine === null) bind('data-c', 'ctrl');
          break;
        }
        case 'ctrlres': {
          const ok = v.mine === v.correct;
          setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4.4rem">${v.excluded ? '🤐' : ok ? '🎯' : '😅'}</div><div class="h2">${v.excluded ? 'C’était à propos de toi !' : ok ? 'Bonne mémoire !' : 'Raté…'}</div>${v.gain ? `<div class="h1" style="color:var(--grn)">+${v.gain}</div>` : ''}${scoreLine}</div>`);
          break;
        }
        default:
      }
    },
    unmount() {
      root = null;
    },
  },
};
