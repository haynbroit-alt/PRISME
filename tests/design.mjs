// Examen design PRISME — la structure bluffante est verrouillée ici.
// Distillé : Apple (matières, profondeur), Material 3 (mouvement),
// Procreate (gestes, toile d'abord), éditeurs vidéo mobiles (zone pouce).
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

let n = 0;
const ok = (cond, nom) => { assert(cond, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('src/style.css', 'utf8');
const main = readFileSync('src/main.js', 'utf8');

// Signature : la lumière du prisme, jamais un fond plat
ok(html.includes('id="lumiere"'), 'signature lumière du prisme présente');
ok(css.includes('@keyframes derive-lumiere'), 'lumière vivante, dérive lente');
ok(css.includes('mix-blend-mode: screen'), 'lumière mélangée à la scène');
ok(css.includes('prefers-reduced-motion'), 'mouvement coupé si le téléphone le demande');

// Premier écran : héros lisible en une seconde
ok(html.includes('class="surtitre"'), 'premier écran : surtitre');
ok((html.match(/class="preuve"/g) || []).length === 3, 'premier écran : 3 preuves courtes');
ok(css.includes('font-size: clamp(24px'), 'premier écran : titre compact, rien au milieu');

// Chaque module a sa couleur, son numéro, son entrée
for (const m of ['capturer','explorer','sculpter','animer','video','temps','ambiance','partager'])
  ok(css.includes(`body[data-module="${m}"]`), 'couleur du module : ' + m);
ok((html.match(/class="numero"/g) || []).length === 8, '8 modules numérotés');
ok(main.includes('document.body.dataset.module'), 'couleur suit le module ouvert');
ok(css.includes('@keyframes entree-module'), 'entrée du module en fondu montant');

// Feuille du bas : poignée, deux hauteurs, geste du pouce
ok(html.includes('id="panel-poignee"'), 'poignée du panneau présente');
ok(main.includes('panel-poignee'), 'poignée branchée');
ok(css.includes('#panel.grand'), 'panneau agrandissable, modules toujours visibles');
ok(main.includes('navigator.vibrate'), 'retour tactile léger, jamais forcé');

// Matières et profondeur : verre, reflets, ombres portées
ok(css.includes('backdrop-filter: blur(22px) saturate(1.6)'), 'verre dépoli saturé');
ok(css.includes('inset 0 1px 0 rgba(255,255,255'), 'reflet haut sur les cartes');
ok(css.includes('--spectre:'), 'spectre du prisme en variable unique');

// Boutons vivants : appui, sélection, action principale
ok(css.includes('button:active { transform: scale(.97)'), 'appui qui répond au doigt');
ok(css.includes('@keyframes balayage-or'), 'action principale : balayage de lumière');
ok(css.includes('::-webkit-slider-thumb'), 'curseurs dessinés, gros pouce');
ok(css.includes('#modes button[aria-pressed="true"] .ico'), 'module actif : icône qui grandit');

// Rien de cassé : les 8 modules, une action principale par module
ok((html.match(/data-s="/g) || []).length === 8, '8 modules toujours là');
ok((html.match(/data-m="/g) || []).length === 8, '8 boutons de navigation toujours là');
const sections = html.split('<section data-s=').slice(1);
ok(sections.every((s) => (s.split('</section>')[0].match(/class="gros"/g) || []).length <= 1),
  'une action principale par module au maximum');

// Premier écran corrigé après contrôle visuel indépendant
ok(html.includes('id="aide-fermer"'), 'feuille accueil : bouton fermer visible');
ok(main.includes("$('#aide-fermer').onclick"), 'bouton fermer branché');
ok(!html.includes('accueil-hero'), 'rien au milieu : aucun héros au centre');
ok(html.includes('id="saisie"'), 'saisie conversation en bas');
ok(html.includes('Dis à PRISME'), 'saisie : dis à PRISME');
ok(!css.includes('body.aide-ouverte #gardien'), 'gardien Ma scène visible au premier écran');
ok(html.includes('data-m="capturer" aria-pressed="false"'), 'Capturer pas surligné tant que son panneau est fermé');
ok(main.includes('synchroniserNavigation'), 'navigation synchronisée à la fermeture de l\'accueil');

console.log('\nEXAMEN DESIGN : ' + n + ' vérifications réussies, 0 échec.');
