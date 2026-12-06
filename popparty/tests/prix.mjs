// Le Juste Prix : données (produits, voix de l'animateur) et règles de chaque type de manche, puis parties complètes de robots.
//   node tests/prix.mjs
process.env.POPPARTY_SPEED = process.env.POPPARTY_SPEED ?? '60';
const { GAMES } = await import('../server/games/index.js');
const { PRODUCTS, ROUNDS, HOST, FINALE, CATS } = await import('../server/data/prix.js');
const JP = GAMES.justeprix;
const failures = [];
const check = (ok, label) => {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures.push(label);
};
const origErr = console.error;
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));

// ------------------------------------------------------------------ données
check(PRODUCTS.length >= 120 && new Set(PRODUCTS.map((p) => p.n)).size === PRODUCTS.length, `${PRODUCTS.length} produits, sans doublon de nom`);
check(PRODUCTS.every((p) => Number.isInteger(p.p) && p.p >= 1 && CATS[p.c] && p.e && p.n.length <= 60 && p.d.length <= 60), 'produits valides (prix entier, catégorie connue, textes courts)');
check(PRODUCTS.filter((p) => p.p >= 3 && p.p <= 3000).length >= 80 && PRODUCTS.filter((p) => p.p >= 3000).length >= 8 && PRODUCTS.filter((p) => p.p >= 8 && p.p <= 2500).length >= 50 && PRODUCTS.filter((p) => p.p <= 60).length >= 40, 'assez de produits pour chaque type de manche (juste prix, final, plus ou moins, caddie)');
check(Object.keys(ROUNDS).length === 8 && Object.values(ROUNDS).every((r) => r.length === 3 && r[2].length > 20), '8 types de manches décrits');
check(Object.values(HOST).every((v) => Array.isArray(v) && v.length >= 1) && HOST.wild.every((t) => t.includes('{nom}') && t.includes('{x}')) && HOST.exact.every((t) => t.includes('{nom}')), 'phrases de l’animateur');
check(FINALE.titles.every((t) => t.includes('{nom}')) && FINALE.tieTitles.every((t) => t.includes('{noms}')) && Object.keys(FINALE.phone).length === 5, 'annonces de fin de partie');

// ------------------------------------------------------------------ règles (manches jouées à la main)
const mkPlayers = (n) => Array.from({ length: n }, (_, i) => ({ id: 'p' + (i + 1), name: ['Alice', 'Bob', 'Léa', 'Tom'][i], bot: false, connected: true, color: '#fff', avatar: '🙂' }));
function setup(type, n = 3, prep = (g) => {}) {
  const players = mkPlayers(n);
  const room = { code: 'T', push() {}, sendEvent() {}, toast() {}, gameFinished() {} };
  const g = new JP(room, players, { factor: 1, botLevel: 1 });
  g.start();
  g.cancel(g.timer);
  g.sched = [type, 'final'];
  g.k = 0;
  g.type = type;
  g.rd = g.build(type);
  prep(g);
  g.phase = 'play';
  g.t0 = Date.now();
  g.cancel(g.timer);
  return { g, players, P: Object.fromEntries(players.map((p) => [p.id, p])) };
}
const type = (g, p, digits) => {
  for (const d of String(digits)) g.onAct(p, { a: 'num', k: d });
  g.onAct(p, { a: 'num', k: 'ok' });
};
const play = (g) => ({ ...g.scores });

{ // Le Juste Prix : le plus proche SANS DÉPASSER
  const { g, P } = setup('juste', 4, (g) => (g.rd.prod = { e: '📺', n: 'Télé', d: '', c: 'maison', p: 500 }));
  type(g, P.p1, 450); // 50 en dessous
  type(g, P.p2, 480); // 20 en dessous : gagnant
  type(g, P.p3, 510); // dépasse de 10 : pénalisé malgré la proximité
  g.reveal();
  const s = play(g);
  check(s.p2 === 1000 && s.p1 === 600 && s.p3 === 100 && s.p4 === 0, `juste prix : le plus proche sans dépasser gagne 1000 (${JSON.stringify(s)})`);
}
{ // pile le bon prix
  const { g, P } = setup('juste', 2, (g) => (g.rd.prod = { e: '📺', n: 'Télé', d: '', c: 'maison', p: 500 }));
  type(g, P.p1, 500);
  type(g, P.p2, 100);
  g.reveal();
  check(g.scores.p1 === 1500 && g.stats.p1.exact === 1, 'juste prix : pile le bon prix = 1000 + 500 de bonus');
}
{ // tout le monde dépasse : le moins pire garde 500
  const { g, P } = setup('juste', 2, (g) => (g.rd.prod = { e: '🍫', n: 'Chocolat', d: '', c: 'courses', p: 2 }));
  type(g, P.p1, 9);
  type(g, P.p2, 5);
  g.reveal();
  check(g.scores.p2 === 500 && g.scores.p1 === 100, 'juste prix : tout le monde dépasse → le plus proche garde 500, les autres 100');
}
{ // le Final compte double
  const { g, P } = setup('final', 2, (g) => (g.rd.prod = { e: '🚗', n: 'Voiture', d: '', c: 'gros', p: 17000 }));
  type(g, P.p1, 16000);
  type(g, P.p2, 30000);
  g.reveal();
  check(g.scores.p1 === 2000 && g.scores.p2 === 200, 'final : points doublés');
}
{ // Plus ou Moins
  const { g, P } = setup('plusmoins', 3, (g) => {
    g.rd.prod = { e: '🏄', n: 'Planche', d: '', c: 'loisirs', p: 600 };
    g.rd.lo = 240;
    g.rd.hi = 1440;
    for (const id of Object.keys(g.rd.ans)) Object.assign(g.rd.ans[id], { lo: 240, hi: 1440 });
  });
  type(g, P.p1, 300);
  check(g.rd.ans.p1.lo === 301 && g.rd.ans.p1.hist.at(-1).d === '+', 'plus ou moins : « c’est plus » relève la borne basse');
  type(g, P.p1, 900);
  check(g.rd.ans.p1.hi === 899 && g.rd.ans.p1.hist.at(-1).d === '-', 'plus ou moins : « c’est moins » abaisse la borne haute');
  type(g, P.p3, 500); // trois essais plus tard, p3 n'a fait que se rapprocher
  type(g, P.p2, 600); // trouvé en premier
  type(g, P.p1, 600); // trouvé en second
  g.reveal();
  check(g.scores.p2 === 1000 && g.scores.p1 === 700 && g.scores.p3 > 0 && g.scores.p3 <= 250, `plus ou moins : 1000 au premier, 700 au deuxième, un lot de consolation (${JSON.stringify(play(g))})`);
}
{ // Le Bon Prix
  const { g, P } = setup('bonprix', 3, (g) => Object.assign(g.rd, { prod: { e: '📺', n: 'Télé', d: '', c: 'maison', p: 500 }, choices: [300, 500, 800], right: 1 }));
  g.onAct(P.p1, { a: 'btn', k: 1 });
  g.onAct(P.p2, { a: 'btn', k: 0 });
  g.onAct(P.p3, { a: 'btn', k: 1 });
  check(g.phase === 'reveal', 'bon prix : la manche se termine quand tout le monde a répondu');
  check(g.scores.p1 >= 500 && g.scores.p1 <= 1000 && g.scores.p3 >= 500 && g.scores.p2 === 0, `bon prix : bonne étiquette = 500 + bonus de vitesse (${JSON.stringify(play(g))})`);
}
{ // Le Plus Cher
  const { g, P } = setup('pluscher', 2, (g) => {
    g.rd.items = [{ e: '🍫', n: 'A', d: '', c: 'courses', p: 2 }, { e: '🚗', n: 'B', d: '', c: 'gros', p: 17000 }, { e: '📺', n: 'C', d: '', c: 'maison', p: 500 }];
    g.rd.most = true;
    g.rd.right = 1;
  });
  g.onAct(P.p1, { a: 'btn', k: 1 });
  g.onAct(P.p2, { a: 'btn', k: 2 });
  check(g.scores.p1 >= 500 && g.scores.p2 === 0, 'plus cher : seule la bonne réponse marque');
}
{ // Dans le bon ordre
  const { g, P } = setup('ordre', 2, (g) => {
    g.rd.items = [{ e: 'a', n: 'A', d: '', c: 'x', p: 10 }, { e: 'b', n: 'B', d: '', c: 'x', p: 50 }, { e: 'c', n: 'C', d: '', c: 'x', p: 200 }, { e: 'd', n: 'D', d: '', c: 'x', p: 900 }];
    g.rd.correct = [0, 1, 2, 3];
  });
  for (const k of [0, 1, 2, 3]) g.onAct(P.p1, { a: 'btn', k });
  g.onAct(P.p2, { a: 'btn', k: 0 });
  g.onAct(P.p2, { a: 'btn', k: 1 });
  g.onAct(P.p2, { a: 'btn', k: 3 });
  g.onAct(P.p2, { a: 'btn', k: 2 });
  check(g.scores.p1 === 1200 && g.scores.p2 === 400, `ordre : 200 par produit bien placé + 400 si parfait (${JSON.stringify(play(g))})`);
}
{ // Le Caddie
  const { g, P } = setup('caddie', 3, (g) => {
    g.rd.items = [10, 20, 5, 7, 12, 3, 9].map((p, i) => ({ e: '🛒', n: 'Art ' + i, d: '', c: 'courses', p }));
    g.rd.budget = 30;
  });
  for (const k of [0, 1]) g.onAct(P.p1, { a: 'btn', k }); // 30 : pile
  for (const k of [0, 4]) g.onAct(P.p2, { a: 'btn', k }); // 22
  for (const k of [0, 1, 4]) g.onAct(P.p3, { a: 'btn', k }); // 42 : dépasse
  for (const id of ['p1', 'p2', 'p3']) g.onAct(P[id], { a: 'btn', k: 'ok' });
  check(g.scores.p1 === 1300 && g.scores.p2 === 700 && g.scores.p3 === 0, `caddie : budget pile = 1000 + 300, dépassement = 0 (${JSON.stringify(play(g))})`);
}
{ // La Grande Roue
  const { g, P } = setup('roue', 3);
  g.rd.ans.p1.spins = [60, 40]; g.rd.ans.p1.done = true; // 100 pile
  g.rd.ans.p2.spins = [50, 30]; g.rd.ans.p2.done = true; // 80
  g.rd.ans.p3.spins = [70, 60]; g.rd.ans.p3.done = true; // 130 : éliminé
  g.reveal();
  check(g.scores.p1 === 2200 && g.scores.p2 === 800 && g.scores.p3 === 0, `roue : 100 pile = 1200 + 1000, au-delà de 100 = 0 (${JSON.stringify(play(g))})`);
}
{ // La roue : la roue tourne vraiment (valeurs multiples de 5, jamais plus de deux lancers)
  const { g, P } = setup('roue', 2);
  g.onAct(P.p1, { a: 'btn', k: 'spin' });
  g.onAct(P.p1, { a: 'btn', k: 'spin' });
  g.onAct(P.p1, { a: 'btn', k: 'spin' });
  const sp = g.rd.ans.p1.spins;
  check(sp.length <= 2 && sp.every((v) => v % 5 === 0 && v >= 5 && v <= 100), `roue : au plus 2 lancers, valeurs multiples de 5 (${sp.join(', ')})`);
}
{ // toutes les vues se construisent à chaque phase, sans variable oubliée
  const { g, players } = setup('caddie', 3);
  const bad = [];
  for (const t of ['juste', 'plusmoins', 'bonprix', 'pluscher', 'ordre', 'caddie', 'roue', 'final']) {
    g.type = t;
    g.rd = g.build(t);
    for (const ph of ['card', 'play']) {
      g.phase = ph;
      for (const v of [g.tvView(), ...players.map((p) => g.phoneView(p))]) if (!v.ui?.length || /undefined|\{(nom|noms|prod|x)\}/.test(JSON.stringify(v))) bad.push(`${t}/${ph}`);
    }
    g.phase = 'play';
    g.reveal();
    for (const v of [g.tvView(), ...players.map((p) => g.phoneView(p))]) if (!v.ui?.length || /undefined|\{(nom|noms|prod|x)\}/.test(JSON.stringify(v))) bad.push(`${t}/reveal`);
    g.cancel(g.timer);
  }
  check(bad.length === 0, `vues TV et téléphone complètes pour les 8 manches${bad.length ? ' : ' + bad[0] : ''}`);
}

// ------------------------------------------------------------------ parties complètes (robots seuls)
function full(n, level, factor) {
  return new Promise((resolve) => {
    const players = Array.from({ length: n }, (_, i) => ({ id: 'b' + i, name: 'Robo ' + (i + 1), bot: true, connected: true, color: '#f00', avatar: '🤖' }));
    const room = { code: 'T', push() {}, sendEvent() {}, toast() {}, gameFinished: (r, o) => resolve({ r, o }) };
    const g = new JP(room, players, { factor, botLevel: level });
    const t = setTimeout(() => resolve({ timeout: true }), 90000);
    t.unref?.();
    g.start();
  });
}
const runs = await Promise.all([[2, 0, 0.6], [3, 1, 1], [4, 2, 1], [6, 1, 1.5], [12, 1, 0.6]].map(([n, l, f]) => full(n, l, f).then((r) => ({ n, l, f, r }))));
for (const { n, l, f, r } of runs) {
  const ok = !r.timeout && r.r.length === n && r.r[0].score >= r.r.at(-1).score && /Juste Prix|gagnant|flair|égalité|Ex æquo|Fin de l/i.test(r.o.title) && r.r.every((x) => r.o.extra.lines[x.id]?.h) && !/\{(nom|noms|prod|x)\}/.test(JSON.stringify(r.o));
  check(ok, `partie complète : ${n} joueurs, robots niveau ${l}, durée ×${f}${ok ? ` → « ${r.o.title} »` : ''}`);
}
check(errors.length === 0, `aucune erreur interne${errors.length ? ' : ' + errors[0] : ''}`);
console.error = origErr;
if (failures.length) {
  console.log(`\n${failures.length} vérification(s) en échec`);
  process.exit(1);
}
console.log('\nOK — Le Juste Prix');
process.exit(0);
