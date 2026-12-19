# PRISME — papillon propre + derniers bugs vus en direct (2026-12-19)

Capture Seeker de Lhassan : papillon déformé écrasé, gros nuage bleu
par-dessus, placeholder « Dis-moi, ou touch » coupé.

## Causes trouvées et corrigées
- Cadrage sur le centre local brut alors que le fichier est retourné :
  caméra à côté du sujet. Centre monde calculé après retournement.
- Rotation du temps écrite en Euler sur un objet retourné : lacet et
  retournement mélangés, papillon déformé. Rotation composée sur la base.
- Papillon d'ouverture arrivé en retard posé par-dessus une photo ou une
  vidéo déjà chargée (nuage par-dessus). Il ne couvre plus jamais une
  création commencée.
- Échelle et filtres hérités de la mémoire à l'ouverture : ouverture
  propre, échelle 100 %, aucun filtre, temps au repos.
- Placeholder tronqué : « Dis-moi… », entier sur 360 px.
- Bouton Outils écrasé et surdimensionné : spécificité CSS, la colonne
  gagnait sur la ligne. Taille normale, en ligne, jamais comprimé.
- Libellés du haut invisibles : même piège de spécificité, corrigé.
  Recentrer, Écran, Aide visibles.
- Indice de défilement superposé en bas de fiche : seulement quand la
  fiche défile vraiment et qu'on n'est pas en bas.
- Bulle retour pâle et trop rapide : contrastée, 4,5 secondes.
- Descriptions d'outils trop courtes : phrases parlantes sous chaque outil.

Design sobre et centre vide gardés, aucune fonctionnalité supprimée,
zéro dépense. Cache hors ligne v19.

## v20 vidéo claire (deuxième capture de Lhassan)
Vidéo plein écran + papillon + anneau empilés, logo et aide disparus,
consigne sur la vidéo, vidéo qui n'arrive pas en wifi lent. Corrigé :
nouvelle vidéo = création claire, papillon d'exemple et couches d'avant
garées (jamais effacées, restaurées quand la vidéo se cache), logo,
aide et gardien restent, consigne retirée de la vidéo, vidéo préchargée,
qualité légère si wifi inconnu ou lent, relance douce si attente bloquée.
Cache v20.
