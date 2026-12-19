# Diagnostic complet PRISME — 2026-12-19

Méthode : lecture du code des 8 modules, mesures réelles (poids, réseau),
contrôle automatique des boutons, audit licences et anti-jargon, compilation.
Pas de navigateur d'essai sur cette machine : chaque toucher sur le Seeker
reste à valider par le fondateur, dit honnêtement.

## Mesures avant → après

- Premier chargement avant : page + moteur lieu 3D (869 Ko compressés) +
  scène d'exemple chargée toute seule (4 025 604 octets) ≈ 4,9 Mo avant
  de pouvoir créer, même pour une simple photo.
- Après : page 5,4 Ko gzip + code 21,2 Ko gzip + style 1,7 Ko gzip +
  moteur d'image 66 Ko compressés. Le moteur de lieu 3D et la scène
  d'exemple ne se chargent qu'au premier vrai besoin.
- Code principal : 115 Ko → 59,6 Ko (lecteurs d'objets 3D à la demande).
- Panneau du bas : 40 % → 34 % de l'écran, la scène respire.
- Boutons : 94 boutons, tous branchés sur un élément réel (contrôle
  automatique), aucun identifiant en double, aucun prix affiché.

## Module par module

| Module | État | Défaut trouvé → correction |
|---|---|---|
| Capturer | Marche, tout accepté | Pas de vraie capture → bouton caméra du téléphone (photo ou vidéo, routée toute seule) |
| Explorer | Marche | Scène d'exemple de 4 Mo au démarrage → constellation immédiate, exemple sur demande |
| Sculpter | Marche | Compteur de créations désynchronisé (annuler/effacer) → mémoire nettoyée |
| Animer | Renforcé | Module mince → « Spectacle en un toucher » (ciel, étoiles, anneau, temps, musique) |
| Vidéo | Marche | Boucles de dessin en double, texte absent de l'export → boucle unique, texte et signature dans la vidéo exportée |
| Temps | Marche | Matière invisible après effacement, déchets mémoire toutes les 130 ms → groupe rattaché, couches réutilisées |
| Ambiance | Marche | Musique, ciels, modèles métier : rien de cassé trouvé |
| Partager | Réparé | Lien de scène partagée plantait l'ouverture (lecture trop tôt) → lecture unique après démarrage ; guide en double retiré (veto 1 pour 1) |

## Performance, batterie, hors-ligne

- Finesse d'image adaptée au téléphone, baisse automatique si ça rame.
- Mouvement réduit respecté pour la constellation.
- Hors-ligne : coquille + moteur gardés après la première ouverture,
  vidéos en flux jamais mises en cache, fichiers de l'utilisateur jamais
  gardés ni envoyés. Icônes PNG 192/512 pour l'installation Android.

## Sécurité, licences, conformité

- Aucun prix affiché ni activé (mention de prix retirée de l'offre).
- Audit automatique : aucune dépendance interdite (Inria, AGPL, FFmpeg
  GPL), aucun jargon dans l'interface.
- Assistant et musique signalés comme IA, fichiers locaux, aucun compte,
  aucun traceur, en-tête referrer fermé.
- Reste honnête : moteur natif Rust/wgpu, capture 3D locale, IA embarquée
  complète et signature C2PA = développement natif + appareil réel
  (voir AUDIT.md). Aucun compte payant, zéro dépense.
