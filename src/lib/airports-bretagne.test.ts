import { describe, expect, it } from 'vitest';
import { lookupAirport, nearestAirport } from './airports';

/* Nantes was the only airport west of Bordeaux in the table, so ADS-B traffic
   into Brest, Rennes, Lorient, Quimper, Dinard and Landivisiau fell through to
   lookupAirportAsync's remote fallback — which does not answer
   (api.adsbdb.com/v0/airport returns "unknown endpoint: /v0/airport/LFRB").
   A miss there is silent: the flight keeps its bare ICAO code and never gets a
   position, so the gap looks like "no traffic" rather than "no data". These
   assertions are what stops the six rows being dropped or mistyped again. */
describe('Brittany airports', () => {
  const BRITTANY = [
    { icao: 'LFRB', iata: 'BES', city: 'Brest' },
    { icao: 'LFRN', iata: 'RNS', city: 'Rennes' },
    { icao: 'LFRH', iata: 'LRT', city: 'Lorient' },
    { icao: 'LFRQ', iata: 'UIP', city: 'Quimper' },
    { icao: 'LFRD', iata: 'DNR', city: 'Dinard' },
    { icao: 'LFRJ', iata: 'LDV', city: 'Landivisiau' },
  ];

  it('resolves by ICAO and by IATA, on the peninsula', () => {
    for (const { icao, iata, city } of BRITTANY) {
      const byIcao = lookupAirport(icao);
      expect(byIcao, `${icao} is missing`).not.toBeNull();
      expect(lookupAirport(iata), `${iata} is missing`).not.toBeNull();
      expect(byIcao!.city).toBe(city);
      // Coordinates are from OurAirports; this only catches a row gone wrong.
      expect(byIcao!.lat).toBeGreaterThan(47);
      expect(byIcao!.lat).toBeLessThan(49);
      expect(byIcao!.lng).toBeLessThan(-1);
    }
  });

  it('is what nearestAirport picks over Brest and Rennes', () => {
    expect(nearestAirport(48.4479, -4.4185, 25)?.icao).toBe('LFRB');
    expect(nearestAirport(48.0695, -1.7348, 25)?.icao).toBe('LFRN');
  });
});
