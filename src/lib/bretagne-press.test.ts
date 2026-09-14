import { describe, expect, it } from 'vitest';
import { BRETAGNE_COMMUNES } from './bretagne-communes.generated';
import { PRESS_FEEDS, buildArticles, compactSlug, locateArticle, parseFeedItems } from './bretagne-press';
import { inBretagne } from './bretagne-bounds';

const DEP_SLUG: Record<string, string> = {
  '29': 'finistere', '22': 'cotes-d-armor', '35': 'ille-et-vilaine', '56': 'morbihan', '44': 'loire-atlantique',
};

/* How each paper writes a commune into a URL, as observed in their feeds:
   France 3 turns an apostrophe into a hyphen ("l-hopital"), Le Télégramme
   drops it ("cest"). */
const accentless = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/œ/g, 'oe');
const france3Slug = (s: string) => accentless(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const telegrammeSlug = (s: string) => accentless(s).replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

describe('the commune register', () => {
  it('covers the five départements', () => {
    expect([...new Set(BRETAGNE_COMMUNES.map(r => r[2]))].sort()).toEqual(['22', '29', '35', '44', '56']);
    expect(BRETAGNE_COMMUNES.length).toBeGreaterThan(1300);
  });
});

describe('compactSlug', () => {
  it("reduces both papers' spellings of a name to one key", () => {
    expect(compactSlug("L'Hôpital-Camfrout")).toBe('lhopitalcamfrout');
    expect(compactSlug('l-hopital-camfrout')).toBe('lhopitalcamfrout');
    expect(compactSlug('lhopital-camfrout')).toBe('lhopitalcamfrout');
    expect(compactSlug('Plœuc')).toBe('ploeuc');
  });
});

describe('locateArticle', () => {
  it('reads the INSEE code actu.fr puts in its URLs', () => {
    expect(locateArticle('https://actu.fr/bretagne/saint-malo_35288/la-lutte-nest-pas-terminee_64782296.html'))
      .toMatchObject({ name: 'Saint-Malo', insee: '35288', dep: '35' });
  });

  it("reads Le Télégramme's slug and postcode", () => {
    expect(locateArticle('https://www.letelegramme.fr/finistere/clohars-fouesnant-29950/a-clohars-fouesnant-une-disparition-7116466.php'))
      .toMatchObject({ name: 'Clohars-Fouesnant', dep: '29' });
  });

  it("reads France 3's département and commune, Loire-Atlantique included", () => {
    expect(locateArticle('https://france3-regions.franceinfo.fr/bretagne/cotes-d-armor/saint-brieuc/la-rocade-sud-3415994.html'))
      .toMatchObject({ name: 'Saint-Brieuc', dep: '22' });
    expect(locateArticle('https://france3-regions.franceinfo.fr/pays-de-la-loire/loire-atlantique/saint-nazaire/une-marche-3415952.html'))
      .toMatchObject({ name: 'Saint-Nazaire', dep: '44' });
  });

  it('tells apart communes that share a name across départements', () => {
    expect(locateArticle('https://france3-regions.franceinfo.fr/bretagne/finistere/plouhinec/article-1.html')?.insee).toBe('29197');
    expect(locateArticle('https://france3-regions.franceinfo.fr/bretagne/morbihan/plouhinec/article-1.html')?.insee).toBe('56169');
    expect(locateArticle('https://www.letelegramme.fr/morbihan/le-faouet-56320/article-1.php')?.insee).toBe('56057');
  });

  it('does not guess when the URL names no commune', () => {
    for (const url of [
      // A town in the headline is not a location: this is a sailing race, filed under the region.
      'https://france3-regions.franceinfo.fr/bretagne/voile-paul-meilhat-remporte-a-lorient-la-premiere-edition-3414962.html',
      'https://france3-regions.franceinfo.fr/bretagne/finistere/l-hopital-meurt-des-actions-symboliques-3413189.html',
      'https://france3-regions.franceinfo.fr/nouvelle-aquitaine/charente-maritime/la-rochelle/article-1.html',
      'https://france3-regions.franceinfo.fr/bretagne/finistere/atlantide/article-1.html',
      'https://www.ouest-france.fr/bretagne/brest-29200/article-1',
    ]) {
      expect(locateArticle(url), url).toBeNull();
    }
  });

  it("finds every commune in the register through each paper's URL shape", () => {
    const misses: string[] = [];
    for (const [insee, communeName, dep, postcodes] of BRETAGNE_COMMUNES) {
      const urls = [
        `https://actu.fr/bretagne/${telegrammeSlug(communeName)}_${insee}/article_1.html`,
        `https://france3-regions.franceinfo.fr/bretagne/${DEP_SLUG[dep]}/${france3Slug(communeName)}/article-1.html`,
        ...(postcodes[0] ? [`https://www.letelegramme.fr/${DEP_SLUG[dep]}/${telegrammeSlug(communeName)}-${postcodes[0]}/article-1.php`] : []),
      ];
      for (const url of urls) if (locateArticle(url)?.insee !== insee) misses.push(url);
    }
    expect(misses).toEqual([]);
  });
});

const RSS = (items: string) =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Canal</title><link>https://example.org/</link>${items}</channel></rss>`;

describe('parseFeedItems', () => {
  it('reads CDATA and entity-escaped titles alike, and skips items without a link', () => {
    const items = parseFeedItems(RSS(
      '<item><title><![CDATA[À Clohars-Fouesnant, une disparition inquiétante]]></title><pubDate>Sat, 12 Sep 2026 16:47:42 +0000</pubDate>'
      + '<link>https://www.letelegramme.fr/finistere/clohars-fouesnant-29950/a-1.php</link></item>'
      + '<item><title>Routes. &quot;Ça fait trop longtemps&quot;, l&#039;étude</title>'
      + '<link>https://france3-regions.franceinfo.fr/bretagne/cotes-d-armor/saint-brieuc/r-1.html</link><pubDate>Sat, 12 Sep 2026 16:57:52 +0200</pubDate></item>'
      + '<item><title>Sans lien</title></item>',
    ));
    expect(items).toEqual([
      {
        title: 'À Clohars-Fouesnant, une disparition inquiétante',
        link: 'https://www.letelegramme.fr/finistere/clohars-fouesnant-29950/a-1.php',
        pubDate: 'Sat, 12 Sep 2026 16:47:42 +0000',
      },
      {
        title: 'Routes. "Ça fait trop longtemps", l\'étude',
        link: 'https://france3-regions.franceinfo.fr/bretagne/cotes-d-armor/saint-brieuc/r-1.html',
        pubDate: 'Sat, 12 Sep 2026 16:57:52 +0200',
      },
    ]);
  });
});

describe('buildArticles', () => {
  const NOW = Date.parse('2026-09-12T18:00:00Z');
  const item = (title: string, link: string, pubDate: string) =>
    `<item><title>${title}</title><link>${link}</link><pubDate>${pubDate}</pubDate></item>`;
  const brest = 'https://france3-regions.franceinfo.fr/bretagne/finistere/brest/un-marin-perd-la-vie-3415808.html';

  const { articles, unlocated } = buildArticles([
    {
      source: 'France 3 Bretagne',
      xml: RSS(
        item('Plus ancien', 'https://actu.fr/bretagne/saint-malo_35288/a_1.html', 'Fri, 11 Sep 2026 08:00:00 +0200')
        + item('Un marin perd la vie', brest, 'Sat, 12 Sep 2026 15:00:00 +0200'),
      ),
    },
    {
      source: 'France 3 Bretagne',
      xml: RSS(
        item('Un marin perd la vie', `${brest}?utm_source=rss`, 'Sat, 12 Sep 2026 15:00:00 +0200')
        + item('Toute la région', 'https://france3-regions.franceinfo.fr/bretagne/et-si-la-bretagne-basculait-3412631.html', 'Sat, 12 Sep 2026 12:00:00 +0200')
        + item('Trop vieux', 'https://actu.fr/bretagne/saint-malo_35288/b_2.html', 'Sat, 29 Aug 2026 08:00:00 +0200'),
      ),
    },
  ], NOW);

  it('keeps one copy of an article two feeds carry', () => {
    expect(articles.filter(a => a.url === brest)).toHaveLength(1);
  });

  it('counts what it could not place and drops what is more than a week old', () => {
    expect(unlocated).toBe(1);
    expect(articles.map(a => a.title)).not.toContain('Trop vieux');
  });

  it('lists newest first, with its commune attached', () => {
    expect(articles.map(a => a.title)).toEqual(['Un marin perd la vie', 'Plus ancien']);
    expect(articles[0]).toMatchObject({ commune: 'Brest', insee: '29019', dep: '29', published: '2026-09-12T13:00:00.000Z' });
  });
});

describe('PRESS_FEEDS', () => {
  it('only lists papers whose URLs locateArticle can read', () => {
    for (const feed of PRESS_FEEDS) {
      expect(feed.url).toMatch(/^https:\/\/(france3-regions\.franceinfo\.fr|www\.letelegramme\.fr|actu\.fr)\//);
    }
  });
});

const liveIt = process.env.RUN_LIVE_TESTS === '1' ? it : it.skip;

describe('regional press live feeds', () => {
  liveIt('still place articles on the peninsula', async () => {
    const feeds = await Promise.all(PRESS_FEEDS.filter(f => !f.url.includes('letelegramme.fr')).map(async f => ({
      source: f.source,
      xml: await (await fetch(f.url)).text(),
    })));
    const { articles } = buildArticles(feeds);
    expect(articles.length).toBeGreaterThan(0);
    for (const a of articles) expect(inBretagne(a.lat, a.lng), a.url).toBe(true);
  }, 60_000);
});
