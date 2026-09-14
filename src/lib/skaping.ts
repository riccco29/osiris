/**
 * OSIRIS — the latest frame of a Skaping camera.
 *
 * Skaping (skaping.com) runs panoramic webcams for Breton and Atlantic towns.
 * OpenCCTV lists them as skaping://client/site/camera — a scheme of its own
 * that no browser can load. The camera's public page, at the same path on
 * www.skaping.com, links its latest capture as a plain URL on Skaping's OVH
 * object storage. That storage path cannot be derived from the listing
 * (skaping://damgan/arzal-camoel/… is stored under damgan/port-d_arzal-camoel/…),
 * so the page has to be read.
 *
 * Panoramic cameras publish a large still. "Video" cameras publish a short
 * time-lapse clip with a still of the same capture beside it. Either way there
 * is a still, and a still is what the map's tiles and viewer show.
 */

/* Letters, digits, "-" and "_" in up to six segments: every Skaping path seen,
   and nothing that could climb out of www.skaping.com. */
const PATH = /^[a-z0-9_-]+(?:\/[a-z0-9_-]+){0,5}$/i;

export function isSkapingPath(v: unknown): v is string {
  return typeof v === 'string' && PATH.test(v);
}

export function skapingPageUrl(path: string): string {
  return `https://www.skaping.com/${path}`;
}

const STILL = /https:\/\/skaping\.s3\.gra\.io\.cloud\.ovh\.net\/[^\s"'<>()]+?\/(\d{4})\/(\d{2})\/(\d{2})\/(large\/)?(\d{2})-(\d{2})\.jpg/g;

/** The most recent still a page links to; at the same capture time, the large one. */
export function latestStill(html: string): string | null {
  let best: { key: string; url: string } | null = null;
  for (const m of html.matchAll(STILL)) {
    // yyyymmddhhmm, then 1 for large — so a plain string comparison ranks them.
    const key = `${m[1]}${m[2]}${m[3]}${m[5]}${m[6]}${m[4] ? '1' : '0'}`;
    if (!best || key > best.key) best = { key, url: m[0] };
  }
  return best?.url ?? null;
}
