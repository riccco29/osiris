import { $, $$, esc, setHTML, cdHTML, barHTML, avatarHTML, injectCSS, clock, LITE } from '/js/common.js';

const INGR = { bun: '🍞', steak: '🥩', cheese: '🧀', salad: '🥬', tomato: '🍅', bacon: '🥓', onion: '⭕', pickle: '🥒', egg: '🍳' };
const NAME = { bun: 'Pain', steak: 'Steak', cheese: 'Fromage', salad: 'Salade', tomato: 'Tomate', bacon: 'Bacon', onion: 'Oignon', pickle: 'Cornichon', egg: 'Œuf' };
const KEYS = ['bun', 'steak', 'cheese', 'salad', 'tomato', 'bacon', 'onion', 'pickle', 'egg'];

injectCSS('burger', `
.bg{height:100%;display:flex;flex-direction:column;gap:1rem}
.bg .order{display:flex;align-items:center;justify-content:center;gap:.8rem;background:#fff;color:#222;border-radius:1.4rem;padding:.6rem 1.4rem;box-shadow:0 .5rem 0 #c9a46a;flex-wrap:wrap}
.bg .order .t{font-weight:900;font-size:1.4rem;color:#a2334a}
.bg .order .it{display:flex;flex-direction:column;align-items:center;font-size:2.6rem;line-height:1;font-weight:800;background:#f4ecdc;border-radius:1rem;padding:.3rem .6rem;transition:transform .2s,opacity .2s}
.bg .order .it small{font-size:.75rem;margin-top:.2rem}
.bg .stage{position:relative;flex:1;min-height:0;border-radius:1.6rem;overflow:hidden;background:#1a1430;box-shadow:inset 0 0 6rem #000a}
.bg .stage canvas.gl{position:absolute;inset:0;width:100%;height:100%;display:block}
.bg .stage .flash{position:absolute;top:0;bottom:0;background:radial-gradient(ellipse at 50% 60%,#ff4d6d66,transparent 70%);opacity:0;pointer-events:none;transition:opacity .5s}
.bg .stage .flash.on{opacity:1;transition:none}
.bg .kitchens{position:relative;z-index:1;height:100%;display:flex}
.bg .k{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:.8rem;position:relative}
.bg .k.done .who{color:var(--grn);box-shadow:0 0 1.4rem var(--grn)}
.bg .k .who{display:flex;align-items:center;gap:.6rem;font-weight:900;font-size:1.5rem;background:#000a;border-radius:99px;padding:.2rem 1.1rem .2rem .3rem;backdrop-filter:blur(4px)}
.bg .k .info{display:flex;flex-direction:column;align-items:center;gap:.2rem;font-weight:900}
.bg .k .info .sub{background:#000a;border-radius:99px;padding:.1rem .9rem}
.bg .k .badge{position:absolute;top:3.4rem;right:1rem;font-size:2.6rem;animation:pop .4s}
.bg .gn{color:var(--grn);font-weight:900;font-size:1.8rem;text-shadow:0 .2rem 0 #000a;animation:pop .4s}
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
const LAYER_H = { bun: 0.4, steak: 0.32, cheese: 0.06, salad: 0.12, tomato: 0.12, bacon: 0.08, onion: 0.09, pickle: 0.09, egg: 0.1 };
const TOP_H = 0.95;

let root;
let T = null; // module three.js (chargé à la demande)
let G = null; // état 3D
let lastView = null;
let fallback = false;
let ctxTv = null;
const TEX = {};

// ---------------------------------------------------------------- textures procédurales
function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noise(ctx, w, h, amount, alpha = 1) {
  const id = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (Math.random() - 0.5) * amount;
    id.data[i] += n; id.data[i + 1] += n; id.data[i + 2] += n; id.data[i + 3] = 255 * alpha;
  }
  ctx.putImageData(id, 0, 0);
}
function textures() {
  if (TEX.ready) return TEX;
  TEX.ready = true;
  TEX.bump = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); noise(g, w, h, 90); }, [3, 3]);
  TEX.bun = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.35, 10, w / 2, h / 2, w * 0.75);
    gr.addColorStop(0, '#f0b45e'); gr.addColorStop(0.6, '#d98f3a'); gr.addColorStop(1, '#a8601f');
    g.fillStyle = gr; g.fillRect(0, 0, w, h); noise(g, w, h, 26);
  });
  TEX.steak = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6a3a22'; g.fillRect(0, 0, w, h); noise(g, w, h, 50);
    g.strokeStyle = '#2a1308'; g.lineWidth = 14; g.lineCap = 'round';
    for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 60, -10); g.lineTo(i * 60 + 160, h + 10); g.stroke(); }
    g.strokeStyle = '#8a4e2c'; g.lineWidth = 3;
    for (let i = 0; i < 40; i++) { g.beginPath(); const x = Math.random() * w; const y = Math.random() * h; g.moveTo(x, y); g.lineTo(x + 12, y + 8); g.stroke(); }
  });
  TEX.tomato = canvasTex(256, 256, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    gr.addColorStop(0, '#ff9a8a'); gr.addColorStop(0.55, '#e63946'); gr.addColorStop(0.92, '#b3202e'); gr.addColorStop(1, '#8e1520');
    g.fillStyle = gr; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 2, 0, 7); g.fill();
    g.strokeStyle = '#ffd1c8'; g.lineWidth = 6;
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * 100, h / 2 + Math.sin(a) * 100); g.stroke(); }
    g.fillStyle = '#ffe48a';
    for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + 0.2; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 58, h / 2 + Math.sin(a) * 58, 7, 4, a, 0, 7); g.fill(); }
  });
  TEX.pickle = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#3d6b1c'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 1, 0, 7); g.fill();
    g.fillStyle = '#8fbf4c'; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 12, 0, 7); g.fill();
    g.fillStyle = '#d6e8a8'; for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.beginPath(); g.ellipse(w / 2 + Math.cos(a) * 26, h / 2 + Math.sin(a) * 26, 5, 3, a, 0, 7); g.fill(); }
  });
  TEX.egg = canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); noise(g, w, h, 10);
  });
  TEX.wood = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#7a4a26'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = `rgba(${40 + Math.random() * 40},${20 + Math.random() * 20},10,${0.08 + Math.random() * 0.14})`; g.fillRect(0, y, w, 2 + Math.random() * 3); }
    g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, [4, 2]);
  TEX.tiles = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e9edf5'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b9c2d6'; g.lineWidth = 5;
    for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 64 + 6, j * 64 + 6, 22, 10);
  }, [7, 3]);
  TEX.soft = canvasTex(64, 64, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  return TEX;
}

function pm(opts) {
  return new T.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0, envMapIntensity: 0.7, ...opts });
}

function makeLayer(k, isTop) {
  const X = textures();
  const g = new T.Group();
  const add = (geo, material, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  if (k === 'bun' && !isTop) {
    const geo = new T.CylinderGeometry(1.25, 1.1, 0.42, 48, 4);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); if (p.getY(i) > 0) { const f = 1 + 0.05 * Math.cos((p.getY(i) / 0.21) * 1.2); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } void r; }
    geo.computeVertexNormals();
    add(geo, pm({ map: X.bun, bumpMap: X.bump, bumpScale: 0.6, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.5 }), 0, 0.21, 0);
  } else if (k === 'bun') {
    const dome = add(new T.SphereGeometry(1.32, 56, 28, 0, Math.PI * 2, 0, Math.PI / 2), pm({ map: X.bun, bumpMap: X.bump, bumpScale: 0.8, roughness: 0.45, clearcoat: 0.55, clearcoatRoughness: 0.25 }), 0, 0, 0);
    dome.scale.y = 0.74;
    const seedMat = pm({ color: 0xfff1cf, roughness: 0.4, clearcoat: 0.3 });
    for (let i = 0; i < 26; i++) {
      const th = 0.12 + Math.random() * 1.05;
      const ph = Math.random() * Math.PI * 2;
      const s = add(new T.SphereGeometry(0.075, 10, 8), seedMat, Math.sin(th) * Math.cos(ph) * 1.33, Math.cos(th) * 1.33 * 0.74 + 0.01, Math.sin(th) * Math.sin(ph) * 1.33);
      s.scale.set(1.5, 0.55, 0.85);
      s.rotation.y = -ph;
      s.rotation.z = th * 0.9;
    }
  } else if (k === 'steak') {
    const geo = new T.CylinderGeometry(1.13, 1.08, 0.34, 56, 3);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); const f = 1 + Math.sin(a * 5) * 0.025 + Math.sin(a * 11) * 0.015; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); p.setY(i, p.getY(i) + (p.getY(i) > 0 ? Math.sin(a * 7) * 0.012 : 0)); }
    geo.computeVertexNormals();
    add(geo, pm({ map: X.steak, bumpMap: X.bump, bumpScale: 1.2, roughness: 0.78, sheen: 0.4, sheenColor: new T.Color(0x9a5a3a) }), 0, 0.17, 0);
  } else if (k === 'cheese') {
    const geo = new T.BoxGeometry(2.35, 0.07, 2.35, 24, 1, 24);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const dx = Math.abs(p.getX(i)); const dz = Math.abs(p.getZ(i)); const edge = Math.max(0, Math.max(dx, dz) - 0.85) / 0.33; p.setY(i, p.getY(i) - edge * edge * 0.2 * (0.6 + 0.4 * Math.sin(dx * 6 + dz * 4))); }
    geo.computeVertexNormals();
    const m = add(geo, pm({ color: 0xffc933, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25, sheen: 0.5, sheenColor: new T.Color(0xffe07a) }), 0, 0.12, 0);
    m.rotation.y = Math.PI / 4;
  } else if (k === 'salad') {
    const geo = new T.CylinderGeometry(1.3, 1.3, 0.09, 64, 6, false);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const rr = Math.hypot(p.getX(i), p.getZ(i));
      const w = rr / 1.3;
      p.setY(i, p.getY(i) + (Math.sin(a * 9) * 0.07 + Math.sin(a * 17 + rr * 6) * 0.035) * w + Math.sin(rr * 9) * 0.02 * w);
      p.setX(i, p.getX(i) * (1 + Math.sin(a * 6) * 0.05 + Math.sin(a * 13) * 0.02));
      p.setZ(i, p.getZ(i) * (1 + Math.sin(a * 6) * 0.05 + Math.sin(a * 13) * 0.02));
    }
    geo.computeVertexNormals();
    const m = add(geo, pm({ color: 0x69c23a, roughness: 0.55, clearcoat: 0.2, side: T.DoubleSide }), 0, 0.12, 0);
    m.material.emissive = new T.Color(0x0b2a05);
  } else if (k === 'tomato') {
    for (const [x, z, r] of [[-0.45, -0.2, 0.9], [0.45, 0.27, 0.9]]) {
      add(new T.CylinderGeometry(r, r, 0.13, 40), [pm({ color: 0xc92a37, roughness: 0.3, clearcoat: 0.7 }), pm({ map: X.tomato, roughness: 0.28, clearcoat: 0.8 }), pm({ map: X.tomato, roughness: 0.28, clearcoat: 0.8 })], x, 0.075, z);
    }
  } else if (k === 'bacon') {
    const mat = pm({ color: 0xa83f33, roughness: 0.5, clearcoat: 0.45 });
    const fat = pm({ color: 0xf3cdb0, roughness: 0.4, clearcoat: 0.4 });
    for (const [rot, x, z] of [[0.35, -0.2, -0.3], [-0.35, 0.3, 0.3]]) {
      const geo = new T.BoxGeometry(2.4, 0.07, 0.62, 48, 1, 4);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(p.getX(i) * 4) * 0.04);
      geo.computeVertexNormals();
      const b = add(geo, mat, x, 0.07, z);
      b.rotation.y = rot;
      const s = add(new T.BoxGeometry(2.35, 0.075, 0.16), fat, x, 0.075, z);
      s.rotation.y = rot;
      s.position.y += Math.sin(0) * 0.04;
    }
  } else if (k === 'onion') {
    const mat = pm({ color: 0xd9a8e6, roughness: 0.35, clearcoat: 0.8, transmission: 0.0 });
    const a = add(new T.TorusGeometry(0.9, 0.075, 12, 48), mat, 0, 0.08, 0);
    a.rotation.x = Math.PI / 2;
    const b = add(new T.TorusGeometry(0.6, 0.065, 12, 40), mat, 0, 0.08, 0);
    b.rotation.x = Math.PI / 2;
    const c = add(new T.TorusGeometry(0.33, 0.055, 12, 32), mat, 0, 0.08, 0);
    c.rotation.x = Math.PI / 2;
  } else if (k === 'pickle') {
    for (const [x, z] of [[-0.6, -0.35], [0.55, -0.5], [0.05, 0.6]]) {
      add(new T.CylinderGeometry(0.4, 0.4, 0.11, 32), [pm({ color: 0x4f7d22, roughness: 0.3, clearcoat: 0.6 }), pm({ map: X.pickle, roughness: 0.3, clearcoat: 0.6 }), pm({ map: X.pickle, roughness: 0.3, clearcoat: 0.6 })], x, 0.07, z);
    }
  } else if (k === 'egg') {
    const w = add(new T.CylinderGeometry(1.0, 1.0, 0.09, 48, 1), pm({ map: X.egg, roughness: 0.25, clearcoat: 0.9 }), 0, 0.06, 0);
    w.scale.set(1.08, 1, 0.92);
    const w2 = add(new T.CylinderGeometry(0.75, 0.8, 0.07, 40), pm({ color: 0xffffff, roughness: 0.2, clearcoat: 1 }), -0.35, 0.1, 0.15);
    w2.scale.set(1, 1, 1.1);
    const y = add(new T.SphereGeometry(0.36, 28, 16), pm({ color: 0xffb200, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }), 0.12, 0.1, 0);
    y.scale.y = 0.62;
  }
  return g;
}

function plateObj() {
  const X = textures();
  const g = new T.Group();
  const p = new T.Mesh(new T.CylinderGeometry(2.05, 1.65, 0.16, 64), pm({ color: 0xf6f3ec, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1 }));
  p.receiveShadow = true; p.castShadow = true;
  g.add(p);
  const inner = new T.Mesh(new T.CylinderGeometry(1.6, 1.5, 0.02, 64), pm({ color: 0xe6e1d4, roughness: 0.2, clearcoat: 1 }));
  inner.position.y = 0.085;
  inner.receiveShadow = true;
  g.add(inner);
  const rim = new T.Mesh(new T.TorusGeometry(2.0, 0.06, 12, 64), pm({ color: 0xd7d1c2, roughness: 0.2, clearcoat: 1 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.08;
  g.add(rim);
  void X;
  return g;
}

function buildEnvironment(renderer, scene) {
  const X = textures();
  // éclairage par image : une pièce simple avec des panneaux lumineux (reflets sur l'assiette, les sauces, le fromage…)
  const envScene = new T.Scene();
  envScene.add(new T.Mesh(new T.BoxGeometry(40, 20, 40), new T.MeshBasicMaterial({ color: 0x5a5f86, side: T.BackSide })));
  for (const [x, y, z, w, h, c] of [[0, 9.5, 0, 14, 0.2, 7], [-15, 4, 0, 0.2, 7, 4], [15, 4, 3, 0.2, 7, 3], [0, 4, -18, 12, 6, 3]]) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, w < 1 ? 14 : h < 1 ? 14 : 0.2), new T.MeshBasicMaterial({ color: new T.Color(c, c * 0.95, c * 0.85) }));
    m.position.set(x, y, z);
    envScene.add(m);
  }
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.04).texture;
  pmrem.dispose();
  // décor : mur carrelé + comptoir en bois
  const wall = new T.Mesh(new T.PlaneGeometry(80, 22), new T.MeshStandardMaterial({ map: X.tiles, roughness: 0.55, color: 0x8a93c4 }));
  wall.position.set(0, 9, -9);
  scene.add(wall);
  const counter = new T.Mesh(new T.BoxGeometry(60, 0.6, 16), new T.MeshStandardMaterial({ map: X.wood, roughness: 0.5, color: 0xb98a5a }));
  counter.position.set(0, -0.42, 1);
  counter.receiveShadow = true;
  scene.add(counter);
  const trim = new T.Mesh(new T.BoxGeometry(60, 0.25, 0.3), new T.MeshStandardMaterial({ color: 0x3a2a1a, roughness: 0.5 }));
  trim.position.set(0, 0.0, -6.9);
  scene.add(trim);
}

function initGL(stage) {
  const canvas = $('canvas.gl', stage);
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene();
  scene.background = new T.Color(0x20193a);
  scene.fog = new T.Fog(0x20193a, 30, 70);
  const camera = new T.PerspectiveCamera(32, 16 / 9, 0.1, 200);
  scene.add(new T.HemisphereLight(0xfff0dc, 0x3a2a5a, 0.55));
  const sun = new T.DirectionalLight(0xfff2e0, 2.1);
  sun.position.set(6, 14, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 12, bottom: -5, near: 1, far: 60 });
  scene.add(sun);
  const rim = new T.DirectionalLight(0x9db8ff, 1.1);
  rim.position.set(-9, 8, -6);
  scene.add(rim);
  const warm = new T.PointLight(0xffa24a, 40, 40, 2);
  warm.position.set(0, 7, 8);
  scene.add(warm);
  buildEnvironment(renderer, scene);
  G = { renderer, scene, camera, stage, stacks: {}, ids: [], key: '', w: 0, h: 0, raf: 0, last: performance.now(), t: 0, shake: 0, fx: [], steamT: 0 };
  const loop = (now) => {
    G.raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - G.last) / 1000);
    G.last = now;
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    if (w && h && (w !== G.w || h !== G.h)) {
      G.w = w; G.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      layout();
    }
    step(dt);
    renderer.render(scene, camera);
  };
  G.raf = requestAnimationFrame(loop);
}

function layout() {
  if (!G) return;
  const n = Math.max(1, G.ids.length);
  const { camera } = G;
  const dist = 20;
  G.base = { x: 0, y: 5.6, z: dist };
  camera.position.set(0, 5.6, dist);
  camera.lookAt(0, 3.8, 0);
  const halfH = Math.tan((camera.fov * Math.PI) / 360) * dist;
  const halfW = halfH * camera.aspect;
  const spacing = (2 * halfW) / n;
  const scale = Math.min(2.1, spacing / 4.4);
  G.ids.forEach((id, i) => {
    const st = G.stacks[id];
    if (!st) return;
    st.group.position.set(-halfW + (i + 0.5) * spacing, 0, 0);
    st.group.scale.setScalar(scale);
    st.scale = scale;
  });
}

function liveTop(st) {
  let y = 0.12;
  let any = false;
  st.layers.forEach((l) => { if (!l.falling) { y = Math.max(y, l.target + l.h); any = true; } });
  return any ? y : 0.12;
}

// ---------------------------------------------------------------- effets (particules, confettis)
function puff(st, y, color = 0xfff4e0, n = 7, size = 0.9) {
  const X = textures();
  for (let i = 0; i < n; i++) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: X.soft, color, transparent: true, opacity: 0.55, depthWrite: false }));
    const a = Math.random() * 6.283;
    s.position.set(Math.cos(a) * 1.1, y + 0.1, Math.sin(a) * 1.1);
    s.scale.setScalar(size * (0.6 + Math.random() * 0.6));
    st.group.add(s);
    G.fx.push({ o: s, st, life: 0, max: 0.55 + Math.random() * 0.3, vx: Math.cos(a) * 2.2, vy: 0.6 + Math.random(), vz: Math.sin(a) * 2.2, grow: 2.2, fade: 0.55 });
  }
}
function steam(st, y) {
  const X = textures();
  const s = new T.Sprite(new T.SpriteMaterial({ map: X.soft, color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false }));
  s.position.set((Math.random() - 0.5) * 1.2, y + 0.3, (Math.random() - 0.5) * 1.2);
  s.scale.setScalar(0.7);
  st.group.add(s);
  G.fx.push({ o: s, st, life: 0, max: 1.6, vx: (Math.random() - 0.5) * 0.3, vy: 1.3, vz: 0, grow: 1.4, fade: 0.22 });
}
function confetti(st, color) {
  const cols = [color, 0xffd166, 0xffffff, 0x06d6a0, 0xff6b9d];
  for (let i = 0; i < 46; i++) {
    const m = new T.Mesh(new T.PlaneGeometry(0.22, 0.14), new T.MeshBasicMaterial({ color: cols[i % cols.length], side: T.DoubleSide, transparent: true }));
    m.position.set((Math.random() - 0.5) * 2, 3.2, (Math.random() - 0.5) * 2);
    st.group.add(m);
    G.fx.push({ o: m, st, life: 0, max: 1.8 + Math.random() * 0.8, vx: (Math.random() - 0.5) * 7, vy: 5 + Math.random() * 6, vz: (Math.random() - 0.5) * 4, grav: 11, spin: (Math.random() - 0.5) * 14, fade: 1 });
  }
}

function step(dt) {
  G.t += dt;
  // caméra : léger mouvement + tremblement quand un burger s'écroule
  G.shake = Math.max(0, G.shake - dt * 2.2);
  const b = G.base ?? { x: 0, y: 5.6, z: 20 };
  const sx = Math.sin(G.t * 0.25) * 0.5;
  const sh = G.shake * 0.35;
  G.camera.position.set(b.x + sx + (Math.random() - 0.5) * sh, b.y + Math.sin(G.t * 0.2) * 0.15 + (Math.random() - 0.5) * sh, b.z);
  G.camera.lookAt(sx * 0.2, 3.8, 0);
  // effets
  for (let i = G.fx.length - 1; i >= 0; i--) {
    const f = G.fx[i];
    f.life += dt;
    const k = f.life / f.max;
    if (k >= 1) { f.st.group.remove(f.o); f.o.material.dispose?.(); G.fx.splice(i, 1); continue; }
    f.o.position.x += f.vx * dt;
    f.o.position.y += f.vy * dt;
    f.o.position.z += f.vz * dt;
    if (f.grav) f.vy -= f.grav * dt;
    if (f.spin) { f.o.rotation.x += f.spin * dt; f.o.rotation.y += f.spin * 0.7 * dt; }
    if (f.grow) f.o.scale.multiplyScalar(1 + f.grow * dt);
    f.o.material.opacity = (f.fade ?? 1) * (1 - k);
  }
  G.steamT -= dt;
  for (const st of Object.values(G.stacks)) {
    const hot = st.layers.find((l) => l.k === 'steak' && !l.falling && l.settled);
    if (hot && G.steamT <= 0) steam(st, hot.target + hot.h);
    // pile : respiration légère + rotation d'ensemble
    for (let i = st.layers.length - 1; i >= 0; i--) {
      const l = st.layers[i];
      const m = l.mesh;
      if (l.falling) {
        l.vy -= 24 * dt;
        m.position.x += l.vx * dt;
        m.position.y += l.vy * dt;
        m.position.z += l.vz * dt;
        m.rotation.x += l.spin * dt;
        m.rotation.z += l.spin * 0.6 * dt;
        if (m.position.y < -6) { st.group.remove(m); st.layers.splice(i, 1); }
        continue;
      }
      if (!l.settled) {
        l.vy -= 42 * dt;
        m.position.y += l.vy * dt;
        // étirement pendant la chute, écrasement à l'impact
        const stretch = Math.min(0.18, Math.abs(l.vy) * 0.012);
        m.scale.set(1 - stretch * 0.4, 1 + stretch, 1 - stretch * 0.4);
        m.rotation.y += dt * 2.5 * Math.max(0, m.position.y - l.target) * 0.3;
        if (m.position.y <= l.target) {
          m.position.y = l.target;
          if (Math.abs(l.vy) < 3.2) { l.settled = true; l.vy = 0; m.scale.set(1, 1, 1); } else { l.vy = -l.vy * 0.26; l.squash = 0.22; if (!l.hit) { l.hit = true; puff(st, l.target, 0xffffff, 6, 0.8); G.shake = Math.max(G.shake, 0.12); } }
        }
      } else if (l.squash > 0) {
        l.squash -= dt;
        const q = Math.max(0, l.squash / 0.22);
        m.scale.set(1 + 0.16 * q, 1 - 0.3 * q, 1 + 0.16 * q);
      }
    }
    if (st.spin) { st.group.rotation.y += dt * 1.3; st.group.position.y = Math.abs(Math.sin(G.t * 3)) * 0.25; }
    else { st.group.rotation.y *= 0.9; st.group.position.y *= 0.9; }
  }
  if (G.steamT <= 0) G.steamT = 0.22;
}

function addLayer(st, k, isTop) {
  const mesh = makeLayer(k, isTop);
  const h = isTop ? TOP_H : LAYER_H[k] ?? 0.12;
  const target = liveTop(st);
  mesh.position.y = target + 7;
  mesh.rotation.y = Math.random() * 6.28;
  st.group.add(mesh);
  st.layers.push({ mesh, k, h, target, vy: -5, falling: false, settled: false });
}

function collapse(st) {
  for (const l of st.layers) {
    if (l.falling) continue;
    l.falling = true;
    l.vx = (Math.random() - 0.5) * 8;
    l.vz = (Math.random() - 0.2) * 7;
    l.vy = 3 + Math.random() * 5;
    l.spin = (Math.random() - 0.5) * 9;
  }
  puff(st, 1.2, 0xff8a7a, 12, 1.4);
  G.shake = 1;
  const f = $('.flash', root);
  if (f && st.flashIdx !== undefined) {
    const n = G.ids.length;
    f.style.left = `${(st.flashIdx / n) * 100}%`;
    f.style.width = `${100 / n}%`;
    f.classList.add('on');
    setTimeout(() => f.classList.remove('on'), 60);
  }
}

function sync3D(v) {
  if (!G) return;
  const key = `${v.ids.join()}|${v.round}`;
  if (key !== G.key) {
    for (const st of Object.values(G.stacks)) G.scene.remove(st.group);
    G.stacks = {};
    G.ids = v.ids.slice();
    G.key = key;
    v.ids.forEach((id, i) => {
      const group = new T.Group();
      group.add(plateObj());
      G.scene.add(group);
      G.stacks[id] = { group, layers: [], spin: false, flashIdx: i, doneFx: false };
    });
    layout();
  }
  for (const id of v.ids) {
    const st = G.stacks[id];
    const want = v.prog[id] ?? 0;
    let have = st.layers.filter((l) => !l.falling).length;
    if (want < have) collapse(st);
    else {
      while (have < want) {
        addLayer(st, v.order[have], have === v.order.length - 1);
        have++;
      }
    }
    const done = v.done.includes(id);
    if (done && !st.doneFx) { st.doneFx = true; confetti(st, 0xffd166); }
    st.spin = done || v.phase === 'result';
  }
}

async function ensure3D(stage) {
  if (LITE) {
    fallback = true;
    if (lastView) render2D(lastView);
    return;
  }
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
function overlay(v, pm2) {
  return v.ids.map((id) => {
    const p = v.prog[id];
    const done = v.done.includes(id);
    return `<div class="k ${done ? 'done' : ''}"><div class="who">${avatarHTML(pm2[id], 'lg')}${esc(pm2[id]?.name ?? '')}</div>${done ? `<span class="badge">${['🥇', '🥈', '🥉', '4'][v.done.indexOf(id)]}</span>` : ''}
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
      el.innerHTML = '<div class="bg" id="bg"><div id="bgh"></div><div id="bgo"></div><div class="stage" id="bgs"><canvas class="gl"></canvas><div class="flash"></div><div class="kitchens" id="bgk"></div></div><div class="row gap2 wrap" id="bgb" style="justify-content:center"></div></div>';
      root = $('#bg', el);
      lastView = null;
      fallback = false;
      G = null;
      ensure3D($('#bgs', el));
    },
    unmount() {
      if (G) {
        cancelAnimationFrame(G.raf);
        G.renderer.dispose();
      }
      G = null;
      root = null;
    },
    update(v, ctx) {
      if (!root) return;
      ctxTv = ctx;
      const pm2 = ctx.pmap;
      lastView = v;
      setHTML($('#bgh', root), headHTML(v));
      setHTML($('#bgo', root), v.phase === 'ready' ? '<div class="h1 tc">Prépare-toi à cuisiner !</div>' : `<div class="order"><span class="t">COMMANDE :</span>${v.order.map((k) => `<span class="it">${INGR[k]}<small>${NAME[k]}</small></span>`).join('')}</div>`);
      setHTML($('#bgk', root), overlay(v, pm2));
      setHTML($('#bgb', root), v.board.map((b) => `<span class="chip" style="--c:${pm2[b.id]?.color}">${avatarHTML(pm2[b.id], 'sm')}<b>${esc(pm2[b.id]?.name ?? '')}</b> ${b.score}</span>`).join(''));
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
