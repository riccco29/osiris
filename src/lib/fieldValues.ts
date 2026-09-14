/**
 * Reading loosely-typed open-data JSON. Portals disagree on how they write the
 * same value — RTE sends "65" where Hub'Eau sends 65, a missing reading can be
 * null, "" or absent — so every parser in lib/ goes through these rather than
 * trusting a field's type.
 */

/** A finite number from a field carrying it as a number or a numeric string; null otherwise. */
export function num(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

/** A trimmed, non-empty string, or null. */
export function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null;
}

/** A point written { lon, lat }, as Opendatasoft portals do; null unless both are finite. */
export function lonLat(v: unknown): { lat: number; lng: number } | null {
  const point = v as { lon?: unknown; lat?: unknown } | null | undefined;
  const lat = num(point?.lat);
  const lng = num(point?.lon);
  return lat === null || lng === null ? null : { lat, lng };
}
