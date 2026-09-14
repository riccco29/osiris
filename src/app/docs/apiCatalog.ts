/**
 * ═══════════════════════════════════════════════════════════════
 *  OSIRIS — API Catalog
 *  Machine-readable description of every public route under /api.
 *  Kept in sync by hand with src/app/api/ * /route.ts
 * ═══════════════════════════════════════════════════════════════
 */

export type HttpMethod = 'GET' | 'POST';

export interface ApiParam {
  name: string;
  required?: boolean;
  desc: string;
  example?: string;
}

export interface ApiEndpoint {
  /** Path relative to the deployment origin, e.g. `/api/flights` */
  path: string;
  method: HttpMethod | HttpMethod[];
  summary: string;
  /** Query-string parameters (GET) */
  params?: ApiParam[];
  /** Top-level keys present on a 2xx response */
  returns: string[];
  /** Free-form notes: caching, auth, upstream source, failure modes */
  notes?: string;
  /** Environment variables the route reads */
  env?: string[];
  /** Pretty-printed JSON request body, for POST routes */
  bodyExample?: string;
  /** True when the route needs a credential the docs cannot supply */
  requiresAuth?: boolean;
}

/** Stable DOM id / deep-link anchor for an endpoint. */
export function endpointId(ep: ApiEndpoint): string {
  const method = Array.isArray(ep.method) ? ep.method[0] : ep.method;
  return `ep-${method}-${ep.path.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '')}`.toLowerCase();
}

/** Example request URL with required params filled from their documented examples. */
export function sampleUrl(ep: ApiEndpoint, origin = ''): string {
  const qs = (ep.params || [])
    .filter(p => p.required || p.example)
    .map(p => `${p.name}=${encodeURIComponent((p.example || '').split(' | ')[0] || 'value')}`)
    .join('&');
  return `${origin}${ep.path}${qs ? `?${qs}` : ''}`;
}

export interface ApiGroup {
  id: string;
  title: string;
  blurb: string;
  endpoints: ApiEndpoint[];
}

export const API_GROUPS: ApiGroup[] = [
  {
    id: 'system',
    title: 'Système',
    blurb: 'Disponibilité et compteurs agrégés. Peut être interrogé par la supervision.',
    endpoints: [
      {
        path: '/api/health',
        method: 'GET',
        summary: 'Sonde de disponibilité. Ne contacte aucun flux amont, donc reste rapide sous charge.',
        returns: ['status', 'platform', 'version', 'uptime', 'timestamp', 'endpoints'],
        notes: '`status` est la chaîne littérale `operational`. `uptime` est la durée de fonctionnement du processus en secondes.',
      },
      {
        path: '/api/stats',
        method: 'GET',
        summary:
          'Interroge les flux lourds en parallèle et ne renvoie que les compteurs — environ 100 octets au lieu de 10 Mo de GeoJSON.',
        returns: ['stats', 'timestamp'],
        notes:
          '`stats` contains `flights`, `sats`, `cctv`, `weather`, `nuclear`, `incidents`. Cached `s-maxage=30, stale-while-revalidate=60`, so 10k concurrent dashboard boots collapse into one upstream fetch per minute.',
      },
    ],
  },
  {
    id: 'aviation-space',
    title: 'Aviation et espace',
    blurb: 'Aéronefs, objets orbitaux et héliophysique.',
    endpoints: [
      {
        path: '/api/flights',
        method: 'GET',
        summary: 'Aéronefs ADS-B en direct, regroupés par catégorie.',
        returns: ['commercial_flights', 'private_flights', 'private_jets', 'military_flights', 'source'],
        notes:
          'Keyless via adsb.lol. Each bucket is an array; sum them for a total. `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` are reserved for higher rate limits and are not required.',
      },
      {
        path: '/api/satellites',
        method: 'GET',
        summary: 'Objets orbitaux suivis, positions dérivées des TLE.',
        returns: ['satellites', 'total', 'category_counts', 'raw_count', 'timestamp'],
        notes: 'Source : celestrak.org. `category_counts` ventile l’ensemble par type de mission.',
      },
      {
        path: '/api/space-weather',
        method: 'GET',
        summary: 'Conditions géomagnétiques et activité des éruptions solaires (NOAA SWPC).',
        returns: [
          'kp_index',
          'kp_timestamp',
          'storm_level',
          'storm_color',
          'solar_flares',
          'alerts',
          'timestamp',
        ],
        notes: '`storm_color` est une couleur hexadécimale que l’interface affiche directement ; aucun tableau de correspondance de gravité n’est requis.',
      },
    ],
  },
  {
    id: 'earth',
    title: 'Terre et environnement',
    blurb: 'Flux sismiques, incendies, atmosphériques et imagerie orbitale.',
    endpoints: [
      {
        path: '/api/earthquakes',
        method: 'GET',
        summary: 'Événements sismiques récents (flux USGS).',
        returns: ['earthquakes', 'total', 'timestamp'],
        notes: 'M2.5+ sur les dernières 24 h. Chaque événement porte `magnitude`, `place`, `depth`, `time`, `tsunami`, `alert`.',
      },
      {
        path: '/api/fires',
        method: 'GET',
        summary: 'Foyers d’incendie actifs (NASA FIRMS).',
        returns: ['fires', 'total', 'source', 'timestamp'],
        env: ['FIRMS_API_KEY'],
        notes: 'Utilise par défaut le CSV FIRMS sans clé ; la clé ne sert que si vous passez à l’API par zone.',
      },
      {
        path: '/api/weather',
        method: 'GET',
        summary: 'Phénomènes météo extrêmes et événements naturels (NASA EONET).',
        returns: ['events', 'total', 'timestamp'],
      },
      {
        path: '/api/air-quality',
        method: 'GET',
        summary: 'Relevés de qualité de l’air des stations au sol.',
        returns: ['stations', 'total', 'timestamp'],
      },
      {
        path: '/api/radar',
        method: 'GET',
        summary: 'Signalements de brouillage GPS et de pannes de navigation.',
        returns: ['outages', 'total', 'source', 'timestamp'],
      },
      {
        path: '/api/sentinel',
        method: 'GET',
        summary: 'Scènes d’imagerie satellite Sentinel couvrant un point.',
        params: [
          { name: 'lat', required: true, desc: 'Latitude du point d’intérêt.', example: '51.5072' },
          { name: 'lng', required: true, desc: 'Longitude du point d’intérêt.', example: '-0.1276' },
          { name: 'radius', desc: 'Rayon de recherche en kilomètres.', example: '50' },
          { name: 'days', desc: 'Profondeur de recherche, en jours.', example: '30' },
        ],
        returns: ['scenes', 'timestamp'],
      },
    ],
  },
  {
    id: 'geopolitical',
    title: 'Géopolitique',
    blurb: 'Zones de conflit, lignes de front, flux d’événements et risque par pays.',
    endpoints: [
      {
        path: '/api/conflicts',
        method: 'GET',
        summary: 'Zones de conflit actives, croisées avec les signalements d’incidents en direct.',
        returns: [
          'zones',
          'activeWarzones',
          'liveEvents',
          'totalZones',
          'totalLiveEvents',
          'sources',
          'refreshInterval',
          'timestamp',
        ],
        notes: '`refreshInterval` est l’intervalle d’interrogation recommandé par le serveur, en millisecondes — respectez-le plutôt que d’en coder un en dur.',
      },
      {
        path: '/api/frontlines',
        method: 'GET',
        summary: 'Géométrie des lignes de front des théâtres actifs.',
        returns: ['frontlines', 'timestamp'],
      },
      {
        path: '/api/gdelt',
        method: 'GET',
        summary: 'Événements mondiaux géocodés (projet GDELT).',
        returns: ['events', 'total', 'source', 'timestamp'],
      },
      {
        path: '/api/country-risk',
        method: 'GET',
        summary: 'Score de risque par pays, avec l’état des séances de marché.',
        returns: ['countries', 'exchanges', 'open_exchanges', 'total_exchanges', 'timestamp'],
      },
      {
        path: '/api/region-dossier',
        method: 'GET',
        summary: 'Synthèse de renseignement composite pour un point de la carte — le panneau derrière un clic droit.',
        params: [
          { name: 'lat', required: true, desc: 'Latitude de la région.', example: '48.3794' },
          { name: 'lng', required: true, desc: 'Longitude de la région.', example: '31.1656' },
        ],
        returns: ['coordinates', '…dossier sections'],
      },
    ],
  },
  {
    id: 'media-markets',
    title: 'Médias et marchés',
    blurb: 'Agrégation d’actualités, flux de diffusion en direct et instruments financiers.',
    endpoints: [
      {
        path: '/api/news',
        method: 'GET',
        summary: 'Actualités OSINT agrégées.',
        returns: ['news', 'total', 'timestamp'],
      },
      {
        path: '/api/live-news',
        method: 'GET',
        summary: 'Flux de diffusion 24/7 regroupés par catégorie.',
        returns: ['feeds', 'categories', 'total', 'timestamp'],
      },
      {
        path: '/api/bretagne/press',
        method: 'GET',
        summary: 'Presse régionale bretonne (France 3, Le Télégramme, actu.fr), chaque article placé sur sa commune.',
        returns: ['articles', 'total', 'unlocated', 'sources', 'failed_feeds', 'timestamp'],
        notes: 'Located from the commune the article URL names — INSEE code, slug + postcode, or slug within a département. Articles whose URL names no commune are counted in `unlocated`, never pinned to a guess. Each feed is cached 15 min; Le Télégramme feeds are fetched 3 s apart.',
      },
      {
        path: '/api/markets',
        method: 'GET',
        summary: 'Actions du secteur de la défense et matières premières.',
        returns: ['stocks', 'timestamp'],
      },
      {
        path: '/api/crypto',
        method: 'GET',
        summary: 'Cours au comptant des actifs affichés dans le bandeau d’état.',
        returns: ['…price series'],
      },
      {
        path: '/api/scm-suppliers',
        method: 'GET',
        summary: 'Fournisseurs de la chaîne d’approvisionnement avec indicateurs de criticité.',
        returns: ['suppliers', 'total', 'critical_count', 'timestamp'],
      },
    ],
  },
  {
    id: 'surveillance',
    title: 'Surveillance et infrastructures',
    blurb: 'Réseaux de caméras, infrastructures fixes, trafic maritime et proxys de tuiles/flux.',
    endpoints: [
      {
        path: '/api/bretagne/roads',
        method: 'GET',
        summary: 'Travaux, fermetures, accidents et restrictions en cours sur les routes nationales de Bretagne (DIR Ouest).',
        returns: ['events', 'total', 'by_category', 'source', 'published', 'timestamp'],
        notes: 'Bison Futé DATEX II feed, cached 5 min. Situations that have ended are dropped; ones not yet started carry `upcoming: true`. Operator internal notes are never returned.',
      },
      {
        path: '/api/bretagne/traffic',
        method: 'GET',
        summary: 'Sections routières chargées et congestionnées sur Rennes Métropole, en direct.',
        returns: ['segments', 'total', 'network', 'measured', 'source', 'timestamp'],
        notes: 'Rennes Métropole "état du trafic en temps réel" (ODbL), cached 2 min. Free-flowing and unmeasured sections are left out.',
      },
      {
        path: '/api/bretagne/buses',
        method: 'GET',
        summary: 'Bus STAR de Rennes en service voyageurs, avec ligne, destination et écart à l’horaire.',
        returns: ['buses', 'total', 'source', 'timestamp'],
        notes: 'STAR open data (ODbL), cached 20 s. Parked and depot-bound buses are left out.',
      },
      {
        path: '/api/bretagne/rivers',
        method: 'GET',
        summary: 'Hauteur d’eau à chaque station hydrométrique des cinq départements bretons, avec sa tendance sur la dernière heure.',
        returns: ['stations', 'total', 'rising', 'source', 'timestamp'],
        notes: "Hub'Eau hydrométrie. Station register cached a day, heights 10 min. Stations silent for 3 h are left out.",
      },
      {
        path: '/api/bretagne/floods',
        method: 'GET',
        summary: 'Niveau de vigilance crues de chaque tronçon surveillé par Vigicrues en Bretagne.',
        returns: ['sections', 'total', 'highest_level', 'published', 'source', 'timestamp'],
        notes: 'Vigicrues InfoVigiCru (Etalab licence), cached 15 min. Levels: 1 green, 2 yellow, 3 orange, 4 red.',
      },
      {
        path: '/api/bretagne/tides',
        method: 'GET',
        summary: 'Niveau de la mer aux marégraphes bretons, minute par minute, avec le sens de la marée.',
        returns: ['gauges', 'total', 'skipped_without_chart_datum', 'source', 'timestamp'],
        notes: 'Shom REFMAR (Etalab licence). Gauges whose zero is not chart datum are left out. Gauge metadata cached a day, readings 5 min.',
      },
      {
        path: '/api/bretagne/power',
        method: 'GET',
        summary: "Électricité en Bretagne : consommation, production régionale par source et importations nettes.",
        returns: ['mix', 'source', 'timestamp'],
        notes: 'RTE éCO2mix régional temps réel via ODRÉ (Etalab licence), cached 10 min. Figures cover the whole region.',
      },
      {
        path: '/api/bretagne/fuel',
        method: 'GET',
        summary: 'Prix des carburants aux stations-service des cinq départements bretons, mis à jour au fil de la journée.',
        returns: ['stations', 'total', 'source', 'timestamp'],
        notes: 'DGCCRF « prix des carburants — flux instantané » via data.economie.gouv.fr (Licence Ouverte v2.0), cached 10 min. Coordinates come from the geom field, not the non-WGS84 latitude/longitude columns.',
      },
      {
        path: '/api/bretagne/charging',
        method: 'GET',
        summary: 'Bornes de recharge pour véhicules électriques en Bretagne, une par station avec sa puissance maximale.',
        returns: ['stations', 'total', 'source', 'timestamp'],
        notes: 'Fichier IRVE consolidé via ODRE (Licence Ouverte v2.0), cached a day. The source lists one row per point de charge with inverted lon/lat labels; both are handled server-side.',
      },
      {
        path: '/api/bretagne/radars',
        method: 'GET',
        summary: 'Radars automatiques fixes des cinq départements bretons.',
        returns: ['radars', 'total', 'source', 'timestamp'],
        notes: 'Dataset « radars automatiques » de data.gouv.fr (Licence Ouverte v2.0), cached a day. Static reference data (unchanged since 2018); a few sign-flipped source coordinates are dropped.',
      },
      {
        path: '/api/cctv/skaping',
        method: 'GET',
        summary: "L’image actuelle d’une webcam Skaping.",
        params: [{ name: 'path', required: true, desc: 'The camera path OpenCCTV lists as skaping://…', example: 'saint-malo/intra-muros' }],
        returns: ['image/jpeg'],
        notes: "Reads the camera's public page for its latest capture (page cached 5 min, frames kept) and passes the image through, so the browser never contacts Skaping.",
      },
      {
        path: '/api/cctv',
        method: 'GET',
        summary: 'Réseaux de caméras publiques, filtrables par région ou par rayon.',
        params: [
          { name: 'region', desc: 'Restreindre à une région de fournisseur nommée.', example: 'london' },
          { name: 'lat', desc: 'Latitude pour une recherche par rayon.', example: '51.5072' },
          { name: 'lng', desc: 'Longitude pour une recherche par rayon.', example: '-0.1276' },
          { name: 'radius', desc: 'Rayon en kilomètres. Nécessite `lat` et `lng`.', example: '25' },
        ],
        returns: ['cameras', 'regions', 'total', 'timestamp'],
      },
      {
        path: '/api/cctv/stream-status',
        method: 'GET',
        summary: 'Vérifie qu’un flux de caméra est joignable avant que le lecteur ne s’y engage.',
        params: [{ name: 'url', required: true, desc: 'URL du flux à sonder.' }],
        returns: ['available', 'blocked', 'provider', 'reason'],
        notes: '`blocked` distinguishes an upstream refusing our origin from a stream that is simply offline.',
      },
      {
        path: '/api/cctv/proxy',
        method: 'GET',
        summary: 'Proxy de même origine pour les flux de caméra aux en-têtes CORS restrictifs.',
        params: [{ name: 'url', required: true, desc: 'URL du flux amont.' }],
        returns: ['domain', 'failed', 'error'],
        notes: 'Allow-listed by domain. Not a general-purpose open proxy.',
      },
      {
        path: '/api/infrastructure',
        method: 'GET',
        summary: 'Infrastructures stratégiques fixes — sites nucléaires, centrales et installations.',
        returns: ['infrastructure', 'total', 'timestamp'],
      },
      {
        path: '/api/maritime',
        method: 'GET',
        summary: 'Ports, points de passage stratégiques et positions des navires.',
        returns: ['ports', 'chokepoints', 'ships', 'total_ports', 'total_chokepoints', 'total_ships', 'timestamp'],
        env: ['AIS_API_KEY'],
      },
      {
        path: '/api/arcgis',
        method: 'GET',
        summary: 'Interroge un service d’entités ArcGIS configuré.',
        params: [
          { name: 'service', desc: 'Identifiant du service à interroger.' },
          { name: 'q', desc: 'Chaîne de requête sur les attributs.' },
          { name: 'bbox', desc: 'Filtre par cadre englobant, `minLng,minLat,maxLng,maxLat`.' },
        ],
        returns: ['…feature collection'],
      },
      {
        path: '/api/proxy-tiles',
        method: 'GET',
        summary: 'Proxy de tuiles raster de même origine pour les fonds de carte qui bloquent les lectures cross-origin.',
        params: [{ name: 'url', required: true, desc: 'URL de la tuile amont.' }],
        returns: ['…binary tile'],
      },
      {
        path: '/api/geo',
        method: 'GET',
        summary: 'Géolocalise le client appelant par son IP.',
        returns: ['status', 'query', 'city', 'regionName', 'country', 'lat', 'lon', 'isp', 'org'],
      },
    ],
  },
  {
    id: 'cyber',
    title: 'Cybermenaces',
    blurb: 'Télémétrie des vulnérabilités, attaques et maliciels.',
    endpoints: [
      {
        path: '/api/cyber-threats',
        method: 'GET',
        summary: 'Divulgations de CVE récentes avec statistiques de synthèse.',
        returns: ['threats', 'stats'],
      },
      {
        path: '/api/cyber-attacks',
        method: 'GET',
        summary: 'Événements d’attaque observés pour la carte des menaces en direct.',
        returns: ['attacks', 'total'],
      },
      {
        path: '/api/malware',
        method: 'GET',
        summary: 'Hôtes de maliciels en direct (abuse.ch URLhaus), géolocalisés par adresse.',
        returns: ['threats', 'total', 'cursor', 'last_poll', 'stream', 'source', 'timestamp'],
      },
      {
        path: '/api/malware/stream',
        method: 'GET',
        summary:
          'Événements poussés (SSE) pour la couche maliciels : un instantané à la connexion, puis les nouvelles détections au fil des signalements d’URLhaus.',
        returns: ['snapshot', 'detections', 'status', 'heartbeat'],
      },
    ],
  },
  {
    id: 'osint',
    title: 'Boîte à outils OSINT',
    blurb:
      'Les outils de recherche derrière le panneau RECON. Chaque route prend un seul sujet et renvoie un résultat normalisé : elles s’enchaînent bien dans des scripts.',
    endpoints: [
      {
        path: '/api/osint/dns',
        method: 'GET',
        summary: 'Résout les enregistrements A, AAAA, MX, NS, TXT et SOA.',
        params: [{ name: 'domain', required: true, desc: 'Domaine à résoudre.', example: 'example.com' }],
        returns: ['…record sets'],
      },
      {
        path: '/api/osint/whois',
        method: 'GET',
        summary: 'Détails d’enregistrement et de bureau d’enregistrement pour un domaine.',
        params: [{ name: 'domain', required: true, desc: 'Domaine à rechercher.', example: 'example.com' }],
        returns: ['…registration record'],
      },
      {
        path: '/api/osint/certs',
        method: 'GET',
        summary: 'Recherche dans la transparence des certificats — un énumérateur passif de sous-domaines efficace.',
        params: [{ name: 'domain', required: true, desc: 'Domaine racine à rechercher.', example: 'example.com' }],
        returns: ['certificates', 'subdomains', 'total_certs', 'unique_subdomains', 'timestamp'],
      },
      {
        path: '/api/osint/ip',
        method: 'GET',
        summary: 'Géolocalisation, ASN et propriétaire réseau pour une adresse.',
        params: [{ name: 'ip', required: true, desc: 'Adresse IPv4 ou IPv6.', example: '8.8.8.8' }],
        returns: ['…address record'],
      },
      {
        path: '/api/osint/shodan',
        method: 'GET',
        summary: 'Services exposés, bannières et vulnérabilités connues d’un hôte.',
        params: [{ name: 'ip', required: true, desc: 'Adresse à interroger.', example: '8.8.8.8' }],
        returns: ['status', 'ports', 'hostnames', 'cpes', 'vulns', 'tags', 'detail'],
      },
      {
        path: '/api/osint/bgp',
        method: 'GET',
        summary: 'ASN, préfixe et relations de peering.',
        params: [{ name: 'query', required: true, desc: 'ASN, préfixe ou IP.', example: 'AS15169' }],
        returns: ['…routing record'],
      },
      {
        path: '/api/osint/mac',
        method: 'GET',
        summary: 'Résout une adresse MAC ou un préfixe OUI vers son fabricant.',
        params: [{ name: 'mac', required: true, desc: 'Adresse MAC ou préfixe OUI.', example: '00:1A:2B:3C:4D:5E' }],
        returns: ['mac', 'prefix', 'vendor', 'address', 'detail'],
      },
      {
        path: '/api/osint/phone',
        method: 'GET',
        summary: 'Valide et classe un numéro de téléphone au format E.164.',
        params: [{ name: 'number', required: true, desc: 'Numéro au format international.', example: '+442071234567' }],
        returns: [
          'valid',
          'number',
          'country_code',
          'region',
          'line_type',
          'national',
          'international',
          'lat',
          'query',
        ],
      },
      {
        path: '/api/osint/github',
        method: 'GET',
        summary: 'Métadonnées du profil public d’un compte GitHub.',
        params: [{ name: 'user', required: true, desc: 'Nom d’utilisateur GitHub.', example: 'torvalds' }],
        returns: ['username', 'name', 'bio', 'company', 'location', 'blog', 'email', 'twitter', 'public_repos'],
      },
      {
        path: '/api/osint/leaks',
        method: 'GET',
        summary: 'Vérifie une adresse face aux corpus de fuites connus.',
        params: [{ name: 'email', required: true, desc: 'Adresse e-mail à vérifier.' }],
        returns: ['breached', 'breaches', 'data_exposed', 'detail'],
      },
      {
        path: '/api/osint/hudsonrock',
        method: 'GET',
        summary: 'Indique si un actif figure dans le corpus infostealer de Hudson Rock — des machines compromises par des maliciels voleurs d’identifiants.',
        params: [
          { name: 'query', required: true, desc: 'E-mail, domaine, pseudo ou numéro de téléphone.', example: 'tesla.com' },
          { name: 'type', required: false, desc: 'Fixe le type d’actif au lieu de le déduire : email, domain, username ou phone.', example: 'domain' },
        ],
        returns: ['query', 'type', 'compromised', 'stealers', 'total_corporate_services', 'total_user_services', 'totalStealers', 'employees', 'users'],
      },
      {
        path: '/api/osint/cve',
        method: 'GET',
        summary: 'Fiche NVD complète pour un identifiant CVE.',
        params: [{ name: 'cve', required: true, desc: 'Identifiant CVE.', example: 'CVE-2021-44228' }],
        returns: ['id', 'description', 'cvss', 'cvss_vector', 'severity', 'published', 'references', 'source'],
      },
      {
        path: '/api/osint/sanctions',
        method: 'GET',
        summary: 'Recherche dans le miroir OpenSanctions de la liste OFAC SDN américaine.',
        params: [
          { name: 'query', required: true, desc: 'Nom d’une personne, d’une organisation ou d’un navire.' },
          { name: 'schema', desc: 'Filtre par type d’entité.', example: 'Person | Organization | Vessel' },
          { name: 'limit', desc: 'Nombre maximal de résultats à renvoyer.', example: '10' },
        ],
        returns: ['schema', 'total', 'source', 'timestamp'],
      },
      {
        path: '/api/osint/threats',
        method: 'GET',
        summary: 'Réputation et enrichissement threat-intel pour un indicateur.',
        params: [{ name: 'query', required: true, desc: 'IP, domaine ou empreinte de fichier.' }],
        returns: ['…enrichment record'],
      },
      {
        path: '/api/osint/sweep',
        method: 'GET',
        summary: 'Balaye une adresse ou une plage CIDR à la recherche d’hôtes joignables.',
        params: [
          { name: 'ip', desc: 'Adresse unique à balayer.' },
          { name: 'cidr', desc: 'Plage CIDR à balayer. À utiliser à la place de `ip`.', example: '192.0.2.0/24' },
        ],
        returns: ['target_ip', '…sweep results'],
        notes: 'Ne balayez que des plages que vous êtes autorisé à tester.',
      },
    ],
  },
  {
    id: 'recon',
    title: 'Scanner Recon',
    blurb: 'Analyse active, déléguée à un backend distinct pour que la couche web n’exécute jamais de scan elle-même.',
    endpoints: [
      {
        path: '/api/scanner',
        method: 'GET',
        summary: 'Lance un scan sur une cible via le backend de scan OSIRIS.',
        params: [
          {
            name: 'type',
            required: true,
            desc: 'Type de scan.',
            example: 'quick | ssl | headers | rdns | subdomains | tech | whois | geoloc | vuln',
          },
          { name: 'target', required: true, desc: 'Hôte, domaine ou adresse à scanner.' },
        ],
        returns: ['detail', 'hint', 'failed', 'error'],
        env: ['SCANNER_URL', 'SCANNER_KEY'],
        notes:
          'Returns 503 when `SCANNER_URL` / `SCANNER_KEY` are unset — that is the supported way to disable RECON. `SCANNER_KEY` must equal the backend’s `OSIRIS_KEY`.',
      },
    ],
  },
  {
    id: 'graph',
    title: 'Graphe d’entités',
    blurb: 'Analyse de liens sur les entités remontées ailleurs dans la plateforme.',
    endpoints: [
      {
        path: '/api/entity/expand',
        method: 'GET',
        summary: 'Développe un nœud du graphe vers ses voisins.',
        params: [
          { name: 'id', required: true, desc: 'Identifiant de l’entité à développer.' },
          { name: 'type', required: true, desc: 'Type d’entité, qui détermine la stratégie de développement.' },
        ],
        returns: ['…nodes and edges'],
      },
    ],
  },
  {
    id: 'ai',
    title: 'Analyse IA',
    blurb:
      'Corrélation propulsée par Gemini sur les données de flux que vous fournissez. Les trois sont en POST et limitées à 5 requêtes par minute et par IP.',
    endpoints: [
      {
        path: '/api/ai/analyze',
        method: 'POST',
        summary: 'Corrélation inter-flux et évaluation des menaces sur un contexte de renseignement.',
        returns: ['…analysis'],
        notes:
          'Body is an `IntelligenceContext`. Exceeding the limit returns 429. Feed it straight from the read endpoints — the shape matches what they return.',
        bodyExample: `{
  "earthquakes": [],
  "news": [],
  "threats": [],
  "cyberAlerts": [],
  "timestamp": "2026-07-29T12:00:00Z"
}`,
      },
      {
        path: '/api/ai/briefing',
        method: 'POST',
        summary: 'Note de menace structurée, dans le style d’un produit de renseignement quotidien.',
        returns: ['…briefing'],
        notes: 'Same `IntelligenceContext` body and same rate limit as `/api/ai/analyze`.',
        bodyExample: `{
  "earthquakes": [],
  "news": [],
  "threats": [],
  "cyberAlerts": [],
  "timestamp": "2026-07-29T12:00:00Z"
}`,
      },
      {
        path: '/api/ai/overview',
        method: 'POST',
        summary: 'Points saillants courts pour le panneau d’aperçu.',
        returns: ['highlights', 'generatedAt'],
        bodyExample: `{
  "earthquakes": [],
  "news": [],
  "threats": [],
  "cyberAlerts": [],
  "timestamp": "2026-07-29T12:00:00Z"
}`,
      },
    ],
  },
  {
    id: 'sdk',
    title: 'SDK Polybolos',
    blurb:
      'Injectez des entités depuis une plateforme externe dans l’image opérationnelle commune, et diffusez en retour l’image fusionnée.',
    endpoints: [
      {
        path: '/api/sdk/ingest',
        method: 'POST',
        summary: 'Accepte des entités au format Polybolos depuis un système externe et les fusionne dans la carte.',
        returns: ['accepted', 'rejected', 'errors', 'timestamp'],
        env: ['SDK_INGEST_KEY'],
        requiresAuth: true,
        notes:
          'Each entity needs `id`, `position.lat`, and `position.lng`; everything else is defaulted. Stored ids are namespaced to `ext-{source}-{id}`, so two platforms can push the same id safely. Fails closed: 503 when `SDK_INGEST_KEY` is unset, 401 on key mismatch, 400 on a malformed payload.',
        bodyExample: `{
  "source": "lattice",
  "apiKey": "$SDK_INGEST_KEY",
  "entities": [
    {
      "id": "TRK-4471",
      "name": "UNKNOWN SURFACE CONTACT",
      "domain": "SEA",
      "entityType": "TRACK",
      "position": { "lat": 36.14, "lng": -5.35, "heading": 271, "speed": 14.2 },
      "threat": "UNKNOWN",
      "classification": "UNCLASSIFIED",
      "confidence": 0.86
    }
  ]
}`,
      },
      {
        path: '/api/sdk/ingest',
        method: 'GET',
        summary: 'Indique combien d’entités externes sont actuellement détenues, avec l’historique récent des ingestions.',
        returns: ['sdk', 'version', 'entityCount', 'recentIngestions', 'timestamp'],
      },
      {
        path: '/api/sdk/stream',
        method: 'GET',
        summary: 'Flux d’événements poussés (SSE) des entités normalisées à mesure qu’elles arrivent.',
        returns: ['…SSE event stream'],
        notes:
          'Opens with a `status` event carrying `connected`, `entityCount`, `feedCount`, `latticeStatus`, and `lastUpdate`. Consume with `EventSource`, not `fetch`.',
      },
    ],
  },
  {
    id: 'webhooks',
    title: 'Webhooks',
    blurb: 'Hooks entrants depuis des services externes.',
    endpoints: [
      {
        path: '/api/github-webhook',
        method: 'POST',
        summary: 'Reçoit les événements de dépôt GitHub.',
        returns: ['success', 'message', 'error'],
        requiresAuth: true,
        notes: 'Signature vérifiée. Les livraisons non signées ou incohérentes sont rejetées avec un 401.',
      },
    ],
  },
];

/** Total endpoint count, derived rather than hard-coded so it cannot drift. */
export const ENDPOINT_COUNT = API_GROUPS.reduce((n, g) => n + g.endpoints.length, 0);
