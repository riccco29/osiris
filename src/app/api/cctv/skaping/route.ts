import { NextRequest, NextResponse } from 'next/server';
import { isSkapingPath, latestStill, skapingPageUrl } from '@/lib/skaping';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

/**
 * OSIRIS — the current frame of a Skaping camera, as an image (see lib/skaping).
 *
 * The viewer re-requests a still every 5 seconds and each map tile every 15,
 * while Skaping captures every few minutes. So a camera's page is read at most
 * once every 5 minutes, and each frame — whose storage name carries its capture
 * time, so its content never changes once written — is fetched once and kept.
 * The image is passed through rather than redirected to, so a visitor's browser
 * never contacts Skaping's storage itself.
 */
const PAGE_TTL_MS = 5 * 60_000;
const MAX_CAMERAS = 1000;
const MAX_FRAMES = 150;
/* A real capture weighs tens of kilobytes. The page can name a capture whose
   object exists but is still empty — measured at 01:30, when an empty 200 was
   cached and served for every later request of that frame. */
const MIN_FRAME_BYTES = 2000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

type Frame = { type: string; data: ArrayBuffer };

const stills = new Map<string, { at: number; url: string | null }>();
const frames = new Map<string, Frame>();
/** The latest complete frame served per camera, for when the newest capture is not ready yet. */
const lastGood = new Map<string, Frame>();

function evictOldest<K, V>(map: Map<K, V>, max: number) {
  if (map.size < max) return;
  const oldest = map.keys().next().value;
  if (oldest !== undefined) map.delete(oldest);
}

async function stillFor(path: string): Promise<string | null> {
  const hit = stills.get(path);
  if (hit && Date.now() - hit.at < PAGE_TTL_MS) return hit.url;

  let url: string | null = null;
  try {
    const res = await fetch(skapingPageUrl(path), { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': UA, Accept: 'text/html' } });
    if (res.ok) url = latestStill(await res.text());
  } catch {
    /* handled below */
  }

  // A failed read keeps the frame already known, retrying in a minute, rather than blanking the camera.
  if (!url && hit?.url) {
    stills.set(path, { at: Date.now() - PAGE_TTL_MS + 60_000, url: hit.url });
    return hit.url;
  }
  evictOldest(stills, MAX_CAMERAS);
  stills.set(path, { at: Date.now(), url });
  return url;
}

async function frame(url: string): Promise<Frame | null> {
  const hit = frames.get(url);
  if (hit) return hit;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': UA, Accept: 'image/*' } });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) return null;
  const data = await res.arrayBuffer();
  // Not kept either: the object fills in later, and the next request tries again.
  if (data.byteLength < MIN_FRAME_BYTES) return null;
  const entry = { type, data };
  evictOldest(frames, MAX_FRAMES);
  frames.set(url, entry);
  return entry;
}

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path');
  if (!isSkapingPath(path)) {
    return NextResponse.json({ error: 'Invalid camera path' }, { status: 400 });
  }

  try {
    const url = await stillFor(path);
    const fresh = url ? await frame(url) : null;
    if (fresh) {
      evictOldest(lastGood, MAX_CAMERAS);
      lastGood.set(path, fresh);
    }
    const image = fresh ?? lastGood.get(path);
    if (!image) return NextResponse.json({ error: 'No current frame for this camera' }, { status: 404 });

    // A copy per response, so no response can ever consume the cached bytes.
    return new NextResponse(new Uint8Array(image.data.slice(0)), {
      status: 200,
      headers: { 'Content-Type': image.type, 'Cache-Control': 'public, max-age=60' },
    });
  } catch {
    return NextResponse.json({ error: 'Skaping unreachable' }, { status: 502 });
  }
}
