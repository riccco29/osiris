import { num } from './fieldValues';

/**
 * OSIRIS — Brittany's electricity, live (RTE éCO2mix régional temps réel).
 *
 * Source: ODRÉ (odre.opendatasoft.com), dataset eco2mix-regional-tr, Etalab
 * open licence, one row per quarter hour. Brittany generates a fraction of what
 * it consumes and imports the rest over the grid; `ech_physiques` is that net
 * flow in MW, positive when the region imports. The balance holds on RTE's own
 * figures — consumption equals local generation, battery discharge and net
 * imports — which is how the sign convention was checked.
 *
 * The feed lists the day's future quarter hours with every value null, so the
 * latest slot is the latest one carrying a consumption figure.
 */

export interface PowerMix {
  at: string;
  consumptionMW: number;
  generationMW: {
    thermal: number;
    nuclear: number;
    wind: number;
    solar: number;
    hydro: number;
    bioenergy: number;
    batteryDischarge: number;
  };
  netImportMW: number | null;
  /** Net imports as a share of consumption; negative when the region exports. */
  importShare: number | null;
}

export function latestPowerMix(records: readonly Record<string, unknown>[]): PowerMix | null {
  const latest = records
    .filter(r => num(r.consommation) !== null && typeof r.date_heure === 'string')
    .sort((a, b) => String(b.date_heure).localeCompare(String(a.date_heure)))[0];
  if (!latest) return null;

  const consumptionMW = num(latest.consommation) as number;
  const netImportMW = num(latest.ech_physiques);
  return {
    at: new Date(String(latest.date_heure)).toISOString(),
    consumptionMW,
    generationMW: {
      thermal: num(latest.thermique) ?? 0,
      nuclear: num(latest.nucleaire) ?? 0,
      wind: num(latest.eolien) ?? 0,
      solar: num(latest.solaire) ?? 0,
      hydro: num(latest.hydraulique) ?? 0,
      bioenergy: num(latest.bioenergies) ?? 0,
      batteryDischarge: num(latest.destockage_batterie) ?? 0,
    },
    netImportMW,
    importShare: netImportMW === null || consumptionMW <= 0 ? null : netImportMW / consumptionMW,
  };
}
