import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

const ROLES = {
  loup: ['🐺', 'Loup-garou', 'Chaque nuit, avec les autres loups, tu dévores un villageois. Le jour, fais semblant d’être innocent !'],
  villageois: ['👨‍🌾', 'Villageois', 'Tu n’as aucun pouvoir. Débusque les loups pendant le jour et vote pour les éliminer.'],
  voyante: ['🔮', 'Voyante', 'Chaque nuit, découvre si un joueur est un loup-garou. Utilise ce savoir avec prudence.'],
  sorciere: ['🧙‍♀️', 'Sorcière', 'Une potion de vie pour sauver la victime des loups, une potion de mort pour éliminer quelqu’un. Une fois chacune.'],
  chasseur: ['🏹', 'Chasseur', 'Si tu meurs, tu emportes immédiatement un joueur de ton choix avec toi.'],
};
const CAUSE = { loups: 'dévoré(e) par les loups', poison: 'empoisonné(e)', vote: 'éliminé(e) par le village', chasseur: 'abattu(e) par le chasseur' };

injectCSS('wolf', `
.wf{height:100%;display:flex;flex-direction:column;gap:1rem;transition:background .6s}
.wf.night{background:radial-gradient(circle at 50% 20%,#1d2a6b55,transparent 60%)}
.wf .main{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;text-align:center}
.wf .big-e{font-size:8rem;line-height:1;animation:pulse 2.4s infinite}
.wf .grid{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;min-height:11rem}
.wf .pc{position:relative;display:flex;flex-direction:column;align-items:center;gap:.2rem;width:9rem;font-weight:800;transition:all .5s}
.wf .pc.dead{opacity:.45;filter:grayscale(.9)}
.wf .pc.dead::after{content:'💀';position:absolute;top:-.5rem;right:.8rem;font-size:2rem}
.wf .pc .rb{background:#000a;border-radius:99px;padding:.1rem .6rem;font-size:.95rem}
.wf .pc .vt{position:absolute;top:-.6rem;left:.3rem;background:var(--pink);border-radius:99px;padding:0 .6rem;font-size:1.3rem;font-weight:900;animation:pop .3s}
.wf .pc .ck{position:absolute;top:-.3rem;right:.8rem;font-size:1.6rem}
.wf .comp{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center}
.wf .death{display:flex;align-items:center;gap:1rem;background:#a2334866;border:2px solid var(--pink);border-radius:1.2rem;padding:.6rem 1.4rem;font-size:1.6rem;font-weight:800;animation:pop .4s}
.wf .win{font-size:4.4rem;font-weight:900}
.wp-pick{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}
.wp-pick button{display:flex;align-items:center;gap:.5rem;padding:.5rem;border-radius:1rem;border:3px solid transparent;background:rgba(255,255,255,.1);font-weight:800;font-size:1rem;text-align:left}
.wp-pick button.sel{border-color:var(--yel);background:#ffd16633}
.wp-pick button:disabled{opacity:.3}
.rolecard{display:flex;flex-direction:column;align-items:center;gap:.6rem;text-align:center;padding:1.2rem;border-radius:1.4rem;background:linear-gradient(160deg,#4a3a8a,#241a52);border:2px solid var(--vio)}
.rolecard .e{font-size:5.5rem;line-height:1}
.nightp{margin:auto;text-align:center;display:flex;flex-direction:column;gap:.8rem;align-items:center}
`);

let root;
let key = '';
const rname = (r) => `${ROLES[r][0]} ${ROLES[r][1]}`;
const pName = (pm, id) => esc(pm[id]?.name ?? '?');

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="wf" id="wf"></div>';
      root = $('#wf', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      root.classList.toggle('night', v.phase === 'night' || v.phase === 'roles');
      const grid = `<div class="grid">${v.players
        .map((pl) => {
          const p = pm[pl.id];
          const cnt = v.phase === 'lynch' && v.counts ? v.counts[pl.id] : 0;
          const voted = v.phase === 'vote' && v.voted?.includes(pl.id);
          return `<div class="pc ${pl.dead ? 'dead' : ''}">${cnt ? `<span class="vt">${cnt} 🗳️</span>` : ''}${voted ? '<span class="ck">✅</span>' : ''}${avatarHTML(p, 'xl')}<span>${esc(p?.name ?? '')}</span>${pl.dead ? `<span class="rb">${rname(pl.role)}</span>` : ''}</div>`;
        })
        .join('')}</div>`;
      const bar = v.phase !== 'end' && v.phase !== 'dawn' ? `${barHTML(v.t0, v.deadline)}` : '';
      let main;
      switch (v.phase) {
        case 'roles':
          main = `<div class="big-e">🎭</div><div class="h1">Les rôles sont distribués</div><div class="h3 sub">Regarde ton téléphone… et ne montre ton écran à personne !</div>
            <div class="comp">${v.comp.map((c) => `<span class="pill" style="font-size:1.3rem">${ROLES[c.r][0]} ${c.n > 1 ? c.n + '× ' : ''}${ROLES[c.r][1]}</span>`).join('')}</div>`;
          break;
        case 'night': {
          const t = { voyante: ['🔮', 'La voyante se réveille…', 'Elle désigne un joueur pour découvrir son identité.'], loups: ['🐺', 'Les loups-garous se réveillent…', 'Ils choisissent une victime en silence.'], sorciere: ['🧙‍♀️', 'La sorcière se réveille…', 'Elle décide d’utiliser (ou non) ses potions.'] }[v.sub];
          main = `<div class="sub h3">🌙 Nuit ${v.night} — le village s’endort, fermez les yeux</div><div class="big-e">${t[0]}</div><div class="h1">${t[1]}</div><div class="h3 sub">${t[2]}</div>`;
          break;
        }
        case 'dawn':
        case 'lynch': {
          const lines = (v.deaths ?? []).map((d) => `<div class="death">${avatarHTML(pm[d.id], 'lg')}<span><b>${pName(pm, d.id)}</b> — ${rname(d.role)}<br><small class="sub">${CAUSE[d.cause]}</small></span></div>`).join('');
          if (v.phase === 'dawn') main = `<div class="big-e">${v.hunterShot ? '🏹' : (v.deaths ?? []).length ? '💀' : '☀️'}</div><div class="h1">${v.hunterShot ? 'Le chasseur a tiré !' : (v.deaths ?? []).length ? 'Le village se réveille… avec des absents' : 'Personne n’est mort cette nuit 😴'}</div>${lines}`;
          else main = `<div class="big-e">⚖️</div><div class="h1">${v.noLynch ? 'Égalité : personne n’est éliminé' : 'Le village a tranché !'}</div>${lines}`;
          break;
        }
        case 'hunter':
          main = `<div class="big-e">🏹</div><div class="h1">${pName(pm, v.hunter)} était le chasseur !</div><div class="h3 sub">Il tire une dernière balle…</div>`;
          break;
        case 'discuss':
          main = `<div class="sub h3">☀️ Jour ${v.night}</div><div class="big-e">💬</div><div class="h1">Discutez ! Qui est le loup ?</div><div class="h2">${cdHTML(v.deadline)}</div><div class="pill" style="font-size:1.2rem">⏭ ${v.skip} / ${v.need} veulent passer au vote</div>`;
          break;
        case 'vote':
          main = `<div class="big-e">🗳️</div><div class="h1">Votez pour éliminer un suspect !</div><div class="h2">${cdHTML(v.deadline)}</div>`;
          break;
        case 'end':
          main = `<div class="big-e">${v.winner === 'village' ? '🏡' : '🐺'}</div><div class="win">${v.winner === 'village' ? 'Le village a gagné !' : 'Les loups-garous ont gagné !'}</div>
            <div class="grid">${v.players.map((pl) => `<div class="pc ${pl.dead ? 'dead' : ''}">${avatarHTML(pm[pl.id], 'lg')}<span>${esc(pm[pl.id]?.name ?? '')}</span><span class="rb">${rname(v.roles[pl.id])}</span></div>`).join('')}</div>`;
          break;
        default:
          main = '';
      }
      setHTML(root, `${bar}<div class="main">${main}</div>${v.phase === 'end' ? '' : grid}`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap2" id="wfp" style="overflow-y:auto"></div>';
      root = $('#wfp', el);
      key = '';
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const me = ctx.me?.id;
      const badge = `<div class="row" style="justify-content:space-between"><b>${rname(v.role)}${v.alive ? '' : ' 💀'}</b><span class="h3">${['roles', 'night', 'hunter', 'end', 'dawn', 'lynch'].includes(v.phase) ? '' : cdHTML(v.deadline)}</span></div>${['end', 'dawn', 'lynch'].includes(v.phase) ? '' : barHTML(v.t0, v.deadline)}`;
      const alivePicks = (filter, selId, disabledIds = []) => `<div class="wp-pick">${v.players.filter((x) => !x.dead && x.id !== me && filter(x)).map((x) => `<button data-id="${x.id}" class="${selId === x.id ? 'sel' : ''}" ${disabledIds.includes(x.id) ? 'disabled' : ''}>${avatarHTML(pm[x.id], 'sm')}<span>${pName(pm, x.id)}</span></button>`).join('')}</div>`;
      const bindPicks = (fn) => $$('.wp-pick button', root).forEach((b) => (b.onclick = () => { ctx.vibrate(20); fn(b.dataset.id); }));
      const rolesTable = v.roles ? `<div class="card"><div class="sub" style="margin-bottom:.4rem">Rôles</div>${v.players.map((x) => `<div class="row gap1" style="padding:.15rem 0">${avatarHTML(pm[x.id], 'sm')}<b>${pName(pm, x.id)}</b><span style="margin-left:auto">${rname(v.roles[x.id])}${x.dead ? ' 💀' : ''}</span></div>`).join('')}</div>` : '';
      const k = `${v.phase}${v.sub}${v.night}${v.alive}${JSON.stringify([v.seen, v.wolfVotes, v.victim, v.acted, v.mine, v.skipped, v.isHunter, v.deaths?.length, v.players.filter((x) => x.dead).length])}`;
      if (k === key) {
        const bar = $('.cdbar', root);
        if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
        return;
      }
      key = k;
      let body = '';
      switch (v.phase) {
        case 'roles':
          setHTML(root, `<div class="rolecard"><div class="e">${ROLES[v.role][0]}</div><div class="h1" style="font-size:2.2rem">${ROLES[v.role][1]}</div><div style="font-weight:700">${ROLES[v.role][2]}</div>
            ${v.mates ? `<div class="pill">Tes complices : ${v.mates.filter((id) => id !== me).map((id) => esc(pm[id]?.name ?? '')).join(', ') || 'aucun (tu es seul)'}</div>` : ''}</div>
            <div class="sub tc">🤫 Ne montre pas ton écran. La nuit va tomber…</div>`);
          return;
        case 'night':
          if (!v.alive) body = `<div class="nightp"><div style="font-size:3.5rem">💀</div><div class="h3">Tu es mort — observe en silence</div></div>${rolesTable}`;
          else if (v.sub === 'voyante' && v.role === 'voyante') {
            body = v.seen
              ? `<div class="res-card"><div class="sub">Ta vision</div>${avatarHTML(pm[v.seen.id], 'xl')}<div class="h2">${pName(pm, v.seen.id)}</div><div class="h1">${v.seen.wolf ? '🐺 EST UN LOUP !' : '✅ N’est pas un loup'}</div></div>`
              : `<div class="h3 tc">🔮 Qui veux-tu sonder ?</div>${alivePicks(() => true)}`;
          } else if (v.sub === 'loups' && v.role === 'loup') {
            const mine = v.wolfVotes[me];
            body = `<div class="h3 tc">🐺 Qui dévorer cette nuit ?</div>${alivePicks((x) => !v.mates.includes(x.id), mine)}
              <div class="card sub">Votes des loups : ${Object.entries(v.wolfVotes).map(([w, t]) => `${pName(pm, w)} → ${pName(pm, t)}`).join(' • ') || 'aucun'}</div>`;
          } else if (v.sub === 'sorciere' && v.role === 'sorciere') {
            if (v.acted) body = `<div class="res-card"><div style="font-size:4rem">🧪</div><div class="h3">${v.healed ? 'Tu as sauvé la victime !' : v.poisoned ? `Tu as empoisonné ${pName(pm, v.poisoned)}` : 'Tu ne fais rien cette nuit'}</div></div>`;
            else body = `<div class="h3 tc">🧙‍♀️ Cette nuit, les loups ont attaqué…</div>${v.victim ? `<div class="res-card">${avatarHTML(pm[v.victim], 'xl')}<div class="h2">${pName(pm, v.victim)}</div></div>` : '<div class="card tc">Personne</div>'}
              <button class="btn block ${v.potions.heal && v.victim ? '' : 'dis'}" id="heal" style="--c:var(--grn)" ${v.potions.heal && v.victim ? '' : 'disabled'}>💚 Potion de vie ${v.potions.heal ? '' : '(utilisée)'}</button>
              ${v.potions.poison ? '<div class="sub tc">…ou une potion de mort :</div>' + alivePicks(() => true) : '<div class="card tc sub">☠️ Potion de mort utilisée</div>'}
              <button class="btn block ghost" id="pass">Ne rien faire</button>`;
          } else body = `<div class="nightp" style="min-height:60%"><div style="font-size:4rem">😴</div><div class="h2">Tu dors…</div><div class="sub">Ferme les yeux, le village s’endort.</div></div>`;
          break;
        case 'dawn':
        case 'lynch':
          body = `<div class="h2 tc">${v.phase === 'dawn' ? '☀️ Le jour se lève' : '⚖️ Le village a voté'}</div>${(v.deaths ?? []).length ? v.deaths.map((d) => `<div class="card tc"><b>${pName(pm, d.id)}</b> est mort(e)<br>${rname(d.role)}<br><small class="sub">${CAUSE[d.cause]}</small></div>`).join('') : `<div class="card tc">${v.noLynch ? 'Égalité : personne n’est éliminé' : 'Personne n’est mort cette nuit 😴'}</div>`}${v.roles ? rolesTable : ''}`;
          break;
        case 'hunter':
          body = v.isHunter ? `<div class="h2 tc">🏹 Tu es mort… emporte quelqu’un !</div>${alivePicks(() => true)}` : `<div class="nightp"><div style="font-size:4rem">🏹</div><div class="h2">Le chasseur tire…</div></div>`;
          break;
        case 'discuss':
          body = `<div class="nightp" style="margin-top:2rem"><div style="font-size:4rem">💬</div><div class="h2">Discutez à voix haute !</div><div class="sub">Accuse, défends-toi, mens… Qui est le loup ?</div></div>
            ${v.alive ? `<button class="btn block xl ${v.skipped ? 'sel' : ''}" id="skip" style="--c:var(--blue)">${v.skipped ? '✅ Prêt à voter' : '⏭ Passer au vote'}</button>` : ''}${v.roles ? rolesTable : ''}`;
          break;
        case 'vote':
          body = v.alive ? `<div class="h3 tc">🗳️ Qui éliminer ?</div>${alivePicks(() => true, v.mine)}<button class="btn block ${v.mine === '' ? 'sel' : 'ghost'}" id="abst">🤷 Je m’abstiens</button>` : `<div class="nightp"><div class="h3">💀 Les vivants votent…</div></div>${rolesTable}`;
          break;
        case 'end':
          body = `<div class="res-card"><div style="font-size:5rem">${v.winner === 'village' ? '🏡' : '🐺'}</div><div class="h1" style="font-size:2rem">${v.winner === 'village' ? 'Le village a gagné !' : 'Les loups ont gagné !'}</div></div>${rolesTable}`;
          break;
        default:
      }
      setHTML(root, `${badge}${body}`);
      const phase = v.phase;
      if (phase === 'night' && v.alive) {
        if (v.sub === 'voyante') bindPicks((id) => ctx.send({ a: 'see', id }));
        if (v.sub === 'loups') bindPicks((id) => ctx.send({ a: 'wolf', id }));
        if (v.sub === 'sorciere') {
          bindPicks((id) => ctx.send({ a: 'poison', id }));
          $('#heal', root)?.addEventListener('click', () => ctx.send({ a: 'heal' }));
          $('#pass', root)?.addEventListener('click', () => ctx.send({ a: 'pass' }));
        }
      } else if (phase === 'hunter') bindPicks((id) => ctx.send({ a: 'shoot', id }));
      else if (phase === 'vote') {
        bindPicks((id) => ctx.send({ a: 'vote', id }));
        $('#abst', root)?.addEventListener('click', () => ctx.send({ a: 'vote', id: null }));
      } else if (phase === 'discuss') $('#skip', root)?.addEventListener('click', () => ctx.send({ a: 'skip' }));
    },
  },
};
