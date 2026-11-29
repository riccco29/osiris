// Garde-fou : l'application Android TV embarque Node.js SANS ICU. Les expressions régulières Unicode
// (\p{L}, \p{N}…) y sont une erreur de syntaxe qui empêche tout le serveur de démarrer.
// Ce test refuse donc leur usage dans le code du serveur.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'server');
const bad = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) {
      readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
        if (/\\[pP]\{/.test(line) && !line.trim().startsWith('//') && !line.trim().startsWith('/**')) bad.push(`${p}:${i + 1}`);
      });
    }
  }
})(root);
if (bad.length) {
  console.error('Regex Unicode (\\p{…}) interdites côté serveur (pas d’ICU sur Android) :\n' + bad.join('\n'));
  process.exit(1);
}
console.log('OK — aucune regex Unicode \\p{…} dans le serveur');
