import { num, str } from './fieldValues';

/**
 * OSIRIS — fuel prices at Breton service stations.
 *
 * The DGCCRF "prix des carburants — flux instantané" feed (Opendatasoft on
 * data.economie.gouv.fr, Licence Ouverte v2.0): a station updates a fuel's
 * timestamp when its manager changes that price, so this moves a few times a
 * day. The route reads it server-side, filtered to the five Breton départements.
 *
 * Coordinates come from `geom` ({lon, lat}, WGS84); the top-level latitude and
 * longitude fields are a non-WGS84 PTV format and are never used.
 */

export type FuelKind = 'gazole' | 'sp95' | 'sp98' | 'e10' | 'e85' | 'gplc';

export interface FuelStation {
  id: string;
  town: string;
  address: string | null;
  cp: string | null;
  dep: string | null;
  lat: number;
  lng: number;
  prices: Record<FuelKind, number | null>;
  updatedAt: string | null;
}

export interface FuelRow {
  id?: unknown;
  ville?: unknown;
  adresse?: unknown;
  cp?: unknown;
  code_departement?: unknown;
  geom?: { lon?: unknown; lat?: unknown } | null;
  gazole_prix?: unknown;
  sp95_prix?: unknown;
  sp98_prix?: unknown;
  e10_prix?: unknown;
  e85_prix?: unknown;
  gplc_prix?: unknown;
  gazole_maj?: unknown;
}

/* A price is only kept when it reads as a plausible pump price in euros: the
   feed occasionally carries a stray 0 or a value in centimes. */
function price(v: unknown): number | null {
  const n = num(v);
  return n !== null && n > 0.3 && n < 5 ? n : null;
}

export function fuelStations(rows: readonly FuelRow[]): FuelStation[] {
  const out: FuelStation[] = [];
  for (const r of rows) {
    const lat = num(r.geom?.lat);
    const lng = num(r.geom?.lon);
    if (lat === null || lng === null) continue;
    out.push({
      id: String(r.id ?? `${lat},${lng}`),
      town: str(r.ville) ?? '',
      address: str(r.adresse),
      cp: str(r.cp),
      dep: str(r.code_departement),
      lat,
      lng,
      prices: {
        gazole: price(r.gazole_prix),
        sp95: price(r.sp95_prix),
        sp98: price(r.sp98_prix),
        e10: price(r.e10_prix),
        e85: price(r.e85_prix),
        gplc: price(r.gplc_prix),
      },
      updatedAt: str(r.gazole_maj),
    });
  }
  return out;
}
