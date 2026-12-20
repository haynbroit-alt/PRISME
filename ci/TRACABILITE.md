# Matrice de traçabilité — document d'ingénierie PRISME
| Exigence | Où | État |
|---|---|---|
| Export .glb KHR_gaussian_splatting + COLOR_0 | src/export/glbGaussianExporter.js | Fait, testé 4 200 points |
| PWA hors ligne, précache synchronisé | public/sw.js v7 + precache.json | Fait, en ligne |
| Manifeste 2026 | public/manifest.webmanifest | Fait |
| Stockage OPFS/IndexedDB | src/stockage-local.js | Fait |
| Porte 1 anti-jargon/confidentialité | scripts/anti-jargon.mjs | Fait, testé |
| Licences/SBOM | scripts/license-audit.mjs, deny.toml, porte 2B | Prêt, SBOM au 1er build CI |
| Porte 2B Rust UniFFI NDK 16 Ko | ci/workflows-prets/porte-2b-rust.yml | Prêt, non poussé en workflows |
| Porte 3 Android AGP 9 APK/AAB | ci/workflows-prets/porte-3-android.yml | Prêt, non poussé en workflows |
| Alignement 16 Ko | scripts/verify-16kb.sh | Prêt, testé sur .so factice |
| Cœur Rust | crates/prisme-core | Code prêt, non compilé ici |
| Android natif | android/ | Structure prête, non compilée ici |
| Aucun secret | dépôt entier | Vérifié, aucun |
| Aucun prix activé | interface | Vérifié |

## Intégration en 3 étapes
1. NOVARYS autorise la permission Workflows (geste ci-dessous) ou colle
   les 2 fichiers de ci/workflows-prets/ dans .github/workflows/.
2. Lancer Porte 2B puis Porte 3 en CI gratuite, corriger les versions
   réelles au premier build.
3. APK direct gratuit d'abord ; Google Play seulement sur décision du
   fondateur (25 USD, test fermé 12 testeurs 14 jours).

## Blocage Workflows — geste exact pour NOVARYS
L'application Muse n'a pas la permission Workflows : pousser
.github/workflows/ est refusé (403 connu). Geste : GitHub > Settings >
Applications > Muse > configurer l'accès au dépôt PRISME > autoriser
Workflows. Ou, sans rien autoriser : ouvrir le dépôt PRISME sur GitHub,
Add file, créer .github/workflows/porte-2b-rust.yml et
.github/workflows/porte-3-android.yml en collant le contenu de
ci/workflows-prets/.
