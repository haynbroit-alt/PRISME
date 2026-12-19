# Pipeline capture → scène (rapport §1.2, §2.3)

1. Capture téléphone : KIRI Engine gratuit (exports illimités) ou vidéo lente chevauchante.
2. Reconstruction : gsplat sur GPU cloud (Modal/RunPod) — compte requis, code prêt dans `modal/gsplat_app.py`, rien n'est dépensé sans validation.
3. Nettoyage/compression : `@playcanvas/splat-transform` 3.13.1 MIT (vérifié npm) — décimation, `.ply` → `.spz`/`.sog`, harmoniques niveau 2.
4. Stockage : Cloudflare R2 (10 Go gratuits, zéro egress) ; PWA servie par Cloudflare Pages.
5. Formats : `.4dgs` Apache-2.0 (temps continu + audio spatial), `.glb` KHR_gaussian_splatting.

Interdits commerciaux : Scaniverse gratuit, INRIA 3DGS, Apple SHARP, nvdiffrast, Strudel AGPL.
