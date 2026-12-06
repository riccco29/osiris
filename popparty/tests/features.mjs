// Tests des fonctions du salon : transfert du VIP, anti-répétition, modération…
//   node tests/features.mjs
import { WebSocket } from 'ws';

process.env.PORT = process.env.PORT ?? '3988';
const PORT = process.env.PORT;
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));

await import('../server/index.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failed++;
};

function client() {
  const ws = new WebSocket(`ws://localhost:${PORT}/ws`);
  const c = { ws, last: null, hello: null, roster: null, toasts: [], quits: 0 };
  ws.on('message', (raw) => {
    const m = JSON.parse(raw);
    if (m.t === 'hello') c.hello = m;
    else if (m.t === 'screen') c.last = m.s;
    else if (m.t === 'roster') c.roster = m;
    else if (m.t === 'toast') c.toasts.push(m.text);
    else if (m.t === 'quit') c.quits++;
  });
  c.send = (o) => ws.readyState === 1 && ws.send(JSON.stringify(o));
  c.open = new Promise((res, rej) => {
    ws.on('open', res);
    ws.on('error', rej);
  });
  return c;
}

async function salon(names) {
  const tv = client();
  await tv.open;
  tv.send({ t: 'tv' });
  await sleep(150);
  const code = tv.hello.code;
  const ps = [];
  for (const name of names) {
    const p = client();
    await p.open;
    p.send({ t: 'join', code, name, avatar: '🦊' });
    ps.push(p);
    await sleep(80);
  }
  await sleep(200);
  return { tv, ps, code };
}

// ------------------------------------------------------------------ transfert du VIP
{
  const { tv, ps } = await salon(['Alice', 'Bob', 'Chloé']);
  const [a, b, c] = ps;
  check(tv.roster.vip === a.hello.id, 'le premier arrivé est VIP');
  // Un joueur qui n'est pas VIP ne peut pas transférer
  b.send({ t: 'vip:transfer', to: c.hello.id });
  await sleep(150);
  check(tv.roster.vip === a.hello.id, 'un joueur non-VIP ne peut pas passer le rôle');
  // Le VIP désigne Bob
  a.send({ t: 'vip:transfer', to: b.hello.id });
  await sleep(150);
  check(tv.roster.vip === b.hello.id && c.roster.vip === b.hello.id, 'le VIP peut désigner un autre joueur');
  check(c.toasts.some((t) => t.includes('Bob') && t.includes('VIP')), 'tout le monde est prévenu du nouveau VIP');
  // L'ancien VIP n'a plus la main sur le salon
  a.send({ t: 'lobby:select', game: 'quiz' });
  b.send({ t: 'lobby:select', game: 'chess' });
  await sleep(150);
  check(a.last?.view?.vip === false && b.last?.view?.vip === true, 'les droits suivent le VIP');
  check(b.last?.view?.selected === 'chess', 'le nouveau VIP choisit le jeu, pas l’ancien');
  // Sans destinataire : passe au joueur suivant
  b.send({ t: 'vip:transfer' });
  await sleep(150);
  check(tv.roster.vip === c.hello.id, 'sans destinataire, le rôle passe au joueur suivant');
  // Cible invalide ou non connectée : rien ne change
  c.send({ t: 'vip:transfer', to: 'inconnu' });
  c.send({ t: 'vip:transfer', to: c.hello.id });
  await sleep(150);
  check(tv.roster.vip === c.hello.id, 'une cible invalide ne change rien');
  // La TV peut aussi passer le rôle
  tv.send({ t: 'vip:transfer', to: a.hello.id });
  await sleep(150);
  check(tv.roster.vip === a.hello.id, 'la TV peut passer le rôle (télécommande)');
  // Un joueur seul ne peut pas se le transférer à lui-même
  const solo = await salon(['Seul']);
  solo.ps[0].send({ t: 'vip:transfer' });
  await sleep(150);
  check(solo.tv.roster.vip === solo.ps[0].hello.id, 'un joueur seul reste VIP');
  for (const x of [tv, ...ps, solo.tv, ...solo.ps]) x.ws.close();
}

// ------------------------------------------------------------------ arrêter l'application de la télé
{
  const { tv, ps } = await salon(['Alice', 'Bob']);
  const [a, b] = ps;
  b.send({ t: 'app:quit' }); // pas VIP : refusé
  await sleep(150);
  check(tv.quits === 0, 'un joueur non-VIP ne peut pas arrêter l’application de la télé');
  a.send({ t: 'app:quit' }); // VIP : la TV reçoit l'ordre de fermer l'application
  await sleep(150);
  check(tv.quits === 1 && a.quits === 0 && b.quits === 0, 'le VIP peut arrêter l’application : seul l’écran TV reçoit l’ordre');
  a.send({ t: 'vip:transfer', to: b.hello.id });
  await sleep(150);
  a.send({ t: 'app:quit' });
  b.send({ t: 'app:quit' });
  await sleep(150);
  check(tv.quits === 2, 'le droit d’arrêter l’application suit le rôle de VIP');
  for (const x of [tv, ...ps]) x.ws.close();
}

// ------------------------------------------------------------------ zéro répétition
{
  const { Room } = await import('../server/room.js');
  const salonFictif = { seen: {} };
  const fresh = (key, pool, n) => Room.prototype.fresh.call(salonFictif, key, pool, n);
  const pool = Array.from({ length: 30 }, (_, i) => `q${i}`);
  const a = fresh('t', pool, 10);
  const b = fresh('t', pool, 10);
  const c = fresh('t', pool, 10);
  check(new Set([...a, ...b, ...c]).size === 30, 'trois tirages de 10 dans une banque de 30 : aucune question répétée');
  check(new Set(a).size === 10, 'pas de doublon dans un même tirage');
  const d = fresh('t', pool, 10);
  check(d.length === 10 && new Set(d).size === 10, 'banque épuisée : elle repart à zéro sans planter');
  const e = fresh('t', pool, 25);
  check(e.length === 25 && new Set(e).size === 25, 'tirage plus gros que ce qui reste : complété sans doublon');
  check(fresh('t', pool, 100).length === 30, 'tirage plus gros que la banque : toute la banque');
  const f1 = fresh('autre', pool, 5);
  const f2 = fresh('autre', pool, 5);
  check(f1.every((x) => !f2.includes(x)), 'chaque banque a sa propre mémoire');
  // Dans un vrai salon : deux parties de Quiz Éclair d'affilée ne se recoupent pas
  const { QUESTIONS } = await import('../server/data/quiz.js');
  const salon2 = { seen: {} };
  const r = (n) => Room.prototype.fresh.call(salon2, 'quiz', QUESTIONS, n);
  const parties = [r(10), r(10), r(10), r(10)].flat();
  check(new Set(parties).size === 40, 'quatre parties de 10 questions : 40 questions différentes');
}

check(errors.length === 0, `aucune erreur serveur${errors.length ? ' : ' + errors[0] : ''}`);
if (failed) {
  console.log(`${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('OK — fonctions du salon');
process.exit(0);
