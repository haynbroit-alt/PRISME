# PRISME Android natif — socle prêt, non compilé ici

Cible du document : Kotlin + Jetpack Compose, compileSdk 37, targetSdk 36,
minSdk 26, NDK r28c aligné 16 Ko, cœur Rust `crates/prisme-core`
(wgpu 31.0.1 vérifié, UniFFI), chiffrement Tink + Proto DataStore +
SQLCipher (EncryptedSharedPreferences déprécié, écarté), CI GitHub Actions
avec portes bloquantes anti-jargon, licences/SBOM, alignement 16 Ko.

Blocages exacts au 2026-12-19 :
1. Permission Workflows de l'application Muse absente : les fichiers
   `.github/workflows/` ne peuvent pas être poussés par l'API (403 connu).
   Geste de Lhassan : autoriser la permission Workflows, ou coller les
   fichiers via l'interface GitHub.
2. Compilation native non prouvée : pas de SDK/NDK Android sur cette
   machine ; le premier build doit tourner en CI gratuite GitHub Actions.
3. Compte développeur Google Play : 25 USD une fois, non payé, décision
   du fondateur. Voies gratuites actives : PWA installable, APK direct.
