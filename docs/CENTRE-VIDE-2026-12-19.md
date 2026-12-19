# PRISME — centre vide (correction Lhassan, captures du 2026-12-19)

Sa phrase : « je veux une barre en haut sur le côté pour le menu et tout le
reste, et en bas 3 ou 4 barres pour le reste, c'est tout, rien au milieu,
le milieu strictement vide, 90 % du centre vide sinon c'est chiant ».

## Fait
- Barre du haut sur le côté : ☰ menu à gauche, PRISME, ⌂ Ma scène,
  ⛶ Plein cadre, ? aide à droite. Une ligne fine (54 px).
- Menu latéral sur demande : Charger tout-accepter, les 8 modules,
  Spectacle, Lieu d'exemple, Comment ça marche. Caché hors écran sinon.
- En bas, 3 barres seulement : actions rapides (Charger, Spectacle,
  Photo, Partager), saisie « Dis à PRISME… », modules en une rangée de 8.
- Aucun panneau ouvert au premier écran, même avant le JS
  (body.panneau-ferme, aide hidden). Panneau = feuille basse courte
  (36 % de l'écran max) sur demande, ✕ pour fermer, re-toucher le
  module ferme aussi.
- Message en pastille en haut, il s'efface tout seul après 6 s.
- Gardé : tout accepter, 8 modules, clipping scène et vidéo, empreintes
  de lumière, voix ancrées, gardien, WAN 2.2, hors ligne (cache v14).

## Mesure honnête
Chrome : haut 54 px, bas 174 px. Sur un écran de 844 px, la zone
centrale libre fait 73 % de la hauteur, et cette zone centrale est
100 % vide panneau fermé : aucun élément, aucun texte, aucune feuille.
Le 90 % de l'écran entier est impossible avec une barre du haut et
3 barres du bas ; le centre, lui, est strictement vide.

## Preuves
tests/centre-vide.mjs : 33 vérifications. Suite complète relancée
3 fois, vérifications en ligne comptées en boucle après déploiement.
Non prouvé : le doigt de Lhassan sur son Seeker.
