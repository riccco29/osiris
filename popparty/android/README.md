# 📺 Pop Party TV — le jeu complet dans la télé (sans ordinateur)

**PopPartyTV.apk** s'installe sur une télé Android / Google TV, une box Android (Xiaomi Mi Box, Nvidia Shield,
Fire TV…) ou une tablette. L'appli **contient tout le jeu** : un serveur Node.js est embarqué dedans.

- **La télé est le serveur** : plus besoin d'ordinateur, ni de `start.bat`.
- La télé affiche le jeu en plein écran, avec le QR code et le code du salon.
- Les téléphones (Android et iPhone) **scannent le QR code** et se connectent directement à la télé,
  sur le même Wi-Fi. Aucun compte, aucune appli à installer sur les téléphones.

## 1. Obtenir l'APK

Le fichier est fabriqué automatiquement par GitHub (rien à installer sur ton ordinateur) et publié ici :

`https://github.com/riccco29/osiris/releases/download/tv-apk/PopPartyTV.apk`

Pour le régénérer après une modification : onglet **Actions** › **Pop Party TV (APK autonome)** › **Run workflow**
(≈ 10 minutes). Le workflow compile l'appli, **la teste sur un émulateur Android** (le serveur embarqué démarre
et plusieurs jeux sont lancés) puis la publie dans **Releases**.

## 2. L'installer sur la télé

Au choix :

- **Clé USB** : copie `PopPartyTV.apk` sur une clé, branche-la à la télé, ouvre-la avec un gestionnaire de fichiers
  (ex. *File Commander*, *X-plore*), puis ouvre le fichier et accepte « installer depuis cette source ».
- **Appli « Downloader »** (gratuite sur le Play Store de la télé) : saisis le lien de téléchargement ci-dessus.
- **Send Files to TV** : envoie le fichier depuis ton téléphone.
- **ADB** : `adb connect IP_DE_LA_TELE` puis `adb install PopPartyTV.apk`.

La première fois, Android demande d'autoriser l'installation d'applications « de sources inconnues » : accepte.

## 3. Utilisation

1. Télé et téléphones sur **le même Wi-Fi**.
2. Ouvre **Pop Party TV** sur la télé (le premier démarrage prend quelques secondes : le jeu se décompresse).
3. Les joueurs scannent le **QR code** affiché sur la télé (ou tapent l'adresse affichée, par exemple
   `http://192.168.1.25:3000/play`).
4. **Télécommande** : `◀ ▲ ▼ ▶` pour choisir un jeu, `OK` pour le lancer, `Retour` pendant une partie pour l'arrêter (un 2ᵉ appui confirme), `Retour` deux fois dans le menu pour quitter l'appli. Touche `V` : passer le rôle de VIP.
5. **Arrêter l'appli** : si on quitte avec la touche Accueil, l'appli (et son serveur) continue de tourner en arrière plan. Pour l'arrêter pour de bon : `Retour` deux fois dans le menu, la touche `Q` (deux fois) ou le bouton **⏻** de la barre du haut de la TV, ou, depuis le téléphone du VIP, le bouton **⏻ Arrêter l'application de la télé** (menu des jeux, ou ⚙️ pendant une partie). L'appli disparaît alors aussi de la liste des applications récentes. Le test automatique de l'émulateur vérifie que le processus s'arrête vraiment.

> L'adresse de la télé est détectée automatiquement et mise à jour si le Wi-Fi change. Si un téléphone n'arrive pas
> à se connecter, vérifie que le Wi-Fi n'isole pas les appareils entre eux (option « isolation AP / invités »).

## Si la télé a peu de mémoire

- L'appli mesure la mémoire de la télé au démarrage : sous **1,5 Go**, elle passe toute seule en **mode léger** (pas de 3D, effets réduits, musique coupée par défaut). Touche `L` ou bouton ⚡ pour le basculer à la main.
- Si Android arrête le moteur d'affichage faute de mémoire, l'appli le recrée et recharge l'écran TV.

## Fiabilité

- **Redémarrage automatique** : si le serveur intégré plante ou ne répond plus pendant ~30 s, l'appli se relance toute seule dans un nouveau processus (3 fois maximum en 10 minutes).
- **Journal d'erreurs** : `http://<adresse-de-la-télé>:3000/api/log` affiche les dernières erreurs (utile pour comprendre un incident).
- Le workflow GitHub teste sur émulateur **tous les jeux** et la relance automatique avant de publier l'APK.

## Limites à connaître

- **Télés Samsung (Tizen) et LG (webOS)** : elles n'acceptent pas les APK. Il faut une télé Android / Google TV,
  ou brancher une box (Chromecast avec Google TV, Xiaomi Mi Box, Fire TV Stick…).
- La télé doit avoir un **WebView récent** (Android TV 8+ conseillé) et un peu de mémoire (1,5 Go de RAM minimum).
  Les jeux 3D (Burger Rush, Jeu de l'Oie) se replient en 2D sur les télés trop lentes.
- Le Wi-Fi doit autoriser la connexion entre appareils (pas de réseau « invité »).

## Pour les curieux

- Projet Gradle standard (`app/`). Le moteur Node.js pour Android vient de
  [nodejs-mobile](https://github.com/nodejs-mobile/nodejs-mobile) (Node 18, sans ICU : les expressions
  régulières `\p{L}` sont interdites côté serveur, un test (`tests/no-icu.mjs`) le vérifie).
- `build-assets.sh` télécharge Node pour Android et empaquette le jeu (`popparty.zip`) dans l'APK.
- Au démarrage, `MainActivity` décompresse le jeu, lance Node (`server/index.js`, port 3000) dans un thread natif
  (`cpp/node-launch.cpp`), puis affiche `http://127.0.0.1:3000/tv` dans une `WebView` plein écran.
- Compilation locale : `bash build-assets.sh` puis `gradle assembleDebug` (Android Studio ou SDK Android, NDK + CMake 3.22).
- L'APK est signé avec la clé de débogage (installation « hors Play Store »).
