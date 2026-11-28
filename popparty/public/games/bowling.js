import { $, esc, setHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

injectCSS('bowling', `
.bw{height:100%;display:grid;grid-template-columns:minmax(0,26rem) minmax(0,1fr);gap:1.4rem}
.bw .lane{min-height:0;display:flex;align-items:center;justify-content:center}
.bw canvas{height:100%;max-width:100%;aspect-ratio:3/5;border-radius:1.4rem;background:#0b0a1e}
.bw .side{display:flex;flex-direction:column;gap:.8rem;min-width:0;justify-content:center}
.bw .sb{display:flex;flex-direction:column;gap:.5rem}
.bw .row2{display:grid;gap:.25rem;align-items:stretch;padding:.4rem;border-radius:1rem;background:#ffffff0f;border-left:.5rem solid var(--c)}
.bw .row2.act{outline:.2rem solid var(--yel);background:#ffd16622}
.bw .who{display:flex;align-items:center;gap:.5rem;font-weight:900}
.bw .fr{display:grid;gap:.25rem}
.bw .fc{background:#ffffff14;border-radius:.5rem;text-align:center;min-width:0;padding:.15rem 0}
.bw .fc .rl{display:flex;justify-content:flex-end;gap:.25rem;padding:0 .3rem;font-weight:900;font-size:1.15rem;min-height:1.5rem;color:var(--yel)}
.bw .fc .tt{font-weight:900;font-size:1.5rem}
.bw .fc.cur{outline:.15rem solid var(--teal)}
.bw .big{font-size:2.2rem;font-weight:900;text-align:center}
.bwp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.bwp .mt{position:relative;height:3.6rem;border-radius:99px;background:#ffffff18;overflow:hidden}
.bwp .mt .zone{position:absolute;top:0;bottom:0;background:#06d6a055}
.bwp .mt .mk{position:absolute;top:0;bottom:0;width:.9rem;margin-left:-.45rem;border-radius:99px;background:var(--yel);box-shadow:0 0 1.2rem var(--yel)}
.bwp .mt .ctr{position:absolute;top:0;bottom:0;left:50%;border-left:.15rem dashed #fff6}
.bwp .go{flex:1;min-height:6rem;border:0;border-radius:2rem;font-size:2rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#3a86ff,#1d4ed8);box-shadow:0 .5rem 0 #12318a;touch-action:manipulation}
.bwp .go:active{transform:translateY(.4rem);box-shadow:none}
.bwp .go:disabled{opacity:.35}
.bwp .pins{display:flex;flex-direction:column;align-items:center;gap:.3rem;line-height:1}
.bwp .pins div{display:flex;gap:.3rem}
.bwp .pins i{display:inline-block;width:1.1rem;height:1.9rem;border-radius:50%;background:#fff;border-top:.3rem solid #e63946;opacity:.18}
.bwp .pins i.up{opacity:1}
`);

let root;
let cv;
let g;
let raf = 0;
let last = null;
let mode = 'tv';

const PINS = [[0, 0], [-0.07, 0.11], [0.07, 0.11], [-0.14, 0.22], [0, 0.22], [0.14, 0.22], [-0.21, 0.33], [-0.07, 0.33], [0.07, 0.33], [0.21, 0.33]];
const tri = (t, p) => {
  const u = (((t % (2 * p)) + 2 * p) % (2 * p)) / p;
  return u < 1 ? u : 2 - u;
};

function symbols(rolls, last) {
  const out = [];
  rolls.forEach((r, i) => {
    let s;
    if (i === 0) s = r === 10 ? 'X' : r === 0 ? '-' : String(r);
    else {
      const p = rolls[i - 1];
      const afterReset = !last ? false : (i === 1 && rolls[0] === 10) || (i === 2 && (rolls[1] === 10 || rolls[0] + rolls[1] === 10));
      if (!last) s = p + r === 10 ? '/' : r === 0 ? '-' : String(r);
      else if (afterReset) s = r === 10 ? 'X' : r === 0 ? '-' : String(r);
      else s = p + r === 10 ? '/' : r === 0 ? '-' : String(r);
    }
    out.push(s);
  });
  return out;
}

function drawLane(v) {
  if (!g) return;
  const W = 600;
  const H = 1000;
  g.clearRect(0, 0, W, H);
  // piste
  const lg = g.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, '#d79a4a');
  lg.addColorStop(1, '#a8702c');
  g.fillStyle = '#16122e';
  g.fillRect(0, 0, W, H);
  g.fillStyle = lg;
  g.fillRect(40, 0, 520, H);
  g.fillStyle = '#000a';
  g.fillRect(0, 0, 40, H);
  g.fillRect(560, 0, 40, H);
  g.strokeStyle = '#ffffff30'; g.lineWidth = 3;
  for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(40 + (520 / 8) * i, 0); g.lineTo(40 + (520 / 8) * i, H); g.stroke(); }
  g.fillStyle = '#ffffff55';
  for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(300 + (i - 3) * 60, 780 - Math.abs(i - 3) * 20); g.lineTo(300 + (i - 3) * 60 - 12, 800 - Math.abs(i - 3) * 20); g.lineTo(300 + (i - 3) * 60 + 12, 800 - Math.abs(i - 3) * 20); g.closePath(); g.fill(); }
  if (!v) return;
  const px = (x) => 300 + x * 520;
  const py = (y) => 330 - y * 620;
  const now = clock.now();
  const rt = v.phase === 'roll' && v.rollAt ? now - v.rollAt : 0;
  const hitT = 1150;
  // quilles
  for (let i = 0; i < 10; i++) {
    const st = v.stand[i];
    const kn = v.knocked.includes(i);
    if (!st && !kn) continue;
    let ox = 0;
    let oy = 0;
    let alpha = 1;
    let rot = 0;
    if (kn && v.phase === 'roll') {
      if (rt > hitT) {
        const k = Math.min(1, (rt - hitT) / 600);
        const dir = PINS[i][0] >= 0 ? 1 : -1;
        ox = dir * k * (40 + (i % 3) * 25);
        oy = -k * (60 + (i % 4) * 20);
        rot = dir * k * 1.6;
        alpha = 1 - k * 0.85;
      }
    } else if (kn) continue;
    g.save();
    g.globalAlpha = alpha;
    g.translate(px(PINS[i][0]) + ox, py(PINS[i][1]) + oy);
    g.rotate(rot);
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(0, 0, 16, 30, 0, 0, 7); g.fill();
    g.fillStyle = '#e63946';
    g.fillRect(-12, -10, 24, 7);
    g.restore();
  }
  // boule
  if (v.phase === 'roll' && v.aim != null) {
    const gutter = Math.abs(v.aim * 0.5) > 0.46;
    const k = Math.min(1, rt / hitT);
    const bx = px(v.aim * 0.5) + (gutter ? Math.sign(v.aim) * 18 * k : 0);
    const by = 930 - k * (930 - 360) + (rt > hitT ? -(Math.min(1, (rt - hitT) / 500)) * 200 : 0);
    const al = rt > hitT + 500 ? Math.max(0, 1 - (rt - hitT - 500) / 400) : 1;
    g.save();
    g.globalAlpha = al;
    g.fillStyle = '#1d3557';
    g.beginPath(); g.arc(bx, by, 26 - k * 6, 0, 7); g.fill();
    g.fillStyle = '#fff6'; g.beginPath(); g.arc(bx - 8, by - 9, 6, 0, 7); g.fill();
    g.restore();
    if (rt > hitT + 300) {
      const n = v.knocked.length;
      const before = v.stand.filter(Boolean).length + n;
      g.font = '900 120px system-ui'; g.textAlign = 'center'; g.fillStyle = n === 0 ? '#ff4d6d' : n === before ? '#ffd166' : '#fff';
      g.strokeStyle = '#000a'; g.lineWidth = 10;
      const txt = n === 0 ? (gutter ? 'GOUTTIÈRE' : 'RATÉ') : n === before ? (before === 10 ? 'STRIKE !' : 'SPARE !') : String(n);
      g.font = `900 ${txt.length > 5 ? 90 : 130}px system-ui`;
      g.strokeText(txt, 300, 620);
      g.fillText(txt, 300, 620);
    }
  } else if (v.phase !== 'roll') {
    g.fillStyle = '#1d3557';
    g.beginPath(); g.arc(300, 930, 26, 0, 7); g.fill();
  }
}

function tvLoop() {
  raf = requestAnimationFrame(tvLoop);
  drawLane(last);
}

function phoneLoop() {
  raf = requestAnimationFrame(phoneLoop);
  if (!last || !root) return;
  const v = last;
  const dt = clock.now() - v.t0;
  const mkA = $('#bwma', root);
  const mkP = $('#bwmp', root);
  if (v.stage === 'aim' && mkA) mkA.style.left = `${tri(dt, v.periods[0]) * 100}%`;
  if (v.stage === 'pow' && mkP) mkP.style.left = `${tri(dt, v.periods[1]) * 100}%`;
}

export default {
  tv: {
    mount(el) {
      mode = 'tv';
      el.innerHTML = '<div class="bw"><div class="lane"><canvas id="bwc" width="600" height="1000"></canvas></div><div class="side" id="bws"></div></div>';
      cv = $('#bwc', el);
      g = cv.getContext('2d');
      root = el;
      last = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(tvLoop);
    },
    unmount() {
      cancelAnimationFrame(raf);
      g = null;
    },
    update(v, ctx) {
      last = v;
      const pm = ctx.pmap;
      const cols = `repeat(${v.N}, 1fr)`;
      const rows = v.ids.map((id) => {
        const cells = Array.from({ length: v.N }, (_, f) => {
          const r = v.fr[id][f];
          const s = symbols(r, f === v.N - 1);
          return `<div class="fc ${v.cur === id && v.f === f ? 'cur' : ''}"><div class="rl">${s.map((x) => `<span>${x}</span>`).join('') || '&nbsp;'}</div><div class="tt">${v.sc[id][f] ?? '·'}</div></div>`;
        }).join('');
        const tot = [...v.sc[id]].reverse().find((x) => x != null) ?? 0;
        return `<div class="row2 ${v.cur === id ? 'act' : ''}" style="--c:${pm[id]?.color}"><div class="who">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}<span style="margin-left:auto;font-size:1.8rem">${tot}</span></div><div class="fr" style="grid-template-columns:${cols}">${cells}</div></div>`;
      }).join('');
      const say = v.phase === 'roll' ? '🎳 La boule est partie…' : v.stage === 'aim' ? `${esc(pm[v.cur]?.name ?? '')} vise…` : `${esc(pm[v.cur]?.name ?? '')} dose la puissance…`;
      setHTML($('#bws', root), `<div class="pill" style="align-self:flex-start">🎳 Frame ${Math.min(v.N, v.f + 1)} / ${v.N}</div><div class="sb">${rows}</div><div class="big">${say}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      mode = 'phone';
      el.innerHTML = '<div class="bwp" id="bwp"></div>';
      root = $('#bwp', el);
      last = null;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(phoneLoop);
      root.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.go');
        if (!b || b.disabled) return;
        e.preventDefault();
        ctx.vibrate(30);
        ctx.send({ a: 'lock' });
      });
    },
    unmount() {
      cancelAnimationFrame(raf);
    },
    update(v, ctx) {
      last = v;
      const me = ctx.me.id;
      const mine = v.cur === me && v.phase !== 'roll';
      const tot = [...v.sc[me]].reverse().find((x) => x != null) ?? 0;
      const standing = v.stand;
      const rowsP = [[0], [1, 2], [3, 4, 5], [6, 7, 8, 9]].map((r) => `<div>${r.map((i) => `<i class="${standing[i] ? 'up' : ''}"></i>`).join('')}</div>`).join('');
      setHTML(root, `<div class="row" style="justify-content:space-between"><b>🎳 Frame ${Math.min(v.N, v.f + 1)}/${v.N}</b><span class="pill">${tot} pts</span></div>
        ${mine ? barHTML(v.t0, v.deadline) : ''}
        <div class="tc h3">${v.phase === 'roll' ? (v.cur === me ? 'Boule lancée !' : 'Boule lancée…') : mine ? (v.stage === 'aim' ? '1/2 — Touche pour VISER (zone verte = la poche)' : '2/2 — Touche pour la PUISSANCE (zone verte)') : `${esc(ctx.pmap[v.cur]?.name ?? '')} joue…`}</div>
        <div class="pins">${rowsP}</div>
        <div class="mt" style="display:${v.stage === 'aim' || v.stage === 'roll' ? 'block' : 'none'}"><div class="zone" style="left:44%;width:12%"></div><div class="ctr"></div><div class="mk" id="bwma" style="left:${v.aim != null ? (v.aim + 1) * 50 : 50}%"></div></div>
        <div class="mt" style="display:${v.stage === 'pow' || (v.stage === 'roll' && v.pow != null) ? 'block' : 'none'}"><div class="zone" style="left:75%;width:20%"></div><div class="mk" id="bwmp" style="left:${v.pow != null ? v.pow * 100 : 0}%"></div></div>
        <button class="go" ${mine ? '' : 'disabled'}>${mine ? (v.stage === 'aim' ? '🎯 VISER' : '💪 LANCER') : '…'}</button>`);
    },
  },
};
