import { NextResponse } from 'next/server';
import { cachedSource } from '@/lib/sourceCache';
import { PRESS_FEEDS, buildArticles, type PressFeed } from '@/lib/bretagne-press';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

/**
 * OSIRIS — Breton regional press, located by commune (see lib/bretagne-press).
 *
 * Each feed is its own cache entry for fifteen minutes. sourceCache keeps
 * serving a feed's last good copy when a refresh fails, so one paper going
 * quiet drops nothing from the map until its copy is genuinely old.
 */
const FEED_TTL_MS = 15 * 60 * 1000;

/* Le Télégramme sits behind Cloudflare, which turns away a burst from one
   address: five of its feeds requested a second apart came back 200, 403, 200,
   403, 200, and the two refused URLs answered 200 once spaced out. Its requests
   therefore queue behind one another with a gap between them. The queue only
   holds real network fetches — a feed served from cache never waits in it. */
const TELEGRAMME_GAP_MS = 3000;
let telegrammeQueue: Promise<unknown> = Promise.resolve();
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const run = telegrammeQueue.then(task, task);
  telegrammeQueue = run.then(() => sleep(TELEGRAMME_GAP_MS), () => sleep(TELEGRAMME_GAP_MS));
  return run;
}

async function download(feed: PressFeed): Promise<string[]> {
  const res = await fetch(feed.url, {
    signal: AbortSignal.timeout(12000),
    headers: { Accept: 'application/rss+xml, application/xml;q=0.9, */*;q=0.8' },
  });
  if (!res.ok) throw new Error(`${feed.url} HTTP ${res.status}`);
  const xml = await res.text();
  if (!/<item[\s>]/i.test(xml)) throw new Error(`${feed.url} carried no items`);
  return [xml];
}

const feeds = PRESS_FEEDS.map(feed => ({
  feed,
  load: cachedSource<string>(
    `bzh-press:${feed.url}`,
    () => (feed.url.includes('letelegramme.fr') ? inTurn(() => download(feed)) : download(feed)),
    FEED_TTL_MS,
  ),
}));

export async function GET() {
  const results = await Promise.all(feeds.map(async ({ feed, load }) => {
    try {
      const [xml] = await load();
      return { source: feed.source, url: feed.url, xml: xml ?? '' };
    } catch (e) {
      console.warn('[OSIRIS] bretagne/press:', e instanceof Error ? e.message : e);
      return { source: feed.source, url: feed.url, xml: '' };
    }
  }));

  const loaded = results.filter(r => r.xml);
  if (!loaded.length) {
    return NextResponse.json({ articles: [], error: 'no regional press feed answered' }, { status: 502 });
  }

  const { articles, unlocated } = buildArticles(loaded);
  const sources: Record<string, number> = {};
  for (const a of articles) sources[a.source] = (sources[a.source] ?? 0) + 1;

  return NextResponse.json({
    articles,
    total: articles.length,
    // Stories whose URL names no commune — counted so the gap is visible, not silently dropped.
    unlocated,
    sources,
    failed_feeds: results.filter(r => !r.xml).map(r => r.url),
    timestamp: new Date().toISOString(),
  });
}
