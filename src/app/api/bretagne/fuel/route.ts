import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { fuelStations, type FuelRow } from '@/lib/bretagne-fuel';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** OSIRIS — Breton fuel prices, near-live (see lib/bretagne-fuel). */
const BASE = 'https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/exports/json';
const WHERE = "code_departement in ('22','29','35','56','44')";
const SELECT = 'id,ville,cp,adresse,code_departement,geom,gazole_prix,sp95_prix,sp98_prix,e10_prix,e85_prix,gplc_prix,gazole_maj';

/* exports/json returns every matching row in one call, past the 100-row cap of
   the records endpoint — about 720 Breton stations, ~50 KB. */
const stations = cachedJson<FuelRow[]>(
  'bzh-fuel',
  `${BASE}?where=${encodeURIComponent(WHERE)}&select=${encodeURIComponent(SELECT)}`,
  10 * 60 * 1000,
  40000,
);

export async function GET() {
  const rows = await stations();
  if (!rows) {
    return NextResponse.json({ stations: [], error: 'Prix des carburants indisponible' }, { status: 502 });
  }
  const list = fuelStations(rows);
  return NextResponse.json({
    stations: list,
    total: list.length,
    source: 'DGCCRF — prix des carburants (flux instantané)',
    timestamp: new Date().toISOString(),
  });
}
