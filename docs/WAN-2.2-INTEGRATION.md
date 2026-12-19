# WAN 2.2 dans PRISME — solution réelle, gratuite

## Vérifié le 2026-12-19

- Dépôt officiel Wan-Video/Wan2.2 : licence Apache-2.0, TI2V-5B texte et
  image vers vidéo, 720p 24 images/s, carte graphique type RTX 4090.
  Script officiel : au moins 24 Go de mémoire graphique pour TI2V-5B,
  80 Go pour les gros modèles A14B. Ni téléphone ni machine sans GPU.
- Espace officiel Wan-AI/Wan-2.2-5B : en pause, lu directement.
  PRISME ne le promet donc pas.
- 4 espaces communautaires ZeroGPU répondent réellement et exposent
  `/generate` (sondés le 2026-12-19, réglages lus un par un) :
  Xaled/wan2-2-ti2v-5b, vg044/wan-reels, mdtbmw/mdtbmw-wan22,
  ABPro123/wan22-zerogpu.
- Preuve d'essai réel sans compte : les 4 refusent en 403. Les espaces
  ZeroGPU exigent un compte Hugging Face gratuit pour dépenser le quota
  gratuit de l'utilisateur. C'est le seul geste restant, préparé dans
  PRISME : jeton en lecture seule collé dans le module Vidéo, gardé sur
  le téléphone, envoyé seulement à l'espace choisi.

## Intégré dans PRISME

Module Vidéo, groupe « Créer une vidéo avec WAN 2.2 » : description,
image de départ optionnelle, vertical ou horizontal, file d'attente
locale gardée, demande copiable, essai des espaces en chaîne avec
réglages adaptés à chacun (portrait/paysage, résolution, durée,
images, étapes lus dans leur description), import du résultat dans le
studio vidéo : clipping, scène 4D, matière-temps, voix ancrées ensuite.
Aucune fausse génération : chaque échec est dit et le suivant est essayé.

## Voies durables préparées, zéro dépense

1. `wan-space/` : kit complet de son propre espace ZeroGPU gratuit
   (app.py, requirements.txt, README), même entrée `/generate`.
   Geste : huggingface.co/new-space, Gradio, ZeroGPU gratuit, déposer
   les 3 fichiers, coller l'adresse dans PRISME.
2. `colab/prisme-wan22.ipynb` : cahier Google Colab gratuit T4 prêt,
   prompt à écrire, vidéo téléchargée puis chargée dans PRISME.
   Honnête : file et limites Colab, génération lente sur T4.

Aucun compte créé, aucune dépense, aucun jeton demandé en conversation.
