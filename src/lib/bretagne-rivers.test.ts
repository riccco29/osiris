import { describe, expect, it } from 'vitest';
import { latestReadings, stationsFromRegister, type HubeauStationRow, type RiverObservation } from './bretagne-rivers';

/* Field names and shapes as Hub'Eau returns them; codes and figures made up. */
const REGISTER: HubeauStationRow[] = [
  { code_station: 'J7010610', libelle_station: 'La Vilaine à Rennes [2]', code_departement: '35', longitude_station: -1.68, latitude_station: 48.11, en_service: true },
  { code_station: 'J3811810', libelle_station: "L'Aulne à Châteaulin", code_departement: '29', longitude_station: -4.09, latitude_station: 48.19, en_service: true },
  { code_station: 'J1000000', libelle_station: 'Le Gouët à Saint-Brieuc', code_departement: '22', longitude_station: -2.76, latitude_station: 48.51, en_service: true },
  { code_station: 'J2000000', libelle_station: 'Le Blavet à Pontivy', code_departement: '56', longitude_station: -2.96, latitude_station: 48.07, en_service: true },
  // Inside the query box but in Calvados — Hub'Eau really does return stations like this one.
  { code_station: 'I501305001', libelle_station: 'La Dathée à Saint-Germain-de-Tallevende', code_departement: '14', longitude_station: -0.94, latitude_station: 48.81, en_service: true },
  { code_station: 'J9999999', libelle_station: 'Station fermée', code_departement: '35', longitude_station: -1.5, latitude_station: 48.0, en_service: false },
];

const NOW = Date.parse('2026-09-12T20:00:00Z');
const obs = (code: string, time: string, mm: number): RiverObservation => ({ code_station: code, date_obs: `2026-09-12T${time}:00Z`, resultat_obs: mm });

const OBSERVATIONS: RiverObservation[] = [
  obs('J7010610', '18:50', 1000), obs('J7010610', '19:00', 1010), obs('J7010610', '19:45', 1060), obs('J7010610', '19:55', 1080),
  obs('J3811810', '19:00', 2000), obs('J3811810', '19:55', 1995),
  obs('J1000000', '16:00', 500),
  obs('J2000000', '19:50', 700), obs('J2000000', '19:55', 705),
  obs('I501305001', '19:55', 300),
];

describe('stationsFromRegister', () => {
  const stations = stationsFromRegister(REGISTER);

  it('keeps stations in service in the five départements', () => {
    expect(stations.map(s => s.code)).toEqual(['J7010610', 'J3811810', 'J1000000', 'J2000000']);
  });

  it('drops the site number from a station label', () => {
    expect(stations[0].name).toBe('La Vilaine à Rennes');
  });
});

describe('latestReadings', () => {
  const readings = latestReadings(stationsFromRegister(REGISTER), OBSERVATIONS, NOW);
  const byCode = (code: string) => readings.find(r => r.code === code);

  it('converts millimetres to metres and keeps the latest time', () => {
    expect(byCode('J7010610')).toMatchObject({ heightM: 1.08, observedAt: '2026-09-12T19:55:00.000Z' });
  });

  it('measures the change over about an hour and calls a clear rise rising', () => {
    // 1000 → 1080 mm over 65 minutes: 7.4 cm an hour.
    expect(byCode('J7010610')).toMatchObject({ changeCmPerHour: 7.4, trend: 'rising' });
  });

  it('treats a change within sensor noise as steady', () => {
    expect(byCode('J3811810')?.trend).toBe('steady');
  });

  it('gives no trend without a reading at least 45 minutes older', () => {
    expect(byCode('J2000000')).toMatchObject({ changeCmPerHour: null, trend: null });
  });

  it('leaves out a station that has stopped reporting, and one outside the five départements', () => {
    expect(byCode('J1000000')).toBeUndefined();
    expect(byCode('I501305001')).toBeUndefined();
  });
});
