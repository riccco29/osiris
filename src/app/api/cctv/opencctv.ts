import { stealthFetch } from '@/lib/stealthFetch';
import { cachedSource } from '@/lib/sourceCache';
import { isSkapingPath, skapingPageUrl } from '@/lib/skaping';
import type { CctvCamera, CctvStreamType } from './types';

/**
 * OSIRIS — cameras via the OpenCCTV directory, for regions with no open
 * traffic-authority index of their own.
 *
 * Source: https://opencctv.org — an aggregator carrying ~145,000 cameras, of
 * which ~30,000 sit inside the Asian boxes below, most of them republished
 * from official city and prefectural operators (Busan and Ansan's ITS, Seoul,
 * Hong Kong's Observatory, Japan's river and road bureaus). It fills the
 * region the traffic-authority feeds cannot: South Korea, Indonesia, Vietnam
 * and the Philippines publish no open machine-readable CCTV index of their
 * own — every national portal checked (Korea's UTIC and ITS, Taiwan's TDX)
 * gates its camera list behind an API key. Brittany is here for the same
 * reason, not because it is Asian: see the `bretagne` entry below.
 *
 * Two endpoints, both the ones the site's own map calls:
 *
 *   GET  /api/cameras/markers   the whole index as parallel arrays — id, lat,
 *                               lng — and nothing else. 7.3 MB, and it ignores
 *                               every filter parameter tried, so the shape of
 *                               this module is set by having to take all of it
 *                               and narrow locally.
 *   POST /api/cameras/batch     {ids:[…]} → full records. It answers with at
 *                               most 50 rows however many ids are sent, which
 *                               is what BATCH_SIZE encodes and why the region
 *                               is sampled rather than taken whole: 24,000
 *                               cameras would be 483 round trips.
 */

const MARKERS = 'https://opencctv.org/api/cameras/markers';
const BATCH = 'https://opencctv.org/api/cameras/batch';

/** The server truncates a batch response to 50 rows regardless of ids sent. */
const BATCH_SIZE = 50;
/**
 * Asia is split rather than taken whole so a viewport over Jakarta does not
 * pay for Japan. Each sub-region carries its own ceiling on cameras
 * materialised, which is what keeps this to tens of round trips, not 600.
 */
interface Bounds { minLat: number; maxLat: number; minLng: number; maxLng: number }

const REGIONS: Record<string, { bounds: Bounds; cap: number }> = {
  /* China, Japan, the Koreas and Taiwan — ~24,000 candidates. */
  eastasia: { bounds: { minLat: 18, maxLat: 46, minLng: 73.5, maxLng: 146 }, cap: 1200 },
  /* Indochina, Indonesia, the Philippines — ~7,700 candidates. */
  seasia: { bounds: { minLat: -11, maxLat: 24, minLng: 92, maxLng: 130 }, cap: 800 },
  /* The Gulf, Iran, Central Asia and the subcontinent — ~950 between them, so
     the cap is never the binding constraint here; it is a guard, not a quota. */
  westasia: { bounds: { minLat: 5, maxLat: 56, minLng: 25, maxLng: 92 }, cap: 600 },
  /* Brittany, the five historic départements — Finistère, Côtes-d'Armor,
     Morbihan, Ille-et-Vilaine and Loire-Atlantique — rather than the four of
     the modern région, because the peninsula is what the box is for and Nantes
     and Saint-Nazaire sit on the same coast. ~258 candidates, so the cap is a
     guard rather than a quota and every camera in the box is materialised.

     France has no open national CCTV index: the DIR road authorities publish
     their webcams behind a JavaScript map with no machine-readable endpoint,
     and Rennes Métropole's open-data portal carries no camera dataset at all
     (checked — it has orthophotography and nothing else). What OpenCCTV
     carries here is the coastal and port network: Roscoff's lighthouse, the
     Saint-Malo seafront, Cancale, the Aber-Wrac'h harbour, the Île de Batz,
     plus the Infoclimat weather-station cameras inland. */
  bretagne: { bounds: { minLat: 47.0, maxLat: 49.0, minLng: -5.4, maxLng: -0.9 }, cap: 300 },
};

/** The index, as three parallel arrays. */
interface MarkerIndex {
  ids?: string[];
  lats?: number[];
  lngs?: number[];
}

/** One row from /api/cameras/batch (only the fields we consume). */
export interface OpenCctvRecord {
  id?: string;
  name?: string | null;
  city?: string | null;
  country?: string | null;
  lat?: number;
  lng?: number;
  feed_url?: string | null;
  feed_type?: string | null;
  source?: string | null;
  active?: number;
  /** Set when appending a query string to feed_url returns an error instead. */
  cache_buster_breaks_url?: boolean;
}

/** OpenCCTV's `feed_type` in OSIRIS's vocabulary; null means unusable. */
export function streamKind(feedType?: string | null): CctvStreamType | 'jpg' | null {
  switch ((feedType || '').toLowerCase()) {
    case 'm3u8':
    case 'hls': return 'hls';
    case 'mjpeg': return 'mjpeg';
    case 'image': return 'jpg';
    case 'iframe': return 'iframe';
    default: return null;
  }
}

type FeedKind = CctvStreamType | 'jpg';

/* Rows OpenCCTV holds that no browser can show here, each checked by hand. */
const UNPLAYABLE_IDS = new Set([
  // Its page refuses to be framed (X-Frame-Options: sameorigin) and the image behind it answers 403.
  'airportwebcams-ancenis-airport-1',
]);

const proxied = (url: string) => `/api/cctv/proxy?url=${encodeURIComponent(url)}`;

/**
 * Where a browser on this site can actually load a row's feed, or null.
 *
 * OpenCCTV names some feeds with schemes of its own — skaping://client/site/camera
 * and ipcamlive://alias — that only its own site turns into a request. Handed to
 * a browser as they are, they fail every time: 126 of the 258 Breton cameras
 * were skaping://, each one a broken tile. Both providers publish a current
 * still that can be reached, so those rows are re-pointed at it:
 *
 *   skaping://…    → /api/cctv/skaping, which reads the camera's page for its latest frame
 *   ipcamlive://…  → the provider's snapshot endpoint, through the camera proxy
 *
 * Two more fail in every browser for reasons that are not the scheme:
 *
 *   http://        the site's Content-Security-Policy allows https only
 *   Infoclimat     its image proxy answers 500 to any Referer but its own, so it goes through ours
 *
 * skaping:// and ipcamlive:// are shown here as a still, but both providers keep
 * a live video on a public page of their own. `watch` carries that page so the
 * viewer can offer a way through to the live feed rather than passing the
 * snapshot off as the whole camera (see camera-feed.ts `externalLivePage`).
 */
export function playableFeed(url: string, kind: FeedKind): { url: string; kind: FeedKind; watch?: string } | null {
  const skaping = url.match(/^skaping:\/\/(.+)$/i);
  if (skaping) {
    return isSkapingPath(skaping[1])
      ? { url: `/api/cctv/skaping?path=${encodeURIComponent(skaping[1])}`, kind: 'jpg', watch: skapingPageUrl(skaping[1]) }
      : null;
  }

  const ipcamlive = url.match(/^ipcamlive:\/\/([a-z0-9]+)$/i);
  if (ipcamlive) {
    return {
      url: proxied(`https://www.ipcamlive.com/player/snapshot.php?alias=${ipcamlive[1]}`),
      kind: 'jpg',
      watch: `https://www.ipcamlive.com/${ipcamlive[1]}`,
    };
  }

  if (!/^https:\/\//i.test(url)) return null;
  if (/^https:\/\/www\.infoclimat\.fr\//i.test(url)) return { url: proxied(url), kind };
  return { url, kind };
}

/** Map one record to a camera, or null if it should be skipped. */
export function mapRecord(rec: OpenCctvRecord): CctvCamera | null {
  if (!rec?.id || rec.active === 0 || UNPLAYABLE_IDS.has(rec.id)) return null;

  const listed = rec.feed_url?.trim();
  if (!listed) return null;

  const declared = streamKind(rec.feed_type);
  if (!declared) return null;

  const playable = playableFeed(listed, declared);
  if (!playable) return null;
  const { url, kind, watch } = playable;

  const { lat, lng } = rec;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  /* A snapshot tile re-requests with `?_t=` on every refresh. Where the source
     has recorded that a query string breaks the URL, that tile would turn into
     a broken box the moment it refreshed, so it never gets one. The flag is
     about the listed URL: a feed re-pointed at one of our routes takes `_t` fine. */
  if (kind === 'jpg' && url === listed && rec.cache_buster_breaks_url) return null;

  const name = rec.name?.trim() || rec.city?.trim() || 'Camera';

  return {
    id: `occ-${rec.id}`,
    lat,
    lng,
    name,
    city: rec.city?.trim() || '',
    country: rec.country?.trim() || '',
    /* A still is a feed_url; everything else is a stream the player picks up. */
    ...(kind === 'jpg' ? { feed_url: url } : { stream_url: url, stream_type: kind }),
    /* The provider's live-video page, when the still is only part of the story. */
    ...(watch ? { external_url: watch } : {}),
    source: rec.source?.trim() ? `OpenCCTV / ${rec.source.trim()}` : 'OpenCCTV',
  };
}

/**
 * Thin the candidates down to MAX_CAMERAS by walking the list at a fixed
 * stride. The index is ordered by id, which groups cameras by operator and so
 * by place — taking the first N would return one city and call it a region.
 */
export function sample<T>(items: T[], cap: number): T[] {
  if (items.length <= cap) return items;
  const stride = items.length / cap;
  const out: T[] = [];
  for (let i = 0; out.length < cap && Math.floor(i) < items.length; i += stride) {
    out.push(items[Math.floor(i)]);
  }
  return out;
}

async function fetchBatch(ids: string[]): Promise<OpenCctvRecord[]> {
  const res = await stealthFetch(BATCH, {
    method: 'POST',
    signal: AbortSignal.timeout(20000),
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Referer: 'https://opencctv.org/',
    },
    body: JSON.stringify({ ids }),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data.filter(Boolean) : [];
}

/** The marker index, fetched once and shared by every Asian sub-region. */
const markerIndex = cachedSource('opencctv-index', async (): Promise<MarkerIndex[]> => {
  const res = await stealthFetch(MARKERS, {
    signal: AbortSignal.timeout(30000),
    headers: { Accept: 'application/json', Referer: 'https://opencctv.org/' },
  });
  if (!res.ok) throw new Error(`OpenCCTV markers HTTP ${res.status}`);

  const index = (await res.json()) as MarkerIndex;
  if (!Array.isArray(index.ids) || !Array.isArray(index.lats) || !Array.isArray(index.lngs)) {
    throw new Error('OpenCCTV markers returned no index');
  }
  /* Wrapped in an array because the cache stores lists; it is one 7.3 MB
     download shared by all three regions rather than one download each. */
  return [index];
});

function loader(region: string, bounds: Bounds, cap: number) {
  return async (): Promise<CctvCamera[]> => {
    const [index] = await markerIndex();
    const ids = index?.ids ?? [];
    const lats = index?.lats ?? [];
    const lngs = index?.lngs ?? [];

    const inRegion: string[] = [];
    for (let i = 0; i < ids.length; i++) {
      const lat = lats[i];
      const lng = lngs[i];
      if (lat > bounds.minLat && lat < bounds.maxLat &&
          lng > bounds.minLng && lng < bounds.maxLng) {
        inRegion.push(ids[i]);
      }
    }

    const wanted = sample(inRegion, cap);
    const chunks: string[][] = [];
    for (let i = 0; i < wanted.length; i += BATCH_SIZE) {
      chunks.push(wanted.slice(i, i + BATCH_SIZE));
    }

    const results = await Promise.allSettled(chunks.map(fetchBatch));
    const seen = new Map<string, CctvCamera>();
    for (const r of results) {
      if (r.status !== 'fulfilled') continue;
      for (const rec of r.value) {
        const cam = mapRecord(rec);
        if (cam) seen.set(cam.id, cam);
      }
    }

    const cams = [...seen.values()];
    console.log(`[OSIRIS] ${region} cameras — OpenCCTV: ${cams.length} of ${inRegion.length} in region`);
    return cams;
  };
}

export const fetchEastAsiaCameras = cachedSource('eastasia', loader('East Asia', REGIONS.eastasia.bounds, REGIONS.eastasia.cap));
export const fetchSeAsiaCameras = cachedSource('seasia', loader('Southeast Asia', REGIONS.seasia.bounds, REGIONS.seasia.cap));
export const fetchWestAsiaCameras = cachedSource('westasia', loader('West & Central Asia', REGIONS.westasia.bounds, REGIONS.westasia.cap));
export const fetchBretagneCameras = cachedSource('bretagne', loader('Bretagne', REGIONS.bretagne.bounds, REGIONS.bretagne.cap));
