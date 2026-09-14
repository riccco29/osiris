import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { latestPowerMix } from '@/lib/eco2mix';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * OSIRIS — Brittany's electricity, live (see lib/eco2mix).
 * The four latest quarter hours that carry a consumption figure; RTE publishes
 * a new one every fifteen minutes, so a ten-minute cache never misses one by much.
 */
const RTE = 'https://odre.opendatasoft.com/api/explore/v2.1/catalog/datasets/eco2mix-regional-tr/records'
  + '?where=libelle_region%3D%22Bretagne%22%20and%20consommation%20is%20not%20null&order_by=date_heure%20desc&limit=4';

const eco2mix = cachedJson<{ results?: Record<string, unknown>[] }>('bzh-power:eco2mix', RTE, 10 * 60 * 1000);

export async function GET() {
  const doc = await eco2mix();
  if (!Array.isArray(doc?.results)) return NextResponse.json({ mix: null, error: 'RTE unavailable' }, { status: 502 });

  return NextResponse.json({
    mix: latestPowerMix(doc.results),
    source: 'RTE — éCO2mix régional temps réel',
    timestamp: new Date().toISOString(),
  });
}
