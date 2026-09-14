import type { Map as MlMap, MapLayerMouseEvent } from 'maplibre-gl';
import type { PressArticle } from './bretagne-press';
import type { RoadEvent } from './datex';
import type { RiverReading } from './bretagne-rivers';
import { VIGILANCE, type FloodSection } from './vigicrues';
import type { TideReading } from './shom-tides';
import type { PowerMix } from './eco2mix';
import type { TrafficSegment } from './rennes-traffic';
import type { BusPosition } from './star-transit';
import type { FuelStation } from './bretagne-fuel';
import type { ChargingStation } from './bretagne-charging';
import type { Radar } from './bretagne-radars';

/**
 * OSIRIS — how the Bretagne layers are drawn, and what their popups say.
 *
 * Kept out of OsirisMap so the Breton feature reads in one place: the layers
 * the map adds, the GeoJSON each API payload becomes, and the popups. OsirisMap
 * only calls in, at the points marked "Bretagne" there. Popup text is French:
 * every Breton source publishes in French.
 */

/** activeLayers key → map source id. */
export const BRETAGNE_SOURCE_BY_KEY: Readonly<Record<string, string>> = {
  bzh_floods: 'bzh-floods',
  bzh_traffic: 'bzh-traffic',
  bzh_rivers: 'bzh-rivers',
  bzh_tides: 'bzh-tides',
  bzh_buses: 'bzh-buses',
  bzh_roads: 'bzh-roads',
  bzh_press: 'bzh-press',
  bzh_power: 'bzh-power',
  bzh_fuel: 'bzh-fuel',
  bzh_charging: 'bzh-charging',
  bzh_radars: 'bzh-radars',
};

export const BRETAGNE_SOURCES: string[] = Object.values(BRETAGNE_SOURCE_BY_KEY);

/** activeLayers key → the map layers it shows and hides. */
export const BRETAGNE_LAYER_IDS: Readonly<Record<string, string[]>> = {
  bzh_floods: ['bzh-floods-line'],
  bzh_traffic: ['bzh-traffic-line'],
  bzh_rivers: ['bzh-rivers-dots', 'bzh-rivers-label'],
  bzh_tides: ['bzh-tides-dots', 'bzh-tides-label'],
  bzh_buses: ['bzh-buses-dots', 'bzh-buses-label'],
  bzh_roads: ['bzh-roads-halo', 'bzh-roads-dots', 'bzh-roads-label'],
  bzh_press: ['bzh-press-glow', 'bzh-press-dots', 'bzh-press-label'],
  bzh_power: ['bzh-power-dot', 'bzh-power-label'],
  bzh_fuel: ['bzh-fuel-dots', 'bzh-fuel-label'],
  bzh_charging: ['bzh-charging-dots', 'bzh-charging-label'],
  bzh_radars: ['bzh-radars-dots', 'bzh-radars-label'],
};

/** The layers a click is meant for: the dots and lines, not their halos or labels. */
export const BRETAGNE_CLICKABLE: string[] = [
  'bzh-floods-line', 'bzh-traffic-line', 'bzh-rivers-dots', 'bzh-tides-dots',
  'bzh-buses-dots', 'bzh-roads-dots', 'bzh-press-dots', 'bzh-power-dot',
  'bzh-fuel-dots', 'bzh-charging-dots', 'bzh-radars-dots',
];

/* Road events, by what a driver has to do about them — the order lib/datex ranks them in. */
export const ROAD_STYLE: Readonly<Record<string, readonly [label: string, color: string]>> = {
  accident: ['Accident', '#FF1744'],
  obstruction: ['Obstacle', '#FF6D00'],
  closure: ['Route fermée', '#E040FB'],
  weather: ['Conditions météo', '#40C4FF'],
  works: ['Travaux', '#FFC400'],
  event: ['Événement', '#B388FF'],
  service: ['Service perturbé', '#90A4AE'],
  restriction: ['Restriction', '#FFE57F'],
  other: ['Info route', '#B0BEC5'],
};

const PRESS_BLUE = '#4FC3F7';
const TIDE_CYAN = '#18FFFF';
const POWER_YELLOW = '#FFEA00';
const STAR_RED = '#E4002B';
const RADAR_RED = '#FF5252';
const RIVER_COLOR: Readonly<Record<string, string>> = { rising: '#FF7043', falling: '#00BFA5', steady: '#2979FF', unknown: '#90A4AE' };
const TIDE_ARROW: Readonly<Record<string, string>> = { rising: '▲', falling: '▼', steady: '◆' };

/** Cheapest third green, middle amber, dearest third red; grey when a station has no such fuel. */
function fuelColor(rank: number | null): string {
  if (rank === null) return '#90A4AE';
  return rank < 1 / 3 ? '#00E676' : rank < 2 / 3 ? '#FFC400' : '#FF3D3D';
}

/** Charging power tiers: normal, accelerated, rapid, ultra-rapid. */
function chargingColor(kw: number | null): string {
  if (kw === null) return '#90A4AE';
  if (kw >= 150) return '#D500F9';
  if (kw >= 50) return '#2979FF';
  if (kw >= 22) return '#00E5FF';
  return '#00E676';
}

/**
 * Where the regional power figures are pinned: the middle of the peninsula.
 * They describe the whole region, and the popup says so.
 */
export const POWER_ANCHOR: [lng: number, lat: number] = [-2.93, 48.2];

const decimal = (n: number, digits = 2) => n.toLocaleString('fr-FR', { maximumFractionDigits: digits });
const whole = (n: number) => Math.round(n).toLocaleString('fr-FR');

// ── Map layers ──

export function addBretagneLayers(map: MlMap): void {
  // Lines first, so every dot sits above the river or street it belongs to.
  map.addLayer({ id: 'bzh-floods-line', type: 'line', source: 'bzh-floods', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: {
    'line-color': ['get', 'color'],
    'line-width': ['interpolate', ['linear'], ['zoom'], 6, ['get', 'width'], 12, ['*', 2, ['get', 'width']]],
    'line-opacity': ['get', 'opacity'],
  }});
  map.addLayer({ id: 'bzh-traffic-line', type: 'line', source: 'bzh-traffic', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: {
    'line-color': ['get', 'color'],
    'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.5, 13, 4, 16, 7],
    'line-opacity': 0.9,
  }});

  map.addLayer({ id: 'bzh-rivers-dots', type: 'circle', source: 'bzh-rivers', paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 6, 3, 10, 5, 13, 7],
    'circle-color': ['get', 'color'], 'circle-opacity': 0.95,
    'circle-stroke-width': 1, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-rivers-label', type: 'symbol', source: 'bzh-rivers', minzoom: 10, layout: {
    'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Open Sans Regular'],
    'text-offset': [0, 1.4], 'text-allow-overlap': false,
  }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': '#000', 'text-halo-width': 1 }});

  map.addLayer({ id: 'bzh-tides-dots', type: 'circle', source: 'bzh-tides', paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 10, 7],
    'circle-color': TIDE_CYAN, 'circle-opacity': 0.9,
    'circle-stroke-width': 1.5, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-tides-label', type: 'symbol', source: 'bzh-tides', minzoom: 7, layout: {
    'text-field': ['get', 'label'], 'text-size': 10, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.6], 'text-allow-overlap': false,
  }, paint: { 'text-color': TIDE_CYAN, 'text-halo-color': '#000', 'text-halo-width': 1 }});

  // City-level layers wait for a city-level zoom, so the regional view stays readable.
  map.addLayer({ id: 'bzh-buses-dots', type: 'circle', source: 'bzh-buses', minzoom: 10, paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2.5, 13, 5, 16, 7],
    'circle-color': STAR_RED, 'circle-stroke-width': 1, 'circle-stroke-color': '#FFFFFF',
  }});
  map.addLayer({ id: 'bzh-buses-label', type: 'symbol', source: 'bzh-buses', minzoom: 12, layout: {
    'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.2], 'text-allow-overlap': false,
  }, paint: { 'text-color': '#FFFFFF', 'text-halo-color': STAR_RED, 'text-halo-width': 1.2 }});

  map.addLayer({ id: 'bzh-roads-halo', type: 'circle', source: 'bzh-roads', paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 7, 9, 12, 13, 18],
    'circle-color': ['get', 'color'], 'circle-opacity': 0.14, 'circle-blur': 0.8,
  }});
  map.addLayer({ id: 'bzh-roads-dots', type: 'circle', source: 'bzh-roads', paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 3.5, 9, 5.5, 13, 8],
    'circle-color': ['get', 'color'], 'circle-opacity': 0.95,
    'circle-stroke-width': 1.2, 'circle-stroke-color': '#0B0D17', 'circle-stroke-opacity': 0.9,
  }});
  map.addLayer({ id: 'bzh-roads-label', type: 'symbol', source: 'bzh-roads', minzoom: 9, layout: {
    'text-field': ['coalesce', ['get', 'road'], ''], 'text-size': 9, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.5], 'text-allow-overlap': false,
  }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': '#000', 'text-halo-width': 1, 'text-opacity': 0.9 }});

  /* Press: articles are placed by the commune their URL names, so every Rennes
     story lands on the same centroid. Stacked, all but the top one would be
     unclickable; one dot per commune, sized by the count, keeps each reachable. */
  map.addLayer({ id: 'bzh-press-glow', type: 'circle', source: 'bzh-press', paint: {
    'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 9, 5, 14, 20, 22],
    'circle-color': PRESS_BLUE, 'circle-opacity': 0.08, 'circle-blur': 1,
  }});
  map.addLayer({ id: 'bzh-press-dots', type: 'circle', source: 'bzh-press', paint: {
    'circle-radius': ['interpolate', ['linear'], ['get', 'count'], 1, 4, 3, 6, 8, 9, 20, 13],
    'circle-color': PRESS_BLUE, 'circle-opacity': 0.85,
    'circle-stroke-width': 1.5, 'circle-stroke-color': PRESS_BLUE, 'circle-stroke-opacity': 0.35,
  }});
  map.addLayer({ id: 'bzh-press-label', type: 'symbol', source: 'bzh-press', minzoom: 7, layout: {
    'text-field': ['get', 'commune'], 'text-size': 9, 'text-font': ['Open Sans Regular'],
    'text-offset': [0, 1.8], 'text-max-width': 12, 'text-allow-overlap': false,
  }, paint: { 'text-color': PRESS_BLUE, 'text-halo-color': '#000', 'text-halo-width': 1, 'text-opacity': 0.85 }});

  map.addLayer({ id: 'bzh-power-dot', type: 'circle', source: 'bzh-power', paint: {
    'circle-radius': 9, 'circle-color': POWER_YELLOW, 'circle-opacity': 0.9,
    'circle-stroke-width': 2, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-power-label', type: 'symbol', source: 'bzh-power', layout: {
    'text-field': ['get', 'label'], 'text-size': 11, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.9], 'text-allow-overlap': true,
  }, paint: { 'text-color': POWER_YELLOW, 'text-halo-color': '#000', 'text-halo-width': 1.2 }});

  // Point-dense city-and-road layers wait for a closer zoom so the regional view stays legible.
  map.addLayer({ id: 'bzh-fuel-dots', type: 'circle', source: 'bzh-fuel', minzoom: 8, paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 3, 12, 6, 16, 9],
    'circle-color': ['get', 'color'], 'circle-opacity': 0.92,
    'circle-stroke-width': 1, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-fuel-label', type: 'symbol', source: 'bzh-fuel', minzoom: 11, layout: {
    'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.3], 'text-allow-overlap': false,
  }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': '#000', 'text-halo-width': 1 }});

  map.addLayer({ id: 'bzh-charging-dots', type: 'circle', source: 'bzh-charging', minzoom: 8, paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 12, 5, 16, 8],
    'circle-color': ['get', 'color'], 'circle-opacity': 0.9,
    'circle-stroke-width': 1, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-charging-label', type: 'symbol', source: 'bzh-charging', minzoom: 12, layout: {
    'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.3], 'text-allow-overlap': false,
  }, paint: { 'text-color': ['get', 'color'], 'text-halo-color': '#000', 'text-halo-width': 1 }});

  map.addLayer({ id: 'bzh-radars-dots', type: 'circle', source: 'bzh-radars', minzoom: 7, paint: {
    'circle-radius': ['interpolate', ['linear'], ['zoom'], 7, 3, 11, 5, 15, 8],
    'circle-color': RADAR_RED, 'circle-opacity': 0.9,
    'circle-stroke-width': 1.2, 'circle-stroke-color': '#0B0D17',
  }});
  map.addLayer({ id: 'bzh-radars-label', type: 'symbol', source: 'bzh-radars', minzoom: 11, layout: {
    'text-field': ['get', 'label'], 'text-size': 9, 'text-font': ['Open Sans Bold'],
    'text-offset': [0, 1.3], 'text-allow-overlap': false,
  }, paint: { 'text-color': RADAR_RED, 'text-halo-color': '#000', 'text-halo-width': 1 }});
}

// ── API payload → GeoJSON ──

type Feature = GeoJSON.Feature;

const point = (lng: number, lat: number, properties: Record<string, unknown>): Feature =>
  ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties });

const multiLine = (coordinates: [number, number][][], properties: Record<string, unknown>): Feature =>
  ({ type: 'Feature', geometry: { type: 'MultiLineString', coordinates }, properties });

function pressFeatures(articles: readonly PressArticle[]): Feature[] {
  const byCommune = new Map<string, { commune: string; lat: number; lng: number; articles: Pick<PressArticle, 'title' | 'url' | 'source' | 'published'>[] }>();
  for (const a of articles) {
    let group = byCommune.get(a.insee);
    if (!group) {
      group = { commune: a.commune, lat: a.lat, lng: a.lng, articles: [] };
      byCommune.set(a.insee, group);
    }
    // The API sends newest first, so each commune's list keeps that order.
    group.articles.push({ title: a.title, url: a.url, source: a.source, published: a.published });
  }
  return [...byCommune.values()].map(g => point(g.lng, g.lat, {
    commune: g.commune, count: g.articles.length,
    // Arrays travel as JSON strings: MapLibre flattens nested feature properties.
    articles: JSON.stringify(g.articles),
  }));
}

const roadFeature = (ev: RoadEvent): Feature => point(ev.lng, ev.lat, {
  category: ev.category, color: (ROAD_STYLE[ev.category] ?? ROAD_STYLE.other)[1],
  road: ev.road, town: ev.town, direction: ev.direction, location: ev.location,
  operator: ev.operator, source: ev.source,
  speedLimit: ev.speedLimit, lanesRestricted: ev.lanesRestricted, lanesTotal: ev.lanesTotal,
  start: ev.start, end: ev.end, upcoming: ev.upcoming,
  measures: JSON.stringify(ev.measures ?? []), details: JSON.stringify(ev.details ?? []),
});

const trafficFeature = (s: TrafficSegment): Feature => multiLine([s.line], {
  status: s.status, color: s.status === 'congested' ? '#FF1744' : '#FF9100',
  road: s.road, speedKmh: s.speedKmh, limitKmh: s.limitKmh,
});

const busFeature = (b: BusPosition): Feature => point(b.lng, b.lat, {
  line: b.line, label: b.line ?? '', destination: b.destination, gap: b.scheduleGapSeconds,
});

const riverFeature = (r: RiverReading): Feature => point(r.lng, r.lat, {
  name: r.name, code: r.code, dep: r.dep, heightM: r.heightM, observedAt: r.observedAt,
  change: r.changeCmPerHour, trend: r.trend,
  color: RIVER_COLOR[r.trend ?? 'unknown'], label: `${decimal(r.heightM)} m`,
});

const floodFeature = (s: FloodSection): Feature => multiLine(s.lines, {
  name: s.name, level: s.level, color: VIGILANCE[s.level].color,
  // Green sections stay faint: they are the normal state, and drawn bold they would hide the ones that are not.
  width: s.level === 1 ? 1.5 : s.level === 2 ? 3 : s.level === 3 ? 4 : 5,
  opacity: s.level === 1 ? 0.45 : 0.95,
});

const tideFeature = (t: TideReading): Feature => point(t.lng, t.lat, {
  name: t.name, levelM: t.levelM, trend: t.trend, observedAt: t.observedAt,
  lowest: t.lowest, highest: t.highest, meanLevel: t.meanLevel,
  label: `${decimal(t.levelM)} m${t.trend ? ` ${TIDE_ARROW[t.trend]}` : ''}`,
});

const powerFeature = (m: PowerMix): Feature => point(POWER_ANCHOR[0], POWER_ANCHOR[1], {
  label: `⚡ ${whole(m.consumptionMW)} MW`, mix: JSON.stringify(m),
});

/* Stations are coloured by where their diesel price sits across the region, so the
   cheapest tank stands out — the rank is computed once over the whole set. */
function fuelFeatures(stations: readonly FuelStation[]): Feature[] {
  const diesel = stations.map(s => s.prices.gazole).filter((n): n is number => n !== null);
  const min = diesel.length ? Math.min(...diesel) : 0;
  const max = diesel.length ? Math.max(...diesel) : 0;
  const span = max - min;
  return stations.map(s => {
    const g = s.prices.gazole;
    const rank = g === null ? null : span > 0 ? (g - min) / span : 0;
    const shown = g ?? s.prices.e10 ?? s.prices.sp95 ?? s.prices.sp98 ?? null;
    return point(s.lng, s.lat, {
      town: s.town, address: s.address, cp: s.cp, updatedAt: s.updatedAt,
      prices: JSON.stringify(s.prices), color: fuelColor(rank),
      label: shown === null ? '' : decimal(shown, 3),
    });
  });
}

const chargingFeature = (s: ChargingStation): Feature => point(s.lng, s.lat, {
  name: s.name, operator: s.operator, address: s.address, points: s.points,
  maxPowerKW: s.maxPowerKW, access: s.access, updatedAt: s.updatedAt,
  color: chargingColor(s.maxPowerKW),
  label: s.maxPowerKW === null ? '' : `${whole(s.maxPowerKW)} kW`,
});

const radarFeature = (r: Radar): Feature => point(r.lng, r.lat, {
  type: r.type, road: r.road, place: r.place, direction: r.direction,
  speedCar: r.speedCar, speedTruck: r.speedTruck, installed: r.installed,
  label: r.speedCar === null ? '' : String(r.speedCar),
});

/** The features one layer draws from its API payload (the array BRETAGNE_LAYERS picks). */
export function bretagneFeatures(key: string, payload: unknown): Feature[] {
  if (!Array.isArray(payload)) return [];
  switch (key) {
    case 'bzh_press': return pressFeatures(payload as PressArticle[]);
    case 'bzh_roads': return (payload as RoadEvent[]).map(roadFeature);
    case 'bzh_traffic': return (payload as TrafficSegment[]).map(trafficFeature);
    case 'bzh_buses': return (payload as BusPosition[]).map(busFeature);
    case 'bzh_rivers': return (payload as RiverReading[]).map(riverFeature);
    case 'bzh_floods': return (payload as FloodSection[]).map(floodFeature);
    case 'bzh_tides': return (payload as TideReading[]).map(tideFeature);
    case 'bzh_power': return (payload as PowerMix[]).map(powerFeature);
    case 'bzh_fuel': return fuelFeatures(payload as FuelStation[]);
    case 'bzh_charging': return (payload as ChargingStation[]).map(chargingFeature);
    case 'bzh_radars': return (payload as Radar[]).map(radarFeature);
    default: return [];
  }
}

// ── Popups ──

/** The popup helpers OsirisMap already has, passed in so escaping is done exactly as everywhere else. */
export interface PopupKit {
  popup: (lngLat: [number, number], html: string) => void;
  pStyle: string;
  htmlEsc: (s: unknown) => string;
  urlSafe: (s: unknown) => string;
}

type Props = Record<string, unknown>;

const numberOf = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

function parseJson<T>(v: unknown, fallback: T): T {
  try { return JSON.parse(String(v)) as T; } catch { return fallback; }
}

/** "30 mars, 06:00" — with the year when it is not this one, so a 2028 end date does not read as next March. */
export function frenchWhen(iso: unknown, now: Date = new Date()): string | null {
  const t = Date.parse(String(iso));
  if (!Number.isFinite(t)) return null;
  const otherYear = new Date(t).getFullYear() !== now.getFullYear();
  return new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: 'short', ...(otherYear ? { year: 'numeric' as const } : {}), hour: '2-digit', minute: '2-digit' });
}

/** "il y a 12 min", "il y a 3 h", "il y a 2 j". */
export function frenchAgo(iso: unknown, now: number = Date.now()): string {
  const t = Date.parse(String(iso));
  if (!Number.isFinite(t)) return '';
  const minutes = Math.max(1, Math.round((now - t) / 60000));
  if (minutes < 60) return `il y a ${minutes} min`;
  if (minutes < 1440) return `il y a ${Math.round(minutes / 60)} h`;
  return `il y a ${Math.round(minutes / 1440)} j`;
}

function bind(map: MlMap, layer: string, kit: PopupKit, render: (p: Props, e: MapLayerMouseEvent) => string | null) {
  map.on('click', layer, (e: MapLayerMouseEvent) => {
    const feature = e.features?.[0];
    if (!feature) return;
    const html = render((feature.properties ?? {}) as Props, e);
    if (!html) return;
    // A point opens on the point; a line opens where it was clicked.
    const at: [number, number] = feature.geometry.type === 'Point'
      ? (feature.geometry.coordinates as [number, number])
      : [e.lngLat.lng, e.lngLat.lat];
    kit.popup(at, html);
  });
}

export function bindBretagnePopups(map: MlMap, kit: PopupKit): void {
  const esc = kit.htmlEsc;
  const row = (key: string, value: string | null) => value
    ? `<div style="font-size:9px;color:#8A8880;margin-top:3px;">${esc(key)} <span style="color:#E8E6E0;">${esc(value)}</span></div>`
    : '';
  const card = (color: string, titleHtml: string, bodyHtml: string, footer: string, extraStyle = '') =>
    `<div style="${kit.pStyle}border:1px solid ${color}4d;max-width:340px;${extraStyle}">
      <div style="color:${color};font-size:12px;font-weight:700;margin-bottom:6px;">${titleHtml}</div>
      ${bodyHtml}
      <div style="font-size:8px;color:#5C5A54;margin-top:8px;letter-spacing:0.06em;">${esc(footer)}</div>
    </div>`;

  bind(map, 'bzh-roads-dots', kit, p => {
    const [label, color] = ROAD_STYLE[String(p.category)] ?? ROAD_STYLE.other;
    const upcoming = p.upcoming === true || p.upcoming === 'true';
    const measures = parseJson<string[]>(p.measures, []);
    const details = parseJson<string[]>(p.details, []);
    const lanesRestricted = numberOf(p.lanesRestricted);
    const lanesTotal = numberOf(p.lanesTotal);
    const speed = numberOf(p.speedLimit);
    const where = [p.town, p.direction].filter(Boolean).map(String).join(' — ');
    return card(color,
      `${esc(label)}${p.road ? ` · ${esc(p.road)}` : ''}${upcoming ? ' <span style="font-size:8px;letter-spacing:0.1em;opacity:0.8;">À VENIR</span>' : ''}`,
      `${where ? `<div style="font-size:10px;color:#E8E6E0;margin-bottom:6px;line-height:1.4;">${esc(where)}</div>` : ''}
       ${measures.length ? `<div style="font-size:9px;color:${color};margin-bottom:4px;line-height:1.4;">${measures.map(esc).join(' · ')}</div>` : ''}
       ${row('Lieu', p.location ? String(p.location) : null)}
       ${row('Vitesse', speed ? `${speed} km/h` : null)}
       ${row('Voies fermées', lanesRestricted && lanesTotal ? `${lanesRestricted} sur ${lanesTotal}` : null)}
       ${upcoming ? row('Début', frenchWhen(p.start)) : ''}
       ${row('Fin prévue', frenchWhen(p.end))}
       ${details.map(d => `<div style="font-size:9px;color:#aaa;margin-top:4px;line-height:1.4;white-space:pre-line;">${esc(d)}</div>`).join('')}`,
      String(p.operator || p.source || 'Bison Futé'));
  });

  bind(map, 'bzh-press-dots', kit, p => {
    const articles = parseJson<{ title: string; url: string; source: string; published: string | null }[]>(p.articles, []);
    const SHOWN = 8;
    const items = articles.slice(0, SHOWN).map(a => `<a href="${kit.urlSafe(a.url)}" target="_blank" rel="noopener noreferrer" style="display:block;text-decoration:none;padding:6px 0;border-top:1px solid rgba(255,255,255,0.06);">
        <div style="font-size:10px;color:#E8E6E0;line-height:1.35;">${esc(a.title)}</div>
        <div style="font-size:8px;color:${PRESS_BLUE};margin-top:2px;letter-spacing:0.06em;">${esc(a.source)}${a.published ? ` · ${esc(frenchAgo(a.published))}` : ''}</div>
      </a>`).join('');
    const more = articles.length > SHOWN ? `<div style="font-size:8px;color:#5C5A54;margin-top:6px;">+ ${articles.length - SHOWN} de plus</div>` : '';
    return card(PRESS_BLUE,
      `📰 ${esc(p.commune)} <span style="color:#8A8880;font-weight:400;font-size:9px;">· ${articles.length} article${articles.length > 1 ? 's' : ''}</span>`,
      items + more, 'Presse régionale', 'max-height:380px;overflow-y:auto;max-width:360px;');
  });

  bind(map, 'bzh-traffic-line', kit, p => {
    const congested = p.status === 'congested';
    const speed = numberOf(p.speedKmh);
    const limit = numberOf(p.limitKmh);
    return card(congested ? '#FF1744' : '#FF9100', congested ? 'Trafic saturé' : 'Trafic dense',
      `${row('Voie', p.road ? String(p.road) : null)}
       ${row('Vitesse mesurée', speed === null ? null : `${speed} km/h${limit ? ` (limite ${limit})` : ''}`)}`,
      'Rennes Métropole · état du trafic en temps réel');
  });

  bind(map, 'bzh-buses-dots', kit, p => {
    const gap = numberOf(p.gap);
    return card(STAR_RED, `🚌 Bus ${esc(p.line ?? '')}`,
      `${row('Direction', p.destination ? String(p.destination) : null)}
       ${row('Écart à l’horaire', gap === null ? null : `${gap > 0 ? '+' : ''}${gap} s`)}`,
      'STAR · position en temps réel');
  });

  bind(map, 'bzh-rivers-dots', kit, p => {
    const height = numberOf(p.heightM);
    const change = numberOf(p.change);
    const trend = p.trend === 'rising' ? 'en hausse' : p.trend === 'falling' ? 'en baisse' : p.trend === 'steady' ? 'stable' : null;
    return card(String(p.color || RIVER_COLOR.unknown), `💧 ${esc(p.name)}`,
      `${row('Hauteur d’eau', height === null ? null : `${decimal(height)} m`)}
       ${row('Évolution', change === null ? trend : `${change > 0 ? '+' : ''}${decimal(change, 1)} cm/h${trend ? ` (${trend})` : ''}`)}
       ${row('Mesure', p.observedAt ? frenchAgo(p.observedAt) : null)}`,
      `Hub’Eau · station ${String(p.code ?? '')}`);
  });

  bind(map, 'bzh-floods-line', kit, p => {
    const level = numberOf(p.level) as 1 | 2 | 3 | 4 | null;
    const vigilance = level && VIGILANCE[level];
    if (!vigilance) return null;
    return card(vigilance.color, `Vigilance crues · ${esc(p.name)}`,
      `<div style="font-size:10px;color:#E8E6E0;line-height:1.4;">${esc(vigilance.label)}</div>`,
      'Vigicrues · dernier bulletin');
  });

  bind(map, 'bzh-tides-dots', kit, p => {
    const level = numberOf(p.levelM);
    const lowest = numberOf(p.lowest);
    const highest = numberOf(p.highest);
    const tide = p.trend === 'rising' ? 'montante' : p.trend === 'falling' ? 'descendante' : p.trend === 'steady' ? 'étale' : null;
    return card(TIDE_CYAN, `🌊 ${esc(p.name)}`,
      `${row('Niveau de la mer', level === null ? null : `${decimal(level)} m`)}
       ${row('Marée', tide)}
       ${row('Plus basse / plus haute mer astronomique', lowest !== null && highest !== null ? `${decimal(lowest)} m / ${decimal(highest)} m` : null)}
       ${row('Mesure', p.observedAt ? frenchAgo(p.observedAt) : null)}`,
      'Shom · marégraphe REFMAR · hauteurs au-dessus du zéro hydrographique');
  });

  bind(map, 'bzh-power-dot', kit, p => {
    const mix = parseJson<PowerMix | null>(p.mix, null);
    if (!mix) return null;
    const g = mix.generationMW;
    const local = g.thermal + g.nuclear + g.wind + g.solar + g.hydro + g.bioenergy + g.batteryDischarge;
    const imports = mix.netImportMW;
    const share = mix.importShare === null ? null : Math.round(Math.abs(mix.importShare) * 100);
    const sources: [string, number][] = [
      ['Thermique', g.thermal], ['Éolien', g.wind], ['Solaire', g.solar], ['Hydraulique', g.hydro],
      ['Bioénergies', g.bioenergy], ['Batteries', g.batteryDischarge], ['Nucléaire', g.nuclear],
    ];
    return card(POWER_YELLOW, '⚡ Électricité en Bretagne',
      `${row('Consommation', `${whole(mix.consumptionMW)} MW`)}
       ${row('Production régionale', `${whole(local)} MW`)}
       ${row(imports !== null && imports < 0 ? 'Exportations nettes' : 'Importations nettes', imports === null ? null : `${whole(Math.abs(imports))} MW${share === null ? '' : ` (${share} % de la consommation)`}`)}
       <div style="margin-top:6px;">${sources.filter(([, mw]) => mw > 0).map(([name, mw]) => row(name, `${whole(mw)} MW`)).join('')}</div>
       ${row('Relevé', frenchWhen(mix.at))}`,
      'RTE · éCO2mix régional temps réel · chiffres pour toute la région');
  });

  bind(map, 'bzh-fuel-dots', kit, p => {
    const prices = parseJson<Record<string, number | null>>(p.prices, {});
    const FUELS: [key: string, label: string][] = [
      ['gazole', 'Gazole'], ['e10', 'SP95-E10'], ['sp95', 'SP95'], ['sp98', 'SP98'], ['e85', 'E85'], ['gplc', 'GPLc'],
    ];
    const lines = FUELS
      .filter(([k]) => numberOf(prices[k]) !== null)
      .map(([k, label]) => row(label, `${decimal(prices[k] as number, 3)} €`))
      .join('');
    const where = [p.address, p.cp].filter(Boolean).map(String).join(' · ');
    return card(String(p.color || '#90A4AE'), `⛽ ${esc(p.town || 'Station-service')}`,
      `${lines || '<div style="font-size:9px;color:#8A8880;">Aucun prix publié</div>'}
       ${where ? `<div style="font-size:9px;color:#8A8880;margin-top:5px;">${esc(where)}</div>` : ''}
       ${row('Mise à jour', p.updatedAt ? frenchAgo(p.updatedAt) : null)}`,
      'DGCCRF · prix des carburants (flux instantané)');
  });

  bind(map, 'bzh-charging-dots', kit, p => {
    const power = numberOf(p.maxPowerKW);
    const points = numberOf(p.points);
    return card(String(p.color || '#90A4AE'), `🔌 ${esc(p.name || 'Borne de recharge')}`,
      `${row('Puissance max', power === null ? null : `${whole(power)} kW`)}
       ${row('Points de charge', points === null ? null : String(points))}
       ${row('Accès', p.access ? String(p.access) : null)}
       ${row('Exploitant', p.operator ? String(p.operator) : null)}
       ${row('Adresse', p.address ? String(p.address) : null)}
       ${row('Mise à jour', p.updatedAt ? frenchWhen(p.updatedAt) : null)}`,
      'IRVE · fichier consolidé (ODRE) · Licence Ouverte');
  });

  bind(map, 'bzh-radars-dots', kit, p => {
    const car = numberOf(p.speedCar);
    const truck = numberOf(p.speedTruck);
    return card(RADAR_RED, `📷 ${esc(p.type || 'Radar automatique')}`,
      `${row('Route', p.road ? String(p.road) : null)}
       ${row('Commune', p.place ? String(p.place) : null)}
       ${row('Direction', p.direction ? String(p.direction) : null)}
       ${row('Vitesse VL', car === null ? null : `${car} km/h`)}
       ${row('Vitesse PL', truck === null ? null : `${truck} km/h`)}
       ${row('Installé le', frenchWhen(p.installed))}`,
      'Radars automatiques · data.gouv.fr · Licence Ouverte');
  });
}
