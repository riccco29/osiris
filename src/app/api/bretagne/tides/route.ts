import { NextResponse } from 'next/server';
import { cachedJson } from '@/lib/cachedJson';
import { inBretagne } from '@/lib/bretagne-bounds';
import {
  parseGaugeDatum, tideGaugesIn, tideReading,
  type ShomGaugeRow, type ShomObservation, type TideReading,
} from '@/lib/shom-tides';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * OSIRIS — sea level at the Breton tide gauges (see lib/shom-tides).
 *
 * The Shom serves one gauge per request. The gauge list and each gauge's datum
 * change rarely and are kept a day; readings are kept five minutes. A cold
 * start asks for about fifty documents, four at a time — slow once, cheap after.
 */
const SHOM = 'https://services.data.shom.fr/maregraphie';
const HOUR = 60 * 60 * 1000;

const gaugeList = cachedJson<ShomGaugeRow[]>('bzh-tides:gauges', `${SHOM}/service/tidegauges`, 24 * HOUR);

interface GaugeLoaders {
  datum: () => Promise<unknown>;
  readings: () => Promise<{ data?: ShomObservation[] } | undefined>;
}
const loaders = new Map<string, GaugeLoaders>();

function loadersFor(id: string): GaugeLoaders {
  let found = loaders.get(id);
  if (!found) {
    const stamp = (d: Date) => `${d.toISOString().slice(0, 19)}Z`;
    found = {
      datum: cachedJson<unknown>(`bzh-tides:datum:${id}`, `${SHOM}/service/completetidegauge/${id}`, 24 * HOUR),
      readings: cachedJson<{ data?: ShomObservation[] }>(`bzh-tides:obs:${id}`, () => {
        const end = new Date();
        return `${SHOM}/observation/json/${id}?sources=1&dtStart=${stamp(new Date(end.getTime() - HOUR))}&dtEnd=${stamp(end)}`;
      }, 5 * 60 * 1000),
    };
    loaders.set(id, found);
  }
  return found;
}

async function inTurns<T, R>(items: readonly T[], concurrency: number, run: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await run(items[i]);
    }
  }));
  return results;
}

export async function GET() {
  const list = await gaugeList();
  if (!Array.isArray(list)) return NextResponse.json({ gauges: [], error: 'Shom unavailable' }, { status: 502 });

  const now = Date.now();
  let withoutChartDatum = 0;
  const readings = await inTurns(tideGaugesIn(list, inBretagne), 4, async gauge => {
    const { datum, readings: observations } = loadersFor(gauge.id);
    const parsed = parseGaugeDatum(await datum());
    if (!parsed.chartDatum) {
      withoutChartDatum++;
      return null;
    }
    return tideReading(gauge, parsed, (await observations())?.data ?? [], now);
  });

  const gauges = readings.filter((r): r is TideReading => r !== null);
  return NextResponse.json({
    gauges,
    total: gauges.length,
    // Gauges left out because their zero is not chart datum (or their metadata did not load).
    skipped_without_chart_datum: withoutChartDatum,
    source: 'Shom — REFMAR',
    timestamp: new Date(now).toISOString(),
  });
}
