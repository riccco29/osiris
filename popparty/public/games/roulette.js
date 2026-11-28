import { $, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('roulette', `
.rl{height:100%;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:1.6rem;align-items:center}
.rl .wheelw{position:relative;height:100%;display:flex;align-items:center;justify-content:center}
.rl .wheelw .pt{position:absolute;top:0;left:50%;margin-left:-1.6rem;z-index:3;font-size:3.2rem;line-height:1;filter:drop-shadow(0 .3rem .3rem #000a)}
.rl canvas{height:96%;max-width:100%;aspect-ratio:1;border-radius:50%;box-shadow:0 0 5rem #ff2e6366,0 .8rem 0 #0006;transition:transform 0s cubic-bezier(.08,.8,.12,1)}
.rl .info{display:flex;flex-direction:column;gap:1rem}
.rl .card{padding:1.6rem 2rem;border-radius:2rem;background:linear-gradient(160deg,#ffffff1c,#ffffff0a);border:.2rem solid #ffffff22}
.rl .card .kind{font-size:1.3rem;font-weight:900;opacity:.85}
.rl .card .txt{font-size:2.6rem;font-weight:800;line-height:1.25;margin-top:.5rem}
.rl .score{display:flex;gap:.7rem;flex-wrap:wrap}
.rl .pr{display:flex;align-items:center;gap:.5rem;padding:.3rem 1rem .3rem .3rem;border-radius:99px;background:#ffffff14;font-weight:900;border-left:.5rem solid var(--c)}
.rl .pr.act{outline:.2rem solid var(--yel);background:#ffd16622}
.rl .big{font-size:2.8rem;font-weight:900;text-align:center}
.rlp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.rlp .card{padding:1rem 1.2rem;border-radius:1.4rem;background:#ffffff14;border:.15rem solid #ffffff22}
.rlp .card .txt{font-size:1.35rem;font-weight:800;line-height:1.3;margin-top:.3rem}
.rlp .bt{border:0;border-radius:1.6rem;padding:1.3rem;font-size:1.5rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff2e63,#c9184a);box-shadow:0 .4rem 0 #6a0f2a}
.rlp .bt:active{transform:translateY(.3rem);box-shadow:none}
.rlp .two{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
`);

let root;
let cv;
let rot = 0;
let drawn = false;
let segsDrawn = null;

function drawWheel(segs) {
  if (!cv) return;
  const g = cv.getContext('2d');
  const R = 500;
  g.clearRect(0, 0, 1000, 1000);
  const n = segs.length;
  const th = (Math.PI * 2) / n;
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.moveTo(R, R);
    g.arc(R, R, R - 14, -Math.PI / 2 + i * th, -Math.PI / 2 + (i + 1) * th);
    g.closePath();
    g.fillStyle = segs[i].c;
    g.fill();
    g.strokeStyle = '#ffffffcc';
    g.lineWidth = 6;
    g.stroke();
    g.save();
    g.translate(R, R);
    g.rotate(-Math.PI / 2 + (i + 0.5) * th);
    g.textAlign = 'right';
    g.fillStyle = '#fff';
    g.font = '900 50px system-ui';
    g.textBaseline = 'middle';
    g.shadowColor = '#0008';
    g.shadowBlur = 8;
    g.fillText(segs[i].t, R - 170, 0);
    g.shadowBlur = 0;
    g.font = '78px system-ui';
    g.textAlign = 'center';
    g.fillText(segs[i].e, R - 105, 0);
    g.restore();
  }
  g.beginPath(); g.arc(R, R, 70, 0, 7); g.fillStyle = '#1b1530'; g.fill();
  g.lineWidth = 10; g.strokeStyle = '#fff'; g.stroke();
  g.font = '60px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎡', R, R + 4);
  segsDrawn = segs;
  drawn = true;
}

function spinTo(idx, dur, n) {
  const th = 360 / n;
  const center = (idx + 0.5) * th;
  const cur = ((rot % 360) + 360) % 360;
  let delta = (360 - center - cur + 720) % 360;
  if (dur > 0) delta += 360 * 5;
  rot += delta;
  cv.style.transition = dur > 0 ? `transform ${dur / 1000}s cubic-bezier(.08,.8,.12,1)` : 'none';
  cv.style.transform = `rotate(${rot}deg)`;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div class="rl"><div class="wheelw"><div class="pt">🔻</div><canvas id="rlc" width="1000" height="1000"></canvas></div><div class="info" id="rli"></div></div>';
      cv = $('#rlc', el);
      root = el;
      rot = 0;
      drawn = false;
    },
    event(e, d) {
      if (e === 'spin' && cv) spinTo(d.idx, d.dur, segsDrawn?.length ?? 8);
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      if (!drawn) drawWheel(v.segs);
      const nm = (id) => esc(pm[id]?.name ?? '');
      const sg = v.seg != null ? v.segs[v.seg] : null;
      let body = '';
      if (v.phase === 'spin') body = `<div class="big">🎡 ${nm(v.spinner)}, lance la roue !</div><div class="h3 tc">${cdHTML(v.deadline)}</div>`;
      else if (v.phase === 'spinning') body = `<div class="big">Ça tourne… 🌀</div>`;
      else if (v.phase === 'info') body = `<div class="card"><div class="kind">${sg ? `${sg.e} ${esc(sg.t)}` : ''}</div><div class="txt">${esc(v.text)}</div></div>`;
      else body = `<div class="card"><div class="kind">${sg ? `${sg.e} ${esc(sg.t)}` : ''} — ${v.kind === 'truth' ? 'Vérité' : 'Gage'} ${'🌶'.repeat(v.lv)}${v.mult > 1 ? ' ×2' : ''} • pour <b>${nm(v.actor)}</b></div><div class="txt">${esc(v.text)}</div></div>${v.phase === 'do' ? `<div class="h3 tc">${nm(v.actor)} : vas-y ! ${cdHTML(v.deadline)}</div>` : ''}${v.phase === 'vote' ? `<div class="h3 tc">Le public vote ✅ / ❌ ${cdHTML(v.deadline)} — ${Object.keys(v.votes).length} vote(s)</div>` : ''}${v.phase === 'verdict' ? `<div class="big" style="color:${v.verdict?.ok ? 'var(--grn)' : 'var(--pink)'}">${esc(v.verdict?.text ?? '')}</div>` : ''}`;
      setHTML($('#rli', root), `<div class="pill">Tour ${Math.min(v.turns, v.i + 1)} / ${v.turns}</div>${body}<div class="score">${v.ids.map((id) => `<div class="pr ${v.spinner === id ? 'act' : ''}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${nm(id)} <span style="margin-left:.4rem">${v.scores[id]}</span></div>`).join('')}</div>`);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="rlp" id="rlp"></div>';
      root = $('#rlp', el);
      root.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-a]');
        if (!b) return;
        ctx.vibrate(25);
        ctx.send({ a: b.dataset.a, v: b.dataset.v === '1' ? 1 : 0 });
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const nm = (id) => esc(pm[id]?.name ?? '');
      const sg = v.seg != null ? v.segs[v.seg] : null;
      let body = '';
      if (v.phase === 'spin') body = v.spinner === me ? '<button class="bt" data-a="spin">🎡 LANCER LA ROUE</button>' : `<div class="card tc">${nm(v.spinner)} va lancer la roue…</div>`;
      else if (v.phase === 'spinning') body = `<div class="card tc h3">🌀 Ça tourne…</div>`;
      else if (v.phase === 'info') body = `<div class="card"><b>${sg ? `${sg.e} ${esc(sg.t)}` : ''}</b><div class="txt">${esc(v.text)}</div></div>`;
      else {
        const head = `<div class="card"><b>${sg ? sg.e : ''} ${v.kind === 'truth' ? 'Vérité' : 'Gage'} ${'🌶'.repeat(v.lv)}${v.mult > 1 ? ' ×2' : ''}</b> — pour ${v.actor === me ? '<b>toi</b>' : nm(v.actor)}<div class="txt">${esc(v.text)}</div></div>`;
        if (v.phase === 'do') body = head + (v.actor === me ? `${barHTML(v.t0, v.deadline)}<div class="two"><button class="bt" data-a="done" style="background:linear-gradient(160deg,#06d6a0,#048a6b);box-shadow:0 .4rem 0 #02493a">✅ C’est fait</button><button class="bt" data-a="skip" style="background:linear-gradient(160deg,#6c6c8a,#44445e);box-shadow:0 .4rem 0 #22223a">🐔 Passer (−100)</button></div>` : `<div class="tc h3">${nm(v.actor)} s’exécute… ${cdHTML(v.deadline)}</div>`);
        else if (v.phase === 'vote') body = head + (v.actor === me ? '<div class="tc h3">Les autres votent…</div>' : v.votes[me] ? '<div class="tc h3">Vote enregistré ✔</div>' : `<div class="two"><button class="bt" data-a="vote" data-v="1" style="background:linear-gradient(160deg,#06d6a0,#048a6b);box-shadow:0 .4rem 0 #02493a">✅ Validé</button><button class="bt" data-a="vote" data-v="0">❌ Refusé</button></div>`);
        else body = head + `<div class="tc h3" style="color:${v.verdict?.ok ? 'var(--grn)' : 'var(--pink)'}">${esc(v.verdict?.text ?? '')}</div>`;
      }
      setHTML(root, `<div class="row" style="justify-content:space-between"><b>🎡 Tour ${Math.min(v.turns, v.i + 1)}/${v.turns}</b><span class="pill">${v.scores[me]} pts</span></div>${body}`);
    },
  },
};
