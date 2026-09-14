import { describe, expect, it } from 'vitest';
import { busesInService } from './star-transit';

/* Rows shaped as STAR's feed sends them — the first is a real 22:00 row. */
const ROWS: Record<string, unknown>[] = [
  { idbus: '854572457', numerobus: 854572457, etat: ['En ligne'], idligne: '0001', nomcourtligne: 'C1', sens: 1, destination: 'Saint-Grégoire', coordonnees: { lon: -1.635236, lat: 48.094406 }, ecartsecondes: 46 },
  { idbus: '-891177198', etat: 'En ligne', nomcourtligne: 'C5', destination: 'Patton', coordonnees: { lon: -1.66, lat: 48.12 }, ecartsecondes: -30 },
  { idbus: '1336676943', etat: ['Hors-service'], coordonnees: { lon: -1.70, lat: 48.06 } },
  { idbus: '42', etat: ['Haut-le-pied'], coordonnees: { lon: -1.70, lat: 48.06 } },
  { idbus: '7', etat: ['En ligne'], coordonnees: null },
];

describe('busesInService', () => {
  const buses = busesInService(ROWS);

  it('keeps buses carrying passengers, whether the state comes as a list or a string', () => {
    expect(buses.map(b => b.id)).toEqual(['854572457', '-891177198']);
  });

  it('reads line, destination, schedule gap and position', () => {
    expect(buses[0]).toEqual({ id: '854572457', line: 'C1', destination: 'Saint-Grégoire', scheduleGapSeconds: 46, lat: 48.094406, lng: -1.635236 });
  });
});
