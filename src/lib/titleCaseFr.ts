/* Words French place names keep in lower case unless they open the name:
   "Montoir-de-Bretagne", but "Le Conquet". */
const PARTICLES = new Set(['de', 'du', 'des', 'la', 'le', 'les', 'en', 'sur', 'sous', 'et', 'au', 'aux', 'l', 'd']);

/**
 * "SAINT-MALO" → "Saint-Malo", "L'HERMITAGE" → "L'Hermitage". For the feeds
 * that shout their names in capitals (Shom gauges, Bicloo stations).
 */
export function titleCaseFr(s: string): string {
  let first = true;
  return s.toLowerCase().replace(/[a-zà-öø-ÿœæ0-9]+/g, word => {
    const keepLower = !first && PARTICLES.has(word);
    first = false;
    return keepLower ? word : word[0].toUpperCase() + word.slice(1);
  });
}
