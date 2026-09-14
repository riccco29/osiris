import { num } from './fieldValues';
import { titleCaseFr } from './titleCaseFr';
import type { Trend } from './bretagne-rivers';

/**
 * OSIRIS — sea level at the Breton tide gauges, minute by minute.
 *
 * Source: the Shom's REFMAR tide-gauge network (services.data.shom.fr),
 * published under the Etalab open licence. Heights are metres above each
 * gauge's zero. Most Breton gauges read from zéro hydrographique — the chart
 * datum — so their figures line up with a tide table. Several gauges added for
 * Vigicrues declare an instrumental zero of unknown height instead: their
 * figures compare with nothing but themselves, so they are left out rather
 * than shown next to real chart-datum levels they would contradict.
 */

export interface ShomGaugeRow {
  shom_id?: string;
  name?: string;
  latitude?: number;
  longitude?: number;
  state?: string;
}

export interface ShomObservation {
  value?: number;
  timestamp?: string;
}

export interface TideGauge {
  id: string;
  name: string;
  lat: number;
  lng: number;
}

export interface GaugeDatum {
  /** True when heights are read from zéro hydrographique. */
  chartDatum: boolean;
  meanLevel: number | null;
  /** Lowest astronomical low water (PBMA), m. */
  lowest: number | null;
  /** Highest astronomical high water (PHMA), m. */
  highest: number | null;
}

export interface TideReading extends TideGauge {
  levelM: number;
  observedAt: string;
  /** Rising, falling, or steady at slack water. */
  trend: Trend | null;
  meanLevel: number | null;
  lowest: number | null;
  highest: number | null;
}

/** A gauge that has not reported for this long is showing an old tide, not the current one. */
const STALE_MS = 90 * 60 * 1000;
const TREND_WINDOW_MS = 15 * 60 * 1000;
/** Less than this in a quarter of an hour is slack water. */
const SLACK_M = 0.03;

/** "PORT_LAUNAY_VIGICRUES" → "Port Launay", "MONTOIR-DE-BRETAGNE" → "Montoir-de-Bretagne". */
export function gaugeName(raw: string): string {
  return titleCaseFr(raw.replace(/_(VIGICRUES|GPMNSN)$/i, '').replace(/_/g, ' '));
}

/** Reporting gauges inside the area. "OLD" gauges have stopped, "KO" ones are down, "HIDDEN" is withheld by the Shom. */
export function tideGaugesIn(rows: readonly ShomGaugeRow[], keep: (lat: number, lng: number) => boolean): TideGauge[] {
  const gauges: TideGauge[] = [];
  for (const r of rows) {
    const lat = num(r.latitude);
    const lng = num(r.longitude);
    if (r.state !== 'OK' || !r.shom_id || !r.name || lat === null || lng === null || !keep(lat, lng)) continue;
    gauges.push({ id: String(r.shom_id), name: gaugeName(r.name), lat, lng });
  }
  return gauges;
}

export function parseGaugeDatum(doc: unknown): GaugeDatum {
  const d = (doc ?? {}) as { verticalRef?: { zero_hydro?: unknown }; niveau_moyen?: unknown; npbma?: unknown; nphma?: unknown };
  return {
    chartDatum: d.verticalRef?.zero_hydro === 'zero_hydrographique',
    meanLevel: num(d.niveau_moyen),
    lowest: num(d.npbma),
    highest: num(d.nphma),
  };
}

/** "2026/09/12 19:56:00". The gauges' metadata gives fuseau_horaire 0, and the latest stamp tracks UTC. */
export function parseShomTime(s: string): number {
  const m = s.match(/^(\d{4})\/(\d{2})\/(\d{2}) (\d{2}):(\d{2}):(\d{2})$/);
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : NaN;
}

export function tideReading(
  gauge: TideGauge,
  datum: GaugeDatum,
  observations: readonly ShomObservation[],
  now: number = Date.now(),
): TideReading | null {
  if (!datum.chartDatum) return null;

  const series = observations
    .map(o => ({ t: parseShomTime(String(o.timestamp ?? '')), v: num(o.value) }))
    .filter((p): p is { t: number; v: number } => Number.isFinite(p.t) && p.v !== null)
    .sort((a, b) => a.t - b.t);
  const last = series[series.length - 1];
  if (!last || now - last.t > STALE_MS) return null;

  // The latest reading at least a quarter of an hour older than the last one.
  let earlier: { t: number; v: number } | undefined;
  for (let i = series.length - 1; i >= 0; i--) {
    if (last.t - series[i].t >= TREND_WINDOW_MS) { earlier = series[i]; break; }
  }
  const delta = earlier ? last.v - earlier.v : null;

  return {
    ...gauge,
    levelM: Math.round(last.v * 100) / 100,
    observedAt: new Date(last.t).toISOString(),
    trend: delta === null ? null : delta > SLACK_M ? 'rising' : delta < -SLACK_M ? 'falling' : 'steady',
    meanLevel: datum.meanLevel,
    lowest: datum.lowest,
    highest: datum.highest,
  };
}
