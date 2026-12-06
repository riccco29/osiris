// Quiz originaux : Qui suis-je ?, Rébus d'emojis, L'intrus, Drapeaux, Blind Test.
// Données, règles de points (rapidité, série, pénalité), anti-triche, parties complètes avec un humain simulé et des robots.
//   node tests/qz.mjs
process.env.POPPARTY_SPEED = process.env.POPPARTY_SPEED ?? '60';
const { GAMES } = await import('../server/games/index.js');
const D = await import('../server/data/qz.js');

const failures = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures.push(label);
};
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IDS = ['whoami', 'rebus', 'intrus', 'flags', 'blindtest'];

function mk(n, humans = 1) {
  const names = ['Alice', 'Bob', 'Léa', 'Tom', 'Zoé'];
  const players = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: names[i] ?? 'J' + i, bot: i >= humans, connected: true, color: '#fff', avatar: '🙂' }));
  const events = [];
  const room = { code: 'T', push() {}, sendEvent: (...a) => events.push(a), toast() {}, gameFinished: (ranking, o) => (room.result = { ranking, o }) };
  return { room, players, events };
}
const play = (id, n = 3, humans = 1, level = 1, factor = 0.6) => {
  const { room, players, events } = mk(n, humans);
  const g = new GAMES[id](room, players, { factor, botLevel: level });
  g.start();
  return { g, room, players, events, P: Object.fromEntries(players.map((p) => [p.id, p])) };
};
const noLeak = (v) => /undefined|\[object|NaN|\{(nom|noms)\}/.test(JSON.stringify(v));
const dup = (a) => new Set(a).size !== a.length;

// ------------------------------------------------------------------ données
check(D.WHOAMI.length >= 30 && D.WHOAMI.every(([a, c, b]) => a && c.length === 5 && b.length === 3 && !b.includes(a) && !dup(b)) && !dup(D.WHOAMI.map((x) => x[0])), `${D.WHOAMI.length} énigmes « Qui suis-je ? » (5 indices, 3 fausses réponses distinctes)`);
check(D.WHOAMI.every(([, c]) => c.every((x) => x.length > 10 && x.length < 110)), 'indices d’une longueur raisonnable');
const cats = Object.keys(D.REBUS_CATS);
check(D.REBUS.length >= 60 && D.REBUS.every(([c, e, a]) => cats.includes(c) && e.length >= 2 && a) && !dup(D.REBUS.map((x) => x[2])) && !dup(D.REBUS.map((x) => x[1])), `${D.REBUS.length} rébus sans doublon`);
check(cats.every((c) => D.REBUS.filter((x) => x[0] === c).length >= 10), 'chaque catégorie de rébus a assez de propositions (≥ 10) pour les fausses réponses');
check(D.INTRUS.length >= 50 && D.INTRUS.every(([l, i, w]) => l.length === 4 && !dup(l) && Number.isInteger(i) && i >= 0 && i < 4 && w.length > 15), `${D.INTRUS.length} « L’intrus » (4 éléments distincts, intrus valide, explication)`);
check(D.COUNTRIES.length >= 55 && !dup(D.COUNTRIES.map((c) => c[0])) && !dup(D.COUNTRIES.map((c) => c[1])) && D.COUNTRIES.every(([i, n, c]) => /^[A-Z]{2}$/.test(i) && n && c), `${D.COUNTRIES.length} pays avec drapeau et capitale`);
check(D.flag('FR') === '\u{1F1EB}\u{1F1F7}' && [...D.flag('JP')].length === 2, 'drapeaux : lettres régionales (🇫🇷)');
check(D.MELODIES.length >= 8 && !dup(D.MELODIES.map((m) => m.title)) && D.MELODIES.every((m) => m.bpm >= 60 && m.bpm <= 200 && m.notes.length >= 8 && m.notes.every(([n, d]) => (n === null || (Number.isInteger(n) && n > -40 && n < 40)) && d > 0 && d <= 8)), `${D.MELODIES.length} mélodies valides`);
const durs = D.MELODIES.map((m) => (m.notes.reduce((s, [, d]) => s + d, 0) * 60) / m.bpm);
check(durs.every((d) => d >= 4 && d <= 40), `mélodies de 4 à 40 s (${durs.map((d) => Math.round(d)).join(', ')} s)`);
check(D.MELODY_DECOYS.length >= 8 && D.MELODY_DECOYS.every((t) => !D.MELODIES.some((m) => m.title === t)), 'fausses réponses du Blind Test (aucun titre joué)');
check(Object.keys(D.QINTRO).length === 5 && Object.values(D.QINTRO).every((a) => a.length >= 2), 'phrases d’intro des 5 quiz');
check(D.QFINALE.title.every((t) => t.includes('{nom}')) && D.QFINALE.speech.every((t) => t.includes('{nom}')) && D.QFINALE.tieTitle.every((t) => t.includes('{noms}')) && D.QFINALE.tieSpeech.every((t) => t.includes('{noms}')) && Object.keys(D.QFINALE.phone).length === 5, 'annonces de fin de partie');
check(D.QHOST.good.every((t) => t.includes('{nom}')) && D.QHOST.fast.every((t) => t.includes('{nom}')), 'phrases de l’animateur');

// ------------------------------------------------------------------ catalogue
check(IDS.every((id) => GAMES[id]?.meta.tags.includes('quiz') && GAMES[id].meta.rules.length === 3 && GAMES[id].meta.bots && GAMES[id].meta.min === 2), 'les 5 quiz sont au catalogue (fiche complète, robots)');

// ------------------------------------------------------------------ règles de points
{
  // Qui suis-je ? : 1000 avec le 1er indice, 250 avec le dernier, −100 si on se trompe, une seule réponse par question
  const { g, P } = play('whoami', 2, 2, 1, 1);
  const q = g.qs[0];
  g.cancel(g.timer);
  g.nextQ();
  check(g.phase === 'ask' && g.clue === 0, 'Qui suis-je ? : la question s’ouvre sur le 1er indice');
  const v0 = JSON.stringify([g.tvView(), g.phoneView(P.p0)]);
  check(v0.includes(q.clues[0]) && !q.clues.slice(1).some((c) => v0.includes(c)) && !v0.includes('"right"'), 'Qui suis-je ? : les indices suivants ne sont pas envoyés avant leur tour (et la bonne réponse n’est jamais désignée)');
  g.scores.p1 = 500;
  g.onAct(P.p0, { a: 'btn', k: q.right });
  g.onAct(P.p0, { a: 'btn', k: (q.right + 1) % 4 }); // deuxième réponse ignorée
  check(g.rd.ans.p0.ok && g.rd.ans.p0.k === q.right, 'une seule réponse par question');
  g.onAct(P.p1, { a: 'btn', k: (q.right + 1) % 4 });
  check(g.phase === 'reveal' && g.scores.p0 === 1000 + 100 && g.scores.p1 === 400, `Qui suis-je ? : bonne réponse au 1er indice = 1000 (+100 le plus rapide), erreur = −100 (${g.scores.p0}, ${g.scores.p1})`);
  g.cancel(g.timer);
  g.nextQ();
  g.clue = 4;
  g.onAct(P.p0, { a: 'btn', k: g.q.right });
  g.onAct(P.p1, { a: 'btn', k: 99 }); // réponse invalide ignorée
  check(g.rd.ans.p1 === undefined && g.phase === 'ask', 'réponse invalide ignorée');
  g.onAct(P.p1, { a: 'btn', k: -1 });
  g.onAct(P.p1, { a: 'btn', k: 'x' });
  g.onAct(P.p1, { a: 'zzz', k: 0 });
  g.onAct(P.p1, null);
  check(g.rd.ans.p1 === undefined, 'actions mal formées ignorées');
  g.onAct(P.p1, { a: 'btn', k: g.q.right });
  check(g.res.byId.p0.gain === 250 && g.res.byId.p1.gain === 250, 'Qui suis-je ? : avec le dernier indice, 250 points');
}
{
  // jeux classiques : rapidité, série, bonus du plus rapide
  const { g, P } = play('rebus', 3, 3, 1, 1);
  g.cancel(g.timer);
  g.nextQ();
  const q = g.q;
  const t = g.t0;
  g.rd.ans.p0 = { k: q.right, t: 1000, ci: 0, ok: true };
  g.rd.ans.p1 = { k: q.right, t: 15000, ci: 0, ok: true };
  g.rd.ans.p2 = { k: (q.right + 1) % 4, t: 2000, ci: 0, ok: false };
  g.reveal();
  const r = g.res.byId;
  check(r.p0.gain > r.p1.gain && r.p0.gain >= 900 && r.p1.gain >= 500 && r.p2.gain === 0, `points selon la rapidité (${r.p0.gain} > ${r.p1.gain} > ${r.p2.gain}), pas de pénalité hors Qui suis-je ?`);
  check(g.res.fastest === 'p0' && g.stats.p0.fast === 1, 'le plus rapide à répondre juste est identifié');
  // série : 3 bonnes réponses d'affilée = bonus
  g.stats.p1.streak = 2;
  g.cancel(g.timer);
  g.nextQ();
  g.rd.ans.p0 = { k: g.q.right, t: 1000, ci: 0, ok: true };
  g.rd.ans.p1 = { k: g.q.right, t: 1000, ci: 0, ok: true };
  g.rd.ans.p2 = { k: g.q.right, t: 1000, ci: 0, ok: true };
  g.reveal();
  check(g.res.byId.p1.gain === g.res.byId.p2.gain + 100 && g.stats.p1.best === 3, 'série de 3 : +100');
  check(!g.res.fastest || g.stats[g.res.fastest].fast <= 1, 'pas de bonus « plus rapide » quand tout le monde a juste');
  void t;
}
{
  // quand tous les humains ont répondu, la question se termine (les robots jouent tout de suite)
  const { g, P } = play('flags', 4, 1, 1, 1);
  g.cancel(g.timer);
  g.nextQ();
  g.onAct(P.p0, { a: 'btn', k: g.q.right });
  check(g.phase === 'reveal' && Object.keys(g.rd.ans).length === 4, 'quand tous les humains ont répondu, les robots jouent aussitôt et la question se termine');
}
{
  // Blind Test : la TV joue la mélodie (puis la rejoue)
  const { g, events } = play('blindtest', 3, 1, 1, 1);
  g.cancel(g.timer);
  g.nextQ();
  await sleep(120);
  const mel = events.filter((e) => e[0] === 'tv' && e[3] === 'melody');
  check(mel.length >= 1 && Array.isArray(mel[0][4].notes) && mel[0][4].bpm > 0 && mel[0][4].notes.length === g.q.m.notes.length, 'Blind Test : la mélodie est envoyée à la TV');
  const v = JSON.stringify([g.tvView(), g.phoneView(g.player('p0'))]);
  check(!v.includes('"notes"') && !v.includes('"right"') && !g.q.choices.every((c) => c.t !== g.q.answer), 'Blind Test : les notes ne sont pas dans la vue et le titre est parmi les choix');
  check(new Set(g.q.choices.map((c) => c.t)).size === 4 && g.q.choices[g.q.right].t === g.q.answer, 'Blind Test : 4 choix distincts, le bon titre est au bon endroit');
}

// ------------------------------------------------------------------ parties complètes
async function full(id, { humans, level, factor, skill }) {
  const { g, room, P } = play(id, humans === 0 ? 3 : 3, humans, level, factor);
  const bad = [];
  const me = P.p0;
  let asks = 0;
  const seen = new Set();
  const t0 = Date.now();
  while (!room.result && Date.now() - t0 < 60000) {
    for (const v of [g.tvView(), ...Object.values(P).map((p) => g.phoneView(p))]) if (noLeak(v) || !v.ui?.length) bad.push(g.phase);
    seen.add(g.phase);
    if (humans && g.phase === 'ask' && !g.rd.ans.p0) {
      asks++;
      const right = Math.random() < skill;
      g.onAct(me, { a: 'btn', k: right ? g.q.right : (g.q.right + 1 + Math.floor(Math.random() * 3)) % 4 });
    }
    await sleep(8);
  }
  return { g, room, bad, asks, seen };
}
for (const id of IDS) {
  for (const [label, o] of [['1 humain + 2 robots (niveau moyen)', { humans: 1, level: 1, factor: 0.6, skill: 0.7 }], ['3 humains qui répondent tous', { humans: 3, level: 0, factor: 0.6, skill: 0.6 }], ['robots seuls (difficile)', { humans: 0, level: 2, factor: 0.6, skill: 0 }]]) {
    const { g, room, bad, asks, seen } = await full(id, o);
    const res = room.result;
    const rk = res?.ranking ?? [];
    const sorted = rk.every((r, i) => i === 0 || rk[i - 1].score >= r.score);
    check(!!res && rk.length === 3 && sorted && g.n >= (id === 'blindtest' || id === 'whoami' ? 4 : 6), `${id} — ${label} : partie jusqu’au podium (${g.n} questions)`);
    check(bad.length === 0 && seen.has('card') && seen.has('ask') && seen.has('reveal'), `${id} — ${label} : toutes les vues sont complètes (card, ask, reveal)`);
    check(!!res?.o?.title && !!res?.o?.extra?.speech && rk.every((r) => res.o.extra.lines[r.id]?.h) && !noLeak(res.o), `${id} — ${label} : annonce du vainqueur et message pour chaque joueur`);
    void asks;
  }
}
{
  // anti-répétition dans une même partie longue
  for (const id of IDS) {
    const { g } = play(id, 3, 1, 1, 1.5);
    const keys = g.qs.map((q) => [q.emojis ?? q.iso ?? '', q.answer ?? '', ...q.choices.map((c) => c.t).sort()].join('|')); // série entière (deux « intrus » peuvent avoir la même réponse : 9)
    check(!dup(keys.map(String)) && g.qs.every((q) => q.choices.length === 4 && new Set(q.choices.map((c) => c.t)).size === 4 && q.choices[q.right]), `${id} : questions de la partie longue sans répétition, 4 choix distincts, bonne réponse présente (${g.qs.length} questions)`);
    g.destroy?.();
  }
}
{
  // niveaux des robots : les robots difficiles font mieux que les faciles (moyenne sur plusieurs parties)
  const score = async (level) => {
    let tot = 0;
    for (let i = 0; i < 4; i++) {
      const { g, room } = await full('intrus', { humans: 0, level, factor: 1, skill: 0 });
      tot += g.stats.p0.right + g.stats.p1.right + g.stats.p2.right;
      void room;
    }
    return tot;
  };
  const easy = await score(0);
  const hard = await score(2);
  check(hard > easy, `robots : difficile (${hard} bonnes réponses) > facile (${easy})`);
}

check(errors.length === 0, 'aucune erreur interne pendant les parties' + (errors.length ? ' : ' + errors[0] : ''));
if (failures.length) {
  console.log(`\n${failures.length} échec(s)`);
  process.exit(1);
}
console.log('\nOK — quiz originaux');
process.exit(0);
