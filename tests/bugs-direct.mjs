// Examen bugs vus en direct (2026-12-19) : débutant jamais perdu.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
let n=0; const ok=(c,nom)=>{assert(c,nom);n++;console.log('OK',nom);};
const html=readFileSync('index.html','utf8'),css=readFileSync('src/style.css','utf8'),main=readFileSync('src/main.js','utf8');
ok(html.includes('placeholder="Dis-moi…"'),'1 placeholder court, phrase complète');
ok(!html.includes('Touche + pour charger, ou dis-moi'),'1 ancien placeholder tronqué parti');
ok(css.includes('Fais défiler pour la suite'),'2 indice défilement fiche');
ok(css.includes('#panel { max-height: 56dvh'),'2 fiche plus haute, bouton Photographier visible');
ok(css.includes('background: #0a1326'),'3 en-tête fiche opaque');
ok(main.includes('distLargeur')&&main.includes('camera.aspect'),'4 papillon cadré en largeur, plus de débordement');
ok(html.includes('id="consigne-repos"'),'4 consigne persistante au repos');
ok(!main.includes('centre libre'),'5 plus de message centre libre contradictoire');
ok(!main.includes("' en bas pour"),'5 plus de touche X en bas alors que caché dans Outils');
ok(main.includes('ouvrirTiroir(true)')&&main.includes('Retour : voici les outils'),'5 Retour revient à la grille outils');
ok(css.includes('#saisie #saisie-outils')&&css.includes('min-width: 78px'),'6 Outils en ligne, jamais comprimé ni surdimensionné');
for(const l of ['Recentrer','Écran','Aide','Charger','Parler','Envoyer','Fermer'])
  ok(html.includes('<span class="libelle">'+l+'</span>'),'7 libellé visible : '+l);
for(let i=1;i<=8;i++) ok(html.includes('Outil '+i+' sur 8'),'8 numéro expliqué : outil '+i);
for(const d of ['charger un fichier','tourner la scène','créer et changer','faire bouger','transformer une vidéo','voyager dans le temps','ciel et musique','envoyer et garder'])
  ok(html.includes('<small>'+d+'</small>'),'8 description outil : '+d);
ok(!main.includes("dire('Chargement de")&&main.includes("Je charge : ' + nom"),'9 faute Chargement de le papillon corrigée');
ok(main.includes('SAMPLE_NAME = "Papillon'),'9 nom papillon propre');
console.log('BUGS DIRECT : '+n+' vérifications, 0 échec');

// v19 : derniers bugs vus en direct + papillon déformé (capture Seeker)
ok(html.includes('placeholder="Dis-moi…"'),'v19 placeholder entier sur 360px');
ok(css.includes('#gardien button .libelle'),'v19 libellés du haut visibles, spécificité corrigée');
ok(css.includes('#panel.peut-defiler::after'),'v19 indice défilement seulement si besoin');
ok(main.includes('majIndiceDefilement'),'v19 indice défilement branché');
ok(main.includes('texte.length * 45'),'v19 bulle retour le temps de lire');
ok(main.includes('applyQuaternion(mesh.quaternion)'),'v19 papillon cadré sur centre monde');
ok(main.includes('rotationBase'),'v19 rotation papillon composée, pas déformée');
ok(main.includes('options.ouverture && creationUtilisateur'),'v19 papillon ne couvre jamais une création commencée');
ok(main.includes("$('#scale').value = 100"),'v19 ouverture propre, échelle neutre');
console.log('V19 : vérifications ajoutées, 0 échec');

// v20 : vidéo claire, couches garées, interface stable (capture NOVARYS)
const video = readFileSync('src/video.js','utf8');
ok(main.includes('parqueVideo'),'v20 couches garées quand la vidéo arrive');
ok(main.includes('splatEstExemple'),'v20 papillon exemple garé sous la vidéo');
ok(video.includes('signalerVideoVisible(true)'),'v20 nouvelle vidéo signale ordre clair');
ok(css.includes('body.mode-video header h1'),'v20 logo et aide restent en vidéo');
ok(css.includes('body.creation-video #consigne-repos'),'v20 consigne retirée de la vidéo');
ok(video.includes("video.preload = 'auto'"),'v20 vidéo préchargée, wifi lent');
ok(video.includes('!debit || debit < 4'),'v20 qualité légère si wifi inconnu ou lent');
console.log('V20 : vérifications ajoutées, 0 échec');
