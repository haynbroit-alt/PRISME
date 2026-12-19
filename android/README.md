# PRISME Android — structure cible du document
Kotlin + Jetpack Compose, compileSdk 37, targetSdk 36, minSdk 26,
NDK r28c aligné 16 Ko, cœur Rust `crates/prisme-core`, Tink + DataStore
+ SQLCipher. Signature : aucun secret dans le dépôt, clé de signature
dans les secrets GitHub du fondateur seulement, au moment de publier.
Compilation non prouvée ici : premier build en CI gratuite.
