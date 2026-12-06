# Pop Party — ce que disent les avis des jeux similaires, et nos axes d'amélioration

## Méthode et limites

Recherche web sur les jeux « téléphone = manette, écran = télé » et les jeux de soirée les plus connus
(Jackbox Party Packs, AirConsole, Heads Up!, 2 3 4 Player Mini Games, 1 2 3 4 Player Games, Gartic Phone,
Kahoot, jeux Netflix). Les pages d'avis du Play Store ne se chargent pas hors navigateur : j'ai donc lu des
miroirs et agrégateurs (Chrome-Stats, Gamebrain…), des fiches App Store, Steam, Common Sense Media et des
guides. Les échantillons sont petits et parfois générés automatiquement : ce sont des **tendances**, pas des
statistiques. À confirmer en lisant les avis 1★ et 2★ directement sur le Play Store.

## Ce que les joueurs aiment (à garder)

| Avantage | Où on le voit | Pop Party |
|---|---|---|
| Le téléphone sert de manette, mise en route facile (QR code / code salon) | Jackbox, AirConsole, Netflix | ✅ déjà là |
| Grande variété de jeux | Jackbox, 2 3 4 Player Mini Games | ✅ 91 jeux |
| L'humour des questions et des consignes | Jackbox | ✅ + catégories humour et 18+ |
| Gratuit, sans dépenser | Heads Up!, 2 3 4 Player | ✅ rien à payer |
| Marche de 2 à beaucoup de joueurs | Heads Up! | ✅ 1 joueur + robots, jusqu'à 12 |

## Ce qui les agace (à éviter ou corriger)

| Défaut | Où on le voit | Notre situation | Action |
|---|---|---|---|
| **Lassitude / répétition** des contenus | Jackbox | 244 + 80 questions, mais tirage au hasard : une question peut revenir | Ne jamais reposer une question déjà vue dans le salon ; ajouter du contenu régulièrement |
| **Publicités et paywall** (jeux limités à 2 joueurs, packs payants) | AirConsole, Heads Up!, 2 3 4 Player | Aucune pub, tout inclus | En faire un argument (« 0 pub, 0 achat ») |
| **Déconnexions, lag, gel** (souvent liés au réseau) | AirConsole, Jackbox sur Chromecast | Tout est en réseau local ; reconnexion automatique du téléphone déjà en place | Voyant « connecté » sur le téléphone, page d'aide si la connexion échoue (même Wi-Fi, réseau invité) |
| **Besoin d'Internet** | Jackbox Pack 7 | Fonctionne sans Internet | Le dire sur l'écran d'accueil |
| **Plantages / blocage au chargement / minuteur figé** | AirConsole, Heads Up! | Testé sur émulateur pour 7 jeux ; aucun test sur vraie télé | Journal d'erreurs + redémarrage automatique du serveur de la télé, test de tous les jeux sur émulateur |
| **Jeux « Android TV » calqués sur le tactile**, clunky à la télécommande | Guides Google TV | Manette = téléphone | Rendre le menu de la TV navigable à la télécommande |
| **Contenu inapproprié, modération** | Gartic Phone (outil de modération ajouté en 2023), Skribbl | Mode 18+ désactivé par défaut ; dessins et textes libres non filtrés | Bouton VIP « masquer ce dessin / ce texte », filtre de gros mots |
| **Anglais uniquement** | Jackbox | 100 % français | Atout à garder |

## Mémoire de la télé (mesure du 29/11/2026, émulateur Android 13, appli au repos)

- Processus de l'appli (serveur Node.js + interface) : **≈ 92 Mo** de RAM (PSS 69 Mo).
- Moteur d'affichage WebView (processus de rendu) : **≈ 73 Mo** de plus.
- Soit **≈ 165 Mo au repos**. Les jeux 3D (Burger Rush, Oie) en consomment davantage : non mesuré.
- Le reste dépend de la télé : Android TV lui-même réserve une grosse part d'une RAM de 1 Go.

## Axes d'amélioration, par priorité

1. **Mode léger automatique** pour les télés à peu de RAM : pas de 3D (version 2D de Burger Rush et de l'Oie),
   rendu en basse résolution, effets réduits. Déclenché quand le WebView annonce peu de mémoire.
2. **Zéro répétition** de questions et de défis dans un même salon, puis nouvelles banques de contenu
   (cuisine, humour, 18+) régulièrement.
3. **Connexion rassurante** : voyant sur le téléphone, message clair si le Wi-Fi isole les appareils,
   adresse et QR code bien visibles sur la télé.
4. **Modération** : le VIP peut masquer un dessin ou un texte ; filtre de mots.
5. **Stabilité** : redémarrage automatique du serveur embarqué, journal des erreurs, test émulateur élargi
   à tous les jeux (pas seulement 7).
6. **Menu de la TV à la télécommande** (flèches + OK) pour lancer une partie sans toucher un téléphone.
7. **Positionnement** : « sans pub, sans achat, sans Internet, en français ».

## Sources consultées

- Fiches et miroirs d'avis Google Play / App Store : Jackbox Party Pack (grand-screen.com), AirConsole
  (chrome-stats.com, gamebrain.co, sourceforge.net, curioussteve.com), Heads Up! (bark.us, commonsensemedia.org,
  sourceforge.net), 2 3 4 Player Mini Games (grand-screen.com, gizmodo.com).
- Steam (discussions Jackbox), Android Authority (jeux Chromecast), Weekend.com et PhoneArena (jeux avec téléphone en manette).
- Medium Gartic (outil de modération), kahoot.com (sécurité du contenu).
