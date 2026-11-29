import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS } from '/js/common.js';

injectCSS('draw', `
.dw{height:100%;display:grid;grid-template-columns:1fr 24rem;gap:1.4rem}
.dw .cvwrap{display:flex;flex-direction:column;gap:.8rem;min-height:0;min-width:0}
.dw .cvbox{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
.dw canvas{background:#fff;border-radius:1.2rem;box-shadow:0 0 0 .4rem #fff2,0 1rem 3rem #0008;height:100%;max-width:100%;aspect-ratio:4/3}
.dw .mask{font-size:3.4rem;font-weight:900;letter-spacing:.35em;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;min-height:4rem;white-space:pre-wrap}
.dw .side{display:flex;flex-direction:column;gap:.8rem;min-height:0}
.dw .feed{flex:1;display:flex;flex-direction:column;justify-content:flex-end;gap:.4rem;overflow:hidden;min-height:0}
.dw .msg{background:rgba(255,255,255,.1);border-radius:1rem;padding:.4rem .8rem;font-size:1.2rem;font-weight:700;animation:slidein .25s both;display:flex;gap:.5rem;align-items:center}
.dw .msg.found{background:#1d7a4acc}.dw .msg.close{background:#b58a1acc}
.dw .pl{display:flex;align-items:center;gap:.5rem;background:rgba(255,255,255,.07);border-radius:99px;padding:.2rem .8rem .2rem .25rem;font-weight:800;font-size:1.05rem}
.dw .pl.dr{outline:2px solid var(--org)}.dw .pl.ok{background:#1d7a4a99}
.dw .pl .sc{margin-left:auto;font-weight:900;color:var(--yel)}
.dw .pick{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2rem;background:#0a0a1fe8;border-radius:1.2rem;z-index:3;text-align:center}
.dw .rv-word{position:absolute;left:0;right:0;bottom:1rem;text-align:center;z-index:3}
.dw .rv-word b{display:inline-block;background:#000c;padding:.5rem 2rem;border-radius:99px;font-size:3.2rem;color:var(--yel)}
.dr-tools{display:flex;gap:.4rem;align-items:center;flex-wrap:wrap;justify-content:center}
.dr-sw{width:2.3rem;height:2.3rem;border-radius:50%;border:3px solid #fff4;padding:0}
.dr-sw.sel{border-color:#fff;transform:scale(1.2)}
.dr-sz{width:2.3rem;height:2.3rem;border-radius:50%;background:#fff2;border:2px solid transparent;display:grid;place-items:center}
.dr-sz i{display:block;border-radius:50%;background:#fff}.dr-sz.sel{border-color:var(--yel)}
.dr-cv{width:100%;aspect-ratio:4/3;background:#fff;border-radius:.9rem;touch-action:none;display:block}
.gs-mask{font-size:2rem;font-weight:900;letter-spacing:.25em;text-align:center;font-family:ui-monospace,Menlo,Consolas,monospace;word-break:break-all}
`);

const COLORS = ['#111111', '#ffffff', '#e63946', '#ff9f1c', '#ffd166', '#2ec4b6', '#1d70e3', '#9b5de5', '#8d5a3b', '#ff8fab'];
const SIZES = [5, 11, 22];

function paintStroke(g, st, W, H, from = 0) {
  g.strokeStyle = st.c;
  g.fillStyle = st.c;
  g.lineWidth = (st.w * W) / 800;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const p = st.pts;
  if (p.length === 1 && from === 0) {
    g.beginPath();
    g.arc(p[0][0] * W, p[0][1] * H, g.lineWidth / 2, 0, Math.PI * 2);
    g.fill();
    return;
  }
  g.beginPath();
  g.moveTo(p[Math.max(0, from - 1)][0] * W, p[Math.max(0, from - 1)][1] * H);
  for (let i = Math.max(1, from); i < p.length; i++) g.lineTo(p[i][0] * W, p[i][1] * H);
  g.stroke();
}
function repaint(cv, strokes) {
  const g = cv.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, cv.width, cv.height);
  for (const st of strokes) if (st.pts.length) paintStroke(g, st, cv.width, cv.height);
}

let root;
let cv;
let strokes = [];
let key = '';

function patchTimer(el, v) {
  const bar = $('.cdbar', el);
  if (bar) { bar.dataset.s = v.t0; bar.dataset.e = v.deadline; }
  const cd = $('.cd', el);
  if (cd) cd.dataset.dl = v.deadline;
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = `<div class="dw"><div class="cvwrap"><div id="dhead"></div><div class="cvbox" style="position:relative"><canvas id="dcv" width="1200" height="900"></canvas><div id="dover"></div></div><div class="mask" id="dmask"></div></div><div class="side" id="dside"></div></div>`;
      cv = $('#dcv', el);
      strokes = [];
      repaint(cv, strokes);
      root = el;
    },
    event(e, d) {
      if (e === 'redraw') {
        strokes = d.strokes.map((s) => ({ ...s, pts: s.pts.slice() }));
        repaint(cv, strokes);
      } else if (e === 's') {
        let st = strokes[d.i];
        if (!st) {
          st = { c: d.c, w: d.w, pts: [] };
          strokes[d.i] = st;
        }
        const from = st.pts.length;
        st.pts.push(...d.pts);
        paintStroke(cv.getContext('2d'), st, cv.width, cv.height, from);
      }
    },
    update(v, ctx) {
      const pm = ctx.pmap;
      const dr = pm[v.drawer];
      setHTML($('#dhead', root), `<div class="row" style="justify-content:space-between"><span class="pill">🎨 Tour ${v.turn + 1} / ${v.n}</span>
        <span class="chip" style="--c:${dr?.color}">${avatarHTML(dr)}<b>${esc(dr?.name ?? '')} dessine</b></span><span class="h1">${v.phase !== 'reveal' ? cdHTML(v.deadline) : ''}</span></div>${v.phase !== 'reveal' ? barHTML(v.t0, v.deadline) : ''}`);
      const mask = $('#dmask', root);
      mask.textContent = v.phase === 'pick' ? '' : v.mask.replace(/ /g, '  ');
      setHTML($('#dover', root), v.phase === 'pick'
        ? `<div class="pick popin">${avatarHTML(dr, 'xxl')}<div class="h1">${esc(dr?.name ?? '')} choisit un mot…</div><div class="sub h3">Prépare-toi à deviner !</div></div>`
        : v.phase === 'reveal' ? `<div class="rv-word popin"><b>${esc(v.word)}</b></div>` : '');
      setHTML($('#dside', root), `<div class="h3">💬 Propositions</div>
        <div class="feed">${v.feed.map((m) => `<div class="msg ${m.kind}">${avatarHTML(pm[m.id], 'sm')}${m.kind === 'found' ? `<b>${esc(pm[m.id]?.name ?? '')}</b> a trouvé ! ✅` : m.kind === 'close' ? `<b>${esc(pm[m.id]?.name ?? '')}</b> : 🔥 presque !` : `<b>${esc(pm[m.id]?.name ?? '')}</b> : ${esc(m.text)}`}</div>`).join('')}</div>
        <div class="col gap1">${(v.board ?? ctx.players.map((p) => ({ id: p.id, score: p.points }))).map((r) => {
          const p = pm[r.id];
          const ok = v.found.includes(r.id);
          return `<div class="pl ${r.id === v.drawer ? 'dr' : ''} ${ok ? 'ok' : ''}">${avatarHTML(p, 'sm')}${esc(p?.name ?? '')}${r.id === v.drawer ? ' ✏️' : ''}${ok ? ' ✅' : ''}${v.board ? `<span class="sc">${r.score}${v.gains?.[r.id] ? ` +${v.gains[r.id]}` : ''}</span>` : ''}</div>`;
        }).join('')}</div>`);
    },
  },

  phone: {
    mount(el) {
      el.innerHTML = '<div class="col grow gap1" id="dwp" style="min-height:0"></div>';
      root = $('#dwp', el);
      key = '';
    },
    update(v, ctx) {
      const head = `<div class="row" style="justify-content:space-between"><b>Tour ${v.turn + 1}/${v.n}</b><span class="h3">${v.phase !== 'reveal' ? cdHTML(v.deadline) : ''}</span></div>${v.phase !== 'reveal' ? barHTML(v.t0, v.deadline) : ''}`;

      if (v.phase === 'reveal') {
        key = 'rv';
        setHTML(root, `${head}<div class="res-card grow"><div class="sub">Le mot était</div><div class="h1" style="color:var(--yel)">${esc(v.word)}</div>
          ${v.gain === null ? '<div class="h3">Bien dessiné ! 🎨</div>' : v.gain ? `<div class="h2" style="color:var(--grn)">+${v.gain}</div>` : '<div class="h3">Pas trouvé 😅</div>'}<div class="sub">${v.score} pts</div></div>`);
        return;
      }

      if (v.role === 'draw') {
        if (v.phase === 'pick') {
          key = 'pick';
          setHTML(root, `${head}<div class="h2 tc">Choisis ton mot</div><div class="col gap2 grow" style="justify-content:center">${v.choices.map((c, k) => `<button class="btn block xl" data-k="${k}" style="--c:${['var(--org)', 'var(--vio)', 'var(--teal)'][k]}">${esc(c)}</button>`).join('')}</div>`);
          $$('button[data-k]', root).forEach((b) => (b.onclick = () => ctx.send({ a: 'pick', k: Number(b.dataset.k) })));
          return;
        }
        const k = `d${v.word}`;
        if (key === k) { patchTimer(root, v); return; }
        key = k;
        setHTML(root, `${head}<div class="tc"><span class="pill" style="font-size:1.1rem">✏️ Dessine : <b>${esc(v.word)}</b></span></div>
          <canvas class="dr-cv" id="pcv" width="800" height="600"></canvas>
          <div class="dr-tools" id="cols">${COLORS.map((c, i) => `<button class="dr-sw ${i === 0 ? 'sel' : ''}" data-c="${c}" style="background:${c}"></button>`).join('')}</div>
          <div class="dr-tools">${SIZES.map((s, i) => `<button class="dr-sz ${i === 1 ? 'sel' : ''}" data-s="${s}"><i style="width:${4 + i * 5}px;height:${4 + i * 5}px"></i></button>`).join('')}
          <button class="btn sm ghost" id="undo">↩️ Annuler</button><button class="btn sm ghost" id="clr">🗑️ Tout effacer</button></div>`);
        setupDrawing(ctx);
        return;
      }

      // devineur
      if (v.phase === 'pick') {
        key = 'gp';
        setHTML(root, `${head}<div class="res-card grow"><div style="font-size:4rem">🤔</div><div class="h2">${esc(ctx.pmap[v.drawer]?.name ?? '')} choisit un mot</div><div class="sub">Regarde la TV !</div></div>`);
        return;
      }
      const saved = $('#gi', root)?.value ?? '';
      const k = `g${v.mask}${v.found}${v.last}`;
      if (key === k) { patchTimer(root, v); return; }
      key = k;
      setHTML(root, `${head}<div class="gs-mask">${esc(v.mask)}</div>
        ${v.found !== null ? `<div class="res-card grow"><div style="font-size:4rem">✅</div><div class="h2">Trouvé ! +${v.found}</div><div class="sub">Attends la fin du tour<span class="dots"></span></div></div>`
          : `<div class="sub tc">${v.last === 'close' ? '🔥 Tout près ! Essaie encore' : v.last === 'no' ? '❌ Ce n’est pas ça…' : 'Regarde la TV et devine le mot !'}</div>
          <input class="txt" autocorrect="off" spellcheck="false" enterkeyhint="send" id="gi" maxlength="40" autocomplete="off" autocapitalize="off" placeholder="Ta réponse…" value="${esc(saved)}">
          <button class="btn block xl" id="gs" style="--c:var(--org)">Proposer 💡</button>`}`);
      const inp = $('#gi', root);
      if (inp) {
        const send = () => { const t = inp.value.trim(); if (t) { ctx.send({ a: 'guess', text: t }); inp.value = ''; } };
        $('#gs', root).onclick = send;
        inp.onkeydown = (e) => { if (e.key === 'Enter') send(); };
        if (saved) inp.focus();
      }
    },
  },
};

function setupDrawing(ctx) {
  const c = $('#pcv', root);
  const g = c.getContext('2d');
  strokes = [];
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  let color = COLORS[0];
  let size = SIZES[1];
  let cur = null;
  let buf = [];
  let timer = null;
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))];
  };
  const flush = () => {
    if (!cur || !buf.length) return;
    ctx.send({ a: 's', id: cur.id, c: cur.c, w: cur.w, pts: buf.splice(0, 80) });
  };
  c.onpointerdown = (e) => {
    e.preventDefault();
    c.setPointerCapture(e.pointerId);
    const p = pos(e);
    cur = { id: Math.random().toString(36).slice(2, 8), c: color, w: size, pts: [p] };
    strokes.push(cur);
    buf = [p];
    paintStroke(g, cur, c.width, c.height, 0);
    timer = setInterval(flush, 60);
  };
  c.onpointermove = (e) => {
    if (!cur) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) {
      const p = pos(ev);
      const last = cur.pts[cur.pts.length - 1];
      if (Math.abs(p[0] - last[0]) + Math.abs(p[1] - last[1]) < 0.002) continue;
      cur.pts.push(p);
      buf.push(p);
    }
    paintStroke(g, cur, c.width, c.height, Math.max(0, cur.pts.length - evs.length - 1));
  };
  const end = () => {
    if (!cur) return;
    flush();
    clearInterval(timer);
    cur = null;
  };
  c.onpointerup = end;
  c.onpointercancel = end;
  $$('#cols .dr-sw', root).forEach((b) => (b.onclick = () => { color = b.dataset.c; $$('#cols .dr-sw', root).forEach((x) => x.classList.toggle('sel', x === b)); }));
  $$('.dr-sz', root).forEach((b) => (b.onclick = () => { size = Number(b.dataset.s); $$('.dr-sz', root).forEach((x) => x.classList.toggle('sel', x === b)); }));
  $('#undo', root).onclick = () => { strokes.pop(); repaint(c, strokes); ctx.send({ a: 'undo' }); };
  $('#clr', root).onclick = () => { strokes = []; repaint(c, strokes); ctx.send({ a: 'clear' }); };
}
