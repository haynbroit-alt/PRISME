# PRISME — examen complet, 2026-12-19 (v21)

Demande de NOVARYS : « C'est a toi de Test l'App dans tous les aspects ».
Trois audits parallèles en lecture seule : interface/parcours débutant,
fichiers/fonctionnalités, vidéo/couches/temps. Bugs prouvés par le code,
corrigés par priorité, retestés.

## Critiques corrigés
- Injection XSS par nom de création (lien photo) : textContent, plus d'innerHTML.
- Jeton Hugging Face : ne part plus vers les espaces publics des autres,
  seulement vers l'espace personnel. Bouton « Oublier mon jeton » ajouté.
  Si un jeton a déjà été utilisé, le révoquer sur huggingface.co par prudence.
- Boutons Recentrer/Écran morts au toucher (pointer-events) : touchables.
- Panneau + tiroir Outils empilés hors écran : ouvrir le tiroir ferme le panneau.
- Aide/erreur/chargement qui se recouvraient : une seule feuille à la fois.
- appliquerTemps ressuscitait les couches garées derrière la vidéo : corrigé.
- Vidéo « dans la scène 3D » revenait en fond au changement d'outil : un seul endroit.
- Double son vidéo/matière : pause douce croisée, un seul son à la fois.
- Pause manuelle annulée au retour : intention respectée, vidéo et matière.
- Effacer ne supprimait ni matière ni écran vidéo (son fantôme) : callbacks propriétaires.
- CORS vidéo contaminé après un lien sans autorisation : restauré par source.
- Papillon d'ouverture écrasant une création commencée : toute création marque l'utilisateur.
- Deux moteurs Spark possibles en concurrence : promesse unique.
- Objets GLB/OBJ noirs : lumières de scène ajoutées.
- Photo sans CORS en texture WebGL : gardée hors texture, message honnête.
- Musique sans CORS silencieuse : élément direct sans analyseur.
- Partage renommé « ambiance » (le lien n'envoie ni lieu, ni photo, ni vidéo).
- Export 3D : constellation exclue, copie locale bornée dans le temps.
- Fichier reconnu par son contenu d'abord (MP4 renommé .png = vidéo),
  tailles bornées, décompression bornée (zip-bomb), .4dgs honnête.
- WAN : image envoyée seulement si paramètre réel, pièges duration/seed/first_frame corrigés.
- Matière : couches gelées en attente wifi, wifi inconnu = qualité légère, exemple recentré.
- Retour Matière → Vidéo empilé, clip invalide ne boucle plus, export restaure la pause,
  ancien texte flottant garé avec l'ancienne vidéo, dessin traits séparés et vidé après pose,
  spectacle idempotent, icônes des boutons préservées, présentation avec sortie visible,
  messages affichés selon leur longueur, « étoiles » et « écris » compris avec accents/pluriels.

## Non prouvé / restant honnête
- Toucher réel sur le Seeker de NOVARYS : seule vraie preuve, pas encore faite sur v21.
- Retour navigateur Android (history) pas encore branché.
- Export photo/film exclut encore la vidéo de fond DOM : utiliser l'export vidéo.
- URLs blob anciennes pas encore révoquées avec compteur de références.
- Qualité adaptative vidéo et masque personne en pause : améliorations restantes.
