// Examen chirurgical PRISME — chaque défaut réel trouvé est verrouillé ici.
// Si une correction disparaît, ce test échoue avant livraison.
import { readFileSync } from 'node:fs';
import assert from 'node:assert';

let n = 0;
const ok = (cond, nom) => { assert(cond, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8');
const css = readFileSync('src/style.css', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const video = readFileSync('src/video.js', 'utf8');
const matiere = readFileSync('src/matiere4d.js', 'utf8');
const sw = readFileSync('public/sw.js', 'utf8');
const tout = main + video + matiere + html;

// Structure : aucun identifiant en double, 8 modules, 8 boutons de navigation
const ids = [...html.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]);
ok(new Set(ids).size === ids.length, ids.length + ' identifiants, aucun doublon');
ok((html.match(/data-s="/g) || []).length === 8, '8 modules');
ok((html.match(/data-m="/g) || []).length === 8, '8 boutons de navigation');
const boutonsId = [...html.matchAll(/<button id="([\w-]+)"/g)].map((m) => m[1]);
ok(boutonsId.every((id) => tout.includes(id)), boutonsId.length + ' boutons branchés');
// Un seul panneau visible au départ
const sections = [...html.matchAll(/<section data-s="(\w+)"( hidden)?>/g)];
ok(sections.filter((s) => !s[2]).length === 1, 'un seul module visible au départ');

// Gardien : ne recouvre plus le panneau du bas, caché en présentation
ok(css.includes('#gardien { display: flex; flex-direction: row'), 'gardien dans la barre du haut, rien au milieu');
ok(css.includes('body.presentation #gardien'), 'présentation vraiment sans boutons');
ok(css.includes('body.plein-cadre #modes'), 'plein cadre vraiment plein cadre');
ok(css.includes('flex: 1 1 100%'), 'message du haut pleine largeur, texte entier');

// Appuyer dans le vide ne perd jamais l'image
ok(main.includes('controls.enablePan = false'), 'déplacement dans le vide coupé');
ok(main.includes('loinMaison > Math.max(30'), 'filet anti-perte relatif, scène jamais gelée');
ok(main.includes('controls.minDistance = Math.min(0.7'), 'zoom mini proportionnel à la scène');
ok(main.includes('ignorerToucherJusqua'), 'toucher de sortie de présentation sans empreinte parasite');
ok(main.includes('voyageAngle = Math.atan2'), 'voyage sans saut de caméra');
ok(main.includes('!splat.visible'), 'retourner seulement le lieu visible');

// Empreintes et voix : même horloge, âge toujours positif
ok(main.includes('((maintenant - e.naissance) % DUREE_TEMPS + DUREE_TEMPS) % DUREE_TEMPS'),
  'empreintes : âge positif, anneau jamais inversé');
ok(main.includes('function jouerVoixAncrees() {\n  const t = performance.now() / 1000;'),
  'voix ancrées : même horloge que les empreintes');
ok(main.includes('ageReel'), 'créations : naissance réelle, pas de rétrécissement en boucle');

// Chaque bouton fait ce qu'il dit
ok(main.includes('creations.scale.setScalar(facteurTaille'), 'curseur taille : photo et créations suivent');
ok(main.includes("if (coupeActive) $('#coupe-tout').click()"), 'tout remettre enlève aussi la coupe');
ok(main.includes('window.__prismeCoupeActive'), 'clipping appliqué aux créations nouvelles');
ok(!main.includes("moduleActuel !== 'video'") && main.includes('__prismeVideoReste'), 'ordre intérieur : quitter Vidéo garde la vidéo en fond');
ok(main.includes("$('#aide').hidden = true; document.body.classList.remove('aide-ouverte');"),
  'toucher un module ferme la feuille d\u2019accueil');
ok(main.includes('URLSearchParams'), 'partage vers PRISME lu et ouvert');
ok(main.includes('memoirePrete = true; // seulement après restauration'),
  'mémoire : rien écrasé pendant la restauration');
ok(main.includes("'(^|[^a-z])'"), 'parler : limites de mots, bonjour ne change plus le ciel');
ok(main.includes('musiqueChargee = { element, ctx: null, analyseur: null }'),
  'musique toujours arrêtable, même sans analyseur');
ok(main.includes('rec.onerror'), 'filmage en échec : bouton libéré, erreur dite');
ok(main.includes("Ton lieu 3D est déjà un fichier 3D"), 'export honnête quand le lieu est seul');
ok(main.includes('scene.updateMatrixWorld(true)'), 'export : positions à jour');

// Hors ligne : version neuve à chaque livraison chirurgicale
ok(/prisme-v\d+/.test(sw), 'hors ligne : cache versionné ' + (sw.match(/prisme-v\d+/) || [])[0]);

ok(html.includes('class="panneau-ferme" data-module="capturer"') && html.includes('id="aide" hidden'), 'premier écran centre vide même avant le JS : aucun panneau, aucune feuille');
ok(html.includes('aide-ok') && !html.includes('aide-charger'), 'aide explication seule, aucun doublon d action');
ok(css.includes('bottom: calc(84px'), 'chargement et erreur au-dessus de la barre unique du bas');
ok(css.includes('height: 48px'), 'curseurs tactiles 48 px');
ok(sw.includes("k.startsWith('prisme-')"), 'hors ligne : seuls les caches PRISME sont effacés');
ok(sw.includes("cache: 'no-store'"), 'liste hors ligne toujours fraîche');
ok(sw.includes("url.pathname.includes('/assets/')"), 'cache éternel seulement pour les fichiers numérotés');
ok(video.includes('clipDebut = clipFin = null; majClip();'), 'nouvelle vidéo : clip remis à zéro');
ok(video.indexOf('boucleSegment = { debut: 418') > video.indexOf('__prismeChargerVideo(EXEMPLE'),
  'spectacle : segment d\'action gardé après chargement');
ok(video.includes('rec.onerror'), 'export vidéo en échec : bouton libéré');
ok(matiere.includes("if (!couches.length)"), 'matière : photo et film seulement si matière présente');
ok(css.includes('body.mode-video #gardien'), 'vidéo : gardien 3D caché, message visible');
ok(main.includes('__prismeMatiereEnPauseDouce'), 'ordre intérieur : quitter Temps garde la matière, pause douce un seul son');
ok(!main.includes('__prismeCacherVideo'), 'ordre intérieur : changer de module ne cache plus la vidéo');
ok(main.includes('__prismeRemontrerVideo'), 'revenir Vidéo remontre la toile');
ok(video.includes('dessinerUneFois'), 'pause vidéo : effet et texte redessinés');
ok(video.includes('repliEssayePour'), 'lien protégé : repli lecture simple essayé');
ok(video.includes('AbortError'), 'partage annulé ne télécharge pas');
ok(matiere.includes('viderCouches') && matiere.includes('matiereActive'),
  'matière : couches libérées, jamais ressuscitée');
ok(main.includes("credentials: 'omit'") && main.includes('AbortController'),
  'lien utilisateur : sans identifiants, temps et taille limites (ECC securite)');
console.log('\nEXAMEN CHIRURGICAL : ' + n + ' vérifications réussies, 0 échec.');
