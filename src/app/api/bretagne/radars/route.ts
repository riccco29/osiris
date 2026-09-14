import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { radars, type RadarRow } from '@/lib/bretagne-radars';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

/** OSIRIS — Breton fixed speed cameras (see lib/bretagne-radars). */
const URL = 'https://tabular-api.data.gouv.fr/api/resources/8a22b5a8-4b65-41be-891a-7c0aead4ba51/data/'
  + '?departement__in=22,29,35,44,56&page_size=200';

/* 172 Breton radars in one page; the file is static (2018), so cache a day. */
const doc = cachedJson<{ data?: RadarRow[] }>('bzh-radars', URL, 24 * 60 * 60 * 1000);

export async function GET() {
  const payload = await doc();
  if (!payload?.data) {
    return NextResponse.json({ radars: [], error: 'Radars indisponibles' }, { status: 502 });
  }
  const list = radars(payload.data);
  return NextResponse.json({
    radars: list,
    total: list.length,
    source: 'Radars automatiques — data.gouv.fr',
    timestamp: new Date().toISOString(),
  });
}
