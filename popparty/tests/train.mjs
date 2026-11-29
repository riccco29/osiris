// Le Train des Révélations : contenu (banques de questions) + déroulement complet avec 3 joueurs « humains » scriptés.
//   node tests/train.mjs
process.env.POPPARTY_SPEED = '40'; // minuteurs accélérés

const { GAMES } = await import('../server/games/index.js');
const { QUESTIONS, ADULT_QUESTIONS, CONFESS, ADULT_CONFESS, WAGONS, STATIONS, ANNOUNCES } = await import('../server/data/train.js');
const Train = GAMES.train;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failed++;
};

// ------------------------------------------------------------------ contenu
{
  const bad = [];
  const seen = new Set();
  for (const [pool, list] of [['classique', QUESTIONS], ['18+', ADULT_QUESTIONS]]) {
    for (const x of list) {
      if (!WAGONS[x.w]) bad.push(`${x.q} : wagon inconnu`);
      if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 4) bad.push(`${x.q} : 2 à 4 choix`);
      if (new Set(x.o).size !== x.o.length) bad.push(`${x.q} : choix en double`);
      if (x.o.some((o) => !o || o.length > 70)) bad.push(`${x.q} : choix vide ou trop long`);
      if (!x.q || x.q.length > 90) bad.push(`${x.q} : question vide ou trop longue`);
      if (seen.has(x.q)) bad.push(`${x.q} : doublon`);
      seen.add(x.q);
    }
    check(list.length > 0, `banque ${pool} : ${list.length} questions`);
  }
  check(bad.length === 0, `questions valides (2-4 choix distincts, wagon connu, sans doublon)${bad.length ? ' : ' + bad[0] : ''}`);
  check(QUESTIONS.length >= 55 && ADULT_QUESTIONS.length >= 20, `assez de questions pour ne pas se répéter (${QUESTIONS.length} + ${ADULT_QUESTIONS.length} en 18+)`);
  check(CONFESS.length >= 20 && ADULT_CONFESS.length >= 8, `assez de confessions (${CONFESS.length} + ${ADULT_CONFESS.length} en 18+)`);
  check(STATIONS.length >= 12 && ANNOUNCES.length >= 10, 'assez de gares et d’annonces du contrôleur');
  check(ANNOUNCES.every((a) => a.length < 130), 'annonces assez courtes pour la TV');
}

// -------------------------------------------------------------- déroulement
const players = ['p1', 'p2', 'p3'].map((id, i) => ({ id, name: `Joueur ${i + 1}`, bot: false, connected: true, color: '#fff', avatar: '🦊' }));
let result = null;
const room = { code: 'TEST', push() {}, sendEvent() {}, toast() {}, gameFinished: (ranking, o) => { result = { ranking, o }; } };
const g = new Train(room, players, { factor: 0.6, botLevel: 1, adult: false });
const errors = [];
const origErr = console.error;
console.error = (...a) => errors.push(a.join(' '));
g.start();
const until = async (fn, label, ms = 8000) => {
  const t = Date.now();
  while (!fn()) {
    if (result) return false;
    if (Date.now() - t > ms) throw new Error(`délai dépassé : ${label} (phase ${g.phase})`);
    await sleep(15);
  }
  return true;
};

check(g.sched.at(-1) === 'ctrl' && g.sched.includes('confess') && g.sched.filter((k) => k === 'quiz').length >= 3, `parcours : ${g.sched.join(' → ')}`);
check(g.route.length === g.sched.length && new Set(g.route).size === g.route.length, 'chaque gare a un nom différent');

let quizNo = 0;
let sawGain = false;
let sawMystery = false;
let sawCtrl = false;
let sawVote = false;
let hidden = true;
try {
  while (!result) {
    const ok = await until(() => ['ask', 'write', 'ctrl'].includes(g.phase), 'prochaine manche');
    if (!ok) break;

    if (g.phase === 'ask') {
      const t = g.cur.target;
      const nOpts = g.cur.o.length;
      // entrées invalides ignorées
      g.onAct(players[0], { a: 'ans', i: 99 });
      g.onAct(players[0], { a: 'ans', i: 'x' });
      g.onAct(players[0], { a: 'guess', i: 0 });
      check(Object.keys(g.ans).length === 0, 'réponses invalides ou hors phase ignorées');
      // tout le monde répond 0 sauf la cible (1) ; la phase suivante démarre dès la dernière réponse
      for (const p of players) g.onAct(p, { a: 'ans', i: p.id === t ? 1 : 0 });
      g.onAct(players[0], { a: 'ans', i: 2 }); // une 2e réponse ne change rien
      check(g.phase === 'guess', 'dès que tout le monde a répondu, la devinette démarre');
      check(g.ans[players[0].id] === (players[0].id === t ? 1 : 0), 'une réponse ne peut pas être modifiée');
      const others = players.filter((p) => p.id !== t);
      const tv = JSON.stringify(g.tvView());
      const view = (p) => g.phoneView(p);
      hidden &&= !tv.includes('"tAns"') && view(others[0]).tAns === null && view(players.find((p) => p.id === t)).tAns === 1;
      g.onAct(players.find((p) => p.id === t), { a: 'guess', i: 0 }); // la cible ne devine pas
      check(Object.keys(g.guess).length === 0, 'le voyageur sous les projecteurs ne peut pas deviner');
      quizNo++;
      if (quizNo % 2 === 1) {
        // un bon pronostic, un mauvais
        g.onAct(others[0], { a: 'guess', i: 1 });
        g.onAct(others[1], { a: 'guess', i: 0 });
        check(g.phase === 'reveal', 'dès que tous ont deviné, on révèle');
        const r = g.res;
        check(r.right.length === 1 && r.right[0] === others[0].id, 'le bon pronostic est reconnu');
        check(r.gains[others[0].id] >= 600 && r.gains[others[0].id] <= 1000 && !r.gains[others[1].id], 'points : 600 à 1000 pour le bon pronostic, 0 pour le mauvais');
        check(r.gains[t] === 150, 'le voyageur gagne 150 points par joueur qui le connaît');
        sawGain = true;
      } else {
        g.onAct(others[0], { a: 'guess', i: 0 });
        g.onAct(others[1], { a: 'guess', i: 2 % nOpts });
        check(g.res.right.length === 0 && g.res.gains[t] === 500, 'personne ne devine : le voyageur « mystérieux » gagne 500');
        sawMystery = true;
      }
      check(Array.isArray(g.res.lines) && g.res.lines.length >= 1 && g.res.lines.every((l) => l.length < 170), 'le contrôleur commente la manche');
      check(!g.res.lines.some((l) => /«\s*«/.test(l)), 'pas de guillemets doublés dans les commentaires');
    } else if (g.phase === 'write') {
      for (const p of players) g.onAct(p, { a: 'text', text: `Ma confession numéro ${p.id}` });
      check(g.phase === 'vote' && g.entries.length === 3, 'confessions : tout le monde a écrit, le vote démarre');
      const own = g.entries.findIndex((e) => e.id === 'p1');
      g.onAct(players[0], { a: 'vote', k: own });
      check(g.votes.p1 === undefined, 'on ne peut pas voter pour sa propre confession');
      g.onAct(players[0], { a: 'vote', k: 99 });
      check(g.votes.p1 === undefined, 'vote invalide ignoré');
      // tout le monde vote pour la confession de p2 (sauf p2 qui vote pour p3)
      const k2 = g.entries.findIndex((e) => e.id === 'p2');
      const k3 = g.entries.findIndex((e) => e.id === 'p3');
      g.onAct(players[0], { a: 'vote', k: k2 });
      g.onAct(players[2], { a: 'vote', k: k2 });
      g.onAct(players[1], { a: 'vote', k: k3 });
      check(g.phase === 'cres', 'dès que tous ont voté, le résultat s’affiche');
      const c = g.cres;
      check(c.winners.length === 1 && c.winners[0] === 'p2', 'la confession la plus votée gagne');
      check(c.gains.p2 === 2 * 300 + 400 + 100 && c.gains.p3 === 300 + 100 && c.gains.p1 === 100, 'points : 300 par vote reçu, +400 au vainqueur, +100 pour avoir voté');
      sawVote = true;
    } else if (g.phase === 'ctrl') {
      sawCtrl = true;
      const c = g.cq;
      const subject = players.find((p) => p.id === c.subject);
      const before = { ...g.scores };
      g.onAct(subject, { a: 'ctrl', i: c.correct });
      check(g.cans[subject.id] === undefined, 'le sujet de la question ne joue pas le contrôle');
      const asked = players.filter((p) => p.id !== subject.id);
      asked.forEach((p, n) => g.onAct(p, { a: 'ctrl', i: n === 0 ? c.correct : (c.correct + 1) % (c.kind === 'who' ? c.ids.length : c.opts.length) }));
      check(g.phase === 'ctrlres', 'contrôle : dès que tous (sauf le sujet) ont répondu, on corrige');
      const gain = g.cres2.gains[asked[0].id];
      check(gain >= 400 && gain <= 700 && !g.cres2.gains[asked[1].id] && g.scores[subject.id] === before[subject.id], 'bonne réponse = 400 à 700 points, mauvaise = 0, le sujet ne gagne rien');
      check(!g.cq.text.includes('« «') && !/\?\s*»\s*\?/.test(g.cq.text), 'question du contrôle bien formulée');
    }
    await until(() => !['ask', 'write', 'ctrl'].includes(g.phase) || result, 'fin de la manche', 8000).catch(() => {});
    await sleep(30);
  }
  await until(() => result, 'fin du jeu', 12000);
} catch (e) {
  console.log('✗ exception :', e.message);
  failed++;
}
console.error = origErr;

check(sawGain && sawMystery, 'les deux cas de devinette (réussie / ratée) ont été joués');
check(sawVote && sawCtrl, 'la confession et le contrôle final ont été joués');
check(hidden, 'la réponse du voyageur reste secrète pendant les pronostics');
check(!!result && result.ranking.length === 3, 'la partie se termine avec un classement');
check(!!result && result.ranking.every((r) => typeof r.score === 'number') && result.ranking[0].score >= result.ranking[2].score, 'classement trié par score');
check(!!result && result.ranking.some((r) => r.note), `titres de fin de voyage attribués (${result?.ranking.map((r) => r.note).filter(Boolean).join(', ')})`);
check(errors.length === 0, `aucune erreur interne${errors.length ? ' : ' + errors[0] : ''}`);

if (failed) {
  console.log(`${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('OK — Le Train des Révélations');
process.exit(0);
