// Données du jeu « Le Juste Prix » : produits (prix moyens constatés en France, en euros) et voix de l'animateur.
// Les prix sont des ordres de grandeur réalistes, arrondis : on joue sur le flair, pas sur le centime.

/** [catégorie, emoji, nom, précision, prix en euros] */
const RAW = [
  // ---- courses et petits prix
  ['courses', '🥖', 'Une baguette tradition', 'chez le boulanger du coin', 1],
  ['courses', '🥐', 'Un croissant au beurre', 'sorti du four ce matin', 1],
  ['courses', '🥚', 'Une boîte de 12 œufs', 'de poules élevées en plein air', 4],
  ['courses', '🧀', 'Un camembert de Normandie', 'au lait cru', 3],
  ['courses', '🍫', 'Une tablette de chocolat noir', '70 % de cacao', 2],
  ['courses', '☕', 'Un paquet de café moulu', '250 grammes', 4],
  ['courses', '🧴', 'Un flacon de shampooing', 'format familial', 4],
  ['courses', '🍝', 'Un paquet de pâtes', '500 grammes', 1],
  ['courses', '🍅', 'Un kilo de tomates', 'de saison', 3],
  ['courses', '🥩', 'Un kilo de steak haché', 'pur bœuf', 12],
  ['courses', '🐟', 'Un pavé de saumon frais', 'à cuire au four', 6],
  ['courses', '🍯', 'Un pot de miel de fleurs', '500 grammes', 8],
  ['courses', '🥫', 'Une grosse boîte de ravioli', 'format 800 grammes', 3],
  ['courses', '🍷', 'Une bouteille de vin rouge correcte', 'de supermarché', 8],
  ['courses', '🍾', 'Une bouteille de champagne', 'de marque connue', 30],
  ['courses', '🧻', 'Un pack de 12 rouleaux de papier toilette', 'triple épaisseur', 5],
  ['courses', '🧼', 'Un savon de Marseille', 'le vrai, 600 grammes', 3],
  ['courses', '🥛', 'Un pack de 6 bouteilles de lait', 'demi-écrémé', 7],
  ['courses', '🍕', 'Une pizza surgelée', 'quatre fromages', 4],
  ['courses', '🍦', 'Un pot de glace à la vanille', '500 millilitres', 5],
  ['courses', '🍌', 'Un kilo de bananes', 'équitables', 2],
  ['courses', '🥗', 'Une salade composée en barquette', 'prête à manger', 5],
  // ---- restaurants et sorties
  ['sorties', '🍔', 'Un menu fast-food', 'burger, frites et boisson', 11],
  ['sorties', '🍕', 'Une pizza au restaurant', 'à la carte, sur place', 13],
  ['sorties', '🍣', 'Un plateau de sushis', '18 pièces à emporter', 25],
  ['sorties', '☕', 'Un café en terrasse', 'à Paris', 3],
  ['sorties', '🍺', 'Un demi à la brasserie', '25 centilitres, en centre-ville', 5],
  ['sorties', '🥂', 'Une coupe de champagne au bar', 'dans un hôtel chic', 18],
  ['sorties', '🍰', 'Une part de gâteau en pâtisserie', 'fraisier ou opéra', 6],
  ['sorties', '🍽️', 'Un repas dans un restaurant étoilé', 'par personne, menu dégustation', 250],
  ['sorties', '🎬', 'Une place de cinéma', 'plein tarif', 12],
  ['sorties', '🎤', 'Une place de concert', 'd’une grande vedette, en fosse', 75],
  ['sorties', '🎢', 'Une journée dans un parc d’attractions', 'entrée adulte', 65],
  ['sorties', '🏊', 'Un abonnement annuel à la piscine', 'accès illimité', 300],
  // ---- maison
  ['maison', '🧹', 'Un aspirateur balai sans fil', 'marque connue, batterie longue durée', 250],
  ['maison', '🤖', 'Un aspirateur robot', 'avec cartographie de la maison', 300],
  ['maison', '☕', 'Une machine à café à grains', 'avec broyeur intégré', 450],
  ['maison', '🍞', 'Un grille-pain', 'deux fentes, inox', 35],
  ['maison', '🍟', 'Une friteuse sans huile', 'capacité 5 litres', 110],
  ['maison', '❄️', 'Un réfrigérateur américain', 'deux portes, neuf', 1200],
  ['maison', '🧺', 'Un lave-linge', '8 kilos, classe A', 450],
  ['maison', '📺', 'Un téléviseur 55 pouces', '4K, neuf', 500],
  ['maison', '🛋️', 'Un canapé 3 places', 'en tissu, livré', 800],
  ['maison', '🛏️', 'Un matelas 160 × 200', 'mousse à mémoire de forme', 600],
  ['maison', '🍽️', 'Une table à manger en bois', 'pour six personnes', 450],
  ['maison', '🛁', 'Une baignoire îlot design', 'en résine, sans la plomberie', 1800],
  ['maison', '💡', 'Une ampoule connectée', 'qui change de couleur', 15],
  ['maison', '🍖', 'Un barbecue à gaz', 'trois brûleurs', 350],
  ['maison', '🧯', 'Un extincteur domestique', '2 kilos, avec support', 25],
  ['maison', '🔨', 'Une perceuse-visseuse sans fil', 'avec deux batteries', 120],
  ['maison', '🧰', 'Une caisse à outils complète', '120 pièces', 90],
  ['maison', '🌱', 'Un kit de potager d’intérieur', 'avec graines et lampe', 40],
  ['maison', '🍳', 'Une poêle de grande marque', 'antiadhésive, 28 cm', 45],
  ['maison', '🔪', 'Une cuisine équipée', 'pose et électroménager compris', 6000],
  // ---- high-tech
  ['tech', '📱', 'Un smartphone haut de gamme', 'dernier modèle, neuf', 1000],
  ['tech', '📱', 'Un smartphone d’entrée de gamme', 'neuf, sans forfait', 150],
  ['tech', '💻', 'Un ordinateur portable standard', '15 pouces, usage courant', 700],
  ['tech', '🖥️', 'Un écran d’ordinateur 27 pouces', 'qualité correcte', 220],
  ['tech', '⌨️', 'Un clavier mécanique', 'avec rétroéclairage', 90],
  ['tech', '🖱️', 'Une souris sans fil', 'de bureau', 25],
  ['tech', '🎮', 'Une console de jeu dernière génération', 'neuve, avec une manette', 500],
  ['tech', '🎮', 'Une manette de jeu supplémentaire', 'sans fil', 60],
  ['tech', '🎧', 'Un casque à réduction de bruit', 'très bonne marque', 300],
  ['tech', '🎧', 'Une paire d’écouteurs sans fil', 'avec boîtier de charge', 150],
  ['tech', '⌚', 'Une montre connectée', 'suivi du sport et du sommeil', 350],
  ['tech', '📷', 'Un appareil photo hybride', 'avec objectif de base', 1200],
  ['tech', '🚁', 'Un drone avec caméra', 'avec télécommande', 600],
  ['tech', '🔊', 'Une enceinte bluetooth portable', 'étanche', 120],
  ['tech', '💾', 'Un disque dur externe', '2 téraoctets', 80],
  ['tech', '🔋', 'Une batterie externe', '20 000 mAh', 25],
  ['tech', '📖', 'Une liseuse électronique', 'écran à encre numérique', 130],
  ['tech', '🖨️', 'Une imprimante multifonction', 'avec wifi', 90],
  ['tech', '🎥', 'Une caméra de sport', 'résistante à l’eau', 250],
  ['tech', '🥽', 'Un casque de réalité virtuelle', 'autonome', 450],
  ['tech', '🔌', 'Un chargeur rapide', 'pour smartphone', 30],
  // ---- mode et accessoires
  ['mode', '👖', 'Un jean de marque', 'coupe droite', 90],
  ['mode', '👟', 'Une paire de baskets tendance', 'de grande marque', 110],
  ['mode', '🧥', 'Une doudoune', 'pour l’hiver, neuve', 180],
  ['mode', '👜', 'Un sac à main de luxe', 'celui avec le logo', 2500],
  ['mode', '🕶️', 'Des lunettes de soleil de créateur', 'verres polarisés', 250],
  ['mode', '👔', 'Une chemise de bonne qualité', 'en coton', 60],
  ['mode', '🧣', 'Une écharpe en cachemire', 'toute douce', 120],
  ['mode', '👠', 'Une paire d’escarpins', 'en cuir', 130],
  ['mode', '🧦', 'Un lot de 5 paires de chaussettes', 'en coton', 12],
  ['mode', '💍', 'Une bague en or', 'avec une petite pierre', 450],
  ['mode', '⌚', 'Une montre de luxe suisse', 'automatique, neuve', 9000],
  ['mode', '🥾', 'Des chaussures de randonnée', 'imperméables', 130],
  ['mode', '🧢', 'Une casquette de marque', 'ajustable', 28],
  ['mode', '👗', 'Une robe de soirée', 'longue, en satin', 200],
  ['mode', '💎', 'Un diamant d’un carat', 'certifié', 5000],
  // ---- sport et loisirs
  ['loisirs', '🚲', 'Un vélo de ville classique', 'neuf, avec garde-boue', 400],
  ['loisirs', '🚲', 'Un vélo à assistance électrique', 'neuf, batterie incluse', 1800],
  ['loisirs', '🛴', 'Une trottinette électrique', 'vitesse bridée à 25 km/h', 400],
  ['loisirs', '🎾', 'Une raquette de tennis', 'de bonne marque', 150],
  ['loisirs', '⚽', 'Un ballon de football', 'taille 5', 25],
  ['loisirs', '🏀', 'Un ballon de basket', 'd’intérieur', 20],
  ['loisirs', '🏄', 'Une planche de surf', 'avec leash', 600],
  ['loisirs', '⛺', 'Une tente 4 places', 'montage rapide', 250],
  ['loisirs', '🎣', 'Une canne à pêche et son moulinet', 'ensemble complet', 90],
  ['loisirs', '🎿', 'Une paire de skis avec fixations', 'neufs', 500],
  ['loisirs', '🏋️', 'Un banc de musculation', 'avec haltères', 200],
  ['loisirs', '🧘', 'Un tapis de yoga', 'antidérapant', 25],
  ['loisirs', '🛶', 'Un kayak gonflable', 'deux places', 350],
  ['loisirs', '🏓', 'Une table de ping-pong d’extérieur', 'pliable', 400],
  ['loisirs', '🎸', 'Une guitare électrique d’initiation', 'avec ampli', 300],
  ['loisirs', '🎹', 'Un piano numérique', '88 touches lestées', 700],
  ['loisirs', '🥁', 'Une batterie acoustique', 'pour débutant', 600],
  ['loisirs', '🎻', 'Un violon d’étude', 'avec archet et étui', 250],
  ['loisirs', '🎲', 'Un jeu de société à succès', 'neuf', 30],
  ['loisirs', '🧩', 'Un puzzle de 1000 pièces', 'paysage', 15],
  ['loisirs', '🧱', 'Un grand set de briques à construire', 'plus de 3000 pièces', 250],
  ['loisirs', '📚', 'Un roman en format poche', 'neuf', 8],
  ['loisirs', '🎮', 'Un jeu vidéo neuf', 'sur console, dernière sortie', 70],
  // ---- voyages et transports
  ['voyage', '🚄', 'Un billet de TGV Paris–Marseille', 'réservé à l’avance', 80],
  ['voyage', '✈️', 'Un aller-retour Paris–New York', 'en classe économique', 650],
  ['voyage', '🏨', 'Une nuit dans un hôtel 4 étoiles à Paris', 'chambre double', 350],
  ['voyage', '🏖️', 'Une semaine de vacances tout compris', 'au soleil, par personne', 1400],
  ['voyage', '🛳️', 'Une croisière d’une semaine en Méditerranée', 'par personne', 1500],
  ['voyage', '🗼', 'Un week-end à Rome pour deux', 'vol et hôtel', 600],
  ['voyage', '🏕️', 'Une nuit en camping', 'emplacement pour deux', 25],
  ['voyage', '🚕', 'Une course en taxi depuis l’aéroport', 'jusqu’au centre-ville', 55],
  ['voyage', '🗽', 'Un séjour de dix jours en Thaïlande', 'par personne, vol compris', 1700],
  ['voyage', '⛽', 'Un plein d’essence', 'pour une citadine', 80],
  // ---- véhicules et gros achats
  ['gros', '🚗', 'Une citadine neuve', 'moteur essence, entrée de gamme', 17000],
  ['gros', '🚙', 'Un SUV familial neuf', 'moteur hybride', 35000],
  ['gros', '🚘', 'Une voiture électrique neuve', 'autonomie 400 km', 38000],
  ['gros', '🛵', 'Un scooter 125 cm³ neuf', 'avec top-case', 3500],
  ['gros', '🏍️', 'Une moto routière', 'neuve, 700 cm³', 9000],
  ['gros', '🚐', 'Un van aménagé d’occasion', 'prêt pour la route', 35000],
  ['gros', '🚤', 'Un bateau à moteur d’occasion', 'six mètres, avec remorque', 18000],
  ['gros', '🎹', 'Un piano à queue', 'neuf, quart de queue', 30000],
  ['gros', '🏠', 'Une maison de 100 m² en province', 'avec jardin', 220000],
  ['gros', '🏢', 'Un appartement de 50 m² à Paris', 'dans un quartier correct', 550000],
  ['gros', '📐', 'Un mètre carré à Paris', 'prix moyen à l’achat', 10000],
];

export const PRODUCTS = RAW.map(([c, e, n, d, p]) => ({ c, e, n, d, p }));

/** Catégories (pour l'affichage). */
export const CATS = {
  courses: ['🛒', 'Courses'],
  sorties: ['🍽️', 'Sorties'],
  maison: ['🏠', 'Maison'],
  tech: ['📱', 'High-tech'],
  mode: ['👗', 'Mode'],
  loisirs: ['🎲', 'Loisirs'],
  voyage: ['✈️', 'Voyages'],
  gros: ['🚗', 'Gros budget'],
};

/** Manches du jeu : emoji, nom, consigne (affichée sur la carte de manche). */
export const ROUNDS = {
  juste: ['🎯', 'Le Juste Prix', 'Trouve le prix du produit. Le plus proche SANS DÉPASSER l’emporte !'],
  plusmoins: ['↕️', 'Le Plus ou Moins', 'Cherche le prix exact : on te dit « c’est plus » ou « c’est moins » à chaque essai.'],
  bonprix: ['✅', 'Le Bon Prix', 'Trois étiquettes, une seule est la bonne. Vite !'],
  pluscher: ['💸', 'Le Plus Cher', 'Trois produits : devine lequel est le plus cher… ou le moins cher !'],
  ordre: ['🔢', 'Dans le bon ordre', 'Range les quatre produits du moins cher au plus cher.'],
  caddie: ['🛒', 'Le Caddie', 'Remplis ton caddie pour t’approcher du budget SANS le dépasser.'],
  roue: ['🎡', 'La Grande Roue', 'Fais tourner la roue : le plus près de 100 sans dépasser gagne ! Relancer, c’est risqué…'],
  final: ['🏆', 'Le Juste Prix Final', 'Un gros produit, des points DOUBLES. Le plus proche sans dépasser fait le plein !'],
};

/**
 * Voix de l'animateur (humour de présentateur de jeu télé).
 * {nom} = un joueur, {prod} = le produit, {prix} = le juste prix, {x} = une proposition.
 */
export const HOST = {
  welcome: [
    'Bonsoir et bienvenue dans le Juste Prix ! Ici, on parle d’argent… sans jamais en gagner.',
    'Mesdames et messieurs, le rideau se lève : à vous de dire combien ça coûte ! Spoiler : toujours plus que prévu.',
    'Bienvenue dans le Juste Prix ! Le public est chaud, le tapis est rouge, et vos portefeuilles sont… prudents.',
  ],
  roundIntro: [
    'Place à une nouvelle manche !',
    'Le public retient son souffle…',
    'Et on enchaîne, sans reprendre son souffle !',
    'Attention, celle-ci est piégeuse.',
    'Concentrez-vous : le prix est plus proche que vous ne le croyez.',
  ],
  exact: [
    '🎯 Pile poil ! {nom} trouve le juste prix, le public est debout !',
    '🎯 Le juste prix, au centime près ! {nom}, vous êtes inquiétant(e).',
    '🎯 Incroyable ! {nom} a vu l’étiquette en rêve ?',
  ],
  winner: [
    '{nom} s’approche sans dépasser : c’est ça, le talent !',
    'Bravo {nom} ! Le plus proche sans franchir la ligne rouge.',
    '{nom} garde la tête froide et le prix juste : applaudissements !',
  ],
  allOver: [
    'Aïe ! Tout le monde a dépassé : le prix est plus bas que vos ambitions.',
    'Dépassement général ! Le vendeur se frotte les mains.',
    'Personne n’a su rester sous le prix : le plus proche sauve les meubles.',
  ],
  wild: [
    '{nom} propose {x} pour « {prod} »… Le vendeur vous remercie chaleureusement !',
    '{x} ? Pour « {prod} » ? {nom}, on dirait que vous avez confondu avec le prix d’un timbre.',
    'Mention spéciale à {nom} : {x}, c’est audacieux. Faux, mais audacieux.',
  ],
  nobody: [
    'Personne n’a répondu : le produit repart au magasin, un peu vexé.',
    'Silence radio… Le présentateur tousse pour combler le vide.',
  ],
  speed: [
    '{nom} répond en un éclair : à ce rythme, on lui confie la caisse !',
    'Rapide comme un code promo qui expire : bravo {nom} !',
  ],
  caddieExact: [
    '🛒 {nom} remplit son caddie au centime : la caissière n’en revient pas !',
    '🛒 Budget pile atteint par {nom} : même le tiroir-caisse applaudit !',
  ],
  caddieBust: [
    'Ticket de caisse trop long pour {nom} : la carte bancaire a pleuré.',
    '{nom} déborde du budget : il va falloir rendre quelques articles.',
  ],
  roueExact: [
    '🎡 CENT PILE ! {nom} fait exploser le compteur de la grande roue !',
    '🎡 {nom} tape exactement 100 : la roue elle-même est impressionnée.',
  ],
  roueBust: [
    '{nom} dépasse 100 : la roue rigole, le public aussi.',
    'Trop gourmand, {nom} ! Au-dessus de 100, c’est zéro pointé.',
  ],
  ordreOk: [
    '🔢 Ordre parfait pour {nom} : on tient peut-être un futur commissaire-priseur !',
  ],
  ordreKo: [
    'Les étiquettes se sont mélangées pour {nom}… Le magasin cherche encore son chemin.',
  ],
};

/** Fin du jeu (podium) : titres et annonces, {nom} = le roi, {noms} = rois à égalité. */
export const FINALE = {
  titles: [
    'Le Juste Prix : {nom} fait sauter la banque !',
    'Fin de l’émission : {nom} a le flair du juste prix',
    'Et le grand gagnant est… {nom} !',
  ],
  speeches: [
    'Mesdames et messieurs, un tonnerre d’applaudissements pour {nom}, qui repart avec la gloire éternelle et aucun lot. Les pauvres.',
    'Le public est en larmes, le directeur de la chaîne aussi : {nom} a deviné plus de prix que tout le plateau réuni.',
    'Notre grand champion {nom} a l’œil de lynx d’un commissaire-priseur et la modestie d’un vendeur de voitures. Bravo !',
  ],
  tieTitles: ['Le Juste Prix : {noms} à égalité parfaite !', 'Ex æquo en or : {noms} se partagent la couronne'],
  tieSpeeches: [
    'Impossible de départager {noms} : le public réclame une prolongation, le directeur de la chaîne réclame la fin de l’émission.',
    'Égalité au sommet pour {noms} ! L’animateur ne peut pas couper la couronne en deux, alors il applaudit très fort.',
  ],
  /** Étiquette sous chaque joueur du podium (selon le rang). */
  rankLabels: { 1: '🏆 Roi du Juste Prix', 2: '🥈 Presque à l’étiquette', 3: '🥉 Prix d’ami', last: '🛒 Panier percé', other: '🎟️ Dans le peloton' },
  /** Titres spéciaux (statistiques de la partie). */
  awards: {
    exact: '🎯 Prix pile',
    over: '💸 Le dépensier',
    fast: '⚡ Rapide comme l’éclair',
    caddie: '🛒 Roi du caddie',
    wins: '🥇 Meilleur négociateur',
  },
  phone: {
    1: ['🏆 Roi du Juste Prix !', [
      'Tu as le flair d’un commissaire-priseur : le public est à tes pieds.',
      'Personne n’a su s’approcher des étiquettes comme toi. Le vendeur demande ton numéro.',
    ]],
    2: ['🥈 Presque à l’étiquette', [
      'Si près du but que le vendeur a transpiré. Une prochaine fois, peut-être !',
      'Tu as frôlé le juste prix toute la soirée : l’animateur t’offre un sourire.',
    ]],
    3: ['🥉 Prix d’ami', [
      'Un podium bien mérité, avec une petite remise fidélité.',
      'Tu finis sur le podium : l’animateur te réserve le fauteuil du milieu… au fond.',
    ]],
    last: ['🛒 Panier percé', [
      'Tes estimations étaient audacieuses. Le vendeur te remercie pour ta générosité.',
      'On ne gagne pas à tous les coups, mais tu as fait rire tout le plateau.',
    ]],
    other: ['🎟️ Joli parcours', [
      'Tu as joué avec panache. Les étiquettes se souviendront de toi.',
      'Pas de lot, mais une belle émission : reviens pour la revanche !',
    ]],
  },
};
