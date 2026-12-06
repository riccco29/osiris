import { music, GAME_MUSIC } from './music.js';
import { $, esc, createLink, clock, sfx, ui, loadGame, setHTML, avatarHTML, cdHTML, startTicker, toast, LITE, toggleLite } from './common.js';

const S = {
  code: null,
  catalog: [],
  byId: {},
  players: [],
  pmap: {},
  vip: null,
  info: { lan: [], port: location.port },
  mode: 'lobby',
  game: null,
  view: null,
  selected: null,
  lobbyView: null,
  mod: null,
  modGame: null,
  pending: [],
  early: [],
  gameEl: null,
};

const app = $('#app');
app.innerHTML = `
  <div class="tvwrap">
    <div class="hdr">
      <span class="logo">🎉 POP PARTY</span>
      <span class="gname" id="gname"></span>
      <span class="row"><span class="pill" id="sndhint">🔈 Clique ou appuie sur une touche pour activer le son</span><span class="rc" id="rc"></span>
        <span class="tools"><button id="blite" title="Mode léger pour les télés peu puissantes (L)">⚡</button><button id="bhelp" title="Aide diffusion (H)">❓</button><button id="bsnd" title="Son (M)">🔊</button><button id="bmus" title="Musique de fond (N)">🎵</button><button id="bquit" class="hide" title="Quitter l'application (Q)">⏻</button><button id="bfs" title="Plein écran (F)">⛶</button></span></span>
    </div>
    <div class="stage" id="stage"></div>
  </div>`;
const stage = $('#stage');

const ctx = {
  role: 'tv',
  get players() { return S.players; },
  get pmap() { return S.pmap; },
  get code() { return S.code; },
  clock,
  ui,
  sfx,
  send() {},
  get meta() { return S.byId[S.game]; },
};

// ------------------------------------------------------------- connexion
function saved() {
  try { return JSON.parse(localStorage.getItem('pp_tv') || 'null'); } catch { return null; }
}
const link = createLink({
  open() {
    $('#stage').classList.remove('offline');
    const s = saved();
    link.send({ t: 'tv', code: s?.code, tvToken: s?.tvToken });
  },
  close() {
    if (!S.code) setHTML(stage, '<div class="intro"><div class="em">📡</div><div class="h2">Connexion au serveur…</div></div>');
  },
  message: onMessage,
});

function onMessage(m) {
  switch (m.t) {
    case 'hello':
      S.code = m.code;
      S.catalog = m.catalog;
      S.byId = Object.fromEntries(m.catalog.map((g) => [g.id, g]));
      S.info = m.info;
      S.selected ??= m.catalog[0]?.id;
      try { localStorage.setItem('pp_tv', JSON.stringify({ code: m.code, tvToken: m.tvToken })); } catch { /* ignoré */ }
      $('#rc').textContent = `SALON ${m.code}`;
      break;
    case 'roster':
      S.players = m.players;
      S.pmap = Object.fromEntries(m.players.map((p) => [p.id, p]));
      S.vip = m.vip;
      if (S.mode === 'lobby') renderLobby();
      break;
    case 'screen':
      onScreen(m.s);
      break;
    case 'ev':
      onEvent(m);
      break;
    case 'react':
      floatReact(m);
      break;
    case 'toast':
      toast(m.text);
      break;
    case 'quit':
      quitApp(true);
      break;
    case 'replaced':
      setHTML(stage, '<div class="intro"><div class="em">🖥️</div><div class="h2">Cet écran a été remplacé par un autre.</div></div>');
      break;
    default:
  }
}

// ---------------------------------------------------------------- écrans
function onScreen(s) {
  const prevMode = S.mode;
  S.mode = s.mode;
  S.view = s.view;
  if (s.mode !== 'game') leaveGame();
  switch (s.mode) {
    case 'lobby':
      S.lobbyView = s.view;
      S.selected = s.view.selected;
      $('#gname').textContent = '';
      renderLobby();
      music.play('lobby');
      break;
    case 'intro':
      S.game = s.game;
      $('#gname').textContent = '';
      renderIntro(s.view);
      if (prevMode !== 'intro') sfx.play('start');
      music.play('lobby');
      break;
    case 'podium':
      S.game = s.game;
      renderPodium(s.view);
      if (prevMode !== 'podium') sfx.play('win');
      music.play('party');
      break;
    case 'game':
      enterGame(s.game, s.view);
      music.play(GAME_MUSIC[s.game] ?? 'party');
      break;
    default:
  }
}

function leaveGame() {
  if (S.mod) {
    try { S.mod.tv.unmount?.(ctx); } catch (e) { console.error(e); }
  }
  S.mod = null;
  S.modGame = null;
  S.gameEl = null;
  S.pending = [];
  S.early = [];
}

function enterGame(id, view) {
  const meta = S.byId[id];
  $('#gname').textContent = meta ? `${meta.emoji} ${meta.name}` : '';
  S.game = id;
  if (S.modGame !== id) {
    S.modGame = id;
    S.mod = null;
    S.pending = S.early.filter((e) => e.g === id);
    S.early = [];
    stage.innerHTML = '<div class="full" id="gstage" style="position:relative"></div>';
    stage._html = null;
    S.gameEl = $('#gstage');
    loadGame(id).then((m) => {
      if (S.modGame !== id) return;
      S.mod = m;
      try {
        m.tv.mount(S.gameEl, ctx);
        if (S.view) m.tv.update(S.view, ctx);
        for (const ev of S.pending.splice(0)) m.tv.event?.(ev.e, ev.d, ctx);
      } catch (e) { console.error(e); }
    });
    return;
  }
  if (S.mod) {
    try { S.mod.tv.update(view, ctx); } catch (e) { console.error(e); }
  }
}

function onEvent(m) {
  if (m.e === 'sfx') {
    if (Array.isArray(m.d)) sfx.play(m.d[0], m.d[1]);
    else sfx.play(m.d);
    return;
  }
  if (m.g !== S.modGame) {
    // L'événement précède parfois l'écran de jeu : on le garde pour la prochaine partie.
    S.early.push(m);
    if (S.early.length > 300) S.early.shift();
    return;
  }
  if (!S.mod) { S.pending.push(m); return; }
  try { S.mod.tv.event?.(m.e, m.d, ctx); } catch (e) { console.error(e); }
}

// ----------------------------------------------------------------- lobby
function joinUrl() {
  const h = location.hostname;
  let host = h;
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(h) && S.info.lan?.length) host = S.info.lan[0];
  const port = location.port ? `:${location.port}` : '';
  return `${location.protocol}//${host}${port}/play?c=${S.code}`;
}

function renderLobby() {
  if (!S.code || S.mode !== 'lobby') return;
  const url = joinUrl();
  const sel = S.byId[S.selected] ?? S.catalog[0];
  const n = S.players.filter((p) => p.connected).length;
  const ranked = [...S.players].sort((a, b) => b.points - a.points);
  const cards = S.catalog
    .map((g) => {
      const off = n > 0 && (g.bots ? n > g.max : n < g.min || n > g.max);
      const lock = g.adult && !S.lobbyView?.adult;
      return `<div class="gcard ${g.id === sel.id ? 'sel' : ''} ${off ? 'off' : ''} ${lock ? 'lock' : ''}" style="--c:${g.color}" data-id="${g.id}">
        ${g.adult ? '<span class="ad">🔞</span>' : ''}<div class="em">${g.emoji}</div><div class="nm">${esc(g.name)}</div>
        <div class="pl">${g.bots ? '🤖 ' : ''}${(g.bots ? 1 : g.min) === g.max ? g.max : `${g.bots ? 1 : g.min}–${g.max}`} 👥</div></div>`;
    })
    .join('');
  const vipP = S.pmap[S.vip];
  const html = `
    <div class="lobby ${S.catalog.length > 60 ? 'dense' : ''}">
      <div class="col gap2">
        <div class="qrcard">
          <div style="font-weight:900;font-size:1.15rem;margin-bottom:.3rem">📱 Scanne pour jouer</div>
          <img src="/qr?u=${encodeURIComponent(url)}" alt="QR code">
          <div class="muted" style="color:#555;font-weight:800;margin-top:.3rem">ou va sur</div>
          <div class="url">${esc(url.replace(/^https?:\/\//, '').replace(/\?c=.*/, ''))}</div>
          <div class="code">${esc(S.code)}</div>
        </div>
        <button class="btn ghost sm" id="newroom">🔄 Nouveau salon</button>
      </div>
      <div class="col" style="min-height:0">
        <div class="row gap2" style="justify-content:space-between;margin-bottom:.8rem">
          <div class="h2">Choisis un jeu</div>
          <div class="sub">${vipP ? `${avatarHTML(vipP, 'sm')} <b style="color:#fff">${esc(vipP.name)}</b> choisit sur son téléphone` : 'Rejoins le salon pour choisir un jeu'}</div>
        </div>
        <div class="gamegrid ${S.catalog.length > 60 ? 'dense' : ''} ${S.catalog.length > 84 ? 'xl' : ''}">${cards}</div>
          <div class="card gdetail" style="--c:${sel.color};border-color:${sel.color}">
            <div class="row gap2"><span style="font-size:3.4rem">${sel.emoji}</span>
              <div class="grow"><div class="h2">${esc(sel.name)}</div><div class="sub" style="font-size:1.15rem">${esc(sel.tagline)}</div></div>
              <div class="col" style="align-items:flex-end;gap:.3rem">
                <span class="pill">👥 ${(sel.bots ? 1 : sel.min) === sel.max ? sel.max : `${sel.bots ? 1 : sel.min} à ${sel.max}`} joueurs${sel.bots ? ' (les robots 🤖 complètent)' : ''}</span>${sel.bots ? `<span class="pill">🎚️ robots : ${['facile', 'moyen', 'difficile'][S.lobbyView?.botLevel ?? 1]}</span>` : ''}${sel.adult ? `<span class="pill">🔞 ${S.lobbyView?.adult ? 'mode 18+ activé' : 'active le mode 18+'}</span>` : ''}
                <span class="pill">⏱ ${esc(sel.duration)}</span></div></div>
            <div style="margin-top:.6rem;font-size:1.1rem;font-weight:700;opacity:.9">${esc(sel.desc)}</div>
          </div>
        <div class="remote-hint">🎮 Télécommande : <b>◀ ▲ ▼ ▶</b> choisir · <b>OK</b> lancer · <b>↩</b> retour · <b>V</b> changer de VIP · <b>L</b> mode léger · <b>Q</b> quitter l’appli</div>
      </div>
      <div class="col gap2" style="min-height:0">
        <div class="h3">🏆 Joueurs <span class="pill">${n}</span></div>
        <div class="plist">${
          ranked.length
            ? ranked
                .map(
                  (p, i) => `<div class="prow ${p.connected ? '' : 'off'}" style="--c:${p.color}">${avatarHTML(p)}<b>${esc(p.name)}</b>${
                    p.id === S.vip ? '<span class="crown">👑</span>' : ''
                  }<span class="pts">${p.points}${i === 0 && p.points > 0 ? ' 🥇' : ''}</span></div>`,
                )
                .join('')
            : '<div class="card tc sub" style="font-size:1.2rem">En attente de joueurs…<br>Scannez le QR code !</div>'
        }</div>
      </div>
    </div>`;
  const keepTop = stage.querySelector('.gamegrid')?.scrollTop ?? 0;
  if (setHTML(stage, html)) {
    // la grille défile si la télé est petite : on garde la position et on garde le jeu choisi à l'écran
    const gg = stage.querySelector('.gamegrid');
    if (gg) gg.scrollTop = keepTop;
    stage.querySelector('.gcard.sel')?.scrollIntoView({ block: 'nearest' });
    $('#newroom')?.addEventListener('click', newRoom);
    stage.querySelectorAll('.gcard').forEach((el) => el.addEventListener('click', () => link.send({ t: 'lobby:select', game: el.dataset.id })));
  }
}

function newRoom() {
  try { localStorage.removeItem('pp_tv'); } catch { /* ignoré */ }
  location.reload();
}

// ------------------------------------------------------------------ intro
function renderIntro(v) {
  const g = S.byId[S.game];
  if (!g) return;
  const html = `<div class="intro" style="--c:${g.color}">
    <div class="em">${g.emoji}</div>
    <div class="h1">${esc(g.name)}</div>
    <div class="h3 sub">${esc(g.tagline)}</div>
    <ul>${g.rules.map((r) => `<li style="--c:${g.color}">${esc(r)}</li>`).join('')}</ul>
    <div class="h2">Début dans ${cdHTML(v.deadline)}</div>
    <div class="h3 sub">✅ Prêts : ${v.rn ?? 0} / ${v.rt ?? 0} — appuie sur « Je suis prêt » sur ton téléphone pour commencer</div>
  </div>`;
  setHTML(stage, html);
}

// ----------------------------------------------------------------- podium
function renderPodium(v) {
  const g = S.byId[S.game];
  const rk = v.ranking;
  const top = rk.filter((r) => r.rank <= 3).slice(0, 3);
  const heights = { 1: 17, 2: 12, 3: 8 };
  const medal = { 1: '🥇', 2: '🥈', 3: '🥉' };
  const colors = { 1: '#ffd166', 2: '#c0c8d8', 3: '#e08a4a' };
  // ordre visuel : 2e, 1er, 3e
  const order = [...top].sort((a, b) => ({ 1: 1, 2: 0, 3: 2 })[a.rank] - ({ 1: 1, 2: 0, 3: 2 })[b.rank]);
  const rest = rk.filter((r) => !top.includes(r));
  const html = `<div class="podium">
    <div class="h1">${g?.emoji ?? ''} ${esc(v.title || 'Résultats')}</div>
    ${v.extra?.speech ? `<div class="h3" style="max-width:64rem;text-align:center;font-weight:800;line-height:1.3;margin:-.2rem auto .4rem">${esc(v.extra.speech)}</div>` : ''}
    <div class="pod-row">${order
      .map((r, i) => {
        const p = S.pmap[r.id];
        if (!p) return '';
        return `<div class="pod" style="--c:${colors[r.rank]};animation-delay:${(2 - i) * 0.25}s">
          <div style="font-size:3rem">${medal[r.rank]}</div>${avatarHTML(p, 'xxl')}
          <div class="nm">${esc(p.name)}</div>
          <div class="sub">${r.score !== undefined ? esc(String(r.score)) : ''} ${esc(r.note)}</div>
          <div class="gain">+${r.gain} pts</div>
          <div class="step" style="height:${heights[r.rank] * 0.6}rem">${r.rank}</div></div>`;
      })
      .join('')}</div>
    ${rest.length ? `<div class="row gap2 wrap" style="justify-content:center">${rest
        .map((r) => {
          const p = S.pmap[r.id];
          return p ? `<span class="chip" style="--c:${p.color}">${avatarHTML(p)}<b>${r.rank}. ${esc(p.name)}</b> <span class="sub">${r.score !== undefined ? esc(String(r.score)) : ''} · +${r.gain}</span></span>` : '';
        })
        .join('')}</div>` : ''}
    <div class="sub h3">Retour au menu dans ${cdHTML(v.deadline)} s — le 👑 peut rejouer depuis son téléphone</div>
  </div>`;
  setHTML(stage, html);
}

// --------------------------------------------------------------- réactions
function floatReact(m) {
  const p = S.pmap[m.id];
  const d = document.createElement('div');
  d.className = 'react';
  d.style.left = `${8 + Math.random() * 84}%`;
  d.innerHTML = `${esc(m.e)}<small>${esc(p?.name ?? '')}</small>`;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3100);
  sfx.play('pop');
}

// ----------------------------------------------------------------- clavier
const unlock = () => { sfx.unlock(); $('#sndhint')?.remove(); };
window.addEventListener('pointerdown', unlock);
window.addEventListener('keydown', (e) => {
  unlock();
  const k = e.key;
  if (k === 'h' || k === 'H' || k === '?') toggleHelp();
  else if (k === 'f' || k === 'F') toggleFs();
  else if (k === 'm' || k === 'M') toggleMute();
  else if (k === 'n' || k === 'N') toggleMusic();
  else if (k === 'l' || k === 'L') toggleLite();
  else if (k === 'v' || k === 'V') passVip();
  else if (k === 'q' || k === 'Q') quitApp();
  else if (S.mode === 'lobby') {
    if (k.startsWith('Arrow')) { e.preventDefault(); moveSelection(k); }
    else if (k === 'Enter') startFromRemote();
  } else if (S.mode === 'intro') {
    if (k === 'Enter') link.send({ t: 'intro:skip' });
    else if (k === 'Escape') askQuit();
  } else if (S.mode === 'podium') {
    if (k === 'Enter') link.send({ t: 'podium:replay' });
    else if (k === 'Escape') link.send({ t: 'podium:menu' });
  } else if (k === 'Escape') askQuit();
});

// ---- Télécommande : les flèches choisissent le jeu (case la plus proche dans la direction), OK lance la partie.
function moveSelection(dir) {
  const cards = [...stage.querySelectorAll('.gcard')];
  if (!cards.length) return;
  const cur = cards.find((c) => c.dataset.id === S.selected) ?? cards[0];
  const r0 = cur.getBoundingClientRect();
  const cx = r0.left + r0.width / 2;
  const cy = r0.top + r0.height / 2;
  let best = null;
  let bestScore = Infinity;
  for (const c of cards) {
    if (c === cur) continue;
    const r = c.getBoundingClientRect();
    const dx = r.left + r.width / 2 - cx;
    const dy = r.top + r.height / 2 - cy;
    const horiz = dir === 'ArrowRight' || dir === 'ArrowLeft';
    const along = dir === 'ArrowRight' ? dx : dir === 'ArrowLeft' ? -dx : dir === 'ArrowDown' ? dy : -dy;
    if (along < 4) continue;
    const score = along + Math.abs(horiz ? dy : dx) * 2.5;
    if (score < bestScore) { bestScore = score; best = c; }
  }
  if (!best) {
    // au bord de la grille : on repart de l'autre côté
    const i = cards.indexOf(cur);
    const fwd = dir === 'ArrowRight' || dir === 'ArrowDown';
    best = cards[(i + (fwd ? 1 : -1) + cards.length) % cards.length];
  }
  sfx.play('tick');
  best.scrollIntoView({ block: 'nearest' });
  link.send({ t: 'lobby:select', game: best.dataset.id });
}
function startFromRemote() {
  if (!S.players.some((p) => p.connected)) return toast('📱 Scanne le QR code avec un téléphone pour pouvoir jouer !');
  sfx.play('pop');
  link.send({ t: 'lobby:start' });
}
function passVip() {
  if (S.players.filter((p) => p.connected).length < 2) return toast('Il faut au moins 2 joueurs connectés pour passer le rôle de VIP.');
  link.send({ t: 'vip:transfer' });
}
// Retour / Échap pendant une partie : une première pression demande confirmation, la seconde arrête la partie.
let quitAt = 0;
function askQuit() {
  const now = Date.now();
  if (now - quitAt < 3000) {
    quitAt = 0;
    link.send({ t: 'game:quit' });
  } else {
    quitAt = now;
    toast('↩ Appuie encore sur Retour pour arrêter la partie');
  }
}
// Appelé par l'appli Android (touche Retour de la télécommande) : vrai si la page a géré l'appui.
window.ppBack = () => {
  if (S.mode === 'lobby') return false;
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  return true;
};

function toggleHelp() {
  const ex = $('#helpov');
  if (ex) return ex.remove();
  const d = document.createElement('div');
  d.id = 'helpov';
  d.className = 'help-ov';
  d.innerHTML = `<div class="card"><div class="h1">📺 Afficher le jeu sur la TV</div>
    <h3>1. Navigateur de la TV (le plus simple)</h3><div>Ouvre l'adresse <b>${esc(location.origin.replace('localhost', S.info.lan?.[0] ?? 'localhost'))}/tv</b> dans le navigateur de la smart TV.</div>
    <h3>2. Câble HDMI</h3><div>Branche l'ordinateur à la TV, étends l'écran, ouvre cette page et appuie sur <b>F</b> (plein écran).</div>
    <h3>3. Chromecast / Google TV</h3><div>Dans Chrome : menu ⋮ → <b>Enregistrer, partager et caster</b> → <b>Caster…</b> → choisis la TV (onglet).</div>
    <h3>4. AirPlay (Apple TV, TV compatible)</h3><div>Mac : Centre de contrôle → <b>Recopie de l'écran</b>.</div>
    <h3>5. Windows sans fil (Miracast)</h3><div>Touches <b>Windows + K</b> → choisis la TV.</div>
    <div class="sub" style="margin-top:1rem">Les téléphones (Android et iPhone) se connectent en scannant le QR code — même Wi-Fi que l'ordinateur. Appuie sur H pour fermer cette aide.</div></div>`;
  d.addEventListener('click', () => d.remove());
  document.body.appendChild(d);
}
function toggleFs() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
function toggleMute() {
  sfx.setMuted(!sfx.muted);
  $('#bsnd').textContent = sfx.muted ? '🔇' : '🔊';
}
$('#bfs').addEventListener('click', toggleFs);
// Quitter l'application (version Android TV) : sans cela, elle continue de tourner en arrière plan.
// Depuis la TV (bouton ⏻ ou touche Q) il faut confirmer en appuyant deux fois ; depuis le téléphone du VIP, la confirmation est déjà faite.
let quitAsk = 0;
function quitApp(confirmed = false) {
  const bridge = window.PopPartyApp;
  if (!bridge?.quit) return toast('Cet écran tourne dans un navigateur : ferme simplement l’onglet pour l’arrêter.');
  const now = Date.now();
  if (!confirmed && now - quitAsk > 3000) {
    quitAsk = now;
    return toast('⏻ Appuie encore pour quitter Pop Party');
  }
  quitAsk = 0;
  toast('👋 À bientôt ! Pop Party s’arrête…');
  setTimeout(() => bridge.quit(), 700);
}
if (window.PopPartyApp?.quit) $('#bquit').classList.remove('hide');
$('#bquit').addEventListener('click', () => quitApp());
$('#blite').addEventListener('click', toggleLite);
$('#blite').style.opacity = LITE ? 1 : 0.35;
if (LITE) $('#blite').title = 'Mode léger activé — cliquer (ou L) pour le désactiver';
$('#bhelp').addEventListener('click', toggleHelp);
$('#bsnd').addEventListener('click', toggleMute);
function toggleMusic() {
  music.setEnabled(!music.enabled);
  $('#bmus').style.opacity = music.enabled ? 1 : 0.35;
  if (music.enabled) { sfx.unlock(); music.play(GAME_MUSIC[S.game] ?? 'lobby'); }
}
$('#bmus').addEventListener('click', toggleMusic);
$('#bmus').style.opacity = music.enabled ? 1 : 0.35;
$('#bsnd').textContent = sfx.muted ? '🔇' : '🔊';

startTicker();
