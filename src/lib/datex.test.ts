import { describe, expect, it } from 'vitest';
import { activeRoadEvents, categorise, datexPublicationTime, parseDatexSituations, sortRoadEvents } from './datex';

/* Fixtures are cut down from real situations in the Bison Futé feed — the
   element nesting, the ns2: prefix, the comment types and the French wording
   are as DIR Ouest publishes them; ids, places and times are made up. */
const comment = (type: string, text: string) =>
  `<ns2:generalPublicComment><ns2:comment><ns2:values><ns2:value lang="fr">${text}</ns2:value></ns2:values></ns2:comment><ns2:commentType>${type}</ns2:commentType></ns2:generalPublicComment>`;
const name = (kind: string, value: string) =>
  `<ns2:name><ns2:descriptor><ns2:values><ns2:value lang="fr">${value}</ns2:value></ns2:values></ns2:descriptor><ns2:tpegOtherPointDescriptorType>${kind}</ns2:tpegOtherPointDescriptorType></ns2:name>`;
const point = (lat: number, lng: number, names = '') =>
  `<ns2:groupOfLocations xsi:type="ns2:Point"><ns2:tpegPointLocation xsi:type="ns2:TpegSimplePoint"><ns2:tpegDirection>westBound</ns2:tpegDirection><ns2:point xsi:type="ns2:TpegNonJunctionPoint"><ns2:pointCoordinates><ns2:latitude>${lat}</ns2:latitude><ns2:longitude>${lng}</ns2:longitude></ns2:pointCoordinates>${names}</ns2:point></ns2:tpegPointLocation></ns2:groupOfLocations>`;
const validity = (start: string, end?: string, status = 'definedByValidityTimeSpec') =>
  `<ns2:validity><ns2:validityStatus>${status}</ns2:validityStatus><ns2:validityTimeSpecification><ns2:overallStartTime>${start}</ns2:overallStartTime>${end ? `<ns2:overallEndTime>${end}</ns2:overallEndTime>` : ''}</ns2:validityTimeSpecification></ns2:validity>`;
const record = (type: string, inner: string) =>
  `<ns2:situationRecord xsi:type="ns2:${type}" id="x-1" version="1"><ns2:source><ns2:sourceIdentification>Direction interdépartementale des routes/DIR Ouest</ns2:sourceIdentification></ns2:source>${inner}</ns2:situationRecord>`;
const situation = (id: string, severity: string, records: string) =>
  `<ns2:situation id="${id}" version="1"><ns2:overallSeverity>${severity}</ns2:overallSeverity><ns2:headerInformation><ns2:confidentiality>noRestriction</ns2:confidentiality></ns2:headerInformation>${records}</ns2:situation>`;
const publication = (body: string, prefix = 'ns2:') =>
  `<?xml version="1.0" encoding="UTF-8"?><soap:Envelope xmlns:soap="http://www.w3.org/2003/05/soap-envelope"><soap:Body><d2LogicalModel xmlns:ns2="http://datex2.eu/schema/2/2_0"><ns2:payloadPublication xsi:type="ns2:SituationPublication" lang="fr"><ns2:publicationTime>2026-09-12T20:13:27.511+02:00</ns2:publicationTime>${body}</ns2:payloadPublication></d2LogicalModel></soap:Body></soap:Envelope>`
    .split('ns2:').join(prefix);

const NOW = Date.parse('2026-09-12T18:00:00Z');

const ACCIDENT = situation('acc', 'high', record('Accident',
  validity('2026-09-12T17:30:00Z')
  + '<ns2:impact><ns2:numberOfLanesRestricted>1</ns2:numberOfLanesRestricted><ns2:originalNumberOfLanes>2</ns2:originalNumberOfLanes></ns2:impact>'
  + comment('locationDescriptor', 'situé 87 m au nord de Châteaulin')
  + comment('locationDescriptor', 'De Brest vers Quimper')
  + comment('locationDescriptor', 'DIR Ouest/District de Brest/CEI de Châteaulin')
  + point(48.19, -4.09, name('townName', 'Châteaulin') + name('linkName', 'N165'))));

const WORKS_WITH_CLOSURE = situation('works', 'medium',
  record('MaintenanceWorks',
    validity('2026-09-10T08:00:00Z', '2026-09-20T17:00:00Z')
    + comment('description', 'La mesure est obligatoire')
    + comment('description', 'Arrêté n° SO041-2')
    + comment('internalNote', 'Équipe B — ne pas diffuser')
    + comment('locationDescriptor', 'situé 74 m à l&apos;est de Loudéac - Trévé')
    + point(48.17, -2.75, name('townName', 'Loudéac') + name('linkName', 'N164')))
  + record('RoadOrCarriagewayOrLaneManagement',
    validity('2026-09-10T08:00:00Z', '2026-09-25T17:00:00Z')
    + '<ns2:roadOrCarriagewayOrLaneManagementType>roadClosed</ns2:roadOrCarriagewayOrLaneManagementType>')
  + record('SpeedManagement',
    validity('2026-09-10T08:00:00Z', '2026-09-25T17:00:00Z')
    + '<ns2:speedManagementType>speedRestrictionInOperation</ns2:speedManagementType><ns2:temporarySpeedLimit>70.0</ns2:temporarySpeedLimit>')
  + record('ReroutingManagement',
    validity('2026-09-10T08:00:00Z', '2026-09-25T17:00:00Z')
    + '<ns2:reroutingManagementType>followLocalDiversion</ns2:reroutingManagementType><ns2:reroutingManagementType>other</ns2:reroutingManagementType>'));

const BREAKDOWN_ROAD_NUMBER_ONLY = situation('breakdown', 'medium', record('VehicleObstruction',
  validity('2026-09-12T17:50:00Z')
  + '<ns2:vehicleObstructionType>brokenDownVehicle</ns2:vehicleObstructionType>'
  + point(47.66, -2.76)
  + '<ns2:linearElement><ns2:roadNumber>N0165</ns2:roadNumber></ns2:linearElement>'));

const ENDED = situation('ended', 'medium', record('ConstructionWorks',
  validity('2025-10-22T09:00:00Z', '2025-10-24T00:00:00Z') + point(48.10, -1.75, name('linkName', 'N24'))));

const NOT_STARTED = situation('future', 'low', record('ConstructionWorks',
  validity('2026-09-14T06:00:00Z', '2026-10-01T17:00:00Z')
  + '<ns2:constructionWorkType>constructionWork</ns2:constructionWorkType>'
  + point(48.10, -1.70, name('linkName', 'N136'))));

const SUSPENDED = situation('suspended', 'medium', record('MaintenanceWorks',
  validity('2026-09-01T06:00:00Z', undefined, 'suspended') + point(48.0, -3.0)));

const NO_POSITION = situation('nowhere', 'medium', record('MaintenanceWorks', validity('2026-09-01T06:00:00Z')));

const FEED = publication([ACCIDENT, WORKS_WITH_CLOSURE, BREAKDOWN_ROAD_NUMBER_ONLY, ENDED, NOT_STARTED, SUSPENDED, NO_POSITION].join(''));

describe('parseDatexSituations', () => {
  const events = parseDatexSituations(FEED);
  const byId = (id: string) => events.find(e => e.id === id)!;

  it('keeps every situation with a position that is not suspended', () => {
    expect(events.map(e => e.id)).toEqual(['acc', 'works', 'breakdown', 'ended', 'future']);
  });

  it('reads an accident the way the popup needs it', () => {
    expect(byId('acc')).toMatchObject({
      category: 'accident',
      severity: 'high',
      road: 'N165',
      town: 'Châteaulin',
      direction: 'De Brest vers Quimper',
      location: 'situé 87 m au nord de Châteaulin',
      operator: 'DIR Ouest/District de Brest/CEI de Châteaulin',
      lanesRestricted: 1,
      lanesTotal: 2,
      end: null,
      source: 'Direction interdépartementale des routes/DIR Ouest',
      lat: 48.19,
      lng: -4.09,
    });
  });

  it('files works that close the road as a closure, and labels what drivers must do', () => {
    const works = byId('works');
    expect(works.category).toBe('closure');
    // "other" has no label and is left out rather than shown raw.
    expect(works.measures).toEqual(['Route fermée', 'Vitesse limitée', 'Déviation locale']);
    expect(works.speedLimit).toBe(70);
  });

  it('shows public comments only, without the boilerplate, with entities decoded', () => {
    const works = byId('works');
    expect(works.details).toEqual(['Arrêté n° SO041-2']);
    expect(works.details.join(' ')).not.toContain('ne pas diffuser');
    expect(works.location).toBe("situé 74 m à l'est de Loudéac - Trévé");
  });

  it("takes the latest end across a situation's records", () => {
    expect(byId('works').end).toBe('2026-09-25T17:00:00.000Z');
  });

  it('falls back to the linear element road number, unpadded as it is signed', () => {
    expect(byId('breakdown')).toMatchObject({ category: 'obstruction', road: 'N165', measures: ['Véhicule en panne'] });
  });

  it('does not depend on the namespace prefix the publisher chose', () => {
    const body = [ACCIDENT, WORKS_WITH_CLOSURE].join('');
    const unprefixed = parseDatexSituations(publication(body, ''));
    expect(unprefixed).toHaveLength(2);
    expect(unprefixed).toEqual(parseDatexSituations(publication(body)));
  });

  it('reads the publication time', () => {
    expect(datexPublicationTime(FEED)).toBe('2026-09-12T20:13:27.511+02:00');
  });
});

describe('activeRoadEvents', () => {
  const active = activeRoadEvents(parseDatexSituations(FEED), NOW);

  it('drops situations that have ended but are still published', () => {
    expect(active.map(e => e.id)).not.toContain('ended');
  });

  it('keeps open-ended situations and flags ones that have not started', () => {
    expect(active.find(e => e.id === 'acc')?.upcoming).toBe(false);
    expect(active.find(e => e.id === 'future')?.upcoming).toBe(true);
  });
});

describe('sortRoadEvents', () => {
  it('puts what a driver must react to first', () => {
    const sorted = sortRoadEvents(activeRoadEvents(parseDatexSituations(FEED), NOW));
    expect(sorted.map(e => e.category)).toEqual(['accident', 'obstruction', 'closure', 'works']);
  });
});

describe('categorise', () => {
  it('ranks an accident above everything it comes with', () => {
    expect(categorise(['Accident', 'RoadOrCarriagewayOrLaneManagement'], ['roadClosed'])).toBe('accident');
  });
  it('treats a speed limit on its own as a restriction, not works', () => {
    expect(categorise(['SpeedManagement'], ['speedRestrictionInOperation'])).toBe('restriction');
  });
  it('has a place for what it does not know', () => {
    expect(categorise(['SomethingNew'], [])).toBe('other');
  });
});

const liveIt = process.env.RUN_LIVE_TESTS === '1' ? it : it.skip;

describe('Bison Futé live feed', () => {
  liveIt('still parses: situations with finite positions and a known category', async () => {
    const res = await fetch('https://tipi.bison-fute.gouv.fr/bison-fute-ouvert/publicationsDIR/Evenementiel-DIR/grt/RRN/content.xml');
    expect(res.ok).toBe(true);
    const events = parseDatexSituations(await res.text());
    expect(events.length).toBeGreaterThan(0);
    for (const e of events) {
      expect(Number.isFinite(e.lat) && Number.isFinite(e.lng)).toBe(true);
      expect(e.category).toMatch(/^(accident|obstruction|closure|weather|works|event|service|restriction|other)$/);
    }
  }, 60_000);
});
