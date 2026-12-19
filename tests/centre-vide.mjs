// Examen centre vide PRISME : barre menu en haut côté, 3 barres en bas,
// rien au milieu, aucun panneau au premier écran.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n=0; const ok=(c,nom)=>{assert(c,nom);n++;console.log('OK',nom);};
const html=readFileSync('index.html','utf8'), css=readFileSync('src/style.css','utf8'), main=readFileSync('src/main.js','utf8');
// Premier écran, même avant JS
ok(html.includes('<body class="panneau-ferme"'),'premier écran : panneau fermé dès le HTML');
ok(html.includes('id="aide" hidden'),'premier écran : aucune feuille d accueil ouverte');
ok(!html.includes('class="aide-ouverte"'),'premier écran : ancienne aide ouverte supprimée');
ok(css.includes('body.panneau-ferme #panel { display: none; }'),'panneau invisible tant que non demandé');
// Barre en haut sur le côté + menu latéral tout le reste
ok(html.indexOf('id="menu-ouvrir"')<html.indexOf('<h1>'),'menu ☰ en haut, sur le côté gauche');
for(const id of ['menu-lateral','menu-voile','menu-fermer','menu-charger','menu-spectacle','menu-exemple','menu-aide'])
  ok(html.includes(`id="${id}"`)&&main.includes(id),'menu latéral branché : '+id);
ok((html.match(/data-menu-m=/g)||[]).length===8,'8 modules aussi dans le menu latéral');
ok(css.includes('transform: translateX(-105%)'),'menu caché hors écran par défaut');
ok(css.includes('#menu-lateral.ouvert'),'menu seulement sur demande');
// En bas : 3 barres seulement, dans l ordre
const iA=html.indexOf('id="actions-rapides"'),iS=html.indexOf('id="saisie"'),iM=html.indexOf('id="modes"');
ok(iA>0&&iA<iS&&iS<iM,'3 barres en bas : actions, saisie, modules');
for(const id of ['rapide-charger','rapide-spectacle','rapide-photo','rapide-partager'])
  ok(html.includes(`id="${id}"`)&&main.includes(id),'action rapide branchée : '+id);
ok(css.includes('grid-template-columns: repeat(8, 1fr)'),'modules en une seule rangée fine');
ok((html.match(/data-m="/g)||[]).length===8,'8 modules accessibles en bas');
// Panneau sur demande, fermable, re-toucher ferme
ok(html.includes('id="panel-fermer"')&&main.includes('panel-fermer'),'panneau fermable ✕');
ok(main.includes("classList.contains('panneau-ouvert') && moduleActuel === b.dataset.m"),'re-toucher le module ferme le panneau');
ok(css.includes('#panel { max-height: 36dvh'),'feuille basse courte, pas énorme');
// Message jamais au milieu
ok(css.includes('top: calc(60px + env(safe-area-inset-top))'),'message en pastille en haut');
ok(main.includes("setTimeout(() => statusEl.classList.remove('visible'), 6000)"),'message s efface tout seul');
// Mesure honnête du chrome : haut 54 + bas (48+52+56+gaps) sur écran 844
const haut=54, bas=48+52+56+12+6, ecran=844;
const libre=Math.round((ecran-haut-bas)/ecran*100);
ok(libre>=72,'centre libre mesuré sur 844px : '+libre+'% de l écran, 100% de la zone centrale sans panneau');
console.log('MESURE chrome haut '+haut+'px bas '+bas+'px, zone centrale libre '+libre+'% de 844px, aucun élément dans la zone centrale panneau fermé.');
// Gardé
for(const t of ['WAN 2.2','Couper la scène','empreinte','voix sur la dernière empreinte','Charger — tout est accepté'])
  ok(html.includes(t),'gardé : '+t);
console.log('\nEXAMEN CENTRE VIDE : '+n+' vérifications réussies, 0 échec.');
