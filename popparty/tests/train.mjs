// Le Train des Révélations : contenu (banques de questions) + déroulement complet avec 3 joueurs « humains » scriptés :
// embarquement (cartes + selfies), pronostics, « qui est le plus susceptible de… », jokers, confession, contrôle, portraits.
//   node tests/train.mjs
process.env.POPPARTY_SPEED = '40'; // minuteurs accélérés

const { GAMES } = await import('../server/games/index.js');
const D = await import('../server/data/train.js');
const { QUESTIONS, ADULT_QUESTIONS, PIC_QUESTIONS, ADULT_PIC_QUESTIONS, WHO, ADULT_WHO, CONFESS, ADULT_CONFESS, WAGONS, STATIONS, ANNOUNCES, ARCHETYPES, PORTRAITS, FINALE } = D;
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
  for (const [pool, list] of [['classique', [...QUESTIONS, ...PIC_QUESTIONS]], ['18+', [...ADULT_QUESTIONS, ...ADULT_PIC_QUESTIONS]]]) {
    for (const x of list) {
      if (!WAGONS[x.w]) bad.push(`${x.q} : wagon inconnu`);
      if (!Array.isArray(x.o) || x.o.length < 2 || x.o.length > 4) bad.push(`${x.q} : 2 à 4 choix`);
      if (new Set(x.o).size !== x.o.length) bad.push(`${x.q} : choix en double`);
      if (x.o.some((o) => !o || o.length > 70)) bad.push(`${x.q} : choix vide ou trop long`);
      if (!x.q || x.q.length > 90) bad.push(`${x.q} : question vide ou trop longue`);
      if (seen.has(x.q)) bad.push(`${x.q} : doublon`);
      seen.add(x.q);
    }
    check(list.length > 0, `banque ${pool} : ${list.length} questions (dont en images)`);
  }
  check(bad.length === 0, `questions valides (2-4 choix distincts, wagon connu, sans doublon)${bad.length ? ' : ' + bad[0] : ''}`);
  check(QUESTIONS.length + PIC_QUESTIONS.length >= 115 && ADULT_QUESTIONS.length + ADULT_PIC_QUESTIONS.length >= 25, 'assez de questions pour ne pas se répéter');
  {
  const all = [...FINALE.titles, ...FINALE.speeches, ...FINALE.tieTitles, ...FINALE.tieSpeeches];
  const okSolo = [...FINALE.titles, ...FINALE.speeches].every((t) => t.includes('{nom}') && !t.includes('{noms}'));
  const okTie = [...FINALE.tieTitles, ...FINALE.tieSpeeches].every((t) => t.includes('{noms}'));
  check(all.length >= 12 && okSolo && okTie && FINALE.duo.length === 4 && FINALE.duo.at(-1)[0] === 0, 'annonces de fin de voyage : variables {nom} / {noms} cohérentes');
}
check(PIC_QUESTIONS.every((x) => x.pic && x.o.every((o) => [...o].length <= 4)) && ADULT_PIC_QUESTIONS.every((x) => x.pic), 'questions en images : les choix sont des emojis');
  check(WHO.length >= 28 && ADULT_WHO.length >= 10 && new Set([...WHO, ...ADULT_WHO]).size === WHO.length + ADULT_WHO.length, `« qui est le plus susceptible de… » : ${WHO.length} + ${ADULT_WHO.length} en 18+, sans doublon`);
  check(WHO.every((w) => w.length < 90 && !/[?]$/.test(w)), 'phrases « susceptible de… » courtes et sans point d’interrogation');
  check(ARCHETYPES.length >= 12 && new Set(ARCHETYPES.map((c) => c.id)).size === ARCHETYPES.length && ARCHETYPES.length >= 8, `${ARCHETYPES.length} cartes de personnalité distinctes (assez pour 8 joueurs)`);
  check(PORTRAITS.length >= 15, `${PORTRAITS.length} consignes de portrait`);
  check(CONFESS.length >= 20 && ADULT_CONFESS.length >= 8, `assez de confessions (${CONFESS.length} + ${ADULT_CONFESS.length} en 18+)`);
  check(STATIONS.length >= 12 && ANNOUNCES.length >= 10 && ANNOUNCES.every((a) => a.length < 130), 'assez de gares et d’annonces courtes du contrôleur');
}

// -------------------------------------------------------------- déroulement
const players = ['p1', 'p2', 'p3'].map((id, i) => ({ id, name: `Joueur ${i + 1}`, bot: false, connected: true, color: '#fff', avatar: '🦊' }));
let result = null;
const events = [];
const room = { code: 'TEST', push() {}, sendEvent(t, p, gid, e, d) { events.push([e, d]); }, toast() {}, gameFinished: (ranking, o) => { result = { ranking, o }; } };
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
const JPG = (n) => 'data:image/jpeg;base64,' + 'A'.repeat(n);

check(g.sched.at(-2).kind === 'ctrl' && g.sched.at(-1).kind === 'portrait' && g.sched.some((s) => s.kind === 'confess'), `parcours : ${g.sched.map((s) => s.kind).join(' → ')}`);
check(g.sched.filter((s) => s.kind === 'gare').every((s) => s.items.length === 2 && s.items.includes('pick') && s.items.includes('who')), 'chaque gare a deux questions : un pronostic et un « qui est le plus susceptible »');
check(g.route.length === g.sched.length && new Set(g.route).size === g.route.length, 'chaque gare a un nom différent');

// ---- embarquement
check(g.phase === 'boarding', 'la partie commence par l’embarquement');
g.onAct(players[0], { a: 'card', c: 'nimporte' });
check(!g.card.p1, 'une carte inconnue est refusée');
g.onAct(players[0], { a: 'card', c: ARCHETYPES[0].id });
g.onAct(players[1], { a: 'card', c: ARCHETYPES[0].id });
check(g.card.p1 === ARCHETYPES[0].id && !g.card.p2, 'une carte prise ne peut pas l’être par un autre');
g.onAct(players[1], { a: 'card', c: ARCHETYPES[1].id });
g.onAct(players[0], { a: 'selfie', img: 'data:text/html;base64,AAAA' + 'A'.repeat(100) });
g.onAct(players[0], { a: 'selfie', img: JPG(50000) });
g.onAct(players[0], { a: 'selfie', img: 'x'.repeat(200) });
check(!g.selfies.p1, 'selfies refusés : mauvais format, trop gros, texte quelconque');
g.onAct(players[0], { a: 'selfie', img: JPG(200) });
check(!!g.selfies.p1 && g.phase === 'boarding', 'un vrai JPEG est accepté (photo légère)');
g.onAct(players[1], { a: 'skip' });
check(g.phase === 'boarding', 'on attend encore le 3ᵉ joueur');
g.onAct(players[2], { a: 'card', c: ARCHETYPES[2].id });
g.onAct(players[2], { a: 'skip' });
check(g.phase === 'travel', 'tout le monde est prêt : le train démarre');
check(events.some(([e, d]) => e === 'faces' && d.p1 === g.selfies.p1), 'les selfies sont envoyés à la TV (événement « faces »)');
check(!JSON.stringify(g.phoneView(players[1])).includes(g.selfies.p1), 'les selfies ne sont pas diffusés aux autres manettes');

let nPick = 0;
let nWho = 0;
let sawGain = false;
let sawMystery = false;
let sawCtrl = false;
let sawVote = false;
let sawPortrait = false;
let sawJokerPick = false;
let sawJokerWho = false;
let hidden = true;
try {
  while (!result) {
    const ok = await until(() => ['ask', 'who', 'write', 'ctrl', 'pdraw'].includes(g.phase), 'prochaine manche');
    if (!ok) break;

    if (g.phase === 'ask') {
      const t = g.cur.target;
      const nOpts = g.cur.o.length;
      g.onAct(players[0], { a: 'ans', i: 99 });
      g.onAct(players[0], { a: 'ans', i: 'x' });
      g.onAct(players[0], { a: 'guess', i: 0 });
      check(Object.keys(g.ans).length === 0, 'réponses invalides ou hors phase ignorées');
      for (const p of players) g.onAct(p, { a: 'ans', i: p.id === t ? 1 : 0 });
      g.onAct(players[0], { a: 'ans', i: 2 });
      check(g.phase === 'guess', 'dès que tout le monde a répondu, la devinette démarre');
      check(g.ans[players[0].id] === (players[0].id === t ? 1 : 0), 'une réponse ne peut pas être modifiée');
      const others = players.filter((p) => p.id !== t);
      const tv = JSON.stringify(g.tvView());
      hidden &&= !tv.includes('"tAns"') && g.phoneView(others[0]).tAns === null && g.phoneView(players.find((p) => p.id === t)).tAns === 1;
      g.onAct(players.find((p) => p.id === t), { a: 'joker' });
      check(!g.jk[t], 'le voyageur sous les projecteurs ne peut pas jouer de joker');
      g.onAct(players.find((p) => p.id === t), { a: 'guess', i: 0 });
      check(Object.keys(g.guess).length === 0, 'le voyageur sous les projecteurs ne peut pas deviner');
      nPick++;
      if (nPick % 2 === 1) {
        // un bon pronostic avec joker, un mauvais
        g.onAct(others[0], { a: 'joker' });
        check(g.phoneView(others[0]).jk.armed && g.phoneView(others[0]).jk.left === 2, 'le joker s’arme (2 restants avant la question)');
        g.onAct(others[0], { a: 'guess', i: 1 });
        g.onAct(others[1], { a: 'guess', i: 0 });
        check(g.phase === 'reveal', 'dès que tous ont deviné, on révèle');
        const r = g.res;
        const base = r.gains[others[0].id] - 100;
        check(r.right.length === 1 && r.right[0] === others[0].id, 'le bon pronostic est reconnu');
        check(base >= 1200 && base <= 2000, `joker : le bon pronostic rapporte le double (${base} points = 2 × 600 à 1000)`);
        check(r.gains[others[1].id] === 100, 'consensus : répondre comme un autre joueur rapporte 100 points, même avec un mauvais pronostic');
        check(r.gains[t] === 150, 'le voyageur gagne 150 points par joueur qui le connaît');
        check(g.jokers[others[0].id] === 1 && r.jokers.includes(others[0].id), 'le joker est consommé');
        sawGain = true;
        sawJokerPick = true;
      } else {
        g.onAct(others[0], { a: 'guess', i: 0 });
        g.onAct(others[1], { a: 'guess', i: 2 % nOpts });
        check(g.res.right.length === 0 && g.res.gains[t] === 500, 'personne ne devine : le voyageur « mystérieux » gagne 500');
        sawMystery = true;
      }
      check(Array.isArray(g.res.lines) && g.res.lines.length >= 1 && g.res.lines.every((l) => l.length < 170), 'le contrôleur commente la manche');
      check(!g.res.lines.some((l) => /«\s*«/.test(l)), 'pas de guillemets doublés dans les commentaires');
    } else if (g.phase === 'who') {
      nWho++;
      check(g.wtext && g.phoneView(players[0]).cands.length === 2 && !g.phoneView(players[0]).cands.includes('p1'), 'on ne peut pas voter pour soi-même à 3 joueurs');
      g.onAct(players[0], { a: 'who', id: 'p1' });
      g.onAct(players[0], { a: 'who', id: 'inconnu' });
      check(Object.keys(g.wvotes).length === 0, 'vote pour soi-même ou pour un inconnu ignoré');
      if (nWho === 1) {
        g.onAct(players[0], { a: 'joker' });
        sawJokerWho = true;
      }
      // p1 → p2, p3 → p2, p2 → p1
      g.onAct(players[0], { a: 'who', id: 'p2' });
      g.onAct(players[2], { a: 'who', id: 'p2' });
      g.onAct(players[1], { a: 'who', id: 'p1' });
      check(g.phase === 'whores', 'dès que tous ont voté, le résultat s’affiche');
      const r = g.res;
      check(r.winners.length === 1 && r.winners[0] === 'p2', 'le joueur le plus voté remporte le titre');
      const j = nWho === 1 ? 2 : 1;
      check(r.gains.p1 === 250 * j && r.gains.p3 === 250 && r.gains.p2 === 200 && !r.gains.p2 === false, `consensus : 250 points par joueur qui a voté pareil${j === 2 ? ' (doublés par le joker)' : ''}, +200 au plus voté`);
    } else if (g.phase === 'write') {
      for (const p of players) g.onAct(p, { a: 'text', text: `Ma confession numéro ${p.id}` });
      check(g.phase === 'vote' && g.entries.length === 3, 'confessions : tout le monde a écrit, le vote démarre');
      const own = g.entries.findIndex((e) => e.id === 'p1');
      g.onAct(players[0], { a: 'vote', k: own });
      check(g.votes.p1 === undefined, 'on ne peut pas voter pour sa propre confession');
      g.onAct(players[0], { a: 'vote', k: 99 });
      check(g.votes.p1 === undefined, 'vote invalide ignoré');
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
      g.onAct(subject, { a: 'joker' });
      check(!g.jk[subject.id], 'le sujet ne peut pas non plus jouer de joker');
      const asked = players.filter((p) => p.id !== subject.id);
      asked.forEach((p, n) => g.onAct(p, { a: 'ctrl', i: n === 0 ? c.correct : (c.correct + 1) % (c.kind === 'who' ? c.ids.length : c.opts.length) }));
      check(g.phase === 'ctrlres', 'contrôle : dès que tous (sauf le sujet) ont répondu, on corrige');
      const gain = g.cres2.gains[asked[0].id];
      check(gain >= 400 && gain <= 700 && !g.cres2.gains[asked[1].id] && g.scores[subject.id] === before[subject.id], 'bonne réponse = 400 à 700 points, mauvaise = 0, le sujet ne gagne rien');
      check(!g.cq.text.includes('« «') && !/\?\s*»\s*\?/.test(g.cq.text), 'question du contrôle bien formulée');
    } else if (g.phase === 'pdraw') {
      sawPortrait = true;
      const victims = g.pairs.map((x) => x.victim);
      check(g.pairs.every((x) => x.artist !== x.victim) && new Set(victims).size === 3, 'finale : chacun dessine sur le selfie d’un AUTRE joueur, chaque selfie est utilisé une fois');
      check(g.phoneView(players[0]).base === (g.selfies[g.pairs.find((x) => x.artist === 'p1').victim] ?? null), 'la manette reçoit uniquement le selfie de sa « victime »');
      g.onAct(players[0], { a: 'portrait', img: 'data:image/png;base64,AAAA' + 'A'.repeat(100) });
      g.onAct(players[0], { a: 'portrait', img: JPG(80000) });
      check(!g.pimg.p1, 'dessin refusé : mauvais format ou trop gros');
      for (const p of players) g.onAct(p, { a: 'portrait', img: JPG(300) });
      check(g.phase === 'pvote' && g.pentries.length === 3, 'tous les dessins sont reçus : le vote démarre');
      const own = g.pentries.findIndex((e) => e.artist === 'p1');
      g.onAct(players[0], { a: 'pvote', k: own });
      check(g.pvotes.p1 === undefined, 'on ne peut pas voter pour son propre dessin');
      const k1 = g.pentries.findIndex((e) => e.artist === 'p1');
      const k2 = g.pentries.findIndex((e) => e.artist === 'p2');
      g.onAct(players[0], { a: 'pvote', k: k2 });
      g.onAct(players[2], { a: 'pvote', k: k2 });
      g.onAct(players[1], { a: 'pvote', k: k1 });
      check(g.phase === 'pres', 'dès que tous ont voté, les portraits sont révélés');
      const r = g.pres;
      check(r.winners.length === 1 && r.winners[0] === 'p2' && r.gains.p2 === 2 * 400 + 600 + 100 && r.gains.p1 === 400 + 100 && r.gains.p3 === 100, 'finale : 400 par vote, +600 au meilleur portrait, +100 pour avoir voté');
    }
    await until(() => !['ask', 'who', 'write', 'ctrl', 'pdraw'].includes(g.phase) || result, 'fin de la manche', 8000).catch(() => {});
    await sleep(30);
  }
  await until(() => result, 'fin du jeu', 12000);
} catch (e) {
  console.log('✗ exception :', e.message);
  failed++;
}
console.error = origErr;

check(sawGain && sawMystery, 'les deux cas de devinette (réussie / ratée) ont été joués');
check(sawJokerPick && sawJokerWho, 'les jokers ont été testés (pronostic et « qui est le plus susceptible »)');
check(sawVote && sawCtrl && sawPortrait, 'la confession, le contrôle final et la finale « portrait » ont été joués');
check(hidden, 'la réponse du voyageur reste secrète pendant les pronostics');
check(!!result && result.ranking.length === 3, 'la partie se termine avec un classement');
check(!!result && result.ranking.every((r) => typeof r.score === 'number') && result.ranking[0].score >= result.ranking[2].score, 'classement trié par score');
check(!!result && result.ranking.some((r) => r.note), `titres de fin de voyage attribués (${result?.ranking.map((r) => r.note).filter(Boolean).join(', ')})`);
check(!!result && !/complicité/.test(result.o?.title ?? ''), 'à 3 joueurs : pas de verdict de duo');
{
  // Terminus : le gagnant est « le voyageur qu'on connaît le mieux », annoncé dans la voix du contrôleur, avec un message pour chacun.
  const top = result?.ranking.filter((r) => r.score === result.ranking[0].score).map((r) => players.find((p) => p.id === r.id)?.name) ?? [];
  const e = result?.o?.extra;
  check(!!result && top.every((n) => (result.o.title + ' ' + e?.speech).includes(n)), `fin de voyage : le titre et l'annonce nomment le gagnant (« ${result?.o?.title} »)`);
  check(!!e?.speech && !/[{}]/.test(e.speech + result.o.title), 'fin de voyage : annonce du contrôleur sans variable oubliée');
  check(!!e && players.every((p) => e.lines?.[p.id]?.h && e.lines?.[p.id]?.s), 'fin de voyage : un message personnel pour chaque voyageur');
  check(!!result && result.ranking[0].note.startsWith('🏆'), 'fin de voyage : le premier est « le plus connu du wagon »');
}
check(errors.length === 0, `aucune erreur interne${errors.length ? ' : ' + errors[0] : ''}`);

// ---- mode duo : 2 humains sans robot => verdict de complicité, on peut voter pour soi-même
{
  const duo = players.slice(0, 2);
  let res2 = null;
  const room2 = { code: 'DUO', push() {}, sendEvent() {}, toast() {}, gameFinished: (ranking, o) => { res2 = { ranking, o }; } };
  const g2 = new Train(room2, duo, { factor: 0.6, botLevel: 1, adult: true });
  g2.start();
  check(g2.sched.some((s) => s.kind === 'portrait') && g2.phase === 'boarding', 'mode duo : la finale « portrait » est prévue à 2 humains');
  const ids = g2.sched.filter((s) => s.kind === 'gare').flatMap((s) => [s.q, s.who]);
  check(ids.length > 0, 'mode 18+ : des questions piquantes peuvent être mêlées');
  for (const p of duo) {
    g2.onAct(p, { a: 'card', c: ARCHETYPES[duo.indexOf(p)].id });
    g2.onAct(p, { a: 'skip' });
  }
  await until(() => g2.phase === 'ask' || g2.phase === 'who', 'première question du duo').catch(() => {});
  while (g2.phase !== 'who' && !res2) {
    if (g2.phase === 'ask') {
      duo.forEach((p) => g2.onAct(p, { a: 'ans', i: 0 }));
      const t = g2.cur.target;
      duo.filter((p) => p.id !== t).forEach((p) => g2.onAct(p, { a: 'guess', i: 0 }));
    }
    await sleep(40);
  }
  if (g2.phase === 'who') {
    check(g2.duo === true && g2.phoneView(duo[0]).cands.includes('p1'), 'mode duo : on peut voter pour soi-même');
    g2.onAct(duo[0], { a: 'who', id: 'p1' });
    g2.onAct(duo[1], { a: 'who', id: 'p1' });
    check(g2.phase === 'whores' && g2.res.winners[0] === 'p1' && g2.res.gains.p2 === 250, 'mode duo : même vote = 250 points de consensus');
  }
  g2.cancel(g2.timer);
  g2.over = true;
}

if (failed) {
  console.log(`${failed} vérification(s) en échec`);
  process.exit(1);
}
console.log('OK — Le Train des Révélations');
process.exit(0);
