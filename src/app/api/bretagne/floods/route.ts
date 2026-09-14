import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { inBretagne } from '@/lib/bretagne-bounds';
import { floodSectionsWhere } from '@/lib/vigicrues';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

/**
 * OSIRIS — flood vigilance on Breton rivers (see lib/vigicrues).
 *
 * The file covers all of France — 337 sections, 2.2 MB — so it is cached and
 * cut down here to the twenty-odd Breton sections. The address Vigicrues
 * documents, /services/1/InfoVigiCru.geojson, redirects to this one.
 */
const vigilance = cachedJson<unknown>(
  'bzh-floods:vigicrues',
  'https://www.vigicrues.gouv.fr/services/InfoVigiCru.geojson',
  15 * 60 * 1000,
  30000,
);

export async function GET() {
  const doc = await vigilance();
  if (!doc) return NextResponse.json({ sections: [], error: 'Vigicrues unavailable' }, { status: 502 });

  const { sections, publishedAt } = floodSectionsWhere(doc, inBretagne);
  return NextResponse.json({
    sections,
    total: sections.length,
    highest_level: sections.length ? Math.max(...sections.map(s => s.level)) : null,
    published: publishedAt,
    source: 'Vigicrues',
    timestamp: new Date().toISOString(),
  });
}
