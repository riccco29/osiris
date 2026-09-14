import { NextResponse } from 'next/server';
import { cachedSource } from '@/lib/sourceCache';
import { activeRoadEvents, datexPublicationTime, parseDatexSituations, sortRoadEvents } from '@/lib/datex';
import { inBretagne } from '@/lib/bretagne-bounds';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

/**
 * OSIRIS — Brittany road events: roadworks, closures, accidents and
 * restrictions on the national network, as DIR Ouest declares them to Bison
 * Futé.
 *
 * The feed is all of France — ~300 situations, 3.8 MB of XML but 170 KB
 * gzipped, which fetch negotiates on its own — and it is republished every few
 * minutes. One copy is cached for five minutes and filtered per request, and
 * sourceCache keeps serving the last good copy if Bison Futé stops answering,
 * so an outage there leaves the layer stale rather than empty.
 */
const DATEX_URL = 'https://tipi.bison-fute.gouv.fr/bison-fute-ouvert/publicationsDIR/Evenementiel-DIR/grt/RRN/content.xml';
const TTL_MS = 5 * 60 * 1000;

const datexFeed = cachedSource<string>('bzh-roads:datex', async () => {
  const res = await fetch(DATEX_URL, {
    signal: AbortSignal.timeout(20000),
    headers: { Accept: 'application/xml' },
  });
  if (!res.ok) throw new Error(`Bison Futé HTTP ${res.status}`);
  const xml = await res.text();
  if (!/situation/i.test(xml)) throw new Error('Bison Futé returned no situations');
  return [xml];
}, TTL_MS);

export async function GET() {
  let xml: string | undefined;
  try {
    [xml] = await datexFeed();
  } catch (e) {
    console.warn('[OSIRIS] bretagne/roads:', e instanceof Error ? e.message : e);
  }
  // 502 rather than an empty 200, so the client's loadLayerOnce releases the layer and tries again.
  if (!xml) return NextResponse.json({ events: [], error: 'Bison Futé feed unavailable' }, { status: 502 });

  const now = Date.now();
  const events = sortRoadEvents(activeRoadEvents(
    parseDatexSituations(xml).filter(e => inBretagne(e.lat, e.lng)),
    now,
  ));
  const by_category: Record<string, number> = {};
  for (const e of events) by_category[e.category] = (by_category[e.category] ?? 0) + 1;

  return NextResponse.json({
    events,
    total: events.length,
    by_category,
    source: 'Bison Futé — DIR Ouest',
    published: datexPublicationTime(xml),
    timestamp: new Date(now).toISOString(),
  });
}
