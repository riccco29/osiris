// Les 30 jeux « à deux » : une partie complète robot contre robot pour chacun (temps accéléré), plus les listes de mots.
//   node tests/duo.mjs
process.env.POPPARTY_SPEED = process.env.POPPARTY_SPEED ?? '40';
const { GAMES } = await import('../server/games/index.js');
const { WORDS5, HANG } = await import('../server/data/words.js');

const IDS = ['gomoku', 'othello', 'breakthrough', 'isola', 'awale', 'nim', 'boxes', 'foxgeese', 'hex', 'pentago', 'quixo', 'moulin', 'halma', 'rpsls', 'pig', 'guessnum', 'd421', 'wordle', 'hangman', 'anagram', 'quizduel', 'truefalse', 'snake', 'flappy', 'dodge', 'coins', 'stack', 'archery', 'fishing', 'rhythm'];
const failures = [];
const origErr = console.error;
const errors = [];
console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 300));

// --- données
if (WORDS5.length < 200 || new Set(WORDS5).size !== WORDS5.length) failures.push(`liste de mots à 5 lettres invalide (${WORDS5.length})`);
if (HANG.length < 80) failures.push(`liste du pendu trop courte (${HANG.length})`);
for (const [c, w] of HANG) if (!/^[A-Z]{5,12}$/.test(w) || !c) failures.push(`mot du pendu invalide : ${w}`);

function play(id, level, limit = 60000) {
  const G = GAMES[id];
  return new Promise((resolve) => {
    const players = [1, 2].map((n) => ({ id: 'bot' + n, name: 'Robo ' + n, bot: true, connected: true, color: n === 1 ? '#ef476f' : '#4cc9f0', avatar: '🤖' }));
    const room = { code: 'TEST', push() {}, sendEvent() {}, toast() {}, gameFinished: (ranking, o) => resolve({ ranking, o }) };
    const g = new G(room, players, { factor: 0.6, botLevel: level, adult: false });
    const t = setTimeout(() => resolve({ timeout: true }), limit);
    t.unref?.();
    g.start();
  });
}

for (const id of IDS) {
  const G = GAMES[id];
  if (!G) {
    failures.push(`jeu manquant : ${id}`);
    continue;
  }
  const m = G.meta;
  if (m.min !== 2 || m.max !== 2 || !m.bots) failures.push(`${id} : meta inattendue (min ${m.min}, max ${m.max}, bots ${m.bots})`);
  if (!m.tags?.includes('duo')) failures.push(`${id} : tag duo manquant`);
  if (!m.rules?.length || !m.desc || !m.tagline) failures.push(`${id} : textes manquants`);
}

// Parties complètes, trois niveaux de robots, tous les jeux en parallèle.
const jobs = [];
for (const id of IDS) for (const level of [0, 1, 2]) if (GAMES[id]) jobs.push(play(id, level).then((r) => ({ id, level, r })));
const done = await Promise.all(jobs);
for (const { id, level, r } of done) {
  if (r.timeout) failures.push(`${id} (niveau ${level}) : la partie ne se termine pas`);
  else if (!r.ranking?.length || r.ranking.length !== 2) failures.push(`${id} (niveau ${level}) : classement invalide`);
}
if (errors.length) failures.push(`erreurs internes : ${errors.slice(0, 3).join(' | ')}`);

console.error = origErr;
if (failures.length) {
  console.log('✗ duo : ' + failures.length + ' problème(s)');
  for (const f of failures) console.log('  - ' + f);
  process.exit(1);
}
console.log(`✓ duo : ${IDS.length} jeux × 3 niveaux de robots jouent une partie complète, listes de mots valides`);
process.exit(0);
