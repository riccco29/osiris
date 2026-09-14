import { describe, it, expect } from 'vitest';
import { mapRecord, streamKind, sample, type OpenCctvRecord } from './opencctv';

/** A representative row from /api/cameras/batch. */
const sampleRow: OpenCctvRecord = {
  id: 'seoul-its-1234',
  name: 'Gangnam-daero',
  city: 'Seoul',
  country: 'KR',
  lat: 37.4979,
  lng: 127.0276,
  feed_url: 'https://cctvsec.ktict.co.kr/1234/stream.m3u8',
  feed_type: 'm3u8',
  source: 'seoul-its',
  active: 1,
};

describe('streamKind', () => {
  it('translates the feed types OSIRIS can play', () => {
    expect(streamKind('m3u8')).toBe('hls');
    expect(streamKind('mjpeg')).toBe('mjpeg');
    expect(streamKind('image')).toBe('jpg');
    expect(streamKind('iframe')).toBe('iframe');
  });

  it('rejects anything it does not recognise', () => {
    expect(streamKind('rtsp')).toBeNull();
    expect(streamKind(null)).toBeNull();
    expect(streamKind('')).toBeNull();
  });
});

describe('mapRecord', () => {
  it('maps an HLS camera to a stream', () => {
    expect(mapRecord(sampleRow)).toEqual({
      id: 'occ-seoul-its-1234',
      lat: 37.4979,
      lng: 127.0276,
      name: 'Gangnam-daero',
      city: 'Seoul',
      country: 'KR',
      stream_url: 'https://cctvsec.ktict.co.kr/1234/stream.m3u8',
      stream_type: 'hls',
      source: 'OpenCCTV / seoul-its',
    });
  });

  it('puts a still on feed_url rather than stream_url', () => {
    const cam = mapRecord({ ...sampleRow, feed_type: 'image', feed_url: 'https://x.jp/cam1.jpg' });
    expect(cam?.feed_url).toBe('https://x.jp/cam1.jpg');
    expect(cam?.stream_url).toBeUndefined();
    expect(cam?.stream_type).toBeUndefined();
  });

  it('drops a still whose URL a cache-buster would break', () => {
    // The tile appends ?_t= on every refresh, so this one would break on sight.
    expect(mapRecord({
      ...sampleRow, feed_type: 'image', cache_buster_breaks_url: true,
    })).toBeNull();
  });

  it('keeps a stream even when a cache-buster would break it', () => {
    // Streams are never re-pointed, so the flag does not apply to them.
    expect(mapRecord({ ...sampleRow, cache_buster_breaks_url: true })).not.toBeNull();
  });

  it('drops inactive, feedless, coordinateless and unplayable rows', () => {
    expect(mapRecord({ ...sampleRow, active: 0 })).toBeNull();
    expect(mapRecord({ ...sampleRow, feed_url: null })).toBeNull();
    expect(mapRecord({ ...sampleRow, lat: undefined })).toBeNull();
    expect(mapRecord({ ...sampleRow, feed_type: 'rtsp' })).toBeNull();
    expect(mapRecord({ ...sampleRow, id: undefined })).toBeNull();
  });

  it('falls back through name, city, then a placeholder', () => {
    expect(mapRecord({ ...sampleRow, name: null })?.name).toBe('Seoul');
    expect(mapRecord({ ...sampleRow, name: null, city: null })?.name).toBe('Camera');
  });

  it('names the upstream operator in the source', () => {
    expect(mapRecord({ ...sampleRow, source: null })?.source).toBe('OpenCCTV');
  });
});

describe('feeds a browser cannot load as listed', () => {
  const still = (feed_url: string, extra: Partial<OpenCctvRecord> = {}) =>
    mapRecord({ ...sampleRow, feed_type: 'image', feed_url, ...extra });

  it('re-points skaping:// at the route that reads the latest frame', () => {
    const cam = still('skaping://damgan/arzal-camoel/panoramique');
    expect(cam?.feed_url).toBe('/api/cctv/skaping?path=damgan%2Farzal-camoel%2Fpanoramique');
    // The still is one frame; the live view lives on skaping's own page, kept
    // so the viewer can link to it rather than pass the snapshot off as live.
    expect(cam?.external_url).toBe('https://www.skaping.com/damgan/arzal-camoel/panoramique');
  });

  it('turns an ipcamlive:// stream into its snapshot, through the proxy', () => {
    const cam = mapRecord({ ...sampleRow, feed_type: 'm3u8', feed_url: 'ipcamlive://55315058ac489' });
    expect(cam?.feed_url).toBe(`/api/cctv/proxy?url=${encodeURIComponent('https://www.ipcamlive.com/player/snapshot.php?alias=55315058ac489')}`);
    expect(cam?.stream_url).toBeUndefined();
    // The live player page, offered alongside the snapshot.
    expect(cam?.external_url).toBe('https://www.ipcamlive.com/55315058ac489');
  });

  it('keeps a re-pointed still even when the listed URL broke under a cache-buster', () => {
    expect(still('skaping://saint-malo/intra-muros', { cache_buster_breaks_url: true })).not.toBeNull();
  });

  it('proxies Infoclimat, whose image server refuses a browser Referer', () => {
    expect(still('https://www.infoclimat.fr/cartes/getProxyWebcam.php?idw=145&c=30&t=jpg')?.feed_url)
      .toMatch(/^\/api\/cctv\/proxy\?url=https%3A%2F%2Fwww\.infoclimat\.fr%2F/);
  });

  it('drops what can never load: plain http, other schemes, and paths that are not a camera', () => {
    expect(still('http://example.com/cam.jpg')).toBeNull();
    expect(still('rtmp://example.com/live')).toBeNull();
    expect(still('skaping://../../etc')).toBeNull();
  });

  it('drops a camera checked by hand as impossible to show', () => {
    expect(mapRecord({ ...sampleRow, id: 'airportwebcams-ancenis-airport-1', feed_type: 'iframe', feed_url: 'https://aeroclub-ancenis.fr/webcam/snap/' })).toBeNull();
  });
});

describe('sample', () => {
  it('returns everything when under the cap', () => {
    expect(sample([1, 2, 3], 10)).toEqual([1, 2, 3]);
  });

  it('thins to the cap', () => {
    expect(sample(Array.from({ length: 1000 }, (_, i) => i), 100)).toHaveLength(100);
  });

  it('spreads across the list rather than taking a prefix', () => {
    // The index is grouped by operator, so a prefix would be one city.
    const picked = sample(Array.from({ length: 100 }, (_, i) => i), 10);
    expect(picked[0]).toBe(0);
    expect(picked[picked.length - 1]).toBeGreaterThan(80);
  });
});
