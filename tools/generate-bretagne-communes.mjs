import { writeFile } from 'node:fs/promises';

/* Writes src/lib/bretagne-communes.generated.ts from the official commune
   register, so the regional press layer can place an article by the commune
   its URL names without a request per article at runtime.

   Source: geo.api.gouv.fr — the État's API over INSEE's Code officiel
   géographique. One request per département, ~200 KB in all.
   Run it again when communes merge (a commune nouvelle takes a new INSEE code
   and its old names stop resolving): node tools/generate-bretagne-communes.mjs */

const DEPARTEMENTS = ['22', '29', '35', '56', '44'];
const API = 'https://geo.api.gouv.fr/departements';

const rows = [];
for (const dep of DEPARTEMENTS) {
  const res = await fetch(`${API}/${dep}/communes?fields=nom,code,codesPostaux,centre&format=json`);
  if (!res.ok) throw new Error(`geo.api.gouv.fr département ${dep}: HTTP ${res.status}`);
  for (const c of await res.json()) {
    const [lng, lat] = c.centre?.coordinates ?? [];
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    rows.push([c.code, c.nom, dep, c.codesPostaux ?? [], Number(lat.toFixed(4)), Number(lng.toFixed(4))]);
  }
}

// A short register would silently leave whole areas unplaceable; refuse to write one.
if (rows.length < 1300) throw new Error(`only ${rows.length} communes returned — refusing to write a partial register`);
rows.sort((a, b) => a[0].localeCompare(b[0]));

const header = `/**
 * OSIRIS — the communes of the five Breton départements (GENERATED).
 *
 * Do not edit by hand: run \`node tools/generate-bretagne-communes.mjs\`.
 * Source: geo.api.gouv.fr (INSEE Code officiel géographique), fetched ${new Date().toISOString().slice(0, 10)}.
 *
 * Row: [INSEE code, name, département, postcodes, lat, lng]. The position is
 * the commune centroid — as precise as an article located by its commune can
 * honestly claim to be.
 */
export type BretagneCommuneRow = readonly [
  insee: string,
  name: string,
  dep: string,
  postcodes: readonly string[],
  lat: number,
  lng: number,
];

export const BRETAGNE_COMMUNES: readonly BretagneCommuneRow[] = [
`;
const body = rows.map(r => `  ${JSON.stringify(r)},`).join('\n');
await writeFile(new URL('../src/lib/bretagne-communes.generated.ts', import.meta.url), `${header}${body}\n];\n`);
console.log(`bretagne-communes: wrote ${rows.length} communes`);
