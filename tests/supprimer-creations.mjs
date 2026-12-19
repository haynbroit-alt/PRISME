// Supprimer une création, évident pour un débutant (question de Lhassan :
// « si on rajoute les anneaux, comment les supprimer ? »).
import { readFileSync } from 'node:fs';
import assert from 'node:assert';
const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const css = readFileSync('src/style.css', 'utf8');
const sw = readFileSync('public/sw.js', 'utf8');
const matiere = readFileSync('src/matiere4d.js', 'utf8');
let n = 0; const ok = (c, m) => { assert(c, m); n++; console.log('OK', m); };

// Barre visible en bas, pas cachée dans Outils > Sculpter
ok(html.includes('id="barre-creations" hidden'), 'barre suppression présente, cachée sans création');
ok(html.includes('id="creations-annuler"') && html.includes('↩ Annuler'), 'Annuler visible dans la barre');
ok(html.includes('id="creations-supprimer"'), 'bouton Supprimer visible dans la barre');
ok(html.indexOf('id="barre-creations"') > html.indexOf('id="tiroir-outils"') &&
   html.indexOf('id="barre-creations"') < html.indexOf('id="saisie"'),
   'barre en bas, juste au-dessus de la saisie, centre libre');
ok(css.includes('#barre-creations #creations-supprimer') &&
   css.includes('background: var(--or)'), 'Supprimer doré, impossible à rater');
ok(css.includes('body.panneau-ouvert #barre-creations'), 'panneau ouvert : pas d\u2019empilement');
ok(css.includes('@media (max-width: 430px)'), 'petit écran : barre compacte');

// Poser une création la sélectionne et montre Supprimer avec son nom
ok(main.includes("selectionnerCreation({ type: 'objet', objet }, false)"),
   'création posée = sélectionnée, barre montrée');
for (const nom of ['anneau', 'etoiles', 'sphere', 'mot'])
  ok(main.includes("nomCreation = '" + nom + "'"), 'création étiquetée : ' + nom);
for (const nom of ['porte', 'repere', 'dessin', 'photo'])
  ok(main.includes("poserCreation('" + nom + "'"), 'création étiquetée : ' + nom);
ok(main.includes("nomCreation = 'video'") && matiere.includes("nomCreation = 'matiere'"),
   'vidéo et matière étiquetées');
for (const libelle of ["l'anneau", 'les étoiles', 'la boule', 'la porte',
  'le repère', 'le mot', "l'empreinte de lumière"])
  ok(main.includes(libelle), 'libellé suppression : ' + libelle);
ok(main.includes("'Supprimer ' + libelle"), 'bouton dit quoi il supprime');

// Toucher une création la sélectionne, toucher le vide pose une empreinte
ok(main.includes('chercherCreationTouchee(e.clientX, e.clientY)'),
   'toucher une création la cherche');
ok(main.includes('proche.dist <= 120'), 'large tolérance pour le doigt, anneau fin visable');
ok(main.includes('selectionnerCreation(touchee.type'), 'création touchée sélectionnée');
ok(main.includes("selectionnerCreation({ type: 'empreinte', empreinte }, false)"),
   'empreinte posée sélectionnée, supprimable tout de suite');

// Suppression réelle, pas seulement cachée
ok(main.includes('creations.remove(objet)') && main.includes('liberer(objet)'),
   'objet retiré de la scène et libéré');
ok(main.includes('groupeEmpreintes.remove(empreinte.anneau)'),
   'empreinte retirée de la scène');
ok(main.includes('retirerNomCreation(nom)'), 'mémoire des créations cohérente après suppression');
ok(main.includes("$('#annuler').onclick = () => annulerDerniereCreation();"),
   'Annuler du panneau et de la barre : même logique');
ok(main.includes("$('#creations-supprimer').onclick = () => supprimerSelectionOuDerniere();"),
   'Supprimer branché');
ok(main.includes("$('#creations-annuler').onclick = () => annulerDerniereCreation();"),
   'Annuler de la barre branché');

// « Supprime l'anneau » parlé ou écrit ne rajoute pas un anneau
ok(main.includes('veutSupprimer') && main.includes('supprimerCreationsDuType'),
   'commande supprimer comprise');
ok(main.indexOf('veutSupprimer') < main.indexOf("si(['anneau'], faireAnneau"),
   'suppression lue avant les règles d\u2019ajout');
ok(main.includes("if (!veutSupprimer) si(['anneau'], faireAnneau"),
   '« supprime l\u2019anneau » ne rajoute pas d\u2019anneau');
ok(main.includes("['anneaux', 'anneau', true]"), '« supprime les anneaux » : tous les anneaux');

// Aide débutant : le geste est écrit là où on pose et dans l'aide
ok(html.includes('touche la création dans la scène, puis <strong>Supprimer</strong>'),
   'geste écrit dans Sculpter');
ok(html.includes('touche-la dans la scène, puis <strong>Supprimer</strong> en bas'),
   'geste écrit dans l\u2019aide');
ok(sw.includes('prisme-v22-supprimer-anneaux'), 'cache hors ligne v22');
console.log('SUPPRIMER CREATIONS : ' + n + ' vérifications, 0 échec');
