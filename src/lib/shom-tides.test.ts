import { describe, expect, it } from 'vitest';
import { gaugeName, parseGaugeDatum, parseShomTime, tideGaugesIn, tideReading, type ShomObservation } from './shom-tides';
import { titleCaseFr } from './titleCaseFr';
import { inBretagne } from './bretagne-bounds';

describe('titleCaseFr', () => {
  it('capitalises the words of a name but not the particles inside it', () => {
    expect(titleCaseFr('MONTOIR-DE-BRETAGNE')).toBe('Montoir-de-Bretagne');
    expect(titleCaseFr('LE CONQUET')).toBe('Le Conquet');
    expect(titleCaseFr("L'HERMITAGE")).toBe("L'Hermitage");
    expect(titleCaseFr('SAINT-MALO')).toBe('Saint-Malo');
  });
});

describe('gaugeName', () => {
  it('drops network suffixes and underscores', () => {
    expect(gaugeName('PORT_LAUNAY_VIGICRUES')).toBe('Port Launay');
    expect(gaugeName('LE_CONQUET')).toBe('Le Conquet');
    expect(gaugeName('SAINT-NAZAIRE_GPMNSN')).toBe('Saint-Nazaire');
  });
});

describe('tideGaugesIn', () => {
  it('keeps the reporting gauges on the peninsula', () => {
    // States and positions as the Shom's gauge list gives them.
    const rows = [
      { shom_id: '3', name: 'BREST', latitude: 48.38, longitude: -4.49, state: 'OK' },
      { shom_id: '396', name: 'DONGES', latitude: 47.31, longitude: -2.07, state: 'OLD' },
      { shom_id: '99', name: 'LE_CROISIC', latitude: 47.29, longitude: -2.51, state: 'KO' },
      { shom_id: '6366', name: 'VIGIE_HAROPA_LH', latitude: 49.48, longitude: 0.1, state: 'OK' },
    ];
    expect(tideGaugesIn(rows, inBretagne)).toEqual([{ id: '3', name: 'Brest', lat: 48.38, lng: -4.49 }]);
  });
});

describe('parseGaugeDatum', () => {
  it('recognises chart datum and reads the astronomical range', () => {
    expect(parseGaugeDatum({
      verticalRef: { nom_ref: 'IGN69', zero_hydro: 'zero_hydrographique', zh_ref: '-3.635' },
      niveau_moyen: '4.14', npbma: '0.25', nphma: '7.93',
    })).toEqual({ chartDatum: true, meanLevel: 4.14, lowest: 0.25, highest: 7.93 });
  });

  it('refuses an instrumental zero of unknown height, and missing metadata', () => {
    expect(parseGaugeDatum({ verticalRef: { zero_hydro: 'zero_instrumental_inconnu' } }).chartDatum).toBe(false);
    expect(parseGaugeDatum(undefined).chartDatum).toBe(false);
  });
});

describe('parseShomTime', () => {
  it('reads the Shom stamp as UTC', () => {
    expect(new Date(parseShomTime('2026/09/12 19:56:00')).toISOString()).toBe('2026-09-12T19:56:00.000Z');
    expect(parseShomTime('12/09/2026')).toBeNaN();
  });
});

describe('tideReading', () => {
  const BREST = { id: '3', name: 'Brest', lat: 48.38, lng: -4.49 };
  const DATUM = { chartDatum: true, meanLevel: 4.14, lowest: 0.25, highest: 7.93 };
  const NOW = Date.parse('2026-09-12T20:00:00Z');
  const series = (values: [string, number][]): ShomObservation[] =>
    values.map(([time, value]) => ({ timestamp: `2026/09/12 ${time}:00`, value }));

  it('reads the level to the centimetre, and a rising tide', () => {
    const reading = tideReading(BREST, DATUM, series([['19:40', 4.10], ['19:50', 4.15], ['19:56', 4.2193]]), NOW);
    expect(reading).toMatchObject({ levelM: 4.22, observedAt: '2026-09-12T19:56:00.000Z', trend: 'rising', highest: 7.93 });
  });

  it('calls slack water steady', () => {
    expect(tideReading(BREST, DATUM, series([['19:40', 6.78], ['19:56', 6.79]]), NOW)?.trend).toBe('steady');
  });

  it('needs a quarter of an hour of readings for a trend', () => {
    expect(tideReading(BREST, DATUM, series([['19:50', 4.1], ['19:56', 4.2]]), NOW)?.trend).toBeNull();
  });

  it('gives nothing for a silent gauge or one not reading from chart datum', () => {
    expect(tideReading(BREST, DATUM, series([['17:00', 3]]), NOW)).toBeNull();
    expect(tideReading(BREST, { ...DATUM, chartDatum: false }, series([['19:56', 3]]), NOW)).toBeNull();
  });
});
