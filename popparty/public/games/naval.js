import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, toast } from '/js/common.js';

const SHIP_COLORS = ['#7a8aa8', '#6c7a96', '#8a96b0', '#5e6c88', '#9aa6be'];

injectCSS('naval', `
.nv{height:100%;display:flex;flex-direction:column;gap:1rem}
.nv .boards{flex:1;min-height:0;display:flex;gap:2rem;justify-content:center;align-items:center}
.nv .bw{display:flex;flex-direction:column;align-items:center;gap:.6rem;height:100%;justify-content:center}
.nv .bw .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.6rem;padding:.2rem 1rem .2rem .3rem;border-radius:99px;background:rgba(255,255,255,.08);border:3px solid transparent}
.nv .bw .who.turn{border-color:var(--yel);background:#ffd16622}
.nvg{display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,1fr);gap:2px;aspect-ratio:1;background:#0d3b66;padding:.35rem;border-radius:.8rem;box-shadow:0 0 0 .3rem #1d70e355,0 1rem 2.5rem #000a}
.nvg .w{position:relative;background:linear-gradient(160deg,#1d6fb8,#124a85);display:flex;align-items:center;justify-content:center;font-size:1em;line-height:1;border-radius:2px}
.nvg .w.sh{background:linear-gradient(160deg,#6b7da0,#4a5a7c)}
.nvg .w.m::after{content:'';width:28%;height:28%;border-radius:50%;background:#cfe8ff;opacity:.85}
.nvg .w.h{background:linear-gradient(160deg,#a33,#611)}
.nvg .w.h::after{content:'💥';font-size:.9em}
.nvg .w.sk{background:linear-gradient(160deg,#444,#222)}
.nvg .w.sk::after{content:'🔥';font-size:.9em}
.nvg .w.last{outline:3px solid var(--yel);z-index:2}
.nvg .w.pv{box-shadow:inset 0 0 0 2px #ffd166}
.nv .log{text-align:center;font-weight:800;font-size:1.6rem;min-height:2.4rem}
.nvp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.nvp .nvg{width:100%;font-size:.85rem}
.nvp .nvg.small{width:55%;align-self:center;font-size:.55rem}
.nvp .ships{display:flex;gap:.3rem;flex-wrap:wrap}
.nvp .ships button{flex:1;min-width:30%;border:2px solid transparent;border-radius:.7rem;padding:.4rem;background:rgba(255,255,255,.1);font-weight:800;font-size:.8rem;color:#fff}
.nvp .ships button.sel{border-color:var(--yel)}
.nvp .ships button.done{background:#1d7a4a88}
`);

let root;
let fleet = [null, null, null, null, null];
let selShip = 0;
let horiz = true;
let lastKey = '';

function cellsOf(s, len) {
  return Array.from({ length: len }, (_, k) => (s.h ? { x: s.x + k, y: s.y } : { x: s.x, y: s.y + k }));
}

function gridHTML(shots, ships, opts = {}) {
  const sunkSet = new Set();
  for (const cs of ships ?? []) for (const c of cs) sunkSet.add(c.y * 10 + c.x);
  const own = opts.own; // Map index -> true (navires visibles)
  let out = '';
  for (let i = 0; i < 100; i++) {
    const s = shots[i];
    const cls = [own?.has(i) ? 'sh' : '', s === 1 ? 'm' : s === 2 ? (sunkSet.has(i) ? 'sk' : 'h') : '', opts.last === i ? 'last' : '', !s && sunkSet.has(i) ? 'sh' : '', opts.preview?.has(i) ? 'pv' : ''].join(' ');
    out += `<div class="w ${cls}" data-i="${i}"></div>`;
  }
  return `<div class="nvg ${opts.small ? 'small' : ''}" style="${opts.style ?? ''}" id="${opts.id ?? ''}">${out}</div>`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="nv" id="nv"></div>';
      root = $('#nv', el);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const [a, b] = v.order;
      const col = (id) => {
        const bd = v.boards[id];
        const last = v.last && v.last.by !== id ? v.last.y * 10 + v.last.x : -1;
        return `<div class="bw"><div class="who ${v.turn === id && v.phase === 'battle' ? 'turn' : ''}">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}${v.phase === 'place' ? (v.ready[id] ? ' ✅ prêt' : ' ⏳') : ''}</div>
          ${gridHTML(bd.shots, bd.ships, { style: 'height:calc(100% - 5rem);', last })}<div class="sub">Flotte de ${esc(pm[id]?.name ?? '')}</div></div>`;
      };
      const head = v.phase === 'place' ? `<div class="h2 tc">🚢 Placez vos navires sur vos téléphones ! ${cdHTML(v.deadline)}</div>` : v.phase === 'over' ? `<div class="h1 tc">🏆 ${esc(pm[v.winner]?.name ?? '')} gagne la bataille !</div>` : `<div class="h2 tc">Au tour de <span style="color:var(--yel)">${esc(pm[v.turn]?.name ?? '')}</span> de tirer ${cdHTML(v.deadline)}</div>`;
      setHTML(root, `${head}${v.phase === 'battle' ? barHTML(v.t0, v.deadline) : ''}<div class="boards">${col(a)}${col(b)}</div><div class="log">${esc(v.log ?? '')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="nvp" id="nvp"></div>';
      root = $('#nvp', el);
      fleet = [null, null, null, null, null];
      selShip = 0;
      horiz = true;
      lastKey = '';
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      if (v.phase === 'place' && !v.ready) {
        const own = new Map();
        fleet.forEach((s, k) => s && cellsOf(s, v.lens[k]).forEach((c) => own.set(c.y * 10 + c.x, k)));
        const k = `place${JSON.stringify(fleet)}${selShip}${horiz}`;
        if (k === lastKey) { const bar = $('.cdbar', root); if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; } return; }
        lastKey = k;
        setHTML(root, `<div class="row" style="justify-content:space-between"><b>Place ta flotte 🚢</b><span class="h3">${cdHTML(v.deadline)}</span></div>${barHTML(v.t0, v.deadline)}
          <div class="ships">${v.lens.map((len, i) => `<button data-s="${i}" class="${selShip === i ? 'sel' : ''} ${fleet[i] ? 'done' : ''}">${v.names[i]} (${len})${fleet[i] ? ' ✓' : ''}</button>`).join('')}</div>
          ${gridHTML(Array(100).fill(0), [], { own: new Set(own.keys()), id: 'mygrid' })}
          <div class="row gap1"><button class="btn sm ghost grow" id="rot">${horiz ? '↔ Horizontal' : '↕ Vertical'}</button><button class="btn sm ghost grow" id="rnd">🎲 Aléatoire</button></div>
          <button class="btn block xl ${fleet.every(Boolean) ? '' : 'dis'}" id="ok" style="--c:var(--teal)" ${fleet.every(Boolean) ? '' : 'disabled'}>✓ Valider ma flotte</button>`);
        $$('.ships button', root).forEach((b) => (b.onclick = () => { selShip = Number(b.dataset.s); lastKey = ''; this.update(v, ctx); }));
        $('#rot', root).onclick = () => { horiz = !horiz; lastKey = ''; this.update(v, ctx); };
        $('#rnd', root).onclick = () => ctx.send({ a: 'random' });
        $('#ok', root).onclick = () => ctx.send({ a: 'ready', fleet: fleet.map((s) => ({ x: s.x, y: s.y, h: s.h })) });
        $$('#mygrid .w', root).forEach((e) => (e.onclick = () => {
          const i = Number(e.dataset.i);
          const len = v.lens[selShip];
          const ns = { x: i % 10, y: Math.floor(i / 10), h: horiz };
          if (horiz) ns.x = Math.min(ns.x, 10 - len); else ns.y = Math.min(ns.y, 10 - len);
          const occupied = new Set();
          fleet.forEach((s, kk) => s && kk !== selShip && cellsOf(s, v.lens[kk]).forEach((c) => occupied.add(c.y * 10 + c.x)));
          if (cellsOf(ns, len).some((c) => occupied.has(c.y * 10 + c.x))) return toast('Les navires ne doivent pas se chevaucher');
          fleet[selShip] = ns;
          ctx.vibrate(15);
          const nx = fleet.findIndex((s) => !s);
          if (nx >= 0) selShip = nx;
          lastKey = '';
          this.update(v, ctx);
        }));
        return;
      }
      lastKey = '';
      const ownSet = new Set();
      (v.fleet ?? []).forEach((s) => cellsOf(s, s.len).forEach((c) => ownSet.add(c.y * 10 + c.x)));
      if (v.phase === 'place') {
        setHTML(root, `<div class="res-card grow"><div style="font-size:4rem">✅</div><div class="h2">Flotte prête !</div><div class="sub">${v.oppReady ? 'Démarrage…' : 'On attend l’adversaire'}<span class="dots"></span></div></div>${gridHTML(v.incoming, [], { own: ownSet, small: true })}`);
        return;
      }
      const last = v.enemy ? -1 : -1;
      const html = `<div class="row" style="justify-content:space-between"><b>${v.phase === 'over' ? (v.winner === ctx.me.id ? '🏆 Victoire !' : '😅 Défaite') : v.mine ? '🎯 À toi de tirer !' : `Tour de ${esc(pm[v.turn]?.name ?? '')}`}</b><span class="h3">${v.phase === 'battle' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'battle' ? barHTML(v.t0, v.deadline) : ''}
        <div class="sub tc">Flotte ennemie — touche une case pour tirer</div>${gridHTML(v.enemy.shots, v.enemy.ships, { id: 'enemy', last })}
        <div class="tc" style="font-weight:800;min-height:1.4rem">${esc(v.log ?? '')}</div><div class="sub tc">Ta flotte</div>${gridHTML(v.incoming, [], { own: ownSet, small: true })}`;
      if (setHTML(root, html)) {
        $$('#enemy .w', root).forEach((e) => (e.onclick = () => {
          if (!v.mine) return;
          const i = Number(e.dataset.i);
          if (v.enemy.shots[i]) return;
          ctx.vibrate(25);
          ctx.send({ a: 'fire', x: i % 10, y: Math.floor(i / 10) });
        }));
      }
    },
  },
};
