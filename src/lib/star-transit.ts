import { lonLat, num, str } from './fieldValues';

/**
 * OSIRIS — Rennes STAR buses in service, live.
 *
 * Source: STAR "Position des bus en temps réel" (data.explore.star.fr, ODbL).
 * The feed lists the whole fleet; most of it, at any hour, is parked
 * ("Hors-service") or running empty to a depot ("Haut-le-pied"). Only buses
 * "En ligne" — carrying passengers on a route — are kept.
 */

export interface BusPosition {
  id: string;
  line: string | null;
  destination: string | null;
  /** STAR's gap from the timetable, in seconds, as published. */
  scheduleGapSeconds: number | null;
  lat: number;
  lng: number;
}

export function busesInService(rows: readonly Record<string, unknown>[]): BusPosition[] {
  const buses: BusPosition[] = [];
  for (const r of rows) {
    // The records API returns `etat` as a list, the export as a string; accept either.
    const states = Array.isArray(r.etat) ? r.etat : [r.etat];
    if (!states.includes('En ligne')) continue;
    const at = lonLat(r.coordonnees);
    const id = str(r.idbus) ?? (num(r.numerobus) === null ? null : String(r.numerobus));
    if (!at || !id) continue;
    buses.push({
      id,
      line: str(r.nomcourtligne),
      destination: str(r.destination),
      scheduleGapSeconds: num(r.ecartsecondes),
      lat: at.lat,
      lng: at.lng,
    });
  }
  return buses;
}
