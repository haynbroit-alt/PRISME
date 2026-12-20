# PRISME — ordre intérieur (2026-12-19)

Retour de NOVARYS, mots exacts : « maintenant il est magnifique, le
problème c'est qu'il y a trop de désordre à l'intérieur, je suis perdu,
par exemple quand je rajoute une vidéo et j'appuie sur un bouton pour
rajouter quelque chose, la vidéo disparaît mais une autre page,
règle-moi tout ça merci ».

## Causes trouvées (examen chirurgical, méthode ECC)

1. Changer de module cachait la vidéo (`__prismeCacherVideo` dès que le
   module n'était pas Vidéo) et arrêtait la matière du temps.
2. Charger un fichier ouvrait une autre page tout seul : photo →
   Explorer, texte → Sculpter, musique → Ambiance, objet → Explorer.
3. Chaque ajout cachait les couches précédentes : photo cachait lieu 3D
   et objet, objet cachait photo et lieu, lieu cachait photo et objet.
4. Aucun retour, aucun fil d'Ariane : impossible de savoir où on est.

## Règles neuves, une seule création

- **Charger = ajouter à l'atelier, jamais changer de page.** Le panneau
  se ferme pour voir le résultat au centre, le message dit où sont les
  réglages.
- **Changer d'outil ne cache rien.** La vidéo reste le fond, la scène 3D
  transparente vit dessus : anneau, étoiles, mot, photo, objet
  s'ajoutent sur la vidéo, visibles.
- **Les couches s'empilent.** Photo, lieu 3D, objet, texte, musique,
  matière : rien ne cache rien d'autre. Seul le même type se remplace
  (nouvelle photo remplace l'ancienne photo).
- **On sait toujours où on est** : tête de panneau « ← Retour » +
  « Tu es ici : module · création reste là, rien n'est perdu ».
- **Retour évident** : pile de retour au doigt, revenir retrouve module,
  vidéo (temps, effet, clip, lecture), matière (couches gardées).
- **Un seul son à la fois** : pause douce, jamais d'arrêt qui efface.
- Design magnifique et centre vide gardés : aucun panneau au premier
  écran, barre du haut, 3 barres en bas, feuilles basses courtes.

## Preuves

- `tests/ordre-interieur.mjs` : 29 vérifications, écrit avant la
  correction, rouge d'abord, vert après.
- Local total : examen 35 + chirurgical 51 + design 40 + interface 16 +
  WAN 20 + centre-vide 33 + ordre intérieur 29 = **224 vérifications,
  vertes 3 fois de suite**, anti-jargon OK, compilation réussie.
- En ligne : voir le rapport de déploiement (vérifications comptées en
  boucle sur https://prisme-98v.pages.dev/).
- Non prouvé : le doigt réel de NOVARYS sur son Seeker.

## Task-observer (CC BY 4.0, rebelytics)

Observation 10 : « magnifique mais désordre à l'intérieur, je suis
perdu » — la beauté ne suffit pas, l'ordre intérieur est une règle :
une seule création, ajout sans saut de page, retour évident, fil
d'Ariane permanent. Proposition, rien appliqué sans approbation :
ajouter cette règle au skill candidat « interface-rien-au-milieu ».
