import { num, str } from './fieldValues';

/**
 * OSIRIS — fixed speed cameras in Brittany.
 *
 * The data.gouv "radars automatiques" dataset (Licence Ouverte v2.0), read
 * through the data.gouv Tabular API filtered to departments 22, 29, 35, 44, 56.
 * Coordinates are WGS84 decimal degrees. The file itself has not changed since
 * 2018, so it is slow-moving reference data — the route caches it for a day.
 *
 * A handful of source rows carry a sign-flipped positive longitude that would
 * plot far outside Brittany; since every real Breton radar is west of the prime
 * meridian, any lng ≥ 0 is dropped.
 */

export interface Radar {
  id: string;
  lat: number;
  lng: number;
  type: string | null;
  road: string | null;
  place: string | null;
  direction: string | null;
  speedCar: number | null;
  speedTruck: number | null;
  installed: string | null;
}

export interface RadarRow {
  id?: unknown;
  latitude?: unknown;
  longitude?: unknown;
  type?: unknown;
  route?: unknown;
  emplacement?: unknown;
  direction?: unknown;
  date_installation?: unknown;
  vitesse_vehicules_legers_kmh?: unknown;
  vitesse_poids_lourds_kmh?: unknown;
}

export function radars(rows: readonly RadarRow[]): Radar[] {
  const out: Radar[] = [];
  for (const r of rows) {
    const lat = num(r.latitude);
    const lng = num(r.longitude);
    if (lat === null || lng === null) continue;
    if (lng >= 0) continue; // sign-flipped source errors, never a real Breton radar
    out.push({
      id: String(r.id ?? `${lat},${lng}`),
      lat,
      lng,
      type: str(r.type),
      road: str(r.route),
      place: str(r.emplacement),
      direction: str(r.direction),
      speedCar: num(r.vitesse_vehicules_legers_kmh),
      speedTruck: num(r.vitesse_poids_lourds_kmh),
      installed: str(r.date_installation),
    });
  }
  return out;
}
