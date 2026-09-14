import { describe, it, expect } from 'vitest';
import { chargingStations, type IrveRow } from './bretagne-charging';

const row = (over: Partial<IrveRow> = {}): IrveRow => ({
  nom_station: 'Dinan - Place Duguesclin', nom_operateur: 'EASYCHARGE', adresse_station: 'Place Duguesclin 22100 Dinan',
  code_insee_commune: '22050', coordonneesxy: { lon: 48.452384, lat: -2.044786 }, nbre_pdc: 3,
  puissance_nominale: 22, condition_acces: 'Accès libre', date_maj: '2026-05-13',
  ...over,
});

describe('chargingStations', () => {
  it('reads the inverted coordinates (lon holds latitude, lat holds longitude)', () => {
    const [s] = chargingStations([row()]);
    expect(s.lat).toBeCloseTo(48.4524, 3);
    expect(s.lng).toBeCloseTo(-2.0448, 3);
    expect(s.name).toBe('Dinan - Place Duguesclin');
    expect(s.maxPowerKW).toBe(22);
  });

  it('collapses the per-point-de-charge rows into one station, keeping the strongest power', () => {
    const list = chargingStations([row({ puissance_nominale: 22 }), row({ puissance_nominale: 150 }), row({ puissance_nominale: 50 })]);
    expect(list).toHaveLength(1);
    expect(list[0].maxPowerKW).toBe(150);
  });

  it('normalises a power given in watts to kW', () => {
    expect(chargingStations([row({ puissance_nominale: 22000 })])[0].maxPowerKW).toBe(22);
  });

  it('drops a row whose swapped coordinates fall outside Brittany', () => {
    // Real (unswapped) Paris point: reading it swapped lands far from the sanity box.
    expect(chargingStations([row({ coordonneesxy: { lon: 2.35, lat: 48.85 } })])).toEqual([]);
    expect(chargingStations([row({ coordonneesxy: null })])).toEqual([]);
  });
});
