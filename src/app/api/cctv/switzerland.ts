import { CctvCamera } from './types';

// ── SkylineWebcams — Live Snapshot JPGs (auto-refresh) ──
// The five SkylineWebcams cameras this list held were removed on 2026-09-12:
// every one of their pages answers 404, so there was nothing left to show or
// link to. The cameras returned by fetchSwitzerlandCameras below are unaffected.
const SKYLINE_SWITZERLAND: CctvCamera[] = [
];

export async function fetchSwitzerlandCameras(): Promise<CctvCamera[]> {
  return [
    {
      id: 'chuv-heliport',
      lat: 46.5250,
      lng: 6.6420,
      name: 'CHUV Heliport Webcam',
      city: 'Lausanne',
      country: 'Switzerland',
      stream_type: 'jpg',
      stream_url: 'https://wc-heli.chuv.ch/axis-cgi/jpg/image.cgi?resolution=640x480',
      external_url: 'https://wc-heli.chuv.ch/view/view.shtml',
      source: 'chuv.ch'
    },
    ...SKYLINE_SWITZERLAND
  ];
}
