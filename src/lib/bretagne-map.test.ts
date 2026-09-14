import { describe, expect, it } from 'vitest';
import {
  bretagneFeatures, frenchAgo, frenchWhen,
  BRETAGNE_CLICKABLE, BRETAGNE_LAYER_IDS, BRETAGNE_SOURCE_BY_KEY, POWER_ANCHOR,
} from './bretagne-map';
import { BRETAGNE_LAYERS, bretagneLayerDefaults } from './bretagne-layers';

describe('the three places a Bretagne layer is described agree', () => {
  it('every layer in the registry has a source and map layers, and nothing extra', () => {
    const keys = BRETAGNE_LAYERS.map(l => l.key).sort();
    expect(Object.keys(BRETAGNE_SOURCE_BY_KEY).sort()).toEqual(keys);
    expect(Object.keys(BRETAGNE_LAYER_IDS).sort()).toEqual(keys);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('every clickable layer is one the map adds', () => {
    const added = new Set(Object.values(BRETAGNE_LAYER_IDS).flat());
    for (const id of BRETAGNE_CLICKABLE) expect(added.has(id), id).toBe(true);
  });

  it('starts every layer on', () => {
    expect(Object.values(bretagneLayerDefaults()).every(Boolean)).toBe(true);
  });

  it('picks the array each route returns', () => {
    const power = BRETAGNE_LAYERS.find(l => l.key === 'bzh_power')!;
    expect(power.pick({ mix: { consumptionMW: 1 } })).toHaveLength(1);
    expect(power.pick({ mix: null })).toEqual([]);
    expect(BRETAGNE_LAYERS.find(l => l.key === 'bzh_rivers')!.pick({ error: 'down' })).toEqual([]);
  });
});

describe('bretagneFeatures', () => {
  it('groups press articles into one feature per commune, keeping their order', () => {
    const article = (title: string, insee: string, commune: string) =>
      ({ id: title, title, url: `https://actu.fr/${title}`, source: 'actu.fr', published: null, commune, insee, dep: '35', lat: 48.1, lng: -1.68 });
    const features = bretagneFeatures('bzh_press', [article('a', '35238', 'Rennes'), article('b', '35288', 'Saint-Malo'), article('c', '35238', 'Rennes')]);
    expect(features).toHaveLength(2);
    expect(features[0].properties).toMatchObject({ commune: 'Rennes', count: 2 });
    expect(JSON.parse(features[0].properties!.articles).map((a: { title: string }) => a.title)).toEqual(['a', 'c']);
  });

  it('draws green flood sections faint and the rest bold', () => {
    const [green, orange] = bretagneFeatures('bzh_floods', [
      { id: '1', name: 'Blavet', level: 1, lines: [[[-3, 48], [-3.1, 48.1]]] },
      { id: '2', name: 'Vilaine', level: 3, lines: [[[-2, 47.6], [-2.1, 47.7]]] },
    ]);
    expect(green.properties).toMatchObject({ width: 1.5, opacity: 0.45 });
    expect(orange.properties).toMatchObject({ width: 4, opacity: 0.95 });
    expect(orange.geometry.type).toBe('MultiLineString');
  });

  it('labels a tide gauge with its level and direction, in French notation', () => {
    const [tide] = bretagneFeatures('bzh_tides', [{ id: '3', name: 'Brest', lat: 48.38, lng: -4.49, levelM: 3.27, observedAt: '', trend: 'falling', meanLevel: null, lowest: null, highest: null }]);
    expect(tide.properties!.label).toBe('3,27 m ▼');
  });

  it('pins the regional power figures to the middle of the peninsula', () => {
    const [power] = bretagneFeatures('bzh_power', [{ at: '', consumptionMW: 1814, generationMW: {}, netImportMW: 1248, importShare: 0.69 }]);
    expect((power.geometry as GeoJSON.Point).coordinates).toEqual([...POWER_ANCHOR]);
    expect(power.properties!.label).toMatch(/^⚡ 1\s?814 MW$/);
  });

  it('draws nothing for an unknown layer or a payload that is not a list', () => {
    expect(bretagneFeatures('bzh_unknown', [{}])).toEqual([]);
    expect(bretagneFeatures('bzh_rivers', undefined)).toEqual([]);
  });
});

describe('French dates', () => {
  const NOW = new Date('2026-09-12T20:00:00Z');

  it('adds the year only when it is not the current one', () => {
    expect(frenchWhen('2028-03-30T04:00:00Z', NOW)).toMatch(/2028/);
    expect(frenchWhen('2026-10-30T15:30:00Z', NOW)).not.toMatch(/2026/);
    expect(frenchWhen('pas une date', NOW)).toBeNull();
  });

  it('says how long ago', () => {
    expect(frenchAgo('2026-09-12T19:48:00Z', NOW.getTime())).toBe('il y a 12 min');
    expect(frenchAgo('2026-09-12T17:00:00Z', NOW.getTime())).toBe('il y a 3 h');
    expect(frenchAgo('2026-09-10T20:00:00Z', NOW.getTime())).toBe('il y a 2 j');
  });
});
