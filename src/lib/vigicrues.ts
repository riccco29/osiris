/**
 * OSIRIS — flood vigilance on Breton rivers (Vigicrues).
 *
 * Source: vigicrues.gouv.fr InfoVigiCru.geojson, published under the Etalab
 * open licence — every river section the State's flood-forecasting services
 * watch, with the vigilance colour of the latest bulletin. Bulletins come twice
 * a day, and more often while a flood is under way.
 *
 * The level is kept exactly as Vigicrues grades it; the labels are its own
 * four colours, shortened.
 */

export type VigilanceLevel = 1 | 2 | 3 | 4;

export const VIGILANCE: Record<VigilanceLevel, { label: string; color: string }> = {
  1: { label: 'Vert — pas de vigilance particulière', color: '#43A047' },
  2: { label: 'Jaune — débordements localisés possibles', color: '#FFD600' },
  3: { label: 'Orange — débordements importants possibles', color: '#FF6D00' },
  4: { label: 'Rouge — crue majeure', color: '#D50000' },
};

export interface FloodSection {
  id: string;
  name: string;
  level: VigilanceLevel;
  lines: [number, number][][];
}

interface RawFeature {
  id?: unknown;
  properties?: Record<string, unknown>;
  geometry?: { type?: string; coordinates?: unknown };
}

/* Five decimals is about a metre — far finer than a river drawn at regional
   zoom, and it takes a third off the payload. */
const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

const isPosition = (p: unknown): p is [number, number] =>
  Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number';

function toLine(coords: unknown): [number, number][] {
  return Array.isArray(coords) ? coords.filter(isPosition).map(([lng, lat]) => [round5(lng), round5(lat)]) : [];
}

function toLines(geometry: RawFeature['geometry']): [number, number][][] {
  if (geometry?.type === 'LineString') return [toLine(geometry.coordinates)].filter(l => l.length > 1);
  if (geometry?.type === 'MultiLineString' && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates.map(toLine).filter(l => l.length > 1);
  }
  return [];
}

/** The sections with at least one point where `keep(lat, lng)` holds, and the bulletin's time. */
export function floodSectionsWhere(
  doc: unknown,
  keep: (lat: number, lng: number) => boolean,
): { sections: FloodSection[]; publishedAt: string | null } {
  const root = (doc ?? {}) as { features?: unknown; DtHrInfoVigiCru?: unknown };
  const sections: FloodSection[] = [];

  for (const raw of Array.isArray(root.features) ? (root.features as RawFeature[]) : []) {
    const level = Number(raw.properties?.NivInfViCr);
    if (!Number.isInteger(level) || level < 1 || level > 4) continue;
    const lines = toLines(raw.geometry);
    if (!lines.some(line => line.some(([lng, lat]) => keep(lat, lng)))) continue;
    sections.push({
      id: String(raw.id ?? raw.properties?.CdEntCru ?? sections.length),
      name: typeof raw.properties?.lbentcru === 'string' ? raw.properties.lbentcru : 'Tronçon',
      level: level as VigilanceLevel,
      lines,
    });
  }

  return { sections, publishedAt: typeof root.DtHrInfoVigiCru === 'string' ? root.DtHrInfoVigiCru : null };
}
