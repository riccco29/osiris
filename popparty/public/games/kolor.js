import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const BG = { r: '#e63946', b: '#2a7de1', g: '#1fae6b', y: '#ffc933', w: '#1b1b2f' };
const SYM = { skip: '⛔', rev: '🔄', '+2': '+2', '+4': '+4', wild: '🌈' };
const COLORS = ['r', 'b', 'g', 'y'];
const CNAME = { r: 'rouge', b: 'bleu', g: 'vert', y: 'jaune' };

injectCSS('kolor', `
.kc{--w:4.6rem;position:relative;width:var(--w);height:calc(var(--w)*1.5);border-radius:calc(var(--w)*.14);background:var(--cc);border:calc(var(--w)*.06) solid #fff;box-shadow:0 .3rem .8rem #0008;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:900;flex:none;overflow:hidden;text-shadow:0 2px 0 #0004;user-select:none}
.kc::before{content:'';position:absolute;width:150%;height:62%;background:#ffffff26;border-radius:50%;transform:rotate(-35deg)}
.kc b{position:relative;font-size:calc(var(--w)*.55);line-height:1}
.kc i{position:absolute;font-style:normal;font-size:calc(var(--w)*.2);font-weight:900}
.kc i.tl{top:.15rem;left:.25rem}.kc i.br{bottom:.15rem;right:.25rem;transform:rotate(180deg)}
.kc.w{background:conic-gradient(#e63946 0 25%,#2a7de1 0 50%,#1fae6b 0 75%,#ffc933 0)}
.kc.back{background:linear-gradient(135deg,#1b1b2f,#3b2a6b);--cc:#222}
.kc.back::after{content:'KOLOR';position:absolute;transform:rotate(-30deg);font-size:calc(var(--w)*.2);color:var(--pink);font-weight:900}
.kc.xl{--w:11rem}.kc.sm{--w:3.2rem}
.kg{height:100%;display:grid;grid-template-columns:1fr 25rem;gap:1.4rem}
.kg .table{position:relative;display:flex;align-items:center;justify-content:center;gap:3rem;border-radius:2rem;background:radial-gradient(ellipse at center,#1f6b4a,#0f3d2b 70%);box-shadow:inset 0 0 6rem #0008}
.kg .colorring{position:absolute;inset:-1.1rem;border-radius:2.4rem;box-shadow:0 0 5rem var(--cc),0 0 0 .6rem var(--cc);opacity:.95}
.kg .dir{position:absolute;top:1.2rem;font-size:3rem;animation:kspin 6s linear infinite}
@keyframes kspin{to{transform:rotate(360deg)}}
.kg .opps{position:absolute;left:0;right:0;bottom:1.2rem;display:flex;gap:1rem;justify-content:center;flex-wrap:wrap}
.kg .op{display:flex;align-items:center;gap:.5rem;background:#0008;border-radius:99px;padding:.25rem 1rem .25rem .3rem;font-weight:900;font-size:1.2rem;border:3px solid transparent}
.kg .op.turn{border-color:var(--yel);background:#ffd16633;transform:scale(1.1)}
.kg .op.call{border-color:var(--pink);animation:pulse .5s infinite}
.kg .banner{position:absolute;top:1rem;left:50%;transform:translateX(-50%);background:#000c;border:.2rem solid var(--yel);border-radius:1rem;padding:.4rem 1.4rem;font-weight:900;font-size:1.5rem;text-align:center;z-index:3;max-width:90%}
.kg .side{display:flex;flex-direction:column;gap:.5rem;min-height:0}
.kg .sc{display:flex;align-items:center;gap:.5rem;background:rgba(255,255,255,.08);border-radius:.9rem;padding:.3rem .8rem .3rem .3rem;font-weight:900;border-left:.4rem solid var(--c)}
.kg .sc .pt{margin-left:auto;color:var(--yel)}
.kg .lg{background:rgba(255,255,255,.08);border-radius:.8rem;padding:.35rem .8rem;font-weight:700;font-size:1rem;animation:slidein .3s}
.kg .roundres{background:#000c;border-radius:1.4rem;padding:1rem 1.6rem;text-align:center;font-weight:900}
/* téléphone : éventail de cartes */
.kph{flex:1;min-height:0;display:flex;flex-direction:column;gap:.45rem;position:relative}
.kph .mid{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:1.6rem;position:relative}
.kph .mid .ring{position:absolute;width:9.6rem;height:13rem;border-radius:1.4rem;box-shadow:0 0 2.6rem var(--cc),0 0 0 .35rem var(--cc);opacity:.8}
.kc.big{--w:7.6rem}
.kph .fan{position:relative;flex:none;height:17.5rem;overflow:hidden;touch-action:none;margin:0 -.4rem}
.kph .fan .kc{--w:5.8rem;position:absolute;left:50%;bottom:.3rem;transform-origin:50% 150%;transition:transform .18s cubic-bezier(.3,.8,.3,1),filter .15s;padding:0;border-color:#fff;cursor:pointer}
.kph .fan .kc.dim{filter:brightness(.42) saturate(.55)}
.kph .fan .kc.ok{box-shadow:0 0 .9rem #fff9,0 .3rem .8rem #0008}
.kph .fan .kc.sel{z-index:200!important;box-shadow:0 0 1.6rem #fff,0 0 0 .22rem #ffd166,0 .6rem 1.2rem #000a;filter:none}
.kph .acts{display:flex;gap:.5rem;align-items:stretch}
.kph .acts .btn{flex:1;min-width:0}
.kph .acts .nav{flex:none;width:3.4rem;padding:0;font-size:1.4rem}
.kph .top{display:flex;align-items:center;justify-content:space-between;gap:.5rem}
.kph .pick{position:absolute;inset:0;background:#0a0a1ff2;z-index:300;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2rem;padding:1rem;text-align:center;border-radius:1rem}
.kph .pick .cols{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;width:100%}
.kph .pick .cols button{height:6.5rem;border-radius:1.3rem;border:4px solid #fff;font-size:1.2rem;font-weight:900;color:#fff;text-shadow:0 2px 0 #0006}
.kph .kfloat{position:absolute;z-index:250}
.kph .kfloat .btn{width:auto;min-width:7.5rem;padding:.75rem 1.2rem;font-size:1.25rem;box-shadow:0 .4rem 1.4rem #000c,0 0 0 .2rem #fff6}
.kph .chal{background:#2a2145;border:.2rem solid var(--yel);border-radius:1.2rem;padding:.8rem;text-align:center}
.kph .chal .sub{margin:.3rem 0 .6rem}
`);

function card(c, cls = '', extra = '') {
  const sym = SYM[c.v] ?? c.v;
  return `<div class="kc ${c.c === 'w' ? 'w' : ''} ${cls}" style="--cc:${BG[c.c]}" ${extra}><i class="tl">${sym}</i><b>${sym}</b><i class="br">${sym}</i></div>`;
}


/**
 * Les boutons KOLOR ! et Contre ! apparaissent à un endroit AU HASARD de l'écran (différent à chaque appel) : il faut
 * les chercher des yeux, c'est ce qui rend le jeu plus dur. La position est tirée une fois par appel (stable tant que
 * l'appel dure), et translate(-x%, -y%) garantit que le bouton reste entièrement dans l'écran.
 */
const floatPos = new Map();
function floatBtn(id, label, color, key) {
  if (!floatPos.has(key)) {
    if (floatPos.size > 40) floatPos.clear();
    floatPos.set(key, { x: Math.round(Math.random() * 100), y: Math.round(Math.random() * 100) });
  }
  const { x, y } = floatPos.get(key);
  return `<div class="kfloat" data-x="${x}" data-y="${y}" style="left:${x}%;top:${y}%;transform:translate(-${x}%,-${y}%)"><button class="btn pulse" id="${id}" style="--c:${color}">${label}</button></div>`;
}

let root;
let pendingWild = -1;
let sel = -1;
let lastView = null;
let ctxRef = null;

/** Place les cartes en éventail (bouquet) : rotation autour d'un pivot sous l'écran. */
function layoutFan(v) {
  const cards = $$('.fan .kc', root);
  const n = cards.length;
  const spread = Math.min(74, 8.5 * n + 8); // degrés d'ouverture totale
  cards.forEach((el, i) => {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5;
    const ang = t * spread;
    const selected = i === sel;
    el.style.zIndex = String(i + 1);
    // la carte sélectionnée monte à la verticale (translateY avant rotate) pour rester dans l'écran
    el.style.transform = `translateX(-50%) translateY(${selected ? -4.6 : v.ok?.[i] ? -0.9 : 0}rem) rotate(${selected ? ang * 0.55 : ang}deg) scale(${selected ? 1.2 : 1})`;
    el.classList.toggle('sel', selected);
  });
}

function pickAt(clientX, clientY) {
  const fan = $('.fan', root);
  if (!fan || !lastView) return;
  const r = fan.getBoundingClientRect();
  const n = lastView.hand.length;
  // on prend d'abord la carte réellement touchée ; sinon la plus proche en largeur
  const hit = document.elementFromPoint(clientX, clientY)?.closest?.('.fan .kc');
  const f = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
  const i = hit ? Number(hit.dataset.i) : Math.max(0, Math.min(n - 1, Math.round(f * (n - 1))));
  if (i !== sel) { sel = i; layoutFan(lastView); ctxRef?.vibrate(6); }
}

function play(i) {
  const v = lastView;
  if (!v || !v.mine || !v.ok[i]) return;
  if (v.hand[i].c === 'w') { pendingWild = i; root._html = null; render(v); return; }
  ctxRef.vibrate(25);
  sel = -1;
  ctxRef.send({ a: 'play', i });
}

function render(v) {
  const ctx = ctxRef;
  const me = ctx.me.id;
  const pm = ctx.pmap;
  if (sel >= v.hand.length) sel = -1;
  const oppsHTML = v.players.filter((p) => p.id !== me).map((p) => `<span class="chip" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}<b>${p.n}</b></span>`).join('');
  const catchable = v.call && !v.call.called && v.call.id !== me;
  const mustCall = v.call && v.call.id === me && !v.call.called;
  const myChallenge = v.phase === 'challenge' && v.pend?.target === me;
  const firstColor = v.phase === 'firstcolor' && v.mine;
  let status;
  if (v.phase === 'roundover') status = '';
  else if (v.phase === 'challenge') status = myChallenge ? '' : `${esc(pm[v.pend?.target]?.name ?? '')} décide : défier ou piocher 4…`;
  else if (v.phase === 'firstcolor') status = v.mine ? '🌈 Choisis la couleur de départ' : `${esc(pm[v.turn]?.name ?? '')} choisit la couleur…`;
  else status = v.mine ? (v.phase === 'drawn' ? 'Joue la carte piochée ou passe' : v.canDraw ? 'Aucune carte jouable : pioche !' : '👉 À toi de jouer ! ') + cdHTML(v.deadline) : `Tour de ${esc(pm[v.turn]?.name ?? '')}`;
  const selOk = sel >= 0 && v.ok[sel];
  const rr = v.roundRes;
  const html = `<div class="top"><div class="row gap1" style="flex-wrap:wrap;flex:1">${oppsHTML}</div><span title="couleur en cours" style="width:1.8rem;height:1.8rem;border-radius:50%;background:${v.color ? BG[v.color] : '#555'};box-shadow:0 0 .9rem ${v.color ? BG[v.color] : '#555'}"></span></div>
    <div class="sub tc">Manche ${v.round} · ${v.total[me]} / ${v.target} pts</div>
    <div class="mid" style="--cc:${v.color ? BG[v.color] : '#555'}"><div class="ring"></div>${card(v.top, 'big')}</div>
    ${v.phase === 'roundover' && rr ? `<div class="res-card grow"><div style="font-size:3.5rem">${rr.winner === me ? '🏆' : '🃏'}</div><div class="h2">${rr.winner === me ? 'Tu gagnes la manche !' : `${esc(pm[rr.winner]?.name ?? '')} gagne la manche`}</div><div class="h3" style="color:var(--yel)">+${rr.pts} points</div><div class="sub">Prochaine manche dans ${cdHTML(v.deadline)}</div></div>` : `
    <div class="tc h3" style="color:${v.mine ? 'var(--grn)' : 'var(--mut)'};min-height:1.6rem">${status}</div>
    ${myChallenge ? `<div class="chal"><div class="h3">${esc(pm[v.pend.by]?.name ?? '')} te joue un +4 !</div><div class="sub">Défier : s’il bluffait (il avait la couleur), il pioche 4. Sinon, tu pioches 6.</div><div class="acts"><button class="btn" id="chal" style="--c:var(--org)">⚔️ Défier</button><button class="btn" id="acc" style="--c:var(--blue)">Piocher 4</button></div></div>` : ''}
    <div class="fan" id="fan">${v.hand.map((c, i) => card(c, `${v.ok[i] ? 'ok' : 'dim'}`, `data-i="${i}"`)).join('')}</div>
    <div class="acts">
      <button class="btn nav" id="prev" style="--c:var(--mut)">◀</button>
      ${selOk ? '<button class="btn pulse" id="go" style="--c:var(--grn)">▲ POSER</button>' : ''}
      ${v.canDraw ? '<button class="btn" id="draw" style="--c:var(--blue)">🃏 Piocher</button>' : ''}${v.mine && v.phase === 'drawn' ? '<button class="btn" id="pass" style="--c:var(--blue)">Passer</button>' : ''}
      <button class="btn nav" id="next" style="--c:var(--mut)">▶</button>
    </div>`}
    ${mustCall ? floatBtn('kolor', 'KOLOR !', 'var(--pink)', `${v.call.n}k`) : ''}${catchable ? floatBtn('catch', '✋ Contre !', 'var(--org)', `${v.call.n}c`) : ''}
    ${pendingWild >= 0 || firstColor ? `<div class="pick"><div class="h2">${firstColor ? 'Couleur de départ ?' : 'Choisis une couleur'}</div><div class="cols">${COLORS.map((c) => `<button data-c="${c}" style="background:${BG[c]}">${CNAME[c]}</button>`).join('')}</div></div>` : ''}`;
  if (!setHTML(root, html)) { layoutFan(v); return; }
  layoutFan(v);
  const fan = $('#fan', root);
  if (fan) {
    // glisser le doigt sur l'éventail pour parcourir les cartes ; relâcher garde la carte sélectionnée ;
    // un second appui sur la carte déjà sélectionnée (ou le bouton POSER) la joue
    fan.onpointerdown = (e) => { fan.setPointerCapture?.(e.pointerId); fan._drag = true; fan._moved = false; fan._x = e.clientX; fan._prev = sel; pickAt(e.clientX, e.clientY); };
    fan.onpointermove = (e) => { if (fan._drag) { if (Math.abs(e.clientX - fan._x) > 6) fan._moved = true; pickAt(e.clientX, e.clientY); } };
    fan.onpointerup = () => {
      fan._drag = false;
      if (!fan._moved && sel >= 0 && sel === fan._prev && lastView.ok[sel]) return play(sel);
      render(lastView);
    };
    fan.onpointercancel = () => { fan._drag = false; };
  }
  $('#prev', root)?.addEventListener('click', () => { sel = sel <= 0 ? v.hand.length - 1 : sel - 1; layoutFan(v); ctx.vibrate(6); render(v); });
  $('#next', root)?.addEventListener('click', () => { sel = sel >= v.hand.length - 1 ? 0 : sel + 1; layoutFan(v); ctx.vibrate(6); render(v); });
  $('#go', root)?.addEventListener('click', () => play(sel));
  $$('.pick button', root).forEach((b) => (b.onclick = () => {
    ctx.vibrate(20);
    if (firstColor && pendingWild < 0) { ctx.send({ a: 'color', c: b.dataset.c }); return; }
    const i = pendingWild;
    pendingWild = -1;
    sel = -1;
    ctx.send({ a: 'play', i, color: b.dataset.c });
  }));
  $('#draw', root)?.addEventListener('click', () => ctx.send({ a: 'draw' }));
  $('#pass', root)?.addEventListener('click', () => ctx.send({ a: 'pass' }));
  $('#kolor', root)?.addEventListener('click', () => { ctx.vibrate(40); ctx.send({ a: 'kolor' }); });
  $('#catch', root)?.addEventListener('click', () => { ctx.vibrate(40); ctx.send({ a: 'catch' }); });
  $('#chal', root)?.addEventListener('click', () => { ctx.vibrate(30); ctx.send({ a: 'challenge' }); });
  $('#acc', root)?.addEventListener('click', () => ctx.send({ a: 'accept' }));
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="kg" id="kg"></div>';
      root = $('#kg', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const opps = v.players.map((p) => `<div class="op ${p.id === v.turn && v.phase !== 'roundover' ? 'turn' : ''} ${v.call?.id === p.id && !v.call.called ? 'call' : ''}">${avatarHTML(pm[p.id], 'sm')}${esc(pm[p.id]?.name ?? '')} <span style="color:var(--yel)">🃏 ${p.n}</span>${p.n === 1 ? ' <b style="color:var(--pink)">KOLOR ?</b>' : ''}</div>`).join('');
      const scores = v.players.slice().sort((a, b) => v.total[b.id] - v.total[a.id]).map((p) => `<div class="sc" style="--c:${pm[p.id]?.color}">${avatarHTML(pm[p.id], 'sm')}${esc(pm[p.id]?.name ?? '')}<span class="pt">${v.total[p.id]} <small>/ ${v.target}</small></span></div>`).join('');
      let banner = '';
      if (v.phase === 'challenge') banner = `<div class="banner">+4 de ${esc(pm[v.pend?.by]?.name ?? '')} ! ${esc(pm[v.pend?.target]?.name ?? '')} : défier ou piocher 4 ? ${cdHTML(v.deadline)}</div>`;
      else if (v.phase === 'firstcolor') banner = `<div class="banner">🌈 ${esc(pm[v.turn]?.name ?? '')} choisit la couleur de départ</div>`;
      else if (v.phase === 'roundover' && v.roundRes) banner = `<div class="roundres"><div class="h1">🏆 ${esc(pm[v.roundRes.winner]?.name ?? '')} gagne la manche !</div><div class="h2" style="color:var(--yel)">+${v.roundRes.pts} points</div><div class="sub">Manche suivante dans ${cdHTML(v.deadline)}</div></div>`;
      setHTML(root, `<div class="table"><div class="dir">${v.dir > 0 ? '🔃' : '🔄'}</div>${v.phase === 'roundover' ? '' : banner}
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:.5rem"><div class="kc xl back"></div><div class="sub h3">${v.deckN} cartes</div></div>
        <div style="position:relative;--cc:${v.color ? BG[v.color] : '#555'}"><div class="colorring"></div>${card(v.top, 'xl popin')}</div>${v.phase === 'roundover' ? `<div style="position:absolute;inset:auto 2rem 6rem 2rem;display:flex;justify-content:center">${banner}</div>` : ''}<div class="opps">${opps}</div></div>
        <div class="side"><div class="h3">Manche ${v.round} — objectif ${v.target} pts</div>${scores}<div class="h3" style="margin-top:.3rem">${v.phase === 'play' || v.phase === 'drawn' ? `Au tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> ${cdHTML(v.deadline)}` : ''}</div>${v.phase === 'play' || v.phase === 'drawn' ? barHTML(v.t0, v.deadline) : ''}
        ${[...v.log].reverse().map((l) => `<div class="lg">${esc(l)}</div>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="kph" id="kph"></div>';
      root = $('#kph', el);
      pendingWild = -1;
      sel = -1;
      lastView = null;
      ctxRef = ctx;
    },
    update(v, ctx) {
      ctxRef = ctx;
      // le serveur renvoie la main : si le nombre de cartes change, on garde une sélection valide
      if (lastView && lastView.hand.length !== v.hand.length) sel = -1;
      if (v.phase !== 'play' && v.phase !== 'drawn') pendingWild = v.phase === 'firstcolor' ? pendingWild : -1;
      lastView = v;
      render(v);
    },
  },
};
