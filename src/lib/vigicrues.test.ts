import { describe, expect, it } from 'vitest';
import { floodSectionsWhere, VIGILANCE } from './vigicrues';
import { inBretagne } from './bretagne-bounds';

/* Property names as InfoVigiCru.geojson carries them; geometry cut down. */
const DOC = {
  type: 'FeatureCollection',
  RefInfoVigiCru: '12092026_16',
  DtHrInfoVigiCru: '2026-09-12T13:58:02+00:00',
  features: [
    { type: 'Feature', id: '622', properties: { CdEntCru: 'BT5', lbentcru: 'Blavet', NivInfViCr: 1 },
      geometry: { type: 'MultiLineString', coordinates: [[[-3.123456789, 47.9], [-3.0, 48.0]], [[-2.9, 48.1]]] } },
    { type: 'Feature', id: '623', properties: { CdEntCru: 'BT6', lbentcru: 'Vilaine aval', NivInfViCr: 2 },
      geometry: { type: 'LineString', coordinates: [[-2.1, 47.6], [-2.0, 47.65]] } },
    { type: 'Feature', id: '764', properties: { CdEntCru: 'CO1', lbentcru: 'Golo aval', NivInfViCr: 3 },
      geometry: { type: 'MultiLineString', coordinates: [[[9.4, 42.5], [9.5, 42.6]]] } },
    { type: 'Feature', id: '999', properties: { lbentcru: 'Sans niveau' },
      geometry: { type: 'LineString', coordinates: [[-2, 48], [-2.1, 48.1]] } },
  ],
};

describe('floodSectionsWhere', () => {
  const { sections, publishedAt } = floodSectionsWhere(DOC, inBretagne);

  it('keeps the sections reaching into the area, with the level Vigicrues graded', () => {
    expect(sections.map(s => [s.name, s.level])).toEqual([['Blavet', 1], ['Vilaine aval', 2]]);
  });

  it('drops a single-point line and rounds coordinates to about a metre', () => {
    expect(sections[0].lines).toEqual([[[-3.12346, 47.9], [-3, 48]]]);
  });

  it('reads a plain LineString as one line', () => {
    expect(sections[1].lines).toHaveLength(1);
  });

  it('reports the bulletin time', () => {
    expect(publishedAt).toBe('2026-09-12T13:58:02+00:00');
  });

  it('survives a document that is not a feature collection', () => {
    expect(floodSectionsWhere(null, inBretagne)).toEqual({ sections: [], publishedAt: null });
  });

  it('has a colour and a label for every level', () => {
    for (const level of [1, 2, 3, 4] as const) {
      expect(VIGILANCE[level].color).toMatch(/^#[0-9A-F]{6}$/i);
      expect(VIGILANCE[level].label.length).toBeGreaterThan(3);
    }
  });
});
