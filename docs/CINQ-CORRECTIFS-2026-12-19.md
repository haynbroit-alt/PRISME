# PRISME — 5 correctifs + nettoyage UI/UX + débutant (2026-12-19)

Briefs de NOVARYS réconciliés : 5 correctifs exacts, nettoyage complet
sobre lisible pro, test en direct avec vraie vidéo, test débutant
(« moi par exemple je m'en sors pas »). Moteur 3D intact, aucune
fonctionnalité supprimée, handlers existants rebranchés.

## 1. Import fichiers — Option A, tout accepter est vrai
Image 2D png/jpg/jpeg/webp (et gif, bmp, svg, avif…) chargée localement
et convertie en nuage de points / relief 3D dans la scène
(`photoEnRelief`, profondeur par point d'après la lumière, dite
honnêtement estimée, pas une vraie capture 3D). Texte Capturer explicite.
PNG de test réel 640×480 vérifié (signature + dimensions).

## 2. UI mobile sans doublons, scène 80 % libre
Triple barre du bas supprimée, menu latéral supprimé (répétait la
grille), dock 8 icônes supprimé (Ambiance tronqué contre Partager :
fini). Une seule barre compacte : + / « Touche + pour charger, ou
dis-moi… » / micro / envoi ↑ / Outils. Outils ouvre un tiroir bas,
grille 2 rangées × 4, libellés entiers. Chaque action à un seul endroit :
Charger = +, Partager = tiroir puis sa fiche, Spectacle = Animer,
Photo = Partager, exemple = Explorer, aide = haut. Mesure repos 844 :
haut 54 + barre 62, scène libre 86 %, centre 100 % vide.

## 3. Débordements et contraste
Pilule « Acc… » supprimée : toast en haut, texte entier jamais tronqué,
environ 2 secondes. Fiche Capturer : hauteur 48dvh, marge basse, bouton
jaune principal jamais coupé. Flèche envoi : fond doré, flèche sombre
épaisse, contraste fort. Grilles minmax(0,1fr), réglages 360/390,
géométrie vérifiée par test (barre et cellules tiennent sur 360).

## 4. Papillon 3D par défaut
Vrai fichier Gaussian Splatting d'exemple officiel Spark
(sparkjs.dev/assets/splats/butterfly.spz, World Labs, moteur Spark MIT ;
licence de l'asset non séparée de l'exemple officiel), chargé tout seul
au démarrage, lien partagé prioritaire. La galaxie à points carrés ne
reste qu'en repli si le wifi bloque, dit honnêtement, sans feuille
d'erreur au premier écran.

## 5. Style unifié
Toutes les émojis boutons/cartes remplacées par des icônes SVG fines
monochromes stroke 1.75 style Lucide (60+ icônes). Verre sombre
translucide blur, blanc/gris clair, une seule accent doré (état actif
et bouton principal), spectre multicolore retiré de l'interface.

## Débutant
Premier geste écrit dans la barre, Outils en toutes lettres, aide en
haut avec le premier geste en français simple, Retour toujours visible
dans chaque fiche, rien n'est jamais perdu. Si NOVARYS ne s'en sort pas,
c'est un défaut de PRISME, pas sa faute.

## Vérification
Local : 272 vérifications (35+51+40+16+28+29+20+53), vertes 3 fois de
suite, anti-jargon OK, licences OK, compilation réussie. Vidéo de test
réelle preuves-video/nature-dessin-prisme.webm : VP9 640×358, 4 s,
30 images décodées OK, routage webm vérifié. Chrome headless bloqué
par la politique de ce contexte (non contourné) : viewport 390×844
réel, chargement vidéo/PNG au doigt et captures restent à prouver par
le navigateur du parent ou le Seeker de NOVARYS. Équivalent honnête ici :
tests statiques comptés, géométrie 360/390 calculée, fichiers réels
décodés, vérifications en ligne comptées après push.

## Fichiers modifiés
index.html, src/main.js, src/style.css, src/video.js, src/matiere4d.js,
src/wan.js, public/sw.js, tests/cinq-correctifs.mjs (nouveau),
tests/centre-vide.mjs, tests/chirurgical.mjs, tests/examen.mjs,
tests/interface.mjs, tests/ordre-interieur.mjs, tests/verif-en-ligne.mjs,
docs/CINQ-CORRECTIFS-2026-12-19.md, docs/OBSERVATIONS-TASK-OBSERVER-2026-12-19.md.
Push direct sur main : le site Cloudflare est lié à main, une PR
retarderait la correction pour NOVARYS ; résumé exact dans le commit.
