// Mots pour les jeux à deux : Mot-Mystère (5 lettres), Pendu et Anagramme (catégorie + mot).
// Tout est en MAJUSCULES, sans accents (le clavier du téléphone n'a que A-Z).

export const WORDS5 = `ACIDE AIGLE AIMER ALBUM ALLER AMOUR ANGLE ANNEE ARBRE ARMEE ASILE ATOME AUTRE AVION AVRIL BAGUE BALLE BANDE BANJO BARBE BARIL BASSE BATON BEIGE BETON BIERE BIJOU BLANC BLEUE BLOND BOIRE BOITE BOULE BRAVE BRAVO BRUIT BRUNE BULLE CABLE CADRE CALME CANAL CANNE CARTE CASSE CAUSE CHAIR CHAMP CHANT CHAUD CHIEN CHOSE CIBLE CLAIR CLOWN COEUR COLLE CORPS COUDE COURS COURT CRAIE CREME CRIER CROIX CYGNE DAMES DANSE DEBUT DENTS DEUIL DIGUE DOIGT DOUCE DRAME DRAPE DROIT DUVET ECOLE ECRAN EFFET ELEVE EMAIL ENFER ENVIE EPAIS EPICE ETAGE ETUDE EXTRA FAIRE FERME FETER FILLE FINIR FLEUR FLUTE FOIRE FORCE FORET FORME FOULE FRAIS FRERE FRUIT FUMEE GALET GARDE GAZON GENOU GLACE GOMME GRAIN GRAND GRAVE GUEPE GUIDE HABIT HAUTE HEROS HIBOU HORDE HOTEL HUILE IDEAL IMAGE INDEX ISSUE JAMBE JAUNE JEUNE JOUER JOUET JUGER JUSTE KOALA LAINE LAPIN LARGE LAVER LEGER LIEUX LIGNE LIVRE LOURD LOUPE LUTTE LYCEE MAGIE MAIRE MAMAN MANGE MARRE MATCH MATIN MELON MERCI METRO MONDE MORAL MOULE MUSEE NAGER NAVET NEIGE NOEUD NOIRE NOTRE NUAGE OCEAN OLIVE ONGLE OPERA ORAGE ORDRE OUTIL PAIRE PANDA PARIS PATTE PAUSE PERLE PHARE PIANO PIECE PINCE PISTE PLAGE PLUIE POINT POIRE POMME PORTE POSTE POULE PRIME PROIE QUEUE RADIO RAYON REGLE REINE ROBOT ROCHE ROUGE ROUTE ROYAL SABLE SALLE SALON SANTE SAUCE SAUTE SCENE SERRE SIGNE SINGE SOEUR SOLDE SOMME SORTE SOURD SPORT STADE STYLO SUCRE SUITE SUPER TABLE TANTE TAPIS TASSE TAUPE TEMPS TENIR TERRE TIGRE TITRE TOILE TOMBE TRAIN TRAIT TRIBU TROIS TUILE TUYAU USAGE USINE VACHE VAGUE VALSE VENIR VERRE VERTE VIDEO VIGNE VILLA VILLE VIRUS VITRE VIVRE VOILE VOLER VOTRE VOYOU ZEBRE ZESTE`
  .split(/\s+/)
  .filter((w) => /^[A-Z]{5}$/.test(w));

// [catégorie, mot]
export const HANG = [
  ['🐾 Animal', 'GIRAFE'], ['🐾 Animal', 'DAUPHIN'], ['🐾 Animal', 'KANGOUROU'], ['🐾 Animal', 'ECUREUIL'], ['🐾 Animal', 'HIPPOPOTAME'],
  ['🐾 Animal', 'PINGOUIN'], ['🐾 Animal', 'CROCODILE'], ['🐾 Animal', 'PAPILLON'], ['🐾 Animal', 'HERISSON'], ['🐾 Animal', 'ESCARGOT'],
  ['🐾 Animal', 'CAMELEON'], ['🐾 Animal', 'FLAMANT'], ['🐾 Animal', 'TORTUE'], ['🐾 Animal', 'PERROQUET'], ['🐾 Animal', 'LIBELLULE'],
  ['🍎 Fruit ou légume', 'FRAMBOISE'], ['🍎 Fruit ou légume', 'ARTICHAUT'], ['🍎 Fruit ou légume', 'CLEMENTINE'], ['🍎 Fruit ou légume', 'AUBERGINE'], ['🍎 Fruit ou légume', 'CONCOMBRE'],
  ['🍎 Fruit ou légume', 'ABRICOT'], ['🍎 Fruit ou légume', 'POTIRON'], ['🍎 Fruit ou légume', 'MANDARINE'], ['🍎 Fruit ou légume', 'CHAMPIGNON'], ['🍎 Fruit ou légume', 'PASTEQUE'],
  ['🌍 Pays', 'PORTUGAL'], ['🌍 Pays', 'ARGENTINE'], ['🌍 Pays', 'MADAGASCAR'], ['🌍 Pays', 'ALLEMAGNE'], ['🌍 Pays', 'AUSTRALIE'],
  ['🌍 Pays', 'NORVEGE'], ['🌍 Pays', 'SENEGAL'], ['🌍 Pays', 'THAILANDE'], ['🌍 Pays', 'ISLANDE'], ['🌍 Pays', 'MAROC'],
  ['🏙️ Ville', 'MARSEILLE'], ['🏙️ Ville', 'BARCELONE'], ['🏙️ Ville', 'STRASBOURG'], ['🏙️ Ville', 'MONTREAL'], ['🏙️ Ville', 'AMSTERDAM'],
  ['🏙️ Ville', 'BORDEAUX'], ['🏙️ Ville', 'LISBONNE'], ['🏙️ Ville', 'ISTANBUL'], ['🏙️ Ville', 'TOULOUSE'], ['🏙️ Ville', 'BRUXELLES'],
  ['👷 Métier', 'BOULANGER'], ['👷 Métier', 'PLOMBIER'], ['👷 Métier', 'INFIRMIERE'], ['👷 Métier', 'ARCHITECTE'], ['👷 Métier', 'POMPIER'],
  ['👷 Métier', 'JARDINIER'], ['👷 Métier', 'ELECTRICIEN'], ['👷 Métier', 'ASTRONAUTE'], ['👷 Métier', 'PHOTOGRAPHE'], ['👷 Métier', 'PATISSIER'],
  ['⚽ Sport', 'BASKETBALL'], ['⚽ Sport', 'NATATION'], ['⚽ Sport', 'ESCRIME'], ['⚽ Sport', 'BADMINTON'], ['⚽ Sport', 'GYMNASTIQUE'],
  ['⚽ Sport', 'HANDBALL'], ['⚽ Sport', 'PATINAGE'], ['⚽ Sport', 'ALPINISME'], ['⚽ Sport', 'TRIATHLON'], ['⚽ Sport', 'EQUITATION'],
  ['🏠 Objet de la maison', 'REFRIGERATEUR'], ['🏠 Objet de la maison', 'ASPIRATEUR'], ['🏠 Objet de la maison', 'MICROONDES'], ['🏠 Objet de la maison', 'CANAPE'], ['🏠 Objet de la maison', 'PARAPLUIE'],
  ['🏠 Objet de la maison', 'BOUILLOIRE'], ['🏠 Objet de la maison', 'TELEVISION'], ['🏠 Objet de la maison', 'OREILLER'], ['🏠 Objet de la maison', 'CASSEROLE'], ['🏠 Objet de la maison', 'CALENDRIER'],
  ['🍽️ Plat ou dessert', 'CROISSANT'], ['🍽️ Plat ou dessert', 'RATATOUILLE'], ['🍽️ Plat ou dessert', 'CHOCOLAT'], ['🍽️ Plat ou dessert', 'CHEESECAKE'], ['🍽️ Plat ou dessert', 'RACLETTE'],
  ['🍽️ Plat ou dessert', 'CREPES'], ['🍽️ Plat ou dessert', 'LASAGNES'], ['🍽️ Plat ou dessert', 'PROFITEROLES'], ['🍽️ Plat ou dessert', 'BAGUETTE'], ['🍽️ Plat ou dessert', 'TIRAMISU'],
  ['🎬 Loisir', 'ECHECS'], ['🎬 Loisir', 'RANDONNEE'], ['🎬 Loisir', 'KARAOKE'], ['🎬 Loisir', 'PHOTOGRAPHIE'], ['🎬 Loisir', 'JARDINAGE'],
  ['🎬 Loisir', 'CINEMA'], ['🎬 Loisir', 'ORIGAMI'], ['🎬 Loisir', 'ESCALADE'], ['🎬 Loisir', 'PETANQUE'], ['🎬 Loisir', 'BRICOLAGE'],
  ['🔬 Science', 'GRAVITE'], ['🔬 Science', 'VOLCAN'], ['🔬 Science', 'TELESCOPE'], ['🔬 Science', 'DINOSAURE'], ['🔬 Science', 'ELECTRON'],
  ['🔬 Science', 'GALAXIE'], ['🔬 Science', 'MOLECULE'], ['🔬 Science', 'MICROSCOPE'], ['🔬 Science', 'TORNADE'], ['🔬 Science', 'ARCENCIEL'],
].filter(([, w]) => /^[A-Z]{5,12}$/.test(w));
