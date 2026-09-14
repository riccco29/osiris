import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { BRETAGNE_BOUNDS } from '@/lib/bretagne-bounds';
import { latestReadings, stationsFromRegister, type HubeauStationRow, type RiverObservation } from '@/lib/bretagne-rivers';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/** OSIRIS — Breton river heights, live (see lib/bretagne-rivers). */
const HUBEAU = 'https://hubeau.eaufrance.fr/api/v2/hydrometrie';
const { minLng, minLat, maxLng, maxLat } = BRETAGNE_BOUNDS;
const BBOX = `${minLng},${minLat},${maxLng},${maxLat}`;
const HOUR = 60 * 60 * 1000;

/* Stations open and close over months, so the register is kept a day. */
const register = cachedJson<{ data?: HubeauStationRow[] }>(
  'bzh-rivers:register',
  `${HUBEAU}/referentiel/stations?bbox=${BBOX}&en_service=true&size=1000&format=json`,
  24 * HOUR,
);

/* Two hours of heights: enough for a reading an hour before the latest at every
   station, which is what the trend is measured against. About 2,500 rows,
   well inside one page. */
const heights = cachedJson<{ data?: RiverObservation[] }>(
  'bzh-rivers:heights',
  () => `${HUBEAU}/observations_tr?bbox=${BBOX}&grandeur_hydro=H&size=20000&fields=code_station,date_obs,resultat_obs`
    + `&date_debut_obs=${new Date(Date.now() - 2 * HOUR).toISOString().slice(0, 19)}Z`,
  10 * 60 * 1000,
);

export async function GET() {
  const [stationDoc, heightDoc] = await Promise.all([register(), heights()]);
  if (!stationDoc?.data || !heightDoc?.data) {
    return NextResponse.json({ stations: [], error: "Hub'Eau unavailable" }, { status: 502 });
  }

  const stations = latestReadings(stationsFromRegister(stationDoc.data), heightDoc.data);
  return NextResponse.json({
    stations,
    total: stations.length,
    rising: stations.filter(s => s.trend === 'rising').length,
    source: "Hub'Eau — hydrométrie temps réel",
    timestamp: new Date().toISOString(),
  });
}
