# Supprimer une création, évident pour un débutant — 2026-12-19

Question de NOVARYS : « Exemple si on rajoute les anneaux comment les supprimer ».
Avant : « Annuler la dernière » était caché dans Outils > Sculpter > Poser dans la scène.

## Ce qui change
- Dès qu'une création est posée (anneau, étoiles, boule, porte, repère, mot,
  dessin, photo, vidéo dans la scène, matière-temps, empreinte de lumière),
  une barre visible apparaît en bas, au-dessus de la saisie, centre libre :
  **↩ Annuler · Supprimer l'anneau · ✕**. Le bouton doré dit exactement
  ce qu'il supprime.
- Toucher une création dans la scène la sélectionne (large tolérance pour
  le doigt, un anneau fin est impossible à viser au pixel près) et la barre
  revient avec « Supprimer … ». Toucher le vide pose toujours une empreinte,
  elle aussi sélectionnée et supprimable tout de suite.
- Panneau ou tiroir ouvert : la barre se cache pour ne rien empiler ;
  « Annuler la dernière » reste dans Sculpter, même logique partagée.
- Dire ou écrire « supprime l'anneau », « supprime les anneaux »,
  « enlève les étoiles »… supprime, sans jamais rajouter la création.
- Suppression réelle : objet retiré de la scène et libéré, mémoire des
  créations cohérente, empreinte retirée. Aucune fonctionnalité supprimée,
  design sobre et centre vide gardés.

## Preuves
- `tests/supprimer-creations.mjs` : 42 vérifications.
- Toutes les suites locales vertes, compilation Vite réussie,
  anti-jargon et licences OK, cache hors ligne `prisme-v22-supprimer-anneaux`.
- Vérifications en ligne comptées après déploiement (voir rapport).
- Non prouvé : toucher réel sur le Seeker de NOVARYS.
