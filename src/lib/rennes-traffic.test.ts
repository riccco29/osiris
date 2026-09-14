import { describe, expect, it } from 'vitest';
import { busySegments } from './rennes-traffic';

/* Property names as the Rennes Métropole export carries them. */
const feature = (status: string, extra: Record<string, unknown> = {}, coordinates: number[][] = [[-1.651560961, 48.044885832], [-1.649, 48.0452]]) => ({
  type: 'Feature',
  geometry: { type: 'LineString', coordinates },
  properties: {
    datetime: '2026-09-12T21:53:00+02:00', trafficstatus: status, averagevehiclespeed: 35,
    vitesse_maxi: 70, denomination: 'Route départementale 34', ...extra,
  },
});

const DOC = {
  type: 'FeatureCollection',
  features: [
    feature('freeFlow'),
    feature('heavy'),
    feature('congested', { averagevehiclespeed: 8, denomination: '', datetime: '2026-09-12T21:54:00+02:00' }),
    feature('unknown'),
    feature('heavy', {}, [[-1.6, 48.1]]),
  ],
};

describe('busySegments', () => {
  const { segments, network, measuredAt } = busySegments(DOC);

  it('keeps only heavy and congested sections that form a line', () => {
    expect(segments.map(s => s.status)).toEqual(['heavy', 'congested']);
  });

  it('reads speed, limit and road name, rounding coordinates to about a metre', () => {
    expect(segments[0]).toEqual({
      status: 'heavy', speedKmh: 35, limitKmh: 70, road: 'Route départementale 34',
      line: [[-1.65156, 48.04489], [-1.649, 48.0452]],
    });
  });

  it('leaves an unnamed section unnamed', () => {
    expect(segments[1].road).toBeNull();
  });

  it('reports the size of the network and the latest measurement time', () => {
    expect(network).toBe(5);
    expect(measuredAt).toBe('2026-09-12T21:54:00+02:00');
  });

  it('survives an empty or malformed document', () => {
    expect(busySegments(null)).toEqual({ segments: [], network: 0, measuredAt: null });
  });
});
