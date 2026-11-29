// Vérifie les banques de questions du Quiz Éclair : format, doublons, réponses distinctes, catégories connues.
import { QUESTIONS, CATS } from '../server/data/quiz.js';
import { ADULT_QUESTIONS } from '../server/data/quiz-adult.js';

let bad = 0;
const seen = new Set();
for (const [pool, list] of [['classique', QUESTIONS], ['18+', ADULT_QUESTIONS]]) {
  for (const q of list) {
    const [cat, text, ...opts] = q;
    const problems = [];
    if (q.length !== 6) problems.push('il faut 6 champs');
    if (!CATS[cat]) problems.push(`catégorie inconnue « ${cat} »`);
    if (new Set(opts).size !== 4 || opts.some((o) => !o || o.length > 70)) problems.push('4 réponses distinctes de 70 caractères max');
    if (pool === '18+' && cat !== 'adult') problems.push('une question 18+ doit être de catégorie adult');
    if (pool === 'classique' && cat === 'adult') problems.push('une question adult ne doit pas être dans la banque classique');
    const key = String(text).toLowerCase();
    if (seen.has(key)) problems.push('doublon');
    seen.add(key);
    if (problems.length) {
      bad++;
      console.error(`✗ [${pool}] ${text} → ${problems.join(', ')}`);
    }
  }
}
if (bad) process.exit(1);
console.log(`OK — ${QUESTIONS.length} questions classiques + ${ADULT_QUESTIONS.length} questions 18+, sans doublon`);
