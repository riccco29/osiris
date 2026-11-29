import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('spy', `
.sp{height:100%;display:flex;flex-direction:column;gap:1rem}
.sp .top{text-align:center}
.sp .cards{flex:1;min-height:0;display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-content:center}
.sp .pc{width:15rem;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.8rem .6rem;border-radius:1.2rem;background:rgba(255,255,255,.07);border:3px solid transparent;transition:all .3s;position:relative}
.sp .pc.cur{border-color:var(--teal);background:#2ec4b622;transform:scale(1.06);box-shadow:0 0 2rem #2ec4b655}
.sp .pc.out{opacity:.4;filter:grayscale(1)}
.sp .pc .nm{font-weight:900;font-size:1.2rem}
.sp .clues{display:flex;flex-direction:column;gap:.25rem;align-items:center;min-height:5.4rem}
.sp .clue{background:var(--teal);color:#06302c;font-weight:900;border-radius:99px;padding:.1rem .9rem;font-size:1.3rem;animation:pop .3s}
.sp .clue.old{background:#ffffff26;color:#fff;font-size:1.05rem}
.sp .rb{background:#000a;border-radius:99px;padding:.1rem .7rem;font-size:.95rem;font-weight:800}
.sp .vt{position:absolute;top:-.6rem;right:.3rem;background:var(--pink);border-radius:99px;padding:0 .6rem;font-size:1.3rem;font-weight:900}
.sp .ck{position:absolute;top:-.4rem;left:.4rem;font-size:1.6rem}
.sp .words{display:flex;gap:2rem;justify-content:center}
.sp .wd{background:var(--card);border-radius:1.2rem;padding:.8rem 2rem;font-size:2.4rem;font-weight:900;text-align:center}
.sp .wd small{display:block;font-size:1rem;color:var(--mut)}
.spp-word{background:linear-gradient(160deg,#1f7a73,#144d49);border:2px solid var(--teal);border-radius:1.4rem;text-align:center;padding:1rem}
.spp-word .w{font-size:2.6rem;font-weight:900}
.spp-clues{display:flex;flex-direction:column;gap:.3rem}
.spp-clues .r{display:flex;align-items:center;gap:.5rem;font-weight:800;background:rgba(255,255,255,.07);border-radius:.8rem;padding:.3rem .6rem}
.spp-clues .r.out{opacity:.4}
`);

let root;
let key = '';
const TYPE = { civ: '🙂 Civil', und: '🕵️ Imposteur', white: '❓ Mr White' };

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="sp" id="sp"></div>';
      root = $('#sp', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const cards = `<div class="cards">${v.players
        .map((pl) => {
          const p = pm[pl.id];
          const cnt = v.counts?.[pl.id];
          return `<div class="pc ${pl.id === v.cur && v.phase === 'clues' ? 'cur' : ''} ${pl.alive ? '' : 'out'}">${cnt ? `<span class="vt">${cnt} 🗳️</span>` : ''}${v.phase === 'vote' && v.voted?.includes(pl.id) ? '<span class="ck">✅</span>' : ''}
            ${avatarHTML(p, 'xl')}<div class="nm">${esc(p?.name ?? '')}</div>
            <div class="clues">${pl.clues.map((c, i) => `<span class="clue ${i < pl.clues.length - 1 ? 'old' : ''}">${esc(c)}</span>`).join('')}</div>
            ${pl.role ? `<span class="rb">${TYPE[pl.role]}</span>` : ''}</div>`;
        })
        .join('')}</div>`;
      let top;
      switch (v.phase) {
        case 'reveal':
          top = `<div class="h1">🕵️ Découvre ton mot secret !</div><div class="h3 sub">Regarde ton téléphone. Un joueur a un mot différent…</div>`;
          break;
        case 'clues':
          top = `<div class="h2">Tour d’indices n°${v.round} — <span style="color:var(--teal)">${esc(pm[v.cur]?.name ?? '')}</span>, donne un indice en UN mot !</div><div class="h2">${cdHTML(v.deadline)}</div>`;
          break;
        case 'discuss':
          top = `<div class="h1">💬 Débattez ! Qui est l’imposteur ?</div><div class="h2">${cdHTML(v.deadline)}</div><div class="pill" style="font-size:1.2rem">⏭ ${v.skip}/${v.need} veulent voter</div>`;
          break;
        case 'vote':
          top = `<div class="h1">🗳️ Votez pour éliminer un suspect</div><div class="h2">${cdHTML(v.deadline)}</div>`;
          break;
        case 'result':
          top = v.out ? `<div class="h1">${esc(pm[v.out]?.name ?? '')} est éliminé(e) !</div><div class="h2">C’était ${TYPE[v.outRole]}</div>` : '<div class="h1">⚖️ Égalité : personne n’est éliminé</div>';
          break;
        case 'guess':
          top = `<div class="h1">❓ ${esc(pm[v.out]?.name ?? '')} était Mr White !</div><div class="h2">Il a une chance de deviner le mot des civils…</div>`;
          break;
        case 'end':
          top = `<div class="h1">${{ civ: '🙂 Les civils ont gagné !', imp: '🕵️ Les imposteurs ont gagné !', white: '❓ Mr White a deviné le mot !' }[v.winner]}</div>
            <div class="words"><div class="wd"><small>Mot des civils</small>${esc(v.words.civ)}</div><div class="wd"><small>Mot de l’imposteur</small>${esc(v.words.und)}</div></div>`;
          break;
        default:
          top = '';
      }
      setHTML(root, `${['clues', 'discuss', 'vote', 'guess'].includes(v.phase) ? barHTML(v.t0, v.deadline) : ''}<div class="top col gap1">${top}</div>${cards}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="spp" style="overflow-y:auto"></div>';
      root = $('#spp', el);
      key = '';
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = v.me;
      const wordBox = `<div class="spp-word"><div class="sub">${v.word ? 'Ton mot secret' : 'Tu es…'}</div><div class="w">${v.word ? esc(v.word) : '❓ MR WHITE'}</div>${v.word ? '' : '<div class="sub">Tu n’as pas de mot : écoute les indices et bluffe !</div>'}</div>`;
      const clues = `<div class="spp-clues">${v.players.map((x) => `<div class="r ${x.alive ? '' : 'out'}">${avatarHTML(pm[x.id], 'sm')}<b>${esc(pm[x.id]?.name ?? '')}</b><span style="margin-left:auto;text-align:right">${esc(x.clues.join(' · ')) || '…'}</span></div>`).join('')}</div>`;
      const timer = ['clues', 'discuss', 'vote', 'guess'].includes(v.phase) ? `<div class="row" style="justify-content:space-between"><b>${v.phase === 'clues' ? 'Indices' : v.phase === 'discuss' ? 'Débat' : v.phase === 'vote' ? 'Vote' : 'Dernière chance'}</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}` : '';
      const k = `${v.phase}${v.round}${v.cur}${v.alive}${v.skipped}${v.mine}${v.isOut}${v.players.map((x) => x.clues.length).join('')}`;
      if (k === key) {
        const bar = $('.cdbar', root);
        if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
        return;
      }
      key = k;
      let body = '';
      switch (v.phase) {
        case 'reveal':
          body = `${wordBox}<div class="sub tc">🤫 Ne le dis à personne ! Prépare un indice qui ne trahit pas ton mot.</div>`;
          break;
        case 'clues':
          body = v.cur === me
            ? `<div class="h2 tc" style="color:var(--teal)">À toi de jouer !</div><div class="sub tc">Donne un indice d’UN seul mot.</div><input class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="ci" maxlength="22" autocomplete="off" placeholder="Ton indice…"><button class="btn block xl" id="cs" style="--c:var(--teal)">Envoyer 🕵️</button>${wordBox}`
            : `<div class="h3 tc">${esc(pm[v.cur]?.name ?? '')} réfléchit<span class="dots"></span></div>${wordBox}${clues}`;
          break;
        case 'discuss':
          body = `${wordBox}${clues}${v.alive ? `<button class="btn block xl ${v.skipped ? 'sel' : ''}" id="skip" style="--c:var(--blue)">${v.skipped ? '✅ Prêt à voter' : '⏭ Passer au vote'}</button>` : ''}`;
          break;
        case 'vote':
          body = v.alive
            ? `<div class="h3 tc">🗳️ Qui est l’imposteur ?</div><div class="wp-pick" style="display:grid;grid-template-columns:1fr 1fr;gap:.5rem">${v.players.filter((x) => x.alive && x.id !== me).map((x) => `<button data-id="${x.id}" class="btn ghost ${v.mine === x.id ? 'sel' : ''}" style="justify-content:flex-start">${avatarHTML(pm[x.id], 'sm')} ${esc(pm[x.id]?.name ?? '')}</button>`).join('')}</div>`
            : '<div class="res-card"><div style="font-size:3rem">💀</div><div class="h3">Éliminé — les autres votent</div></div>';
          break;
        case 'result':
          body = `<div class="res-card"><div style="font-size:4rem">${v.isOut ? '😵' : v.out ? '⚖️' : '🤝'}</div><div class="h2">${v.out ? `${esc(pm[v.out]?.name ?? '')} éliminé(e)` : 'Égalité, personne ne part'}</div>${v.out ? `<div class="pill">${TYPE[v.outRole]}</div>` : ''}</div>`;
          break;
        case 'guess':
          body = v.isOut
            ? `<div class="h2 tc">❓ Tu es démasqué(e) !</div><div class="sub tc">Devine le mot des civils pour gagner quand même !</div><input class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="gi" maxlength="30" autocomplete="off" placeholder="Le mot des civils…"><button class="btn block xl" id="gs" style="--c:var(--pink)">Deviner 🎯</button>`
            : `<div class="res-card"><div style="font-size:4rem">🤞</div><div class="h2">Mr White tente de deviner…</div></div>`;
          break;
        case 'end':
          body = `<div class="res-card"><div style="font-size:4.5rem">${v.winner === 'civ' ? '🙂' : v.winner === 'white' ? '❓' : '🕵️'}</div><div class="h1" style="font-size:2rem">${{ civ: 'Les civils gagnent !', imp: 'Les imposteurs gagnent !', white: 'Mr White gagne !' }[v.winner]}</div><div class="card">Civils : <b>${esc(v.words.civ)}</b><br>Imposteur : <b>${esc(v.words.und)}</b></div><div class="pill">Tu étais ${TYPE[v.role]}</div></div>`;
          break;
        default:
      }
      setHTML(root, `${timer}${body}`);
      const send = (a, id) => { const i = $(id, root); if (i?.value.trim()) { ctx.vibrate(20); ctx.send({ a, text: i.value.trim() }); } };
      $('#cs', root)?.addEventListener('click', () => send('clue', '#ci'));
      $('#ci', root)?.addEventListener('keydown', (e) => e.key === 'Enter' && send('clue', '#ci'));
      $('#gs', root)?.addEventListener('click', () => send('guess', '#gi'));
      $('#gi', root)?.addEventListener('keydown', (e) => e.key === 'Enter' && send('guess', '#gi'));
      $('#skip', root)?.addEventListener('click', () => ctx.send({ a: 'skip' }));
      $$('button[data-id]', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); ctx.send({ a: 'vote', id: b.dataset.id }); }));
      $('#ci', root)?.focus();
    },
  },
};
