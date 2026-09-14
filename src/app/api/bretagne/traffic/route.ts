import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { busySegments } from '@/lib/rennes-traffic';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * OSIRIS — traffic jams across Rennes Métropole, live (see lib/rennes-traffic).
 * The network refreshes about every minute; two minutes of cache keeps the
 * 2.4 MB export from being pulled for every visitor.
 */
const RENNES = 'https://data.rennesmetropole.fr/api/explore/v2.1/catalog/datasets/etat-du-trafic-en-temps-reel/exports/geojson';

const traffic = cachedJson<unknown>('bzh-traffic:rennes', RENNES, 2 * 60 * 1000, 30000);

export async function GET() {
  const doc = await traffic();
  if (!doc) return NextResponse.json({ segments: [], error: 'Rennes Métropole unavailable' }, { status: 502 });

  const { segments, network, measuredAt } = busySegments(doc);
  return NextResponse.json({
    segments,
    total: segments.length,
    network,
    measured: measuredAt,
    source: 'Rennes Métropole — état du trafic en temps réel',
    timestamp: new Date().toISOString(),
  });
}
