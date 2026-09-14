/**
 * OSIRIS — the Bretagne layers, each described once.
 *
 * A Breton layer is a toggle in the layer panel, a route page.tsx polls, and a
 * source the map draws (lib/bretagne-map). Listing them here means adding one
 * is a single entry rather than edits in three files that have to agree.
 */

export interface BretagneLayer {
  /** The activeLayers key, and the key its data is stored under. */
  key: string;
  label: string;
  description: string;
  url: string;
  /** The array the map draws, taken out of the route's JSON. */
  pick: (json: Record<string, unknown>) => unknown[];
  /** How often page.tsx polls again while the layer is on. */
  refreshMs: number;
}

const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;

export const BRETAGNE_LAYERS: readonly BretagneLayer[] = [
  { key: 'bzh_press', label: 'Presse régionale', description: 'France 3 · Le Télégramme · actu.fr', url: '/api/bretagne/press', pick: j => list(j.articles), refreshMs: 15 * MINUTE },
  { key: 'bzh_roads', label: 'Info route', description: 'DIR Ouest · Bison Futé', url: '/api/bretagne/roads', pick: j => list(j.events), refreshMs: 10 * MINUTE },
  { key: 'bzh_traffic', label: 'Trafic à Rennes', description: 'Bouchons en direct · Rennes Métropole', url: '/api/bretagne/traffic', pick: j => list(j.segments), refreshMs: 3 * MINUTE },
  { key: 'bzh_buses', label: 'Bus STAR', description: 'Bus en service à Rennes', url: '/api/bretagne/buses', pick: j => list(j.buses), refreshMs: 30 * SECOND },
  { key: 'bzh_rivers', label: 'Cours d’eau', description: 'Hauteurs en direct · Hub’Eau', url: '/api/bretagne/rivers', pick: j => list(j.stations), refreshMs: 10 * MINUTE },
  { key: 'bzh_floods', label: 'Vigilance crues', description: 'Tronçons surveillés · Vigicrues', url: '/api/bretagne/floods', pick: j => list(j.sections), refreshMs: 30 * MINUTE },
  { key: 'bzh_tides', label: 'Marées', description: 'Niveau de la mer · Shom', url: '/api/bretagne/tides', pick: j => list(j.gauges), refreshMs: 5 * MINUTE },
  { key: 'bzh_power', label: 'Électricité', description: 'Consommation et imports · RTE', url: '/api/bretagne/power', pick: j => (j.mix ? [j.mix] : []), refreshMs: 15 * MINUTE },
  { key: 'bzh_fuel', label: 'Prix des carburants', description: 'Stations-service · prix en direct', url: '/api/bretagne/fuel', pick: j => list(j.stations), refreshMs: 10 * MINUTE },
  { key: 'bzh_charging', label: 'Bornes de recharge', description: 'Véhicules électriques · IRVE', url: '/api/bretagne/charging', pick: j => list(j.stations), refreshMs: 12 * HOUR },
  { key: 'bzh_radars', label: 'Radars fixes', description: 'Radars automatiques · data.gouv', url: '/api/bretagne/radars', pick: j => list(j.radars), refreshMs: 12 * HOUR },
];

/** Every Bretagne layer starts on: Brittany is what this deployment is for. */
export function bretagneLayerDefaults(): Record<string, boolean> {
  return Object.fromEntries(BRETAGNE_LAYERS.map(layer => [layer.key, true]));
}
