# 🎉 Pop Party

**91 mini-jeux : la TV affiche, les smartphones (Android et iPhone) sont les manettes.**
Prévu pour jouer **à deux** (avec des **robots** qui complètent s'il faut plus de joueurs, ou si tu es seul), jusqu'à 12 joueurs pour les jeux de groupe.
Tout tourne **en local sur ton ordinateur** : aucune application à installer, aucun compte, aucune connexion Internet nécessaire.

```
   📺 TV / PC (écran partagé)            📱 Téléphones (manettes privées)
   ┌─────────────────────────┐           ┌────────────┐ ┌────────────┐
   │  QR code + code salon   │  ◄─ WS ─► │  Android   │ │  iPhone    │ …
   │  jeu en cours, scores   │           │  boutons   │ │  joystick  │
   └─────────────────────────┘           └────────────┘ └────────────┘
                    ▲
                    └── serveur Node.js sur ton ordinateur (salons, règles, robots) ──┘
```

## Démarrage en un clic

Il faut [Node.js](https://nodejs.org) (version 18 ou plus). Ensuite :

| Ton ordinateur | Lance |
|---|---|
| **Windows** | double-clic sur `start.bat` |
| **Mac** | double-clic sur `start.command` (la 1ʳᵉ fois : clic droit › Ouvrir) |
| **Linux** | `./start.sh` |
| Autre | `npm install` puis `npm start` |

Le lanceur installe ce qu'il faut, démarre le serveur et **ouvre l'écran TV** dans ton navigateur. Les téléphones n'ont qu'à **scanner le QR code** (même Wi-Fi que l'ordinateur).

1. Le premier joueur connecté devient le 👑 **VIP** : il choisit le jeu (filtres par catégorie), la durée (court / normal / long), le nombre de robots et lance la partie depuis son téléphone.
2. Le VIP peut **passer son rôle** à un autre joueur (bouton « 🔁 Passer le VIP à un autre joueur » dans le menu, sur le podium ou dans le ⚙️ en cours de partie).
3. Sur la TV, la touche **H** affiche l'aide de diffusion, **F** passe en plein écran, **M** coupe le son.

> Si les téléphones n'arrivent pas à se connecter : vérifie que tout le monde est sur le même Wi-Fi (pas de réseau « invité » isolé) et que le pare-feu autorise le port 3000.

## Afficher le jeu sur la TV (au choix)

- **Navigateur de la smart TV** : ouvre `http://<ip-de-l-ordinateur>:3000/tv`.
- **Câble HDMI** : branche l'ordinateur, étends l'écran, ouvre la page TV et appuie sur `F`.
- **Chromecast / Google TV** : Chrome › menu ⋮ › *Enregistrer, partager et caster* › *Caster…* (onglet).
- **AirPlay** (Apple TV) : Mac › Centre de contrôle › *Recopie de l'écran*.
- **Windows sans fil (Miracast)** : touches `Windows + K`.
- **📺 Application Android TV (APK, sans ordinateur)** : installe `PopPartyTV.apk` sur la télé (Android TV, Google TV, box Android). Le jeu entier tourne dans la télé (serveur Node.js embarqué) : elle affiche l'écran de jeu et les téléphones scannent son QR code pour se connecter. Voir [`android/README.md`](android/README.md).

## Réglages en jeu

- **🎚️ Niveau des robots** : le VIP choisit *Facile / Moyen / Difficile* dans le menu (visée, mémoire, vitesse de réaction, profondeur de calcul… s'adaptent).
- **🎵 Musique de fond** : petites musiques générées en direct, adaptées à chaque jeu (🎵 ou touche `N` sur la TV pour couper ; 🔊 ou `M` coupe tous les sons).
- **📖 Règles** : elles s'affichent 30 s sur la TV ; chacun peut appuyer sur « Je suis prêt » pour passer, le VIP peut lancer tout de suite.
- **⌨️ Saisie** : le Juste Chiffre a son propre clavier numérique (plus de clavier de téléphone qui bascule).
- **🎮 Télécommande** : dans le menu de la TV, `◀ ▲ ▼ ▶` choisissent le jeu, `OK` le lance (il faut au moins un téléphone connecté), `V` passe le rôle de VIP au joueur suivant. Pendant une partie, `Retour` demande confirmation puis ramène au menu. **Arrêter l'appli Android TV** : bouton ⏻ en haut de la TV, touche `Q`, `Retour` deux fois dans le menu, ou le bouton « ⏻ Arrêter l'application de la télé » du téléphone du VIP (sinon l'appli continue en arrière plan quand on appuie sur Accueil).
- **⚡ Mode léger** (télés à peu de mémoire) : plus de 3D (Burger Rush et Jeu de l'Oie en 2D), effets réduits, musique coupée par défaut. L'appli Android TV l'active toute seule si la télé a moins de 1,5 Go de RAM ; touche `L` (ou bouton ⚡) pour le basculer à la main.
- **🔁 Zéro répétition** : dans un même salon, une question, un mot ou un défi déjà sorti ne revient qu'une fois toute la banque épuisée (d'un jeu à l'autre aussi).

## Les 91 jeux

🤖 = **tous les jeux se lancent dès 1 joueur** et se jouent à 2 : des robots complètent automatiquement jusqu'au nombre de joueurs requis (réglable : 0 à 3 robots en plus). Les règles s'affichent 30 s sur la TV (on peut passer).

| | Jeu | Joueurs | Principe |
|---|---|---|---|
| 🧠 | **Quiz Éclair** | 🤖 1–12 | Culture générale : la vitesse paie ! |
| 🎯 | **Le Juste Chiffre** | 🤖 1–12 | Qui sera le plus proche de la vérité ? |
| 🎭 | **Le Faussaire** | 🤖 1–12 | Invente de fausses réponses… et piège tes amis ! |
| 😂 | **Punchline** | 🤖 1–12 | Sois le plus drôle, le public tranche. |
| ✏️ | **Petit Bac** | 🤖 1–12 | Une lettre, des catégories, un vocabulaire à tester. |
| ⚡ | **Cerveau Turbo** | 🤖 1–12 | Calcul, couleurs, comptage : fais chauffer ton cerveau. |
| 🎨 | **Dessine & Devine** | 🤖 1–12 | Un dessine sur son téléphone, les autres devinent sur la TV. |
| 🐺 | **Loup-Garou** | 🤖 1–12 | Le village dort… les loups se réveillent. |
| 🕵️ | **L’Imposteur** | 🤖 1–12 | Un mot secret, un intrus parmi vous. |
| 🎲 | **Dés Menteurs** | 🤖 1–8 | Bluffe sur tes dés cachés. Menteur ! |
| 👀 | **Le Plus Susceptible** | 🤖 1–12 | Qui est le plus susceptible de… ? Les amis jugent. |
| 🗝️ | **Noms de Code** | 🤖 1–12 | Deux équipes, un indice, 25 mots. |
| 🔴 | **Puissance 4** | 🤖 1–12 | Le classique en tournoi à élimination directe. |
| 🏍️ | **Cycles de Lumière** | 🤖 1–12 | Laisse une traine lumineuse, fais crasher les autres ! |
| 💥 | **Arène de Chars** | 🤖 1–12 | Joystick, bouton de tir, ricochets : le dernier char debout gagne. |
| 🏓 | **Pong Battle** | 🤖 1–4 | Jusqu’à 4 raquettes, une balle qui accélère. |
| 💣 | **La Patate Chaude** | 🤖 1–12 | Refile la bombe avant qu’elle n’explose ! |
| 🪢 | **Tir à la Corde** | 🤖 1–12 | Deux équipes, un doigt, de la sueur. |
| 🐹 | **Chasse aux Taupes** | 🤖 1–12 | Sois le premier à taper la bonne case ! |
| 🎹 | **Mémoire Lumineuse** | 🤖 1–12 | Le Simon en relais : répète… puis rallonge la suite. |
| 🃏 | **Kolor** | 🤖 1–6 | Le UNO : débarrasse-toi de toutes tes cartes, bluffe avec le +4 et crie KOLOR ! |
| 🤥 | **Tricheur** | 🤖 1–6 | Pose tes cartes face cachée… et mens comme un arracheur de dents. |
| 🪿 | **Jeu de l’Oie** | 🤖 1–6 | Le grand classique en 3D : choisis tes dés, tamponne les autres, relève des défis. |
| ⚪ | **Dames** | 🤖 1–2 | Prises obligatoires, rafles, dames couronnées. |
| ❌ | **Morpion Ultime** | 🤖 1–2 | 9 morpions en un : ta case décide où l’autre joue. |
| 🚢 | **Bataille Navale** | 🤖 1–2 | Place ta flotte en secret, coule celle de l’adversaire. |
| 🐴 | **Petits Chevaux** | 🤖 1–4 | Sors tes chevaux avec un 6 et fais le tour avant les autres. |
| 🏎️ | **Course Turbo** | 🤖 1–4 | Slalome entre les flaques d’huile, ramasse les turbos, gagne ! |
| 🚦 | **Drag Race** | 🤖 1–2 | Réflexes au feu vert, passages de vitesse au rapport parfait. |
| 💣 | **Artillerie** | 🤖 1–4 | Angle, puissance, vent : creuse le terrain et détruis l’autre char. |
| 🏒 | **Air Hockey** | 🤖 1–2 | Glisse ton doigt, frappe le palet, marque dans le but. |
| 🎯 | **Fléchettes** | 🤖 1–4 | Verrouille le viseur au bon moment et finis à zéro pile. |
| 🍔 | **Burger Rush** | 🤖 1–4 | Monte la commande exacte plus vite que le chef d’en face. |
| 👨‍🍳 | **Cuisson Parfaite** | 🤖 1–6 | Retire le plat au moment idéal, ni cru ni cramé. |
| 🔐 | **Mastermind Duel** | 🤖 1–2 | Casse le code secret de l’adversaire avant qu’il ne casse le tien. |
| 🌀 | **Labyrinthe Duel** | 🤖 1–4 | Trouve la sortie du labyrinthe avant les autres. |
| 🎰 | **Blackjack 21** | 🤖 1–5 | Approche-toi de 21 sans dépasser, bats le croupier. |
| 🌶️ | **Action ou Vérité 18+** | 🤖 1–8 | Questions osées et gages piquants entre adultes consentants. |
| 🙈 | **Je n’ai jamais… 18+** | 🤖 1–10 | Avoue ou mens : tout le monde se retrouve nu (au sens figuré). |
| 💞 | **Test de Compatibilité** | 🤖 1–4 | Plutôt A ou B ? Êtes-vous faits l’un pour l’autre ? |
| 🂡 | **Rami** | 🤖 1–4 | Pioche, pose tes combinaisons (51 points pour ouvrir) et vide ta main. |
| ♞ | **Échecs** | 🤖 1–2 | Le roi des jeux de stratégie, avec toutes les règles. |
| ♠️ | **Poker Texas Hold’em** | 🤖 1–5 | Bluffe, relance, abats ta quinte flush royale. |
| 🤼 | **Combat de Sumos** | 🤖 1–4 | Pousse ton adversaire hors du ring avec une charge bien placée. |
| 🤠 | **Duel de Cowboys** | 🤖 1–2 | Dégaine au signal… pas une seconde avant ! |
| 🏀 | **Basket Shoot** | 🤖 1–2 | Le panier bouge : tire au bon moment ! |
| 🧠 | **Memory Duel** | 🤖 1–2 | Retrouve les paires avant ton adversaire. |
| 🍹 | **Bar à Cocktails** | 🤖 1–2 | Verse chaque ingrédient pile au bon niveau. |
| 🎡 | **Roulette des Gages 18+** | 🤖 1–4 | Fais tourner la roue : gage, vérité ou petite surprise coquine. |
| 🎳 | **Bowling Duel** | 🤖 1–2 | Vise, dose ta puissance, fais tomber toutes les quilles ! |
| 🚂 | **Le Train des Révélations** | 🤖 1–8 | Un voyage en train, des questions « profondes » sur vous et beaucoup d'humour (voir ci-dessous). |
| 💰 | **Le Juste Prix** | 🤖 1–12 | L'émission culte : devine les prix sans jamais les dépasser (8 types de manches, un animateur, un Final à points doubles). |
| 📸 | **Chasse aux photos** | 🤖 1–12 | Un défi (« quelque chose de rond »…), tout le monde photographie, le jury vote pour la meilleure. |
| 🤪 | **Concours de grimaces** | 🤖 1–12 | Un selfie avec la meilleure grimace, sans nom sur la TV : on vote pour la plus drôle. |
| 💬 | **Photo-Légende** | 🤖 1–12 | Un photographe, des légendes anonymes : la plus drôle gagne. |
| 🔍 | **Zoom mystère** | 🤖 1–12 | Un photographe prend un objet en photo, floue : devinez-le avant qu’elle ne devienne nette ! |
| 🕵️ | **Qui suis-je ?** | 🤖 1–12 | Cinq indices un par un : plus tu attends, moins ça rapporte. |
| 🧩 | **Rébus d’emojis** | 🤖 1–12 | 🦁👑 ? Retrouve le film, l’expression ou le mot caché. |
| 🔎 | **L’intrus** | 🤖 1–12 | Quatre éléments, un seul n’a rien à faire là. |
| 🏳️ | **Drapeaux** | 🤖 1–12 | Reconnais le drapeau, retrouve la capitale. |
| 🎧 | **Blind Test** | 🤖 1–12 | La TV joue une mélodie célèbre : retrouve son titre ! |

### 💰 Le Juste Prix (2 à 12 joueurs, robots inclus)

Le jeu télé du Juste Prix, en version complète : un **animateur** à l'humour de plateau télé, **134 produits** (courses, high-tech, maison, mode, loisirs, voyages, voitures, immobilier…) aux prix moyens réalistes, et **8 types de manches** qui s'enchaînent (5, 8 ou 12 selon la durée choisie, sans répétition de produit dans un salon) :

| Manche | Principe |
|---|---|
| 🎯 **Le Juste Prix** | Tape le prix du produit : le plus proche **sans dépasser** gagne 1000 pts (600, 400… ensuite). Pile le bon prix = +500 ! Si tout le monde dépasse, le moins pire garde 500. |
| ↕️ **Le Plus ou Moins** | Chacun cherche le prix exact en même temps : « c'est plus » / « c'est moins » à chaque essai. Les premiers à trouver marquent 1000, 700, 500… |
| ✅ **Le Bon Prix** | Trois étiquettes, une seule est la bonne : 500 pts + bonus de vitesse. |
| 💸 **Le Plus Cher** | Trois produits : lequel est le plus cher (ou le moins cher) ? |
| 🔢 **Dans le bon ordre** | Range quatre produits du moins cher au plus cher : 200 pts par produit bien placé, +400 si c'est parfait. |
| 🛒 **Le Caddie** | Remplis ton caddie pour t'approcher du budget **sans le dépasser** (1000 pts, +300 si le budget tombe pile). |
| 🎡 **La Grande Roue** | Un ou deux lancers : le plus près de 100 sans dépasser gagne ; 100 pile = jackpot. |
| 🏆 **Le Juste Prix Final** | Un gros produit (voiture, voyage, appartement…) et des **points doublés**. |

Les robots jouent à leur niveau (facile : des prix fantaisistes, difficile : un flair redoutable et la recherche dichotomique au Plus ou Moins). À la fin, l'animateur sacre le gagnant, chaque joueur a son étiquette (🏆 Roi du Juste Prix, 🛒 Panier percé…) et un titre spécial (🎯 Prix pile, 🛒 Roi du caddie, ⚡ Rapide comme l'éclair…). Les prix sont des ordres de grandeur arrondis : on joue sur le flair, pas sur le centime.

### 📸 Les jeux photo (de 2 à 12 joueurs, robots inclus)

Les **téléphones prennent les photos, la TV les affiche** (filtre **📸 Photo** dans le menu).

| Jeu | Principe |
|---|---|
| 📸 **Chasse aux photos** | Un défi s’affiche (« Prends en photo quelque chose de rond ») : tout le monde fouille la pièce. Les photos arrivent sur la TV **sans nom** et chacun vote pour sa préférée (pas la sienne). Photo envoyée +100, vote reçu +300, photo la plus votée +500. |
| 🤪 **Concours de grimaces** | Même principe avec des selfies : « fais la tête de quelqu’un qui mord dans un citron »… |
| 💬 **Photo-Légende** | À tour de rôle, un joueur est le photographe ; les autres écrivent (80 caractères) la légende la plus drôle ; légendes anonymes, vote, +400 par vote pour l’auteur et +100 pour le photographe. |
| 🔍 **Zoom mystère** | Le photographe prend un objet en photo ; la TV l’affiche très floue puis de plus en plus nette. Les autres tapent ce qu’ils voient : plus tôt ils trouvent, plus ils gagnent (les fautes de frappe, accents et pluriels sont acceptés). La réponse n’est jamais envoyée avant la révélation. |

- **Vie privée** : les photos ne sont **jamais enregistrées** sur disque ni envoyées sur Internet. Elles restent en mémoire du serveur (celui de la télé ou de votre ordinateur) le temps de la partie, sont servies uniquement aux appareils du salon et sont effacées au retour au menu ou à la fermeture du salon. Un salon garde au plus 80 photos, de 150 Ko maximum chacune, et seuls de vrais JPEG sont acceptés.
- **Robots** : ils « photographient » un gros emoji sur fond de couleur et écrivent des légendes drôles. Le téléphone réduit chaque photo (520 px) avant de l’envoyer, ce qui reste fluide sur le Wi-Fi de la maison.
- Le bouton ouvre **l’appareil photo du téléphone** (selfie ou caméra arrière selon le jeu) ; le téléphone peut demander l’autorisation la première fois. Sur ordinateur, un sélecteur de fichier s’ouvre à la place.

### ❓ Cinq quiz originaux (de 2 à 12 joueurs, robots inclus)

Un moteur commun : questions à 4 choix sur le téléphone, **points selon la rapidité** (500 à 1000), **bonus de série** (3 bonnes réponses d’affilée), bonus du plus rapide, un **animateur** qui commente, des robots à 3 niveaux et une annonce du vainqueur avec un titre par joueur.

| Quiz | Contenu |
|---|---|
| 🕵️ **Qui suis-je ?** | 35 énigmes (animaux, objets, lieux, aliments) à 5 indices qui arrivent un par un : 1000 pts avec le 1er indice, jusqu’à 250 avec le 5e… mais une mauvaise réponse coûte 100 pts et bloque la question. |
| 🧩 **Rébus d’emojis** | 64 rébus en emojis : films, expressions françaises et mots composés ; les fausses réponses sont de la même catégorie. |
| 🔎 **L’intrus** | 57 séries de quatre éléments (fruits, animaux, nombres, pays, instruments…) avec une explication à chaque révélation. |
| 🏳️ **Drapeaux** | 63 pays : reconnaître un drapeau, retrouver une capitale (avec ou sans le drapeau). |
| 🎧 **Blind Test** | 8 mélodies du domaine public (Frère Jacques, Ode à la joie, Pour Élise, Jingle Bells…) jouées par le synthétiseur de la TV, rejouées une fois ; la musique de fond est coupée pendant ce jeu. |

### 🆕 30 jeux à deux (+ robots, sons et musiques)

Pensés pour le face-à-face (un robot joue si vous êtes seul) ; filtres **À 2**, **Plateau**, **Arcade**, **Mots**, **Dés** dans le menu du téléphone.

| | Jeu | Joueurs | Principe |
|---|---|---|---|
| ⚫ | **Gomoku** | 🤖 1–2 | Aligne 5 pierres avant ton adversaire. |
| ⚪ | **Othello** | 🤖 1–2 | Encadre les pions adverses pour les retourner. |
| ♟️ | **Percée** | 🤖 1–2 | Fonce vers l’autre bord avant qu’on t’arrête. |
| 🏝️ | **Isola** | 🤖 1–2 | Déplace-toi, puis fais disparaître une case : isole l’autre ! |
| 🌰 | **Awalé** | 🤖 1–2 | Sème les graines, capture celles de l’adversaire. |
| 🕯️ | **Allumettes** | 🤖 1–2 | Ne prends surtout pas la dernière ! |
| 🔲 | **Petits carrés** | 🤖 1–2 | Ferme des carrés pour les gagner ! |
| 🦊 | **Renard et poules** | 🤖 1–2 | Un renard rusé contre treize oies solidaires. |
| ⬢ | **Hex** | 🤖 1–2 | Relie tes deux bords avant l’adversaire. |
| 🌀 | **Pentago** | 🤖 1–2 | Pose une bille, fais pivoter un bloc : aligne-en 5 ! |
| 🧊 | **Quixo** | 🤖 1–2 | Pousse les cubes pour aligner 5 symboles. |
| 🏵️ | **Jeu du moulin** | 🤖 1–2 | Aligne 3 pions pour former un moulin. |
| 🏁 | **Halma** | 🤖 1–2 | Traverse le plateau en sautant par-dessus les pions. |
| 🖖 | **Pierre-Feuille-Ciseaux-Lézard-Spock** | 🤖 1–2 | Le duel de The Big Bang Theory, à 5 symboles ! |
| 🐷 | **Cochon** | 🤖 1–2 | Lance le dé… mais sais t’arrêter à temps ! |
| 🔢 | **Plus ou moins** | 🤖 1–2 | Trouve ton nombre secret avant l’autre ! |
| 🎲 | **421** | 🤖 1–2 | Le grand classique des dés du café. |
| 🔤 | **Mot-Mystère** | 🤖 1–2 | Trouve le mot de 5 lettres avant l’autre ! |
| 🪢 | **Pendu** | 🤖 1–2 | Devine le mot lettre par lettre, chacun son tour. |
| 🔀 | **Anagramme** | 🤖 1–2 | Remets les lettres dans l’ordre, plus vite que l’autre ! |
| 🎓 | **Duel de culture** | 🤖 1–2 | Même questions, même temps : qui sera le plus rapide ? |
| ✅ | **Vrai ou Faux** | 🤖 1–2 | Vrai ou faux ? Tranche plus vite que l’autre ! |
| 🐍 | **Serpents** | 🤖 1–2 | Mange des pommes, grandis, et piège l’autre serpent ! |
| 🐤 | **Oiseau** | 🤖 1–2 | Bats des ailes entre les tuyaux, plus loin que l’autre ! |
| ☄️ | **Esquive** | 🤖 1–2 | Évite les météores : survis plus longtemps que l’autre ! |
| 🪙 | **Pluie de pièces** | 🤖 1–2 | Rattrape les pièces et les diamants, évite les bombes ! |
| 🏗️ | **Tour infinie** | 🤖 1–2 | Empile les blocs pile au bon endroit ! |
| 🏹 | **Tir à l’arc** | 🤖 1–2 | Tire quand le viseur croise le centre de la cible. |
| 🎣 | **Pêche** | 🤖 1–2 | Lance ta ligne au bon moment et remplis ta pêche ! |
| 🥁 | **Rythme** | 🤖 1–2 | Tape chaque note quand elle touche la ligne ! |

- **Plateau** (13) : Gomoku, Othello, Percée, Isola, Awalé, Allumettes, Petits carrés, Renard et poules, Hex, Pentago, Quixo, Jeu du moulin, Halma — le tour de chacun est minuté, les robots ont 3 niveaux (le niveau difficile regarde plusieurs coups d'avance).
- **Choix, dés et mots** (9) : Pierre-Feuille-Ciseaux-Lézard-Spock, Cochon, Plus ou moins, 421, Mot-Mystère, Pendu, Anagramme, Duel de culture, Vrai ou Faux.
- **Arcade** (8, temps réel, même parcours pour les deux joueurs) : Serpents, Oiseau, Esquive, Pluie de pièces, Tour infinie, Tir à l'arc, Pêche, Rythme — le serveur calcule la partie, la TV et les téléphones dessinent la scène.
- **Sons** : une vingtaine de nouveaux effets (déplacer un pion, retourner, pièces, tir, saut, plouf, cloche, fanfare, défaite…) générés dans le navigateur, bips de compte à rebours sur la TV, sons sur chaque téléphone (clic, tour à jouer, victoire/défaite), bouton 🔊 pour couper ceux du téléphone, et de nouveaux styles musicaux (arcade, chill, zen) associés aux jeux.

### 🚂 Le Train des Révélations (dès 2 joueurs, idéal à 3–6)

Un jeu de soirée sur les joueurs, avec des textes **entièrement originaux** :

- **Embarquement** : chaque joueur choisit une **carte de personnalité** (12 « voyageurs » : l'Explorateur, le Bouffon du wagon…) et peut prendre un **selfie** (sinon il garde son avatar). Les selfies ne sont jamais enregistrés : ils restent en mémoire le temps de la partie.
- **Gares** : chaque gare est un wagon décoré avec 2 questions : un **pronostic** (réponds sur toi en secret, puis devine ce que le voyageur sous les projecteurs a répondu ; **117 questions** au choix, dont des questions **en images**, sans répétition dans un même salon) et un **« Qui est le plus susceptible de… ? »**.
- **Points au consensus** : on marque en votant ou en répondant **comme les autres** (plus vous êtes nombreux, plus c'est payant). Chaque joueur a **2 jokers 🃏** qui doublent les points d'une question.
- **Wagon-bar** : une confession drôle à écrire, les autres votent pour la meilleure. **Contrôle des billets** : qui a répondu quoi pendant le voyage ?
- **Finale « portrait »** : chacun **dessine sur le selfie d'un autre joueur** (« transforme-le en pirate du rail… ») ; vote pour le portrait le plus réussi.
- **Mode duo** : à 2 joueurs, on peut voter pour soi-même et le podium annonce la **complicité du duo** en %. Le mode 18+ ajoute des questions plus piquantes ; les robots complètent à volonté.

Les jeux **18+** (🌶️ Action ou Vérité, 🙈 Je n'ai jamais, 🎡 Roulette des Gages) sont verrouillés tant que le VIP n'active pas l'interrupteur **🔞 Mode 18+** ; il ajoute aussi des questions piquantes au Test de Compatibilité. L'humour est grivois et osé, jamais explicite. Les questions de culture évitent volontairement le football et la politique.

Chaque jeu explique ses règles sur la TV avant de commencer, gère les égalités, les joueurs qui se déconnectent (ils reviennent automatiquement) et se termine par un **podium**. Les points de chaque partie s'ajoutent à un **classement de la soirée**.

## Optimisé pour Android et iPhone

- Interface pensée pour le pouce : gros boutons, zones de sécurité (encoche), pas de zoom involontaire ni de rafraîchissement par glissement.
- La manette peut être ajoutée à l'écran d'accueil (iPhone : Partager › *Sur l'écran d'accueil* ; Android : menu › *Installer*) pour jouer en plein écran.
- L'écran du téléphone reste allumé pendant les parties (si le navigateur le permet) et la manette se reconnecte toute seule après une mise en veille.
- Sons générés dans le navigateur de la TV (aucun fichier audio), vibrations sur les téléphones qui le permettent (Android ; iPhone ne vibre pas).
- Nécessite un téléphone récent (iOS 16.4+ / Android Chrome récent).

## Configuration

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | Port HTTP/WebSocket | `3000` |
| `PUBLIC_HOST` | Adresse IP à encoder dans le QR code (utile avec Docker ou plusieurs cartes réseau) | détection automatique |
| `OPEN_TV` | Ouvre l'écran TV au démarrage (les lanceurs l'activent) | désactivé |
| `POPPARTY_SPEED` | Accélère tous les minuteurs de jeu (tests uniquement) | `1` |

### Docker (optionnel)

```bash
docker build -t popparty .
docker run --rm --network host popparty              # Linux : adresse détectée automatiquement
docker run --rm -p 3000:3000 -e PUBLIC_HOST=192.168.1.20 popparty   # ailleurs : indiquer l'IP de la machine
```

## Tests

```bash
npm test
```

`npm test` vérifie aussi les banques de questions (format, doublons, séparation 18+), le transfert du VIP, l'anti-répétition et l'absence de regex Unicode côté serveur (inutilisables sur Android).

Le test de fumée démarre le serveur et lance **chacun des 91 jeux** (avec plusieurs joueurs, et seul contre des robots pour les jeux concernés), leur envoie des messages aléatoires ou malformés, simule une déconnexion/reconnexion, puis vérifie le retour au menu et l'absence d'erreur interne.

## Architecture

```
popparty/
├─ start.bat · start.command · start.sh   lanceurs en un clic
├─ server/
│  ├─ index.js        serveur HTTP (fichiers statiques, /qr) + WebSocket
│  ├─ room.js         salons : joueurs, robots, VIP, mode 18+, menu, intro, podium
│  ├─ game.js         classe de base des jeux (minuteurs sécurisés, scores, robots, événements)
│  ├─ games/*.js      les 91 jeux (règles + état + IA des robots côté serveur)
│  └─ data/*.js       questions, mots, cartes, contenus 18+ (en français)
└─ public/
   ├─ tv.html · js/tv.js       écran partagé (menu, intro, podium, aide de diffusion)
   ├─ play.html · js/play.js   manette (rejoindre, menu VIP, filtres, robots, 18+)
   ├─ js/common.js · cards.js  WebSocket, horloge synchronisée, sons, composants, cartes à jouer
   └─ games/*.js               rendu TV + manette de chaque jeu
```

**Principe** : le serveur est la seule source de vérité. Chaque jeu expose `tvView()` (public) et `phoneView(player)` (privé : main de cartes, flotte, mot secret…), diffusés uniquement quand ils changent. Les jeux temps réel envoient en plus des *événements* vers la TV pour animer le canvas. Les robots sont de simples joueurs virtuels pilotés par le serveur (`botThink`).

### Ajouter un jeu

1. `server/games/mon-jeu.js` : une classe qui étend `Game`, avec `static meta` (nom, règles, joueurs, `tags`, `bots: true` si des robots peuvent jouer, `adult: true` pour le mode 18+), `start()`, `onAct(player, msg)`, `tvView()` et `phoneView(player)`. Terminer avec `this.finish(classement)`.
2. `public/games/mon-jeu.js` qui exporte `{ tv: { mount, update, event? }, phone: { mount, update, event? } }`.
3. L'ajouter à la liste dans `server/games/index.js`.
