import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, sfx, clock } from '/js/common.js';

// Client universel des jeux « à deux » : le serveur décrit l'écran (composants), ce fichier l'affiche sur la TV et
// sur les téléphones (voir server/games/_duel.js pour la liste des composants).
injectCSS('ui', `
.u{height:100%;display:flex;flex-direction:column;align-items:center;gap:.8rem;padding:.2rem .6rem;min-height:0;--maxh:54vh;overflow:hidden}
.u.ph{gap:.55rem;--maxh:100vw;padding:0}
.u-text{text-align:center;font-weight:800;line-height:1.2;font-size:1.5rem;text-wrap:balance}
.u-text.sm{font-size:1.1rem;opacity:.9}.u-text.lg{font-size:2.2rem;font-weight:900}.u-text.xl{font-size:3.4rem;font-weight:900}
.u.ph .u-text{font-size:1.05rem}.u.ph .u-text.lg{font-size:1.5rem}.u.ph .u-text.xl{font-size:2.4rem}.u.ph .u-text.sm{font-size:.9rem}
.u:not(.ph) .u-text{font-size:1.8rem}.u:not(.ph) .u-text.sm{font-size:1.3rem}.u:not(.ph) .u-text.lg{font-size:2.6rem}.u:not(.ph) .u-log{font-size:1.2rem}
.u:not(.ph) .u-its.big .u-it{font-size:5.5rem;min-width:8.5rem;padding:.8rem 1.4rem}
.u-pl{display:flex;gap:1rem;justify-content:center;flex-wrap:wrap;width:100%}
.u-p{display:flex;align-items:center;gap:.6rem;padding:.4rem 1rem .4rem .5rem;border-radius:99px;background:#ffffff14;border:.2rem solid transparent;font-weight:900;font-size:1.3rem}
.u-p.turn{border-color:var(--yel);background:#ffd16622;animation:upulse 1.3s infinite}
.u-p.win{border-color:var(--grn);background:#2ec4b633}
.u-p .lb{font-size:1.8rem;line-height:1}.u-p .sc{color:var(--yel);margin-left:.3rem}
.u.ph .u-p{font-size:.95rem;padding:.25rem .7rem .25rem .3rem;gap:.4rem}.u.ph .u-p .lb{font-size:1.3rem}
.u-g{--cell:min(calc((var(--maxh) - var(--rows) * 2px) / var(--rows)), calc((86vw - var(--cols) * 2px) / var(--cols)));display:grid;gap:2px;justify-content:center;flex:none;max-width:100%}
.u.ph .u-g{--cell:calc((min(100vw, 460px) - 2.4rem - (var(--cols) - 1) * 2px) / var(--cols))}
.u-c{width:var(--cell);height:var(--cell);display:grid;place-items:center;font-size:calc(var(--cell) * .6);line-height:1;background:var(--bg,#2c3170);border-radius:calc(var(--cell) * .12);position:relative;user-select:none;color:var(--fg,#fff);font-weight:900}
.u-g.tr{gap:0}.u-g.tr .u-c{width:auto;height:auto}
.u-c.txt{font-size:calc(var(--cell) * .42)}
.u-c.clk{cursor:pointer}
.u-c.hl::after{content:'';position:absolute;width:30%;height:30%;border-radius:50%;background:#ffffffb0;pointer-events:none}
.u-c.sel{outline:.18rem solid #fff;z-index:2}
.u-c.last{box-shadow:inset 0 0 0 .15rem var(--yel)}
.u-c.win{animation:upulse .8s infinite;box-shadow:0 0 .9rem #ffd166}
.u-c.dim{opacity:.3}
.u-c.k-bare{background:none}
.u-c.k-none{visibility:hidden}
.u-c.k-dot{background:none}.u-c.k-dot::before{content:'';width:42%;height:42%;border-radius:50%;background:#fff}
.u-c.k-h{background:none}.u-c.k-h::before{content:'';width:94%;height:30%;border-radius:99px;background:var(--bg,#ffffff22)}
.u-c.k-v{background:none}.u-c.k-v::before{content:'';width:30%;height:94%;border-radius:99px;background:var(--bg,#ffffff22)}
.u-c.k-h.clk:hover::before,.u-c.k-v.clk:hover::before{background:#ffffff66}
.u-hx{display:flex;flex-direction:column;align-items:flex-start;flex:none;--cell:min(calc(var(--maxh) / (var(--rows) * .87 + .3)), calc(86vw / (var(--cols) + var(--rows) * .5)))}
.u.ph .u-hx{--cell:calc((min(100vw, 460px) - 2.4rem) / (var(--cols) + var(--rows) * .5))}
.u-hr{display:flex}
.u-hc{width:var(--cell);height:calc(var(--cell) * 1.1547);clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:var(--bg,#2c3170);display:grid;place-items:center;font-size:calc(var(--cell) * .5);position:relative;margin-right:1px}
.u-hc.clk{cursor:pointer}.u-hc.win{background:#ffd166}.u-hc.last::after{content:'';width:22%;height:22%;border-radius:50%;background:#fff;position:absolute}
.u-its{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.u-it{min-width:4.2rem;padding:.45rem .8rem;border-radius:1rem;background:var(--bg,#ffffff1c);border:.2rem solid transparent;text-align:center;font-weight:900;font-size:2.6rem;line-height:1.05;user-select:none}
.u-it small{display:block;font-size:.85rem;font-weight:700;opacity:.9}
.u-it.on{border-color:var(--yel);transform:translateY(-.3rem);background:#ffd16622}.u-it.dim{opacity:.35}.u-it.clk{cursor:pointer}
.u.ph .u-it{font-size:2rem;min-width:3.2rem;padding:.35rem .5rem}
.u-its.sm .u-it{font-size:1.6rem;min-width:2.6rem;padding:.25rem .5rem}
.u-its.huge .u-it{font-size:5rem;min-width:7rem;padding:.2rem 1rem;background:none;border-color:transparent}
.u.ph .u-its.huge .u-it{font-size:3.3rem;min-width:4rem;padding:0}
.u:not(.ph) .u-its.huge .u-it{font-size:8rem;min-width:11rem}
.u-its.big .u-it{font-size:3.6rem;min-width:6.2rem;padding:.5rem 1rem}
.u.ph .u-its.big .u-it{font-size:2.8rem;min-width:4.6rem;padding:.4rem .7rem}
.u:not(.ph) .u-b{font-size:1.5rem;padding:1.1rem .6rem}.u:not(.ph) .u-bs{width:min(100%,60rem)}
.u-bs.dense .u-b{flex-direction:row;justify-content:flex-start;text-align:left;gap:.6rem;padding:.4rem .7rem;font-size:1rem}.u-bs.dense .u-b .e{font-size:1.5rem}
.u:not(.ph) .u-bs.dense .u-b{font-size:1.4rem;padding:.6rem .9rem}
.u-bs{display:grid;grid-template-columns:repeat(var(--n,2),1fr);gap:.6rem;width:min(100%,38rem)}
.u-b{border:0;border-radius:1rem;padding:.8rem .4rem;color:#fff;background:var(--c,#4cc9f0);font-weight:900;font-size:1.1rem;box-shadow:0 .3rem 0 #0006;display:flex;flex-direction:column;align-items:center;gap:.15rem;line-height:1.1}
.u-b .e{font-size:2.1rem}.u-b.off{opacity:.35}.u-b.sel{outline:.25rem solid #fff}.u-b.ink{color:#14143c}
.u-ts{display:flex;flex-direction:column;gap:.3rem;align-items:center}.u-tr{display:flex;gap:.3rem}
.u-t{width:3rem;height:3rem;display:grid;place-items:center;font-size:1.7rem;font-weight:900;border-radius:.4rem;background:#ffffff16;border:.15rem solid #ffffff30}
.u:not(.ph) .u-t{width:4.2rem;height:4.2rem;font-size:2.4rem}
.u:not(.ph) .u-ts.sm .u-t{width:1.7rem;height:1.7rem;font-size:1rem}
.u-ts.sm .u-t{width:1.7rem;height:1.7rem;font-size:1rem}
.u.ph .u-t{width:2.5rem;height:2.5rem;font-size:1.4rem}
.u-t.gap{visibility:hidden;width:1.2rem;border:0}
.u-t.ok{background:#2ec4b6;border-color:#2ec4b6}.u-t.near{background:#ffb703;border-color:#ffb703;color:#14143c}.u-t.ko{background:#3b3f6e;border-color:#3b3f6e}
.u-ks{display:flex;flex-direction:column;gap:.3rem;width:100%}.u-kr{display:flex;gap:.25rem;justify-content:center}
.u-k{flex:1;max-width:2.6rem;min-width:1.5rem;height:2.7rem;border:0;border-radius:.5rem;background:#ffffff2a;color:#fff;font-weight:900;font-size:1rem;padding:0}
.u-k.w{max-width:4.2rem;flex:1.6}.u-k.ok{background:#2ec4b6}.u-k.near{background:#ffb703;color:#14143c}.u-k.ko{background:#3b3f6e;opacity:.6}
.u-np{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;width:min(100%,19rem)}
.u-np button{height:3.1rem;border:0;border-radius:.8rem;background:#ffffff26;color:#fff;font-weight:900;font-size:1.4rem}
.u-np .v{grid-column:1/4;text-align:center;font-size:2rem;font-weight:900;letter-spacing:.2rem;min-height:2.6rem;background:#00000030;border-radius:.8rem;padding:.2rem}
.u-in{display:flex;gap:.5rem;width:min(100%,32rem)}.u-in input{flex:1}
.u-bar{width:min(34rem,90%);height:.9rem;border-radius:99px;background:#ffffff22;overflow:hidden}.u-bar i{display:block;height:100%;width:var(--w);background:var(--c,#2ec4b6);transition:width .3s}
.u-log{width:min(40rem,100%);display:flex;flex-direction:column;gap:.2rem;font-size:1rem;opacity:.9;text-align:center}
.u.ph .u-log{font-size:.85rem}
.u-tm{width:min(34rem,90%);text-align:center}.u-tm .cd{font-size:1.3rem;font-weight:900}.u-tm .timebar{margin-top:.2rem}
.u-rows{display:flex;flex-direction:column;gap:.35rem;width:min(54rem,100%)}
.u-rows.two{display:grid;grid-template-columns:1fr 1fr;gap:.3rem .8rem;width:min(78rem,100%)}
.u-row{display:flex;align-items:center;gap:.6rem;padding:.3rem .9rem .3rem .4rem;border-radius:99px;background:#ffffff14;border:.2rem solid transparent;font-weight:800;font-size:1.15rem}
.u-row.win{border-color:var(--yel);background:#ffd16624}.u-row.dim{opacity:.62}
.u-row .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.u-row .v{font-weight:900;color:#fff;white-space:nowrap}.u-row .tg{font-size:.9rem;opacity:.92;color:#c9d1ff;text-align:right}.u-row .gn{color:var(--yel);font-weight:900;margin-left:.2rem;white-space:nowrap}
.u:not(.ph) .u-row{font-size:1.45rem}.u:not(.ph) .u-row .tg{font-size:1.1rem}
.u.ph .u-row{font-size:.9rem;gap:.4rem;padding:.25rem .7rem .25rem .3rem}.u.ph .u-row .tg{font-size:.78rem}
.u-spin{font-size:4rem;font-weight:900;color:#ffd166;text-shadow:0 0 1.5rem #ffd16688;font-variant-numeric:tabular-nums;line-height:1.1;text-align:center}
.u-spin.run{color:#fff;filter:blur(.6px)}.u-spin.big{font-size:5.5rem}
.u.ph .u-spin{font-size:2.6rem}.u.ph .u-spin.big{font-size:3.4rem}
.u-photo{position:relative;display:flex;justify-content:center;min-height:0;max-width:100%}
.u-photo img,.u-photo .emo{max-width:100%;max-height:36vh;width:auto;height:auto;border-radius:1rem;box-shadow:0 .4rem 1.6rem #000a;display:block;background:#0006}
.u-photo.lg img,.u-photo.lg .emo{max-height:46vh}
.u-photo .emo{display:grid;place-items:center;font-size:7rem;width:min(26rem,70vw);height:min(18rem,32vh)}
.u.ph .u-photo img{max-height:30vh}.u.ph .u-photo .emo{font-size:4.5rem;height:12rem}
.u-photo .tag{position:absolute;left:.6rem;bottom:.6rem;background:#000b;border-radius:99px;padding:.15rem .8rem;font-weight:900;font-size:1.1rem}
@keyframes uph{from{filter:blur(var(--b0,30px))}to{filter:blur(0)}}
.u-photo.rev img{animation:uph var(--dur,30s) linear forwards;animation-delay:var(--dl,0s)}
.u-gal{display:grid;grid-template-columns:repeat(var(--g,3),minmax(0,1fr));gap:.7rem;width:min(70rem,100%);align-content:start;min-height:0;overflow:auto}
.u-gal.c1{--g:1}.u-gal.c2{--g:2}.u-gal.c3{--g:3}.u-gal.c4{--g:4}
.u.ph .u-gal.c3,.u.ph .u-gal.c4{--g:2}
.u-gp{position:relative;border-radius:1rem;overflow:hidden;background:#ffffff14;border:.25rem solid transparent;display:flex;flex-direction:column;align-items:center;gap:.15rem;padding:.25rem .25rem .4rem;user-select:none}
.u-gp img,.u-gp .emo{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:.7rem;display:block}
.u-gp .emo{display:grid;place-items:center;font-size:3.6rem;background:var(--bg,#2c3170)}
.u-gp .n{position:absolute;left:.5rem;top:.4rem;background:#000c;border-radius:99px;min-width:1.9rem;height:1.9rem;display:grid;place-items:center;font-weight:900;font-size:1rem;padding:0 .4rem}
.u-gp b{font-size:1.05rem;line-height:1.1;text-align:center}.u-gp small{font-size:.9rem;opacity:.9;text-align:center;color:var(--yel);font-weight:800}
.u-gp.clk{cursor:pointer}.u-gp.sel{border-color:#fff;background:#ffffff30}.u-gp.off{opacity:.45}.u-gp.win{border-color:var(--yel);background:#ffd16626}
.u:not(.ph) .u-gp b{font-size:1.5rem}.u:not(.ph) .u-gp small{font-size:1.2rem}
.u-cam{display:flex;flex-direction:column;align-items:center;gap:.5rem}
.u-cam .btn{font-size:1.4rem;padding:1.1rem 1.6rem}
.u-gap{height:.3rem}
@keyframes upulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35)}}
`);

const spinSeen = new Map();
let spinT = 0;
const rand = (s) => s.replace(/\d/g, () => String(Math.floor(Math.random() * 10)));
function spinTick() {
  const els = root ? [...root.querySelectorAll('.u-spin[data-run="1"]')] : [];
  const now = performance.now();
  for (const el of els) {
    if (now >= Number(el.dataset.until)) {
      el.textContent = el.dataset.final;
      el.dataset.run = '0';
      el.classList.remove('run');
    } else el.textContent = rand(el.dataset.final);
  }
  if (!els.length) {
    clearInterval(spinT);
    spinT = 0;
  }
}

let root = null;
let cur = null;

// ---- appareil photo : le champ de fichier vit hors de la zone redessinée (sinon un rafraîchissement de l'écran l'effacerait
// pendant que l'appli photo du téléphone est ouverte) ; la photo est réduite en JPEG avant l'envoi.
let camInput = null;
let camAct = 'photo';
async function shrink(file, max = 520) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    let out = '';
    for (const q of [0.7, 0.6, 0.5, 0.4, 0.3]) {
      out = c.toDataURL('image/jpeg', q);
      if (out.length <= 100000) break;
    }
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}
function openCam(facing, act) {
  camAct = act || 'photo';
  if (!camInput) {
    camInput = document.createElement('input');
    camInput.type = 'file';
    camInput.accept = 'image/*';
    camInput.id = 'ucamfile';
    camInput.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    camInput.addEventListener('change', async () => {
      const f = camInput.files?.[0];
      if (!f) return;
      try {
        const img = await shrink(f);
        cur?.send?.({ a: camAct, img });
      } catch {
        /* photo illisible : on peut réessayer */
      }
    });
    document.body.appendChild(camInput);
  }
  if (facing) camInput.setAttribute('capture', facing);
  else camInput.removeAttribute('capture');
  camInput.value = '';
  camInput.click();
} // contexte courant (envoi des messages, vibrations)

const send = (msg) => {
  cur?.send?.(msg);
  cur?.vibrate?.(12);
};

function players(c, pm) {
  return `<div class="u-pl">${c.list
    .map((p) => `<div class="u-p ${p.turn ? 'turn' : ''} ${p.win ? 'win' : ''}">${pm[p.id] ? avatarHTML(pm[p.id]) : ''}<span class="nm">${esc(pm[p.id]?.name ?? '?')}</span>${p.label ? `<span class="lb">${esc(p.label)}</span>` : ''}${p.score !== undefined && p.score !== null ? `<span class="sc">${esc(String(p.score))}</span>` : ''}${p.win ? ' 👑' : ''}</div>`)
    .join('')}</div>`;
}

function grid(c, click) {
  const cols = c.cols;
  const cells = c.cells;
  if (c.hex) {
    let h = `<div class="u-hx" style="--cols:${cols};--rows:${c.rows}">`;
    for (let r = 0; r < c.rows; r++) {
      h += `<div class="u-hr" style="margin-left:calc(var(--cell) * ${r * 0.5});${r ? 'margin-top:calc(var(--cell) * -.2887)' : ''}">`;
      for (let k = 0; k < cols; k++) {
        const i = r * cols + k;
        const x = cells[i];
        h += `<div class="u-hc ${click && x.clk !== false ? 'clk' : ''} ${x.win ? 'win' : ''} ${x.last ? 'last' : ''}" data-i="${i}" style="--bg:${x.bg ?? '#2c3170'}">${x.g ? esc(x.g) : ''}</div>`;
      }
      h += '</div>';
    }
    return `${h}</div>`;
  }
  const tc = c.tracks?.c ? c.tracks.c.map((w) => `calc(var(--cell) * ${w})`).join(' ') : `repeat(${cols}, var(--cell))`;
  const tr = c.tracks?.r ? c.tracks.r.map((w) => `calc(var(--cell) * ${w})`).join(' ') : `repeat(${c.rows}, var(--cell))`;
  return `<div class="u-g${c.tracks ? ' tr' : ''}" style="--cols:${c.tracks?.c ? c.tracks.c.reduce((a, b) => a + b, 0) : cols};--rows:${c.tracks?.r ? c.tracks.r.reduce((a, b) => a + b, 0) : c.rows};grid-template-columns:${tc};grid-template-rows:${tr}">${cells
    .map((x, i) => {
      const cls = ['u-c', x.k ? `k-${x.k}` : '', click && x.clk !== false && x.k !== 'none' ? 'clk' : '', x.hl ? 'hl' : '', x.sel ? 'sel' : '', x.last ? 'last' : '', x.win ? 'win' : '', x.dim ? 'dim' : '', x.g && String(x.g).length > 2 && !/\p{Extended_Pictographic}/u.test(x.g) ? 'txt' : ''].join(' ');
      return `<div class="${cls}" data-i="${i}" style="${x.bg ? `--bg:${x.bg};` : ''}${x.fg ? `--fg:${x.fg};` : ''}${x.w ? `width:calc(var(--cell) * ${x.w});` : ''}">${x.g !== undefined && x.g !== '' ? esc(String(x.g)) : ''}</div>`;
    })
    .join('')}</div>`;
}

function render(c, role, v, pm) {
  const phone = role === 'phone';
  switch (c.t) {
    case 'text':
      return `<div class="u-text ${c.size ?? ''}" style="${c.c ? `color:${c.c}` : ''}">${esc(c.s)}</div>`;
    case 'players':
      return players(c, pm);
    case 'grid':
      return grid(c, phone && c.click);
    case 'items':
      return `<div class="u-its ${c.size ?? ''}">${c.items
        .map((x, i) => `<div class="u-it ${x.on ? 'on' : ''} ${x.dim ? 'dim' : ''} ${phone && c.click && !x.off ? 'clk' : ''}" data-ik="${x.k ?? i}" style="${x.bg ? `--bg:${x.bg}` : ''}">${esc(x.e ?? x.t ?? '')}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div>`)
        .join('')}</div>`;
    case 'btns':
      return `<div class="u-bs ${c.dense ? 'dense' : ''}" style="--n:${c.cols ?? Math.min(c.items.length, 3)}">${c.items
        .map((x) => `<button class="u-b ${x.off ? 'off' : ''} ${x.sel ? 'sel' : ''} ${x.ink ? 'ink' : ''}" data-bk="${esc(String(x.k))}" ${x.off || !phone ? 'disabled' : ''} style="--c:${x.c ?? '#4cc9f0'}">${x.e ? `<span class="e">${esc(x.e)}</span>` : ''}${x.t ? `<span>${esc(x.t)}</span>` : ''}</button>`)
        .join('')}</div>`;
    case 'tiles':
      return `<div class="u-ts ${c.size ?? ''}">${c.rows.map((r) => `<div class="u-tr">${r.map((t) => `<div class="u-t ${t.s ?? ''}">${t.ch ? esc(t.ch) : ''}</div>`).join('')}</div>`).join('')}</div>`;
    case 'keys':
      return `<div class="u-ks">${c.rows
        .map((row) => `<div class="u-kr">${[...row].map((k) => `<button class="u-k ${c.mark?.[k] ?? ''}" data-kk="${k}">${k}</button>`).join('')}</div>`)
        .join('')}<div class="u-kr">${(c.extra ?? []).map((x) => `<button class="u-k w" data-kk="${x.k}">${esc(x.e)}</button>`).join('')}</div></div>`;
    case 'numpad':
      return `<div class="u-np"><div class="v">${esc(c.value ?? '')}&nbsp;</div>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-nk="${n}">${n}</button>`).join('')}<button data-nk="del">⌫</button><button data-nk="0">0</button><button data-nk="ok" style="background:#2ec4b6">✔</button></div>`;
    case 'input':
      return `<div class="u-in"><input class="txt" id="uin" data-act="${esc(c.act ?? 'text')}" maxlength="${c.max ?? 20}" placeholder="${esc(c.ph ?? '')}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn" id="uinok" style="--c:var(--teal)">OK</button></div>`;
    case 'bar':
      return `<div class="u-bar" style="--w:${Math.max(0, Math.min(100, c.pct))}%;${c.c ? `--c:${c.c}` : ''}"><i></i></div>`;
    case 'log':
      return `<div class="u-log">${c.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
    case 'timer':
      return v.deadline && v.phase !== 'over' ? `<div class="u-tm">${cdHTML(v.deadline)}${barHTML(v.t0, v.deadline)}</div>` : '';
    case 'gap':
      return '<div class="u-gap"></div>';
    case 'photo': {
      let sty = '';
      let cls = '';
      if (c.blur && c.src) {
        // la photo se « développe » : le flou diminue jusqu'à l'échéance (animation calée sur l'horloge du serveur)
        const total = Math.max(1000, c.blur.deadline - c.blur.t0);
        const el = Math.max(0, Math.min(total, clock.now() - c.blur.t0));
        sty = `--b0:${c.blur.px ?? 30}px;--dur:${total}ms;--dl:-${Math.round(el)}ms`;
        cls = 'rev';
      }
      const inner = c.src ? `<img src="${esc(c.src)}" alt="" ${sty ? `style="${sty}"` : ''}>` : `<div class="emo" style="background:${c.bg ?? '#2c3170'}">${esc(c.emoji ?? '📷')}</div>`;
      return `<div class="u-photo ${cls} ${c.size ?? ''}">${inner}${c.tag ? `<span class="tag">${esc(c.tag)}</span>` : ''}</div>`;
    }
    case 'gal':
      return `<div class="u-gal c${c.cols ?? 3}">${c.items
        .map((x) => `<div class="u-gp ${x.sel ? 'sel' : ''} ${x.off ? 'off' : ''} ${x.win ? 'win' : ''} ${phone && c.click && !x.off ? 'clk' : ''}" data-ik="${esc(String(x.k))}">${x.src ? `<img src="${esc(x.src)}" alt="">` : `<div class="emo" style="--bg:${x.bg ?? '#2c3170'}">${esc(x.emoji ?? '📷')}</div>`}${x.n !== undefined ? `<span class="n">${esc(String(x.n))}</span>` : ''}${x.label ? `<b>${esc(x.label)}</b>` : ''}${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</div>`)
        .join('')}</div>`;
    case 'cam':
      return phone ? `<div class="u-cam">${c.note ? `<div class="u-text sm">${esc(c.note)}</div>` : ''}<button class="btn" data-cam="${esc(c.facing ?? '')}" data-act="${esc(c.act ?? 'photo')}" style="--c:${c.done ? '#2ec4b6' : '#ef476f'}">${esc(c.label ?? '📸 Prendre la photo')}</button></div>` : '';
    case 'rows':
      return `<div class="u-rows ${c.cols === 2 ? 'two' : ''}">${c.rows
        .map((r) => `<div class="u-row ${r.win ? 'win' : ''} ${r.dim ? 'dim' : ''}">${r.id && pm[r.id] ? avatarHTML(pm[r.id], 'sm') : ''}<span class="nm">${esc(r.id ? (pm[r.id]?.name ?? '?') : (r.a ?? ''))}</span><span class="v">${esc(r.b ?? '')}</span>${r.tag ? `<span class="tg">${esc(r.tag)}</span>` : ''}${r.gain !== undefined ? `<span class="gn">${r.gain > 0 ? '+' : ''}${esc(String(r.gain))}</span>` : ''}</div>`)
        .join('')}</div>`;
    case 'spin': {
      const key = String(c.key ?? c.v);
      const ms = c.ms ?? 1200;
      if (!spinSeen.has(key)) {
        if (spinSeen.size > 200) spinSeen.clear();
        spinSeen.set(key, performance.now());
      }
      const first = spinSeen.get(key);
      const run = performance.now() - first < ms;
      return `<div class="u-spin ${run ? 'run' : ''} ${c.size ?? ''}" data-final="${esc(String(c.v))}" data-run="${run ? 1 : 0}" data-until="${first + ms}">${esc(run ? rand(String(c.v)) : String(c.v))}</div>`;
    }
    default:
      return '';
  }
}

function paint(v, ctx) {
  if (!root) return;
  cur = ctx;
  const role = ctx.role;
  const html = `<div class="u ${role === 'phone' ? 'ph' : ''}">${(v.ui ?? []).map((c) => render(c, role, v, ctx.pmap)).join('')}</div>`;
  setHTML(root, html);
  if (!spinT && root.querySelector('.u-spin[data-run="1"]')) spinT = setInterval(spinTick, 70);
}

function onClick(e) {
  const t = e.target.closest?.('[data-i],[data-ik],[data-bk],[data-kk],[data-nk],[data-cam],#uinok');
  if (!t) return;
  if (t.dataset.cam !== undefined) {
    cur?.vibrate?.(12);
    openCam(t.dataset.cam, t.dataset.act);
    return;
  }
  if (t.dataset.i !== undefined) {
    if (!t.classList.contains('clk')) return;
    send({ a: 'cell', i: Number(t.dataset.i) });
  } else if (t.dataset.ik !== undefined) {
    if (!t.classList.contains('clk')) return;
    send({ a: 'item', k: t.dataset.ik });
  } else if (t.dataset.bk !== undefined) {
    if (t.disabled) return;
    send({ a: 'btn', k: t.dataset.bk });
  } else if (t.dataset.kk !== undefined) send({ a: 'key', k: t.dataset.kk });
  else if (t.dataset.nk !== undefined) send({ a: 'num', k: t.dataset.nk });
  else if (t.id === 'uinok') submitInput();
}

function submitInput() {
  const el = $('#uin', root);
  if (!el) return;
  const x = el.value.trim();
  if (!x) return;
  send({ a: el.dataset.act || 'text', text: x });
  el.value = '';
}

function onKey(e) {
  if (e.key === 'Enter' && e.target?.id === 'uin') {
    e.preventDefault();
    submitInput();
  }
}

export default {
  tv: {
    mount(el) {
      el.innerHTML = '<div id="uiroot" style="height:100%"></div>';
      root = $('#uiroot', el);
    },
    // mélodies du Blind Test : jouées par la TV (synthétiseur du navigateur)
    event(e, d) {
      if (e === 'melody') sfx.melody?.(d.notes, d.bpm);
    },
    update(v, ctx) {
      paint(v, ctx);
    },
    unmount() {
      root = null;
    },
  },
  phone: {
    mount(el) {
      el.innerHTML = '<div id="uiroot" style="flex:1;min-height:0;overflow:auto"></div>';
      root = $('#uiroot', el);
      root.addEventListener('click', onClick);
      root.addEventListener('keydown', onKey);
    },
    update(v, ctx) {
      paint(v, ctx);
    },
    unmount() {
      root = null;
    },
  },
};
