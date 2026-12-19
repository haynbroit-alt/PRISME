# Audit point par point contre le dossier (2026-12-19)
## Fait et prouvé dans la PWA
- 8 modules exactement : Capturer, Explorer, Sculpter, Animer, Vidéo, Temps, Ambiance, Partager (12 onglets fusionnés, veto 1 pour 1).
- Accueil : une action « Créer maintenant », deux liens discrets, zéro compte.
- Gros bouton principal ≥64, secondaires ≥48, écart 12, panneau dans les 40 % inférieurs.
- Anti-jargon appliqué à l'interface, contrôle automatique dans scripts/license-audit.mjs.
- Aucun prix affiché ni activé.
- Local d'abord : fichiers sur le téléphone, coquille hors-ligne, stockage persistant demandé, message mode avion.
- Assistant identifié comme IA, musique créée par IA signalée.
- Mobile : 8 écrans nommés en français simple, gros bouton bas d'écran, Perform renommé Animer.
## Pas fait, blocage exact, solution gratuite en place
- Cœur Rust/wgpu + UniFFI + Kotlin/Swift : non construit, exige développement natif long. Solution actuelle : PWA Spark/Three.js MIT fonctionnelle + socle Expo.
- Capture 3D locale dans l'app (ARCore Depth, reconstruction) : exige natif Android et appareil réel. Solution gratuite : guide KIRI Engine + chargement du fichier 3D.
- IA Sherpa-ONNX/MediaPipe/Gemma/Qwen embarquée : modèles lourds, packs à télécharger. Solution actuelle : règles locales françaises, voix navigateur.
- C2PA signé : exige certificat et SDK natif. Solution actuelle : mentions IA visibles, plan c2pa-rs ≥0.91.1 documenté.
- Comptes magasins payants : aucun paiement sans validation du fondateur. Solution gratuite : PWA installable, builds gratuits préparés (docs/COMPTES-DEV.md).
- Formats glTF/ASOG en lecture : non prouvés dans le moteur actuel. Formats lus : fichier 3D universel via Spark (SPZ/SOG/PLY et variantes), vidéo enregistrée localement.
