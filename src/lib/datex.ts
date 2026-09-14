import { decodeEntities } from './xmlText';

/**
 * OSIRIS — DATEX II road situations, as Bison Futé publishes them.
 *
 * Source: the "Bison Futé ouvert" events feed (tipi.bison-fute.gouv.fr) — the
 * roadworks, closures, accidents and restrictions the DIR road authorities
 * declare on France's non-concessioned national network. In Brittany that is
 * nearly every main road: the N12, N164, N165 and N24 are free dual
 * carriageways run by DIR Ouest, not toll motorways, so this one feed covers
 * them.
 *
 * DATEX II is a deep SOAP document, but a situation is self-contained and
 * this reads a dozen fields from each, so it is split and matched the way
 * /api/gdelt reads GDACS rather than pulled through an XML library the project
 * does not otherwise depend on. Namespace prefixes are matched loosely (the
 * feed uses `ns2:` today) because a prefix is the publisher's choice, not part
 * of the schema.
 */

export type RoadCategory =
  | 'accident' | 'obstruction' | 'closure' | 'weather' | 'works'
  | 'event' | 'service' | 'restriction' | 'other';

export interface RoadEvent {
  id: string;
  category: RoadCategory;
  /** DATEX overallSeverity: lowest · low · medium · high · highest (or unknown). */
  severity: string | null;
  /** The road as signed — "N165" — when the situation names one. */
  road: string | null;
  town: string | null;
  /** "De Rennes vers Brest". */
  direction: string | null;
  /** "situé 74 m à l'est de Loudéac - Trévé". */
  location: string | null;
  /** The unit that declared it — "DIR Ouest/District de Rennes/CEI de Rennes". */
  operator: string | null;
  /** What the situation asks of drivers, in French: "Route fermée", "Déviation locale"… */
  measures: string[];
  /** Public free-text comments, internal notes excluded. */
  details: string[];
  speedLimit: number | null;
  lanesRestricted: number | null;
  lanesTotal: number | null;
  start: string | null;
  /** Latest end across the situation's records; null when any record is open-ended. */
  end: string | null;
  /** Declared, but not started yet. Only meaningful after activeRoadEvents. */
  upcoming: boolean;
  source: string | null;
  lat: number;
  lng: number;
}

const P = '(?:[\\w-]+:)?';
const tagRe = (name: string, flags = '') => new RegExp(`<${P}${name}\\b[^>]*>([\\s\\S]*?)</${P}${name}>`, flags);
const first = (s: string, name: string): string | null => s.match(tagRe(name))?.[1].trim() ?? null;
const all = (s: string, name: string): string[] => [...s.matchAll(tagRe(name, 'g'))].map(m => m[1].trim());

/* The DATEX "…Type" elements that say what a record is doing. Read by name so
   that tpegDirection, commentType and the rest never leak into `measures`. */
const SUBTYPE_TAGS = [
  'accidentType', 'vehicleObstructionType', 'obstructionType', 'animalPresenceType',
  'environmentalObstructionType', 'infrastructureDamageType', 'poorEnvironmentType',
  'nonWeatherRelatedRoadConditionType', 'weatherRelatedRoadConditionType',
  'roadMaintenanceType', 'constructionWorkType', 'roadOrCarriagewayOrLaneManagementType',
  'reroutingManagementType', 'speedManagementType', 'generalNetworkManagementType',
  'roadsideServiceDisruptionType', 'publicEventType', 'disturbanceActivityType', 'abnormalTrafficType',
];
const SUBTYPE_RE = new RegExp(`<${P}(?:${SUBTYPE_TAGS.join('|')})>(\\w+)</`, 'g');

/* Only values that tell a driver something get a label; the rest ("other",
   and enum values not seen on the Breton network) are left out rather than
   shown as raw camelCase. */
const MEASURE_LABELS: Record<string, string> = {
  roadClosed: 'Route fermée',
  carriagewayClosures: 'Chaussée fermée',
  laneClosures: 'Voie fermée',
  narrowLanes: 'Voies rétrécies',
  contraflow: 'Basculement de circulation',
  singleAlternateLineTraffic: 'Circulation alternée',
  doNotUseExit: 'Sortie fermée',
  doNotUseEntry: 'Accès fermé',
  useExit: 'Sortie obligatoire',
  followLocalDiversion: 'Déviation locale',
  followDiversionSigns: 'Suivre la déviation',
  speedRestrictionInOperation: 'Vitesse limitée',
  overtakingBan: 'Dépassement interdit',
  serviceAreaClosed: 'Aire de service fermée',
  brokenDownVehicle: 'Véhicule en panne',
  vehicleOnFire: 'Véhicule en feu',
  abandonedVehicle: 'Véhicule abandonné',
  obstructionOnTheRoad: 'Obstacle sur la chaussée',
  shedLoad: 'Perte de chargement',
  animalsOnTheRoad: 'Animaux sur la chaussée',
  fallenTrees: 'Arbres tombés',
  flooding: 'Inondation',
  constructionWork: 'Travaux',
};

/** "The measure is mandatory" — true of every measure, so it says nothing in a popup. */
const BOILERPLATE = /^la mesure est obligatoire\.?$/i;

/**
 * What a driver has to deal with, most urgent first. A closure outranks the
 * works that caused it, which is why subtypes are read before record types.
 */
export function categorise(types: Iterable<string>, subtypes: Iterable<string>): RoadCategory {
  const t = new Set(types);
  const st = new Set(subtypes);
  const any = (names: string[]) => names.some(n => t.has(n));

  if (t.has('Accident')) return 'accident';
  if (any(['VehicleObstruction', 'GeneralObstruction', 'AnimalPresenceObstruction', 'EnvironmentalObstruction',
    'InfrastructureDamageObstruction', 'NonWeatherRelatedRoadConditions', 'AbnormalTraffic'])) return 'obstruction';
  if (st.has('roadClosed') || st.has('carriagewayClosures')) return 'closure';
  if (any(['WeatherRelatedRoadConditions', 'PoorEnvironmentConditions'])) return 'weather';
  if (any(['MaintenanceWorks', 'ConstructionWorks'])) return 'works';
  if (any(['PublicEvent', 'DisturbanceActivity'])) return 'event';
  if (t.has('RoadsideServiceDisruption')) return 'service';
  if (any(['SpeedManagement', 'RoadOrCarriagewayOrLaneManagement', 'ReroutingManagement', 'GeneralNetworkManagement',
    'GeneralInstructionOrMessageToRoadUsers', 'OperatorAction'])) return 'restriction';
  return 'other';
}

export const CATEGORY_ORDER: readonly RoadCategory[] =
  ['accident', 'obstruction', 'closure', 'weather', 'works', 'event', 'service', 'restriction', 'other'];

const SEVERITY_ORDER = ['highest', 'high', 'medium', 'low', 'lowest'];

/** "N0165" → "N165": linearElement road numbers are zero-padded, road signs are not. */
function signedRoad(roadNumber: string | null): string | null {
  const m = roadNumber?.match(/^([A-Z]+)0*(\d\w*)$/);
  return m ? `${m[1]}${m[2]}` : roadNumber;
}

function numberOrNull(s: string | null): number | null {
  const n = s === null ? NaN : Number(s);
  return Number.isFinite(n) ? n : null;
}

function readSituation(s: string): RoadEvent | null {
  const id = s.match(/^\s*id="([^"]+)"/)?.[1];
  const lat = numberOrNull(first(s, 'latitude'));
  const lng = numberOrNull(first(s, 'longitude'));
  if (!id || lat === null || lng === null || (lat === 0 && lng === 0)) return null;

  const records = s.split(new RegExp(`<${P}situationRecord\\s`)).slice(1);
  if (!records.length) return null;

  const types = new Set<string>();
  const subtypes: string[] = [];
  let start: number | null = null;
  let end: number | null = null;
  let openEnded = false;
  let allSuspended = true;

  for (const r of records) {
    const type = r.match(/^\s*xsi:type="(?:[\w-]+:)?(\w+)"/)?.[1];
    if (type) types.add(type);
    for (const m of r.matchAll(SUBTYPE_RE)) if (!subtypes.includes(m[1])) subtypes.push(m[1]);

    if (first(r, 'validityStatus') !== 'suspended') allSuspended = false;
    const st = Date.parse(first(r, 'overallStartTime') ?? '');
    const en = Date.parse(first(r, 'overallEndTime') ?? '');
    if (Number.isFinite(st)) start = start === null ? st : Math.min(start, st);
    if (Number.isFinite(en)) end = end === null ? en : Math.max(end, en);
    else openEnded = true;
  }
  // A suspended situation is on file but not in force.
  if (allSuspended) return null;

  let direction: string | null = null;
  let location: string | null = null;
  let operator: string | null = null;
  const details: string[] = [];
  for (const block of all(s, 'generalPublicComment')) {
    const kind = first(block, 'commentType');
    // Internal notes are the operator's working notes; they ride along in the feed but are not written for drivers.
    if (kind === 'internalNote') continue;
    for (const raw of all(block, 'value')) {
      const text = decodeEntities(raw).trim();
      if (!text) continue;
      if (kind === 'locationDescriptor') {
        if (/^de .+ vers .+/i.test(text)) direction ??= text;
        else if (/^dir\b/i.test(text)) operator ??= text;
        else if (/^(situé|point particulier)/i.test(text)) location ??= text;
      } else if (!BOILERPLATE.test(text) && !details.includes(text)) {
        details.push(text);
      }
    }
  }

  let road: string | null = null;
  let town: string | null = null;
  for (const name of all(s, 'name')) {
    const value = first(name, 'value');
    if (!value) continue;
    const kind = first(name, 'tpegOtherPointDescriptorType');
    if (kind === 'linkName') road ??= decodeEntities(value);
    else if (kind === 'townName') town ??= decodeEntities(value);
  }
  road ??= signedRoad(first(s, 'roadNumber'));

  const measures = [...new Set(subtypes.map(v => MEASURE_LABELS[v]).filter((v): v is string => Boolean(v)))];
  const source = first(s, 'sourceIdentification');

  return {
    id,
    category: categorise(types, subtypes),
    severity: first(s, 'overallSeverity'),
    road,
    town,
    direction,
    location,
    operator,
    measures,
    details,
    speedLimit: numberOrNull(first(s, 'temporarySpeedLimit')),
    lanesRestricted: numberOrNull(first(s, 'numberOfLanesRestricted')),
    lanesTotal: numberOrNull(first(s, 'originalNumberOfLanes')),
    start: start === null ? null : new Date(start).toISOString(),
    end: openEnded || end === null ? null : new Date(end).toISOString(),
    upcoming: false,
    source: source === null ? null : decodeEntities(source),
    lat,
    lng,
  };
}

/** Every locatable situation in a DATEX II SituationPublication. */
export function parseDatexSituations(xml: string): RoadEvent[] {
  const events: RoadEvent[] = [];
  for (const chunk of xml.split(new RegExp(`<${P}situation\\s`)).slice(1)) {
    const event = readSituation(chunk.split(new RegExp(`</${P}situation>`))[0]);
    if (event) events.push(event);
  }
  return events;
}

export function datexPublicationTime(xml: string): string | null {
  return first(xml, 'publicationTime');
}

/**
 * Drop what has already ended and flag what has not begun. The feed keeps
 * finished situations on file — a lane closure that ended in October 2025 was
 * still being published in September 2026 — so "published" is not "current".
 */
export function activeRoadEvents(events: readonly RoadEvent[], now: number = Date.now()): RoadEvent[] {
  return events
    .filter(e => e.end === null || Date.parse(e.end) > now)
    .map(e => ({ ...e, upcoming: e.start !== null && Date.parse(e.start) > now }));
}

/** Most urgent category first, then most severe, then soonest to clear. */
export function sortRoadEvents(events: readonly RoadEvent[]): RoadEvent[] {
  const rank = (list: readonly string[], v: string | null) => {
    const i = v === null ? -1 : list.indexOf(v);
    return i === -1 ? list.length : i;
  };
  const endOf = (e: RoadEvent) => (e.end === null ? Infinity : Date.parse(e.end));
  return [...events].sort((a, b) =>
    rank(CATEGORY_ORDER, a.category) - rank(CATEGORY_ORDER, b.category)
    || rank(SEVERITY_ORDER, a.severity) - rank(SEVERITY_ORDER, b.severity)
    || endOf(a) - endOf(b));
}
