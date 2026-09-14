import { describe, it, expect } from 'vitest';
import { radars, type RadarRow } from './bretagne-radars';

const row = (over: Partial<RadarRow> = {}): RadarRow => ({
  id: 13666, latitude: 47.755658, longitude: -3.239926, type: 'Radar fixe', route: 'RD194',
  emplacement: 'KERVIGNAC', direction: 'Lanester vers Merlevenez', date_installation: '2012-01-10',
  vitesse_vehicules_legers_kmh: 80, vitesse_poids_lourds_kmh: null,
  ...over,
});

describe('radars', () => {
  it('parses a Breton radar with its speed and location', () => {
    const [r] = radars([row()]);
    expect(r.lat).toBeCloseTo(47.7557, 3);
    expect(r.lng).toBeCloseTo(-3.2399, 3);
    expect(r.road).toBe('RD194');
    expect(r.speedCar).toBe(80);
    expect(r.type).toBe('Radar fixe');
  });

  it('drops the sign-flipped rows that plot east of Brittany', () => {
    // Two source rows carry a positive longitude; no real Breton radar is east of 0.
    expect(radars([row({ longitude: 1.46338 })])).toEqual([]);
  });

  it('drops a row with no coordinates', () => {
    expect(radars([row({ latitude: null })])).toEqual([]);
    expect(radars([row({ longitude: undefined })])).toEqual([]);
  });
});
