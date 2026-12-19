// Examen interface conversation PRISME : rien au milieu, tout en bas.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n=0; const ok=(c,nom)=>{assert(c,nom);n++;console.log('OK',nom);};
const html=readFileSync('index.html','utf8'), css=readFileSync('src/style.css','utf8'), main=readFileSync('src/main.js','utf8');
ok(!html.includes('accueil-hero'),'rien au milieu : aucun héros central');
ok(!html.includes('Touche<br>la matière'),'rien au milieu : aucun grand texte central');
ok(html.indexOf('id="gardien"')<html.indexOf('</header>'),'gardien dans la barre du haut');
ok(html.indexOf('id="saisie"')>html.indexOf('id="panel"'),'saisie en bas, après le panneau');
ok(html.indexOf('id="tiroir-outils"')<html.indexOf('id="saisie"') && !html.includes('id="modes"'),'une seule barre, tiroir Outils au-dessus');
for(const id of ['saisie-plus','saisie-texte','saisie-voix','saisie-envoyer'])
  ok(html.includes(`id="${id}"`)&&main.includes(id),'saisie branchée : '+id);
ok(main.includes('comprendre(v)'),'saisie envoyée au même moteur de demandes');
ok(css.includes('flex-wrap: nowrap'),'barre du haut sur une seule ligne');
ok(css.includes('text-overflow: ellipsis'),'message du haut en une ligne propre');
ok(css.includes('#panel {\n  max-height: 48dvh'),'fiche sur demande, bouton principal jamais coupé');
ok(css.includes('bottom: calc(84px'),'feuilles basses au-dessus de la barre unique');
ok((html.match(/data-m="/g)||[]).length===8,'8 modules toujours visibles en bas');
ok(html.includes('WAN 2.2')&&html.includes('Couper la scène'),'WAN et clipping toujours là');
console.log('\nEXAMEN INTERFACE : '+n+' vérifications réussies, 0 échec.');
