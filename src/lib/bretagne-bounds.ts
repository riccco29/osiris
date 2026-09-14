/**
 * The Breton peninsula as OSIRIS draws it: the five historic départements —
 * Finistère, Côtes-d'Armor, Morbihan, Ille-et-Vilaine and Loire-Atlantique.
 *
 * It is the same box the CCTV region uses (api/cctv/opencctv.ts), so a
 * camera, a news story and a road event on one stretch of coast turn up
 * together rather than stopping at three slightly different borders.
 */
export const BRETAGNE_BOUNDS = { minLat: 47.0, maxLat: 49.0, minLng: -5.4, maxLng: -0.9 } as const;

export function inBretagne(lat: number, lng: number): boolean {
  return lat > BRETAGNE_BOUNDS.minLat && lat < BRETAGNE_BOUNDS.maxLat
    && lng > BRETAGNE_BOUNDS.minLng && lng < BRETAGNE_BOUNDS.maxLng;
}
