# PRISME TECH — Architecture, moteur et sécurité
Cible : cœur partagé Rust + wgpu (Vulkan/Metal/WebGPU), interfaces natives Kotlin/Swift via UniFFI, PWA WASM. État réel : PWA fonctionnelle (Spark MIT + Three.js MIT), socle mobile Expo en transition, cœur Rust non construit (plan prêt, voir AUDIT.md).
Formats ouverts : glTF 2.0 + KHR_gaussian_splatting, SPZ, SOG, ASOG, PLY. Aucun enfermement propriétaire.
Licences strictes : exclure Inria 3DGS (non commercial), OpenSplat/Open4DGS (AGPL), FFmpeg GPL/libx264, Strudel AGPL. Alternatives MIT/Apache : Spark, Three.js, Vite, gsplat, Brush, Media3/AVFoundation/WebCodecs, Oboe, Sherpa-ONNX, c2pa-rs ≥0.91.1. Contrôle : scripts/license-audit.mjs.
Sécurité locale cible : Android Keystore/StrongBox + Tink + SQLCipher, iOS FileProtection complète, journal anti-crash, corbeille 30 jours. PWA : stockage persistant demandé, coquille hors-ligne, export local immédiat.
Magasins : AAB API 36, alignement 16 Ko, test fermé 12 testeurs/14 jours si compte personnel ; Xcode 26/iOS 26. Aucun compte payant sans validation du fondateur.
