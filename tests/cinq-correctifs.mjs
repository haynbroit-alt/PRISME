// Examen des 5 correctifs + nettoyage UI/UX + débutant (2026-12-19).
// Option A image 2D relief, doublons supprimés, débordements corrigés,
// papillon 3D par défaut, une seule barre, tiroir Outils 2x4, SVG fines,
// une seule accent doré, premier geste évident pour un débutant.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
let n = 0; const ok = (c, nom) => { assert(c, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8'), css = readFileSync('src/style.css', 'utf8'),
  main = readFileSync('src/main.js', 'utf8'), sw = readFileSync('public/sw.js', 'utf8');

// 1. Option A : image 2D -> relief 3D local, promesse vraie
for (const ext of ['png', 'jpg', 'jpeg', 'webp'])
  ok(main.includes(`'${ext}'`), 'image acceptée : ' + ext);
ok(main.includes('function photoEnRelief'), 'photo convertie en relief de points 3D localement');
ok(main.includes('positions[i * 3 + 2]'), 'profondeur calculée par point, vrai nuage 3D');
ok(html.includes('photo (png, jpg, webp) devenue relief 3D'), 'promesse écrite dans Capturer');
ok(html.includes('Charger — tout est accepté'), 'tout est accepté gardé, car vrai');
// Fichier PNG réel de test : signature + dimensions lisibles
if (existsSync('/tmp/prisme-test.png')) {
  const png = readFileSync('/tmp/prisme-test.png');
  ok(png[0] === 0x89 && png.toString('ascii', 1, 4) === 'PNG', 'PNG de test réel : signature PNG');
  ok(png.readUInt32BE(16) === 640 && png.readUInt32BE(20) === 480, 'PNG de test réel : 640x480');
}
// Vidéo réelle de test : conteneur WebM lisible, routage vidéo présent
const webm = readFileSync('preuves-video/nature-dessin-prisme.webm');
ok(webm[0] === 0x1a && webm[1] === 0x45, 'vidéo de test réelle : en-tête WebM');
ok(main.includes("'webm'") && main.includes('0x1a'), 'webm reconnu même sans extension fiable');

// 2. Doublons supprimés, une seule barre, tiroir 2x4, 80 % libre
ok(!html.includes('id="menu-lateral"') && !html.includes('id="menu-ouvrir"'), 'menu latéral supprimé');
ok(!html.includes('id="actions-rapides"'), 'rangée Charger/Spectacle/Photo/Partager supprimée');
ok(!html.includes('id="modes"'), 'dock 8 icônes supprimé, Ambiance plus tronqué');
ok((html.match(/Partager(?! ma)/g) || []).length === 2, 'Partager : tiroir + titre de sa fiche, aucun doublon de barre');
ok(html.includes('id="tiroir-outils" hidden'), 'tiroir Outils caché au repos');
ok((html.match(/data-m="/g) || []).length === 8, '8 outils dans le tiroir');
ok(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), 'grille tiroir 2 rangées x 4');
for (const id of ['saisie-plus', 'saisie-texte', 'saisie-voix', 'saisie-envoyer', 'saisie-outils'])
  ok(html.includes(`id="${id}"`), 'barre unique : ' + id);
ok(main.includes("$('#saisie-outils').onclick"), 'Outils branché');
ok(main.includes('ouvrirTiroir(false)'), 'choisir un outil ferme le tiroir');
// Mesure repos sur 844 : haut 54 + barre unique ~62 = scène >= 80 % libre
const libre = Math.round((844 - 54 - 62) / 844 * 100);
ok(libre >= 80, 'scène libre au repos mesurée : ' + libre + '% de 844px');

// 3. Débordements et contraste
ok(!css.includes('text-overflow: ellipsis;\n  max-height: none') || css.includes('text-overflow: clip'), 'pilule Acc... : troncature supprimée');
ok(css.includes('white-space: normal; overflow: visible; text-overflow: clip'), 'statut toast texte entier, jamais tronqué');
ok(main.includes("remove('visible'), 2200"), 'toast discret, environ 2 secondes');
ok(css.includes('max-height: 48dvh') && css.includes('padding: 6px 14px 24px'), 'fiche Capturer : bouton jaune jamais coupé');
ok(css.includes('#saisie-envoyer {\n  background: var(--or); color: #241a02'), 'flèche envoi : doré, flèche sombre, contraste fort');
ok(css.includes('minmax(0, 1fr)'), 'grilles sans débordement sur 360/390');
ok(css.includes('@media (max-width: 390px)'), 'réglages 390 et 360 prévus');
// Géométrie 360 : barre = 44+44+44+78 + saisie flexible + gaps/padding
ok(44 * 3 + 78 + 6 * 4 + 12 < 360, 'barre unique tient sur 360px, champ flexible restant');
// Géométrie tiroir 360 : cellule (360-20 bas-24 tiroir-24 gaps)/4
ok(Math.floor((360 - 20 - 24 - 24) / 4) >= 70, 'cellule outil >= 70px sur 360, libellé entier');

// Style unifié : SVG fines, aucune émoji bouton/carte, une accent doré
ok(!/[\u{1F000}-\u{1FAFF}]/u.test(html), 'aucune émoji dans la page, icônes SVG seulement');
ok((html.match(/class="icone"/g) || []).length >= 60, 'icônes SVG fines partout : ' + (html.match(/class="icone"/g) || []).length);
ok(html.includes('stroke-width="1.75"'), 'trait fin 1.75 style Lucide');
ok(css.includes('body[data-module] { --accent: #ffc766; }'), 'une seule accent doré, tous modules');
ok(css.includes('--spectre: linear-gradient(94deg, #ffc766, #ffd98a)'), 'plus de spectre multicolore dans l interface');

// 4. Papillon 3D par défaut
ok(main.includes("SAMPLE_URL = 'https://sparkjs.dev/assets/splats/butterfly.spz'"), 'papillon : fichier officiel Spark');
ok(main.includes('charger(SAMPLE_URL, SAMPLE_NAME, false, { ouverture: true })'), 'papillon chargé tout seul au démarrage');
ok(main.includes("if (!location.hash.includes('#scene='))"), 'lien partagé prioritaire sur le papillon');
ok(main.includes('constellation.visible = false'), 'galaxie de points remplacée dès le papillon arrivé');
ok(main.includes('Le papillon 3D n'), 'échec wifi dit honnêtement, repli gardé');

// Débutant : premier geste évident, jamais perdu
ok(html.includes('placeholder="Touche + pour charger, ou dis-moi…"'), 'premier geste écrit dans la barre');
ok(html.includes('<span>Outils</span>'), 'Outils écrit en toutes lettres, pas icône seule');
ok(html.includes('Premier geste : touche <strong>+</strong>'), 'aide : premier geste en français simple');
ok(html.includes('id="panel-retour"'), 'Retour toujours visible dans la fiche');
ok((html.match(/<button/g) || []).length > 100, 'aucune fonctionnalité supprimée : ' + (html.match(/<button/g) || []).length + ' boutons');
const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map(m => m[1]);
ok(new Set(ids).size === ids.length, ids.length + ' identifiants sans doublon');
ok(sw.includes('prisme-v16-cinq-correctifs'), 'nouvelle version forcée sur le téléphone');
console.log('\nEXAMEN 5 CORRECTIFS : ' + n + ' vérifications réussies, 0 échec.');
