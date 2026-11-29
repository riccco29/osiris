import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock } from '/js/common.js';

const INGR = { bun: '🍞', steak: '🥩', cheese: '🧀', salad: '🥬', tomato: '🍅', bacon: '🥓', onion: '🧅', pickle: '🥒', egg: '🍳' };
const NAME = { bun: 'Pain', steak: 'Steak', cheese: 'Fromage', salad: 'Salade', tomato: 'Tomate', bacon: 'Bacon', onion: 'Oignon', pickle: 'Cornichon', egg: 'Œuf' };
const KEYS = ['bun', 'steak', 'cheese', 'salad', 'tomato', 'bacon', 'onion', 'pickle', 'egg'];

injectCSS('burger', `
.bg{height:100%;display:flex;flex-direction:column;gap:1rem}
.bg .order{display:flex;align-items:center;justify-content:center;gap:.8rem;background:#fff;color:#222;border-radius:1.4rem;padding:.6rem 1.4rem;box-shadow:0 .5rem 0 #c9a46a;flex-wrap:wrap}
.bg .order .t{font-weight:900;font-size:1.4rem;color:#a2334a}
.bg .order .it{display:flex;flex-direction:column;align-items:center;font-size:2.6rem;line-height:1;font-weight:800;background:#f4ecdc;border-radius:1rem;padding:.3rem .6rem}
.bg .order .it small{font-size:.75rem;margin-top:.2rem}
.bg .stage{position:relative;flex:1;min-height:0;border-radius:1.6rem;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,#4a3a6a,#1a1430 75%)}
.bg .stage canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.bg .kitchens{position:relative;z-index:1;height:100%;display:flex}
.bg .k{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:.8rem;position:relative}
.bg .k.done .who{color:var(--grn)}
.bg .k .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.5rem;background:#0008;border-radius:99px;padding:.2rem 1.1rem .2rem .3rem}
.bg .k .info{display:flex;flex-direction:column;align-items:center;gap:.2rem;font-weight:900}
.bg .k .info .sub{background:#0008;border-radius:99px;padding:.1rem .9rem}
.bg .k .badge{position:absolute;top:3.4rem;right:1rem;font-size:2.6rem}
.bg .gn{color:var(--grn);font-weight:900;font-size:1.8rem;text-shadow:0 .2rem 0 #000a}
.bg .stack2d{flex:1;display:flex;flex-direction:column-reverse;align-items:center;justify-content:flex-start;width:100%;overflow:hidden}
.bg .stack2d span{font-size:3.6rem;line-height:.62;animation:pop .25s;filter:drop-shadow(0 .2rem .2rem #0006)}
.bgp{flex:1;min-height:0;display:flex;flex-direction:column;gap:.6rem}
.bgp .ord{display:flex;gap:.3rem;flex-wrap:wrap;justify-content:center;background:#fff;border-radius:1rem;padding:.5rem}
.bgp .ord span{font-size:1.9rem;background:#f4ecdc;border-radius:.6rem;padding:.1rem .3rem;opacity:.35}
.bgp .ord span.ok{opacity:1;background:#c8f0d0}
.bgp .ord span.nx{opacity:1;outline:.2rem solid #2ec4b6}
.bgp .keys{flex:1;min-height:0;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:1fr;gap:.5rem}
.bgp .keys button{border:0;border-radius:1.1rem;background:linear-gradient(160deg,#3b3560,#241f45);font-size:2.6rem;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 .3rem 0 #0006;touch-action:manipulation}
.bgp .keys button small{font-size:.7rem;font-weight:800;opacity:.7}
.bgp .keys button:active{transform:translateY(.25rem);box-shadow:none;background:#4a4285}
.bgp.lock .keys{opacity:.35;pointer-events:none}
`);

// ====================================================================== 3D (TV)
const LAYER_H = { bun: 0.42, steak: 0.32, cheese: 0.09, salad: 0.16, tomato: 0.13, bacon: 0.1, onion: 0.1, pickle: 0.1, egg: 0.14 };
const TOP_H = 0.95;

let root;
let T = null; // module three.js (chargé à la demande)
let G = null; // état 3D { renderer, scene, camera, stacks, raf, ... }
let lastView = null;
let fallback = false;

function mat(c, r = 0.6) {
  return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.02 });
}

function makeLayer(k, isTop) {
  const g = new T.Group();
  const add = (geo, color, x = 0, y = 0, z = 0, r = 0.6) => {
    const m = new T.Mesh(geo, mat(color, r));
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  if (k === 'bun' && !isTop) {
    add(new T.CylinderGeometry(1.25, 1.12, 0.42, 36), 0xe0a45a, 0, 0.21, 0);
  } else if (k === 'bun') {
    const dome = add(new T.SphereGeometry(1.3, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9923f, 0, 0, 0);
    dome.scale.y = 0.72;
    for (let i = 0; i < 12; i++) {
      const th = 0.25 + Math.random() * 0.95;
      const ph = Math.random() * Math.PI * 2;
      const s = add(new T.SphereGeometry(0.07, 8, 6), 0xfff3d6, Math.sin(th) * Math.cos(ph) * 1.3, Math.cos(th) * 1.3 * 0.72 + 0.01, Math.sin(th) * Math.sin(ph) * 1.3, 0.5);
      s.scale.set(1.2, 0.6, 0.8);
      s.rotation.y = ph;
    }
  } else if (k === 'steak') {
    add(new T.CylinderGeometry(1.12, 1.08, 0.32, 32), 0x6b3a22, 0, 0.16, 0, 0.9);
    for (let i = -1; i <= 1; i++) {
      const m = add(new T.BoxGeometry(1.9, 0.02, 0.09), 0x2e1809, 0, 0.325, i * 0.4, 0.9);
      m.rotation.y = 0.7;
    }
  } else if (k === 'cheese') {
    const m = add(new T.BoxGeometry(2.35, 0.08, 2.35), 0xffcf33, 0, 0.05, 0, 0.35);
    m.rotation.y = Math.PI / 4;
  } else if (k === 'salad') {
    const geo = new T.CylinderGeometry(1.3, 1.3, 0.1, 44, 3);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const rr = Math.hypot(p.getX(i), p.getZ(i));
      p.setY(i, p.getY(i) + Math.sin(a * 9) * 0.07 * (rr / 1.3));
      p.setX(i, p.getX(i) * (1 + Math.sin(a * 6) * 0.05));
    }
    geo.computeVertexNormals();
    const m = add(geo, 0x6bbf3a, 0, 0.1, 0, 0.8);
    m.material.side = T.DoubleSide;
  } else if (k === 'tomato') {
    add(new T.CylinderGeometry(0.88, 0.88, 0.12, 28), 0xe63946, -0.45, 0.07, -0.2, 0.35);
    add(new T.CylinderGeometry(0.88, 0.88, 0.12, 28), 0xe63946, 0.45, 0.07, 0.25, 0.35);
    add(new T.CylinderGeometry(0.5, 0.5, 0.125, 20), 0xff7a85, -0.45, 0.075, -0.2, 0.3);
    add(new T.CylinderGeometry(0.5, 0.5, 0.125, 20), 0xff7a85, 0.45, 0.075, 0.25, 0.3);
  } else if (k === 'bacon') {
    for (const [rot, x] of [[0.35, -0.2], [-0.35, 0.3]]) {
      const b = add(new T.BoxGeometry(2.4, 0.08, 0.55), 0xb5473c, x, 0.05, 0, 0.7);
      b.rotation.y = rot;
      const s = add(new T.BoxGeometry(2.4, 0.085, 0.14), 0xf1c6a8, x, 0.052, 0, 0.7);
      s.rotation.y = rot;
    }
  } else if (k === 'onion') {
    const a = add(new T.TorusGeometry(0.85, 0.07, 8, 36), 0xd8b4e2, 0, 0.07, 0, 0.5);
    a.rotation.x = Math.PI / 2;
    const b = add(new T.TorusGeometry(0.55, 0.06, 8, 30), 0xe8d0ee, 0, 0.07, 0, 0.5);
    b.rotation.x = Math.PI / 2;
  } else if (k === 'pickle') {
    for (const [x, z] of [[-0.6, -0.3], [0.5, -0.5], [0.05, 0.55]]) add(new T.CylinderGeometry(0.38, 0.38, 0.1, 22), 0x5f8f2a, x, 0.06, z, 0.45);
  } else if (k === 'egg') {
    const w = add(new T.CylinderGeometry(1.0, 1.0, 0.09, 30), 0xfffdf2, 0, 0.05, 0, 0.4);
    w.scale.set(1, 1, 0.9);
    const y = add(new T.SphereGeometry(0.34, 20, 12), 0xffb703, 0.1, 0.1, 0, 0.25);
    y.scale.y = 0.6;
  }
  return g;
}

function initGL(stage) {
  const canvas = stage.querySelector('canvas.gl');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 16 / 9, 0.1, 100);
  const hemi = new T.HemisphereLight(0xfff4e0, 0x4a3a6a, 0.9);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 1.5);
  sun.position.set(5, 12, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -16;
  sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 10;
  sun.shadow.camera.bottom = -4;
  scene.add(sun);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 30), new T.ShadowMaterial({ opacity: 0.35 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  G = { renderer, scene, camera, canvas, stage, stacks: {}, key: '', last: performance.now(), raf: 0, w: 0, h: 0, ids: [] };
  const resize = () => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (!w || !h || (w === G.w && h === G.h)) return;
    G.w = w;
    G.h = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    layout();
  };
  G.resize = resize;
  G.ro = new ResizeObserver(resize);
  G.ro.observe(stage);
  resize();
  const loop = (now) => {
    G.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - G.last) / 1000);
    G.last = now;
    resize();
    step(dt);
    renderer.render(scene, camera);
  };
  G.raf = requestAnimationFrame(loop);
}

/** Place la caméra et les piles de façon à ce que chaque burger soit centré sur sa colonne d'écran. */
function layout() {
  if (!G) return;
  const n = Math.max(1, G.ids.length);
  const { camera } = G;
  const dist = 20;
  camera.position.set(0, 5.4, dist);
  camera.lookAt(0, 3.9, 0);
  const halfH = Math.tan((camera.fov * Math.PI) / 360) * dist;
  const halfW = halfH * camera.aspect;
  const spacing = (2 * halfW) / n;
  const scale = Math.min(2.1, spacing / 4.4);
  G.ids.forEach((id, i) => {
    const st = G.stacks[id];
    if (!st) return;
    st.group.position.set(-halfW + (i + 0.5) * spacing, 0, 0);
    st.group.scale.setScalar(scale);
  });
}

function stackTop(st) {
  let y = 0;
  st.layers.forEach((l) => { if (!l.falling) y = Math.max(y, l.target + l.h); });
  return y;
}

function addLayer(st, k, isTop, y0) {
  const mesh = makeLayer(k, isTop);
  const h = isTop ? TOP_H : LAYER_H[k] ?? 0.12;
  const target = st.layers.some((l) => !l.falling) ? stackTop(st) : 0.12;
  mesh.position.y = target + 6;
  mesh.rotation.y = Math.random() * 6.28;
  st.group.add(mesh);
  st.layers.push({ mesh, k, h, target, vy: -4, falling: false, settled: false });
  void y0;
}

function collapse(st) {
  for (const l of st.layers) {
    if (l.falling) continue;
    l.falling = true;
    l.vx = (Math.random() - 0.5) * 7;
    l.vz = (Math.random() - 0.3) * 6;
    l.vy = 3 + Math.random() * 4;
    l.spin = (Math.random() - 0.5) * 8;
  }
}

function step(dt) {
  for (const st of Object.values(G.stacks)) {
    for (let i = st.layers.length - 1; i >= 0; i--) {
      const l = st.layers[i];
      const m = l.mesh;
      if (l.falling) {
        l.vy -= 22 * dt;
        m.position.x += l.vx * dt;
        m.position.y += l.vy * dt;
        m.position.z += l.vz * dt;
        m.rotation.x += l.spin * dt;
        m.rotation.z += l.spin * 0.6 * dt;
        if (m.position.y < -8) {
          st.group.remove(m);
          st.layers.splice(i, 1);
        }
        continue;
      }
      if (!l.settled) {
        l.vy -= 38 * dt;
        m.position.y += l.vy * dt;
        if (m.position.y <= l.target) {
          m.position.y = l.target;
          if (Math.abs(l.vy) < 3) { l.settled = true; l.vy = 0; } else l.vy = -l.vy * 0.28;
        }
      }
    }
    if (st.spin) st.group.rotation.y += dt * 1.1;
    else st.group.rotation.y *= 0.9;
  }
}

function plate() {
  const g = new T.Group();
  const p = new T.Mesh(new T.CylinderGeometry(2.0, 1.7, 0.14, 40), mat(0xf4f1ea, 0.25));
  p.position.y = 0.0;
  p.receiveShadow = true;
  p.castShadow = true;
  g.add(p);
  const rim = new T.Mesh(new T.TorusGeometry(1.95, 0.06, 8, 48), mat(0xd8d2c4, 0.3));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.07;
  g.add(rim);
  return g;
}

function sync3D(v) {
  if (!G) return;
  const key = `${v.ids.join()}|${v.round}`;
  if (key !== G.key) {
    for (const st of Object.values(G.stacks)) G.scene.remove(st.group);
    G.stacks = {};
    G.ids = v.ids.slice();
    G.key = key;
    for (const id of v.ids) {
      const group = new T.Group();
      group.add(plate());
      G.scene.add(group);
      G.stacks[id] = { group, layers: [], spin: false, count: 0 };
    }
    layout();
  }
  for (const id of v.ids) {
    const st = G.stacks[id];
    const want = v.prog[id] ?? 0;
    const alive = st.layers.filter((l) => !l.falling).length;
    if (want < alive) collapse(st);
    else {
      let have = st.layers.filter((l) => !l.falling).length;
      while (have < want) {
        addLayer(st, v.order[have], have === v.order.length - 1);
        have++;
      }
    }
    st.spin = v.done.includes(id) || v.phase === 'result';
  }
}

async function ensure3D(stage) {
  try {
    T = T ?? (await import('/vendor/three.module.min.js'));
    if (!root || !stage.isConnected) return;
    initGL(stage);
    if (lastView) sync3D(lastView);
  } catch (err) {
    console.warn('3D indisponible, affichage simple', err);
    fallback = true;
    if (lastView) render2D(lastView);
  }
}

// ----------------------------------------------------------------------- vues
let ctxTv = null;

function overlay(v, pm) {
  return v.ids.map((id) => {
    const p = v.prog[id];
    const done = v.done.includes(id);
    return `<div class="k ${done ? 'done' : ''}"><div class="who">${avatarHTML(pm[id], 'lg')}${esc(pm[id]?.name ?? '')}</div>${done ? `<span class="badge">${['🥇', '🥈', '🥉', '4'][v.done.indexOf(id)]}</span>` : ''}
      ${fallback ? `<div class="stack2d">${v.order.slice(0, p).map((k) => `<span>${INGR[k]}</span>`).join('')}</div>` : '<div style="flex:1"></div>'}
      <div class="info"><div class="sub">${p} / ${v.order.length}${(v.lock[id] ?? 0) > clock.now() ? ' 💥 raté !' : ''}</div>${v.gain[id] !== undefined ? `<div class="gn">+${v.gain[id]}</div>` : ''}</div></div>`;
  }).join('');
}

function headHTML(v) {
  return `<div class="row" style="justify-content:space-between"><span class="pill">🍔 Commande ${v.round} / ${v.R}</span><span class="h1">${v.phase === 'cook' || v.phase === 'ready' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'cook' ? barHTML(v.t0, v.deadline) : ''}`;
}

function render2D(v) {
  const k = $('#bgk', root);
  if (k) setHTML(k, overlay(v, ctxTv.pmap));
}

export default {
  tv: {
    mount(el, ctx) {
      ctxTv = ctx;
      el.innerHTML = '<div class="bg" id="bg"><div id="bgh"></div><div id="bgo"></div><div class="stage" id="bgs"><canvas class="gl"></canvas><div class="kitchens" id="bgk"></div></div><div class="row gap2 wrap" id="bgb" style="justify-content:center"></div></div>';
      root = $('#bg', el);
      lastView = null;
      fallback = false;
      G = null;
      ensure3D($('#bgs', el));
    },
    unmount() {
      if (G) {
        cancelAnimationFrame(G.raf);
        G.ro?.disconnect();
        G.renderer.dispose();
      }
      G = null;
      root = null;
    },
    update(v, ctx) {
      if (!root) return;
      ctxTv = ctx;
      const pm = ctx.pmap;
      lastView = v;
      setHTML($('#bgh', root), headHTML(v));
      setHTML($('#bgo', root), v.phase === 'ready' ? '<div class="h1 tc">Prépare-toi à cuisiner !</div>' : `<div class="order"><span class="t">COMMANDE :</span>${v.order.map((k) => `<span class="it">${INGR[k]}<small>${NAME[k]}</small></span>`).join('')}</div>`);
      setHTML($('#bgk', root), overlay(v, pm));
      setHTML($('#bgb', root), v.board.map((b) => `<span class="chip" style="--c:${pm[b.id]?.color}">${avatarHTML(pm[b.id], 'sm')}<b>${esc(pm[b.id]?.name ?? '')}</b> ${b.score}</span>`).join(''));
      if (G) sync3D(v);
    },
  },

  phone: {
    mount(el, ctx) {
      el.innerHTML = '<div class="bgp" id="bgp"></div>';
      root = $('#bgp', el);
      root.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('button[data-k]');
        if (!b) return;
        e.preventDefault();
        ctx.vibrate(12);
        ctx.send({ a: 'tap', k: b.dataset.k });
      });
    },
    update(v, ctx) {
      const me = ctx.me.id;
      const p = v.prog[me];
      const locked = (v.lock[me] ?? 0) > ctx.clock.now() || v.phase !== 'cook' || v.done.includes(me);
      const html = `<div class="row" style="justify-content:space-between"><b>Commande ${v.round}/${v.R}</b><span class="h3">${v.phase === 'cook' ? cdHTML(v.deadline) : ''}</span></div>${v.phase === 'cook' ? barHTML(v.t0, v.deadline) : ''}
        <div class="ord">${v.order.map((k, i) => `<span class="${i < p ? 'ok' : i === p ? 'nx' : ''}">${INGR[k]}</span>`).join('')}</div>
        <div class="tc h3" style="color:${v.done.includes(me) ? 'var(--grn)' : '#fff'}">${v.phase === 'ready' ? 'Prépare-toi…' : v.done.includes(me) ? `✅ Terminé ! +${v.gain[me] ?? 0}` : v.phase === 'result' ? `+${v.gain[me] ?? 0}` : (v.lock[me] ?? 0) > ctx.clock.now() ? '💥 Raté ! On recommence…' : 'Touche les ingrédients dans l’ordre !'}</div>
        <div class="keys">${KEYS.map((k) => `<button data-k="${k}">${INGR[k]}<small>${NAME[k]}</small></button>`).join('')}</div>`;
      root.classList.toggle('lock', locked);
      setHTML(root, html);
      const left = (v.lock[me] ?? 0) - ctx.clock.now();
      if (left > 0) setTimeout(() => root.classList.toggle('lock', v.phase !== 'cook' || v.done.includes(me)), left);
    },
  },
};
