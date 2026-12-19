# PRISME — examen chirurgical du 2026-12-19

Lhassan : « tu m'as dit que c'est prêt alors que pas du tout »,
« travail chirurgical de qualité ». Lecture ligne par ligne de
`index.html`, `src/style.css`, `src/main.js`, `src/video.js`,
`src/matiere4d.js`, `public/sw.js`, manifeste et build.
Défauts réels trouvés, corrigés un par un, retestés après chaque lot.
Chaque correction est verrouillée dans `tests/chirurgical.mjs`.

## Défauts graves corrigés

1. **Gardien sur le panneau** : les boutons ronds Ma scène / Plein cadre
   recouvraient le panneau du bas sur ~130 px de haut, colonne droite des
   grilles et fin des curseurs intouchables. Gardien déplacé en haut à
   droite, sous l'aide.
2. **Premier écran empilé** : sans JS ou wifi lent, aide + panneau +
   gardien se recouvraient. `aide-ouverte` en dur dans le HTML, bouton
   double « Créer maintenant » retiré de l'aide, message du haut en
   pleine largeur (texte entier, plus 5-6 lignes dans une colonne étroite).
3. **Empreintes de lumière désynchronisées** : la naissance utilisait
   l'horloge `performance.now`, l'animation une autre horloge ; l'âge
   devenait négatif, anneau inversé et invisible pendant des secondes.
   Même horloge partout, âge toujours positif. Voix ancrées idem.
4. **Filet anti-perte qui gelait la scène** : un lieu 3D aux grandes
   coordonnées était ramené de force à chaque image. Seuil relatif à la
   maison de la scène.
5. **Chargement / erreur sur les modules** : les feuilles recouvraient
   les 8 modules. Elles se posent maintenant au-dessus, comme l'aide.
6. **Présentation « sans boutons » fausse** : le gardien restait.
   Plein cadre gardait modules et en-tête. Les deux sont maintenant vrais.
7. **Spectacle vidéo sans segment** : le segment d'action 418-446 s était
   posé avant le chargement, qui le remettait à zéro. Ordre corrigé.
8. **Clip de l'ancienne vidéo** : début/fin survivaient à une nouvelle
   vidéo. Remis à zéro à chaque chargement.
9. **Musique impossible à arrêter** : si l'analyseur audio échouait, le
   bouton Arrêter ne faisait rien. Toujours arrêtable, erreur de format dite.
10. **Partage vers PRISME ignoré** : le manifeste déclarait un partage,
    aucun code ne lisait les paramètres. Lien ou texte partagé ouvert.

## Défauts moyens corrigés

- Voyage caméra : saut au démarrage, angle maintenant accumulé depuis
  la position réelle.
- Retourner le lieu : agissait sur un lieu caché après une photo.
- Curseur taille : photo et créations ne suivaient pas.
- Tout remettre : la coupe restait active.
- Clipping : les créations posées après l'activation n'étaient pas coupées.
- Créations : rétrécissement à 55 % toutes les 12 secondes en boucle.
- Mémoire : écrasée pendant la restauration, sauvegarde jamais armée
  quand on arrive par un lien partagé.
- Parler : « bonjour » déclenchait le ciel de jour, « personne » la
  musique. Limites de mots.
- Quitter le module Vidéo laissait le studio par-dessus la scène 3D.
- En mode vidéo, l'en-tête caché rendait tous les messages invisibles
  (effet, clip, erreurs) ; le message reste maintenant affiché.
- Toucher un module sous l'aide changeait un panneau invisible.
- Export 3D : positions possiblement périmées, message faux quand seul
  un lieu 3D est chargé.
- Filmage / export en échec : bouton resté bloqué, maintenant libéré
  avec erreur en français simple.
- Matière-Temps : exemple mélangé aux anciennes couches, photo/film
  possibles sans matière, contexte audio jamais repris.
- Hors ligne : cache éternel seulement pour les fichiers numérotés,
  seuls les caches `prisme-` effacés, liste de precache toujours fraîche,
  `sw.js`/`_headers` retirés du precache, version `prisme-v10-chirurgical`.
- Cibles tactiles : curseurs et résumés à 48 px. Safe-area latérale.
  Repli `vh` avant `dvh`. Cascade CSS morte réparée (media query en dernier).
- Build : cible `es2020` au lieu de `esnext` (téléphones plus anciens).

## Preuves mesurées

- `node tests/examen.mjs` : 35 vérifications, 0 échec.
- `node tests/chirurgical.mjs` : 43 vérifications, 0 échec.
- Anti-jargon OK, audit licences OK.
- Compilation Vite réussie, page servie en local 200.
- Poussé sur GitHub (commit 7e9f644), déploiement vérifié en ligne :
  `node tests/verif-en-ligne.mjs` compte **171 points vérifiés sur les
  fichiers réellement servis** par https://prisme-98v.pages.dev/
  (8 modules, 76 boutons branchés, corrections présentes dans le code
  servi, hors ligne v10, manifeste, icônes, 10 boucles de réponse),
  0 échec, répété 3 fois de suite : 513 vérifications en ligne comptées.

- Audit vidéo/matière intégré ensuite : matière arrêtée en quittant Temps,
  retour au module Vidéo qui remontre la toile, pause qui redessine effet
  et texte, repli lecture simple pour les liens protégés, partage annulé
  qui ne télécharge pas, matière jamais ressuscitée après effacement,
  couches libérées en mémoire graphique, libellé musique honnête
  (« générée », pas « IA » : ce sont des oscillateurs).

## ECC utilisé (Everything Claude Code, affaan-m/ECC, MIT)

Dépôt officiel seulement, commit `794513a` lu le 2026-12-19. Aucune
installation, aucun code ECC exécuté : méthodes relues et appliquées.

- **code-reviewer** : porte de confiance (ligne exacte, mode de panne
  concret, contexte relu, gravité défendable) appliquée à chaque défaut
  rapporté ; zéro trouvaille fabriquée.
- **security-reviewer** : scan secrets (aucun), `innerHTML` (2 usages,
  chaînes fixes seulement), `eval`/`Function` (aucun), OWASP relu.
  Trouvaille réelle : le lien fourni par l'utilisateur était lu sans
  limite ; corrigé (sans identifiants, 30 s max, 400 Mo max).
  `npm audit` bloqué par la politique du registre ici : rapporté comme
  non exécuté, pas comme réussi.
- **silent-failure-hunter** : 15 `catch` silencieux relus un par un,
  tous intentionnels et commentés, aucun ne cache une panne utilisateur.
- **tdd-guide** : cas limites et stabilité pass^3, les deux examens
  relancés 3 fois de suite, verts 3 fois.

## Non prouvé, dit honnêtement

- Le toucher réel sur le Seeker de Lhassan : aucun navigateur local ici,
  pas de capture d'écran possible. C'est son doigt qui validera.
- Le clipping sur un vrai lieu Gaussian Splatting : le plan de coupe est
  appliqué aux matériaux, le rendu Spark peut l'ignorer ; à valider avec
  un vrai fichier de lieu.
- La voix ancrée au casque et la découpe de personne MediaPipe sur son
  téléphone.
- Un lieu 3D chargé pour la première fois sans réseau : le moteur lieu
  (2,8 Mo) se charge au premier besoin pour respecter le wifi lent ;
  ensuite il est gardé hors ligne.
