# Architecture d'ingénierie PRISME — état au 2026-12-19

Document source collé par Lhassan (tronqué à l'exportateur GLB).
Versions vérifiées avant affirmation : KHR_gaussian_splatting
« Complete, Ratified » (registre Khronos) ; wgpu 31.0.1 (docs.rs,
2026-12-05). Autres versions du document (UniFFI 0.32.1, AGP 9.2.0,
Compose BOM 2026.08.00, Tink 1.24.0, SQLCipher 4.18.0) : reprises comme
cibles, à confirmer au premier build natif, non affirmées comme prouvées.

## Étape 1 — PWA hors ligne V1 : fait
- Export .glb glTF 2.0 KHR_gaussian_splatting, repli COLOR_0,
  extensionsUsed sans extensionsRequired, 68 octets/point, validateur
  intégré, bouton « Enregistrer mon fichier 3D universel » dans Partager.
  Testé : 4 200 points, 287 144 octets, validation OK.
- Service Worker v7 : précache synchronisé avec la compilation
  (precache.json généré par Vite), page gardée affichée en 2,5 s max.
- Manifeste enrichi : maskable, raccourci, partage, portrait.
- Stockage local OPFS puis IndexedDB en repli, copie de l'export gardée.

## Étape 2 — Socle natif : code prêt, blocages nommés
- `crates/prisme-core` Rust wgpu + UniFFI, surface grossière.
- `apps/android-native` Kotlin Compose targetSdk 36, Tink/DataStore/
  SQLCipher en dépendances déclarées.
- Blocages : permission Workflows absente (push workflows 403),
  compilation native non prouvée (pas de SDK ici, CI gratuite à lancer),
  compte Google Play 25 USD non payé. Voies gratuites actives : PWA, APK.
