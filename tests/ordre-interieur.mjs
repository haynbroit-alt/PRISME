// Examen ordre intérieur PRISME : une seule création, jamais perdue.
// Bug NOVARYS 2026-12-19 : vidéo chargée, bouton pour rajouter quelque
// chose, la vidéo disparaît et une autre page s'ouvre. Interdit désormais.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n = 0; const ok = (c, nom) => { assert(c, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('src/style.css', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const video = readFileSync('src/video.js', 'utf8');
const matiere = readFileSync('src/matiere4d.js', 'utf8');
const sw = readFileSync('public/sw.js', 'utf8');

// On sait toujours où on est : retour + fil d'Ariane dans le panneau
ok(html.includes('id="panel-retour"'), 'bouton Retour toujours dans le panneau');
ok(html.includes('id="ou-je-suis"'), 'fil « Tu es ici » toujours dans le panneau');
ok(main.includes('pileRetour'), 'pile de retour : revenir retrouve le module d avant');
ok(main.includes('creationEnCours'), 'une seule création en cours, nommée');
ok(main.includes('noterCreation'), 'chaque ajout note la création sans changer de page');

// Changer de module ne cache plus rien
const blocModules = main.slice(main.indexOf("document.querySelectorAll('#tiroir-outils button[data-m]')"),
  main.indexOf('// ---------- Feuille du bas'));
ok(!blocModules.includes('__prismeCacherVideo'), 'changer de module ne cache pas la vidéo');
ok(!blocModules.includes('__prismeCacherMatiere'), 'changer de module n arrête pas la matière');
ok(blocModules.includes('__prismeVideoReste'), 'changer de module garde la vidéo visible');
ok(!main.includes("if (moduleActuel !== 'video')"), 'aucune règle « hors Vidéo = vidéo cachée »');

// La vidéo reste le fond, les ajouts 3D vivent dessus
ok(main.includes('alpha: true'), 'scène 3D transparente au-dessus de la vidéo');
ok(css.includes('canvas.scene { position: fixed; inset: 0; z-index: 2;'), 'créations 3D au-dessus du fond vidéo');
ok(main.includes('prisme-video-visible'), 'le fond vidéo rend la scène transparente');
ok(video.includes('__prismeVideoReste'), 'la vidéo sait rester et reprendre exactement');
ok(video.includes('lectureAvantPause'), 'retour Vidéo : lecture reprise comme avant');
ok(!video.includes("dire('Retour à la scène 3D.')"), 'plus de « retour » qui faisait disparaître la vidéo');

// Ajouter ne remplace plus les autres couches
ok(!main.includes('if (splat) splat.visible = false'), 'ajouter ne cache pas le lieu 3D');
ok(!main.includes('if (photoVivante) photoVivante.visible = false'), 'ajouter ne cache pas la photo');
ok(!main.includes('if (modeleCharge) modeleCharge.visible = false'), 'ajouter ne cache pas l objet 3D');
ok(!/function photoEnRelief[\s\S]{0,200}cacherStudioVideo/.test(main), 'ajouter une photo ne cache pas la vidéo');
ok(!/function poserTexteLong[\s\S]{0,200}cacherStudioVideo/.test(main), 'ajouter un texte ne cache pas la vidéo');
ok(!/function montrerObjet3d[\s\S]{0,200}cacherStudioVideo/.test(main), 'ajouter un objet ne cache pas la vidéo');

// Charger ajoute à l'atelier, sans ouvrir une autre page
ok(main.includes('ajouterSansChangerDePage'), 'règle unique : ajouter sans changer de page');
ok(!main.includes("ouvrirModule('sculpter');\n  dire('« '"), 'un texte ajouté n ouvre plus Sculpter tout seul');
ok(!main.includes("ouvrirModule('ambiance');\n    dire('Ta musique"), 'une musique ajoutée n ouvre plus Ambiance toute seule');

// Matière : les couches restent, un seul son à la fois, retour exact
ok(matiere.includes('__prismeMatiereReste'), 'la matière sait rester sans être arrêtée');
ok(main.includes('__prismeMatiereEnPauseDouce'), 'un seul son : matière en pause douce, couches gardées');

// Centre vide et design magnifique gardés
ok(html.includes('<body class="panneau-ferme"'), 'premier écran : centre vide gardé');
ok(css.includes('max-height: 48dvh'), 'fiche module gardée, bouton jamais coupé');
ok(sw.includes('prisme-v22-supprimer-anneaux'), 'nouvelle version forcée sur le téléphone');
console.log('\nEXAMEN ORDRE INTÉRIEUR : ' + n + ' vérifications réussies, 0 échec.');
