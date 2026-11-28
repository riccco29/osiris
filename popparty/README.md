# 🎉 Pop Party

**50 mini-jeux : la TV affiche, les smartphones (Android et iPhone) sont les manettes.**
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
2. Sur la TV, la touche **H** affiche l'aide de diffusion, **F** passe en plein écran, **M** coupe le son.

> Si les téléphones n'arrivent pas à se connecter : vérifie que tout le monde est sur le même Wi-Fi (pas de réseau « invité » isolé) et que le pare-feu autorise le port 3000.

## Afficher le jeu sur la TV (au choix)

- **Navigateur de la smart TV** : ouvre `http://<ip-de-l-ordinateur>:3000/tv`.
- **Câble HDMI** : branche l'ordinateur, étends l'écran, ouvre la page TV et appuie sur `F`.
- **Chromecast / Google TV** : Chrome › menu ⋮ › *Enregistrer, partager et caster* › *Caster…* (onglet).
- **AirPlay** (Apple TV) : Mac › Centre de contrôle › *Recopie de l'écran*.
- **Windows sans fil (Miracast)** : touches `Windows + K`.

## Les 50 jeux

🤖 = jouable seul ou à deux humains : des robots complètent automatiquement (réglable : 0 à 3 robots en plus).

| | Jeu | Joueurs | Principe |
|---|---|---|---|
| 🧠 | **Quiz Éclair** | 1–12 | Culture générale : la vitesse paie ! |
| 🎯 | **Le Juste Chiffre** | 2–12 | Qui sera le plus proche de la vérité ? |
| 🎭 | **Le Faussaire** | 3–12 | Invente de fausses réponses… et piège tes amis ! |
| 😂 | **Punchline** | 3–12 | Sois le plus drôle, le public tranche. |
| ✏️ | **Petit Bac** | 2–12 | Une lettre, des catégories, un vocabulaire à tester. |
| ⚡ | **Cerveau Turbo** | 1–12 | Calcul, couleurs, comptage : fais chauffer ton cerveau. |
| 🎨 | **Dessine & Devine** | 2–12 | Un dessine sur son téléphone, les autres devinent sur la TV. |
| 🐺 | **Loup-Garou** | 4–12 | Le village dort… les loups se réveillent. |
| 🕵️ | **L’Imposteur** | 3–12 | Un mot secret, un intrus parmi vous. |
| 🎲 | **Dés Menteurs** | 2–8 | Bluffe sur tes dés cachés. Menteur ! |
| 👀 | **Le Plus Susceptible** | 3–12 | Qui est le plus susceptible de… ? Les amis jugent. |
| 🗝️ | **Noms de Code** | 4–12 | Deux équipes, un indice, 25 mots. |
| 🔴 | **Puissance 4** | 2–12 | Le classique en tournoi à élimination directe. |
| 🏍️ | **Cycles de Lumière** | 2–12 | Laisse une traine lumineuse, fais crasher les autres ! |
| 💥 | **Arène de Chars** | 2–12 | Joystick, bouton de tir, ricochets : le dernier char debout gagne. |
| 🏓 | **Pong Battle** | 2–4 | Jusqu’à 4 raquettes, une balle qui accélère. |
| 💣 | **La Patate Chaude** | 3–12 | Refile la bombe avant qu’elle n’explose ! |
| 🪢 | **Tir à la Corde** | 2–12 | Deux équipes, un doigt, de la sueur. |
| 🐹 | **Chasse aux Taupes** | 2–12 | Sois le premier à taper la bonne case ! |
| 🎹 | **Mémoire Lumineuse** | 2–12 | Le Simon en relais : répète… puis rallonge la suite. |
| 🃏 | **Kolor** | 🤖 2–6 | Le jeu de cartes colorées où l’on se débarrasse de tout. |
| 🤥 | **Tricheur** | 🤖 2–6 | Pose tes cartes face cachée… et mens comme un arracheur de dents. |
| 🪿 | **Jeu de l’Oie** | 🤖 2–6 | Le grand classique avec ponts, puits, labyrinthe… et surprises. |
| ⚪ | **Dames** | 🤖 2 | Prises obligatoires, rafles, dames couronnées. |
| ❌ | **Morpion Ultime** | 🤖 2 | 9 morpions en un : ta case décide où l’autre joue. |
| 🚢 | **Bataille Navale** | 🤖 2 | Place ta flotte en secret, coule celle de l’adversaire. |
| 🐴 | **Petits Chevaux** | 🤖 2–4 | Sors tes chevaux avec un 6 et fais le tour avant les autres. |
| 🏎️ | **Course Turbo** | 🤖 2–4 | Slalome entre les flaques d’huile, ramasse les turbos, gagne ! |
| 🚦 | **Drag Race** | 🤖 2 | Réflexes au feu vert, passages de vitesse au rapport parfait. |
| 💣 | **Artillerie** | 🤖 2–4 | Angle, puissance, vent : creuse le terrain et détruis l’autre char. |
| 🏒 | **Air Hockey** | 🤖 2 | Glisse ton doigt, frappe le palet, marque dans le but. |
| 🎯 | **Fléchettes** | 🤖 2–4 | Verrouille le viseur au bon moment et finis à zéro pile. |
| 🍔 | **Burger Rush** | 🤖 2–4 | Monte la commande exacte plus vite que le chef d’en face. |
| 👨‍🍳 | **Cuisson Parfaite** | 🤖 2–6 | Retire le plat au moment idéal, ni cru ni cramé. |
| 🔐 | **Mastermind Duel** | 🤖 2 | Casse le code secret de l’adversaire avant qu’il ne casse le tien. |
| 🌀 | **Labyrinthe Duel** | 🤖 2–4 | Trouve la sortie du labyrinthe avant les autres. |
| 🎰 | **Blackjack 21** | 🤖 2–5 | Approche-toi de 21 sans dépasser, bats le croupier. |
| 🌶️ | **Action ou Vérité 18+** | 🤖 2–8 | Questions osées et gages piquants entre adultes consentants. |
| 🙈 | **Je n’ai jamais… 18+** | 🤖 2–10 | Avoue ou mens : tout le monde se retrouve nu (au sens figuré). |
| 💞 | **Test de Compatibilité** | 🤖 2–4 | Plutôt A ou B ? Êtes-vous faits l’un pour l’autre ? |
| 🂡 | **Rami** | 🤖 2–4 | Pioche, pose tes combinaisons (51 points pour ouvrir) et vide ta main. |
| ♞ | **Échecs** | 🤖 2 | Le roi des jeux de stratégie, avec toutes les règles. |
| ♠️ | **Poker Texas Hold’em** | 🤖 2–5 | Bluffe, relance, abats ta quinte flush royale. |
| 🤼 | **Combat de Sumos** | 🤖 2–4 | Pousse ton adversaire hors du ring avec une charge bien placée. |
| 🤠 | **Duel de Cowboys** | 🤖 2 | Dégaine au signal… pas une seconde avant ! |
| 🏀 | **Basket Shoot** | 🤖 2 | Le panier bouge : tire au bon moment ! |
| 🧠 | **Memory Duel** | 🤖 2 | Retrouve les paires avant ton adversaire. |
| 🍹 | **Bar à Cocktails** | 🤖 2 | Verse chaque ingrédient pile au bon niveau. |
| 🎡 | **Roulette des Gages 18+** | 🤖 2–4 | Fais tourner la roue : gage, vérité ou petite surprise coquine. |
| 🎳 | **Bowling Duel** | 🤖 2 | Vise, dose ta puissance, fais tomber toutes les quilles ! |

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

Le test de fumée démarre le serveur et lance **chacun des 50 jeux** (avec plusieurs joueurs, et seul contre des robots pour les jeux concernés), leur envoie des messages aléatoires ou malformés, simule une déconnexion/reconnexion, puis vérifie le retour au menu et l'absence d'erreur interne.

## Architecture

```
popparty/
├─ start.bat · start.command · start.sh   lanceurs en un clic
├─ server/
│  ├─ index.js        serveur HTTP (fichiers statiques, /qr) + WebSocket
│  ├─ room.js         salons : joueurs, robots, VIP, mode 18+, menu, intro, podium
│  ├─ game.js         classe de base des jeux (minuteurs sécurisés, scores, robots, événements)
│  ├─ games/*.js      les 50 jeux (règles + état + IA des robots côté serveur)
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
