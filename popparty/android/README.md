# 📺 Pop Party TV — l'application Android TV

Cette appli (un fichier **PopPartyTV.apk**) s'installe directement sur une télé Android / Google TV, une box Android
(Xiaomi Mi Box, Nvidia Shield, Fire TV…) ou une tablette. Elle affiche l'écran de jeu **en plein écran, sans caster**.

> Le « cerveau » du jeu (le serveur) reste sur ton ordinateur : lance `start.bat` (Windows) ou `start.command` (Mac).
> L'appli retrouve automatiquement l'ordinateur sur le réseau Wi-Fi. Les téléphones scannent toujours le QR code.

## 1. Obtenir l'APK

Le fichier **`PopPartyTV.apk`** est déjà fourni dans ce dossier (et dans le zip du jeu). Il est fabriqué automatiquement par GitHub (aucun outil à installer) et publié ici :

`https://github.com/riccco29/osiris/releases/download/tv-apk/PopPartyTV.apk`

Pour le régénérer après une modification :

1. Sur GitHub : onglet **Actions** › **Pop Party TV (APK)** › **Run workflow** (≈ 5 minutes).
2. Récupère **PopPartyTV.apk** dans **Releases** › *Pop Party TV (APK pour Android TV)*
   (lien fixe : `https://github.com/riccco29/osiris/releases/download/tv-apk/PopPartyTV.apk`).

## 2. L'installer sur la télé

Au choix :

- **Clé USB** : copie `PopPartyTV.apk` sur une clé, branche-la à la télé, ouvre-la avec un gestionnaire de fichiers
  (ex. *File Commander*, *X-plore*), puis ouvre le fichier et accepte « installer depuis cette source ».
- **Appli « Downloader »** (gratuite sur le Play Store de la télé) : saisis le lien de téléchargement ci-dessus.
- **Send Files to TV** : envoie le fichier depuis ton téléphone.
- **ADB** : `adb connect IP_DE_LA_TELE` puis `adb install PopPartyTV.apk`.

La première fois, Android demande d'autoriser l'installation d'applications « de sources inconnues » : accepte.

## 3. Utilisation

1. Ordinateur : lance `start.bat` / `start.command` (même Wi-Fi que la télé).
2. Télé : ouvre **Pop Party TV**. L'ordinateur apparaît tout seul dans la liste (sinon, tape son adresse,
   par exemple `192.168.1.20`). L'appli s'en souvient pour les fois suivantes.
3. Les joueurs scannent le QR code affiché sur la télé avec leur téléphone.
4. Pour changer d'ordinateur : touche **Retour** deux fois, ou **Menu**.

## Pour les curieux

- Projet Gradle standard (`app/`), aucune dépendance externe : une simple `WebView` + une page de connexion
  (`app/src/main/assets/launcher.html`).
- Compilation locale : Android Studio, ou `gradle assembleDebug` avec le SDK Android (compileSdk 34).
- L'APK est signé avec la clé de débogage (installation « hors Play Store »).
