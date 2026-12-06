// Données des quiz originaux : Qui suis-je ?, Rébus d'emojis, L'intrus, Drapeaux, Blind Test.
// Tout est original (indices, rébus et explications écrits pour ce jeu) ; les mélodies du Blind Test sont du domaine public.

// ---------------------------------------------------------------------------------------------------------------
// QUI SUIS-JE ? — 5 indices, du plus vague au plus évident. [réponse, [indices], [3 fausses réponses]]
// ---------------------------------------------------------------------------------------------------------------
export const WHOAMI = [
  ['Le caméléon', ['Je vis surtout à Madagascar et en Afrique.', 'Mes yeux bougent chacun de leur côté.', 'Ma langue est plus longue que mon corps.', 'Je change de couleur selon mon humeur et la lumière.', 'Je suis un reptile qui se camoufle sur les branches.'], ['Le gecko', 'L’iguane', 'Le crocodile']],
  ['Le dauphin', ['Je vis dans l’eau mais je respire de l’air.', 'Je communique avec des clics et des sifflements.', 'Je dors avec la moitié du cerveau à la fois.', 'Je saute hors de l’eau et j’adore jouer.', 'On me dit très intelligent, et je suis un mammifère marin.'], ['Le requin', 'La baleine', 'Le thon']],
  ['Le hérisson', ['Je suis surtout actif la nuit.', 'Je mange des insectes, des limaces et des vers.', 'J’hiberne quand il fait froid.', 'Je me roule en boule quand j’ai peur.', 'Je suis couvert de piquants.'], ['Le porc-épic', 'Le tatou', 'La taupe']],
  ['Le paresseux', ['Je vis dans les forêts d’Amérique du Sud.', 'Je ne descends de mon arbre qu’environ une fois par semaine.', 'Mon pelage abrite des algues vertes.', 'Je bouge très, très lentement.', 'Je passe ma vie à dormir, la tête en bas.'], ['Le koala', 'Le singe-araignée', 'Le fourmilier']],
  ['Le manchot', ['Je vis dans les régions les plus froides du globe.', 'Je suis un oiseau mais je ne vole pas.', 'Je nage très bien.', 'Je marche en dandinant, en costume noir et blanc.', 'Chez l’empereur, c’est le papa qui couve l’œuf sur ses pieds.'], ['Le pélican', 'Le phoque', 'L’albatros']],
  ['La pieuvre', ['J’ai trois cœurs.', 'Mon sang est bleu.', 'Je peux passer par un trou minuscule.', 'Je change de couleur et je lance de l’encre.', 'J’ai huit bras couverts de ventouses.'], ['La méduse', 'Le crabe', 'L’étoile de mer']],
  ['L’abeille', ['Je vis dans une colonie très organisée.', 'Je danse pour indiquer où sont les fleurs.', 'Je visite des milliers de fleurs.', 'Je ne pique qu’une seule fois dans ma vie.', 'Je fabrique du miel.'], ['La guêpe', 'Le bourdon', 'La coccinelle']],
  ['La girafe', ['Je vis en Afrique.', 'Je dors très peu, souvent debout.', 'Mon cœur pèse plus de dix kilos.', 'Ma langue est noire et bleue, et mesure près de 50 cm.', 'Je suis l’animal le plus grand du monde, avec un très long cou.'], ['L’éléphant', 'Le zèbre', 'Le dromadaire']],
  ['Le panda', ['Je vis dans les montagnes de Chine.', 'Je passe presque tout mon temps à manger.', 'Mon plat préféré pousse en tiges vertes.', 'Je suis noir et blanc.', 'On me voit souvent mâcher du bambou.'], ['Le koala', 'L’ours polaire', 'Le raton laveur']],
  ['Le kangourou', ['Je vis en Australie.', 'Je ne sais pas marcher en arrière.', 'Je me déplace en bondissant.', 'Ma queue me sert de troisième patte.', 'Mon petit grandit dans ma poche.'], ['Le koala', 'Le dingo', 'L’émeu']],
  ['Le hibou', ['Je chasse surtout la nuit.', 'Mes plumes me rendent silencieux en vol.', 'Je peux tourner la tête presque à l’envers.', 'Mes grands yeux voient très bien dans le noir.', 'Je fais « hou-hou » dans la forêt.'], ['La chauve-souris', 'Le corbeau', 'Le faucon']],
  ['La tortue', ['Je peux vivre plus de cent ans.', 'Je ponds mes œufs dans le sable ou la terre.', 'Je suis un reptile lent.', 'J’ai quatre pattes et une tête qui rentre.', 'Je porte ma maison sur mon dos.'], ['L’escargot', 'Le crabe', 'Le lézard']],
  ['La boussole', ['On m’utilise depuis des siècles pour voyager.', 'Je n’ai besoin d’aucune pile.', 'Je réagis à la Terre elle-même.', 'Mon aiguille bouge toute seule.', 'Je pointe toujours vers le nord.'], ['Le baromètre', 'Le sablier', 'Le thermomètre']],
  ['Le parapluie', ['Je suis très utile les jours gris.', 'On me perd souvent dans les transports.', 'Je m’ouvre et je me ferme.', 'J’ai un manche et des baleines.', 'Je te protège de l’eau qui tombe du ciel.'], ['Le parasol', 'L’imperméable', 'Le chapeau']],
  ['Le miroir', ['Je suis plus ancien que la photographie.', 'Je suis fragile : on dit que me casser porte malheur.', 'Je suis souvent dans la salle de bains.', 'Je répète tout ce que tu fais.', 'Je te renvoie ton image.'], ['La fenêtre', 'La loupe', 'L’écran']],
  ['Le sablier', ['Je mesure le temps.', 'Je n’ai ni pile ni écran.', 'Je suis fait de verre.', 'Je me retourne quand j’ai fini.', 'Le sable coule de haut en bas dans mon étranglement.'], ['Le chronomètre', 'La montre', 'Le calendrier']],
  ['L’aimant', ['J’ai deux pôles.', 'J’attire certains métaux.', 'Je suis sur beaucoup de frigos.', 'On me trouve dans les boussoles et les haut-parleurs.', 'Je colle sans colle sur le fer.'], ['Le trombone', 'Le velcro', 'L’élastique']],
  ['Le globe terrestre', ['On me trouve dans les salles de classe.', 'Je tourne sur moi-même.', 'Je représente tout un monde en petit.', 'Je suis rond comme une balle.', 'On y voit les continents et les océans.'], ['Le ballon', 'Le planisphère', 'L’atlas']],
  ['La loupe', ['Je suis un outil de détective.', 'Je suis faite de verre ou de plastique.', 'Je rapproche ce qui est petit.', 'Je grossis les détails.', 'On me tient à la main pour mieux voir de près.'], ['Les jumelles', 'Le microscope', 'Le télescope']],
  ['Le cerf-volant', ['J’ai besoin du vent pour exister.', 'Je suis souvent coloré.', 'Un fil me retient.', 'Les enfants m’adorent sur la plage.', 'Je vole au bout d’une ficelle.'], ['Le parachute', 'La montgolfière', 'Le drone']],
  ['La bougie', ['Je suis faite de cire.', 'Je diminue en travaillant.', 'On souffle sur moi aux anniversaires.', 'J’ai une mèche.', 'Je donne une petite flamme.'], ['La lampe de poche', 'L’allumette', 'Le briquet']],
  ['Le volcan', ['Je suis parfois endormi, parfois très en colère.', 'Je peux être sous la mer.', 'Je fais trembler la terre autour de moi.', 'Je crache de la cendre et de la fumée.', 'De moi coule de la lave.'], ['Le geyser', 'La montagne enneigée', 'Le canyon']],
  ['L’arc-en-ciel', ['Je ne suis pas un objet : on ne peut pas me toucher.', 'J’apparais après la pluie.', 'Je suis fait de lumière.', 'J’ai sept couleurs.', 'On me voit en arc dans le ciel quand le soleil revient.'], ['L’aurore boréale', 'Le nuage', 'L’éclair']],
  ['Le désert', ['Je couvre une grande partie de l’Afrique et de l’Asie.', 'Il y fait très chaud le jour et froid la nuit.', 'On m’imagine avec des dunes.', 'Il y pleut très rarement.', 'J’ai du sable à perte de vue et des oasis.'], ['La savane', 'La steppe', 'La toundra']],
  ['L’océan', ['Je couvre plus de 70 % de la planète.', 'Je suis salé.', 'Les marées viennent de moi.', 'Je cache des baleines et des épaves.', 'On me traverse en bateau, entre les continents.'], ['Le lac', 'Le fleuve', 'La rivière']],
  ['La Lune', ['Je tourne autour de quelque chose.', 'Je change de forme au cours du mois.', 'Je n’ai pas de lumière à moi : je la reflète.', 'Des humains ont marché sur moi.', 'Je suis le satellite naturel de la Terre.'], ['Le Soleil', 'Mars', 'Une étoile filante']],
  ['La tour Eiffel', ['J’ai été construite pour une exposition universelle.', 'On me repeint tous les sept ans.', 'J’ai plus de 300 mètres de haut.', 'Je suis faite de fer.', 'Je suis le monument le plus célèbre de Paris.'], ['La tour de Pise', 'L’Arc de triomphe', 'Notre-Dame']],
  ['La pyramide', ['Je suis très vieille : plus de 4000 ans.', 'Je suis faite d’énormes blocs de pierre.', 'On me trouve en Égypte.', 'Je servais de tombeau à un pharaon.', 'J’ai quatre faces triangulaires et une pointe.'], ['Le temple', 'Le phare', 'Le château']],
  ['Le phare', ['Je suis plus haut que large.', 'Je suis souvent au bord de la mer.', 'Je suis allumé la nuit.', 'Je guide les bateaux.', 'Ma lumière tourne pour éviter aux marins les rochers.'], ['Le château', 'Le moulin', 'Le clocher']],
  ['La crêpe', ['On me mange souvent à la Chandeleur.', 'Je suis ronde.', 'On me retourne d’un coup de poignet.', 'Je suis faite de lait, d’œufs et de farine.', 'On me cuit dans une poêle et on me garnit de sucre ou de confiture.'], ['La gaufre', 'Le pain perdu', 'Le beignet']],
  ['Le chocolat', ['Je viens d’un arbre d’Amérique.', 'Mes fèves sont torréfiées.', 'Je fonds dans la bouche.', 'On me donne en œufs à Pâques.', 'Je suis noir, au lait ou blanc, et en tablette.'], ['Le caramel', 'Le café', 'La vanille']],
  ['Le pain', ['Je suis très ancien.', 'Je suis fait de farine, d’eau, de sel et de levure.', 'Je suis cuit au four.', 'En France, on me trouve en baguette.', 'Je suis chez le boulanger.'], ['Le gâteau', 'La brioche', 'Le biscuit']],
  ['Le citron', ['Je viens d’un arbre qui aime le soleil.', 'Je suis jaune.', 'Je suis très riche en vitamine C.', 'Mon jus est acide.', 'Je fais faire la grimace quand on me croque.'], ['L’orange', 'Le pamplemousse', 'La mandarine']],
  ['Le pop-corn', ['Je viens d’une céréale.', 'Je saute dans la poêle.', 'On me mange au cinéma.', 'Je fais « pop » en gonflant.', 'Je suis du maïs éclaté.'], ['Les chips', 'Les cacahuètes', 'Les cornflakes']],
  ['L’œuf', ['Je suis rond, mais pas tout à fait.', 'Je suis fragile.', 'On me prépare de mille façons.', 'Je suis pondu.', 'Une poule me pond, et on me mange au plat, à la coque ou en omelette.'], ['Le lait', 'Le fromage', 'La noix']],
];

// ---------------------------------------------------------------------------------------------------------------
// RÉBUS D'EMOJIS — [catégorie, emojis, réponse]. Les fausses réponses viennent de la même catégorie.
// ---------------------------------------------------------------------------------------------------------------
export const REBUS_CATS = { film: 'Quel film ?', expr: 'Quelle expression ?', mot: 'Quel mot ?' };
export const REBUS = [
  ['film', '🦁👑', 'Le Roi Lion'], ['film', '❄️👸⛄', 'La Reine des neiges'], ['film', '🐠🔍', 'Le Monde de Nemo'], ['film', '🐀👨‍🍳', 'Ratatouille'],
  ['film', '🤠🚀', 'Toy Story'], ['film', '🦖🏝️', 'Jurassic Park'], ['film', '🚢💔', 'Titanic'], ['film', '🧙⚡', 'Harry Potter'],
  ['film', '🕷️🦸', 'Spider-Man'], ['film', '🦇🌃', 'Batman'], ['film', '👻🚫', 'SOS Fantômes'], ['film', '🦈🌊', 'Les Dents de la mer'],
  ['film', '🤖💚🌱', 'WALL-E'], ['film', '🧞✨', 'Aladdin'], ['film', '🐘🎪', 'Dumbo'], ['film', '🧜🌊', 'La Petite Sirène'],
  ['film', '🏠🎈', 'Là-haut'], ['film', '🐼🥋', 'Kung Fu Panda'], ['film', '💚👹', 'Shrek'], ['film', '🚗🏁', 'Cars'],
  ['film', '🍫🏭', 'Charlie et la chocolaterie'], ['film', '🧛🏨', 'Hôtel Transylvanie'], ['film', '🐻🍯', 'Winnie l’Ourson'], ['film', '💯🐶', 'Les 101 Dalmatiens'],
  ['expr', '🙂☁️', 'Avoir la tête dans les nuages'], ['expr', '😵🍎', 'Tomber dans les pommes'], ['expr', '❤️🖐️', 'Avoir le cœur sur la main'], ['expr', '🥶🦆', 'Un froid de canard'],
  ['expr', '🐇👇', 'Poser un lapin'], ['expr', '💸👀', 'Coûter les yeux de la tête'], ['expr', '🐔🦷', 'Quand les poules auront des dents'], ['expr', '🐑⚫', 'Le mouton noir'],
  ['expr', '🦶🍽️', 'Mettre les pieds dans le plat'], ['expr', '🍌🦶', 'Glisser sur une peau de banane'], ['expr', '🐶🌧️', 'Un temps de chien'], ['expr', '🛌🌞', 'Faire la grasse matinée'],
  ['expr', '😂💛', 'Rire jaune'], ['expr', '🕶️🌸', 'Voir la vie en rose'], ['expr', '🏊💦', 'Se jeter à l’eau'], ['expr', '⚡❤️', 'Un coup de foudre'],
  ['expr', '🍎💥', 'Une pomme de discorde'], ['expr', '🍌😁', 'Avoir la banane'], ['expr', '🍑💪', 'Avoir la pêche'], ['expr', '🥗🗣️', 'Raconter des salades'],
  ['expr', '🐱🐭🏃', 'Jouer au chat et à la souris'], ['expr', '🌙🙂', 'Être dans la lune'], ['expr', '🧂☝️', 'Mettre son grain de sel'], ['expr', '💙🌷', 'Être fleur bleue'],
  ['mot', '👓☀️', 'Lunettes de soleil'], ['mot', '🍾🌀', 'Tire-bouchon'], ['mot', '🔥🍞', 'Grille-pain'], ['mot', '💨💇', 'Sèche-cheveux'],
  ['mot', '🧼🍽️', 'Lave-vaisselle'], ['mot', '🍎🌍', 'Pomme de terre'], ['mot', '🥬🌸', 'Chou-fleur'],
  ['mot', '🏹☁️', 'Arc-en-ciel'], ['mot', '🏢☁️', 'Gratte-ciel'], ['mot', '🔨🌰', 'Casse-noisette'], ['mot', '🌱❄️', 'Perce-neige'],
  ['mot', '🚪🔑', 'Porte-clés'], ['mot', '📦🔓', 'Ouvre-boîte'], ['mot', '🧽🚗🌧️', 'Essuie-glace'], ['mot', '☂️🌧️', 'Parapluie'],
  ['mot', '🌻🔄', 'Tournesol'], ['mot', '🌞🏖️', 'Bronzage'],
];

// ---------------------------------------------------------------------------------------------------------------
// L'INTRUS — [4 éléments, indice de l'intrus (0-3), explication]
// ---------------------------------------------------------------------------------------------------------------
export const INTRUS = [
  [['🍎 Pomme', '🍌 Banane', '🥕 Carotte', '🍇 Raisin'], 2, 'La carotte est un légume : les trois autres sont des fruits.'],
  [['🐶 Chien', '🐱 Chat', '🐟 Poisson', '🐰 Lapin'], 2, 'Le poisson n’est pas un mammifère, les trois autres si.'],
  [['🚗 Voiture', '🚲 Vélo', '✈️ Avion', '🚂 Train'], 2, 'L’avion voyage dans les airs, les autres roulent au sol.'],
  [['🎸 Guitare', '🎻 Violon', '🥁 Batterie', '🎹 Piano'], 2, 'La batterie est une percussion ; les autres ont des cordes (même le piano !).'],
  [['⚽ Football', '🏀 Basket', '🎾 Tennis', '🏊 Natation'], 3, 'La natation se joue sans balle, les autres avec.'],
  [['🌹 Rose', '🌻 Tournesol', '🌷 Tulipe', '🌲 Sapin'], 3, 'Le sapin est un conifère, les autres sont des fleurs.'],
  [['🥐 Croissant', '🥖 Baguette', '🧀 Camembert', '🍣 Sushi'], 3, 'Le sushi vient du Japon : les autres sont des spécialités françaises.'],
  [['🐘 Éléphant', '🦒 Girafe', '🦁 Lion', '🐧 Manchot'], 3, 'Le manchot vit dans les régions froides, les autres en Afrique.'],
  [['❤️ Rouge', '💙 Bleu', '💛 Jaune', '💚 Vert'], 3, 'Rouge, bleu et jaune sont les couleurs primaires ; le vert est un mélange.'],
  [['🕷️ Araignée', '🐜 Fourmi', '🐝 Abeille', '🦋 Papillon'], 0, 'L’araignée a huit pattes : ce n’est pas un insecte, contrairement aux autres.'],
  [['🐍 Serpent', '🦎 Lézard', '🐢 Tortue', '🐸 Grenouille'], 3, 'La grenouille est un amphibien ; les autres sont des reptiles.'],
  [['🌳 Arbre', '🌲 Sapin', '🌴 Palmier', '🍄 Champignon'], 3, 'Le champignon n’est pas une plante.'],
  [['🧀 Fromage', '🥛 Lait', '🍦 Crème glacée', '🥚 Œuf'], 3, 'L’œuf n’est pas un produit laitier.'],
  [['📱 Téléphone', '💻 Ordinateur', '📺 Télévision', '📖 Livre'], 3, 'Le livre n’a pas besoin d’électricité.'],
  [['🥄 Cuillère', '🍴 Fourchette', '🔪 Couteau', '🍳 Poêle'], 3, 'La poêle sert à cuire : les autres sont des couverts.'],
  [['🚢 Bateau', '⛵ Voilier', '🛶 Canoë', '🚁 Hélicoptère'], 3, 'L’hélicoptère vole : les autres naviguent.'],
  [['🥕 Carotte', '🥦 Brocoli', '🥔 Pomme de terre', '🍓 Fraise'], 3, 'La fraise est un fruit, les autres sont des légumes.'],
  [['🎬 Cinéma', '🎭 Théâtre', '🎤 Concert', '🏊 Piscine'], 3, 'La piscine est un lieu de sport, les autres sont des lieux de spectacle.'],
  [['🐓 Coq', '🦆 Canard', '🦉 Hibou', '🐖 Cochon'], 3, 'Le cochon est un mammifère, les autres sont des oiseaux.'],
  [['🍎 Pomme', '🍐 Poire', '🍑 Pêche', '🍉 Pastèque'], 3, 'La pastèque pousse au ras du sol, les autres sur des arbres.'],
  [['🌽 Maïs', '🌾 Blé', '🍚 Riz', '🥔 Pomme de terre'], 3, 'La pomme de terre est un tubercule, les autres sont des céréales.'],
  [['🔨 Marteau', '🔧 Clé à molette', '✂️ Ciseaux', '🧹 Balai'], 3, 'Le balai sert au ménage, les autres sont des outils.'],
  [['🦇 Chauve-souris', '🐦 Moineau', '🦅 Aigle', '🦆 Canard'], 0, 'La chauve-souris est un mammifère, les autres sont des oiseaux.'],
  [['🍊 Orange', '🍋 Citron', '🍊 Mandarine', '🍓 Fraise'], 3, 'La fraise n’est pas un agrume.'],
  [['2', '4', '6', '9'], 3, '9 est impair, les autres sont pairs.'],
  [['3', '9', '12', '14'], 3, '14 n’est pas un multiple de 3.'],
  [['1', '4', '9', '15'], 3, '15 n’est pas un carré parfait (1, 4 et 9 le sont).'],
  [['5', '10', '25', '32'], 3, '32 n’est pas un multiple de 5.'],
  [['2', '3', '5', '9'], 3, '9 n’est pas un nombre premier (3 × 3).'],
  [['16', '25', '36', '40'], 3, '40 n’est pas un carré parfait.'],
  [['11', '22', '33', '45'], 3, '45 n’est pas un multiple de 11.'],
  [['Lundi', 'Mardi', 'Juin', 'Jeudi'], 2, 'Juin est un mois, les autres sont des jours.'],
  [['Janvier', 'Avril', 'Mars', 'Mercredi'], 3, 'Mercredi est un jour, les autres sont des mois.'],
  [['Paris', 'Rome', 'Madrid', 'Tokyo'], 3, 'Tokyo est en Asie, les autres capitales sont européennes.'],
  [['France', 'Espagne', 'Italie', 'Brésil'], 3, 'Le Brésil est en Amérique du Sud, les autres en Europe.'],
  [['Rouge', 'Bleu', 'Vert', 'Carré'], 3, 'Carré est une forme, pas une couleur.'],
  [['Rire', 'Courir', 'Sauter', 'Table'], 3, 'Table est un nom, les autres sont des verbes.'],
  [['Lion', 'Tigre', 'Panthère', 'Zèbre'], 3, 'Le zèbre n’est pas un félin.'],
  [['Football', 'Rugby', 'Handball', 'Judo'], 3, 'Le judo se pratique sans ballon.'],
  [['Seine', 'Loire', 'Rhône', 'Alpes'], 3, 'Les Alpes sont des montagnes, les autres sont des fleuves.'],
  [['Mont Blanc', 'Everest', 'Kilimandjaro', 'Seine'], 3, 'La Seine est un fleuve, les autres sont des sommets.'],
  [['Mercure', 'Vénus', 'Mars', 'La Lune'], 3, 'La Lune tourne autour de la Terre : ce n’est pas une planète.'],
  [['Méditerranée', 'Atlantique', 'Pacifique', 'Sahara'], 3, 'Le Sahara est un désert, les autres sont des mers ou des océans.'],
  [['Pierre', 'Feuille', 'Ciseaux', 'Crayon'], 3, 'Crayon n’est pas dans le jeu Pierre-Feuille-Ciseaux.'],
  [['Printemps', 'Été', 'Hiver', 'Soir'], 3, 'Le soir est un moment de la journée, les autres sont des saisons.'],
  [['Triangle', 'Carré', 'Rond', 'Pyramide'], 3, 'La pyramide a du volume (3D), les autres sont des formes plates.'],
  [['Piano', 'Flûte', 'Trompette', 'Saxophone'], 0, 'Le piano est un instrument à cordes frappées : les autres sont des instruments à vent.'],
  [['Chaise', 'Table', 'Armoire', 'Pomme'], 3, 'La pomme n’est pas un meuble.'],
  [['Hôpital', 'Pharmacie', 'Médecin', 'École'], 3, 'L’école ne soigne pas : les autres ont un lien avec la santé.'],
  [['Boulanger', 'Pâtissier', 'Boucher', 'Pompier'], 3, 'Le pompier ne travaille pas avec la nourriture.'],
  [['Cerise', 'Fraise', 'Tomate', 'Banane'], 3, 'La banane n’est pas rouge, les autres le sont.'],
  [['Lune', 'Étoile', 'Soleil', 'Nuage'], 3, 'Le nuage est dans l’atmosphère de la Terre, pas dans l’espace.'],
  [['Montre', 'Horloge', 'Réveil', 'Boussole'], 3, 'La boussole n’indique pas l’heure.'],
  [['Café', 'Thé', 'Chocolat chaud', 'Jus glacé'], 3, 'Le jus glacé est servi froid, les autres sont des boissons chaudes.'],
  [['Brosse à dents', 'Peigne', 'Savon', 'Marteau'], 3, 'Le marteau n’est pas un objet de toilette.'],
  [['Hiver', 'Neige', 'Glaçon', 'Désert'], 3, 'Le désert est chaud, les trois autres évoquent le froid.'],
  [['Violon', 'Alto', 'Violoncelle', 'Trombone'], 3, 'Le trombone est un instrument à vent, les autres sont à cordes frottées.'],
];

// ---------------------------------------------------------------------------------------------------------------
// DRAPEAUX — [code ISO, pays, capitale]. Les drapeaux sont des emojis (lettres régionales).
// ---------------------------------------------------------------------------------------------------------------
export const flag = (iso) => String.fromCodePoint(...[...iso].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
export const COUNTRIES = [
  ['FR', 'France', 'Paris'], ['DE', 'Allemagne', 'Berlin'], ['ES', 'Espagne', 'Madrid'], ['IT', 'Italie', 'Rome'], ['PT', 'Portugal', 'Lisbonne'],
  ['BE', 'Belgique', 'Bruxelles'], ['NL', 'Pays-Bas', 'Amsterdam'], ['CH', 'Suisse', 'Berne'], ['GB', 'Royaume-Uni', 'Londres'], ['IE', 'Irlande', 'Dublin'],
  ['SE', 'Suède', 'Stockholm'], ['NO', 'Norvège', 'Oslo'], ['DK', 'Danemark', 'Copenhague'], ['FI', 'Finlande', 'Helsinki'], ['PL', 'Pologne', 'Varsovie'],
  ['GR', 'Grèce', 'Athènes'], ['AT', 'Autriche', 'Vienne'], ['TR', 'Turquie', 'Ankara'], ['RU', 'Russie', 'Moscou'], ['UA', 'Ukraine', 'Kiev'],
  ['US', 'États-Unis', 'Washington'], ['CA', 'Canada', 'Ottawa'], ['MX', 'Mexique', 'Mexico'], ['BR', 'Brésil', 'Brasilia'], ['AR', 'Argentine', 'Buenos Aires'],
  ['CL', 'Chili', 'Santiago'], ['PE', 'Pérou', 'Lima'], ['CO', 'Colombie', 'Bogota'], ['CU', 'Cuba', 'La Havane'], ['JP', 'Japon', 'Tokyo'],
  ['CN', 'Chine', 'Pékin'], ['KR', 'Corée du Sud', 'Séoul'], ['IN', 'Inde', 'New Delhi'], ['TH', 'Thaïlande', 'Bangkok'], ['VN', 'Vietnam', 'Hanoï'],
  ['ID', 'Indonésie', 'Jakarta'], ['AU', 'Australie', 'Canberra'], ['NZ', 'Nouvelle-Zélande', 'Wellington'], ['EG', 'Égypte', 'Le Caire'], ['MA', 'Maroc', 'Rabat'],
  ['DZ', 'Algérie', 'Alger'], ['TN', 'Tunisie', 'Tunis'], ['SN', 'Sénégal', 'Dakar'], ['NG', 'Nigeria', 'Abuja'], ['KE', 'Kenya', 'Nairobi'],
  ['ZA', 'Afrique du Sud', 'Pretoria'], ['MG', 'Madagascar', 'Antananarivo'], ['SA', 'Arabie saoudite', 'Riyad'], ['PK', 'Pakistan', 'Islamabad'], ['HU', 'Hongrie', 'Budapest'],
  ['CZ', 'Tchéquie', 'Prague'], ['RO', 'Roumanie', 'Bucarest'], ['HR', 'Croatie', 'Zagreb'], ['IS', 'Islande', 'Reykjavik'], ['LU', 'Luxembourg', 'Luxembourg'],
  ['JM', 'Jamaïque', 'Kingston'], ['CM', 'Cameroun', 'Yaoundé'], ['ET', 'Éthiopie', 'Addis-Abeba'], ['PH', 'Philippines', 'Manille'], ['MY', 'Malaisie', 'Kuala Lumpur'],
  ['SG', 'Singapour', 'Singapour'], ['NP', 'Népal', 'Katmandou'], ['MN', 'Mongolie', 'Oulan-Bator'],
];

// ---------------------------------------------------------------------------------------------------------------
// BLIND TEST — mélodies du domaine public jouées par le synthétiseur de la TV.
// notes : [demi-tons par rapport au La 440 Hz, durée en temps] (null = silence). Do4 = -9, Ré4 = -7, Mi4 = -5, Fa4 = -4, Sol4 = -2…
// ---------------------------------------------------------------------------------------------------------------
const rep = (a, n = 2) => Array.from({ length: n }, () => a).flat(1);
export const MELODIES = [
  {
    title: 'Frère Jacques',
    bpm: 112,
    notes: [
      ...rep([[-9, 1], [-7, 1], [-5, 1], [-9, 1]]), ...rep([[-5, 1], [-4, 1], [-2, 2]]), ...rep([[-2, 0.5], [0, 0.5], [-2, 0.5], [-4, 0.5], [-5, 1], [-9, 1]]), ...rep([[-9, 1], [-14, 1], [-9, 2]]),
    ],
  },
  {
    title: 'Au clair de la lune',
    bpm: 100,
    notes: [
      ...rep([[-9, 1], [-9, 1], [-9, 1], [-7, 1], [-5, 2], [-7, 2], [-9, 1], [-5, 1], [-7, 1], [-7, 1], [-9, 4]]),
    ],
  },
  {
    title: 'Ah ! vous dirai-je, maman',
    bpm: 112,
    notes: [
      [-9, 1], [-9, 1], [-2, 1], [-2, 1], [0, 1], [0, 1], [-2, 2], [-4, 1], [-4, 1], [-5, 1], [-5, 1], [-7, 1], [-7, 1], [-9, 2],
      [-2, 1], [-2, 1], [-4, 1], [-4, 1], [-5, 1], [-5, 1], [-7, 2], [-2, 1], [-2, 1], [-4, 1], [-4, 1], [-5, 1], [-5, 1], [-7, 2],
      [-9, 1], [-9, 1], [-2, 1], [-2, 1], [0, 1], [0, 1], [-2, 2], [-4, 1], [-4, 1], [-5, 1], [-5, 1], [-7, 1], [-7, 1], [-9, 2],
    ],
  },
  {
    title: 'Joyeux anniversaire',
    bpm: 104,
    notes: [
      [-2, 0.75], [-2, 0.25], [0, 1], [-2, 1], [3, 1], [2, 2],
      [-2, 0.75], [-2, 0.25], [0, 1], [-2, 1], [5, 1], [3, 2],
      [-2, 0.75], [-2, 0.25], [10, 1], [7, 1], [3, 1], [2, 1], [0, 1],
      [8, 0.75], [8, 0.25], [7, 1], [3, 1], [5, 1], [3, 2],
    ],
  },
  {
    title: 'L’Ode à la joie',
    bpm: 116,
    notes: [
      [-5, 1], [-5, 1], [-4, 1], [-2, 1], [-2, 1], [-4, 1], [-5, 1], [-7, 1], [-9, 1], [-9, 1], [-7, 1], [-5, 1], [-5, 1.5], [-7, 0.5], [-7, 2],
      [-5, 1], [-5, 1], [-4, 1], [-2, 1], [-2, 1], [-4, 1], [-5, 1], [-7, 1], [-9, 1], [-9, 1], [-7, 1], [-5, 1], [-7, 1.5], [-9, 0.5], [-9, 2],
    ],
  },
  {
    title: 'Jingle Bells',
    bpm: 132,
    notes: [
      [-5, 1], [-5, 1], [-5, 2], [-5, 1], [-5, 1], [-5, 2], [-5, 1], [-2, 1], [-9, 1.5], [-7, 0.5], [-5, 4],
      [-4, 1], [-4, 1], [-4, 1.5], [-4, 0.5], [-4, 1], [-5, 1], [-5, 1], [-5, 0.5], [-5, 0.5], [-7, 1], [-7, 1], [-5, 1], [-7, 2], [-2, 2],
    ],
  },
  {
    title: 'Pour Élise',
    bpm: 126,
    notes: [
      [7, 0.5], [6, 0.5], [7, 0.5], [6, 0.5], [7, 0.5], [2, 0.5], [5, 0.5], [3, 0.5], [0, 1.5], [null, 0.5],
      [-9, 0.5], [-5, 0.5], [0, 0.5], [2, 1.5], [null, 0.5], [-5, 0.5], [-1, 0.5], [2, 0.5], [3, 1.5],
    ],
  },
  {
    title: 'La Symphonie n° 5 de Beethoven',
    bpm: 108,
    notes: [[10, 0.5], [10, 0.5], [10, 0.5], [6, 3], [null, 0.5], [8, 0.5], [8, 0.5], [8, 0.5], [5, 3]],
  },
];
/** Fausses réponses du Blind Test (autres titres célèbres, sans rapport avec les mélodies jouées). */
export const MELODY_DECOYS = ['Sur le pont d’Avignon', 'Alouette, gentille alouette', 'Il était un petit navire', 'Mon beau sapin', 'La Marseillaise', 'Le Lac des cygnes', 'Les Quatre Saisons', 'La Flûte enchantée', 'Le Beau Danube bleu', 'Carmen', 'Le Carnaval des animaux', 'La Danse des heures'];

// ---------------------------------------------------------------------------------------------------------------
// Voix de l'animateur des quiz et fin de partie. {nom} = un joueur, {noms} = plusieurs.
// ---------------------------------------------------------------------------------------------------------------
export const QHOST = {
  good: ['{nom} répond sans trembler : respect !', 'Bravo {nom} : la culture, ça ne s’invente pas !', '{nom} a eu le déclic avant tout le monde.'],
  fast: ['{nom} répond en un éclair : à ce rythme, on lui confie la télécommande !', 'Éclair au chocolat : {nom} est le plus rapide de la salle !'],
  none: ['Personne n’a la bonne réponse : l’animateur aussi a un petit blanc.', 'Zéro pointé collectif : la réponse était juste sous vos yeux.'],
  all: ['Tout le monde a trouvé : la salle est brillante (ou la question trop facile).', 'Un sans-faute collectif ! L’animateur applaudit, un peu vexé.'],
};
export const QINTRO = {
  whoami: ['Je te donne des indices, un par un : plus tu attends, moins ça rapporte… mais plus tu es sûr !', 'Qui suis-je ? Cinq indices, un seul bon coup : à toi de tenter ta chance au bon moment.'],
  rebus: ['Des emojis, un mystère : déchiffre le rébus avant les autres !', 'Les emojis parlent, à toi de les écouter : quel film, quelle expression, quel mot ?'],
  intrus: ['Quatre choses se ressemblent… sauf une. Trouve l’intrus, vite et bien !', 'Un intrus s’est glissé parmi quatre amis. Démasque-le avant ses voisins !'],
  flags: ['Tour du monde en un éclair : reconnais les drapeaux, retrouve les capitales !', 'Passeports prêts ? Drapeaux et capitales, sans escale !'],
  blindtest: ['Monte le son de la TV ! Reconnais la mélodie avant les autres.', 'Blind test : ferme les yeux, ouvre les oreilles et trouve le titre !'],
};
export const QFINALE = {
  title: ['Le grand vainqueur : {nom} !', '{nom} a le dernier mot !', 'Et le cerveau de la soirée est… {nom} !'],
  speech: [
    'Une salve d’applaudissements pour {nom}, dont le cerveau tourne visiblement plus vite que le reste du plateau réuni.',
    '{nom} repart avec la gloire éternelle et le droit de dire « je le savais » toute la semaine.',
    'Le jury n’a pas hésité une seconde : {nom} est le champion. Les autres peuvent toujours se consoler avec les gâteaux.',
  ],
  tieTitle: ['Égalité parfaite : {noms} !', 'Ex æquo en or : {noms}'],
  tieSpeech: ['Impossible de départager {noms} : l’animateur tente la pièce, puis renonce.', 'Duel au sommet entre {noms} : le public réclame une prolongation (ou un goûter).'],
  rank: { 1: '🏆 Cerveau de la soirée', 2: '🥈 Neurones en feu', 3: '🥉 Bonne culture', last: '🙈 Un peu dans la lune', other: '🧠 Joli parcours' },
  awards: { fast: '⚡ Le plus rapide', streak: '🔥 Série en or', perfect: '🎯 Sans faute', correct: '📚 Bon élève' },
  phone: {
    1: ['🏆 Cerveau de la soirée !', ['Tu en sais plus que tout le salon : le jury demande ton avis sur tout.', 'Aucune question ne t’a résisté. Le dictionnaire cherche un remplaçant.']],
    2: ['🥈 Neurones en feu', ['À un cheveu du titre : encore un quiz et ce sera pour toi !', 'Tu as frôlé la victoire. Le jury t’applaudit… presque aussi fort.']],
    3: ['🥉 Bonne culture', ['Un podium bien mérité, avec une petite mention « assez bien ».', 'Pas mal du tout : tu as des bases solides et un bon flair.']],
    last: ['🙈 Un peu dans la lune', ['Tu as rendu la soirée vivante, c’est l’essentiel. Les réponses viendront !', 'Même les plus grands ont des jours sans. Revanche ?']],
    other: ['🧠 Joli parcours', ['Tu as bien joué. Les questions de la prochaine fois n’auront qu’à bien se tenir.', 'Un bon moment de culture partagée : bravo à toi !']],
  },
};
