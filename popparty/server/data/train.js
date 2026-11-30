// Contenu du « Train des Révélations » : un voyage en train, des questions « profondes » sur les joueurs, beaucoup d'humour.
// Questions : { w: wagon, q: question posée à chaque joueur, o: choix possibles }.

/** Wagons : décor et thème de chaque question. */
export const WAGONS = {
  resto: ['🍽️', 'Wagon-restaurant'],
  couchette: ['🛏️', 'Voiture-couchettes'],
  bagage: ['🧳', 'Wagon à bagages'],
  bar: ['🍹', 'Wagon-bar'],
  premiere: ['🎩', 'Première classe'],
  machiniste: ['🚂', 'Cabine du conducteur'],
  telephone: ['📱', 'Zone sans réseau'],
  quai: ['🚉', 'Sur le quai'],
};

/** Gares du trajet (noms inventés). */
export const STATIONS = [
  'Pétaouchnok-Centrale', 'Villedieu-les-Sandwichs', 'Saint-Retard-sur-Voie', 'Chamonix-les-Valises', 'Bordeaux-sur-Quai',
  'Trou-du-Réseau', 'Mont-Saint-Croissant', 'Les Chaussettes-sur-Marne', 'Perpignan-la-Sieste', 'Gare du Nord-Ouest-Sud',
  'Bourg-en-Bresse-Molle', 'Lyon-Perrache-Pas-Cher', 'Dijon-la-Moutarde', 'Terminus-Pas-Terminus', 'Sainte-Correspondance',
];

/** Annonces du contrôleur entre deux gares. {gare} = nom de la prochaine gare. */
export const ANNOUNCES = [
  'Prochaine gare : {gare}. Les voyageurs sans billet sont priés de sourire.',
  'Mesdames et messieurs, nous arrivons à {gare}. Descendez avec vos bagages… et vos secrets.',
  'Le train à destination de {gare} a quelques minutes de retard, mais énormément de charme.',
  'Attention au départ : {gare} approche. Oubliez vos soucis, gardez vos chaussettes.',
  'Votre contrôleur vous informe que {gare} existe réellement. Nous avons vérifié.',
  'Nous traversons une zone sans réseau : vous allez devoir vous parler. Courage.',
  'Rappel : il est interdit de ronfler en gare de {gare}. Hors gare, c’est toléré.',
  'Pour votre confort, le wagon-bar est ouvert. Les histoires gênantes sont offertes.',
  'Prochain arrêt : {gare}. Vérifiez que vous n’avez rien oublié, notamment votre dignité.',
  'Ici votre conducteur : le train roule, la bonne humeur aussi. Prochaine gare : {gare}.',
  'En raison d’un vieux sandwich sur la voie, nous repartons pour {gare} avec un léger retard.',
  'Bienvenue à bord ! Merci de ne pas déranger le conducteur, il écoute vos réponses.',
];

/** Questions tout public : chacun répond sur lui-même, les autres devinent. */
export const QUESTIONS = [
  { w: 'resto', q: 'Au wagon-restaurant, tu commandes…', o: ['Le plat du jour, sans réfléchir', 'Trois desserts, zéro plat', 'Ce que le voisin a commandé, en mieux', 'Un café et un regard mélancolique'] },
  { w: 'resto', q: 'Quelle phrase te ressemble le plus à table ?', o: ['« Je goûte juste un peu » (puis je finis l’assiette)', '« Il manque un peu de sel »', '« On partage ? » (non)', '« Je n’ai pas faim » (j’ai très faim)'] },
  { w: 'resto', q: 'Ta pire manie en mangeant ?', o: ['Je pioche dans l’assiette des autres', 'Je raconte ma vie la bouche pleine', 'Je photographie tout avant de goûter', 'Je mange trop vite et je regrette'] },
  { w: 'resto', q: 'Le dernier morceau du plat. Tu…', o: ['Le prends discrètement', 'Insistes pour qu’un autre le prenne… puis le regrettes', 'Le coupes en deux avec une précision chirurgicale', 'Lances un duel de regards'] },
  { w: 'resto', q: 'Quand l’addition arrive, tu…', o: ['Sors ta carte avant tout le monde', 'Disparais subitement aux toilettes', 'Calcules à l’euro près', 'Dis « on verra ça plus tard »'] },
  { w: 'resto', q: 'Ton super-pouvoir en cuisine ?', o: ['Réussir à brûler de l’eau', 'Tout rater sauf les pâtes', 'Impressionner tout le monde avec une omelette', 'Commander une pizza avec style'] },
  { w: 'couchette', q: 'Dans la couchette, tu es celui qui…', o: ['Ronfle comme un tracteur', 'Parle en dormant (des trucs inquiétants)', 'Se réveille toutes les 20 minutes', 'Dort déjà avant que le train parte'] },
  { w: 'couchette', q: 'À quelle heure te couches-tu vraiment ?', o: ['Tôt : je suis une mamie dans un corps de jeune', 'À minuit pile', 'Très tard, « juste une dernière vidéo »', 'Je ne me couche pas, je m’effondre'] },
  { w: 'couchette', q: 'Ta pire habitude au lit ?', o: ['Je regarde mon téléphone jusqu’à m’endormir dessus', 'Je prends toute la couette', 'Je colle mes pieds froids sur les autres', 'Je repense à mes erreurs depuis 2009'] },
  { w: 'couchette', q: 'Ton rêve le plus fréquent ?', o: ['Je vole', 'Je suis nu(e) devant tout le monde', 'Je rate un train ou un examen', 'Je mange des trucs improbables'] },
  { w: 'couchette', q: 'Quand ton réveil sonne, tu…', o: ['Bondis du lit, motivé(e)', 'Fais « snooze » sept fois', 'Fais semblant de ne rien entendre', 'Négocies avec lui, à voix haute'] },
  { w: 'bagage', q: 'Pour un week-end, ta valise contient…', o: ['Le strict minimum : une brosse à dents', 'Quatre paires de chaussures « au cas où »', 'Mon oreiller, parce que je suis sérieux(se)', 'Rien : je compte emprunter'] },
  { w: 'bagage', q: 'Tu perds ta valise. Qu’est-ce qui te manquerait le plus ?', o: ['Mon chargeur', 'Mes chaussettes préférées', 'Mon doudou (je n’ai pas honte)', 'Rien : j’avais déjà tout oublié'] },
  { w: 'bagage', q: 'Dans ton sac, on trouve forcément…', o: ['Un vieux ticket de caisse', 'Dix stylos dont aucun ne marche', 'Une barre de céréales fossilisée', 'Un objet dont j’ignore l’origine'] },
  { w: 'bagage', q: 'Ton rapport au rangement ?', o: ['Tout est classé par couleur', 'Un désordre organisé (je retrouve tout !)', 'Je range seulement quand quelqu’un vient', 'La chaise avec les vêtements « propres »'] },
  { w: 'bar', q: 'Dans une soirée, tu es…', o: ['Le DJ officiel (personne ne l’a demandé)', 'Celui qui parle au chien', 'Celui qui reste près du buffet', 'Celui qui part sans dire au revoir'] },
  { w: 'bar', q: 'Ton rire, c’est plutôt…', o: ['Silencieux, avec des soubresauts', 'Un éclat de volaille', 'Qui part tout seul cinq minutes après la blague', 'Poli : je ne ris jamais vraiment'] },
  { w: 'bar', q: 'Quelqu’un raconte une histoire que tu connais déjà. Tu…', o: ['Fais semblant de la découvrir', 'Finis ses phrases', 'Sors ton téléphone', 'Dis « ah oui, la fois où… » et racontes TA version'] },
  { w: 'bar', q: 'Ton mode de conversation préféré ?', o: ['Les messages vocaux de 4 minutes', 'L’appel vidéo en pyjama', 'Le SMS d’un mot : « ok »', 'Le hochement de tête'] },
  { w: 'bar', q: 'On te propose une sortie imprévue. Tu dis…', o: ['« Carrément ! »', '« Euh, laisse-moi réfléchir… » (non)', '« Je regarde et je te dis »', '« Je ne peux pas, j’ai un truc »'] },
  { w: 'premiere', q: 'Tu gagnes un million. Premier achat ?', o: ['Une maison avec un toboggan', 'Un billet d’avion sans retour', 'Des abonnements pour tout', 'Je le place (adulte raisonnable)'] },
  { w: 'premiere', q: 'Quelle qualité te flatte le plus ?', o: ['Drôle', 'Intelligent(e)', 'Généreux(se)', 'Imprévisible'] },
  { w: 'premiere', q: 'Ton plus grand défaut ?', o: ['Toujours en retard', 'Je ne réponds jamais aux messages', 'Têtu(e) comme un âne', 'Je promets « 5 minutes » puis je disparais'] },
  { w: 'premiere', q: 'Quel talent caché aimerais-tu avoir ?', o: ['Chanter comme un ange', 'Parler douze langues', 'Faire disparaître des objets', 'Dormir n’importe où, n’importe quand'] },
  { w: 'premiere', q: 'Quand tu as tort, tu…', o: ['Avoues tout de suite (rare)', 'Changes de sujet', 'Dis « ça dépend… »', 'Continues avec une confiance totale'] },
  { w: 'machiniste', q: 'Tu rates ton train. Ta réaction ?', o: ['Je cours comme dans un film', 'Je blâme tout le monde sauf moi', 'Je m’assois et je mange un sandwich', 'Je pleure discrètement dans un café'] },
  { w: 'machiniste', q: 'En voyage, tu es plutôt…', o: ['Planificateur : tableau Excel inclus', 'Aventurier : on verra sur place', 'Touriste : photo devant chaque truc', 'Dormeur : je visite mes paupières'] },
  { w: 'machiniste', q: 'Le conducteur annonce « 2 heures de retard ». Tu…', o: ['Respires profondément (faux calme)', 'Râles plus fort que tout le monde', 'Te fais un copain dans le wagon', 'Dors'] },
  { w: 'machiniste', q: 'Pendant un long trajet, tu…', o: ['Regardes par la fenêtre en faisant le philosophe', 'Joues sur ton téléphone', 'Dors la bouche ouverte', 'Manges tout ce que tu as emporté'] },
  { w: 'machiniste', q: 'En voyage, tu pars avec…', o: ['Un guide de 300 pages', 'Rien : l’improvisation totale', 'Mon doudou, en cachette', 'Trois sandwichs d’avance'] },
  { w: 'telephone', q: 'Ton téléphone est à 3 %. Tu…', o: ['Paniques en silence', 'Cherches une prise comme un naufragé', 'Joues ta vie à pile ou face', 'T’en fiches : c’est reposant'] },
  { w: 'telephone', q: 'Ton nombre de messages non lus ?', o: ['Zéro : je suis un robot', 'Une dizaine', 'Plus de 200', 'Je ne regarde même plus'] },
  { w: 'telephone', q: 'Ta galerie photo contient surtout…', o: ['Des captures d’écran inutiles', 'Mon chat ou mon chien (ou ceux des autres)', 'De la nourriture', 'Des photos floues de rien du tout'] },
  { w: 'telephone', q: 'Ton plus gros mensonge du quotidien ?', o: ['« Je suis en route »', '« Je n’ai pas vu ton message »', '« Je n’ai pas faim »', '« Oui oui, j’ai compris »'] },
  { w: 'quai', q: 'Ta plus grande peur ?', o: ['Perdre mon téléphone', 'Les araignées', 'Parler en public', 'Un « il faut qu’on parle »'] },
  { w: 'quai', q: 'Si tu disparaissais un an, qui s’en apercevrait en premier ?', o: ['Ma famille', 'Mon pote qui me doit de l’argent', 'Mon patron', 'Le chat ou le facteur'] },
  { w: 'quai', q: 'La chose la plus courageuse que tu aies faite ?', o: ['Dire « je t’aime »', 'Chanter en public', 'Avouer que j’avais tort', 'Goûter un plat inconnu à l’étranger'] },
  { w: 'quai', q: 'Tu préfères être…', o: ['Riche mais seul(e)', 'Pauvre mais entouré(e)', 'Célèbre mais détesté(e)', 'Inconnu(e) mais heureux(se)'] },
  { w: 'quai', q: 'Qu’est-ce qui te rend le plus nostalgique ?', o: ['Les dessins animés du samedi matin', 'Les vacances chez les grands-parents', 'Les premières amours', 'Les goûters d’école'] },
  { w: 'quai', q: 'Dans dix ans, tu te vois…', o: ['Sur une île avec un cocotier', 'Chef d’entreprise (ou chef de gare)', 'Entouré(e) d’animaux', 'Au même endroit, en plus sage'] },
  { w: 'quai', q: 'Ton plus grand regret ?', o: ['Ne pas avoir osé', 'Avoir trop osé', 'Mon ancienne coupe de cheveux', 'Aucun : je suis déjà parfait(e)'] },
  { w: 'quai', q: 'Si tu étais un animal, tu serais…', o: ['Un chat : je dors, je juge', 'Un chien : content de tout', 'Un paresseux : lent mais heureux', 'Un pigeon : partout, tout le temps'] },
  { w: 'quai', q: 'Quel super-pouvoir choisirais-tu ?', o: ['Voler', 'Lire dans les pensées', 'Voyager dans le temps', 'Devenir invisible'] },
  { w: 'quai', q: 'Si ta vie était un film, ce serait…', o: ['Une comédie romantique', 'Un film catastrophe', 'Un dessin animé', 'Un documentaire sur les pigeons'] },
  { w: 'quai', q: 'La phrase que tu dis le plus souvent ?', o: ['« Je suis fatigué(e) »', '« On verra »', '« C’est pas ma faute »', '« J’ai faim »'] },
  { w: 'quai', q: 'Ton rapport au sport ?', o: ['Je cours… après le bus', 'Je fais du sport devant la télé', 'Dix minutes d’échauffement, puis fin de séance', 'Marathonien(ne) du canapé'] },
  { w: 'quai', q: 'En cas de crise, ta qualité principale ?', o: ['Je garde mon sang-froid', 'Je fais des blagues (mauvaises)', 'Je prends des notes', 'Je cherche un snack'] },
  { w: 'quai', q: 'Ta pire excuse pour arriver en retard ?', o: ['Il y avait des embouteillages sur mon palier', 'Mon réveil m’a trahi(e)', 'J’ai croisé un chat', 'Je n’avais pas vu l’heure (si, si)'] },
  { w: 'quai', q: 'Ton talent le plus inutile ?', o: ['Remuer les oreilles', 'Imiter des animaux', 'Retenir des plaques d’immatriculation', 'Plier des serviettes en cygne'] },
  { w: 'quai', q: 'Quand tu es vraiment heureux(se), tu…', o: ['Chantes (faux)', 'Danses dans la cuisine', 'Tapes des mains comme un phoque', 'Souris comme un nigaud'] },
  { w: 'quai', q: 'Ton plus gros fou rire, c’était…', o: ['À un enterrement (oups)', 'En réunion ou en cours', 'Devant la chute de quelqu’un d’autre', 'À cause d’un mot qui sonne drôle'] },
  { w: 'quai', q: 'Quel genre de voisin es-tu ?', o: ['Celui qui fait des gâteaux', 'Celui qui met la musique à 23 h', 'Le fantôme : on ne me voit jamais', 'Celui qui surveille tout par le judas'] },
  { w: 'quai', q: 'Invisible pendant une heure, tu commencerais par…', o: ['Entrer dans une pâtisserie', 'Écouter les conversations', 'Faire peur à un ami', 'Dormir dans un lit d’hôtel de luxe'] },
  { w: 'quai', q: 'Quelle odeur te rend heureux(se) ?', o: ['Le pain chaud', 'La pluie sur la terre', 'Le café du matin', 'Le feu de bois'] },
  { w: 'quai', q: 'Tes clés sont introuvables. Elles sont…', o: ['Dans ma poche (mais pas celle-là)', 'Dans le frigo, allez savoir pourquoi', 'Sur moi, comme toujours', 'Perdues : c’est un style de vie'] },
  { w: 'quai', q: 'Un jour de congé imprévu. Tu fais…', o: ['Rien, avec passion', 'Un road trip improvisé', 'Le ménage (par nervosité)', 'Une sieste de cinq heures'] },
  { w: 'quai', q: 'Quelle célébrité aimerais-tu avoir comme voisin ?', o: ['Un chef cuisinier', 'Un humoriste', 'Un champion de sport', 'Un magicien'] },
  { w: 'resto', q: 'Ton rapport à la salade ?', o: ['Je la mange… à la fin, par politesse', 'C’est de la décoration pour le plat', 'J’adore, je ne mens même pas', 'Seulement si elle est cachée sous le fromage'] },
  { w: 'resto', q: 'Au restaurant, tu choisis ton plat…', o: ['En 10 secondes chrono', 'Après avoir relu le menu trois fois', 'En copiant ce que prend l’autre', 'Quand le serveur revient pour la 4e fois'] },
  { w: 'resto', q: 'Le pain sur la table, c’est…', o: ['Mon entrée, mon plat et mon dessert', 'Un décor que je touche à peine', 'Une arme pour nettoyer l’assiette', 'Le meilleur moment du repas'] },
  { w: 'resto', q: 'Ton niveau de piquant ?', o: ['Zéro : le poivre me fait pleurer', 'Doux, comme un chaton', 'Je dis « fort » mais je transpire', 'Je croque des piments pour le plaisir'] },
  { w: 'resto', q: 'Un plat raté, tu le sers à…', o: ['Personne : je le mange en cachette', 'Mes invités, avec un grand sourire', 'Mon chien, qui ne dit rien', 'La poubelle, avec les honneurs'] },
  { w: 'resto', q: 'Ton petit-déjeuner idéal ?', o: ['Un café noir et le silence', 'Des tartines en quantité industrielle', 'Des céréales dans un bol géant', 'Rien, et je regrette à 10 h'] },
  { w: 'couchette', q: 'Pour dormir, il te faut absolument…', o: ['Le silence total', 'Un bruit de fond (pluie, ventilo, télé)', 'Mon oreiller préféré', 'Un câlin, un doudou ou un chat'] },
  { w: 'couchette', q: 'Le dimanche matin, tu…', o: ['Te lèves à l’aube, plein d’énergie', 'Traînes en pyjama jusqu’à midi', 'Fais la grasse mat’ puis tu culpabilises', 'Dors pour rattraper toute la semaine'] },
  { w: 'couchette', q: 'Tu te réveilles en pleine nuit. Tu…', o: ['Te rendors en deux secondes', 'Regardes l’heure et paniques', 'Vas inspecter le frigo', 'Repenses à une gêne vieille de dix ans'] },
  { w: 'couchette', q: 'Ta position de sieste favorite ?', o: ['Affalé(e) sur le canapé', 'Assis(e), la tête qui tombe', 'Sous la couette, en boule', 'N’importe où, même debout'] },
  { w: 'couchette', q: 'Le matin, il te faut combien de cafés ?', o: ['Aucun : je suis naturellement pétillant(e)', 'Un, et on ne me parle pas avant', 'Trois, et je tremble un peu', 'Pas de café : je suis un mystère'] },
  { w: 'bagage', q: 'Tu fais ta valise…', o: ['La veille, avec une liste', 'Une heure avant de partir', 'Dans la voiture, en roulant (presque)', 'Je ne la défais jamais vraiment'] },
  { w: 'bagage', q: 'Combien de paires de chaussures pour un week-end ?', o: ['Une seule : celles que je porte', 'Deux, c’est raisonnable', 'Quatre, on ne sait jamais', 'Aucune : je voyage pieds nus, en esprit'] },
  { w: 'bagage', q: 'Ta trousse de toilette contient…', o: ['Le strict nécessaire', 'Trois produits que je n’utilise jamais', 'Une pharmacie complète', 'Des échantillons récupérés dans les hôtels'] },
  { w: 'bagage', q: 'Au retour de voyage, ta valise…', o: ['Est vidée dans l’heure', 'Reste ouverte au milieu du salon', 'Attend deux semaines pour être vidée', 'Est devenue un meuble'] },
  { w: 'bagage', q: 'Dans ton sac de voyage, il y a toujours…', o: ['Un câble qui ne sert à rien', 'Un en-cas pour survivre', 'Un livre que je ne lirai pas', 'Un objet porte-bonheur secret'] },
  { w: 'bar', q: 'Pour animer une soirée, tu…', o: ['Lances un jeu de société', 'Mets la musique que personne n’a demandée', 'Racontes une anecdote (la même qu’hier)', 'Prépares les gâteaux puis disparais'] },
  { w: 'bar', q: 'À l’anniversaire d’un ami, tu offres…', o: ['Un cadeau fait main, avec amour', 'Une carte et un grand sourire', 'Un truc pris à la dernière minute', 'Quelque chose d’utile et un peu triste'] },
  { w: 'bar', q: 'Quand on chante « Joyeux anniversaire », tu…', o: ['Chantes fort et faux', 'Remues les lèvres sans un son', 'Filmes la scène', 'Cherches la sortie'] },
  { w: 'bar', q: 'Ton style de danse ?', o: ['Le robot rouillé', 'Le poulet qui s’échappe', 'La vague (sans la mer)', 'Je ne danse pas, j’observe'] },
  { w: 'bar', q: 'Au karaoké, tu choisis…', o: ['Un grand classique que tout le monde connaît', 'Un titre beaucoup trop aigu pour moi', 'Un slow, pour le drame', 'Aucune chanson : je tiens le micro des autres'] },
  { w: 'bar', q: 'Dans un groupe d’amis, tu es celui qui…', o: ['Organise tout', 'Propose et n’y va pas', 'Arrive en retard avec le sourire', 'Répond « on verra » à tout'] },
  { w: 'premiere', q: 'Ta plus grande fierté ?', o: ['Un exploit sportif (marcher vite)', 'Ma cuisine et mes recettes secrètes', 'Mes amis, que j’ai su garder', 'Ne m’être pas perdu(e) depuis un mois'] },
  { w: 'premiere', q: 'Tu devrais écrire un livre sur…', o: ['Mes mésaventures de transport', 'Mon amour des siestes', 'Mes recettes ratées', 'Les gens qui m’ont fait rire'] },
  { w: 'premiere', q: 'Si tu devenais célèbre, ce serait pour…', o: ['Une danse ridicule', 'Un talent inattendu', 'Une phrase culte', 'Une gaffe diffusée partout'] },
  { w: 'premiere', q: 'On te remet un trophée. Ton discours ?', o: ['Trois mots, merci, au revoir', 'Dix minutes de remerciements', 'Une blague qui ne marche pas', 'Je fais semblant d’être malade'] },
  { w: 'premiere', q: 'Ton rapport à l’argent de poche ?', o: ['Je compte tout, centime par centime', 'Il disparaît, je ne sais jamais où', 'Je le garde pour un « jour spécial »', 'Je le dépense en snacks avant midi'] },
  { w: 'machiniste', q: 'En voiture, tu es plutôt…', o: ['Chauffeur sérieux, mains à dix heures dix', 'Copilote qui commente tout', 'Passager endormi avant le premier virage', 'DJ officiel du trajet'] },
  { w: 'machiniste', q: 'Le GPS dit « tournez à droite ». Tu…', o: ['Obéis sans discuter', 'Doutes et tournes à gauche', 'Argumentes avec lui', 'Prends le chemin le plus long, par principe'] },
  { w: 'machiniste', q: 'En avion, tu…', o: ['Dors avant le décollage', 'Regardes tous les films', 'Mets ton masque de nuit et ignores le monde', 'Surveilles chaque turbulence comme un hibou'] },
  { w: 'machiniste', q: 'Ta première pensée en arrivant à l’hôtel ?', o: ['Tester le lit', 'Chercher la télécommande', 'Photographier la vue', 'Vérifier le petit-déjeuner'] },
  { w: 'machiniste', q: 'Pour un voyage entre amis, tu es…', o: ['Le GPS humain', 'L’ambianceur qui chante', 'Celui qui perd les billets', 'Le sage qui calme tout le monde'] },
  { w: 'telephone', q: 'Ton fond d’écran, c’est…', o: ['Une photo de mes proches', 'Un paysage magnifique (pas pris par moi)', 'Un animal mignon', 'Celui d’origine, jamais changé'] },
  { w: 'telephone', q: 'Tu reçois un vocal de 5 minutes. Tu…', o: ['L’écoutes en entier, avec respect', 'Le passes en vitesse x2', 'Réponds « je t’appelle »… sans le faire', 'Fais semblant de l’avoir écouté'] },
  { w: 'telephone', q: 'Combien d’onglets ouverts sur ton navigateur ?', o: ['Un seul, par discipline', 'Une dizaine', 'Plus de 40, je n’ose plus les fermer', 'Je ne sais pas, il a planté'] },
  { w: 'telephone', q: 'Ton réflexe en cas d’ennui ?', o: ['Ouvrir une application au hasard', 'Regarder si j’ai des notifications', 'Parler à un inconnu (ou au chat)', 'Rêvasser en fixant le mur'] },
  { w: 'telephone', q: 'Ton mot de passe ressemble à…', o: ['Un roman de 30 caractères', 'Le prénom de mon animal + 123', 'Toujours le même, depuis dix ans', 'Je clique sur « mot de passe oublié »'] },
  { w: 'quai', q: 'Un détail qui te rend fou/folle ?', o: ['Quelqu’un qui mâche bruyamment', 'Un stylo qui ne marche plus', 'Une file d’attente interminable', 'Les gens qui parlent pendant le film'] },
  { w: 'quai', q: 'Ta plus grande prise de risque récente ?', o: ['Goûter un plat bizarre', 'Envoyer un message sans le relire', 'Prendre une route inconnue', 'Dire non à une invitation'] },
  { w: 'quai', q: 'Ton plus gros achat inutile ?', o: ['Un gadget de cuisine jamais utilisé', 'Un appareil de sport devenu porte-manteau', 'Des vêtements jamais portés', 'Un abonnement que j’ai oublié'] },
  { w: 'quai', q: 'Avec quel personnage de dessin animé dînerais-tu ?', o: ['Un chat qui parle', 'Un robot sympa', 'Un sorcier gourmand', 'Un lion un peu dramatique'] },
  { w: 'quai', q: 'Ton plus beau souvenir de vacances ?', o: ['Un coucher de soleil', 'Un fou rire de groupe', 'Un plat inoubliable', 'Une sieste parfaite sur la plage'] },
];

/** Questions plus piquantes : ajoutées seulement si le mode 18+ du salon est activé. Grivois, jamais explicite. */
export const ADULT_QUESTIONS = [
  { w: 'bar', q: 'Premier rendez-vous. Tu…', o: ['Prépares douze sujets de conversation', 'Arrives en avance et attends au bar', 'Arrives en retard, avec tout ton charme', 'Annules par message à la dernière minute'] },
  { w: 'bar', q: 'Ton pire râteau ?', o: ['Embrasser quelqu’un… qui tourne la tête', 'Me tromper de prénom', 'Dire « et toi ? » alors qu’on n’a rien demandé', 'Aucun : je suis un(e) tombeur(se) (non)'] },
  { w: 'bar', q: 'Ta technique de drague préférée ?', o: ['Le regard intense (trois secondes)', 'Une blague nulle mais assumée', 'Offrir un verre', 'Le « tu viens souvent ici ? »'] },
  { w: 'telephone', q: 'Ton plus gros guilty pleasure ?', o: ['Les séries à l’eau de rose', 'Des chansons que je nie connaître', 'Des vidéos de chatons à 3 h du matin', 'Stalker mon ex sur les réseaux'] },
  { w: 'telephone', q: 'Un SMS à envoyer à ton ex. Tu…', o: ['L’écris et l’effaces douze fois', 'L’envoies à 2 h du matin (erreur)', 'Ne l’écris jamais (adulte)', 'Le fais écrire par un copain'] },
  { w: 'bar', q: 'Un verre de trop et tu…', o: ['Chantes au karaoké sans t’arrêter', 'Dis des vérités à tout le monde', 'Danses comme si personne ne regardait', 'Pleures en parlant de ton ex'] },
  { w: 'bar', q: 'Ta plus grande folie après quelques verres ?', o: ['Un tatouage (ou l’idée d’un tatouage)', 'Un message à la mauvaise personne', 'Un discours devant tout le monde', 'Un « on se baigne tout habillés ? »'] },
  { w: 'couchette', q: 'Ton défaut que ton/ta partenaire connaît trop bien ?', o: ['Je prends toute la couette', 'Je ronfle', 'Je ne finis jamais mes phrases', 'Je ne range jamais ma moitié du lit'] },
  { w: 'couchette', q: 'Ton pire fail en intimité (version drôle) ?', o: ['Un fou rire au pire moment', 'Une crampe inopportune', 'Un téléphone qui sonne', 'La couette qui tombe par terre'] },
  { w: 'quai', q: 'Le meilleur endroit pour un premier baiser ?', o: ['Sous la pluie', 'Sur un pont', 'Au cinéma, dans le noir', 'Pendant un feu d’artifice'] },
  { w: 'premiere', q: 'Ta soirée romantique idéale ?', o: ['Un dîner aux chandelles', 'Un pique-nique improvisé', 'Un film sous la couette', 'Une soirée dansante'] },
  { w: 'premiere', q: 'Ton secret le plus honteux ?', o: ['J’ai déjà ri à une blague sans la comprendre', 'Je n’ai jamais vu un film culte', 'Je mens sur mon âge (dans ma tête)', 'Je dors avec un doudou'] },
  { w: 'premiere', q: 'Qu’est-ce qui te fait fondre ?', o: ['Un compliment sincère', 'Un cadeau surprise', 'Un regard qui dure', 'Une imitation d’animal (rare)'] },
  { w: 'telephone', q: 'Ton emoji le plus utilisé ?', o: ['😂', '😘', '🙃', '🔥'] },
  { w: 'telephone', q: 'Ta pire erreur de message vocal ?', o: ['L’envoyer à la mauvaise personne', 'Laisser le micro ouvert', 'Soupirer trop fort', 'Dire « je t’aime » à ma mère… et à mon patron'] },
  { w: 'bar', q: 'Ton rapport au flirt ?', o: ['Naturel', 'Maladroit mais mignon', 'Un sport de compétition', 'Je ne comprends pas quand on flirte avec moi'] },
  { w: 'premiere', q: 'Ton plus gros « red flag » assumé ?', o: ['Je réponds en trois jours', 'Je suis toujours en retard', 'Je suis jaloux(se) de mon chat', 'Je « like » les photos de mon ex'] },
  { w: 'bagage', q: 'Ton rituel avant un rendez-vous ?', o: ['Douche + trois tenues', 'Une musique à fond', 'Je me parle dans le miroir', 'Un petit verre de courage'] },
  { w: 'telephone', q: 'Un message de nuit : « tu dors ? ». Tu…', o: ['Réponds, bien sûr', 'Fais semblant de dormir', 'Le montres à tes amis', 'Bloques (sécurité)'] },
  { w: 'bar', q: 'Ton talent en soirée ?', o: ['Imiter quelqu’un', 'Danser en solo', 'Raconter des histoires vraies (exagérées)', 'Faire disparaître les chips'] },
  { w: 'couchette', q: 'Lendemain de soirée, ta première pensée ?', o: ['Où est mon téléphone ?', 'Qu’ai-je dit hier ?', 'De l’eau, de l’eau, de l’eau', 'Je recommence ce soir'] },
  { w: 'resto', q: 'Qui paie au restaurant au premier rendez-vous ?', o: ['Moi, avec panache', 'On partage, c’est moderne', 'Celui qui a invité', 'Le perdant de pierre-feuille-ciseaux'] },
  { w: 'resto', q: 'Ton plus gros mensonge à un rendez-vous ?', o: ['« J’adore ce film »', '« Je suis très sportif(ve) »', '« Je cuisine très bien »', '« Je suis toujours à l’heure »'] },
  { w: 'quai', q: 'Qu’est-ce qui te fait craquer chez quelqu’un ?', o: ['L’humour', 'Le sourire', 'Le mystère', 'La façon de cuisiner'] },
  { w: 'bar', q: 'Quel est ton compliment préféré ?', o: ['« Tu es drôle »', '« Tu sens bon »', '« Tu es un mystère »', '« Tu fais la meilleure omelette »'] },
];

/** Confessions : phrase à compléter (réponse libre, les autres votent pour la plus drôle). */
export const CONFESS = [
  'Dans le train, mon pire voisin serait quelqu’un qui…',
  'Ma pire excuse pour avoir raté mon train : …',
  'Le message que je ne voudrais surtout pas laisser sur le répondeur de mon patron : …',
  'Mon secret le plus ridicule : …',
  'Ce que je ferais si je n’avais aucune conséquence à craindre pendant dix minutes : …',
  'Le pire cadeau que j’aie reçu : …',
  'Ma façon de dire adieu à un sandwich : …',
  'Le titre de ma biographie : …',
  'Ce que mon chat (ou mon chien) pense vraiment de moi : …',
  'Mon plus gros mensonge d’enfance : …',
  'Ma réplique quand le contrôleur me demande mon billet et que je ne l’ai pas : …',
  'La première chose que je dirais à mon moi de dix ans : …',
  'Mon pire moment de honte en public : …',
  'Ce que je fais quand je suis seul(e) dans un ascenseur : …',
  'Mon meilleur conseil de vie (qui n’est pas un bon conseil) : …',
  'Si j’étais une annonce en gare, je dirais : « … »',
  'Mon rêve le plus bizarre : …',
  'Ma superstition la plus absurde : …',
  'Ce que je cache au fond de mon sac : …',
  'Ma plus grande peur dans un train : …',
  'Le surnom que j’aimerais qu’on me donne : …',
  'Mon plat signature (catastrophique) : …',
  'Ce que je murmure à mon réveil le matin : …',
  'Pourquoi je mérite le dernier siège libre : …',
];

/** Confessions piquantes (mode 18+). */
export const ADULT_CONFESS = [
  'Mon pire râteau de tous les temps : …',
  'Ma phrase de drague la plus honteuse : …',
  'Ce que j’ai dit après un verre de trop : …',
  'Le texto que je regrette d’avoir envoyé : …',
  'Mon plus gros fail pendant un rendez-vous : …',
  'Ce que je ne dirais jamais à ma belle-famille : …',
  'Mon surnom coquin raté : …',
  'La pire excuse pour partir d’une soirée : …',
  'Ce que mon profil de rencontre devrait vraiment dire : …',
  'La chose la plus audacieuse que j’aie faite (version tout public) : …',
];

/** Réponses des robots pour les confessions. */
export const BOT_CONFESS = [
  'Je parle à mon réveil comme à un collègue.',
  'Un sandwich au thon à huit heures du matin.',
  'Je dis « ça marche » sans avoir rien compris.',
  'Je fais semblant de dormir pour éviter la conversation.',
  'Je cache des chips dans le placard à chaussures.',
  'Je salue les pigeons, ils me connaissent.',
  'Mon chat me juge, et il a raison.',
  'Je cours après le train, il court plus vite.',
  'Je chante sous la douche des trucs inquiétants.',
  'Je lis la notice… à l’envers.',
  'J’ai peur des ascenseurs musicaux.',
  'Je réponds toujours « presque arrivé » depuis mon canapé.',
  'Je donne des conseils que je ne suis jamais.',
  'Je dors debout, c’est une technique avancée.',
  'Mon plat signature : l’eau chaude, avec confiance.',
  'Je me trompe de wagon, et de vie, régulièrement.',
];

// ---------------------------------------------------------------------------------------------------------------
// Fonctions « jeu de soirée sur les joueurs » : cartes de personnalité, « qui est le plus susceptible de… »,
// questions en images, jokers, finale où l'on dessine sur le selfie des autres. Tous les textes ci-dessous sont originaux.
// ---------------------------------------------------------------------------------------------------------------

/** Cartes de personnalité (une par joueur, choisie à l'embarquement). */
export const ARCHETYPES = [
  { id: 'explo', e: '🧭', n: 'L’Explorateur', d: 'Descend à chaque gare « juste pour voir ».' },
  { id: 'bouffon', e: '🃏', n: 'Le Bouffon du wagon', d: 'Une blague par minute, dont une bonne.' },
  { id: 'sage', e: '🧘', n: 'Le Sage du siège 12', d: 'Médite les yeux fermés, ronfle un peu.' },
  { id: 'gentleman', e: '🎩', n: 'Le Gentleman de première classe', d: 'Lève le petit doigt, même pour son sandwich.' },
  { id: 'gardien', e: '🛡️', n: 'Le Gardien des règles', d: 'Ranger sa valise ? Obligatoire.' },
  { id: 'artiste', e: '🎨', n: 'L’Artiste des vitres embuées', d: 'Dessine des cœurs sur la buée.' },
  { id: 'voisin', e: '🤝', n: 'Le Gentil voisin', d: 'Partage son sandwich et sa vie.' },
  { id: 'mystere', e: '🕵️', n: 'Le Mystérieux', d: 'Personne ne sait où il descend.' },
  { id: 'dormeur', e: '💤', n: 'Le Dormeur professionnel', d: 'Champion du monde de sieste ferroviaire.' },
  { id: 'fetard', e: '🎉', n: 'Le Fêtard du wagon-bar', d: 'Arrive en dansant, repart en chantant.' },
  { id: 'valises', e: '🧳', n: 'Le Voyageur surchargé', d: 'Huit valises pour un week-end.' },
  { id: 'mecano', e: '🔧', n: 'Le Mécano du dimanche', d: 'Sait mieux que le conducteur.' },
];

/** « Qui est le plus susceptible de… » : la phrase complète « Qui est le plus susceptible de… ». */
export const WHO = [
  's’endormir dès que le train démarre',
  'rater son arrêt en regardant par la fenêtre',
  'devenir le meilleur ami du contrôleur',
  'oublier son billet… dans l’autre veste',
  'mettre les pieds sur la banquette d’en face',
  'raconter sa vie à un inconnu pendant tout le trajet',
  'ronfler si fort que tout le wagon se retourne',
  'monter dans le mauvais train avec une confiance totale',
  'manger le sandwich d’un autre par erreur',
  'arriver trois heures en avance et attendre sur le quai',
  'perdre sa valise… alors qu’il la tient à la main',
  'pleurer devant un film de voyage',
  'chanter à tue-tête avec ses écouteurs sans s’en rendre compte',
  'dire « je suis presque arrivé » depuis son canapé',
  'se perdre dans une gare avec un plan à la main',
  'se déguiser pour un trajet ordinaire',
  'réserver la mauvaise date, la mauvaise ville et la mauvaise année',
  'faire une sieste dans un wagon bondé',
  'partager ses chips avec tout le wagon',
  'se faire un nouvel ami en trois minutes',
  'tomber amoureux de son voisin de siège',
  'gagner un concours de grimaces dans un train',
  'inventer une histoire de voyage et finir par y croire',
  'demander son chemin à quelqu’un alors que le GPS est dans sa main',
  'être le dernier à descendre du train',
  'emporter huit valises pour une seule journée',
  'applaudir à l’arrivée du train',
  'survivre quatre heures sans réseau',
  'dire « c’est moi qui conduis » en s’asseyant à l’avant',
  'devenir célèbre grâce à une vidéo prise dans le train',
];

/** Phrases plus piquantes (mode 18+). */
export const ADULT_WHO = [
  'draguer quelqu’un au wagon-bar avec une blague nulle',
  'dire « je ne bois jamais » un verre à la main',
  'envoyer un message gênant à la mauvaise personne',
  'croiser son ex dans la même gare',
  'finir la soirée en chantant au karaoké du wagon-bar',
  'tomber amoureux d’un(e) inconnu(e) dans le train de nuit',
  'se réveiller dans le mauvais wagon après une soirée',
  'donner un faux numéro de téléphone avec le sourire',
  'cacher un secret très embarrassant dans son téléphone',
  'oublier le prénom de la personne avec qui il parle',
  'danser sur la table du wagon-restaurant',
  'tout avouer après un verre de trop',
];

/** Consignes de la finale : « Transforme {nom} en… » (dessin sur le selfie d'un autre joueur). */
export const PORTRAITS = [
  'un chef de gare complètement dépassé',
  'un pirate du rail',
  'une licorne qui a raté son train',
  'un contrôleur qui a perdu son sifflet',
  'un monstre des toilettes du wagon',
  'une vedette du cinéma muet',
  'un super-héros des retards',
  'un cuisinier du wagon-restaurant',
  'un fantôme de la gare de nuit',
  'un roi (ou une reine) de la sieste',
  'un robot qui annonce les arrêts',
  'un chevalier avec un billet pour bouclier',
  'un magicien qui fait disparaître les valises',
  'un dragon qui souffle sur la buée',
  'un astronaute en retard',
  'un touriste perdu à la montagne',
  'un chat qui conduit le train',
  'un champion de saut de valise',
];

/** Questions en images (les choix sont des emojis). Mêlées aux autres questions. */
export const PIC_QUESTIONS = [
  { w: 'quai', pic: true, q: 'Ton humeur ce matin, en un emoji ?', o: ['😴', '😎', '🤯', '🥳'] },
  { w: 'quai', pic: true, q: 'Ton animal totem ?', o: ['🐢', '🦊', '🐙', '🦁'] },
  { w: 'resto', pic: true, q: 'Ton en-cas de voyage idéal ?', o: ['🥪', '🍕', '🍫', '🥐'] },
  { w: 'bagage', pic: true, q: 'Ta destination de rêve ?', o: ['🏝️', '🏔️', '🏙️', '🏕️'] },
  { w: 'machiniste', pic: true, q: 'Ton moyen de transport préféré ?', o: ['🚂', '🚲', '✈️', '🚀'] },
  { w: 'quai', pic: true, q: 'Ta météo idéale ?', o: ['☀️', '🌧️', '❄️', '🌈'] },
  { w: 'premiere', pic: true, q: 'Ton héros intérieur ?', o: ['🦸', '🦹', '🧙', '🤖'] },
  { w: 'resto', pic: true, q: 'Ta boisson de voyage ?', o: ['☕', '🥤', '🥛', '🍵'] },
  { w: 'quai', pic: true, q: 'Ta saison préférée ?', o: ['🌸', '🌞', '🍂', '⛄'] },
  { w: 'quai', pic: true, q: 'Si tu étais une couleur ?', o: ['🔴', '🔵', '💛', '💚'] },
  { w: 'quai', pic: true, q: 'Ton activité de week-end idéale ?', o: ['🛌', '🏃', '🎮', '🍳'] },
  { w: 'resto', pic: true, q: 'Ton dessert préféré ?', o: ['🍰', '🍦', '🍫', '🍩'] },
  { w: 'bagage', pic: true, q: 'Ton objet indispensable en voyage ?', o: ['📱', '🎧', '📷', '🔋'] },
  { w: 'machiniste', pic: true, q: 'Ta bande-son idéale pour un trajet ?', o: ['🎸', '🎹', '🥁', '🎻'] },
  { w: 'bar', pic: true, q: 'Ton jeu de soirée préféré ?', o: ['🎲', '🃏', '🎯', '🎤'] },
  { w: 'premiere', pic: true, q: 'Ton accessoire de style ?', o: ['🕶️', '🎩', '👑', '🧣'] },
  { w: 'couchette', pic: true, q: 'Ton compagnon de nuit idéal ?', o: ['🧸', '📖', '🎧', '🐈'] },
  { w: 'telephone', pic: true, q: 'Ton emoji quand tu es gêné(e) ?', o: ['😅', '🙈', '😬', '🤐'] },
];

/** Questions en images piquantes (mode 18+). */
export const ADULT_PIC_QUESTIONS = [
  { w: 'bar', pic: true, q: 'Ton emoji de soirée ?', o: ['🍸', '💃', '🤫', '😘'] },
  { w: 'bar', pic: true, q: 'Ton emoji de séduction ?', o: ['😏', '🔥', '😉', '🥂'] },
  { w: 'bar', pic: true, q: 'Ton emoji après un verre de trop ?', o: ['🤪', '😭', '🥴', '🤭'] },
];

// ---------------------------------------------------------------------------------------------------------------
// Terminus : annonces de fin de voyage, dans la voix du contrôleur (même ton que les annonces entre deux gares).
// Le gagnant est « le voyageur qu'on connaît le mieux » (les points viennent de ce que les autres savent de lui).
// {nom} = le gagnant, {noms} = les gagnants à égalité.
// ---------------------------------------------------------------------------------------------------------------
export const FINALE = {
  /** Titre de la TV quand un voyageur gagne seul. */
  titles: [
    'Terminus ! On connaît {nom} par cœur',
    'Tout le monde descend : {nom} est un livre ouvert',
    'Fin du voyage : {nom}, le voyageur qu’on connaît le mieux',
    'Terminus ! {nom} n’a plus aucun secret pour personne',
  ],
  /** Annonce du contrôleur sous le titre. */
  speeches: [
    'Ici votre contrôleur : billets vérifiés, secrets confirmés. {nom} est le voyageur qu’on connaît le mieux du wagon. Même le chef de gare sait ce que {nom} commande au restaurant.',
    'Attention à la marche en descendant ! Petit conseil à {nom} : cultivez un peu de mystère, car tout le wagon sait déjà tout. Le contrôleur propose une médaille et une cape d’invisibilité.',
    'Annonce officielle : à force de répondre avec sincérité, {nom} est devenu un livre ouvert, avec les pages écornées et les passages surlignés. Le conducteur demande un autographe.',
    'Mesdames et messieurs, un petit applaudissement : {nom} est le voyageur qu’on connaît par cœur. C’est un compliment : au moins, personne ne risque de perdre {nom} sur le quai.',
    'Le service des objets trouvés confirme : tous les secrets de {nom} ont été retrouvés, étiquetés et rangés par ordre alphabétique. Au prochain voyage, un peu de mystère, c’est bon pour la santé.',
  ],
  /** Égalité en tête. */
  tieTitles: ['Terminus ! {noms} arrivent à égalité', '{noms} : des livres ouverts, ex æquo !'],
  tieSpeeches: [
    'Impossible de les départager : on connaît {noms} exactement aussi bien. Le contrôleur a sorti la calculatrice, puis le mouchoir.',
    'Photo-finish en gare ! {noms} n’ont aucun secret pour le wagon, et c’est à égalité. Le chef de gare réclame un deuxième voyage pour trancher.',
  ],
  /** Mode duo : phrase selon la complicité (en %). */
  duo: [
    [80, 'Vous êtes sur la même longueur d’onde : le contrôleur se demande si vous n’êtes pas la même personne en deux exemplaires.'],
    [60, 'Belle complicité ! Vous vous connaissez bien, sauf peut-être le plat préféré de l’autre… vérifiez avant le dîner.'],
    [40, 'À moitié complices : l’autre moitié, c’est le mystère. Idéal pour un deuxième voyage.'],
    [0, 'Vous voyagez ensemble, mais visiblement sans vous écouter. Le contrôleur vous offre un café pour discuter.'],
  ],
  /** Étiquette sous chaque voyageur du podium (selon son rang). */
  rankLabels: { 1: '🏆 Le plus connu du wagon', 2: '🥈 Presque un livre ouvert', 3: '🥉 Encore quelques mystères', last: '🕵️ Le grand mystère du wagon', other: '🧳 Voyageur à découvrir', duo2: '🥈 Encore un peu de mystère' },
  /** Message personnel affiché sur le téléphone (titre + phrase), selon le rang. */
  phone: {
    1: ['🏆 Le voyageur qu’on connaît le mieux !', [
      'Tu es un livre ouvert : tout le wagon sait comment tu réponds. Le contrôleur te félicite… et te conseille un peu de mystère.',
      'On te connaît par cœur ! Tes réponses étaient presque devinées avant même que tu les donnes.',
      'Le wagon entier pourrait écrire ta biographie. Ne change rien, ou change tout, pour voir.',
    ]],
    2: ['🥈 Presque un livre ouvert', [
      'Il reste quelques pages collées, mais on a bien lu le début. Le contrôleur enquête sur la suite.',
      'On te connaît bien, sauf pour les détails qui comptent. Reviens au prochain voyage !',
    ]],
    3: ['🥉 Encore quelques mystères', [
      'Tu gardes tes secrets : le contrôleur n’a pas tout compris, et il adore ça.',
      'On devine des morceaux de toi, mais le puzzle n’est pas fini.',
    ]],
    last: ['🕵️ Le grand mystère du wagon', [
      'Personne n’a rien compris à tes réponses, c’est presque une victoire. Le contrôleur ouvre une enquête.',
      'Tu es le plus imprévisible du train : même toi, tu ne sais pas ce que tu vas répondre.',
    ]],
    other: ['🧳 Voyageur à découvrir', [
      'On a lu quelques chapitres de toi, mais le meilleur reste à venir. Le contrôleur garde ta place.',
      'À moitié transparent, à moitié secret : le mélange parfait pour un voyageur de légende.',
    ]],
  },
};
