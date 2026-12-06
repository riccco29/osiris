// Jeux photo : Chasse aux photos, Concours de grimaces, Photo-Légende, Zoom mystère.
// Un « humain » simulé envoie de vraies petites photos JPEG et tape ses réponses ; les robots jouent le reste.
//   node tests/photo.mjs
process.env.POPPARTY_SPEED = process.env.POPPARTY_SPEED ?? '60';
const { GAMES } = await import('../server/games/index.js');
const { SAFARI, GRIMACE, BOT_CAPTIONS, BOT_EMOJI } = await import('../server/data/photo.js');
const { matches, norm } = await import('../server/games/photo.js');
const { Room } = await import('../server/room.js');

const failures = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures.push(label);
};
const origErr = console.error;
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// une petite photo JPEG (48 × 36 pixels)
const JPEG = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAkADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDh0g9qnSD2q6lv7VOkHtXuyrHNQxBTSD2qdLf2q6lv7VOlv7VhKsevQxBSSD2qwlv7VcS39qsJb+1c8qx69DEGckHtVhLf2q6kHtU6Qe1YyrH5tQxBSS39qnSD2q6kHtVhIPaueVY9ehiCkkHtU6Qe1XUg9qnSD2rCVY9ehiDMRF9KnRF9KKKcj8/oMnRF9KsIi+lFFc8j16DJ0RfSp0RfSiiueR69Bn//2Q==';

function mk(n, humans = 1) {
  const names = ['Alice', 'Bob', 'Léa', 'Tom', 'Zoé'];
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: names[i] ?? 'J' + i, bot: i >= humans, connected: true, color: '#fff', avatar: '🙂' }));
  const room = { code: 'T', push() {}, sendEvent() {}, toast() {}, gameFinished: (ranking, o) => (room.result = { ranking, o }) };
  return { room, players };
}
const play = (id, n = 3, humans = 1, level = 1, factor = 0.6) => {
  const { room, players } = mk(n, humans);
  const g = new GAMES[id](room, players, { factor, botLevel: level });
  g.start();
  return { g, room, players, P: Object.fromEntries(players.map((p) => [p.id, p])) };
};
const until = async (cond, label, ms = 30000) => {
  const t0 = Date.now();
  while (!cond()) {
    if (Date.now() - t0 > ms) throw new Error('délai dépassé : ' + label);
    await sleep(15);
  }
};
const noLeak = (v) => /undefined|\{(nom|noms)\}/.test(JSON.stringify(v));

// ------------------------------------------------------------------ données et fonctions de comparaison
check(SAFARI.length >= 40 && GRIMACE.length >= 40 && new Set(SAFARI).size === SAFARI.length && new Set(GRIMACE).size === GRIMACE.length, `${SAFARI.length} défis de chasse, ${GRIMACE.length} grimaces, sans doublon`);
check(BOT_CAPTIONS.length >= 20 && BOT_EMOJI.length >= 15, 'légendes et « photos » des robots');
check(matches('chaussettes', 'une chaussette') && matches('LA CHAISE', 'chaise de bureau') && matches('cafe', 'Café') && matches('un grille pain', 'Grille-pain') && matches('lunete', 'lunettes'), 'réponses libres : pluriels, articles, accents, tirets et petites fautes acceptés');
check(!matches('table', 'chaise') && !matches('', 'chaise') && !matches('voiture', 'avion') && norm('Les Éléphants') === 'elephants', 'réponses libres : on ne valide pas n’importe quoi');

// ------------------------------------------------------------------ stockage des photos du salon
{
  const r = new Room('ABCD', { rooms: new Map() });
  const id = r.addPhoto(JPEG);
  check(!!id && r.photos.size === 1 && r.photoUrl(id) === `/photo/ABCD/${id}.jpg`, 'salon : une photo valide est gardée en mémoire et reçoit une adresse');
  check(r.addPhoto('data:image/png;base64,AAAA') === null && r.addPhoto('pas une photo') === null && r.addPhoto('data:image/jpeg;base64,' + 'A'.repeat(300)) === null, 'salon : tout ce qui n’est pas un vrai JPEG est refusé');
  for (let i = 0; i < 90; i++) r.addPhoto(JPEG);
  check(r.photos.size <= 80, 'salon : au plus 80 photos en mémoire');
  r.toLobby?.();
  check(r.photos.size === 0, 'salon : les photos sont effacées au retour au menu');
}

// ------------------------------------------------------------------ Chasse aux photos et Concours de grimaces
for (const id of ['photosafari', 'photogrimace']) {
  const { g, room, P } = play(id, 3, 1);
  const bad = [];
  let sawShoot = false;
  let sawVote = false;
  let sawReveal = false;
  const me = P.p0;
  let voted = -1;
  for (let guard = 0; guard < 4000 && !room.result; guard++) {
    for (const v of [g.tvView(), ...Object.values(P).map((p) => g.phoneView(p))]) if (noLeak(v) || !v.ui?.length) bad.push(`${g.phase}`);
    if (g.phase === 'shoot') {
      sawShoot = true;
      if (!g.rd.shots.p0) g.onAct(me, { a: 'photo', img: JPEG });
    } else if (g.phase === 'vote') {
      sawVote = true;
      if (voted !== g.k) {
        const own = g.rd.gal.find((x) => x.by === 'p0');
        if (own) g.onAct(me, { a: 'item', k: own.k }); // voter pour sa propre photo est refusé
        check(g.rd.votes.p0 === undefined || g.k > 0, `${id} : on ne peut pas voter pour sa propre photo`);
        const other = g.rd.gal.find((x) => x.by !== 'p0');
        if (other) g.onAct(me, { a: 'item', k: other.k });
        voted = g.k;
      }
    } else if (g.phase === 'reveal') sawReveal = true;
    await sleep(8);
  }
  await until(() => room.result, `${id} se termine`, 60000).catch(() => {});
  check(!!room.result && sawShoot && sawVote && sawReveal, `${id} : partie complète (prise de vue, vote, résultats)`);
  check(bad.length === 0, `${id} : vues TV et téléphone complètes à chaque phase${bad.length ? ' (' + bad[0] + ')' : ''}`);
  check(!!room.result && room.result.ranking.length === 3 && !!room.result.o.extra?.speech && Object.keys(room.result.o.extra.lines).length === 3 && !noLeak(room.result.o), `${id} : podium avec annonce de l’animateur et message pour chacun`);
  check(!!room.result && room.result.ranking.some((r) => r.id === 'p0' && r.score > 0), `${id} : le joueur qui a envoyé sa photo marque des points`);
}

// ------------------------------------------------------------------ Photo-Légende
{
  const { g, room, P } = play('photolegende', 3, 2, 1, 0.6); // 2 humains : Alice et Bob
  let sawWrite = false;
  let sawVote = false;
  const done = new Set();
  const bad = [];
  for (let guard = 0; guard < 6000 && !room.result; guard++) {
    for (const v of [g.tvView(), ...Object.values(P).map((p) => g.phoneView(p))]) if (noLeak(v) || !v.ui?.length) bad.push(g.phase);
    const rd = g.rd;
    if (g.phase === 'shoot') {
      g.onAct(P.p1 === P[rd.ph] ? P.p0 : P.p1, { a: 'photo', img: JPEG }); // un joueur qui n'est pas photographe : ignoré
      g.onAct(P[rd.ph], { a: 'photo', img: JPEG });
    } else if (g.phase === 'write') {
      sawWrite = true;
      for (const p of [P.p0, P.p1]) if (p.id !== rd.ph && !rd.caps[p.id]) g.onAct(p, { a: 'caption', text: `Légende de ${p.name} <b>drôle</b>` });
      g.onAct(P[rd.ph], { a: 'caption', text: 'le photographe ne peut pas écrire' });
    } else if (g.phase === 'vote') {
      sawVote = true;
      for (const p of [P.p0, P.p1]) {
        const k = `${g.k}:${p.id}`;
        if (done.has(k)) continue;
        done.add(k);
        g.onAct(p, { a: 'item', k: (rd.gal.find((x) => x.by !== p.id) ?? { k: 0 }).k });
      }
    }
    await sleep(8);
  }
  await until(() => room.result, 'photolegende se termine', 60000).catch(() => {});
  check(!!room.result && sawWrite && sawVote, 'photolegende : partie complète (photo, légendes, vote)');
  check(bad.length === 0, `photolegende : vues complètes${bad.length ? ' (' + bad[0] + ')' : ''}`);
  const caps = JSON.stringify(g.rd?.caps ?? {});
  check(!caps.includes('<') && !caps.includes('photographe ne peut pas'), 'photolegende : les légendes sont nettoyées et le photographe ne peut pas écrire');
  check(!!room.result && room.result.ranking.length === 3 && !!room.result.o.extra?.speech, 'photolegende : podium avec annonce');
}

// ------------------------------------------------------------------ Zoom mystère
{
  const { g, room, P } = play('photozoom', 3, 2, 1, 0.6);
  const leaks = [];
  let solved = 0;
  let wrongTried = false;
  const seenGuess = new Set();
  for (let guard = 0; guard < 6000 && !room.result; guard++) {
    const rd = g.rd;
    if (g.phase === 'shoot') {
      g.onAct(P[rd.ph], { a: 'photo', img: JPEG });
      g.onAct(P[rd.ph], { a: 'answer', text: 'Une chaussette' });
    } else if (g.phase === 'guess') {
      // la réponse ne doit jamais être visible avant la fin pour ceux qui cherchent
      for (const p of [P.p0, P.p1, P.p2]) {
        const v = JSON.stringify(p.id === rd.ph ? {} : g.phoneView(p)) + JSON.stringify(g.tvView());
        if (/chaussette/i.test(v)) leaks.push(`${p.id}@guess`);
      }
      const seeker = [P.p0, P.p1].find((p) => p.id !== rd.ph);
      const key = `${g.k}`;
      if (!seenGuess.has(key)) {
        seenGuess.add(key);
        g.onAct(seeker, { a: 'guess', text: 'une table' });
        wrongTried ||= (rd.wrong[seeker.id] ?? 0) === 1;
        g.onAct(seeker, { a: 'guess', text: 'chaussettes' });
        if (rd.solved[seeker.id]) solved++;
        g.onAct(P[rd.ph], { a: 'guess', text: 'chaussette' }); // le photographe ne joue pas
      }
    }
    await sleep(8);
  }
  await until(() => room.result, 'photozoom se termine', 60000).catch(() => {});
  check(!!room.result && solved >= 2, `photozoom : partie complète, ${solved} réponses libres reconnues`);
  check(wrongTried, 'photozoom : une mauvaise réponse est comptée sans bloquer le joueur');
  check(leaks.length === 0, 'photozoom : la réponse ne fuit jamais avant la fin de la manche');
  check(!!room.result && room.result.ranking.length === 3 && room.result.ranking.some((r) => r.score >= 300), 'photozoom : podium et points (jusqu’à 1000, 150 par joueur pour le photographe)');
}

// ------------------------------------------------------------------ robots seuls (aucun humain) : la partie ne se bloque pas
for (const id of ['photosafari', 'photogrimace']) {
  const { room } = play(id, 4, 0, 1, 0.6);
  await until(() => room.result, `${id} robots`, 60000).catch(() => {});
  check(!!room.result, `${id} : une partie entre robots se termine toute seule`);
}

check(errors.length === 0, `aucune erreur interne${errors.length ? ' : ' + errors[0] : ''}`);
console.error = origErr;
if (failures.length) {
  console.log(`\n${failures.length} vérification(s) en échec`);
  process.exit(1);
}
console.log('\nOK — jeux photo');
process.exit(0);
