import { num, str } from './fieldValues';

/**
 * OSIRIS — road traffic across Rennes Métropole, live.
 *
 * Source: Rennes Métropole "État du trafic en temps réel"
 * (data.rennesmetropole.fr, ODbL) — ~2,900 road sections measured from vehicle
 * probes, all stamped with one measurement time and refreshed about every
 * minute.
 *
 * Only sections running heavy or congested are kept. Free-flowing and
 * unmeasured sections are two thirds of the network: drawn too, they would bury
 * the jams they surround, and cost most of the 2.4 MB the full export weighs.
 */

export type TrafficStatus = 'heavy' | 'congested';

export interface TrafficSegment {
  status: TrafficStatus;
  speedKmh: number | null;
  limitKmh: number | null;
  /** "Route départementale 34", "Rocade Ouest"… when the network names it. */
  road: string | null;
  line: [number, number][];
}

const round5 = (n: number) => Math.round(n * 1e5) / 1e5;

export function busySegments(doc: unknown): { segments: TrafficSegment[]; network: number; measuredAt: string | null } {
  const root = (doc ?? {}) as { features?: unknown };
  const features = Array.isArray(root.features) ? root.features : [];
  const segments: TrafficSegment[] = [];
  let measuredAt: string | null = null;

  for (const raw of features) {
    const f = raw as { properties?: Record<string, unknown>; geometry?: { type?: string; coordinates?: unknown } };
    const p = f.properties ?? {};
    const stamp = str(p.datetime);
    if (stamp && (measuredAt === null || stamp > measuredAt)) measuredAt = stamp;

    const status = p.trafficstatus;
    if (status !== 'heavy' && status !== 'congested') continue;
    if (f.geometry?.type !== 'LineString' || !Array.isArray(f.geometry.coordinates)) continue;

    const line = f.geometry.coordinates
      .filter((c): c is [number, number] => Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number')
      .map(([lng, lat]): [number, number] => [round5(lng), round5(lat)]);
    if (line.length < 2) continue;

    segments.push({ status, speedKmh: num(p.averagevehiclespeed), limitKmh: num(p.vitesse_maxi), road: str(p.denomination), line });
  }

  return { segments, network: features.length, measuredAt };
}
