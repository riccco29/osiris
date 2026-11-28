// Test de fumée : lance le serveur, démarre chacun des jeux avec de vrais clients WebSocket,
// leur envoie des messages aléatoires / malformés et vérifie que rien ne plante.
//   npm test
import { WebSocket } from 'ws';

process.env.PORT = process.env.PORT ?? '3987';
const PORT = process.env.PORT;

// On compte les erreurs internes des jeux (Room.safe les logue via console.error).
let gameErrors = [];
const origError = console.error;
console.error = (...a) => {
  gameErrors.push(a.map(String).join(' ').slice(0, 300));
};
const log = (...a) => console.log(...a);

const { server } = await import('../server/index.js');
const { CATALOG } = await import('../server/games/index.js');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (n) => Math.floor(Math.random() * n);

function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { ws, last: null, hello: null, roster: null, events: 0, errs: [] };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'hello') c.hello = m;
    else if (m.t === 'screen') c.last = m.s;
    else if (m.t === 'roster') c.roster = m;
    else if (m.t === 'ev') c.events++;
    else if (m.t === 'err') c.errs.push(m.msg);
  });
  c.send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  c.open = new Promise((res, rej) => {
    ws.on('open', res);
    ws.on('error', rej);
  });
  return c;
}

const VALS = [0, 1, 2, 3, 5, -1, 99, 1e9, 'a', 'chat', '', null, true, [], {}, [1, 2], { x: 1 }, 'x'.repeat(500)];
const KEYS = ['a', 'k', 'i', 'id', 'text', 'v', 'c', 'h', 'x', 'y', 'f', 's', 'd', 'pts', 'qty', 'face', 'word', 'n', 'pid', 'side'];
const ACTIONS = ['pick', 'vote', 'guess', 'bid', 'liar', 'drop', 'tap', 'hit', 'pad', 'pass', 'clue', 'i', 'p', 't', 'see', 'wolf', 'heal', 'poison', 'shoot', 'skip', 'fake', 'answer', 'ans', 'done', 'rej', 'revdone', 'end', 's', 'undo', 'clear'];

function fuzzPayload() {
  const o = {};
  if (Math.random() < 0.9) o.a = ACTIONS[rnd(ACTIONS.length)];
  for (let i = 0, n = rnd(5); i < n; i++) o[KEYS[rnd(KEYS.length)]] = VALS[rnd(VALS.length)];
  return o;
}

async function testGame(meta, solo = false) {
  const n = solo ? 1 : Math.min(Math.max(meta.min, 4), meta.max);
  const tv = client();
  await tv.open;
  tv.send({ t: 'tv' });
  await sleep(150);
  const code = tv.hello?.code;
  if (!code) throw new Error('pas de code de salon');
  const ps = [];
  for (let i = 0; i < n; i++) {
    const p = client();
    await p.open;
    p.send({ t: 'join', code, name: `Bot${i}`, avatar: '🦊' });
    ps.push(p);
  }
  await sleep(250);
  if (ps.some((p) => !p.hello)) throw new Error('un joueur n’a pas pu rejoindre');
  const vip = ps[0];
  vip.send({ t: 'lobby:adult', v: true });
  vip.send({ t: 'lobby:select', game: meta.id });
  vip.send({ t: 'lobby:length', v: 'court' });
  await sleep(100);
  vip.send({ t: 'lobby:start' });
  await sleep(150);
  if (tv.last?.mode !== 'intro') throw new Error(`mode après lancement = ${tv.last?.mode}`);
  vip.send({ t: 'intro:skip' });
  await sleep(500);
  if (tv.last?.mode !== 'game') throw new Error(`mode TV = ${tv.last?.mode} (attendu game)`);
  for (const p of ps) if (p.last?.mode !== 'game') throw new Error(`mode téléphone = ${p.last?.mode}`);
  // Bombardement de messages aléatoires pendant ~1,5 s
  const end = Date.now() + 1500;
  while (Date.now() < end) {
    for (const p of ps) for (let i = 0; i < 6; i++) p.send({ t: 'act', d: fuzzPayload() });
    await sleep(25);
  }
  // Le bombardement dépasse volontairement la limite anti-flood (120 msg/s) : on laisse la fenêtre se réinitialiser.
  await sleep(1100);
  // Un joueur se déconnecte puis revient (reconnexion par jeton).
  const victim = ps[1] ?? ps[0];
  const token = victim.hello.token;
  victim.ws.close();
  await sleep(150);
  const back = client();
  await back.open;
  back.send({ t: 'join', code, name: 'Bot1', token });
  await sleep(250);
  if (!back.hello || back.hello.id !== victim.hello.id) throw new Error('reconnexion impossible');
  if (back.last?.mode !== 'game') throw new Error(`mode après reconnexion = ${back.last?.mode}`);
  // Retour au menu
  (solo ? back : vip).send({ t: 'game:quit' });
  await sleep(200);
  if (tv.last?.mode !== 'lobby') throw new Error(`pas de retour au menu (${tv.last?.mode})`);
  for (const c of [tv, back, ...ps]) c.ws.close();
}

const meta = CATALOG;
const failures = [];

// Vérifications statiques du catalogue
const ids = new Set();
for (const m of meta) {
  for (const k of ['id', 'name', 'emoji', 'tagline', 'desc', 'rules', 'min', 'max', 'color', 'duration']) {
    if (m[k] === undefined) failures.push(`${m.id}: champ meta manquant « ${k} »`);
  }
  if (ids.has(m.id)) failures.push(`id en double : ${m.id}`);
  ids.add(m.id);
}
const expected = 50;
if (meta.length !== expected) failures.push(`le catalogue contient ${meta.length} jeux (attendu : ${expected})`);

// Chaque jeu est testé avec plusieurs joueurs ; les jeux à robots le sont aussi avec UN seul humain (le reste en robots).
const jobs = meta.flatMap((m) => [[m, false], ...(m.bots ? [[m, true]] : [])]);
const results = await Promise.all(
  jobs.map(async ([m, solo]) => {
    try {
      await testGame(m, solo);
      return [{ ...m, name: solo ? `${m.name} (solo + robots)` : m.name }, null];
    } catch (e) {
      return [{ ...m, name: solo ? `${m.name} (solo + robots)` : m.name }, e];
    }
  }),
);
for (const [m, e] of results) {
  if (e) failures.push(`${m.id}: ${e.message}`);
  log(`${e ? '✗' : '✓'} ${m.emoji} ${m.name}${e ? ` — ${e.message}` : ''}`);
}
if (gameErrors.length) failures.push(`${gameErrors.length} erreur(s) interne(s) de jeu :\n  ${[...new Set(gameErrors)].slice(0, 8).join('\n  ')}`);

console.error = origError;
server.close();
if (failures.length) {
  console.log('\nÉCHEC :\n- ' + failures.join('\n- '));
  process.exit(1);
}
log(`\nOK — ${meta.length} jeux démarrés, fuzzés et quittés sans erreur.`);
process.exit(0);
