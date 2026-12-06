import { $, $$, esc, createLink, clock, sfx, ui, vibrate, loadGame, setHTML, avatarHTML, cdHTML, startTicker, toast } from './common.js';

const AVATARS = ['🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐯', '🐵', '🐧', '🐶', '🐱', '🐰', '🦉', '🐲', '🦖', '🐝', '🦋', '🐳', '🦈', '🐢', '🐷', '🐨', '🦔', '🐹'];

const S = {
  code: new URLSearchParams(location.search).get('c')?.toUpperCase() ?? '',
  me: null, // { id, token }
  joined: false,
  catalog: [],
  byId: {},
  players: [],
  pmap: {},
  vip: null,
  mode: 'join',
  game: null,
  view: null,
  lobbyView: null,
  mod: null,
  modGame: null,
  pending: [],
  early: [],
  gameEl: null,
  err: '',
  avatar: null,
};

const app = $('#app');
app.innerHTML = `<div class="phwrap">
  <div class="phtop hide" id="top"></div>
  <div class="phmain" id="main"></div>
  <button class="menu-fab hide" id="fab">⚙️</button>
</div>`;
const main = $('#main');
const top = $('#top');

const storeKey = () => `pp_p_${S.code}`;
const load = () => { try { return JSON.parse(localStorage.getItem(storeKey()) || 'null'); } catch { return null; } };
const save = (o) => { try { localStorage.setItem(storeKey(), JSON.stringify(o)); } catch { /* ignoré */ } };

const me = () => S.pmap[S.me?.id];

const ctx = {
  role: 'phone',
  get me() { return me(); },
  get players() { return S.players; },
  get pmap() { return S.pmap; },
  get vip() { return S.vip; },
  clock,
  ui,
  sfx,
  vibrate,
  send(d) { link.send({ t: 'act', d }); },
  get meta() { return S.byId[S.game]; },
};

// ------------------------------------------------------------ connexion
const link = createLink({
  open() {
    if (S.joined && S.code) doJoin();
    else if (S.code && load()?.token) doJoin(); // reprise automatique
  },
  close() {},
  message: onMessage,
});

function doJoin(name, avatar) {
  const s = load();
  link.send({
    t: 'join',
    code: S.code,
    name: name ?? s?.name ?? localStorage.getItem('pp_name') ?? '',
    avatar: avatar ?? s?.avatar,
    token: s?.token,
  });
}

function onMessage(m) {
  switch (m.t) {
    case 'hello':
      S.me = { id: m.id, token: m.token };
      S.code = m.code;
      S.catalog = m.catalog;
      S.byId = Object.fromEntries(m.catalog.map((g) => [g.id, g]));
      S.joined = true;
      S.err = '';
      save({ ...(load() ?? {}), token: m.token, id: m.id });
      break;
    case 'roster': {
      S.players = m.players;
      S.pmap = Object.fromEntries(m.players.map((p) => [p.id, p]));
      S.vip = m.vip;
      const mm = me();
      if (mm) {
        const s = load() ?? {};
        save({ ...s, name: mm.name, avatar: mm.avatar });
        try { localStorage.setItem('pp_name', mm.name); } catch { /* ignoré */ }
      }
      renderTop();
      if (S.mode === 'lobby' || S.mode === 'podium') render();
      break;
    }
    case 'screen':
      onScreen(m.s);
      break;
    case 'ev':
      if (m.e === 'vibrate') { if (m.g === S.modGame) vibrate(m.d); break; }
      if (m.g !== S.modGame) { S.early.push(m); if (S.early.length > 100) S.early.shift(); break; }
      if (m.e === 'vibrate') vibrate(m.d);
      else if (m.e === 'sfx') sfx.play(Array.isArray(m.d) ? m.d[0] : m.d, Array.isArray(m.d) ? m.d[1] : undefined);
      else if (!S.mod) S.pending.push(m);
      else try { S.mod.phone.event?.(m.e, m.d, ctx); } catch (e) { console.error(e); }
      break;
    case 'toast':
      toast(m.text);
      break;
    case 'err':
      S.err = m.msg;
      S.joined = false;
      if (m.code === 'noroom') { try { localStorage.removeItem(storeKey()); } catch { /* ignoré */ } }
      S.mode = 'join';
      render();
      break;
    case 'kicked':
      S.joined = false;
      S.me = null;
      try { localStorage.removeItem(storeKey()); } catch { /* ignoré */ }
      S.err = 'Tu as été retiré du salon.';
      S.mode = 'join';
      leaveGame();
      render();
      break;
    case 'replaced':
      S.err = 'Cette manette est ouverte sur un autre appareil.';
      S.mode = 'join';
      S.joined = false;
      render();
      break;
    default:
  }
}

function onScreen(s) {
  S.mode = s.mode;
  S.view = s.view;
  if (s.mode !== 'game') leaveGame();
  if (s.mode === 'lobby') S.lobbyView = s.view;
  S.game = s.game ?? S.game;
  if (s.mode === 'game') return enterGame(s.game, s.view);
  render();
}

function leaveGame() {
  if (S.mod) { try { S.mod.phone.unmount?.(ctx); } catch (e) { console.error(e); } }
  S.mod = null;
  S.modGame = null;
  S.gameEl = null;
  S.pending = [];
  S.early = [];
}

function enterGame(id, view) {
  $('#fab').classList.toggle('hide', S.vip !== S.me?.id);
  if (S.modGame !== id) {
    S.modGame = id;
    S.mod = null;
    S.pending = S.early.filter((e) => e.g === id);
    S.early = [];
    main.innerHTML = '<div id="gphone" style="flex:1;min-height:0;display:flex;flex-direction:column;position:relative"></div>';
    main._html = null;
    S.gameEl = $('#gphone');
    main.classList.add('noscroll');
    renderTop();
    loadGame(id).then((m) => {
      if (S.modGame !== id) return;
      S.mod = m;
      try {
        m.phone.mount(S.gameEl, ctx);
        if (S.view) m.phone.update(S.view, ctx);
        for (const ev of S.pending.splice(0)) m.phone.event?.(ev.e, ev.d, ctx);
      } catch (e) { console.error(e); }
    });
    return;
  }
  if (S.mod) {
    try { S.mod.phone.update(view, ctx); } catch (e) { console.error(e); }
  }
}

// ---------------------------------------------------------------- rendu
function renderTop() {
  const p = me();
  const show = S.joined && p;
  top.classList.toggle('hide', !show);
  if (!show) return;
  setHTML(top, `${avatarHTML(p)}<span class="grow">${esc(p.name)}${S.vip === p.id ? ' 👑' : ''}</span><span class="pts">${p.points} pts</span><span class="rc">${esc(S.code)}</span><button id="snd" style="background:none;border:0;font-size:1.1rem;padding:0 .2rem" title="Sons">${sfx.muted ? '🔇' : '🔊'}</button>`);
  $('#snd')?.addEventListener('click', () => { sfx.setMuted(!sfx.muted); renderTop(); });
}

function render() {
  const mode = S.mode;
  main.classList.toggle('noscroll', mode === 'game');
  $('#fab').classList.toggle('hide', !(S.joined && S.vip === S.me?.id && ['intro', 'game', 'podium'].includes(mode)));
  renderTop();
  if (mode === 'join' || !S.joined) return renderJoin();
  if (mode === 'lobby') return renderLobby();
  if (mode === 'intro') return renderIntro();
  if (mode === 'podium') return renderPodium();
  if (mode === 'spectate') {
    const g = S.byId[S.game];
    return setHTML(main, `<div class="waitbox"><div class="em">👀</div><div class="h2">Partie en cours</div><div class="sub">${g ? `${g.emoji} ${esc(g.name)} — ` : ''}tu joueras à la prochaine partie.</div></div>`);
  }
}

function renderJoin() {
  const s = load();
  const name = (s?.name ?? localStorage.getItem('pp_name') ?? '').slice(0, 14);
  S.avatar ??= s?.avatar ?? AVATARS[Math.floor(Math.random() * AVATARS.length)];
  const html = `<div class="joinbox">
    <div class="tc"><div style="font-size:4rem">🎉</div><div class="h1" style="font-size:2.4rem">POP PARTY</div><div class="sub">91 mini-jeux • regarde la TV, joue ici</div></div>
    ${S.err ? `<div class="card tc" style="border-color:var(--pink);color:var(--pink);font-weight:800">${esc(S.err)}</div>` : ''}
    <div><div class="sub" style="margin-bottom:.3rem">Code du salon</div>
      <input class="txt tc" id="code" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="ABCD" value="${esc(S.code)}" style="letter-spacing:.4em;font-size:1.8rem;text-transform:uppercase"></div>
    <div><div class="sub" style="margin-bottom:.3rem">Ton pseudo</div>
      <input class="txt" id="name" maxlength="14" autocomplete="off" placeholder="Ton pseudo" value="${esc(name)}"></div>
    <div><div class="sub" style="margin-bottom:.3rem">Ton avatar</div>
      <div class="avgrid">${AVATARS.map((a) => `<button data-a="${a}" class="${a === S.avatar ? 'sel' : ''}">${a}</button>`).join('')}</div></div>
    <button class="btn block xl" id="go" style="--c:var(--teal)">Rejoindre 🚀</button>
  </div>`;
  if (setHTML(main, html)) {
    $$('.avgrid button').forEach((b) => b.addEventListener('click', () => {
      S.avatar = b.dataset.a;
      $$('.avgrid button').forEach((x) => x.classList.toggle('sel', x === b));
    }));
    const go = () => {
      const code = $('#code').value.trim().toUpperCase();
      const nm = $('#name').value.trim();
      if (code.length !== 4) return toast('Entre le code à 4 lettres de la TV');
      if (!nm) return toast('Choisis un pseudo');
      S.code = code;
      S.err = '';
      history.replaceState(null, '', `?c=${code}`);
      sfx.unlock();
      doJoin(nm, S.avatar);
    };
    $('#go').addEventListener('click', go);
    $('#name').addEventListener('keydown', (e) => e.key === 'Enter' && go());
  }
}

function lengthSeg(v) {
  const l = S.lobbyView?.length ?? 'normal';
  return `<div class="seg" id="seglen">${[['court', 'Court'], ['normal', 'Normal'], ['long', 'Long']]
    .map(([k, n]) => `<button data-v="${k}" class="${l === k ? 'sel' : ''}">${n}</button>`).join('')}</div>`;
}

function reactsHTML() {
  return `<div class="reacts">${['👏', '😂', '🔥', '😱', '❤️', '🤡'].map((e) => `<button data-e="${e}">${e}</button>`).join('')}</div>`;
}
function bindReacts() {
  $$('.reacts button').forEach((b) => b.addEventListener('click', () => { link.send({ t: 'react', e: b.dataset.e }); vibrate(15); }));
}

function renderLobby() {
  const v = S.lobbyView ?? {};
  const p = me();
  const isVip = S.vip === p?.id;
  const n = S.players.filter((x) => x.connected).length;
  const sel = S.byId[v.selected];
  let html;
  if (isVip) {
    const ok = sel && (sel.bots ? n >= 1 && n <= sel.max : n >= sel.min && n <= sel.max) && (!sel.adult || v.adult);
    const f = S.filter ?? 'all';
    const FILTERS = [['all', 'Tous'], ['duo', '👫 À 2'], ['cartes', '🃏 Cartes'], ['plateau', '♟️ Plateau'], ['arcade', '🕹️ Arcade'], ['photo', '📸 Photo'], ['mots', '🔤 Mots'], ['des', '🎲 Dés'], ['course', '🏁 Course'], ['strategie', '🧩 Stratégie'], ['cuisine', '🍳 Cuisine'], ['reflexion', '🧠 Réflexion'], ['drole', '😂 Drôle'], ['adulte', '🔞 18+'], ['action', '⚡ Action'], ['quiz', '❓ Quiz'], ['equipe', '👥 Équipes']];
    const shown = S.catalog.filter((g) => f === 'all' || (f === 'duo' ? (g.bots || g.min <= 2) && g.max >= 2 : f === 'adulte' ? g.adult : g.tags?.includes(f)));
    const list = shown
      .map((g) => {
        const off = g.bots ? n > g.max : n < g.min || n > g.max;
        return `<button class="grow-btn ${g.id === v.selected ? 'sel' : ''} ${off ? 'off' : ''}" style="--c:${g.color}" data-id="${g.id}">
          <span class="em">${g.emoji}</span><span class="grow"><b>${esc(g.name)}${g.adult ? ' 🔞' : ''}</b><small>${esc(g.tagline)}</small></span>
          <span class="pill">${(g.bots ? 1 : g.min) === g.max ? g.max : `${g.bots ? 1 : g.min}-${g.max}`} 👥</span></button>`;
      })
      .join('') || '<div class="card tc sub">Aucun jeu dans cette catégorie</div>';
    html = `<div class="card tc" style="border-color:var(--yel)"><b>👑 Tu es le VIP</b> — choisis le jeu et lance la partie<div class="sub">${n} joueur${n > 1 ? 's' : ''} connecté${n > 1 ? 's' : ''}</div>
        <button class="btn ghost vipx" style="--c:var(--yel);margin-top:.5rem">🔁 Passer le VIP à un autre joueur</button></div>
      <div class="chips" id="chips">${FILTERS.map(([k, label]) => `<button data-f="${k}" class="${f === k ? 'sel' : ''}">${label}</button>`).join('')}</div>
      <div class="glist">${list}</div>
      <div><div class="sub" style="margin-bottom:.3rem">Durée de la partie</div>${lengthSeg()}</div>
      ${sel?.bots ? `<div><div class="sub" style="margin-bottom:.3rem">🤖 Robots en plus (complètent automatiquement à 2)</div><div class="seg" id="segbots">${[0, 1, 2, 3].map((k) => `<button data-v="${k}" class="${(v.bots ?? 0) === k ? 'sel' : ''}">${k}</button>`).join('')}</div></div>
      <div><div class="sub" style="margin-bottom:.3rem">🎚️ Niveau des robots</div><div class="seg" id="seglvl">${['😌 Facile', '🙂 Moyen', '😈 Difficile'].map((t, k) => `<button data-v="${k}" class="${(v.botLevel ?? 1) === k ? 'sel' : ''}">${t}</button>`).join('')}</div></div>` : ''}
      <button class="switch ${v.adult ? 'on' : ''}" id="adult"><span>🔞 Mode 18+ (humour adulte)</span><i></i></button>
      <div class="col gap1"><div class="sub">Joueurs</div><div class="row wrap gap1">${S.players
        .map((x) => `<span class="chip" style="--c:${x.color}">${avatarHTML(x)}<b>${esc(x.name)}</b>${x.id !== S.vip ? `<button class="kick" data-id="${x.id}" style="background:none;border:0;font-size:1rem">✕</button>` : ''}</span>`)
        .join('')}</div></div>
      <button class="btn ghost sm quitapp" style="--c:#7c7ca8">⏻ Arrêter l’application de la télé</button>
      ${reactsHTML()}
      <div style="position:sticky;bottom:0;padding:.6rem 0;background:linear-gradient(0deg,var(--bg) 60%,transparent)">
        <button class="btn block xl ${ok ? '' : 'dis'}" id="start" style="--c:var(--teal)">${ok ? `▶ Lancer ${esc(sel.name)}` : sel && sel.adult && !v.adult ? '🔞 Active le mode 18+' : sel ? `${esc(sel.name)} :${sel.min}${sel.max !== sel.min ? '–' + sel.max : ''} joueurs requis` : 'Choisis un jeu'}</button></div>`;
  } else {
    const vp = S.pmap[S.vip];
    html = `<div class="waitbox" style="margin:1rem auto 0">
        <div class="em">${sel?.emoji ?? '🎮'}</div>
        <div class="h2">${esc(sel?.name ?? '')}</div>
        <div class="sub">${esc(sel?.tagline ?? '')}</div>
        <div class="sub">${vp ? `${avatarHTML(vp, 'sm')} ${esc(vp.name)} 👑 choisit le jeu` : ''}<span class="dots"></span></div>
      </div>
      <div class="card"><div class="sub" style="margin-bottom:.4rem">Dans le salon</div><div class="row wrap gap1">${S.players
        .map((x) => `<span class="chip" style="--c:${x.color}">${avatarHTML(x)}<b>${esc(x.name)}</b></span>`).join('')}</div></div>
      <div style="margin-top:auto">${reactsHTML()}</div>`;
  }
  if (setHTML(main, html)) {
    bindReacts();
    $$('.grow-btn').forEach((b) => b.addEventListener('click', () => link.send({ t: 'lobby:select', game: b.dataset.id })));
    $$('.quitapp').forEach((b) => b.addEventListener('click', openQuitApp));
    $$('#chips button').forEach((b) => b.addEventListener('click', () => { S.filter = b.dataset.f; main._html = null; renderLobby(); }));
    $('#adult')?.addEventListener('click', () => link.send({ t: 'lobby:adult', v: !S.lobbyView?.adult }));
    $$('#seglvl button').forEach((b) => b.addEventListener('click', () => link.send({ t: 'lobby:botlevel', v: Number(b.dataset.v) })));
    $$('#segbots button').forEach((b) => b.addEventListener('click', () => link.send({ t: 'lobby:bots', v: Number(b.dataset.v) })));
    $$('#seglen button').forEach((b) => b.addEventListener('click', () => link.send({ t: 'lobby:length', v: b.dataset.v })));
    $$('.kick').forEach((b) => b.addEventListener('click', () => link.send({ t: 'lobby:kick', id: b.dataset.id })));
    $$('.vipx').forEach((b) => b.addEventListener('click', openVipTransfer));
    $('#start')?.addEventListener('click', () => { sfx.unlock(); link.send({ t: 'lobby:start' }); });
  }
}

function renderIntro() {
  const g = S.byId[S.game];
  const v = S.view;
  const isVip = S.vip === S.me?.id;
  setHTML(main, `<div class="waitbox"><div class="em">${g?.emoji ?? ''}</div><div class="h2">${esc(g?.name ?? '')}</div>
    <div class="sub">📺 Regarde la TV pour les règles</div>
    <ul style="list-style:none;display:flex;flex-direction:column;gap:.4rem;text-align:left">${(g?.rules ?? []).map((r) => `<li class="card" style="padding:.5rem .8rem;font-weight:700;font-size:.95rem">${esc(r)}</li>`).join('')}</ul>
    <div class="h2">${cdHTML(v.deadline)}</div>
    ${v.ready ? '<div class="h3" style="color:var(--grn)">✅ Prêt ! On attend les autres…</div>' : '<button class="btn block xl" id="ready" style="--c:var(--teal)">✅ Je suis prêt</button>'}
    ${isVip ? '<button class="btn" id="skip" style="--c:var(--blue)">Lancer maintenant ⏭</button>' : ''}</div>`);
  $('#skip')?.addEventListener('click', () => link.send({ t: 'intro:skip' }));
  $('#ready')?.addEventListener('click', () => link.send({ t: 'intro:ready' }));
}

function renderPodium() {
  const v = S.view;
  const r = v.ranking.find((x) => x.id === S.me?.id);
  if (S.podShown !== v.deadline) {
    S.podShown = v.deadline;
    sfx.play(r?.rank === 1 ? 'fanfare' : r && r.rank > 1 && v.ranking.length === 2 ? 'lose' : 'ding');
  }
  const isVip = S.vip === S.me?.id;
  const mine = v.extra?.lines?.[S.me?.id] ?? null; // message personnalisé du jeu (ex. Train des Révélations)
  const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
  setHTML(main, `<div class="waitbox"><div class="em">${r ? medals[r.rank] ?? '🎖️' : '👀'}</div>
    <div class="h2">${mine ? esc(mine.h.replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, '')) : r ? (r.rank === 1 ? 'Victoire !' : `${r.rank}${r.rank === 1 ? 'er' : 'e'} place`) : 'Partie terminée'}</div>
    ${r ? `<div class="h3" style="color:var(--yel)">+${r.gain} points</div>` : ''}
    ${mine ? `<div class="sub" style="font-weight:700;line-height:1.35">${esc(mine.s)}</div>` : ''}
    <div class="sub">${r?.score !== undefined && r ? `Score : ${esc(String(r.score))} ${esc(r.note)}` : ''}</div></div>
    ${isVip ? `<div class="col gap1"><button class="btn block xl" id="replay" style="--c:var(--teal)">🔁 Rejouer</button><button class="btn block" id="menu" style="--c:var(--blue)">📋 Menu des jeux</button><button class="btn ghost vipx" style="--c:var(--yel);margin-top:.5rem">🔁 Passer le VIP à un autre joueur</button></div>` : '<div class="sub tc">Le 👑 choisit la suite…</div>'}
    ${reactsHTML()}`);
  bindReacts();
  $('#replay')?.addEventListener('click', () => link.send({ t: 'podium:replay' }));
  $('#menu')?.addEventListener('click', () => link.send({ t: 'podium:menu' }));
  $$('.vipx').forEach((b) => b.addEventListener('click', openVipTransfer));
}

// ------------------------------------------------- passer le rôle de VIP
function openVipTransfer() {
  const others = S.players.filter((x) => x.connected && !x.bot && x.id !== S.me?.id);
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = others.length
    ? `<div class="card col gap2 tc"><div class="h3">👑 Passer le rôle de VIP à…</div>
        <div class="col gap1">${others.map((x) => `<button class="btn block" data-id="${x.id}" style="--c:${x.color}">${esc(x.avatar ?? '')} ${esc(x.name)}</button>`).join('')}</div>
        <button class="btn block ghost" id="n">Annuler</button></div>`
    : `<div class="card col gap2 tc"><div class="h3">Personne d'autre dans le salon</div><div class="sub">Un autre joueur doit d'abord rejoindre avec le QR code.</div><button class="btn block ghost" id="n">OK</button></div>`;
  document.body.appendChild(d);
  d.querySelectorAll('button[data-id]').forEach((b) => { b.onclick = () => { link.send({ t: 'vip:transfer', to: b.dataset.id }); d.remove(); }; });
  d.querySelector('#n').onclick = () => d.remove();
}

// ------------------------------------------- arrêter l'application de la télé
// Sur Android TV, l'application continue de tourner en arrière plan tant qu'on ne la ferme pas : le VIP peut l'arrêter d'ici.
function openQuitApp() {
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div class="card col gap2 tc"><div class="h3">⏻ Arrêter Pop Party sur la télé ?</div>
    <div class="sub">L’application de la télé se ferme et tout le monde est déconnecté. Pour rejouer, relance-la sur la télé puis scanne le QR code.</div>
    <button class="btn block" id="y" style="--c:var(--pink)">Oui, arrêter l’application</button><button class="btn block ghost" id="n">Non, continuer</button></div>`;
  document.body.appendChild(d);
  d.querySelector('#y').onclick = () => { link.send({ t: 'app:quit' }); d.remove(); };
  d.querySelector('#n').onclick = () => d.remove();
}

// --------------------------------------------------------------- menu VIP
$('#fab').addEventListener('click', () => {
  const d = document.createElement('div');
  d.className = 'modal';
  d.innerHTML = `<div class="card col gap2 tc"><div class="h3">Arrêter la partie ?</div><div class="sub">Tout le monde reviendra au menu.</div>
    <button class="btn block" id="y" style="--c:var(--pink)">Oui, retour au menu</button><button class="btn block ghost" id="v" style="--c:var(--yel)">🔁 Passer le VIP à un autre joueur</button><button class="btn block ghost" id="q">⏻ Arrêter l’application de la télé</button><button class="btn block ghost" id="n">Non, continuer</button></div>`;
  document.body.appendChild(d);
  d.querySelector('#v').onclick = () => { d.remove(); openVipTransfer(); };
  d.querySelector('#q').onclick = () => { d.remove(); openQuitApp(); };
  d.querySelector('#y').onclick = () => { link.send({ t: 'game:quit' }); d.remove(); };
  d.querySelector('#n').onclick = () => d.remove();
});

// ---------------------------------------------------- écran toujours allumé
let wake = null;
async function keepAwake() {
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* non supporté */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { keepAwake(); if (link.connected && S.joined) doJoin(); }
});
window.addEventListener('pointerdown', () => { sfx.unlock(); if (!wake) keepAwake(); }, { once: true });

// Petit « clic » sur chaque bouton de la manette (désactivable avec 🔊 en haut).
document.addEventListener('pointerdown', (e) => { if (e.target.closest?.('button:not(#snd):not([disabled])')) sfx.play('click'); }, { passive: true });

startTicker();
render();


// Sur mobile, le clavier virtuel peut masquer le champ en cours de saisie : on le recentre à l'écran.
document.addEventListener('focusin', (e) => {
  const t = e.target;
  if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName)) setTimeout(() => t.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);
});
