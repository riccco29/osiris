# 🎉 Pop Party

**20 mini-jeux multijoueurs : la TV affiche, les téléphones sont les manettes.**
Aucune application à installer, aucun compte : on ouvre une page web, on scanne un QR code, on joue.

```
   📺 TV / PC (écran partagé)            📱 Téléphones (manettes privées)
   ┌─────────────────────────┐           ┌────────────┐ ┌────────────┐
   │  QR code + code salon   │  ◄─ WS ─► │  Alice 👑  │ │   Bob      │ …
   │  jeu en cours, scores   │           │  boutons   │ │  joystick  │
   └─────────────────────────┘           └────────────┘ └────────────┘
                    ▲
                    └── serveur Node.js (salons, règles, scores) ──┘
```

## Démarrage rapide

```bash
cd popparty
npm install
npm start
```

Le terminal affiche les adresses à ouvrir :

1. **Sur la TV** (navigateur de la smart TV, ou PC/Mac relié en HDMI, ou onglet casté avec Chromecast/AirPlay) :
   `http://<ip-du-serveur>:3000/tv`
2. **Sur chaque téléphone** : scanner le **QR code** affiché sur la TV (ou aller sur `http://<ip>:3000/play` et saisir le code à 4 lettres).
3. Le **premier joueur connecté devient le 👑 VIP** : il choisit le jeu, la durée (court / normal / long) et lance la partie depuis son téléphone.

> Tout le monde doit être sur le **même réseau Wi-Fi**. Si les téléphones n'arrivent pas à se connecter, vérifier que le Wi-Fi n'est pas en « isolation des clients » (réseau invité) et que le pare-feu autorise le port 3000.

Touches sur la TV : `F` plein écran · `M` couper le son · flèches + `Entrée` pour choisir/lancer un jeu · `Échap` pour quitter la partie.

## Les 20 jeux

| | Jeu | Joueurs | Principe |
|---|---|---|---|
| 🧠 | **Quiz Éclair** | 1–12 | QCM de culture générale, points à la vitesse, bonus de série |
| 🎯 | **Le Juste Chiffre** | 2–12 | Estime un nombre : le plus proche gagne |
| 🎭 | **Le Faussaire** | 3–12 | Invente de fausses réponses, trouve la vraie (façon Fibbage) |
| 😂 | **Punchline** | 3–12 | Duels de réponses drôles, le public vote (façon Quiplash) |
| ✏️ | **Petit Bac** | 2–12 | Une lettre, 5 catégories, validation par les joueurs |
| ⚡ | **Cerveau Turbo** | 1–12 | Calcul mental, effet Stroop, comptage, suites logiques |
| 🎨 | **Dessine & Devine** | 2–12 | Dessin au doigt diffusé en direct sur la TV |
| 🐺 | **Loup-Garou** | 4–12 | Déduction sociale : loups, voyante, sorcière, chasseur |
| 🕵️ | **L'Imposteur** | 3–12 | Un mot proche (ou aucun mot !) : démasque l'intrus |
| 🎲 | **Dés Menteurs** | 2–8 | Bluff au Perudo : dés cachés, enchères, « Menteur ! » |
| 👀 | **Le Plus Susceptible** | 3–12 | Qui est le plus susceptible de… ? Votes et titres |
| 🗝️ | **Noms de Code** | 4–12 | Deux équipes, chefs espions, grille de 25 mots |
| 🔴 | **Puissance 4** | 2–12 | Duel (meilleur des 3) ou tournoi à élimination directe |
| 🏍️ | **Cycles de Lumière** | 2–12 | Tron : traînées lumineuses, bonus turbo/bouclier/ciseaux |
| 💥 | **Arène de Chars** | 2–12 | Joystick + tir, ricochets, bonus, 3 arènes |
| 🏓 | **Pong Battle** | 2–4 | Une raquette par côté, balle qui accélère, multi-balles |
| 💣 | **La Patate Chaude** | 3–12 | Refile la bombe, le bip s'accélère sur la TV |
| 🪢 | **Tir à la Corde** | 2–12 | Deux équipes, tapote (ou alterne gauche/droite) pour tirer |
| 🐹 | **Chasse aux Taupes** | 2–12 | Tape la bonne case le premier — attention aux bombes ! |
| 🎹 | **Mémoire Lumineuse** | 2–12 | Simon en relais : répète la suite puis rallonge-la |

Chaque jeu explique ses règles sur la TV avant de commencer, gère les égalités, les joueurs qui se déconnectent (ils reviennent automatiquement) et se termine par un **podium**. Les points de chaque partie s'ajoutent à un **classement de la soirée** (10 / 7 / 5 / 3 / 1).

## Fonctionnalités de la plateforme

- **Salons à code court** (4 lettres) + QR code ; plusieurs salons indépendants sur un même serveur.
- **Reconnexion automatique** : un téléphone en veille ou un rechargement de la TV ne casse pas la partie.
- **VIP** : seul le 👑 (transféré automatiquement s'il part) choisit, lance, rejoue ou arrête.
- **Durée réglable** (court / normal / long) pour tous les jeux.
- **Réactions** 👏😂🔥 envoyées des téléphones vers la TV pendant les pauses.
- **Sons** générés dans le navigateur (aucun fichier audio), vibrations sur les téléphones.
- Les joueurs qui arrivent en cours de partie sont **spectateurs**, jusqu'à la suivante.
- Aucune dépendance côté navigateur, aucune étape de *build* : du JavaScript natif (modules ES + Canvas).

## Configuration

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | Port HTTP/WebSocket | `3000` |
| `PUBLIC_HOST` | Adresse IP à encoder dans le QR code (utile avec Docker ou plusieurs cartes réseau) | détection automatique |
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

Le test de fumée démarre le serveur, lance **chacun des 20 jeux** avec 2 à 8 clients WebSocket, leur envoie des messages aléatoires ou malformés, simule une déconnexion/reconnexion, puis vérifie le retour au menu et l'absence d'erreur interne.

## Architecture

```
popparty/
├─ server/
│  ├─ index.js        serveur HTTP (fichiers statiques, /qr) + WebSocket
│  ├─ room.js         salons : joueurs, VIP, menu, intro, podium, diffusion des vues
│  ├─ game.js         classe de base des jeux (minuteurs sécurisés, scores, événements)
│  ├─ games/*.js      les 20 jeux (règles + état côté serveur)
│  └─ data/*.js       questions, mots, prompts (en français)
└─ public/
   ├─ tv.html · js/tv.js       écran partagé (menu, intro, podium, hôte des jeux)
   ├─ play.html · js/play.js   manette (rejoindre, menu VIP, hôte des jeux)
   ├─ js/common.js             WebSocket, horloge synchronisée, sons, composants UI
   └─ games/*.js               rendu TV + manette de chaque jeu
```

**Principe** : le serveur est la seule source de vérité. Chaque jeu expose deux vues — `tvView()` (public) et `phoneView(player)` (privé : rôle, dés, mot secret…) — que le salon diffuse uniquement quand elles changent. Les jeux temps réel (Tron, Chars, Pong…) envoient en plus des *événements* ciblés vers la TV pour animer le canvas. Les échéances sont transmises en horodatage absolu et chaque client les affiche avec une horloge resynchronisée sur le serveur.

### Ajouter un jeu

1. Créer `server/games/mon-jeu.js` : une classe qui étend `Game`, avec `static meta` (nom, règles, nombre de joueurs…), `start()`, `onAct(player, msg)`, `tvView()` et `phoneView(player)`. Terminer avec `this.finish(classement)`.
2. Créer `public/games/mon-jeu.js` qui exporte `{ tv: { mount, update, event? }, phone: { mount, update, event? } }`.
3. L'ajouter à la liste dans `server/games/index.js` — il apparaît dans le menu.
