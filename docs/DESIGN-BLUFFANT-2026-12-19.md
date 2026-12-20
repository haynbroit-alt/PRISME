# PRISME — design bluffant, 2026-12-19

NOVARYS : « c'est pas mal mais tu m'as pas encore bluffé, il manque encore
des choses, la structure tu peux me faire beaucoup plus, voir les
meilleures applications qui existent en design graphique et plus encore ».

## Distillé des meilleures applications (adapté, rien copié)

- **Procreate** — la toile d'abord, interface qui disparaît devant
  l'œuvre, gestes mémorables toujours doublés de boutons visibles.
  Source officielle : https://help.procreate.com/procreate/handbook/interface-gestures/gestures
- **Éditeurs vidéo mobiles (pattern CapCut)** — aperçu, temps, outils
  contextuels en bas, zone pouce. Analyse :
  https://www.dezzayn.com/apps/capcut
- **Figma UI3 / Canva mobile** — outils en bas du canvas, choix en
  feuilles basses qui laissent voir la scène derrière.
- **Apple, matières et profondeur** — verre dépoli saturé, reflets,
  hiérarchie par couches, texte lisible, cibles tactiles généreuses.
- **Material 3, mouvement** — entrée 400 ms en décélération, sortie
  200 ms, appui 100 ms à l'échelle 0,97. Toute animation explique un
  changement d'état, sinon elle disparaît.
- **Nomad Sculpt / Polycam / Luma** — matière déjà là au premier
  lancement, progrès qui se voit, annuler sans peur.

Licences des moteurs déjà en place, vérifiées : Spark MIT, Three.js MIT,
MediaPipe Apache-2.0. Aucun code non relu copié, aucune dépense,
police système uniquement (zéro téléchargement, hors ligne natif).

## Ce qui bluffe maintenant

1. **La lumière du prisme** — signature vivante : halos spectre qui
   dérivent lentement, mélangés à la scène en mode écran. Jamais un
   fond plat. Coupée si le téléphone demande moins de mouvement.
2. **Premier écran héros** — surtitre, « Tout devient vivant. » en très
   grand, 3 preuves courtes (Tout accepté · Rien n'est envoyé ·
   Hors ligne), une action principale dorée, deux choix. Les 8 modules
   restent visibles en bas.
3. **Une seule langue lumineuse** — le spectre du prisme pour l'état
   actif, la progression, l'empreinte. Chaque module a une teinte
   discrète (Capturer or, Explorer bleu, Sculpter rose, Animer violet,
   Vidéo orange, Temps turquoise, Ambiance doré, Partager vert) qui
   colore le numéro, le point du message, la ligne du panneau, les
   curseurs et le gardien. Si tout brille, rien ne brille.
4. **Modules numérotés 01/08 → 08/08**, entrée en fondu montant décalé,
   titre plus grand, consigne lisible en une seconde.
5. **Feuille du bas au pouce** — poignée à glisser ou toucher : panneau
   agrandi à 62 % ou réduit, les 8 modules toujours visibles. Retour
   tactile léger de 8 ms, jamais forcé.
6. **Verre dépoli saturé partout** — panneau, navigation, message,
   gardien : flou 22 px, saturation 1,6, reflet haut, ombre portée.
   La scène transparaît, la profondeur se voit.
7. **Boutons vivants** — appui à l'échelle 0,97 en 100 ms, sélection en
   spectre, action principale dorée avec balayage de lumière lent,
   icône du module actif qui grandit.
8. **Curseurs dessinés** — piste spectre, pouce blanc de 34 px cerclé
   de la couleur du module, zone tactile 48 px, chiffres tabulaires.
9. **Message vivant** — point de lumière qui pulse aux couleurs du
   module, petit rebond à chaque nouveau message.
10. **Groupes en cartes calmes** — un sujet par carte, titre en couleur
    du module, grille régulière, espacements constants.

Gardé intact : 8 modules toujours visibles, une action principale par
module, zone pouce, français simple zéro jargon, tout accepter,
clipping, empreintes de lumière, voix ancrées, gardien anti-perte,
hors ligne, chargement wifi lent, aucun prix.

## Preuves

- Examen design écrit avant la refonte (méthode ECC tdd-guide), rouge
  d'abord, puis vert : `tests/design.mjs`, 32 vérifications.
- Examens complet (35) et chirurgical (50) toujours verts, les trois
  examens verts 3 fois de suite (stabilité pass^3, ECC).
- Anti-jargon OK, compilation réussie.
- Vérification en ligne comptée en boucle sur les fichiers réellement
  servis : voir le rapport de livraison.

## Non prouvé

Le toucher réel sur le Seeker de NOVARYS, la fluidité des animations
sur son écran, le retour tactile et le glisser de la poignée restent à
valider par lui. Aucun navigateur local ici, pas de capture.
