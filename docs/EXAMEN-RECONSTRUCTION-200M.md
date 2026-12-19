# PRISME — reconstruction, examen complet, niveau 200 milliards

## Bug signalé par Lhassan : « j'appuie dans le vide, l'image disparaît, elle revient plus »
Causes trouvées dans le code, corrigées :
1. Le déplacement à deux doigts envoyait le centre de la scène au loin, sans limite et sans retour. → Déplacement coupé, zoom limité (0,7 à 14), angles limités.
2. Le temps cachait les créations quand on revenait en arrière (âge négatif = invisible pour toujours, photo comprise). → Une création ne disparaît jamais à cause du temps, âge en boucle.
3. L'échelle des créations était écrasée par le temps (mot et texte rétrécis). → Échelle de naissance respectée.
4. Aucun bouton pour retrouver la scène. → Gardien : bouton ⌂ Ma scène, double toucher, filet de sécurité permanent qui ramène la caméra si elle part trop loin.
5. Premier écran : feuille d'accueil par-dessus les 8 modules, panneau Capturer ouvert derrière avec bouton Charger en double, texte du haut coupé. → Une seule feuille, 8 modules toujours visibles en bas, panneau caché pendant l'accueil, texte entier.
6. Double en-tête HTML, moteur 3D chargé depuis un CDN extérieur. → Corrigés, tout vient du même site, gardé hors ligne après premier usage.

## Fondations neuves (unique, pas une application qu'on trouve partout)
- **Gardien anti-perte** : la scène ne se perd jamais.
- **Empreintes de lumière** : toucher le vide crée une empreinte qui rejoue toutes les 12 secondes, calée sur le temps 4D de la scène.
- **Voix ancrées** : poser sa voix sur une empreinte ; elle reste accrochée à ce point de l'espace et du temps, entendue depuis sa direction réelle (son spatial natif du navigateur, aucune librairie, aucun envoi).
- **Mémoire** : PRISME se souvient de la scène (couleurs, ciel, créations, empreintes, module) sur le téléphone, sans compte.
- **Clipping obligatoire** : couper la scène au doigt (lame face au regard, profondeur, autre côté, tout montrer), l'export 3D ne garde que le morceau visible ; clip vidéo début/fin, boucle du meilleur morceau, export du clip à sa vraie durée.
- **Plein cadre** : la scène seule, boutons revenus en un toucher.

Gardé car prouvé bon : tout accepter (photo, vidéo, musique, lieu 3D, objet 3D, PDF, document, texte, inconnu), 8 modules, français simple zéro jargon, hors ligne, export fichier 3D universel, matière-temps, vidéo dessin animé.

## Licences vérifiées (recherche 2026, sources officielles)
Spark MIT, three.js MIT, SPZ MIT, glTF KHR_gaussian_splatting ratifié, MediaPipe Apache-2.0 (modèle par modèle), Depth Anything V2 Small Apache-2.0 uniquement (Base/Large non commerciaux, écartés), ffmpeg.wasm écarté (cœur GPL). Voix ancrées : API navigateur native, zéro licence.

## Tests mesurés
`node tests/examen.mjs` : 35 vérifications, 0 échec (8 modules, 69+ boutons tous branchés, gardien, clipping scène et vidéo, types acceptés, export 4 200 points 287 144 octets validé, hors ligne, aucun CDN). Anti-jargon OK, audit licences OK, compilation OK, page servie 200.
Non prouvé ici : le toucher réel sur le Seeker de Lhassan, la voix ancrée au casque, un vrai lieu 3D chargé — à valider par Lhassan sur son téléphone.
