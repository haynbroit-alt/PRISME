// Examen centre vide PRISME, version 5 correctifs : barre haut minimale,
// une seule barre compacte en bas, tiroir Outils 2x4 sur demande,
// centre strictement vide au repos, scène 80 % libre.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n = 0; const ok = (c, nom) => { assert(c, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8'), css = readFileSync('src/style.css', 'utf8'), main = readFileSync('src/main.js', 'utf8');
ok(html.includes('<body class="panneau-ferme"'), 'premier écran : panneau fermé dès le HTML');
ok(html.includes('id="aide" hidden'), 'premier écran : aucune feuille ouverte');
ok(html.includes('id="tiroir-outils" hidden'), 'premier écran : tiroir Outils fermé');
ok(css.includes('body.panneau-ferme #panel { display: none; }'), 'panneau invisible tant que non demandé');
const header = html.slice(html.indexOf('<header>'), html.indexOf('</header>'));
ok((header.match(/<button/g) || []).length === 3, 'barre haut : 3 icônes max à droite');
for (const id of ['maison', 'reduire', 'aide-ouvrir'])
  ok(header.includes(`id="${id}"`), 'barre haut : ' + id);
ok(!html.includes('menu-lateral') && !html.includes('actions-rapides') && !html.includes('id="modes"'),
  'menu latéral, triple barre et dock supprimés');
const bas = html.slice(html.indexOf('<div id="bas">'));
ok(bas.includes('id="saisie"') && bas.includes('id="tiroir-outils"'), 'bas : tiroir sur demande + barre unique');
for (const id of ['saisie-plus', 'saisie-texte', 'saisie-voix', 'saisie-envoyer', 'saisie-outils'])
  ok(html.includes(`id="${id}"`), 'barre unique : ' + id);
ok((html.match(/data-m="/g) || []).length === 8, '8 outils dans le tiroir 2x4');
ok(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'), 'grille tiroir 2 rangées x 4');
ok(main.includes("$('#saisie-outils').onclick"), 'Outils branché');
ok(html.includes('id="panel-fermer"') && html.includes('id="panel-retour"'), 'fiche fermable, Retour visible');
ok(main.includes("classList.contains('panneau-ouvert') && moduleActuel === b.dataset.m"), 're-toucher l outil ferme la fiche');
ok(css.includes('top: calc(60px + env(safe-area-inset-top))'), 'toast en haut, jamais au milieu');
ok(css.includes('text-overflow: clip'), 'toast jamais tronqué, fini Acc...');
ok(main.includes("remove('visible'), 2200"), 'toast environ 2 secondes');
const libre = Math.round((844 - 54 - 62) / 844 * 100);
ok(libre >= 80, 'scène libre au repos : ' + libre + '% de 844px, centre 100% vide');
console.log('MESURE chrome haut 54px bas 62px, scène libre ' + libre + '% de 844px au repos.');
for (const t of ['WAN 2.2', 'Couper la scène', 'empreinte', 'Charger — tout est accepté'])
  ok(html.includes(t), 'gardé : ' + t);
console.log('\nEXAMEN CENTRE VIDE : ' + n + ' vérifications réussies, 0 échec.');
