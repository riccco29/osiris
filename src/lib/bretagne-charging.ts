import { num, str } from './fieldValues';

/**
 * OSIRIS — electric-vehicle charging stations in Brittany.
 *
 * The national consolidated IRVE file (ODRE / Opendatasoft, Licence Ouverte
 * v2.0), filtered by INSEE department prefix (22, 29, 35, 56, 44). It is
 * slow-moving infrastructure, so the route caches it for a day.
 *
 * Two shape traps handled here:
 *   - `coordonneesxy` has its labels INVERTED: `.lon` holds the latitude and
 *     `.lat` holds the longitude. Read them swapped.
 *   - There is one row per point de charge, so a station repeats. Deduplicated
 *     by name + position, keeping the strongest power seen for it.
 */

export interface ChargingStation {
  id: string;
  name: string;
  operator: string | null;
  address: string | null;
  lat: number;
  lng: number;
  points: number | null;
  maxPowerKW: number | null;
  access: string | null;
  updatedAt: string | null;
}

export interface IrveRow {
  nom_station?: unknown;
  nom_operateur?: unknown;
  adresse_station?: unknown;
  code_insee_commune?: unknown;
  coordonneesxy?: { lon?: unknown; lat?: unknown } | null;
  nbre_pdc?: unknown;
  puissance_nominale?: unknown;
  condition_acces?: unknown;
  date_maj?: unknown;
}

/* Power is published in kW, but some rows carry watts (22000 for 22 kW). */
function powerKW(v: unknown): number | null {
  const n = num(v);
  if (n === null || n <= 0) return null;
  return n > 2000 ? Math.round(n / 1000) : n;
}

export function chargingStations(rows: readonly IrveRow[]): ChargingStation[] {
  const byKey = new Map<string, ChargingStation>();
  for (const r of rows) {
    // Labels are inverted in this dataset: lon carries latitude, lat carries longitude.
    const lat = num(r.coordonneesxy?.lon);
    const lng = num(r.coordonneesxy?.lat);
    if (lat === null || lng === null) continue;
    // A sanity box around Brittany catches any row where the swap does not hold.
    if (lat < 46 || lat > 49.5 || lng < -6 || lng > 0) continue;

    const name = str(r.nom_station) ?? 'Borne de recharge';
    const key = `${name}|${lat.toFixed(5)},${lng.toFixed(5)}`;
    const power = powerKW(r.puissance_nominale);

    const existing = byKey.get(key);
    if (existing) {
      if (power !== null && (existing.maxPowerKW === null || power > existing.maxPowerKW)) existing.maxPowerKW = power;
      continue;
    }
    byKey.set(key, {
      id: key,
      name,
      operator: str(r.nom_operateur),
      address: str(r.adresse_station),
      lat,
      lng,
      points: num(r.nbre_pdc),
      maxPowerKW: power,
      access: str(r.condition_acces),
      updatedAt: str(r.date_maj),
    });
  }
  return [...byKey.values()];
}
