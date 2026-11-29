// Vérifie un serveur Pop Party déjà lancé (par exemple celui de l'application Android TV sur un émulateur) :
// ouvre un écran TV + un joueur, lance quelques jeux (avec robots) et vérifie qu'ils démarrent et se terminent proprement.
//   node tests/remote-check.mjs http://127.0.0.1:3000 quiz,kolor,oie,burger,wolf
import { WebSocket } from 'ws';

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const wanted = process.argv[3] ?? 'quiz,kolor,oie,burger,wolf,chess'; // « all » = tous les jeux
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function client() {
  const ws = new WebSocket(`${base.replace(/^http/, 'ws')}/ws`);
  const c = { ws, last: null, hello: null };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'hello') c.hello = m;
    else if (m.t === 'screen') c.last = m.s;
  });
  c.send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  c.open = new Promise((res, rej) => {
    ws.on('open', res);
    ws.on('error', rej);
  });
  return c;
}

const info = await (await fetch(`${base}/api/info`)).json();
console.log('serveur :', JSON.stringify(info));
const tv = client();
await tv.open;
tv.send({ t: 'tv' });
await sleep(300);
const code = tv.hello?.code;
if (!code) throw new Error('pas de code de salon');
const p = client();
await p.open;
p.send({ t: 'join', code, name: 'Testeur', avatar: '🦊' });
await sleep(300);
if (!p.hello) throw new Error('le joueur n’a pas pu rejoindre');
const games = wanted === 'all' ? tv.hello.catalog.map((g) => g.id) : wanted.split(',');
let failed = 0;
for (const id of games) {
  p.send({ t: 'lobby:adult', v: true });
  p.send({ t: 'lobby:select', game: id });
  p.send({ t: 'lobby:length', v: 'court' });
  await sleep(150);
  p.send({ t: 'lobby:start' });
  await sleep(300);
  p.send({ t: 'intro:skip' });
  await sleep(1500);
  const mode = tv.last?.mode;
  const ok = mode === 'game' && p.last?.mode === 'game';
  console.log(`${ok ? '✓' : '✗'} ${id} : mode TV = ${mode}, mode téléphone = ${p.last?.mode}`);
  if (!ok) failed++;
  p.send({ t: 'game:quit' });
  await sleep(500);
}
for (const c of [tv, p]) c.ws.close();
// Le journal d'erreurs du serveur (appli Android) ne doit contenir aucune erreur de jeu.
try {
  const log = await (await fetch(`${base}/api/log`)).text();
  const bad = log.split('\n').filter((l) => /erreur dans le jeu|vue (tv|player)|Erreur non interceptée|Promesse rejetée/.test(l));
  if (bad.length) {
    console.error(`✗ ${bad.length} erreur(s) dans le journal du serveur :\n${bad.slice(0, 8).join('\n')}`);
    failed++;
  } else console.log(`✓ journal du serveur sans erreur (${log.split('\n').length} lignes)`);
} catch (e) {
  console.log('journal indisponible :', e.message);
}
if (failed) {
  console.error(`${failed} jeu(x) en échec`);
  process.exit(1);
}
console.log('OK — le serveur embarqué répond et lance les jeux');
process.exit(0);
