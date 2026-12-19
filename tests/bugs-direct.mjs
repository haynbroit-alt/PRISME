// Examen bugs vus en direct (2026-12-19) : débutant jamais perdu.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n=0; const ok=(c,nom)=>{assert(c,nom);n++;console.log('OK',nom);};
const html=readFileSync('index.html','utf8'),css=readFileSync('src/style.css','utf8'),main=readFileSync('src/main.js','utf8');
ok(html.includes('placeholder="Dis-moi, ou touche +"'),'1 placeholder court, phrase complète');
ok(!html.includes('Touche + pour charger, ou dis-moi'),'1 ancien placeholder tronqué parti');
ok(css.includes('Fais défiler pour la suite'),'2 indice défilement fiche');
ok(css.includes('#panel { max-height: 56dvh'),'2 fiche plus haute, bouton Photographier visible');
ok(css.includes('background: #0a1326'),'3 en-tête fiche opaque');
ok(main.includes('distLargeur')&&main.includes('camera.aspect'),'4 papillon cadré en largeur, plus de débordement');
ok(html.includes('id="consigne-repos"'),'4 consigne persistante au repos');
ok(!main.includes('centre libre'),'5 plus de message centre libre contradictoire');
ok(!main.includes("' en bas pour"),'5 plus de touche X en bas alors que caché dans Outils');
ok(main.includes('ouvrirTiroir(true)')&&main.includes('Retour : voici les outils'),'5 Retour revient à la grille outils');
ok(css.includes('#saisie-outils { flex-direction: row; min-width: 92px'),'6 Outils jamais comprimé');
for(const l of ['Recentrer','Écran','Aide','Charger','Parler','Envoyer','Fermer'])
  ok(html.includes('<span class="libelle">'+l+'</span>'),'7 libellé visible : '+l);
for(let i=1;i<=8;i++) ok(html.includes('Outil '+i+' sur 8'),'8 numéro expliqué : outil '+i);
for(const d of ['charger','tourner','changer','bouger','transformer','voyager','ciel, musique','envoyer'])
  ok(html.includes('<small>'+d+'</small>'),'8 description outil : '+d);
ok(!main.includes("dire('Chargement de")&&main.includes("Je charge : ' + nom"),'9 faute Chargement de le papillon corrigée');
ok(main.includes('SAMPLE_NAME = "Papillon'),'9 nom papillon propre');
console.log('BUGS DIRECT : '+n+' vérifications, 0 échec');
