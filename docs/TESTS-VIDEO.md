# PRISME — Tests vidéo poussés du 2026-12-19

Lhassan : « Teste le avec des vidéos toi même, je trouve pas ça intéressant
pour le moment », « Fait des tests poussé », « Et te corriger au même
temps », « chercher des outils open source… ou fabrique et crée les outils
distillé… fait de l'impossible possible ».

Boucle appliquée : tester → défaut trouvé → corriger tout de suite →
retester. Preuves visuelles dans `preuves-video/` (planches avant/après +
vidéos transformées). Honnête : les transformations des preuves sont
calculées par le même algorithme en laboratoire (Python), pas par le
navigateur du Seeker, que je ne peux pas toucher d'ici.

## Les 5 vraies vidéos libres testées

| Vidéo | Source | Licence | Image |
|---|---|---|---|
| Cinéma | Tears of Steel, Blender Foundation | CC BY 3.0 | 854×356, 24 i/s, sombre bleu |
| Rue de ville | Traffic on a cobbled street, Sounds of Changes, Wikimedia | CC BY | 854×480, 25 i/s, presque noire (lumière moyenne 0,048) |
| Nature | Sveinsstekksfoss, Alexander Grebenkov, Wikimedia | CC BY | 854×480, cascade |
| Visage | Sintel, Blender Foundation (personnage animé, pas une personne réelle) | CC BY 3.0 | 854×364, 48 i/s |
| Mouvement rapide | Big Buck Bunny, Blender Foundation | CC BY 3.0 | 854×480, 60 i/s |

## Défauts trouvés comme un ennemi, corrigés, retestés

1. **Rue sombre = écran noir.** L'ancien dessin animé posterisait par
   plancher : toute couleur sous 1/6 devenait 0. Mesuré : rue en dessin
   avant = **100 % de pixels noirs**, 4 couleurs. Corrigé par l'outil
   distillé « œil automatique » (lumière moyenne mesurée 2×/s, exposition
   filmique douce, gain max 3,4) + posterisation arrondie. Après :
   24 % de noir, rue lisible, voitures et parasols visibles.
2. **Aplats sales, bruit de compression.** L'ancien effet posterisait
   l'image brute : taches violettes/bleues, contours en dents de scie.
   Corrigé par l'outil distillé « zones plates » (Kuwahara : couleur
   moyenne du quartier le plus homogène). Visage : noir 24 % → 4,3 %,
   peau propre. Nature : noir 12 % → 0,7 %.
3. **Bande dessinée catastrophique sur le sombre** (rouge/vert criards,
   82 % noir). Corrigé : bandes de lumière en gardant la teinte, trame de
   points ronde au lieu de rayures moiré. Après : rue BD 31 % noir, lisible.
4. **Pas intéressant au premier écran.** « Transformer une vidéo »
   n'ouvrait qu'un menu, et l'exemple démarrait au générique. Corrigé :
   **Spectacle en un toucher** — le film démarre au moment d'action
   (7 min), balayage avant/après avec ligne dorée pendant 2,6 s, puis
   parade dessin → BD → peinture → kaléidoscope, puis retour au dessin.
5. **Exemple trop lourd pour le wifi mesuré (1,6 Mbps).** 480p = 1,3 Mbps
   vérifié : saccades probables. Corrigé : qualité automatique selon le
   débit mesuré par le navigateur — 240p (0,41 Mbps), 480p (1,3), 720p (2,26).
6. **Lien protégé = écran noir muet.** Corrigé : repli honnête, la vidéo
   joue en normal avec le message qui explique.
7. **Attente wifi invisible.** Corrigé : message « la vidéo arrive… »
   sur `waiting`, erreurs précises (format iPhone récent, wifi coupé).
8. **Batterie/fluidité.** Avant : envoi de l'image au GPU à chaque
   rafraîchissement écran, même sans nouvelle image vidéo. Corrigé :
   seulement les vraies images vidéo (`requestVideoFrameCallback`),
   plafond 1,7 Mpixel, finesse adaptative si le téléphone rame.
   Estimation honnête : dessin ≈ 40 lectures/pixel ; au plafond, ≈ 68 M
   lectures/image. Sur un téléphone moyen, viser 30 i/s tenables avec la
   baisse automatique ; non mesuré sur le Seeker.
9. **Export lourd.** Avant : pleine finesse écran, 6 Mbps. Corrigé :
   plafond 1280 px, 5 Mbps ; photo en JPG (avant PNG énorme).
10. **Matière-Temps** : même noir écrasé corrigé, proportions gardées
    (recadrage centré, avant image écrasée si pas 16:9), exemple au
    moment d'action.
11. **Très grosse vidéo** (> 800 Mo) : avertissement doux, lecture en
    direct sans copie.

## Matrice de tests poussés

- Formats générés et relus : MP4 H.264, MOV, MKV, WebM VP9, vertical
  360×640, petit 320×180, 720p60 : tous décodables, routés « vidéo ».
- Cassés : fichier tronqué, faux MP4 texte, fichier vide (0 octet),
  gros fichier 900 Mo : messages doux prévus (vide → « il n'y a rien
  dedans », illisible → message format, gros → avertissement), jamais
  de refus sec. Vérifié par lecture des chemins de code + ffprobe ;
  pas par toucher sur le Seeker.
- Liens : exemple Wikimedia 200, CORS `*` (transformation autorisée) ;
  lien inexistant 404 → message doux ; YouTube/TikTok → solution légale,
  aucun contournement.
- Wifi lent simulé par les chiffres : tampon de démarrage ~400 Ko =
  ~2 s à 1,6 Mbps ; débit exemple adapté automatiquement (voir défaut 5).
- Mode avion : coquille + moteur gardés en cache après la 1re ouverture
  (service worker), vidéos de l'utilisateur locales OK ; l'exemple en
  ligne et MediaPipe demandent le réseau la première fois, dit honnêtement.
- Chaque style : dessin, BD, peinture mesurés (netteté, couleurs, noir %)
  sur les 5 vidéos ; cinéma doré, thermique, pixel, miroir, kaléidoscope
  gardés + œil automatique et saturation douce.
- Exports : vidéo 6 s MP4 si le navigateur sait, sinon WebM, dit dans
  l'app ; photo JPG ; matière-Temps photo + vidéo 6 s.

## Outils open source : intégré, écarté, fabriqué

- **Intégré** : MediaPipe Tasks Vision + Selfie Segmenter (Apache-2.0,
  Google) pour « Personne en dessin, fond vivant » — chargé seulement
  sur toucher (plusieurs Mo, gardé en cache ensuite), contour doré,
  auto-inversion du masque fabriquée ici. **Non prouvé sur le Seeker** :
  si la préparation échoue, retour propre au dessin animé.
- **Déjà là** : Three.js MIT, Spark MIT, WebGL maison, MediaRecorder.
- **Écartés avec raison** : AnimeGAN et White-box Cartoonization
  (non-commercial), Depth Anything V2 Base/Large (CC BY-NC, seul Small
  est Apache-2.0, 18-26 Mo : piste relief 4D à charger sur appui, pas
  intégré cette fois), @imgly/background-removal et ffmpeg.wasm cœur
  (AGPL/GPL), BRIA RMBG (non-commercial). Le cartoon IA temps réel à
  licence propre n'existe pas en léger : le shader maison est la voie.
- **Fabriqués/distillés ici** : œil automatique, zones plates, balayage
  avant/après, parade, auto-inversion de masque, qualité wifi automatique.

## Reste honnêtement non prouvé

- Chaque toucher sur le Seeker de Lhassan, fluidité réelle, batterie
  réelle, MediaPipe sur son téléphone, export MP4 exact de son navigateur.
- La profondeur vidéo fluide et la création de vrai splat depuis une
  vidéo dans le navigateur : promesses, pas annoncées comme réelles.
