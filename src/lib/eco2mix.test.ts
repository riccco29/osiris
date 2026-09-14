import { describe, expect, it } from 'vitest';
import { latestPowerMix } from './eco2mix';

/* The 20:45 row is RTE's own, as published for Brittany on 2026-09-12; the
   others are the kinds of row the feed also carries. */
const AHEAD = { libelle_region: 'Bretagne', date_heure: '2026-09-12T21:45:00+00:00', consommation: null, thermique: null, ech_physiques: null };
const LATEST = {
  libelle_region: 'Bretagne', date_heure: '2026-09-12T18:45:00+00:00',
  consommation: 1783, thermique: 431, nucleaire: 0, eolien: 93, solaire: 0, hydraulique: 27, pompage: '0',
  bioenergies: 45, ech_physiques: 1122, stockage_batterie: '0', destockage_batterie: '65',
};
const EARLIER = { ...LATEST, date_heure: '2026-09-12T18:30:00+00:00', consommation: 1800 };

describe('latestPowerMix', () => {
  const mix = latestPowerMix([AHEAD, EARLIER, LATEST]);

  it('skips the quarter hours published ahead with no figures and takes the latest real one', () => {
    expect(mix).toMatchObject({ at: '2026-09-12T18:45:00.000Z', consumptionMW: 1783 });
  });

  it('reads figures sent as strings', () => {
    expect(mix?.generationMW.batteryDischarge).toBe(65);
  });

  it("balances on RTE's own figures: generation, battery discharge and net imports make up consumption", () => {
    const generation = Object.values(mix!.generationMW).reduce((sum, mw) => sum + mw, 0);
    expect(generation + (mix!.netImportMW ?? 0)).toBe(mix!.consumptionMW);
  });

  it('expresses net imports as a share of consumption', () => {
    expect(mix?.importShare).toBeCloseTo(1122 / 1783, 6);
  });

  it('gives nothing when no row carries a consumption figure', () => {
    expect(latestPowerMix([AHEAD])).toBeNull();
  });
});
