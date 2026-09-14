import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { chargingStations, type IrveRow } from '@/lib/bretagne-charging';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** OSIRIS — Breton EV charging stations (see lib/bretagne-charging). */
const BASE = 'https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/bornes-irve/exports/json';
const WHERE = "startswith(code_insee_commune,'22') or startswith(code_insee_commune,'29') or startswith(code_insee_commune,'35') or startswith(code_insee_commune,'56') or startswith(code_insee_commune,'44')";
const SELECT = 'nom_station,nom_operateur,adresse_station,code_insee_commune,coordonneesxy,nbre_pdc,puissance_nominale,condition_acces,date_maj';

/* One export call (~470 KB, ~11k points de charge → ~2.9k stations after dedup),
   cached a day: this is slow-moving infrastructure, not live prices. */
const stations = cachedJson<IrveRow[]>(
  'bzh-charging',
  `${BASE}?where=${encodeURIComponent(WHERE)}&select=${encodeURIComponent(SELECT)}`,
  24 * 60 * 60 * 1000,
  60000,
);

export async function GET() {
  const rows = await stations();
  if (!rows) {
    return NextResponse.json({ stations: [], error: 'Bornes de recharge indisponibles' }, { status: 502 });
  }
  const list = chargingStations(rows);
  return NextResponse.json({
    stations: list,
    total: list.length,
    source: 'IRVE — fichier consolidé (ODRE)',
    timestamp: new Date().toISOString(),
  });
}
