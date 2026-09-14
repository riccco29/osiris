import { describe, it, expect } from 'vitest';
import { fuelStations, type FuelRow } from './bretagne-fuel';

const row = (over: Partial<FuelRow> = {}): FuelRow => ({
  id: 22250001, ville: 'Broons', cp: '22250', adresse: 'Rue du Pilaga', code_departement: '22',
  geom: { lon: -2.25, lat: 48.315 }, gazole_prix: 1.899, sp95_prix: 1.999, gazole_maj: '2026-09-12T19:01:25+00:00',
  ...over,
});

describe('fuelStations', () => {
  it('reads coordinates from geom, not the PTV top-level fields', () => {
    const [s] = fuelStations([row()]);
    expect(s.lat).toBe(48.315);
    expect(s.lng).toBe(-2.25);
    expect(s.town).toBe('Broons');
    expect(s.prices.gazole).toBe(1.899);
    expect(s.prices.sp95).toBe(1.999);
  });

  it('drops a row with no usable geom', () => {
    expect(fuelStations([row({ geom: null })])).toEqual([]);
    expect(fuelStations([row({ geom: { lon: -2.25 } })])).toEqual([]);
  });

  it('keeps a price only when it is a plausible pump price in euros', () => {
    const [s] = fuelStations([row({ gazole_prix: 0, sp95_prix: 189.9, sp98_prix: '1.959' })]);
    expect(s.prices.gazole).toBeNull();   // a stray zero
    expect(s.prices.sp95).toBeNull();     // centimes, out of range
    expect(s.prices.sp98).toBe(1.959);    // numeric string is accepted
  });

  it('leaves absent fuels null', () => {
    const [s] = fuelStations([row({ e85_prix: null, gplc_prix: undefined })]);
    expect(s.prices.e85).toBeNull();
    expect(s.prices.gplc).toBeNull();
  });
});
