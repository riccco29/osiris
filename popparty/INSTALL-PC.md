# 🖥️ Installer Pop Party sur le PC du salon

Objectif : le **PC fait tourner le serveur**, l'**écran du salon** affiche le jeu (casté), et les **smartphones** (Android et iPhone) servent de manettes. Tout reste sur ton réseau Wi-Fi, sans Internet.

## 1. Récupérer le projet sur le PC

**Option A — Git** (le projet est sur la branche `claude/multiplayer-minigames-platform-1vjgyh` du dépôt `riccco29/osiris`) :

```bash
git clone https://github.com/riccco29/osiris.git
cd osiris
git checkout claude/multiplayer-minigames-platform-1vjgyh
cd popparty
```

**Option B — Zip** : sur la page GitHub du dépôt, choisis la branche ci-dessus › bouton vert **Code** › **Download ZIP**, dézippe, ouvre le dossier `popparty`.

## 2. Installer Node.js (une seule fois)

Télécharge la version **LTS** sur <https://nodejs.org> et installe-la (options par défaut). Vérifie dans un terminal : `node --version` doit afficher 18 ou plus.

## 3. Lancer

| PC | Action |
|---|---|
| **Windows** | double-clic sur `start.bat` |
| **Mac** | double-clic sur `start.command` (1ʳᵉ fois : clic droit › Ouvrir) |
| **Linux** | `./start.sh` |

Une fenêtre noire affiche les adresses, puis **le navigateur s'ouvre sur l'écran TV** avec un QR code. Laisse la fenêtre noire ouverte pendant tout le jeu (la fermer arrête le serveur).

## 4. Autoriser les téléphones (Windows : à faire une fois)

Au premier lancement, Windows demande si Node.js peut communiquer sur le réseau : **coche « Réseaux privés »** puis *Autoriser*. Si tu as refusé ou si les téléphones ne se connectent pas : clic droit sur `pare-feu-windows.bat` › **Exécuter en tant qu'administrateur** (ouvre le port 3000 sur le réseau privé).

## 5. Connecter les téléphones

1. Smartphones et PC sur **le même Wi-Fi** (pas le réseau « invité » de la box, qui isole souvent les appareils).
2. Sur chaque téléphone : appareil photo › scanne le **QR code** de l'écran TV.
3. Choisis un pseudo et un avatar. Le premier connecté est le 👑 VIP et lance les parties.

## 6. Afficher sur l'écran du salon

Dans la page TV : touche **F** = plein écran, **H** = aide de diffusion. Au choix :

| Méthode | Comment |
|---|---|
| **HDMI** (le plus fiable, zéro latence) | Câble du PC vers la TV, mode « étendre » ou « dupliquer », page TV en plein écran |
| **Chromecast / Google TV** | Dans Chrome : menu ⋮ › *Enregistrer, partager et caster* › *Caster…* › choisis la TV › source **Caster l'onglet** |
| **AirPlay** (Apple TV / TV compatible) | Mac : Centre de contrôle › *Recopie de l'écran* |
| **Miracast** (TV Windows sans fil) | Touches `Windows + K` › choisis la TV |
| **Navigateur de la TV** | Ouvre `http://<ip-du-PC>:3000/tv` dans le navigateur de la smart TV |

Conseil : pour le casting d'onglet, coche « **Partager l'audio** » afin d'entendre les sons sur la TV. Les jeux d'action (Course, Hockey, Tank…) sont plus fluides en **HDMI** qu'en casting Wi-Fi, qui ajoute un léger retard à l'image (les manettes, elles, restent instantanées).

## Si ça ne marche pas

- **Le QR code pointe vers une mauvaise adresse** (plusieurs cartes réseau, VPN, Docker) : lance avec `PUBLIC_HOST=192.168.1.XX` (l'IP Wi-Fi du PC, visible avec `ipconfig` sous Windows ou `ifconfig`/`ip a`).
- **Les téléphones ne chargent pas la page** : pare-feu (étape 4) ou Wi-Fi invité. Test rapide : sur le téléphone, ouvre `http://<ip-du-PC>:3000`.
- **Pas de son** : clique une fois dans la page TV (les navigateurs bloquent le son avant un clic) ; touche `M` pour couper/remettre.
- **Un téléphone décroche** : il se reconnecte tout seul en rouvrant la page ; la partie continue.
- **Changer de port** : `PORT=8080` (variable d'environnement) avant de lancer.
