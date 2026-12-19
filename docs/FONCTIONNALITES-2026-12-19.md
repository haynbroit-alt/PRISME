# PRISME — chaque fonctionnalité testée une par une (2026-12-19)

Méthode : inventaire complet (90 boutons, 25 champs, 6 groupes à choix),
branchement réel vérifié pour chacun, logique pure exécutée (WAN, export
3D), fichiers réels lus (vidéo WebM, photo PNG), audit ligne par ligne des
handlers. Sans navigateur local ni Seeker ici : le toucher réel, le son,
la caméra et la génération WAN complète restent à valider sur l'appareil.
Rien n'est affirmé sans preuve.

## Corrigées ce passage
- Messages vidéo, matière et WAN invisibles (pastille jamais affichée) : visibles 3,5 s.
- « Musique créée par IA » fausse étiquette : « Musique douce générée ».
- Émoji restant bouton WAN Horizontal : retiré.
- Annuler après avoir posé un mot : suivi des créations désaligné, corrigé.
- Effacer mes créations laissait les empreintes : effacées aussi.
- Mémoire rouvrait un panneau au démarrage : centre vide gardé.
- « Nuit dorée » changeait aussi le ciel en nuit : effet seul.
- Clip sans fin choisie exportait 6 s : jusqu'à la fin, 30 s max.
- Matière Lecture sans vidéo : message clair au lieu d'une erreur.
- Photo relief et objet 3D débordaient en portrait : cadrage en largeur.
- WAN sans limite de temps (file bloquée pour toujours) : limites 30 s / 60 s / 10 min.
- Musique par lien bloquée par CORS : réessai en lecture simple.
- Curseur vidéo sans vidéo : gardé, plus de temps invalide.

## Marche, preuve par branchement et logique
- Capturer : charger tout-accepter (photo relief, vidéo, musique, lieu 3D,
  objet GLB/OBJ/STL, PDF, document, texte, inconnu), caméra, lien, glisser, coller.
- Explorer : papillon cadré entier, voyage, retourner, plein écran, clipping
  scène (profondeur, autre côté, tout montrer).
- Sculpter : taille, couleur, saturation, lumière, 6 effets, anneau, étoiles,
  boule, porte, repère, mot, annuler, effacer, parler/écrire français, dessin 3D.
- Animer : spectacle, donner vie.
- Vidéo : spectacle, charger, exemple, WAN 2.2 (prompt, image, format, file,
  copier, jeton, espace), 11 effets dont personne, lecture, boucle, curseur,
  vitesse, clip début/fin/boucle/export, texte, musique, dans la scène,
  matière, photo, export 6 s ou clip, lien direct, retour.
- Temps : lecture, curseur, début, fin, vitesse, filmer, voix ancrée,
  matière-temps (charger, exemple, lecture, étaler, sculpter, creuser,
  taille, son, photo, filmer, effacer).
- Ambiance : 4 ciels, musique générée, ma musique déforme, arrêter,
  5 modèles métier, présentation client.
- Partager : lien scène, copier lien, photo signée, filmer 6 s, galerie,
  fichier 3D universel GLB validé, copier message client.
- Barre du bas : + Charger, saisie comprise en français, Parler, Envoyer,
  Outils grille 2x4 décrite. Haut : Recentrer, Écran, Aide, tous libellés.
- Gardien anti-perte, empreintes de lumière, mémoire locale, hors ligne.

## Non prouvé ici, à valider sur le Seeker
Toucher réel, voix micro, caméra, son spatial au casque, découpe personne
MediaPipe, génération WAN complète (jeton gratuit requis, 403 prouvé),
capture KIRI d'un vrai lieu de Montpellier.
