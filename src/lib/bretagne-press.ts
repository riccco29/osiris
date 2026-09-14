import { BRETAGNE_COMMUNES } from './bretagne-communes.generated';
import { decodeEntities } from './xmlText';

/**
 * OSIRIS — Breton regional press, placed on the map by commune.
 *
 * Every source here writes the commune into the article's URL, so an article
 * is located by reading its address rather than by hunting for place names in
 * the headline — "Brest" in a title is as likely to be the handball club
 * playing away as it is something happening in Brest.
 *
 *   actu.fr         /bretagne/saint-malo_35288/…      INSEE code — exact
 *   Le Télégramme   /finistere/argol-29560/…          slug + postcode
 *   France 3        /bretagne/finistere/brest/…       slug within its département
 *
 * An article whose URL names no commune (France 3 files regional stories under
 * /bretagne/ or /bretagne/finistere/ alone) is counted but not placed: pinning
 * a story about the whole peninsula to its prefecture would put it on one town.
 */

export interface PressFeed {
  source: string;
  url: string;
}

/* One feed per département rather than each paper's regional front page: the
   front pages carry the few stories an editor promoted, the département feeds
   carry the local ones, and local is what a map is for. France 3's own
   "Bretagne" feed is left out for the same reason — many of its stories sit
   under /bretagne/ with no commune, and it carries some from other regions. */
export const PRESS_FEEDS: readonly PressFeed[] = [
  { source: 'France 3 Bretagne', url: 'https://france3-regions.franceinfo.fr/bretagne/finistere/rss' },
  { source: 'France 3 Bretagne', url: 'https://france3-regions.franceinfo.fr/bretagne/cotes-d-armor/rss' },
  { source: 'France 3 Bretagne', url: 'https://france3-regions.franceinfo.fr/bretagne/ille-et-vilaine/rss' },
  { source: 'France 3 Bretagne', url: 'https://france3-regions.franceinfo.fr/bretagne/morbihan/rss' },
  { source: 'France 3 Pays de la Loire', url: 'https://france3-regions.franceinfo.fr/pays-de-la-loire/loire-atlantique/rss' },
  { source: 'Le Télégramme', url: 'https://www.letelegramme.fr/finistere/rss.xml' },
  { source: 'Le Télégramme', url: 'https://www.letelegramme.fr/cotes-d-armor/rss.xml' },
  { source: 'Le Télégramme', url: 'https://www.letelegramme.fr/ille-et-vilaine/rss.xml' },
  { source: 'Le Télégramme', url: 'https://www.letelegramme.fr/morbihan/rss.xml' },
  { source: 'Le Télégramme', url: 'https://www.letelegramme.fr/loire-atlantique/rss.xml' },
  { source: 'actu.fr', url: 'https://actu.fr/bretagne/rss.xml' },
];

export interface Commune {
  insee: string;
  name: string;
  dep: string;
  postcodes: readonly string[];
  lat: number;
  lng: number;
}

/**
 * Lower-case ASCII with every separator removed. The papers disagree on
 * apostrophes — France 3 writes "l-hopital", Le Télégramme writes "cest" — so
 * the only spelling both reduce to is the one with no separators at all.
 */
export function compactSlug(s: string): string {
  return s
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]/g, '');
}

const COMMUNES: Commune[] = BRETAGNE_COMMUNES.map(([insee, name, dep, postcodes, lat, lng]) => ({ insee, name, dep, postcodes, lat, lng }));
const BY_INSEE = new Map(COMMUNES.map(c => [c.insee, c]));

/* Keyed by département as well as name, because six names repeat across the
   five départements — Plouhinec is a commune in both Finistère and Morbihan,
   Le Faouët in both Côtes-d'Armor and Morbihan. Within one département no two
   communes share a key. */
const BY_SLUG = new Map<string, Commune[]>();
for (const c of COMMUNES) {
  const key = `${c.dep}:${compactSlug(c.name)}`;
  const list = BY_SLUG.get(key);
  if (list) list.push(c);
  else BY_SLUG.set(key, [c]);
}

/** The département path segment, as France 3 spells it. */
const DEPARTEMENT_SLUGS: Record<string, string> = {
  'finistere': '29',
  'cotes-d-armor': '22',
  'ille-et-vilaine': '35',
  'morbihan': '56',
  'loire-atlantique': '44',
};

function bySlug(dep: string, slug: string, postcode?: string): Commune | null {
  const candidates = BY_SLUG.get(`${dep}:${compactSlug(slug)}`);
  if (!candidates) return null;
  if (candidates.length === 1) return candidates[0];
  // Two communes of one name in one département: only a postcode tells them apart.
  const matched = postcode ? candidates.filter(c => c.postcodes.includes(postcode)) : [];
  return matched.length === 1 ? matched[0] : null;
}

/** The commune an article's URL names, or null when it names none we can be sure of. */
export function locateArticle(url: string): Commune | null {
  let m = url.match(/^https?:\/\/(?:www\.)?actu\.fr\/[^/]+\/[a-z0-9-]+_(\d{5})\//i);
  if (m) return BY_INSEE.get(m[1]) ?? null;

  m = url.match(/^https?:\/\/www\.letelegramme\.fr\/[a-z-]+\/([a-z0-9-]+)-(\d{5})\//i);
  if (m) {
    const [, slug, postcode] = m;
    // A postcode's first two digits are normally its département, whatever section the paper filed the story under…
    const direct = bySlug(postcode.slice(0, 2), slug, postcode);
    if (direct) return direct;
    // …but not always, so fall back to the one commune carrying both that name and that postcode.
    const key = compactSlug(slug);
    const matches = COMMUNES.filter(c => c.postcodes.includes(postcode) && compactSlug(c.name) === key);
    return matches.length === 1 ? matches[0] : null;
  }

  m = url.match(/^https?:\/\/france3-regions\.franceinfo\.fr\/(?:bretagne|pays-de-la-loire)\/([a-z-]+)\/([a-z0-9-]+)\//i);
  if (m) {
    const dep = DEPARTEMENT_SLUGS[m[1].toLowerCase()];
    return dep ? bySlug(dep, m[2]) : null;
  }
  return null;
}

export interface FeedItem {
  title: string;
  link: string;
  pubDate: string | null;
}

function field(item: string, tag: string): string | null {
  const m = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'));
  if (!m) return null;
  const cdata = m[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata ? cdata[1] : decodeEntities(m[1]);
}

/** Strip markup a title sometimes carries, decode what the markup escaped, and collapse whitespace. */
function plainText(s: string): string {
  return decodeEntities(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

/** The items of an RSS 2.0 feed — split on <item>, the way /api/gdelt reads GDACS. */
export function parseFeedItems(xml: string): FeedItem[] {
  const items: FeedItem[] = [];
  for (const chunk of xml.split(/<item[\s>]/i).slice(1)) {
    const item = chunk.split(/<\/item>/i)[0];
    const link = field(item, 'link')?.trim();
    const title = field(item, 'title');
    if (!link || !title) continue;
    items.push({ title: plainText(title), link, pubDate: field(item, 'pubDate')?.trim() || null });
  }
  return items;
}

export interface PressArticle {
  /** The article URL without query or fragment — also what de-duplicates it across feeds. */
  id: string;
  title: string;
  url: string;
  source: string;
  published: string | null;
  commune: string;
  insee: string;
  dep: string;
  lat: number;
  lng: number;
}

/** Older than this and a story is history rather than news; the feeds rarely reach back that far anyway. */
export const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function buildArticles(
  feeds: readonly { source: string; xml: string }[],
  now: number = Date.now(),
): { articles: PressArticle[]; unlocated: number } {
  const seen = new Set<string>();
  const articles: PressArticle[] = [];
  let unlocated = 0;

  for (const { source, xml } of feeds) {
    for (const item of parseFeedItems(xml)) {
      const url = item.link.split(/[?#]/)[0];
      if (seen.has(url)) continue;
      seen.add(url);

      const t = item.pubDate ? Date.parse(item.pubDate) : NaN;
      if (Number.isFinite(t) && now - t > MAX_AGE_MS) continue;

      const commune = locateArticle(url);
      if (!commune) { unlocated++; continue; }

      articles.push({
        id: url,
        title: item.title,
        url,
        source,
        published: Number.isFinite(t) ? new Date(t).toISOString() : null,
        commune: commune.name,
        insee: commune.insee,
        dep: commune.dep,
        lat: commune.lat,
        lng: commune.lng,
      });
    }
  }

  // Newest first; ISO strings sort chronologically, and undated items fall to the end.
  articles.sort((a, b) => (b.published ?? '').localeCompare(a.published ?? ''));
  return { articles, unlocated };
}
