import { num, str } from './fieldValues';

/**
 * OSIRIS — Breton rivers in real time: the water height at every hydrometric
 * station Hub'Eau publishes for the five départements.
 *
 * Source: Hub'Eau "hydrométrie" (hubeau.eaufrance.fr) — the observations the
 * State's hydrometric services bank every 5 to 60 minutes. Heights arrive in
 * millimetres, per the API's own documentation.
 *
 * A height alone says little — every river has its own normal level — so each
 * reading also carries how fast it has moved over the last hour, which is what
 * a flood looks like before any bulletin names it.
 */

export const BRETAGNE_DEPARTEMENTS: readonly string[] = ['22', '29', '35', '56', '44'];

export type Trend = 'rising' | 'falling' | 'steady';

export interface HubeauStationRow {
  code_station?: string;
  libelle_station?: string;
  code_departement?: string;
  longitude_station?: number;
  latitude_station?: number;
  en_service?: boolean;
}

export interface RiverObservation {
  code_station: string;
  date_obs: string;
  resultat_obs: number;
}

export interface RiverStation {
  code: string;
  name: string;
  dep: string;
  lat: number;
  lng: number;
}

export interface RiverReading extends RiverStation {
  heightM: number;
  observedAt: string;
  /** Centimetres per hour over about the last hour; null without a reading far enough back. */
  changeCmPerHour: number | null;
  trend: Trend | null;
}

const HOUR = 60 * 60 * 1000;
/** A station silent for longer than this has stopped reporting, whatever its last figure said. */
const STALE_MS = 3 * HOUR;
/** The reading a trend is measured against must be at least this much older than the latest. */
const MIN_TREND_SPAN_MS = 45 * 60 * 1000;
/** Below this a change is sensor noise, not the river moving. */
const STEADY_CM_PER_HOUR = 2;

const round = (n: number, digits: number) => Math.round(n * 10 ** digits) / 10 ** digits;

export function stationsFromRegister(rows: readonly HubeauStationRow[]): RiverStation[] {
  const stations: RiverStation[] = [];
  for (const r of rows) {
    const code = str(r.code_station);
    const dep = str(r.code_departement);
    const lat = num(r.latitude_station);
    const lng = num(r.longitude_station);
    // The query box is wider than the peninsula; the register's own département code decides.
    if (!code || !dep || !BRETAGNE_DEPARTEMENTS.includes(dep) || r.en_service === false || lat === null || lng === null) continue;
    // "[2]" numbers a second station on one site; it means nothing on a map.
    stations.push({ code, name: (str(r.libelle_station) ?? code).replace(/\s*\[\d+\]$/, ''), dep, lat, lng });
  }
  return stations;
}

export function latestReadings(
  stations: readonly RiverStation[],
  observations: readonly RiverObservation[],
  now: number = Date.now(),
): RiverReading[] {
  const series = new Map<string, { t: number; mm: number }[]>();
  for (const o of observations) {
    const t = Date.parse(o.date_obs);
    const mm = num(o.resultat_obs);
    if (!Number.isFinite(t) || mm === null) continue;
    const list = series.get(o.code_station);
    if (list) list.push({ t, mm });
    else series.set(o.code_station, [{ t, mm }]);
  }

  const readings: RiverReading[] = [];
  for (const station of stations) {
    const points = series.get(station.code);
    if (!points?.length) continue;
    points.sort((a, b) => a.t - b.t);
    const last = points[points.length - 1];
    if (now - last.t > STALE_MS) continue;

    // Of the readings at least 45 minutes older than the latest, the one closest to an hour before it.
    const target = last.t - HOUR;
    let reference: { t: number; mm: number } | null = null;
    for (const p of points) {
      if (last.t - p.t < MIN_TREND_SPAN_MS) break;
      if (!reference || Math.abs(p.t - target) < Math.abs(reference.t - target)) reference = p;
    }
    const change = reference ? (last.mm - reference.mm) / 10 / ((last.t - reference.t) / HOUR) : null;

    readings.push({
      ...station,
      heightM: round(last.mm / 1000, 3),
      observedAt: new Date(last.t).toISOString(),
      changeCmPerHour: change === null ? null : round(change, 1),
      trend: change === null ? null : change > STEADY_CM_PER_HOUR ? 'rising' : change < -STEADY_CM_PER_HOUR ? 'falling' : 'steady',
    });
  }
  return readings;
}
