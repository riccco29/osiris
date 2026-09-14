import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { busesInService } from '@/lib/star-transit';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

/**
 * OSIRIS — Rennes STAR buses in service, live (see lib/star-transit).
 * Positions move every few seconds; twenty seconds of cache is what stops a
 * roomful of open maps from each polling STAR on its own.
 */
const STAR = 'https://data.explore.star.fr/api/explore/v2.1/catalog/datasets/tco-bus-vehicules-position-tr/exports/json'
  + '?where=etat%3D%22En%20ligne%22';

const fleet = cachedJson<Record<string, unknown>[]>('bzh-buses:star', STAR, 20 * 1000);

export async function GET() {
  const rows = await fleet();
  if (!Array.isArray(rows)) return NextResponse.json({ buses: [], error: 'STAR unavailable' }, { status: 502 });

  const buses = busesInService(rows);
  return NextResponse.json({
    buses,
    total: buses.length,
    source: 'STAR — Rennes Métropole',
    timestamp: new Date().toISOString(),
  });
}
