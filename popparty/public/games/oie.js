import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock, LITE } from '/js/common.js';

const END = 63;
const GEESE = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59];
const CHAL = [8, 17, 26, 35, 47, 56];
const FIX = { 6: ['🌉', 'Pont'], 19: ['🏨', 'Auberge'], 31: ['🕳️', 'Puits'], 42: ['🌀', 'Labyrinthe'], 52: ['⛓️', 'Prison'], 58: ['💀', 'Mort'] };
const TAGICON = { goose: '🪿', bridge: '🌉', inn: '🏨', well: '🕳️', maze: '🌀', prison: '⛓️', death: '💀' };
const TAGTXT = { goose: 'Oie : on rejoue !', bridge: 'Pont → case 12', inn: 'Auberge : 1 tour', well: 'Puits : 2 tours', maze: 'Labyrinthe → case 30', prison: 'Prison : 2 tours', death: 'Mort → case 1' };
const FACE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const WALK_MS = 240;
const JUMP_MS = 850;

injectCSS('oie', `
.oi{position:relative;height:100%;border-radius:1.6rem;overflow:hidden;background:radial-gradient(ellipse at 50% 35%,#27406b,#0c1226 80%)}
.oi canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.oi .flat{position:absolute;left:21rem;right:21rem;top:13.2rem;bottom:5.8rem;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr);gap:.25rem}
.oi .flat .ft{position:relative;background:var(--t);border-radius:.5rem;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0}
.oi .flat .ft i{position:absolute;left:.3rem;top:.1rem;font-style:normal;font-weight:900;font-size:.8rem;opacity:.85}
.oi .flat .ft span{font-size:1.5rem;opacity:.9}
.oi .flat .pw{position:absolute;inset:0;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.1rem}
.oi .flat .pw b{font-size:1.5rem;line-height:1;border-radius:50%;background:#000b;border:.2rem solid var(--c);padding:.05rem}
.oi .hud{position:absolute;inset:0;pointer-events:none;display:grid;grid-template-columns:19rem 1fr 19rem;grid-template-rows:1fr auto;padding:1rem;gap:1rem}
.oi .players{grid-column:1;grid-row:1;display:flex;flex-direction:column;gap:.5rem;align-self:start}
.oi .pr{display:flex;align-items:center;gap:.5rem;background:#0009;border-radius:99px;padding:.25rem 1rem .25rem .3rem;font-weight:900;font-size:1.15rem;border:3px solid transparent;border-left:.5rem solid var(--c)}
.oi .pr.turn{border-color:var(--yel);background:#3a2f0099}
.oi .pr .sq{margin-left:auto;color:var(--yel)}
.oi .pr small{font-weight:700;opacity:.8}
.oi .logbox{grid-column:3;grid-row:1;display:flex;flex-direction:column;gap:.4rem;align-self:start;justify-content:flex-start}
.oi .lg{background:#0009;border-radius:.8rem;padding:.35rem .7rem;font-weight:700;font-size:.95rem;animation:slidein .3s}
.oi .center{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:.8rem;padding-top:.3rem}
.oi .banner{background:#000b;border-radius:99px;padding:.4rem 1.6rem;font-weight:900;font-size:1.7rem;text-align:center}
.oi .opts{grid-column:1/4;grid-row:2;display:flex;gap:.8rem;justify-content:center;align-items:stretch;min-height:0}
.oi .opt{background:#000b;border-radius:1.2rem;padding:.5rem 1.1rem;text-align:center;font-weight:900;min-width:12rem}
.oi .opt b{font-size:2rem;display:block}
.oi .opt small{display:block;font-size:.85rem;opacity:.85;font-weight:700}
.oi .dicebox{display:flex;gap:1.6rem;perspective:60rem;min-height:5.6rem;align-items:center}
.die{--s:4.6rem;position:relative;width:var(--s);height:var(--s);transform-style:preserve-3d;transition:transform 1.5s cubic-bezier(.2,.8,.2,1)}
.die .f{position:absolute;inset:0;background:#fff;border-radius:.7rem;border:.15rem solid #ddd;display:flex;align-items:center;justify-content:center;font-size:3.2rem;color:#222;backface-visibility:hidden;box-shadow:inset 0 0 .6rem #0003}
.die .f.f1{transform:translateZ(calc(var(--s)/2))}
.die .f.f6{transform:rotateY(180deg) translateZ(calc(var(--s)/2))}
.die .f.f2{transform:rotateY(90deg) translateZ(calc(var(--s)/2))}
.die .f.f5{transform:rotateY(-90deg) translateZ(calc(var(--s)/2))}
.die .f.f3{transform:rotateX(90deg) translateZ(calc(var(--s)/2))}
.die .f.f4{transform:rotateX(-90deg) translateZ(calc(var(--s)/2))}
.oi .chal{background:#000c;border-radius:1.6rem;padding:1rem 1.8rem;min-width:30rem;max-width:44rem;text-align:center;border:.25rem solid var(--yel)}
.oi .chal .q{font-size:1.6rem;font-weight:900;margin:.4rem 0}
.oi .chal .ans{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin-top:.5rem}
.oi .chal .ans div{background:#ffffff18;border-radius:.8rem;padding:.4rem .6rem;font-weight:800}
.oi .chal .ans div.ok{background:#1d7a4a}
.oi .chal .ans div.ko{background:#a2334a}
.oi .chal .meter{position:relative;height:2rem;border-radius:99px;background:#ffffff22;overflow:hidden;margin-top:.6rem}
.oi .chal .meter i{position:absolute;top:0;bottom:0;background:linear-gradient(90deg,#2ec4b6,#06d6a0)}
.oi .chal .tgt{position:absolute;top:0;bottom:0;left:36%;width:28%;background:#ffd16655;border-left:.2rem solid #ffd166;border-right:.2rem solid #ffd166}
.oi .chal .tgt2{position:absolute;top:0;bottom:0;left:44%;width:12%;background:#ffd166aa}
.oi .chal .cur{position:absolute;top:0;bottom:0;width:.5rem;margin-left:-.25rem;background:#fff;box-shadow:0 0 .6rem #fff}
.oip{flex:1;min-height:0;display:flex;flex-direction:column;gap:.7rem}
.oip .roll{font-size:2.3rem;padding:2rem}
.oip .dc{display:flex;gap:1rem;justify-content:center;font-size:5rem;line-height:1}
.oip .op{display:flex;align-items:center;gap:.8rem;text-align:left;justify-content:flex-start}
.oip .op b{font-size:2rem;min-width:3.6rem;text-align:center}
.oip .op small{display:block;opacity:.8;font-weight:700}
.oip .prs{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center}
.oip .tapbtn{flex:1;min-height:12rem;border:0;border-radius:2rem;font-size:3rem;font-weight:900;color:#fff;background:linear-gradient(160deg,#ff9f1c,#e63946);box-shadow:0 .6rem 0 #7a2a1a;touch-action:manipulation;user-select:none}
.oip .tapbtn:active{transform:translateY(.4rem);box-shadow:none}
.oip .tbar{position:relative;height:3.4rem;border-radius:99px;background:#ffffff18;overflow:hidden}
.oip .tbar .z1{position:absolute;top:0;bottom:0;left:36%;width:28%;background:#ffd16644}
.oip .tbar .z2{position:absolute;top:0;bottom:0;left:44%;width:12%;background:#ffd166bb}
.oip .tbar .mk{position:absolute;top:0;bottom:0;width:.8rem;margin-left:-.4rem;border-radius:99px;background:#fff;box-shadow:0 0 1rem #fff}
`);

// ============================================================= plateau en spirale
const SPIRAL = (() => {
  const pts = [];
  let r = 15.5;
  let th = 0.6;
  const step = 2.35;
  const k = 5.0 / (2 * Math.PI);
  for (let i = 0; i <= END; i++) {
    pts.push([Math.cos(th) * r, Math.sin(th) * r]);
    const dth = step / r;
    th += dth;
    r = Math.max(1.4, r - k * dth * 1.0);
  }
  return pts;
})();

const tileInfo = (n) => {
  if (n === 0) return { c: '#4cc9f0', e: '🏁' };
  if (n === END) return { c: '#f2b705', e: '🏆' };
  if (GEESE.includes(n)) return { c: '#3fbf8a', e: '🪿' };
  if (CHAL.includes(n)) return { c: '#e9a23b', e: '❓' };
  if (FIX[n]) return { c: { 6: '#c98b4a', 19: '#d8a24a', 31: '#4a8fc9', 42: '#8a5ac9', 52: '#7d7d8a', 58: '#c93a4a' }[n], e: FIX[n][0] };
  return { c: n % 2 ? '#5a73d1' : '#6e86e2', e: '' };
};

let root;
let T = null;
let G = null;
let lastView = null;
let fallback = false;
let ctxTv = null;
let diceKey = '';

function tex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

function buildBoard() {
  const g = new T.Group();
  const ground = new T.Mesh(new T.CylinderGeometry(19.5, 19.8, 0.5, 64), new T.MeshStandardMaterial({ color: 0x1b4d3e, roughness: 0.95 }));
  ground.position.y = -0.3;
  ground.receiveShadow = true;
  g.add(ground);
  const ring = new T.Mesh(new T.TorusGeometry(19.6, 0.28, 10, 80), new T.MeshStandardMaterial({ color: 0xe8c36a, roughness: 0.4, metalness: 0.2 }));
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -0.04;
  g.add(ring);
  SPIRAL.forEach(([x, z], n) => {
    const { c, e } = tileInfo(n);
    const big = n === END;
    const rad = big ? 2.4 : 1.12;
    const body = new T.Mesh(new T.CylinderGeometry(rad, rad * 1.04, big ? 0.5 : 0.3, 6), new T.MeshStandardMaterial({ color: new T.Color(c).multiplyScalar(0.7), roughness: 0.7 }));
    body.position.set(x, big ? 0.25 : 0.15, z);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);
    const top = new T.Mesh(
      new T.PlaneGeometry(rad * 1.75, rad * 1.75),
      new T.MeshStandardMaterial({
        map: tex(160, 160, (ctx, w, h) => {
          ctx.fillStyle = c;
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff22';
          ctx.fillRect(0, 0, w, h * 0.5);
          if (e) { ctx.font = `${big ? 96 : 82}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, w / 2, h / 2 + 8); }
          ctx.font = '900 34px system-ui';
          ctx.textAlign = 'left';
          ctx.fillStyle = '#fff';
          ctx.strokeStyle = '#0008';
          ctx.lineWidth = 6;
          if (n > 0) { ctx.strokeText(String(n), 12, 38); ctx.fillText(String(n), 12, 38); }
        }),
        roughness: 0.6,
      }),
    );
    top.material.emissiveMap = top.material.map;
    top.material.emissive = new T.Color(0xffffff);
    top.material.emissiveIntensity = 0.45;
    top.rotation.x = -Math.PI / 2;
    top.rotation.z = Math.PI / 6;
    top.position.set(x, (big ? 0.5 : 0.3) + 0.01, z);
    g.add(top);
  });
  return g;
}

function makePawn(color, name) {
  const g = new T.Group();
  const m = new T.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.1 });
  const base = new T.Mesh(new T.CylinderGeometry(0.5, 0.58, 0.18, 24), m);
  base.position.y = 0.09;
  const body = new T.Mesh(new T.ConeGeometry(0.46, 1.25, 24), m);
  body.position.y = 0.8;
  const head = new T.Mesh(new T.SphereGeometry(0.36, 24, 16), m);
  head.position.y = 1.6;
  for (const o of [base, body, head]) { o.castShadow = true; g.add(o); }
  const label = new T.Sprite(new T.SpriteMaterial({
    map: tex(320, 80, (ctx, w, h) => {
      ctx.font = '900 44px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000a';
      ctx.beginPath(); ctx.roundRect(4, 6, w - 8, h - 12, 28); ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(14, 22, 10, 36);
      ctx.fillStyle = '#fff';
      ctx.fillText(name.slice(0, 11), w / 2 + 8, h / 2 + 2);
    }),
    depthTest: false,
  }));
  label.scale.set(4, 1, 1);
  label.position.y = 2.7;
  label.renderOrder = 10;
  g.add(label);
  return g;
}

function sqPos(n, idx, count) {
  const [x, z] = SPIRAL[Math.max(0, Math.min(END, n))];
  const a = (idx / Math.max(1, count)) * Math.PI * 2;
  const off = n === END ? 1.3 : 0.5;
  return [x + Math.cos(a) * off, z + Math.sin(a) * off];
}

function initGL(stage) {
  const canvas = $('canvas.gl', stage);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(38, 16 / 9, 0.1, 200);
  scene.add(new T.HemisphereLight(0xdfe9ff, 0x2a3a3a, 0.95));
  const sun = new T.DirectionalLight(0xffffff, 1.35);
  sun.position.set(-10, 28, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 80 });
  scene.add(sun);
  scene.add(buildBoard());
  G = { renderer, scene, camera, stage, pawns: {}, ids: [], w: 0, h: 0, raf: 0, last: performance.now(), look: new T.Vector3(0, 0, 0), yaw: 0, t: 0 };
  const loop = (now) => {
    G.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - G.last) / 1000);
    G.last = now;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w && h && (w !== G.w || h !== G.h)) {
      G.w = w;
      G.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    stepPawns(dt);
    stepCamera(dt);
    renderer.render(scene, camera);
  };
  G.raf = requestAnimationFrame(loop);
}

function stepCamera(dt) {
  G.t += dt;
  const turnId = lastView?.turn;
  const p = G.pawns[turnId];
  const tx = p ? p.group.position.x * 0.35 : 0;
  const tz = p ? p.group.position.z * 0.35 : 0;
  G.look.x += (tx - G.look.x) * Math.min(1, dt * 1.5);
  G.look.z += (tz - G.look.z) * Math.min(1, dt * 1.5);
  const yaw = Math.sin(G.t * 0.12) * 0.28;
  const d = 36;
  const pol = 0.98; // inclinaison
  G.camera.position.set(G.look.x + Math.sin(yaw) * d * Math.sin(pol), d * Math.cos(pol), G.look.z + Math.cos(yaw) * d * Math.sin(pol));
  G.camera.lookAt(G.look.x, 0, G.look.z);
}

function stepPawns(dt) {
  for (const id of G.ids) {
    const p = G.pawns[id];
    if (!p) continue;
    if (!p.anim && p.queue.length) {
      const m = p.queue.shift();
      p.anim = { ...m, t: 0, from: [p.group.position.x, p.group.position.z] };
    }
    if (p.anim) {
      const a = p.anim;
      a.t += dt * 1000;
      const k = Math.min(1, a.t / a.dur);
      const e = k * k * (3 - 2 * k);
      p.group.position.x = a.from[0] + (a.to[0] - a.from[0]) * e;
      p.group.position.z = a.from[1] + (a.to[1] - a.from[1]) * e;
      p.group.position.y = Math.sin(k * Math.PI) * a.arc + 0.3;
      if (k >= 1) { p.group.position.y = 0.3; p.anim = null; }
    } else if (lastView) {
      // aucune animation en cours : on recale le pion sur sa vraie case (reconnexion, nouvelle partie…)
      const want = lastView.pos[id] ?? 0;
      if (p.sq !== want) {
        const idx = G.ids.indexOf(id);
        p.queue.push({ to: sqPos(want, idx, G.ids.length), dur: 500, arc: 1.5 });
        p.sq = want;
      }
    }
    // petit balancement du pion dont c'est le tour
    p.group.rotation.y += dt * (id === lastView?.turn ? 1.8 : 0.3);
  }
}

function queueMove(id, segs) {
  const p = G?.pawns[id];
  if (!p) return;
  const idx = G.ids.indexOf(id);
  for (const s of segs) {
    if (s.kind === 'walk') {
      for (const c of s.cells) { p.queue.push({ to: sqPos(c, idx, G.ids.length), dur: WALK_MS, arc: 0.7 }); p.sq = c; }
    } else if (s.to !== p.sq) {
      p.queue.push({ to: sqPos(s.to, idx, G.ids.length), dur: JUMP_MS, arc: 5 });
      p.sq = s.to;
    }
  }
}

function syncPawns(v, pm) {
  if (!G) return;
  if (v.ids.join() !== G.ids.join()) {
    for (const p of Object.values(G.pawns)) G.scene.remove(p.group);
    G.pawns = {};
    G.ids = v.ids.slice();
    v.ids.forEach((id, i) => {
      const g = makePawn(pm[id]?.color ?? '#ffffff', pm[id]?.name ?? '');
      const [x, z] = sqPos(v.pos[id] ?? 0, i, v.ids.length);
      g.position.set(x, 0.3, z);
      G.scene.add(g);
      G.pawns[id] = { group: g, queue: [], anim: null, sq: v.pos[id] ?? 0 };
    });
  }
}

// Plateau à plat (mode léger ou 3D indisponible) : 8 × 8 cases en serpentin, pions = avatars.
function render2DBoard(v, pm) {
  const el = $('#oiflat', root);
  if (!el || !v) return;
  const cols = 8;
  const at = {};
  (v.ids ?? []).forEach((id) => { (at[v.pos?.[id] ?? 0] ??= []).push(id); });
  let h = '';
  for (let n = 0; n <= END; n++) {
    const row = Math.floor(n / cols);
    const col = row % 2 ? cols - 1 - (n % cols) : n % cols;
    const { c, e } = tileInfo(n);
    const pawns = (at[n] ?? []).map((id) => `<b style="--c:${pm[id]?.color ?? '#fff'}">${esc(pm[id]?.avatar ?? '🙂')}</b>`).join('');
    h += `<div class="ft" style="grid-row:${cols - row};grid-column:${col + 1};--t:${c}"><i>${n || ''}</i><span>${e}</span><div class="pw">${pawns}</div></div>`;
  }
  setHTML(el, h);
}

async function ensure3D(stage) {
  if (LITE) {
    fallback = true;
    if (lastView) render2DBoard(lastView, ctxTv.pmap);
    return;
  }
  try {
    T = T ?? (await import('/vendor/three.module.min.js'));
    if (!root || !stage.isConnected) return;
    initGL(stage);
    if (lastView) syncPawns(lastView, ctxTv.pmap);
  } catch (err) {
    console.warn('3D indisponible', err);
    fallback = true;
    if (lastView) render2DBoard(lastView, ctxTv.pmap);
  }
}

// ------------------------------------------------------------------------ dés
function dieHTML(v) {
  return `<div class="die" data-v="${v}">${[1, 2, 3, 4, 5, 6].map((f) => `<div class="f f${f}">${FACE[f]}</div>`).join('')}</div>`;
}
const ROT = { 1: 'rotateX(0deg) rotateY(0deg)', 6: 'rotateY(180deg)', 2: 'rotateY(-90deg)', 5: 'rotateY(90deg)', 3: 'rotateX(-90deg)', 4: 'rotateX(90deg)' };
function rollDice(box, d) {
  box.innerHTML = d.map(dieHTML).join('');
  const dies = $$('.die', box);
  dies.forEach((el, i) => {
    el.style.transition = 'none';
    el.style.transform = `rotateX(${i ? -360 : 360}deg) rotateY(${i ? 540 : -540}deg)`;
    void el.offsetWidth;
    requestAnimationFrame(() => {
      el.style.transition = 'transform 1.5s cubic-bezier(.2,.8,.2,1)';
      el.style.transform = `${ROT[el.dataset.v]} rotateZ(${i ? 8 : -6}deg)`;
    });
  });
}

// ------------------------------------------------------------------------ vues
function hudHTML(v, pm) {
  const cur = v.turn;
  const players = v.ids.map((id) => `<div class="pr ${id === cur && v.phase !== 'over' ? 'turn' : ''}" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}${esc(pm[id]?.name ?? '')}${v.skip[id] > 0 ? ' <small>💤</small>' : ''}<span class="sq">${v.pos[id] === 0 ? '🏁' : v.pos[id]}</span></div>`).join('');
  const log = v.log.slice(-5).map((t) => `<div class="lg">${esc(t)}</div>`).join('');
  const nm = esc(pm[cur]?.name ?? '');
  let center = '';
  if (v.phase === 'roll') center = `<div class="banner">🎲 ${nm}, lance les dés ! ${cdHTML(v.deadline)}</div>`;
  else if (v.phase === 'rolling') center = `<div class="banner">🎲 ${nm} lance…</div>`;
  else if (v.phase === 'choose') center = `<div class="banner">🤔 ${nm} choisit son déplacement ${cdHTML(v.deadline)}</div>`;
  else if (v.phase === 'moving') center = `<div class="banner">${nm} avance…</div>`;
  else if (v.phase === 'info') center = `<div class="banner">${nm} passe son tour 💤</div>`;
  else if (v.phase === 'over') center = `<div class="banner" style="font-size:2.4rem">🏆 ${esc(pm[v.winner]?.name ?? '')} gagne !</div>`;
  let chal = '';
  const ch = v.ch;
  if ((v.phase === 'challenge' || v.phase === 'chres') && ch) {
    if (ch.kind === 'quiz') {
      chal = `<div class="chal"><div class="h3">❓ Défi quiz pour ${nm} ${v.phase === 'challenge' ? cdHTML(v.deadline) : ''}</div><div class="q">${esc(ch.q)}</div><div class="ans">${ch.opts.map((o, i) => `<div class="${ch.done ? (i === ch.correct ? 'ok' : i === ch.picked ? 'ko' : '') : ''}">${'ABCD'[i]}. ${esc(o)}</div>`).join('')}</div>${ch.done ? `<div class="h3" style="margin-top:.5rem">${esc(ch.text ?? '')}</div>` : ''}</div>`;
    } else if (ch.kind === 'taps') {
      chal = `<div class="chal"><div class="h3">👆 Défi tape-tape pour ${nm}</div><div class="q">Tape le plus vite possible sur ton téléphone !</div><div class="meter"><i style="width:${Math.min(100, ((ch.count ?? 0) / 30) * 100)}%"></i></div><div class="h2">${ch.count ?? 0} taps ${ch.done ? '— ' + esc(ch.text ?? '') : ''}</div></div>`;
    } else {
      chal = `<div class="chal"><div class="h3">🎯 Défi timing pour ${nm}</div><div class="q">Arrête le curseur dans la zone dorée !</div><div class="meter" id="oimt"><div class="tgt"></div><div class="tgt2"></div><div class="cur" id="oicur" style="left:${ch.done ? (ch.cursor ?? 0.5) * 100 : 0}%"></div></div>${ch.done ? `<div class="h3" style="margin-top:.5rem">${esc(ch.text ?? '')}</div>` : ''}</div>`;
    }
  }
  const opts = v.phase === 'choose' && v.opts ? `<div class="opts">${v.opts.map((o) => `<div class="opt"><b>${o.n}</b>case ${o.final}${o.win ? ' 🏆' : ''}<small>${o.tag.map((t) => TAGICON[t]).join(' ')} ${o.challenge ? '❓' : ''}</small></div>`).join('')}</div>` : '';
  return { players, log, center, chal, opts };
}

let tvTimer = 0;
function animateTiming() {
  tvTimer = requestAnimationFrame(animateTiming);
  const v = lastView;
  const cur = $('#oicur', root ?? document);
  if (!v || !cur || !v.ch || v.ch.kind !== 'timing' || v.ch.done) return;
  const dt = clock.now() - v.t0;
  const p = v.ch.period;
  const u = (((dt % (2 * p)) + 2 * p) % (2 * p)) / p;
  cur.style.left = `${(u < 1 ? u : 2 - u) * 100}%`;
}

export default {
  tv: {
    mount(el, ctx) {
      ctxTv = ctx;
      el.innerHTML = '<div class="oi" id="oi"><canvas class="gl"></canvas><div class="flat" id="oiflat"></div><div class="hud"><div class="players" id="oip1"></div><div class="center" id="oic"></div><div class="logbox" id="oil"></div><div class="opts" id="oio"></div></div></div>';
      root = $('#oi', el);
      lastView = null;
      fallback = false;
      G = null;
      diceKey = '';
      cancelAnimationFrame(tvTimer);
      tvTimer = requestAnimationFrame(animateTiming);
      ensure3D(root);
    },
    unmount() {
      cancelAnimationFrame(tvTimer);
      if (G) {
        cancelAnimationFrame(G.raf);
        G.renderer.dispose();
      }
      G = null;
      root = null;
    },
    event(e, d) {
      if (!root) return;
      if (e === 'roll') {
        diceKey = d.d.join();
        let box = $('#oidice', root);
        if (!box) return;
        rollDice(box, d.d);
      } else if (e === 'move') queueMove(d.id, d.segs);
    },
    update(v, ctx) {
      if (!root) return;
      ctxTv = ctx;
      const pm = ctx.pmap;
      lastView = v;
      const h = hudHTML(v, pm);
      setHTML($('#oip1', root), h.players);
      setHTML($('#oil', root), h.log);
      setHTML($('#oio', root), h.opts);
      // zone centrale : bannière + dés (les dés ne sont pas recréés pour ne pas relancer l'animation)
      const c = $('#oic', root);
      const key = `${v.phase}|${v.turn}|${h.center}|${h.chal.length}|${v.ch?.count ?? ''}|${v.ch?.done}`;
      if (c._k !== key) {
        c._k = key;
        const keep = $('#oidice', c);
        const dd = v.dice && ['rolling', 'choose', 'moving'].includes(v.phase) ? v.dice : null;
        const box = keep ?? Object.assign(document.createElement('div'), { id: 'oidice', className: 'dicebox' });
        c.innerHTML = `${h.center}${h.chal}`;
        c.prepend(box);
        if (dd && box.dataset.k !== dd.join() + v.turn) { box.dataset.k = dd.join() + v.turn; if (v.phase !== 'rolling') { box.innerHTML = dd.map(dieHTML).join(''); $$('.die', box).forEach((el, i) => { el.style.transition = 'none'; el.style.transform = `${ROT[el.dataset.v]} rotateZ(${i ? 8 : -6}deg)`; }); } }
        if (!dd) box.innerHTML = '';
      }
      if (G) syncPawns(v, pm);
      if (fallback) render2DBoard(v, pm);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="oip" id="oip"></div>';
      root = $('#oip', el);
      lastView = null;
      let taps = 0;
      root.addEventListener('pointerdown', (e) => {
        const t = e.target.closest('[data-a]');
        if (!t) return;
        e.preventDefault();
        ctx.vibrate(t.dataset.a === 'tap' ? 10 : 25);
        if (t.dataset.a === 'tap') { taps++; $('#oitaps', root) && ($('#oitaps', root).textContent = taps); }
        ctx.send({ a: t.dataset.a, n: t.dataset.n !== undefined ? Number(t.dataset.n) : undefined, k: t.dataset.k !== undefined ? Number(t.dataset.k) : undefined });
      });
      cancelAnimationFrame(tvTimer);
      const loop = () => {
        tvTimer = requestAnimationFrame(loop);
        const v = lastView;
        const mk = $('#oimk', root ?? document);
        if (!v || !mk || !v.ch || v.ch.kind !== 'timing' || v.ch.done) return;
        const p = v.ch.period;
        const dt = ctx.clock.now() - v.t0;
        const u = (((dt % (2 * p)) + 2 * p) % (2 * p)) / p;
        mk.style.left = `${(u < 1 ? u : 2 - u) * 100}%`;
      };
      tvTimer = requestAnimationFrame(loop);
    },
    unmount() {
      cancelAnimationFrame(tvTimer);
    },
    update(v, ctx) {
      lastView = v;
      const me = ctx.me.id;
      const pm = ctx.pmap;
      const mine = v.turn === me;
      const nm = esc(pm[v.turn]?.name ?? '');
      const board = `<div class="prs">${v.ids.map((id) => `<span class="chip" style="--c:${pm[id]?.color}">${avatarHTML(pm[id], 'sm')}<b>${v.pos[id] || '🏁'}</b></span>`).join('')}</div>`;
      const head = `<div class="row" style="justify-content:space-between"><b>🪿 Case ${v.pos[me] || '🏁'} / ${END}</b><span class="h3">${v.phase === 'roll' || v.phase === 'choose' ? cdHTML(v.deadline) : ''}</span></div>${board}`;
      const dice = v.dice && ['rolling', 'choose', 'moving'].includes(v.phase) ? `<div class="dc">${v.dice.map((d) => FACE[d]).join(' ')}</div>` : '';
      let body = '';
      const ch = v.ch;
      if (v.phase === 'roll') body = mine ? '<button class="btn block xl roll" data-a="roll" style="--c:var(--teal)">🎲 Lancer les dés</button>' : `<div class="res-card"><div class="h2">Tour de ${nm}</div><div class="sub">Patience…</div></div>`;
      else if (v.phase === 'rolling') body = `<div class="res-card"><div class="h2">🎲 Les dés roulent…</div></div>`;
      else if (v.phase === 'choose') {
        body = mine
          ? `${dice}<div class="h3 tc">Choisis ton déplacement :</div>${v.opts.map((o) => `<button class="btn block op" data-a="choose" data-n="${o.n}" style="--c:${o.win ? 'var(--yel)' : o.kind === 'sum' ? 'var(--teal)' : 'var(--blue)'}"><b>+${o.n}</b><span>${o.kind === 'sum' ? 'Somme' : 'Un seul dé'} → case ${o.final}${o.win ? ' 🏆' : ''}<small>${o.tag.map((t) => `${TAGICON[t]} ${TAGTXT[t]}`).join(' · ')}${o.challenge ? ' ❓ défi' : ''}</small></span></button>`).join('')}`
          : `${dice}<div class="res-card"><div class="h2">${nm} réfléchit…</div></div>`;
      } else if (v.phase === 'moving' || v.phase === 'info') body = `${dice}<div class="res-card"><div class="h3">${nm} ${v.phase === 'info' ? 'passe son tour 💤' : 'avance…'}</div></div>`;
      else if ((v.phase === 'challenge' || v.phase === 'chres') && ch) {
        if (ch.kind === 'quiz') {
          body = mine && !ch.done
            ? `<div class="card tc" style="font-weight:800;font-size:1.15rem">${esc(ch.q)}</div>${ch.opts.map((o, i) => `<button class="btn block" data-a="ans" data-k="${i}" style="--c:var(--vio);justify-content:flex-start;text-align:left">${'ABCD'[i]}. ${esc(o)}</button>`).join('')}`
            : `<div class="res-card"><div class="h2">${ch.done ? esc(ch.text ?? '') : `❓ Défi quiz pour ${nm}`}</div></div>`;
        } else if (ch.kind === 'taps') {
          body = mine && !ch.done ? `<div class="h2 tc">👆 TAPE TAPE TAPE !</div><div class="h1 tc" id="oitaps">0</div><button class="tapbtn" data-a="tap">TAPE !</button>` : `<div class="res-card"><div class="h2">${ch.done ? esc(ch.text ?? '') : `👆 ${nm} tape…`}</div></div>`;
        } else {
          body = mine && !ch.done ? `<div class="h2 tc">🎯 Arrête le curseur dans la zone dorée !</div><div class="tbar"><div class="z1"></div><div class="z2"></div><div class="mk" id="oimk"></div></div><button class="tapbtn" data-a="stop" style="min-height:9rem">STOP !</button>` : `<div class="res-card"><div class="h2">${ch.done ? esc(ch.text ?? '') : `🎯 ${nm} vise…`}</div></div>`;
        }
      } else if (v.phase === 'over') body = `<div class="res-card"><div class="h1">🏆</div><div class="h2">${esc(pm[v.winner]?.name ?? '')} gagne !</div></div>`;
      setHTML(root, `${head}${body}`);
    },
  },
};
