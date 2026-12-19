# PRISME — Studio spatial vivant 4D

Application smartphone créative d'avant-garde, au-delà de RELIEF : capturer un lieu réel, le sculpter, l'animer, l'habiller de lumière et de son, l'exporter. Liberté totale, simplicité totale : gros boutons, français simple, une action par écran.

## État réel (prouvé)

- **PWA compagnon fonctionnelle** (ce dépôt, racine) : vraie scène Gaussian Splatting chargée au démarrage (`butterfly.spz`, asset officiel Spark/World Labs), chargement de ton propre fichier `.spz/.ply/.splat/.ksplat/.sog` depuis le téléphone (jamais envoyé), navigation au doigt.
- **Explorer** : voyage cinéma, plein écran, retournement vertical.
- **Sculpter** : taille, teinte, saturation, lumière, Surprends-moi, tout remettre.
- **Effets** : grain cinéma, inversion, thermique, nuit dorée, noir et blanc.
- **Créer** : anneau de lumière, sphère, étoiles, texte flottant — signalés comme créations ajoutées, jamais comme le lieu réel.
- **Ambiance** : ciels aube/midi/crépuscule/nuit, musique générée en direct dans le navigateur.
- **Exporter** : photo PNG, vidéo WebM 6 secondes, guide capture Seeker/KIRI intégré.
- Moteur : Spark 2.4.0 (MIT, World Labs) + Three.js 0.180 (MIT) + Vite 6 (MIT), chargés en CDN épinglé jsDelivr.

## Lancer

```bash
npm install
npm run dev     # développement
npm run build   # production -> dist/
```

Déploiement : GitHub Pages via `.github/workflows/deploy.yml` (push `main`), ou Cloudflare Pages (`npm run build`, dossier `dist`).

## Architecture cible PRISME (documentée, à construire par étapes)

- **Natif** : React Native + Expo Development Build, `react-native-webgpu` (Dawn), `react-native-skia` — non compilable dans l'environnement actuel, structure préparée dans `apps/mobile/` ; EAS Build/Submit permet de compiler sans Mac (compte Expo requis, étape ultérieure avec validation).
- **IA local-first** : modèles embarqués du téléphone quand disponibles (Apple Foundation Models, Gemini Nano/ML Kit), cloud seulement en option plafonnée par crédits, jamais de dépense sans validation.
- **Formats** : `.ply .spz .sog .splat .ksplat` aujourd'hui ; `.4dgs` (Apache-2.0) et `.glb` KHR_gaussian_splatting en feuille de route.
- **Interface** : Speak-while-Sketch (parler en dessinant), Blocs Narratifs, Perform tactile — feuille de route, non prétendus présents.

## Modèle économique (proposition à valider, rien n'est vendu)

- Gratuit : capture, visionneuse, outils de base.
- Pro 12,99 €/mois, Studio 29,99 €/mois, crédits cloud anti-déficit : le coût cloud ne dépasse jamais les crédits achetés.
- Aucun prix n'est actif ; décision séparée du fondateur requise.

## Licences

Permissives uniquement dans le produit : Spark MIT, Three.js MIT, Vite MIT.
Exclus du commercial : Strudel (AGPL-3.0), nvdiffrast/nvdiffrec (non commercial), INRIA 3DGS (recherche), Apple SHARP (non commercial), captures Scaniverse gratuit (droits commerciaux = plan payant).

## Conformité France/UE (à appliquer avant toute vente)

- DSA : statut Trader si vente aux consommateurs UE, informations vendeur.
- AI Act art. 50 : signaler les contenus générés/modifiés par IA.
- C2PA : provenance des médias exportés quand l'outillage le permet.
- RGPD : fichiers utilisateur traités sur l'appareil par défaut, aucun envoi sans consentement explicite.

## Feuille de route 24 semaines (solo, depuis smartphone)

Voir `docs/ROADMAP.md`.

## Construit cette nuit — preuves, pas discours

- **RELIEF** : atelier 3D libre pour smartphone, espace privé, vraie scène Gaussian Splatting de 154 045 gaussiens (CC BY 4.0), 10 outils : explorer, sculpter, effets, animer, créer, ambiance, points d'intérêt, parcours, exporter, guide capture.
- **TRACE.4D** : en ligne sur https://trace4d.pages.dev/ (Cloudflare Pages, déploiement production vérifié).
- **PRISME** : ce dépôt, PWA compilée et déployée sur https://prisme-98v.pages.dev/ (5 fichiers, déploiement production `success` le 2026-12-19), build Vite prouvé : HTML 3,51 kB, JS 5,91 kB, CSS 1,27 kB.
- Zéro dépense, licences MIT uniquement dans le produit, aucun secret publié.

## Niveau supérieur ajouté le 2026-12-19 (prouvé par compilation)

- **Parler + Dessiner** : dis « nuit dorée et étoiles », « plus grand », « écris Montpellier » — compris par règles locales en français, dans le téléphone, rien envoyé. Voix si le navigateur l'autorise (Web Speech API), écriture sinon. Dessin au doigt transformé en tube de lumière 3D (Three.js TubeGeometry, MIT).
- **Modèles métier en un toucher** : Boutique, Hôtel, Restaurant, Lieu à visiter, Réseaux sociaux + présentation client sans boutons.
- **Partager la scène vivante par lien** : couleurs, ciel, effet, mot et créations encodés dans le lien (Web Share API + presse-papiers) ; le fichier 3D personnel reste sur le téléphone.
- **Galerie** des photos gardées (session), **offre client** prête à copier (250–450 € proposé, à valider avant vente), porte de lumière, repère, annuler la dernière création.
- Skills utilisés : free_design_3d_animation, free_web_app_mcp, billion_first_zero_second, visual_capture_verification, security_best_practices. Outils : Spark MIT, Three.js MIT, Vite MIT, Web Speech / Web Share / MediaRecorder (API navigateur). Aucune dépendance nouvelle, audit licences OK.

## Studio vidéo — transformer une vidéo en dessin animé

Onglet **🎬 Vidéo → Dessin animé** : charger une vidéo du téléphone ou un lien
direct `.mp4`/`.webm`, transformation en direct par shader WebGL maison
(dessin animé posterisé avec contours, bande dessinée, peinture, noir et
blanc cinéma, nuit dorée, thermique, pixel, miroir, kaléidoscope),
ralenti/accéléré, boucle, texte flottant, musique générée, vidéo posée dans
la scène 3D (VideoTexture), photo PNG et export vidéo 6 s (MP4 si le
navigateur le permet, sinon WebM, dit honnêtement), partage natif.

YouTube/TikTok/Instagram bloquent la transformation directe : aucun
contournement. Solution légale gratuite : télécharger sa propre vidéo depuis
l'application officielle, puis la charger comme fichier. Exemple intégré :
Big Buck Bunny (Blender Foundation, CC-BY, via Wikimedia, CORS ouvert).
Aucune dépendance nouvelle : WebGL + MediaRecorder, API du navigateur.

## 🌌 Matière-Temps — l'ingénierie maison

La vidéo volumétrique multi-caméras + GPU existe déjà (4DV.ai, Open4DGS,
CaptureStudio, vérifié par recherche le 2026-12-19). L'invention PRISME est
autre : **une seule vidéo ordinaire, dans le navigateur du téléphone, sans
serveur, devient une matière vivante où le temps est un axe physique**.
Chaque image passée reste derrière la présente en couche de points colorés
posterisés (dessin animé volumétrique) ; la lumière donne le relief, le
mouvement creuse la matière, le son la déforme. On tourne autour au doigt
pendant qu'elle joue, on étale ou écrase le temps, on sculpte combien de
secondes de passé restent visibles. Preuve mesurée sur Big Buck Bunny
(CC-BY) : 24 couches × 2 952 points = 70 848 points de matière.
Ce n'est pas une reconstruction multi-caméras et ce n'est pas présenté
comme tel : c'est une sculpture du temps, calculée depuis la vraie vidéo.
Code : `src/matiere4d.js`, Three.js MIT, aucune dépendance nouvelle.
