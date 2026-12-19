// PRISME — ton lieu devient 3D.
// Moteur : Spark (MIT, World Labs) + Three.js (MIT). Vrai fichier Gaussian
// Splatting, rien de simulé présenté comme réel. Le fichier de l'utilisateur
// reste sur son téléphone : il n'est jamais envoyé.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
// Le moteur de lieu 3D et les lecteurs d'objets ne se chargent qu'au
// premier besoin : démarrage léger même avec un wifi lent.
import './video.js';
import './wan.js';
import './matiere4d.js';
import { exportGaussianSplattingGlb, validerGlb } from './export/glbGaussianExporter.js';
import { garderLocal } from './stockage-local.js';

const $ = (s) => document.querySelector(s);
const statusEl = $('#status');
// Change le libellé sans effacer l'icône SVG du bouton.
function texteBouton(b, texte) {
  if (!b) return;
  const noeuds = [...b.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim());
  if (noeuds.length) noeuds[noeuds.length - 1].textContent = ' ' + texte;
  else b.append(' ' + texte);
}
const SAMPLE_URL = 'https://sparkjs.dev/assets/splats/butterfly.spz';
const SAMPLE_NAME = "Papillon d'exemple";
const EXTENSIONS = ['.spz', '.ply', '.splat', '.ksplat', '.sog', '.asog'];
const TAILLE_MAX = 400 * 1024 * 1024; // 400 Mo : au-delà, le téléphone souffre.

let direTimer = null;
function dire(texte) {
  statusEl.textContent = texte;
  statusEl.classList.toggle('visible', !!texte);
  clearTimeout(direTimer);
  if (texte) direTimer = setTimeout(() => statusEl.classList.remove('visible'), Math.min(12000, 3500 + texte.length * 45)); // le temps de lire
  statusEl.classList.remove('dire-pop');
  void statusEl.offsetWidth; // relance le petit pouls du message
  statusEl.classList.add('dire-pop');
}
function toucherLeger() { try { navigator.vibrate?.(8); } catch (_) {} }

// ---------- Erreurs claires ----------
let derniereAction = null;
function montrerErreur(message, reessayer) {
  $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
  $('#chargement').hidden = true;
  $('#erreur-texte').textContent = message;
  derniereAction = reessayer || null;
  $('#erreur-reessayer').hidden = !reessayer;
  $('#erreur').hidden = false;
}
$('#erreur-fermer').onclick = () => { $('#erreur').hidden = true; };
$('#erreur-reessayer').onclick = () => {
  $('#erreur').hidden = true;
  if (derniereAction) derniereAction();
};

// ---------- ORDRE INTÉRIEUR : une seule création, jamais perdue ----------
// Bug Lhassan (2026-12-19) : vidéo chargée, bouton pour rajouter quelque
// chose, la vidéo disparaissait et une autre page s'ouvrait. Règles neuves :
// 1) charger = AJOUTER à l'atelier, jamais changer de page ;
// 2) changer d'outil ne cache rien, la création reste le fond ;
// 3) on sait toujours où on est, et Retour retrouve tout exactement.
const NOMS_MODULES = { capturer: 'Capturer', explorer: 'Explorer', sculpter: 'Sculpter',
  animer: 'Animer', video: 'Vidéo', temps: 'Temps', ambiance: 'Ambiance', partager: 'Partager' };
let creationEnCours = { type: 'scène', nom: 'Ta scène', module: 'explorer' };
let creationUtilisateur = false; // le papillon d'ouverture ne couvre jamais une création commencée
const pileRetour = [];
let navigationSansHistorique = false;
function majOuJeSuis() {
  const el = document.querySelector('#ou-je-suis');
  if (!el) return;
  const ici = NOMS_MODULES[document.body.dataset.module] || 'Ta scène';
  // Jamais innerHTML avec un nom de fichier/lien : injection possible.
  el.textContent = '';
  el.append('Tu es ici : ');
  const fort = document.createElement('strong'); fort.textContent = ici;
  el.append(fort, ' · ' + creationEnCours.nom + ' reste là, rien n\'est perdu.');
}
function noterCreation(type, nom, moduleMaison, ouverture = false) {
  if (!ouverture) creationUtilisateur = true;
  creationEnCours = { type, nom, module: moduleMaison };
  document.body.dataset.creation = type;
  majOuJeSuis();
}
function ajouterSansChangerDePage(type, nom, moduleMaison, message, ouverture = false) {
  noterCreation(type, nom, moduleMaison, ouverture);
  fermerPanneau();
  dire(message + ' Pour ses réglages : touche Outils, puis ' +
    (NOMS_MODULES[moduleMaison] || moduleMaison) + '.');
}
function ouvrirModule(nom) {
  navigationSansHistorique = true;
  document.querySelector('#tiroir-outils button[data-m="' + nom + '"]')?.click();
  navigationSansHistorique = false;
}
addEventListener('prisme-retour-creation', () => {
  fermerPanneau();
  dire('Panneau fermé. ' + creationEnCours.nom +
    ' est toujours là. Pour continuer : touche Outils, puis ' +
    (NOMS_MODULES[creationEnCours.module] || 'un outil') + '.');
});
function synchroniserNavigation() {
  const actif = document.body.dataset.module || 'capturer';
  const ouvert = document.body.classList.contains('panneau-ouvert');
  document.querySelectorAll('#tiroir-outils button[data-m]').forEach((x) =>
    x.setAttribute('aria-pressed', String(ouvert && x.dataset.m === actif)));
}
$('#aide-ouvrir').onclick = () => { $('#erreur').hidden = true; $('#chargement').hidden = true; ouvrirTiroir(false); $('#aide').hidden = false; document.body.classList.add('aide-ouverte'); synchroniserNavigation(); };
$('#aide-ok').onclick = () => $('#aide-fermer').click();
$('#aide-fermer').onclick = () => {
  $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
  synchroniserNavigation(); toucherLeger();
  dire('La scène est à toi. Touche + pour charger, ou Outils pour créer.');
};
// Le bouton « Charger » unique est branché plus bas : il accepte tout.
// ---------- Menu latéral + panneau sur demande seulement ----------
function fermerPanneau() {
  document.body.classList.remove('panneau-ouvert');
  document.body.classList.add('panneau-ferme');
  $('#panel').classList.remove('grand');
  synchroniserNavigation();
}
function ouvrirTiroir(oui) {
  if (oui) fermerPanneau(); // jamais panneau + tiroir empilés hors écran
  $('#tiroir-outils').hidden = !oui;
  $('#saisie-outils').setAttribute('aria-expanded', String(oui));
  document.body.classList.toggle('tiroir-ouvert', oui);
  toucherLeger();
}
$('#panel-fermer').onclick = () => {
  fermerPanneau();
  dire('Panneau fermé. ' + creationEnCours.nom + ' est toujours là. Touche Outils pour continuer.');
};
$('#panel-retour').onclick = () => {
  const avant = pileRetour.pop();
  if (avant) {
    ouvrirModule(avant.module);
    dire('Retour : tu es revenu dans ' + (NOMS_MODULES[avant.module] || avant.module) +
      '. ' + creationEnCours.nom + ' est exactement comme tu l\'avais laissée.');
  } else {
    fermerPanneau();
    ouvrirTiroir(true);
    dire('Retour : voici les outils. ' + creationEnCours.nom +
      ' est toujours là, choisis ce que tu veux faire.');
  }
};
function majIndiceDefilement() {
  const panneau = $('#panel');
  if (!panneau) return;
  const reste = panneau.scrollHeight - panneau.clientHeight - panneau.scrollTop;
  panneau.classList.toggle('peut-defiler',
    document.body.classList.contains('panneau-ouvert') && reste > 24);
}
$('#panel').addEventListener('scroll', majIndiceDefilement, { passive: true });
addEventListener('resize', majIndiceDefilement);
$('#saisie-outils').onclick = () => ouvrirTiroir($('#tiroir-outils').hidden);
$('#tiroir-fermer').onclick = () => ouvrirTiroir(false);
$('#animer-voyage').onclick = () => $('#tour').click();
$('#animer-spectacle').onclick = () => spectacle();
// Local d'abord : garder l'application sur le téléphone, mode avion après la 1re ouverture.
navigator.storage?.persist?.().catch(()=>{});
addEventListener('offline',()=>dire('Sans Internet : PRISME continue sur ton téléphone.'));

// ---------- Moteur 3D ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, stencil: false, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
} catch (e) {
  montrerErreur("Ton téléphone n'a pas pu démarrer la 3D. Essaie de fermer les autres applications, puis recharge la page.");
  throw e;
}
// Netteté d'abord : on rend près de la vraie finesse de l'écran.
// L'ancien plafond (1,5, et 1,25 sur téléphone faible) rendait tout flou.
const telephoneFaible = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
let ratioPixels = Math.min(window.devicePixelRatio || 1, telephoneFaible ? 1.75 : 2);
renderer.setPixelRatio(ratioPixels);
renderer.setSize(innerWidth, innerHeight);
renderer.domElement.className = 'scene';
document.body.appendChild(renderer.domElement);
window.__prismePret = true;
const boiteDemarrage = document.getElementById('demarrage');
if (boiteDemarrage) boiteDemarrage.hidden = true;

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x334466, 1.6));
const soleilScene = new THREE.DirectionalLight(0xffffff, 2.2);
soleilScene.position.set(3, 5, 4); scene.add(soleilScene);
scene.background = new THREE.Color(0x050914);
// La vidéo devient le fond, les créations 3D vivent dessus, transparentes.
// UNE CRÉATION CLAIRE À LA FOIS (capture Lhassan : vidéo plein écran +
// papillon + anneau doré empilés sans ordre). Quand une NOUVELLE vidéo
// devient la création, le papillon d'exemple et les couches d'avant se
// garent (cachées, jamais effacées) ; ce qu'il ajoute ensuite sur sa
// vidéo reste. Quand la vidéo se cache, tout revient.
let splatEstExemple = false;
addEventListener('prisme-video-visible', (e) => {
  scene.background = null;
  constellation.visible = false;
  if (e.detail && e.detail.nouvelle) {
    if (typeof splat !== 'undefined' && splat && splatEstExemple) splat.visible = false;
    if (typeof creations !== 'undefined') creations.children.forEach((o) => {
      if (o.visible) { o.userData.parqueVideo = true; o.visible = false; }
    });
    const ge = window.__prismeGroupeEmpreintes;
    if (ge && ge.visible) { ge.userData.parqueVideo = true; ge.visible = false; }
  }
});
addEventListener('prisme-video-cachee', () => {
  if (typeof splat !== 'undefined' && splat && splatEstExemple) splat.visible = true;
  if (typeof creations !== 'undefined') creations.children.forEach((o) => {
    if (o.userData.parqueVideo) { o.visible = true; delete o.userData.parqueVideo; }
  });
  const ge = window.__prismeGroupeEmpreintes;
  if (ge && ge.userData.parqueVideo) { ge.visible = true; delete ge.userData.parqueVideo; }
  if (typeof CIELS !== 'undefined' && CIELS[cielActuel]) {
    scene.background = new THREE.Color(CIELS[cielActuel]);
  } else scene.background = new THREE.Color(0x050914);
});
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 1000);
camera.position.set(0, 0.4, 3.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
// GARDIEN ANTI-PERTE (bug signalé par Lhassan : « j'appuie dans le vide,
// l'image disparaît, elle revient plus »). Causes trouvées : le déplacement
// à deux doigts envoyait le centre de la scène au loin, le zoom n'avait
// aucune limite, et aucun bouton ne ramenait à la scène. Corrigé ici :
controls.enablePan = false;            // le centre ne part plus dans le vide
controls.minDistance = 0.7;            // on ne rentre plus dans l'image
controls.maxDistance = 14;             // on ne s'en éloigne plus à l'infini
controls.minPolarAngle = 0.12;
controls.maxPolarAngle = Math.PI - 0.12;
controls.zoomSpeed = 0.7;
controls.rotateSpeed = 0.75;
const MAISON = { cible: new THREE.Vector3(0, 0, 0), camera: new THREE.Vector3(0, 0.4, 3.6) };
let retourMaison = null;
let voyage = false;
let voyageAngle = 0;
function retrouverMaScene(message = true) {
  voyage = false;
  const btnVoyage = document.querySelector('#tour');
  if (btnVoyage) btnVoyage.textContent = 'Voyage tout seul';
  controls.enabled = true;
  retourMaison = {
    debut: performance.now(), duree: 650,
    cibleDepart: controls.target.clone(), cameraDepart: camera.position.clone(),
  };
  if (message) dire('Ta scène est retrouvée, bien au centre.');
}
function veillerSurLaScene() {
  // Filet de sécurité permanent : si quoi que ce soit envoie la caméra ou
  // le centre trop loin, ou dans le vide numérique, on ramène en douceur.
  const d = camera.position.distanceTo(controls.target);
  const loinMaison = controls.target.distanceTo(MAISON.cible);
  if (!isFinite(d) || !isFinite(controls.target.x) ||
      loinMaison > Math.max(30, controls.maxDistance * 3) || d > controls.maxDistance * 2.5) {
    controls.target.copy(MAISON.cible);
    camera.position.copy(MAISON.camera);
  }
  if (retourMaison) {
    const k = Math.min((performance.now() - retourMaison.debut) / retourMaison.duree, 1);
    const douceur = 1 - Math.pow(1 - k, 3);
    controls.target.lerpVectors(retourMaison.cibleDepart, MAISON.cible, douceur);
    camera.position.lerpVectors(retourMaison.cameraDepart, MAISON.camera, douceur);
    if (k >= 1) retourMaison = null;
  }
}
let SplatMesh = null;
let promesseMoteurLieu = null;
async function assurerMoteurLieu() {
  if (SplatMesh) return;
  if (promesseMoteurLieu) return promesseMoteurLieu;
  promesseMoteurLieu = (async () => {
  const m = await Promise.race([
    import('@sparkjsdev/spark'),
    new Promise((_, rejeter) => setTimeout(() => rejeter(new Error('trop long')), 30000)),
  ]);
  SplatMesh = m.SplatMesh;
  scene.add(new m.SparkRenderer({ renderer, focalAdjustment: 1.7, blurAmount: 0.08 }));
  })();
  try { await promesseMoteurLieu; } catch (e) { promesseMoteurLieu = null; throw e; }
}

const creations = new THREE.Group();
scene.add(creations);
// Constellation de naissance : repli immédiat, zéro téléchargement, le
// temps que le papillon 3D d'ouverture arrive (scène par défaut demandée).
// Si le wifi bloque, elle reste et PRISME le dit honnêtement.
const constellation = (() => {
  const n = 4200, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const or = new THREE.Color(0xffc766), turquoise = new THREE.Color(0x2ee6c8), rose = new THREE.Color(0xff5d8f);
  for (let i = 0; i < n; i++) {
    const bras = i % 3, rayon = Math.pow(Math.random(), 0.65) * 2.6;
    const angle = bras * (Math.PI * 2 / 3) + rayon * 1.9 + (Math.random() - 0.5) * 0.35;
    pos[i * 3] = Math.cos(angle) * rayon;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 0.55 * (1 - rayon / 3.2);
    pos[i * 3 + 2] = Math.sin(angle) * rayon;
    const c = rayon < 0.8 ? or : (Math.random() < 0.72 ? turquoise : rose);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const groupe = new THREE.Group();
  groupe.add(new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.022, vertexColors: true, transparent: true, opacity: 1, depthWrite: false })));
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.012, 10, 160),
    new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, opacity: 0.8 }));
  anneau.rotation.x = Math.PI / 2.35;
  groupe.add(anneau);
  groupe.rotation.x = 0.42;
  scene.add(groupe);
  return groupe;
})();
const mouvementReduit = matchMedia('(prefers-reduced-motion: reduce)').matches;
window.__prismeScene = { scene, camera, controls, creations, renderer };

renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  montrerErreur("La 3D s'est arrêtée, le téléphone manquait de mémoire. Ferme les autres applications, puis recharge la page.",
    () => location.reload());
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  $('#erreur').hidden = true;
  retrouverMaScene(false);
  dire('La 3D est revenue toute seule. Ta scène est là.');
});

// ---------- Chargement honnête, avec pourcentage ----------
let splat = null;
let modeleCharge = null;   // objet 3D chargé (GLB, OBJ, STL)
let photoVivante = null;   // photo devenue relief de lumière
let melangeurAnim = null;  // animations d'un objet 3D chargé
let urlObjet = null;
let chargementEnCours = 0;

function montrerChargement(nom) {
  $('#chargement-texte').textContent = 'Je charge ' + nom + '…';
  $('#barre').style.width = '0%';
  $('#chargement-pct').textContent = 'Si ton wifi est lent, ça peut prendre un moment.';
  $('#chargement').hidden = false;
}
function cacherChargement() { $('#chargement').hidden = true; }

function cadrer(mesh) {
  // On centre la caméra sur la vraie taille de la scène, quand elle est connue.
  try {
    const boite = mesh.getBoundingBox();
    // Centre MONDE : le fichier est retourné (quaternion), le centre local
    // brut mettait la caméra à côté du sujet, papillon écrasé et décalé.
    const centre = boite.getCenter(new THREE.Vector3())
      .applyQuaternion(mesh.quaternion).add(mesh.position);
    const dims = boite.getSize(new THREE.Vector3());
    const taille = dims.length();
    if (isFinite(taille) && taille > 0) {
      // Cadrage entier même sur téléphone étroit : la largeur commande,
      // le papillon ne déborde plus des deux côtés.
      const demiFov = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distHauteur = (dims.y / 2) / demiFov;
      const distLargeur = (dims.x / 2) / (demiFov * camera.aspect);
      const distance = Math.max(distHauteur, distLargeur) * 1.3 + dims.z / 2;
      controls.target.copy(centre);
      camera.position.set(centre.x, centre.y + taille * 0.1, centre.z + distance);
      camera.near = Math.max(taille / 1000, 0.01);
      camera.far = Math.max(taille * 50, 100);
      camera.updateProjectionMatrix();
      MAISON.cible.copy(controls.target);
      MAISON.camera.copy(camera.position);
      controls.maxDistance = Math.max(taille * 4, 8);
      controls.minDistance = Math.min(0.7, taille * 0.2);
    }
  } catch (_) { /* la scène reste affichée, cadrage par défaut */ }
}

async function charger(url, nom, estFichierUtilisateur, options = {}) {
  const numero = ++chargementEnCours;
  if (!options.ouverture) montrerChargement(nom);
  try { await assurerMoteurLieu(); } catch (_) {
    if (numero === chargementEnCours) cacherChargement();
    if (options.ouverture) { dire('Le papillon 3D n\'est pas arrivé, sûrement ton wifi. Touche + pour charger ta photo, ou Outils puis Explorer.'); return; }
    montrerErreur("Le moteur de lieu 3D n'est pas arrivé, c'est sûrement ton wifi. Réessaie, ou charge une photo : elle marche tout de suite.",
      () => charger(url, nom, estFichierUtilisateur));
    return;
  }
  if (numero !== chargementEnCours) return;
  dire('Je charge : ' + nom + '…');
  const nouveau = new SplatMesh({
    url,
    onProgress: (e) => {
      if (numero !== chargementEnCours) return;
      if (e && e.lengthComputable && e.total > 0) {
        const pct = Math.round((e.loaded / e.total) * 100);
        $('#barre').style.width = pct + '%';
        $('#chargement-pct').textContent = pct + ' % — encore un peu de patience.';
      }
    },
  });
  // Beaucoup de captures 3D sont à l'envers : on retourne par défaut.
  nouveau.quaternion.set(1, 0, 0, 0);
  nouveau.userData.rotationBase = nouveau.quaternion.clone();
  aLEnvers = true;
  try {
    await Promise.race([nouveau.initialized,
      new Promise((_, rejeter) => setTimeout(() => rejeter(new Error('trop long')), 90000))]);
  } catch (err) {
    if (numero === chargementEnCours) cacherChargement();
    nouveau.dispose?.();
    if (numero !== chargementEnCours) return;
    if (options.ouverture) { dire('Le papillon 3D n\'est pas arrivé, sûrement ton wifi. Touche + pour charger ta photo, ou Outils puis Explorer.'); return; }
    montrerErreur(
      estFichierUtilisateur
        ? "Je n'ai pas pu lire ce fichier 3D, mais rien n'est perdu : la scène d'avant reste là. Essaie un autre fichier — photo, vidéo, musique, PDF, tout est accepté avec le bouton « Charger »."
        : "Je n'ai pas pu charger la scène d'exemple. C'est sûrement ton wifi : vérifie ta connexion, puis réessaie.",
      () => charger(url, nom, estFichierUtilisateur));
    dire("Le chargement a échoué. Rien n'est cassé, tu peux réessayer.");
    return;
  }
  if (numero !== chargementEnCours) { nouveau.dispose?.(); return; }
  // Papillon d'ouverture arrivé en retard : si Lhassan a déjà chargé sa
  // photo ou sa vidéo, le papillon ne se pose pas par-dessus sa création.
  if (options.ouverture && creationUtilisateur) { nouveau.dispose?.(); return; }
  if (options.ouverture) {
    // Ouverture propre : aucun filtre, aucune échelle héritée ne déforme
    // le papillon (mémoire de couleurs gardée pour ses propres scènes).
    $('#scale').value = 100; $('#hue').value = 0;
    $('#sat').value = 100; $('#bright').value = 100;
    effetActuel = ''; tempsActuel = 5;
    appliquerFiltre();
  }
  if (splat) { scene.remove(splat); splat.dispose?.(); }
  splat = nouveau;
  splatEstExemple = !!options.ouverture || url === SAMPLE_URL;
  constellation.visible = false;
  scene.add(splat);
  if (window.__prismeCoupeActive) appliquerCoupe();
  appliquerTaille();
  appliquerTemps();
  cadrer(splat);
  cacherChargement();
  ajouterSansChangerDePage('lieu 3D', nom, 'explorer',
    'Prêt : ' + nom + ', ajouté à ta création. Glisse pour tourner, pince pour zoomer.',
    !!options.ouverture);
}


// Export fichier 3D universel (.glb) : points réels de la scène visible.
document.querySelector('#export-3d').onclick = async () => {
  const positions = [], colors = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isPoints || !o.visible || o === constellation) return;
    let p = o; while (p) { if (!p.visible) return; p = p.parent; }
    const pa = o.geometry.attributes.position, ca = o.geometry.attributes.color;
    const v = new THREE.Vector3(), c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld);
      if (coupeActive && planCoupe.distanceToPoint(v) < 0) continue;
      positions.push(v.x, v.y, v.z);
      if (ca) { c.fromBufferAttribute(ca, i); colors.push(c.r, c.g, c.b); }
      else colors.push(1, 0.85, 0.5);
    }
  });
  if (!positions.length) {
    dire(splat && splat.visible
      ? 'Ton lieu 3D est déjà un fichier 3D : garde ton fichier d\'origine. Ici, l\'export garde tes photos en relief et tes créations en points de lumière.'
      : 'Charge une photo ou une scène, puis enregistre ton fichier 3D.');
    return;
  }
  const { bytes, stats } = exportGaussianSplattingGlb(
    { count: positions.length / 3, positions: new Float32Array(positions), colors: new Float32Array(colors) });
  validerGlb(bytes);
  const nom = 'prisme-scene.glb';
  const ou = await Promise.race([garderLocal(nom, bytes).catch(() => null),
    new Promise((r) => setTimeout(() => r(null), 3000))]);
  const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
  const a = document.createElement('a'); a.href = url; a.download = nom; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  dire('Fichier 3D universel enregistré : ' + stats.splatCount.toLocaleString('fr') +
    ' points de lumière, ' + Math.round(stats.byteLength / 1024) + ' Ko' +
    (ou ? ', copie gardée sur ton téléphone.' : '.'));
};

// ---------- Onglets ----------
let moduleActuel = 'capturer';
document.querySelectorAll('#tiroir-outils button[data-m]').forEach((b) => {
  b.onclick = () => {
    if (document.body.classList.contains('panneau-ouvert') && moduleActuel === b.dataset.m) {
      fermerPanneau();
      dire('Panneau fermé. ' + creationEnCours.nom + ' est toujours là. Touche Outils pour continuer.');
      return;
    }
    // Retour évident : on se souvient d'où on vient, seulement au doigt.
    if (!navigationSansHistorique && moduleActuel !== b.dataset.m) {
      pileRetour.push({ module: moduleActuel });
      if (pileRetour.length > 24) pileRetour.shift();
    }
    ouvrirTiroir(false);
    moduleActuel = b.dataset.m;
    document.body.classList.add('panneau-ouvert');
    document.body.classList.remove('panneau-ferme');
    document.body.dataset.module = moduleActuel;
    toucherLeger();
    $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
    // ORDRE INTÉRIEUR : changer d'outil ne cache RIEN. La vidéo reste le
    // fond, la matière garde ses couches, un seul son à la fois.
    window.__prismeVideoReste?.();
    if (moduleActuel === 'video') {
      window.__prismeMatiereEnPauseDouce?.();
      window.__prismeRemontrerVideo?.();
    }
    if (moduleActuel === 'temps' && creationEnCours.type === 'matière') {
      window.__prismeMatiereReprendre?.();
    }
    majOuJeSuis();
    document.querySelectorAll('#tiroir-outils button[data-m]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll('#panel section').forEach((s) => {
      s.hidden = s.dataset.s !== b.dataset.m;
    });
    $('#panel').scrollTop = 0; // chaque module s'ouvre proprement, en haut
    requestAnimationFrame(majIndiceDefilement);
  };
});

// ---------- Feuille du bas : poignée du pouce, deux hauteurs ----------
// Distillé des feuilles basses des meilleurs éditeurs mobiles : glisser
// la poignée agrandit le panneau, les 8 modules restent toujours visibles.
(function brancherPoignee() {
  const poignee = $('#panel-poignee');
  const panneau = $('#panel');
  if (!poignee || !panneau) return;
  let departY = null, bouge = false;
  const basculer = () => {
    const grand = panneau.classList.toggle('grand');
    poignee.setAttribute('aria-expanded', String(grand));
    toucherLeger();
    dire(grand ? 'Panneau agrandi : tout est là.'
               : 'Panneau réduit : la scène respire.');
  };
  poignee.addEventListener('pointerdown', (e) => {
    departY = e.clientY; bouge = false;
    poignee.setPointerCapture?.(e.pointerId);
  });
  poignee.addEventListener('pointermove', (e) => {
    if (departY === null) return;
    const dy = e.clientY - departY;
    if (Math.abs(dy) > 14) bouge = true;
    if (dy < -42 && !panneau.classList.contains('grand')) { basculer(); departY = e.clientY; }
    else if (dy > 42 && panneau.classList.contains('grand')) { basculer(); departY = e.clientY; }
  });
  poignee.addEventListener('pointerup', () => {
    if (!bouge) basculer();
    departY = null;
  });
  poignee.addEventListener('pointercancel', () => { departY = null; });
})();

// ---------- Regarder ----------
$('#sample').onclick = () => charger(SAMPLE_URL, SAMPLE_NAME, false);

// Chargement de fichier : voir « Charger — tout est accepté » plus bas.

let aLEnvers = true;
$('#flip').onclick = () => {
  if (!splat || !splat.visible) { dire("Charge d'abord un lieu en 3D : ce bouton retourne ce lieu-là."); return; }
  aLEnvers = !aLEnvers;
  splat.quaternion.set(aLEnvers ? 1 : 0, 0, 0, aLEnvers ? 0 : 1);
  splat.userData.rotationBase = splat.quaternion.clone();
  dire(aLEnvers ? 'Scène retournée.' : 'Scène à l\'endroit.');
  cadrer(splat);
};

$('#tour').onclick = (e) => {
  voyage = !voyage;
  if (voyage) voyageAngle = Math.atan2(
    camera.position.x - controls.target.x, camera.position.z - controls.target.z);
  controls.enabled = !voyage;
  texteBouton(e.currentTarget, voyage ? 'Arrêter le voyage' : 'Voyage tout seul');
  dire(voyage ? 'La caméra tourne toute seule. Touche « Arrêter le voyage » pour reprendre la main.'
              : 'À toi de tourner avec ton doigt.');
};

$('#full').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.()
    .catch(() => dire("Le plein écran n'est pas possible ici, ce n'est pas grave."));
};

// ---------- Couleurs + effets : ils s'additionnent, ils ne s'effacent plus ----------
let effetActuel = '';
const EFFETS = {
  none: '', grain: 'contrast(1.15) sepia(.35)', gold: 'sepia(.7) saturate(1.6) brightness(1.05)',
  mono: 'grayscale(1) contrast(1.2)', invert: 'invert(1)',
  thermal: 'hue-rotate(180deg) saturate(3) contrast(1.4)',
};
function appliquerFiltre() {
  const base = 'hue-rotate(' + $('#hue').value + 'deg) saturate(' + $('#sat').value +
    '%) brightness(' + $('#bright').value + '%)';
  const neutre = +$('#hue').value === 0 && +$('#sat').value === 100 &&
    +$('#bright').value === 100 && !effetActuel;
  // Un filtre permanent ramollit l'image et coûte de la batterie : coupé au repos.
  renderer.domElement.style.filter = neutre ? 'none' : (base + ' ' + effetActuel).trim();
  $('#hue-v').textContent = $('#hue').value + '°';
  $('#sat-v').textContent = $('#sat').value + ' %';
  $('#bright-v').textContent = $('#bright').value + ' %';
}
let facteurTaille = 1;
let facteurMusique = 1;  // la musique chargée fait respirer la scène
function appliquerTaille() {
  $('#scale-v').textContent = $('#scale').value + ' %';
  facteurTaille = $('#scale').value / 100;
  constellation.scale.setScalar(facteurTaille);
  creations.scale.setScalar(facteurTaille * (1 + niveauMusique * 0.07));
  if (modeleCharge) modeleCharge.scale.setScalar((modeleCharge.userData.echelleBase || 1) * facteurTaille);
  appliquerTemps();
}
$('#scale').oninput = appliquerTaille;
['hue', 'sat', 'bright'].forEach((id) => { $('#' + id).oninput = appliquerFiltre; });

document.querySelectorAll('[data-fx]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-fx]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    effetActuel = EFFETS[b.dataset.fx] || '';
    appliquerFiltre();
    dire('Effet : ' + b.textContent.trim() + '. Tes réglages de couleurs restent.');
  };
});

$('#surprise').onclick = () => {
  $('#hue').value = Math.round(Math.random() * 360);
  $('#sat').value = Math.round(80 + Math.random() * 180);
  $('#bright').value = Math.round(80 + Math.random() * 60);
  appliquerFiltre();
  dire('Nouvelle lumière tirée au hasard. Encore ?');
};
$('#reset').onclick = () => {
  $('#scale').value = 100; $('#hue').value = 0;
  $('#sat').value = 100; $('#bright').value = 100;
  effetActuel = '';
  document.querySelectorAll('[data-fx]').forEach((x) =>
    x.setAttribute('aria-pressed', String(x.dataset.fx === 'none')));
  appliquerTaille(); appliquerFiltre();
  if (coupeActive) $('#coupe-tout').click();
  dire('Tout est remis comme avant.');
};


// ---------- Supprimer une création, évident pour un débutant ----------
// Bug Lhassan (2026-12-19) : « si on rajoute les anneaux, comment les
// supprimer ? » Annuler était caché dans Outils > Sculpter. Règles neuves :
// 1) dès qu'une création est posée, une barre visible en bas dit son nom
//    avec Annuler et Supprimer ; 2) toucher une création dans la scène la
//    sélectionne et la barre revient ; 3) même logique pour anneau, étoiles,
//    boule, porte, repère, mot, dessin, photo, vidéo et empreintes.
const NOMS_CREATIONS = {
  anneau: "l'anneau", etoiles: 'les étoiles', sphere: 'la boule',
  porte: 'la porte', repere: 'le repère', mot: 'le mot',
  dessin: 'le dessin', photo: 'la photo', texte: 'le texte',
  video: 'la vidéo', matiere: 'la matière-temps', empreinte: "l'empreinte de lumière",
  creation: 'la création',
};
let creationSelectionnee = null; // { type:'objet', objet } | { type:'empreinte', empreinte }
let barreCreationsCachee = false;
function empreintesPretes() { return !!window.__prismeGroupeEmpreintes; }
function nomDeCreation(objet) { return objet?.userData?.nomCreation || 'creation'; }
function libelleCreation(nom) { return NOMS_CREATIONS[nom] || 'la création'; }
function totalCreations() {
  return creations.children.length + (empreintesPretes() ? empreintes.length : 0);
}
function majBarreCreations() {
  const barre = $('#barre-creations');
  if (!barre) return;
  if (creationSelectionnee?.type === 'objet' &&
      !creations.children.includes(creationSelectionnee.objet)) creationSelectionnee = null;
  if (creationSelectionnee?.type === 'empreinte' &&
      (!empreintesPretes() || !empreintes.includes(creationSelectionnee.empreinte))) {
    creationSelectionnee = null;
  }
  const total = totalCreations();
  barre.hidden = total === 0 || barreCreationsCachee;
  document.body.classList.toggle('creations-visibles', !barre.hidden);
  if (barre.hidden) return;
  const nom = creationSelectionnee?.type === 'empreinte' ? 'empreinte'
    : creationSelectionnee ? nomDeCreation(creationSelectionnee.objet)
    : creations.children.length ? nomDeCreation(creations.children[creations.children.length - 1])
    : 'empreinte';
  const libelle = libelleCreation(nom);
  $('#creations-texte').textContent = creationSelectionnee
    ? libelle.charAt(0).toUpperCase() + libelle.slice(1) + ' : touche Supprimer pour l\u2019enlever'
    : total + (total > 1 ? ' créations posées' : ' création posée') +
      ' : touche-la dans la scène pour la supprimer';
  $('#creations-supprimer').textContent = 'Supprimer ' + libelle;
  $('#creations-supprimer').setAttribute('aria-label', 'Supprimer ' + libelle);
}
function selectionnerCreation(selection, annoncer = true) {
  creationSelectionnee = selection;
  barreCreationsCachee = false;
  majBarreCreations();
  if (annoncer) {
    const nom = selection.type === 'empreinte' ? 'empreinte' : nomDeCreation(selection.objet);
    const libelle = libelleCreation(nom);
    dire(libelle.charAt(0).toUpperCase() + libelle.slice(1) +
      ' sélectionné. Touche « Supprimer ' + libelle + ' » en bas pour l\u2019enlever.');
    toucherLeger();
  }
}
function retirerNomCreation(nom) {
  const i = creationsNoms.lastIndexOf(nom);
  if (i >= 0) creationsNoms.splice(i, 1);
}
function supprimerObjetCreation(objet, annoncer = true) {
  if (!objet || !creations.children.includes(objet)) return false;
  const nom = nomDeCreation(objet);
  if (objet.userData.matiere) window.__prismeEffacerMatiere?.();
  if (objet === ecranVideoScene) window.__prismeRetirerEcranVideo?.();
  creations.remove(objet);
  liberer(objet);
  if (objet === photoVivante) photoVivante = null;
  retirerNomCreation(nom);
  if (creationSelectionnee?.objet === objet) creationSelectionnee = null;
  majBarreCreations();
  sauverMemoire();
  if (annoncer) dire(libelleCreation(nom).charAt(0).toUpperCase() +
    libelleCreation(nom).slice(1) + ' enlevé. Ta scène reste là.');
  return true;
}
function supprimerEmpreinteCreation(empreinte, annoncer = true) {
  if (!empreintesPretes()) return false;
  const i = empreintes.indexOf(empreinte);
  if (i < 0) return false;
  empreintes.splice(i, 1);
  groupeEmpreintes.remove(empreinte.anneau);
  liberer(empreinte.anneau);
  if (creationSelectionnee?.empreinte === empreinte) creationSelectionnee = null;
  majBarreCreations();
  sauverMemoire();
  if (annoncer) dire('Empreinte de lumière enlevée. Ta scène reste là.');
  return true;
}
function supprimerSelectionOuDerniere() {
  if (creationSelectionnee?.type === 'objet') {
    return supprimerObjetCreation(creationSelectionnee.objet);
  }
  if (creationSelectionnee?.type === 'empreinte') {
    return supprimerEmpreinteCreation(creationSelectionnee.empreinte);
  }
  const dernier = creations.children[creations.children.length - 1];
  if (dernier) return supprimerObjetCreation(dernier);
  if (empreintesPretes() && empreintes.length) {
    return supprimerEmpreinteCreation(empreintes[empreintes.length - 1]);
  }
  dire('Rien à supprimer : aucune création posée.');
  return false;
}
function annulerDerniereCreation() {
  const dernier = creations.children[creations.children.length - 1];
  if (dernier) return supprimerObjetCreation(dernier);
  if (empreintesPretes() && empreintes.length) {
    return supprimerEmpreinteCreation(empreintes[empreintes.length - 1]);
  }
  dire('Rien à annuler.');
  return false;
}
function supprimerCreationsDuType(nom, toutes = false) {
  if (nom === 'empreinte') {
    if (!empreintesPretes() || !empreintes.length) {
      dire('Aucune empreinte à supprimer.'); return false;
    }
    if (toutes) {
      [...empreintes].forEach((e) => supprimerEmpreinteCreation(e, false));
      dire('Toutes les empreintes de lumière sont enlevées.');
    } else supprimerEmpreinteCreation(empreintes[empreintes.length - 1]);
    return true;
  }
  const cibles = creations.children.filter((o) => nomDeCreation(o) === nom);
  if (!cibles.length) { dire('Aucun ' + libelleCreation(nom).replace(/^l[ae] |^les /, '') +
    ' à supprimer dans la scène.'); return false; }
  if (toutes) {
    cibles.forEach((o) => supprimerObjetCreation(o, false));
    dire('Tous les ' + (nom === 'anneau' ? 'anneaux' : libelleCreation(nom)) +
      ' sont enlevés. Ta scène reste là.');
  } else supprimerObjetCreation(cibles[cibles.length - 1]);
  return true;
}
window.__prismeMajBarreCreations = majBarreCreations;
$('#creations-supprimer').onclick = () => supprimerSelectionOuDerniere();
$('#creations-annuler').onclick = () => annulerDerniereCreation();
$('#creations-fermer').onclick = () => {
  barreCreationsCachee = true;
  majBarreCreations();
  dire('Barre cachée. Touche une création dans la scène pour la supprimer.');
};
// Toucher une création la sélectionne : on compare le point touché au
// centre projeté de chaque création, avec une large tolérance pour le doigt
// (un anneau fin est impossible à viser au pixel près).
function chercherCreationTouchee(x, y) {
  const candidats = [];
  const projeter = (point) => {
    const v = point.clone().project(camera);
    if (v.z > 1) return null;
    return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight };
  };
  for (const objet of creations.children) {
    if (!objet.visible) continue;
    const boite = new THREE.Box3().setFromObject(objet);
    const centre = boite.isEmpty() ? objet.position.clone()
      : boite.getCenter(new THREE.Vector3());
    const ecran = projeter(centre);
    if (!ecran) continue;
    candidats.push({ type: 'objet', objet, dist: Math.hypot(ecran.x - x, ecran.y - y) });
  }
  if (empreintesPretes()) {
    for (const empreinte of empreintes) {
      const ecran = projeter(empreinte.point);
      if (!ecran) continue;
      candidats.push({ type: 'empreinte', empreinte,
        dist: Math.hypot(ecran.x - x, ecran.y - y) });
    }
  }
  candidats.sort((a, b) => a.dist - b.dist);
  const proche = candidats[0];
  return proche && proche.dist <= 120 ? proche : null;
}

// ---------- Créer ----------
function ajouterObjet(objet, message) {
  if (creations.children.length >= 30) {
    dire("Tu as déjà beaucoup de créations. Efface-les pour recommencer.");
    return false;
  }
  objet.userData.naissance = tempsActuel;
  objet.userData.creeA = performance.now() / 1000;
  objet.userData.positionDepart = objet.position.clone();
  objet.userData.echelleBase = objet.scale.clone();
  creationUtilisateur = true;
  creations.add(objet);
  if (window.__prismeCoupeActive) appliquerCoupe();
  selectionnerCreation({ type: 'objet', objet }, false);
  if (message) dire(message + (document.body.classList.contains('panneau-ouvert')
    ? ' Pour l\'enlever : « Annuler la dernière » ici, ou ferme ce panneau puis Supprimer en bas.'
    : ' Pour l\'enlever : touche Supprimer en bas.'));
  return true;
}
$('#ring').onclick = () => {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.03, 16, 120),
    new THREE.MeshBasicMaterial({ color: 0xffc766 }));
  m.rotation.x = Math.PI / 2.4;
  m.position.copy(controls.target);
  m.userData.nomCreation = 'anneau';
  if (ajouterObjet(m, 'Anneau de lumière posé. Tourne autour !')) creationsNoms.push('anneau');
};
$('#sphere').onclick = () => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0x2ee6c8, wireframe: true }));
  m.position.copy(controls.target).add(new THREE.Vector3(0.8, 0.5, 0));
  m.userData.nomCreation = 'sphere';
  if (ajouterObjet(m, 'Boule magique posée.')) creationsNoms.push('sphere');
};
$('#stars').onclick = () => {
  const n = 600;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 14;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035 }));
  p.position.copy(controls.target);
  p.userData.nomCreation = 'etoiles';
  if (ajouterObjet(p, "Pluie d'étoiles posée.")) creationsNoms.push('etoiles');
};
$('#addtext').onclick = () => {
  const texte = ($('#text').value || '').trim() || 'PRISME';
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const x = c.getContext('2d');
  let taille = 130;
  x.font = 'bold ' + taille + 'px sans-serif';
  while (x.measureText(texte).width > 960 && taille > 30) {
    taille -= 10;
    x.font = 'bold ' + taille + 'px sans-serif';
  }
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.shadowColor = '#000'; x.shadowBlur = 18;
  x.fillStyle = '#ffc766';
  x.fillText(texte, 512, 128);
  const texture = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sp.scale.set(2.4, 0.6, 1);
  sp.position.copy(controls.target).add(new THREE.Vector3(0, 1, 0));
  sp.userData.nomCreation = 'mot';
  if (ajouterObjet(sp, 'Ton mot « ' + texte + ' » est dans la scène.')) creationsNoms.push('mot');
};
function liberer(o) {
  o.traverse?.((x) => {
    x.geometry?.dispose?.();
    if (x.material) { x.material.map?.dispose?.(); x.material.dispose?.(); }
  });
}
$('#clearobj').onclick = () => {
  window.__prismeEffacerMatiere?.();
  window.__prismeRetirerEcranVideo?.();
  creations.children.slice().forEach((o) => { liberer(o); creations.remove(o); });
  empreintes.splice(0).forEach((e) => { groupeEmpreintes.remove(e.anneau); liberer(e.anneau); });
  creationsNoms = [];
  creationSelectionnee = null;
  majBarreCreations();
  if (photoVivante && !photoVivante.parent) photoVivante = null;
  dire('Tes créations sont effacées. La vraie scène reste.');
};

// ---------- Ambiance ----------
const CIELS = { aube: 0x2a1a3a, midi: 0x87b5d9, crepuscule: 0x3a1630, nuit: 0x050914 };
document.querySelectorAll('[data-sky]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-sky]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    cielActuel = b.dataset.sky;
    if (!document.body.classList.contains('creation-video')) scene.background = new THREE.Color(CIELS[b.dataset.sky]);
    dire('Ciel : ' + b.textContent.trim() + '.');
  };
});

let audio = null;
$('#sound').onclick = (e) => {
  if (audio) {
    const a = audio; audio = null;
    a.gain.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.6);
    setTimeout(() => a.ctx.close(), 700);
    e.currentTarget.textContent = 'Musique douce générée';
    dire('Musique arrêtée.');
    return;
  }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 1.2);
  gain.connect(ctx.destination);
  // Accord doux qui respire lentement, généré en direct, aucun fichier.
  const panners = [];
  [220, 277.18, 329.63, 440].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = freq;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07 + i * 0.03;
    const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain); lfoGain.connect(gain.gain);
    if (pan) { pan.pan.value = -0.6 + i * 0.4; panners.push(pan); osc.connect(pan); pan.connect(gain); }
    else osc.connect(gain);
    osc.start(); lfo.start();
  });
  audio = { ctx, gain, panners };
  e.currentTarget.textContent = 'Arrêter la musique';
  dire('Musique douce en direct. Casque conseillé.');
};

// ---------- Garder : photo signée pour de vrai, vidéo vérifiée ----------
function telecharger(url, nom) {
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
}
$('#photo').onclick = () => {
  renderer.render(scene, camera);
  const source = renderer.domElement;
  const c = document.createElement('canvas');
  c.width = source.width; c.height = source.height;
  const x = c.getContext('2d');
  x.filter = renderer.domElement.style.filter || 'none';
  x.drawImage(source, 0, 0);
  x.filter = 'none';
  const taille = Math.max(28, Math.round(c.width * 0.035));
  x.font = 'bold ' + taille + 'px sans-serif';
  x.textAlign = 'right';
  x.shadowColor = '#000'; x.shadowBlur = 12;
  x.fillStyle = '#ffc766';
  x.fillText('PRISME', c.width - taille, c.height - taille);
  const urlPhoto = c.toDataURL('image/png');
  telecharger(urlPhoto, 'prisme-photo.png');
  if (window.__prismeGalerie) window.__prismeGalerie(urlPhoto);
  dire('Photo gardée dans tes téléchargements, signée PRISME.');
};

let enregistrement = false;
$('#record').onclick = (e) => {
  if (enregistrement) return;
  const bouton = e.currentTarget;
  if (!window.MediaRecorder || !renderer.domElement.captureStream) {
    montrerErreur("Ton navigateur ne sait pas filmer la scène. Prends une photo à la place, ou essaie avec Chrome.");
    return;
  }
  const types = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
  const type = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) {
    montrerErreur("Ton navigateur ne sait pas filmer la scène dans un format connu. Prends une photo à la place.");
    return;
  }
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  const rec = new MediaRecorder(renderer.domElement.captureStream(30), { mimeType: type });
  const morceaux = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) morceaux.push(ev.data); };
  rec.onerror = () => {
    enregistrement = false; bouton.disabled = false;
    bouton.textContent = 'Filmer 6 secondes';
    montrerErreur('Le filmage a échoué sur ce téléphone. Prends une photo à la place, ta scène reste intacte.');
  };
  rec.onstop = () => {
    enregistrement = false;
    bouton.disabled = false;
    bouton.textContent = 'Filmer 6 secondes';
    telecharger(URL.createObjectURL(new Blob(morceaux, { type })),
      'prisme-video.' + ext);
    dire('Vidéo gardée dans tes téléchargements.');
  };
  enregistrement = true;
  bouton.disabled = true;
  rec.start();
  let reste = 6;
  bouton.textContent = 'Je filme… ' + reste;
  dire('Je filme. Tourne lentement avec ton doigt.');
  const minuteur = setInterval(() => {
    reste -= 1;
    if (reste <= 0) { clearInterval(minuteur); rec.stop(); }
    else bouton.textContent = 'Je filme… ' + reste;
  }, 1000);
};


// ---------- Le Temps 4D : la 3D, plus le temps ----------
// Rapport 4D : temps continu sans images fixes, chaque élément a une
// naissance, une durée et un mouvement ; l'audio spatial est calé sur
// l'horloge de scène. Ici la vraie scène 3D vit sur une horloge de 12 s.
const DUREE_TEMPS = 12;
let tempsActuel = 5; // la scène naît vivante et nette, pas à 8 % d'opacité
let tempsLecture = false;
let vitesseTemps = 1;

function courbeNaissance(t) {
  // Naissance 0-2 s, vie 2-9 s, disparition douce 9-12 s.
  if (t < 2) return 0.08 + 0.92 * (t / 2);
  if (t > 9) return 1 - 0.85 * ((t - 9) / 3);
  return 1;
}
function appliquerTemps() {
  const t = tempsActuel;
  $('#temps').value = Math.round(t * 100);
  $('#temps-v').textContent = t.toFixed(1).replace('.', ',') + ' s / 12 s';
  if (splat) {
    splat.opacity = courbeNaissance(t);
    const respiration = 1 + 0.035 * Math.sin(t * 1.4);
    const v = facteurTaille * facteurMusique * (0.82 + 0.18 * courbeNaissance(t)) * respiration;
    splat.scale.set(v, v, v);
    // Rotation composée sur la base retournée : écrire rotation.y en
    // Euler déformait le papillon (retournement + lacet mélangés).
    const base = splat.userData.rotationBase || new THREE.Quaternion(1, 0, 0, 0);
    splat.quaternion.copy(base).multiply(
      new THREE.Quaternion().setFromAxisAngle(
        new THREE.Vector3(0, 1, 0), Math.sin(t / 3) * 0.12));
  }
  creations.children.forEach((o) => {
    // Une création ne disparaît JAMAIS à cause du temps (bug corrigé :
    // revenir en arrière dans le temps cachait la photo et les créations).
    // L'âge tourne en boucle, l'échelle de naissance est respectée.
    const age = ((t - (o.userData.naissance || 0)) % DUREE_TEMPS + DUREE_TEMPS) % DUREE_TEMPS;
    o.visible = !o.userData.parqueVideo;
    if (o.userData.positionDepart) {
      o.position.copy(o.userData.positionDepart);
      o.position.y += Math.sin(age * 1.2) * 0.05;
    }
    if (o.userData.echelleBase) {
      const ageReel = performance.now() / 1000 - (o.userData.creeA || 0);
      const naissance = 0.55 + 0.45 * Math.min(Math.max(ageReel, 0) / 0.8, 1);
      o.scale.copy(o.userData.echelleBase).multiplyScalar(naissance);
    }
  });
  // Audio spatial synchronisé à l'horloge de scène : le son voyage
  // de gauche à droite avec le temps, comme dans le format .4dgs.
  if (audio && audio.panners) {
    audio.panners.forEach((pan, i) => {
      pan.pan.value = Math.sin(t / 2 + i * 0.9) * 0.75;
    });
  }
}
$('#temps').oninput = (e) => {
  tempsActuel = e.target.value / 100;
  appliquerTemps();
};
$('#temps-lecture').onclick = (e) => {
  tempsLecture = !tempsLecture;
  texteBouton(e.currentTarget, tempsLecture ? 'Pause du temps' : 'Lecture du temps');
  dire(tempsLecture ? 'Le temps passe : la scène naît, vit, puis s\'efface.'
                    : 'Temps en pause à ' + tempsActuel.toFixed(1).replace('.', ',') + ' secondes.');
};
$('#temps-avant').onclick = () => { tempsActuel = 0; appliquerTemps(); dire('Retour au début du temps.'); };
$('#temps-apres').onclick = () => { tempsActuel = DUREE_TEMPS - 0.01; appliquerTemps(); dire('À la fin du temps : la scène s\'efface doucement.'); };
$('#vitesse').oninput = (e) => {
  vitesseTemps = e.target.value / 100;
  $('#vitesse-v').textContent = vitesseTemps === 1 ? 'normale'
    : vitesseTemps < 1 ? 'lente' : 'rapide';
};
$('#temps-video').onclick = () => {
  tempsActuel = 0;
  tempsLecture = true;
  texteBouton($('#temps-lecture'), 'Pause du temps');
  appliquerTemps();
  dire('Je filme le temps qui passe, 6 secondes.');
  $('#record').click();
};


// ---------- Niveau supérieur : parler, dessiner, modèles, partager ----------
// Tout est compris et fabriqué dans le téléphone. Aucune clé, aucun envoi.
let cielActuel = 'nuit';
let creationsNoms = [];

function poserCreation(nom, objet, message) {
  objet.userData.nomCreation = nom;
  if (ajouterObjet(objet, message)) creationsNoms.push(nom);
}
function faireAnneau() { $('#ring').click(); }
function faireEtoiles() { $('#stars').click(); }
function faireSphere() { $('#sphere').click(); }
function poserMot(texte) {
  if (texte) $('#text').value = texte.slice(0, 40);
  $('#addtext').click();
}
function choisirCiel(nom) {
  cielActuel = nom;
  document.querySelectorAll('[data-sky]').forEach((x) =>
    x.setAttribute('aria-pressed', String(x.dataset.sky === nom)));
  // Ciel mémorisé ; tant que la vidéo est le fond, elle reste visible.
  if (!document.body.classList.contains('creation-video')) {
    scene.background = new THREE.Color(CIELS[nom]);
  }
}
function choisirEffet(nom) {
  document.querySelectorAll('[data-fx]').forEach((x) =>
    x.setAttribute('aria-pressed', String(x.dataset.fx === nom)));
  effetActuel = EFFETS[nom] || '';
  appliquerFiltre();
}
// Le ciel d'origine passe aussi par choisirCiel pour que le lien partagé soit juste.
document.querySelectorAll('[data-sky]').forEach((b) => {
  b.onclick = () => { choisirCiel(b.dataset.sky); dire('Ciel : ' + b.textContent.trim() + '.'); };
});

$('#porte').onclick = () => {
  const groupe = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0x2ee6c8 });
  [[-0.55, 0], [0.55, 0]].forEach(([x]) => {
    const pilier = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.1, 0.09), mat);
    pilier.position.set(x, 0, 0); groupe.add(pilier);
  });
  const haut = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.09, 0.09),
    new THREE.MeshBasicMaterial({ color: 0xffc766 }));
  haut.position.set(0, 1.05, 0); groupe.add(haut);
  groupe.position.copy(controls.target);
  poserCreation('porte', groupe, 'Porte de lumière posée. Traverse-la du regard !');
};
$('#repere').onclick = () => {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 24),
    new THREE.MeshBasicMaterial({ color: 0xff5d8f }));
  m.rotation.x = Math.PI;
  m.position.copy(controls.target).add(new THREE.Vector3(0, 0.7, 0));
  poserCreation('repere', m, 'Repère posé : « regarde ici ! »');
};
$('#annuler').onclick = () => annulerDerniereCreation();

// ----- Parler en français simple : règles locales, honnêtes -----
function comprendre(phraseBrute) {
  const p = ' ' + phraseBrute.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '') + ' ';
  const faites = [];
  const si = (mots, action, nom) => {
    const trouve = mots.some((m) => new RegExp(
      '(^|[^a-z])' + m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z]|$)').test(p));
    if (trouve) { action(); faites.push(nom); }
  };
  si(['nuit doree', 'dore'], () => choisirEffet('gold'), 'nuit dorée');
  si(['vieux film', 'grain'], () => choisirEffet('grain'), 'vieux film');
  si(['noir et blanc'], () => choisirEffet('mono'), 'noir et blanc');
  si(['thermique'], () => choisirEffet('thermal'), 'caméra thermique');
  si(['inverse'], () => choisirEffet('invert'), 'couleurs inversées');
  si(['sans effet', 'aucun effet'], () => choisirEffet('none'), 'aucun effet');
  si(['matin', 'aube'], () => choisirCiel('aube'), 'ciel du matin');
  si(['jour', 'midi', 'soleil'], () => choisirCiel('midi'), 'ciel de jour');
  si(['soir', 'crepuscule'], () => choisirCiel('crepuscule'), 'ciel du soir');
  if (!p.includes('nuit doree')) si(['nuit'], () => choisirCiel('nuit'), 'ciel de nuit');
  const veutSupprimer = ['supprime', 'supprimer', 'enleve', 'enlever',
    'retire', 'retirer', 'efface', 'effacer', 'annule', 'annuler']
    .some((m) => p.includes(' ' + m + ' ') || p.includes(' ' + m + 's '));
  if (veutSupprimer) {
    const types = [['anneaux', 'anneau', true], ['anneau', 'anneau', false],
      ['etoiles', 'etoiles', true], ['etoile', 'etoiles', false],
      ['boule', 'sphere', false], ['sphere', 'sphere', false],
      ['porte', 'porte', false], ['repere', 'repere', false],
      ['mot', 'mot', false], ['dessin', 'dessin', false],
      ['empreintes', 'empreinte', true], ['empreinte', 'empreinte', false]];
    const trouve = types.find(([mot]) => p.includes(mot));
    if (trouve) {
      if (supprimerCreationsDuType(trouve[1], trouve[2])) faites.push('suppression');
    } else if (supprimerSelectionOuDerniere()) faites.push('suppression');
  }
  if (!veutSupprimer) si(['etoile','etoiles'], faireEtoiles, 'pluie d\'étoiles');
  if (!veutSupprimer) si(['anneau'], faireAnneau, 'anneau de lumière');
  if (!veutSupprimer) si(['boule', 'sphere'], faireSphere, 'boule magique');
  if (!veutSupprimer) si(['porte'], () => $('#porte').click(), 'porte de lumière');
  if (!veutSupprimer) si(['repere'], () => $('#repere').click(), 'repère');
  si(['plus grand', 'agrandi'], () => { $('#scale').value = Math.min(250, +$('#scale').value + 40); appliquerTaille(); }, 'plus grand');
  si(['plus petit', 'retreci'], () => { $('#scale').value = Math.max(30, +$('#scale').value - 40); appliquerTaille(); }, 'plus petit');
  si(['plus de lumiere', 'plus clair'], () => { $('#bright').value = Math.min(200, +$('#bright').value + 30); appliquerFiltre(); }, 'plus de lumière');
  si(['couleur'], () => { $('#hue').value = Math.round(Math.random() * 360); appliquerFiltre(); }, 'nouvelle couleur');
  si(['musique', 'son'], () => { if (!audio) $('#sound').click(); }, 'musique douce');
  si(['voyage', 'tourne tout seul', 'cinema'], () => { if (!voyage) $('#tour').click(); }, 'voyage cinéma');
  si(['temps', '4d', 'lecture'], () => { if (!tempsLecture) $('#temps-lecture').click(); }, 'le temps 4D');
  si(['photo'], () => $('#photo').click(), 'photo gardée');
  si(['tout remettre', 'recommence'], () => $('#reset').click(), 'tout remis comme avant');
  const mot = phraseBrute.match(/(?:ecris?|écris|ecrire|écrire)\s+(.+)/i) || phraseBrute.match(/mot\s+(.+)/i);
  if (mot) { poserMot(mot[1].trim()); faites.push('ton mot'); }
  if (faites.length) dire('Fait : ' + faites.join(', ') + '.');
  else dire('Je n\'ai pas compris. Essaie : « nuit dorée et étoiles », « plus grand », « ciel du soir », « écris Montpellier ».');
  return faites;
}
$('#commande-ok').onclick = () => {
  const v = $('#commande').value.trim();
  if (v) comprendre(v);
};
$('#commande').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') $('#commande-ok').click();
});
// ----- Barre de saisie du bas, comme une conversation : rien au milieu -----
function envoyerSaisie() {
  const v = $('#saisie-texte').value.trim();
  if (!v) { dire('Écris ta demande, par exemple « nuit dorée et étoiles ».'); return; }
  $('#commande').value = v;
  $('#saisie-texte').value = '';
  comprendre(v);
}
$('#saisie-envoyer').onclick = envoyerSaisie;
$('#saisie-texte').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') envoyerSaisie();
});
$('#saisie-plus').onclick = () => $('#capturer-fichier').click();
$('#saisie-voix').onclick = () => $('#voix').click();
$('#voix').onclick = () => {
  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Reco) {
    montrerErreur('Ton navigateur ne sait pas écouter ici. Écris ta demande juste en dessous, ça marche pareil.');
    return;
  }
  const reco = new Reco();
  reco.lang = 'fr-FR';
  reco.interimResults = false;
  dire('Je t\'écoute… dis par exemple « nuit dorée et étoiles ».');
  reco.onresult = (e) => {
    const dit = e.results[0][0].transcript;
    $('#commande').value = dit;
    comprendre(dit);
  };
  reco.onerror = () => dire('Je n\'ai pas entendu. Réessaie, ou écris ta demande.');
  reco.start();
};

// ----- Dessiner au doigt, puis poser le dessin en lumière 3D -----
const croquis = $('#croquis');
const cx = croquis.getContext('2d');
cx.lineWidth = 7; cx.lineCap = 'round'; cx.strokeStyle = '#ffc766';
let pointsDessin = [];
let traitsDessin = [];
let dessine = false;
function pointCroquis(e) {
  const r = croquis.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - r.left) / r.width, y: (t.clientY - r.top) / r.height };
}
function debutDessin(e) {
  e.preventDefault(); dessine = true;
  const p = pointCroquis(e); pointsDessin.push(p); traitsDessin.push([p]);
  cx.beginPath(); cx.moveTo(p.x * croquis.width, p.y * croquis.height);
}
function bougeDessin(e) {
  if (!dessine) return;
  e.preventDefault();
  const p = pointCroquis(e); pointsDessin.push(p);
  traitsDessin[traitsDessin.length - 1]?.push(p);
  cx.lineTo(p.x * croquis.width, p.y * croquis.height); cx.stroke();
}
croquis.addEventListener('pointerdown', debutDessin);
croquis.addEventListener('pointermove', bougeDessin);
addEventListener('pointerup', () => { dessine = false; });
$('#croquis-effacer').onclick = () => {
  cx.clearRect(0, 0, croquis.width, croquis.height);
  pointsDessin = []; traitsDessin = [];
  dire('Dessin effacé.');
};
$('#croquis-3d').onclick = () => {
  if (pointsDessin.length < 3) { dire('Dessine d\'abord quelque chose dans le cadre, avec ton doigt.'); return; }
  const points3d = pointsDessin.map((p) => new THREE.Vector3(
    (p.x - 0.5) * 3.2, (0.5 - p.y) * 1.8, Math.sin(p.x * 6) * 0.25));
  const tube = new THREE.Group();
  for (const trait of traitsDessin.filter((t) => t.length > 1)) {
    const pts = trait.map((p) => new THREE.Vector3(
      (p.x - 0.5) * 3.2, (0.5 - p.y) * 1.8, Math.sin(p.x * 6) * 0.25));
    tube.add(new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),
        Math.min(pts.length * 2, 300), 0.025, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc766 })));
  }
  cx.clearRect(0, 0, croquis.width, croquis.height);
  pointsDessin = []; traitsDessin = [];
  tube.position.copy(controls.target);
  poserCreation('dessin', tube, 'Ton dessin est en lumière dans la scène. Tourne autour !');
};

// ----- Modèles métier en un toucher -----
const MODELES = {
  boutique: { ciel: 'midi', effet: 'none', mot: 'Bienvenue', objets: ['anneau'], sat: 140, bright: 115,
    dit: 'Modèle Boutique : lumière claire, mot de bienvenue. Charge ton lieu, puis partage le lien.' },
  hotel: { ciel: 'crepuscule', effet: 'gold', mot: 'Bienvenue chez vous', objets: ['etoiles'], sat: 130, bright: 105,
    dit: 'Modèle Hôtel : soir doré, étoiles, ambiance douce.' },
  restaurant: { ciel: 'nuit', effet: 'gold', mot: 'À table !', objets: ['anneau', 'etoiles'], sat: 150, bright: 110,
    dit: 'Modèle Restaurant : nuit dorée, anneau de lumière.' },
  patrimoine: { ciel: 'aube', effet: 'none', mot: 'Montpellier', objets: ['repere'], sat: 110, bright: 100,
    dit: 'Modèle Lieu à visiter : matin doux, repère posé.' },
  reseaux: { ciel: 'nuit', effet: 'thermal', mot: 'PRISME', objets: ['etoiles', 'sphere'], sat: 190, bright: 115,
    dit: 'Modèle Réseaux sociaux : couleurs fortes. Filme 6 secondes, poste la vidéo.' },
};
document.querySelectorAll('[data-modele]').forEach((b) => {
  b.onclick = () => {
    const m = MODELES[b.dataset.modele];
    choisirCiel(m.ciel); choisirEffet(m.effet);
    $('#sat').value = m.sat; $('#bright').value = m.bright; appliquerFiltre();
    poserMot(m.mot);
    m.objets.forEach((o) => {
      if (o === 'anneau') faireAnneau();
      if (o === 'etoiles') faireEtoiles();
      if (o === 'sphere') faireSphere();
      if (o === 'repere') $('#repere').click();
    });
    if (!voyage) $('#tour').click();
    dire(m.dit);
  };
});
let spectacleFait = false;
function spectacle() {
  choisirCiel('crepuscule');
  if (!spectacleFait) { faireEtoiles(); faireAnneau(); spectacleFait = true; }
  if (!voyage) $('#tour').click();
  if (!tempsLecture) $('#temps-lecture').click();
  if (!audio) $('#sound').click();
  dire('Spectacle : ciel du soir, étoiles, anneau de lumière, le temps qui passe et la musique douce. Tourne autour, filme 6 secondes dans Partager.');
}
$('#presentation').onclick = () => {
  document.body.classList.add('presentation');
  if (!voyage) $('#tour').click();
  dire('Présentation : touche l\'écran pour faire revenir les boutons.');
};
let ignorerToucherJusqua = 0;
renderer.domElement.addEventListener('pointerdown', () => {
  if (document.body.classList.contains('presentation')) {
    document.body.classList.remove('presentation');
    ignorerToucherJusqua = performance.now() + 600;
    dire('Boutons revenus. La présentation est finie.');
  }
});

// ----- Partager la scène vivante par lien -----
function etatScene() {
  return {
    ciel: cielActuel,
    effet: Object.keys(EFFETS).find((k) => EFFETS[k] === effetActuel) || 'none',
    hue: +$('#hue').value, sat: +$('#sat').value, bright: +$('#bright').value,
    scale: +$('#scale').value, mot: ($('#text').value || '').slice(0, 40),
    creations: creationsNoms.filter((n) => ['anneau','etoiles','sphere','porte','repere','mot'].includes(n)).slice(-12),
  };
}
function lienScene() {
  const code = btoa(unescape(encodeURIComponent(JSON.stringify(etatScene()))));
  return location.origin + location.pathname + '#scene=' + code;
}
function appliquerEtat(e) {
  if (!e || typeof e !== 'object') return;
  if (CIELS[e.ciel]) choisirCiel(e.ciel);
  if (EFFETS[e.effet] !== undefined) choisirEffet(e.effet);
  ['hue', 'sat', 'bright', 'scale'].forEach((id) => {
    if (isFinite(e[id])) $('#' + id).value = e[id];
  });
  appliquerFiltre(); appliquerTaille();
  if (e.mot) poserMot(String(e.mot));
  (Array.isArray(e.creations) ? e.creations : []).forEach((nom) => {
    if (nom === 'anneau') faireAnneau();
    if (nom === 'etoiles') faireEtoiles();
    if (nom === 'sphere') faireSphere();
    if (nom === 'porte') $('#porte').click();
    if (nom === 'repere') $('#repere').click();
  });
  dire('Scène partagée ouverte : quelqu\'un t\'a envoyé son lieu vivant. Glisse pour tourner.');
}
function lireLienScene() {
  const m = location.hash.match(/#scene=([A-Za-z0-9+/=]+)/);
  if (!m) return;
  try {
    appliquerEtat(JSON.parse(decodeURIComponent(escape(atob(m[1])))));
  } catch (_) { dire('Ce lien de scène est abîmé. Demande un nouveau lien.'); }
}
$('#partager-lien').onclick = async () => {
  const lien = lienScene();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'PRISME — entre dans ma scène 3D', text: 'Ouvre ce lien et tourne dans mon lieu en 3D :', url: lien });
      dire('Lien partagé.');
      return;
    } catch (_) { /* annulé : on propose la copie */ }
  }
  await copierTexte(lien, 'Lien copié. Colle-le à qui tu veux.');
};
async function copierTexte(texte, message) {
  try { await navigator.clipboard.writeText(texte); dire(message); }
  catch (_) { montrerErreur('La copie automatique a échoué. Voici le texte à copier : ' + texte); }
}
$('#copier-lien').onclick = () => copierTexte(lienScene(), 'Lien copié. Colle-le à qui tu veux.');
$('#copier-offre').onclick = () => copierTexte(
  'Bonjour, je crée des vitrines 3D vivantes pour les lieux de Montpellier : je filme votre lieu avec un téléphone, il devient une scène 3D où vos clients tournent au doigt, avec une vidéo pour vos réseaux et un lien pour votre site. Sans caméra coûteuse, sans abonnement forcé. Je peux vous montrer une démonstration sur mon téléphone, en 2 minutes. — Lhassan, PRISME',
  'Message client copié. Colle-le où tu veux, à un professionnel.');

// ----- Galerie des photos gardées (session) -----
const galeriePhotos = [];
function ajouterGalerie(url) {
  galeriePhotos.unshift(url);
  const g = $('#galerie');
  g.innerHTML = '';
  galeriePhotos.slice(0, 8).forEach((u, i) => {
    const img = document.createElement('img');
    img.src = u; img.alt = 'Photo PRISME ' + (i + 1);
    img.title = 'Touche pour télécharger';
    img.onclick = () => telecharger(u, 'prisme-photo.png');
    g.appendChild(img);
  });
}


window.__prismeGalerie = ajouterGalerie;


// La vidéo transformée vit dans la scène 3D, écran de cinéma réel.
let ecranVideoScene = null;
window.__prismeVideoDansScene = (videoEl) => {
  if (ecranVideoScene) { creations.remove(ecranVideoScene); liberer(ecranVideoScene); ecranVideoScene = null; }
  const texture = new THREE.VideoTexture(videoEl);
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.colorSpace = THREE.SRGBColorSpace;
  const ratio = videoEl.videoWidth && videoEl.videoHeight
    ? videoEl.videoWidth / videoEl.videoHeight : 16 / 9;
  const ecran = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4 / ratio),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  ecran.position.copy(controls.target).add(new THREE.Vector3(0, 0.4, 0));
  ecran.userData.nomCreation = 'video';
  const pose = ajouterObjet(ecran, 'Ta vidéo est dans la scène 3D.');
  if (pose) { ecranVideoScene = ecran; creationsNoms.push('video'); videoEl.play().catch(() => {}); }
  return pose;
};


// ---------- Charger — TOUT est accepté ----------
// Un seul bouton. Photo, vidéo, musique, lieu en 3D, PDF, texte, lien :
// PRISME reconnaît le fichier et ouvre le bon endroit tout seul.
// Plus jamais de refus sec : même un fichier inconnu devient quelque chose.
let musiqueChargee = null;
let niveauMusique = 0;

const EXT = {
  photo: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'avif', 'heic', 'heif', 'tif', 'tiff'],
  video: ['mp4', 'webm', 'mov', 'm4v', 'mkv', 'avi'],
  musique: ['mp3', 'wav', 'ogg', 'oga', 'm4a', 'aac', 'flac', 'opus'],
  lieu3d: ['spz', 'ply', 'splat', 'ksplat', 'sog', 'asog'],
  objet3d: ['glb', 'gltf', 'obj', 'stl'],
  texte: ['txt', 'md', 'csv', 'json', 'srt', 'vtt', 'log', 'xml', 'html', 'htm'],
};
function extension(nom) {
  const m = String(nom || '').toLowerCase().match(/\.([a-z0-9]+)$/);
  return m ? m[1] : '';
}
async function typeDuFichier(f) {
  const ext = extension(f.name);
  // Le contenu d'abord : un MP4 renommé .png reste une vidéo.
  try {
    const tete = new Uint8Array(await f.slice(0, 16).arrayBuffer());
    const txt = String.fromCharCode(...tete);
    if (tete[0] === 0x89 && txt.slice(1, 4) === 'PNG') return 'photo';
    if (tete[0] === 0xff && tete[1] === 0xd8) return 'photo';
    if (txt.startsWith('GIF')) return 'photo';
    if (txt.startsWith('RIFF') && txt.slice(8, 12) === 'WEBP') return 'photo';
    if (txt.startsWith('RIFF') && txt.slice(8, 12) === 'WAVE') return 'musique';
    if (txt.startsWith('%PDF')) return 'pdf';
    if (txt.startsWith('glTF')) return 'objet3d';
    if (txt.startsWith('ID3') || (tete[0] === 0xff && (tete[1] & 0xe0) === 0xe0)) return 'musique';
    if (txt.slice(4, 8) === 'ftyp') return 'video';
    if (tete[0] === 0x1a && tete[1] === 0x45) return 'video';
    if (txt.startsWith('PK')) return 'archive';
  } catch (_) { /* on continue, en douceur */ }
  for (const [type, liste] of Object.entries(EXT)) if (liste.includes(ext)) return type;
  if (ext === 'pdf') return 'pdf';
  if (['docx', 'xlsx', 'pptx', 'zip'].includes(ext)) return 'archive';
  const mime = f.type || '';
  if (mime.startsWith('image/')) return 'photo';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'musique';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('text/')) return 'texte';
  return 'inconnu';
}


// ----- Photo → scène vivante : relief de lumière -----
// Honnête : la profondeur est estimée d'après la lumière de la photo.
// Ce n'est pas une vraie capture 3D du lieu, et PRISME le dit.
function photoEnRelief(img, nom) {
  const groupe = new THREE.Group();
  const ratio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  let largeur = 3.2, hauteur = 3.2 / ratio;
  if (hauteur > 3.6) { hauteur = 3.6; largeur = 3.6 * ratio; }
  let pointsFaits = false;
  try {
    const cols = 240;
    const lignes = Math.max(40, Math.min(320, Math.round(cols / ratio)));
    const toile = document.createElement('canvas');
    toile.width = cols; toile.height = lignes;
    const x = toile.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, cols, lignes);
    const pixels = x.getImageData(0, 0, cols, lignes).data;
    const n = cols * lignes;
    const positions = new Float32Array(n * 3);
    const couleurs = new Float32Array(n * 3);
    let i = 0;
    for (let ly = 0; ly < lignes; ly++) {
      for (let lx = 0; lx < cols; lx++, i++) {
        const p = (ly * cols + lx) * 4;
        const r = pixels[p] / 255, g = pixels[p + 1] / 255, b = pixels[p + 2] / 255;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const saturation = Math.max(r, g, b) - Math.min(r, g, b);
        positions[i * 3] = (lx / cols - 0.5) * largeur;
        positions[i * 3 + 1] = (0.5 - ly / lignes) * hauteur;
        positions[i * 3 + 2] = (lum - 0.5) * 0.75 + saturation * 0.22;
        couleurs[i * 3] = Math.min(r * 1.12, 1);
        couleurs[i * 3 + 1] = Math.min(g * 1.12, 1);
        couleurs[i * 3 + 2] = Math.min(b * 1.12, 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    groupe.add(new THREE.Points(geo, new THREE.PointsMaterial({
      size: 0.02, vertexColors: true, transparent: true, opacity: 1,
    })));
    pointsFaits = true;
  } catch (_) { /* photo protégée par son site : on la pose en image */ }
  // La vraie photo derrière le relief, pour la reconnaître tout de suite.
  if (img.dataset && img.dataset.sansCors) {
    // Image sans autorisation CORS : interdite en texture WebGL, on garde
    // les points si lisibles, sinon on le dit honnêtement.
    if (!pointsFaits) { fichierInconnu(nom, 'Cette photo en ligne est protégée : charge le fichier depuis ton téléphone, elle deviendra relief 3D.'); return; }
  }
  const texture = (img.dataset && img.dataset.sansCors) ? null : new THREE.Texture(img);
  if (texture) {
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;
    const fond = new THREE.Mesh(
      new THREE.PlaneGeometry(largeur, hauteur),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: pointsFaits ? 0.22 : 1 }));
    fond.position.z = -0.42;
    groupe.add(fond);
  }
  if (photoVivante) {
    creations.remove(photoVivante);
    photoVivante.children.forEach((o) => { o.geometry?.dispose?.(); o.material?.map?.dispose?.(); o.material?.dispose?.(); });
  }
  constellation.visible = false;
  groupe.position.copy(controls.target);
  MAISON.cible.copy(controls.target);
  MAISON.camera.set(controls.target.x, controls.target.y + 0.25, controls.target.z + Math.max(3.6, largeur / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) * 1.15));
  photoVivante = groupe;
  poserCreation('photo', groupe, '');
  camera.position.set(controls.target.x, controls.target.y + 0.25, controls.target.z + Math.max(3.6, largeur / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) * 1.15));
  ajouterSansChangerDePage('photo', 'Ta photo « ' + nom + ' »', 'explorer',
    'Ta photo « ' + nom + ' » est ajoutée, vivante : relief de lumière qui respire, tourne autour avec ton doigt. Honnête : la profondeur est estimée d\'après la lumière, ce n\'est pas une vraie capture 3D du lieu.');
}
function chargerPhoto(src, nom) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => photoEnRelief(img, nom);
  img.onerror = () => {
    const img2 = new Image();
    img2.dataset.sansCors = '1';
    img2.onload = () => photoEnRelief(img2, nom);
    img2.onerror = () => fichierInconnu(nom,
      'Je n\'ai pas pu ouvrir cette photo ici (format rare sur ce téléphone).');
    img2.src = src;
  };
  img.src = src;
}

// ----- Texte / PDF / document → texte qui flotte dans la scène -----
function poserTexteLong(texte, nom) {
  const propre = String(texte || '').replace(/\s+/g, ' ').trim().slice(0, 420);
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 640;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(5,9,20,0.82)';
  x.beginPath(); if (x.roundRect) x.roundRect(8, 8, 1008, 624, 36); else x.rect(8, 8, 1008, 624); x.fill();
  x.strokeStyle = '#ffc766'; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#ffc766';
  x.font = 'bold 44px sans-serif'; x.textAlign = 'center';
  x.fillText(String(nom).slice(0, 34), 512, 76, 940);
  x.fillStyle = '#ffffff';
  x.font = '38px sans-serif'; x.textAlign = 'left';
  const mots = (propre || 'Je n\'ai pas trouvé de mots lisibles dans ce fichier, mais son nom flotte ici, en lumière.').split(' ');
  let ligne = '', ly = 150;
  for (const mot of mots) {
    if (x.measureText(ligne + ' ' + mot).width > 920 && ligne) {
      x.fillText(ligne, 52, ly); ligne = mot; ly += 52;
      if (ly > 590) { ligne += ' …'; break; }
    } else ligne = ligne ? ligne + ' ' + mot : mot;
  }
  if (ligne && ly <= 640) x.fillText(ligne, 52, ly);
  const texture = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
  sp.scale.set(3.1, 1.94, 1);
  sp.position.copy(controls.target).add(new THREE.Vector3(0, 0.55, 0));
  poserCreation('texte', sp, '');
  ajouterSansChangerDePage('texte', '« ' + nom + ' »', 'sculpter',
    '« ' + nom + ' » est ajouté et flotte dans ta création. Tourne autour, prends une photo.');
}
async function decompresser(octets, format) {
  const flux = new Blob([octets]).stream()
    .pipeThrough(new DecompressionStream(format));
  const lecteur = flux.getReader();
  const morceaux = []; let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    total += value.length;
    if (total > 30 * 1024 * 1024) { await lecteur.cancel().catch(() => {}); throw new Error('trop gros une fois ouvert'); }
    morceaux.push(value);
  }
  const sortie = new Uint8Array(total); let pos = 0;
  for (const m of morceaux) { sortie.set(m, pos); pos += m.length; }
  return sortie;
}
async function texteDuPdf(f) {
  const octets = new Uint8Array(await f.arrayBuffer());
  const brut = new TextDecoder('latin1').decode(octets);
  const morceaux = [];
  const lireOperateurs = (s) => {
    for (const m of s.matchAll(/\((?:\\.|[^\\()])*\)\s*(?:Tj|'|")/g)) morceaux.push(m[0]);
    for (const m of s.matchAll(/\[((?:\\.|[^\]])*)\]\s*TJ/g)) {
      for (const t of m[1].matchAll(/\((?:\\.|[^\\()])*\)/g)) morceaux.push(t[0]);
    }
    for (const m of s.matchAll(/<([0-9A-Fa-f\s]{4,})>\s*Tj/g)) {
      const hex = m[1].replace(/\s/g, '');
      let t = '';
      for (let i = 0; i + 3 < hex.length; i += 4) {
        const code = parseInt(hex.slice(i, i + 4), 16);
        if (code > 31 && code < 0xd800) t += String.fromCharCode(code);
      }
      if (t.trim()) morceaux.push('(' + t + ')');
    }
  };
  lireOperateurs(brut);
  for (const m of brut.matchAll(/stream\r?\n/g)) {
    const debut = m.index + m[0].length;
    const fin = brut.indexOf('endstream', debut);
    if (fin < 0) continue;
    let donnees = octets.slice(debut, fin);
    while (donnees.length && (donnees[donnees.length - 1] === 10 || donnees[donnees.length - 1] === 13)) {
      donnees = donnees.slice(0, -1);
    }
    for (const format of ['deflate', 'deflate-raw']) {
      try {
        const clair = await decompresser(donnees, format);
        lireOperateurs(new TextDecoder('latin1').decode(clair));
        break;
      } catch (_) { /* autre format */ }
    }
    if (morceaux.join('').length > 3000) break;
  }
  return morceaux
    .map((m) => m.slice(1, m.lastIndexOf(')'))
      .replace(/\\([()\\])/g, '$1')
      .replace(/\\n/g, ' ').replace(/\\r/g, ' ')
      .replace(/\\(\d{3})/g, (_, o) => String.fromCharCode(parseInt(o, 8))))
    .join(' ')
    .replace(/[^\p{L}\p{N}\s.,;:!?'"’«»()\-–—]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}
async function texteArchive(f) {
  // Document Word, tableur, présentation, ou archive : on lit dedans, en local.
  const octets = new Uint8Array(await f.arrayBuffer());
  const vue = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
  const noms = [];
  const textes = [];
  let pos = 0;
  while (pos + 30 < octets.length && vue.getUint32(pos, true) === 0x04034b50) {
    const methode = vue.getUint16(pos + 8, true);
    const tailleComp = vue.getUint32(pos + 18, true);
    const nomLen = vue.getUint16(pos + 26, true);
    const extraLen = vue.getUint16(pos + 28, true);
    const nom = new TextDecoder().decode(octets.slice(pos + 30, pos + 30 + nomLen));
    const debut = pos + 30 + nomLen + extraLen;
    noms.push(nom);
    const utile = /(document\.xml|sharedStrings\.xml|slide\d+\.xml)$/.test(nom);
    if (utile && tailleComp > 0 && tailleComp < 20 * 1024 * 1024) {
      try {
        const donnees = octets.slice(debut, debut + tailleComp);
        const clair = methode === 8 ? await decompresser(donnees, 'deflate-raw') : donnees;
        const xml = new TextDecoder().decode(clair);
        textes.push(xml.replace(/<[^>]+>/g, ' '));
      } catch (_) { /* morceau illisible, on continue */ }
    }
    if (tailleComp === 0 && methode !== 0) break;
    pos = debut + tailleComp;
  }
  const texte = textes.join(' ').replace(/\s+/g, ' ').trim();
  if (texte) return texte;
  if (noms.length) return 'Dans cette archive : ' + noms.slice(0, 14).join(', ') +
    '. Décompresse-la sur ton téléphone, puis charge le fichier que tu veux : photo, vidéo, musique, tout est accepté.';
  return '';
}

// ----- Musique → ambiance qui déforme la scène -----
function arreterMusiqueChargee() {
  if (!musiqueChargee) return;
  const m = musiqueChargee; musiqueChargee = null;
  m.element.pause();
  m.element.removeAttribute('src'); m.element.load?.();
  if (m.ctx) m.ctx.close().catch(() => {});
  niveauMusique = 0; facteurMusique = 1;
  creations.scale.setScalar(facteurTaille);
  appliquerTemps();
  $('#musique-stop').hidden = true;
}
function chargerMusique(src, nom) {
  arreterMusiqueChargee();
  const element = new Audio();
  element.loop = true;
  element.crossOrigin = 'anonymous';
  element.src = src;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const source = ctx.createMediaElementSource(element);
    const analyseur = ctx.createAnalyser();
    analyseur.fftSize = 256;
    source.connect(analyseur);
    analyseur.connect(ctx.destination);
    musiqueChargee = { element, ctx, analyseur };
  } catch (_) {
    // Sans analyseur, la musique joue quand même et reste arrêtable.
    musiqueChargee = { element, ctx: null, analyseur: null };
    ctx.close().catch(() => {});
  }
  element.onerror = () => {
    if (musiqueChargee && musiqueChargee.element === element) arreterMusiqueChargee();
    dire('Je n\'ai pas pu lire cette musique ici (format rare sur ce téléphone). Essaie un MP3 ou un WAV : tout est accepté.');
  };
  ctx.resume?.().catch(() => {});
  element.play().catch(() => {
    // Sans CORS, WebAudio rendrait silence : nouvel élément direct, sans analyseur.
    const direct = new Audio(src); direct.loop = true;
    musiqueChargee = { element: direct, ctx: null, analyseur: null };
    return direct.play();
  }).then(() => {
    $('#musique-stop').hidden = false;
    ajouterSansChangerDePage('musique', 'Ta musique « ' + nom + ' »', 'ambiance',
      'Ta musique « ' + nom + ' » est ajoutée : elle joue sur ta création et la fait respirer.');
  }).catch(() => {
    dire('Ta musique « ' + nom + ' » est prête. Touche l\'écran une fois, puis recharge-la : le téléphone demande un toucher avant le son.');
  });
}
$('#musique-stop').onclick = () => { arreterMusiqueChargee(); dire('Musique arrêtée. La scène respire doucement, comme avant.'); };

// ----- Objet 3D (GLB, OBJ, STL) → Explorer -----
function montrerObjet3d(objet, nom, animations) {
  if (modeleCharge) { scene.remove(modeleCharge); }
  const boite = new THREE.Box3().setFromObject(objet);
  const centre = boite.getCenter(new THREE.Vector3());
  const taille = boite.getSize(new THREE.Vector3()).length() || 1;
  objet.position.sub(centre);
  const groupe = new THREE.Group();
  groupe.add(objet);
  const echelle = 3 / taille;
  groupe.scale.setScalar(echelle);
  groupe.userData.echelleBase = echelle;
  groupe.position.copy(controls.target);
  scene.add(groupe);
  if (window.__prismeCoupeActive) appliquerCoupe();
  modeleCharge = groupe;
  constellation.visible = false;
  melangeurAnim = null;
  if (animations && animations.length) {
    melangeurAnim = new THREE.AnimationMixer(objet);
    animations.forEach((a) => melangeurAnim.clipAction(a).play());
  }
  camera.position.set(controls.target.x, controls.target.y + 0.6, controls.target.z + Math.max(4, 3 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) * 1.15));
  ajouterSansChangerDePage('objet 3D', 'Ton objet 3D « ' + nom + ' »', 'explorer',
    'Ton objet 3D « ' + nom + ' » est ajouté à ta création. Glisse pour tourner, pince pour zoomer.');
}
async function chargerObjet3d(src, nom) {
  const ext = extension(nom);
  const echec = () => fichierInconnu(nom, 'Je n\'ai pas pu ouvrir cet objet 3D ici.');
  try {
    if (ext === 'obj') {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      new OBJLoader().load(src, (o) => montrerObjet3d(o, nom), undefined, echec);
    } else if (ext === 'stl') {
      const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
      new STLLoader().load(src, (geo) => {
        geo.computeVertexNormals();
        montrerObjet3d(new THREE.Mesh(geo,
          new THREE.MeshNormalMaterial()), nom);
      }, undefined, echec);
    } else {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      new GLTFLoader().load(src,
        (g) => montrerObjet3d(g.scene, nom, g.animations), undefined, echec);
    }
  } catch (_) { echec(); }
}

// ----- Fichier inconnu : jamais un refus sec, toujours quelque chose -----
function fichierInconnu(nom, raison) {
  poserTexteLong((raison || 'Je ne sais pas encore ouvrir ce type de fichier.') +
    ' Mais regarde : son nom flotte en lumière dans ta scène. Essaie aussi une photo, une vidéo, une musique ou un PDF : tout est accepté.', nom);
  faireEtoiles();
}

// ----- Le routeur : chaque fichier ouvre le bon endroit, tout seul -----
async function routerFichier(f) {
  if (!f) return;
  if (f.size === 0) {
    fichierInconnu(f.name, 'Ce fichier est vide, il n\'y a rien dedans.');
    return;
  }
  if (extension(f.name) === '4dgs') {
    fichierInconnu(f.name, 'Format .4dgs reconnu, lecteur pas encore prêt ici : je ne simule pas. Charge la vidéo ou le lieu .ply/.splat en attendant.');
    return;
  }
  const type = await typeDuFichier(f);
  const limiteType = ['pdf','archive','texte'].includes(type) ? 50 * 1024 * 1024 : TAILLE_MAX;
  if (f.size > limiteType && type !== 'video') {
    fichierInconnu(f.name, 'Ce fichier est très gros (' + Math.round(f.size / 1024 / 1024) + ' Mo) pour ton téléphone. Une version plus légère marchera.');
    return;
  }
  dire('Je regarde « ' + f.name + ' »…');
  if (type === 'photo') {
    chargerPhoto(URL.createObjectURL(f), f.name);
  } else if (type === 'video') {
    if (f.size > 800 * 1024 * 1024) dire('Très grosse vidéo (' + Math.round(f.size / 1024 / 1024) + ' Mo) : je la lis en direct sans la copier, le téléphone peut chauffer. Une version plus courte sera plus douce.');
    const url = URL.createObjectURL(f);
    if (moduleActuel === 'temps') {
      noterCreation('matière', 'Ta vidéo « ' + f.name + ' » en matière du temps', 'temps');
      window.__prismeVideoPauseDouce?.();
      window.__prismeChargerMatiere?.(url, 'Ta vidéo « ' + f.name + ' »');
    } else {
      // Ajoutée à l'atelier, sans changer de page : panneau fermé pour la
      // voir en plein centre, réglages dans Vidéo en bas quand tu veux.
      noterCreation('vidéo', 'Ta vidéo « ' + f.name + ' »', 'video');
      fermerPanneau();
      window.__prismeChargerVideo?.(url,
        'Ta vidéo « ' + f.name + ' » est là, transformée en direct. Elle reste quand tu ajoutes autre chose.');
    }
  } else if (type === 'musique') {
    chargerMusique(URL.createObjectURL(f), f.name);
  } else if (type === 'lieu3d') {
    if (f.size > TAILLE_MAX) {
      fichierInconnu(f.name, 'Ce lieu 3D est très gros (' + Math.round(f.size / 1024 / 1024) +
        ' Mo) pour ton téléphone. Crée une version plus légère, puis recharge-la.');
      return;
    }
    if (urlObjet) URL.revokeObjectURL(urlObjet);
    urlObjet = URL.createObjectURL(f);
    charger(urlObjet, 'ton lieu « ' + f.name + ' »', true);
  } else if (type === 'objet3d') {
    chargerObjet3d(URL.createObjectURL(f), f.name);
  } else if (type === 'pdf') {
    let texte = '';
    try { texte = await texteDuPdf(f); } catch (_) { /* texte vide, message doux */ }
    poserTexteLong(texte, f.name);
  } else if (type === 'archive') {
    let texte = '';
    try { texte = await texteArchive(f); } catch (_) { /* message doux */ }
    poserTexteLong(texte, f.name);
  } else if (type === 'texte') {
    let texte = await f.text().catch(() => '');
    if (extension(f.name).startsWith('htm')) texte = texte.replace(/<[^>]+>/g, ' ');
    poserTexteLong(texte, f.name);
  } else {
    fichierInconnu(f.name);
  }
}
async function routerLien(u) {
  const plateforme = window.__prismeLienPlateforme?.(u);
  if (plateforme) {
    dire(plateforme + ' bloque l\'ouverture directe, et je ne contourne pas leurs règles. Solution légale et gratuite : si c\'est TA vidéo ou TA photo, télécharge-la depuis ' +
      plateforme + ', puis touche « Charger — tout est accepté ».');
    return;
  }
  if (!/^https?:\/\//i.test(u)) {
    poserTexteLong(u, 'Ton texte');
    return;
  }
  const chemin = u.split(/[?#]/)[0];
  const ext = extension(chemin);
  let nom = chemin.split('/').pop() || 'lien';
  try { nom = decodeURIComponent(nom); } catch (_) { /* nom brut gardé */ }
  for (const [type, liste] of Object.entries(EXT)) {
    if (!liste.includes(ext)) continue;
    if (type === 'photo') return chargerPhoto(u, nom);
    if (type === 'video') {
      noterCreation('vidéo', 'La vidéo du lien', 'video');
      fermerPanneau();
      return window.__prismeChargerVideo?.(u, 'Vidéo du lien, transformée en direct. Elle reste quand tu ajoutes autre chose.');
    }
    if (type === 'musique') return chargerMusique(u, nom);
    if (type === 'lieu3d') {
      return charger(u, 'le lieu du lien « ' + nom + ' »', true);
    }
    if (type === 'objet3d') return chargerObjet3d(u, nom);
    if (type === 'texte') break;
  }
  // Lien sans type clair, PDF, texte : on essaie de le lire, en douceur.
  try {
    dire('J\'ouvre ton lien…');
    // Lien fourni par l'utilisateur : sans identifiants, avec limite de
    // temps et de taille, pour ne jamais bloquer ni saturer le telephone.
    const controleur = new AbortController();
    const minuteurLien = setTimeout(() => controleur.abort(), 30000);
    let reponse;
    try {
      reponse = await fetch(u, { credentials: 'omit', signal: controleur.signal });
    } finally { clearTimeout(minuteurLien); }
    if (!reponse.ok) throw new Error('lien');
    const tailleAnnoncee = Number(reponse.headers.get('content-length') || 0);
    if (tailleAnnoncee > TAILLE_MAX) throw new Error('trop gros');
    const blob = await reponse.blob();
    if (blob.size > TAILLE_MAX) throw new Error('trop gros');
    await routerFichier(new File([blob], nom, { type: blob.type }));
  } catch (_) {
    fichierInconnu(nom, 'Ce lien ne veut pas s\'ouvrir ici (son site bloque, ou le wifi). Télécharge le fichier, puis charge-le : tout est accepté.');
  }
}

// ----- Un seul bouton, partout pareil, + glisser-déposer + coller -----
const entreeTout = $('#tout-fichier');
function ouvrirChargeur() { $('#aide').hidden = true; document.body.classList.remove('aide-ouverte'); synchroniserNavigation(); entreeTout.click(); }
['capturer-fichier', 'explorer-charger', 'video-charger',
 'matiere-charger', 'ambiance-charger'].forEach((id) => {
  const b = document.getElementById(id);
  if (b) b.onclick = ouvrirChargeur;
});
$('#capturer-camera').onclick = () => { $('#aide').hidden = true; document.body.classList.remove('aide-ouverte'); $('#camera-fichier').click(); };
$('#camera-fichier').onchange = async (e) => {
  const f = e.target.files?.[0];
  e.target.value = '';
  if (f) await routerFichier(f);
};
entreeTout.onchange = async (e) => {
  const fichiers = [...(e.target.files || [])];
  e.target.value = '';
  for (const f of fichiers) await routerFichier(f);
  if (fichiers.length > 1) {
    dire(fichiers.length + ' fichiers traités un par un. Deux du même type : le dernier remplace l\'ancien.');
  }
};
$('#tout-lien-ok').onclick = () => {
  const u = ($('#tout-lien').value || '').trim();
  if (u) routerLien(u);
  else dire('Colle d\'abord un lien, ou touche « Charger — tout est accepté ».');
};
$('#video-matiere').onclick = () => {
  const derniere = window.__prismeDerniereVideo?.();
  if (!derniere) { dire('Charge d\'abord une vidéo, puis reviens ici.'); return; }
  // Même vidéo, autre vue : fond gardé en pause douce, matière par-dessus.
  // Retour ou Vidéo en bas retrouve la vidéo exactement.
  window.__prismeVideoPauseDouce?.();
  noterCreation('matière', 'Ta vidéo en matière du temps', 'temps');
  pileRetour.push({ module: 'video' }); // Retour revient vraiment à Vidéo
  ouvrirModule('temps');
  window.__prismeChargerMatiere?.(derniere.src, derniere.nom);
};
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', async (e) => {
  e.preventDefault();
  $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
  for (const f of e.dataTransfer?.files || []) await routerFichier(f);
});
addEventListener('paste', async (e) => {
  if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName || '')) return;
  const fichiers = [...(e.clipboardData?.files || [])];
  if (fichiers.length) {
    $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
    for (const f of fichiers) await routerFichier(f);
    return;
  }
  const texte = e.clipboardData?.getData('text')?.trim();
  if (texte) { $('#aide').hidden = true; document.body.classList.remove('aide-ouverte'); routerLien(texte); }
});


// ---------- Boucle ----------
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
const horloge = new THREE.Clock();
let dernierInstant = 0;
let lenteur = 0;
renderer.setAnimationLoop(() => {
  const t = horloge.getElapsedTime();
  const delta = Math.min(t - dernierInstant, 0.1);
  dernierInstant = t;
  if (tempsLecture) {
    tempsActuel = (tempsActuel + delta * vitesseTemps) % DUREE_TEMPS;
    appliquerTemps();
  }
  if (voyage) {
    const centre = controls.target;
    const rayon = Math.max(camera.position.distanceTo(centre), 1.5);
    voyageAngle += delta / 4;
    const angle = voyageAngle;
    camera.position.set(
      centre.x + Math.sin(angle) * rayon,
      centre.y + Math.sin(t / 2.2) * rayon * 0.12 + rayon * 0.15,
      centre.z + Math.cos(angle) * rayon);
    camera.lookAt(centre);
  } else {
    controls.update();
  }
  veillerSurLaScene();
  majEmpreintes(t);
  jouerVoixAncrees(t);
  majPlanCoupe();
  creations.rotation.y = Math.sin(t / 6) * 0.04;
  if (constellation.visible && !mouvementReduit) constellation.rotation.y = t * 0.07;
  // Batterie : si le téléphone rame, on baisse la finesse tout seul.
  if (delta > 0.05 && ratioPixels > 1.5) {
    lenteur += delta;
    if (lenteur > 4) {
      lenteur = 0;
      ratioPixels = Math.max(1.5, ratioPixels - 0.25);
      renderer.setPixelRatio(ratioPixels);
      dire('Je baisse un peu la finesse pour garder ton téléphone fluide et ta batterie.');
    }
  } else lenteur = Math.max(0, lenteur - delta);
  if (melangeurAnim) melangeurAnim.update(delta);
  if (photoVivante && photoVivante.visible) {
    photoVivante.rotation.y = Math.sin(t / 3) * (0.16 + niveauMusique * 0.5);
    const pts = photoVivante.children[0];
    if (pts) pts.material.size = 0.02 + Math.sin(t * 1.6) * 0.004 + niveauMusique * 0.035;
  }
  if (musiqueChargee && musiqueChargee.analyseur) {
    const donnees = new Uint8Array(musiqueChargee.analyseur.frequencyBinCount);
    musiqueChargee.analyseur.getByteFrequencyData(donnees);
    let somme = 0;
    for (let i = 0; i < donnees.length; i++) somme += donnees[i];
    niveauMusique = somme / donnees.length / 255;
    facteurMusique = 1 + niveauMusique * 0.22;
    creations.scale.setScalar(facteurTaille * (1 + niveauMusique * 0.07));
    appliquerTemps();
  }
  renderer.render(scene, camera);
});

if ('serviceWorker' in navigator) {
  // Nouvelle version : on la cherche tout de suite, sans cache, et quand elle
  // prend la main on recharge une seule fois pour ne jamais rester bloqué
  // sur une ancienne version.
  const avaitUnControleur = !!navigator.serviceWorker.controller;
  let rechargeFaite = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!avaitUnControleur || rechargeFaite) return;
    rechargeFaite = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
    .then((reg) => {
      reg.update().catch(() => {});
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) reg.update().catch(() => {});
      });
    }).catch(() => {});
}

$('#aide').hidden = true; fermerPanneau();
appliquerFiltre();
lireLienScene();
brancherGardien();
brancherEmpreintes();
brancherVoixAncree();
brancherCoupe();
restaurerMemoire();
// Scène d'ouverture : le vrai papillon 3D (fichier d'exemple officiel
// Spark, World Labs), chargé tout seul. Un lien partagé garde la priorité.
if (!location.hash.includes('#scene=')) {
  setTimeout(() => { if (!splat && !creationUtilisateur) charger(SAMPLE_URL, SAMPLE_NAME, false, { ouverture: true }); }, 500);
}
if (!location.hash.includes('#scene=')) {
  dire('Prêt. Touche + Charger pour ta photo ou ta vidéo, ou Outils pour créer.');
}
// Partagé vers PRISME depuis une autre application : on ouvre ce qui arrive.
try {
  const params = new URLSearchParams(location.search);
  const recu = params.get('lien') || params.get('url') || params.get('texte') || params.get('text');
  if (recu) {
    $('#aide').hidden = true; document.body.classList.remove('aide-ouverte');
    const lienTrouve = recu.match(/https?:\/\/\S+/);
    routerLien(lienTrouve ? lienTrouve[0] : recu);
  }
} catch (_) { /* rien de partagé, démarrage normal */ }

// ============================================================
// RECONSTRUCTION — fondations neuves, pensées d'abord.
// Trois piliers qui n'existaient pas : le Gardien (la scène ne se
// perd jamais), les Empreintes de lumière (l'invention PRISME :
// ton doigt laisse une trace dans le temps, qui rejoue en boucle),
// la Mémoire (PRISME se souvient de ta scène, sur ton téléphone).
// ============================================================

function brancherGardien() {
  document.querySelector('#maison').onclick = () => retrouverMaScene(true);
  const reduire = document.querySelector('#reduire');
  reduire.onclick = () => {
    const plein = document.body.classList.toggle('plein-cadre');
    reduire.setAttribute('aria-pressed', String(plein));
    const lib = reduire.querySelector('.libelle'); if (lib) lib.textContent = plein ? 'Boutons' : 'Écran';
    dire(plein ? 'La scène en plein cadre. Touche-la : elle répond à ton doigt.'
               : 'Les boutons sont revenus.');
  };
}

// ----- Empreintes de lumière : toucher le vide crée, ne détruit plus -----
const empreintes = [];
const groupeEmpreintes = new THREE.Group();
scene.add(groupeEmpreintes);
window.__prismeGroupeEmpreintes = groupeEmpreintes;
function poserEmpreinte(point, phase) {
  if (empreintes.length >= 24) {
    const vieille = empreintes.shift();
    groupeEmpreintes.remove(vieille.anneau);
    liberer(vieille.anneau);
  }
  const anneau = new THREE.Mesh(
    new THREE.RingGeometry(0.09, 0.115, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true,
      opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  anneau.position.copy(point);
  groupeEmpreintes.add(anneau);
  const empreinte = { anneau, point: point.clone(), phase: phase ?? tempsActuel,
    naissance: performance.now() / 1000 };
  empreintes.push(empreinte);
  selectionnerCreation({ type: 'empreinte', empreinte }, false);
  sauverMemoire();
}
function majEmpreintes() {
  const maintenant = performance.now() / 1000;
  for (const e of empreintes) {
    e.anneau.lookAt(camera.position);
    // Chaque empreinte rejoue toutes les 12 secondes : ton geste devient
    // une boucle de lumière. Même horloge que la naissance, âge positif.
    const age = ((maintenant - e.naissance) % DUREE_TEMPS + DUREE_TEMPS) % DUREE_TEMPS;
    if (age < 1.8) {
      const k = age / 1.8;
      e.anneau.scale.setScalar(1 + k * 7);
      e.anneau.material.opacity = 0.95 * (1 - k);
    } else {
      e.anneau.scale.setScalar(1);
      e.anneau.material.opacity = 0.28; // la trace reste, douce, visible
    }
  }
}
function brancherEmpreintes() {
  let depart = null, dernierToucher = 0;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => {
    depart = { x: e.clientX, y: e.clientY, t: performance.now() };
  });
  el.addEventListener('pointerup', (e) => {
    if (performance.now() < ignorerToucherJusqua) { depart = null; return; }
    if (!depart) return;
    const dist = Math.hypot(e.clientX - depart.x, e.clientY - depart.y);
    const duree = performance.now() - depart.t;
    depart = null;
    if (dist > 12 || duree > 350) return; // c'était un glissement : tourner
    const maintenant = performance.now();
    if (maintenant - dernierToucher < 380) { // double toucher : retrouver
      dernierToucher = 0;
      retrouverMaScene(true);
      return;
    }
    dernierToucher = maintenant;
    const touchee = chercherCreationTouchee(e.clientX, e.clientY);
    if (touchee) {
      fermerPanneau();
      ouvrirTiroir(false);
      selectionnerCreation(touchee.type === 'empreinte'
        ? { type: 'empreinte', empreinte: touchee.empreinte }
        : { type: 'objet', objet: touchee.objet });
      return;
    }
    // Le point touché, projeté dans la scène, devient une empreinte.
    const ndc = new THREE.Vector2(
      (e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    const rayon = new THREE.Raycaster();
    rayon.setFromCamera(ndc, camera);
    const plan = new THREE.Plane(new THREE.Vector3(0, 0, 1), -controls.target.z);
    const point = new THREE.Vector3();
    if (rayon.ray.intersectPlane(plan, point)) {
      poserEmpreinte(point);
      dire('Empreinte de lumière posée : elle rejoue toutes les 12 secondes. Pour l\'enlever : touche Supprimer en bas.');
    }
  });
}

// ----- Mémoire : PRISME se souvient, sans compte, sans envoi -----
let memoirePrete = false;
function sauverMemoire() {
  if (!memoirePrete) return;
  try {
    localStorage.setItem('prisme-memoire-v1', JSON.stringify({
      etat: etatScene(), module: moduleActuel,
      empreintes: empreintes.map((e) => ({
        x: +e.point.x.toFixed(3), y: +e.point.y.toFixed(3),
        z: +e.point.z.toFixed(3), phase: e.phase })),
      quand: Date.now(),
    }));
  } catch (_) { /* stockage plein ou privé : PRISME continue */ }
}
function restaurerMemoire() {
  setInterval(sauverMemoire, 8000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) sauverMemoire();
  });
  if (location.hash.includes('#scene=')) { memoirePrete = true; return; } // le lien partagé d'abord
  try {
    const brut = localStorage.getItem('prisme-memoire-v1');
    if (!brut) return;
    const m = JSON.parse(brut);
    if (m.etat) appliquerEtat(m.etat);
    (m.empreintes || []).slice(-24).forEach((e) =>
      poserEmpreinte(new THREE.Vector3(e.x, e.y, e.z), e.phase));
    // Centre vide au démarrage : aucun panneau rouvert tout seul.
    dire('PRISME se souvient de ta scène : couleurs, ciel, créations et empreintes de lumière sont revenus. Tout est resté sur ton téléphone.');
  } catch (_) { /* mémoire abîmée : on repart proprement */ }
  memoirePrete = true; // seulement après restauration : rien n'est écrasé
}

// ----- Voix ancrées : le son accroché à un point de l'espace et du temps -----
// Recherche licences vérifiées : Web Audio natif (PannerNode HRTF), zéro
// librairie, zéro modèle, zéro envoi. La voix rejoue avec son empreinte,
// depuis sa direction réelle quand on tourne autour de la scène.
let voixCtx = null;
function brancherVoixAncree() {
  const bouton = document.querySelector('#voix-ancree');
  if (!bouton) return;
  bouton.onclick = async () => {
    const cible = empreintes[empreintes.length - 1];
    if (!cible) {
      dire('Touche d\'abord la scène pour poser une empreinte de lumière, puis pose ta voix dessus.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      montrerErreur('Ton navigateur ne sait pas enregistrer ta voix ici. Essaie avec Chrome, ta scène reste intacte.');
      return;
    }
    let flux;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (_) {
      dire('Micro refusé, rien n\'est cassé. Autorise le micro si tu veux poser ta voix.');
      return;
    }
    const rec = new MediaRecorder(flux);
    const morceaux = [];
    rec.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
    rec.onstop = async () => {
      flux.getTracks().forEach((t) => t.stop());
      bouton.disabled = false;
      bouton.textContent = 'Poser ma voix sur la dernière empreinte';
      try {
        voixCtx = voixCtx || new (window.AudioContext || window.webkitAudioContext)();
        await voixCtx.resume();
        const tampon = await voixCtx.decodeAudioData(
          await new Blob(morceaux).arrayBuffer());
        cible.voix = tampon;
        cible.dernierJeu = -99;
        dire('Ta voix est accrochée à cette empreinte. Tourne autour de la scène : elle vient de là, et rejoue avec le temps.');
      } catch (_) {
        dire('Je n\'ai pas pu garder cette voix. Réessaie, plus près du micro.');
      }
    };
    bouton.disabled = true;
    let reste = 5;
    bouton.textContent = 'Je t\'écoute… ' + reste;
    dire('Parle : ta voix va rester accrochée à cette empreinte de lumière.');
    rec.start();
    const minuteur = setInterval(() => {
      reste -= 1;
      if (reste <= 0) { clearInterval(minuteur); rec.stop(); }
      else bouton.textContent = 'Je t\'écoute… ' + reste;
    }, 1000);
  };
}
function jouerVoixAncrees() {
  const t = performance.now() / 1000;
  if (!voixCtx) return;
  const oreille = voixCtx.listener;
  if (oreille.positionX) {
    oreille.positionX.value = camera.position.x;
    oreille.positionY.value = camera.position.y;
    oreille.positionZ.value = camera.position.z;
    const devant = new THREE.Vector3();
    camera.getWorldDirection(devant);
    oreille.forwardX.value = devant.x;
    oreille.forwardY.value = devant.y;
    oreille.forwardZ.value = devant.z;
    oreille.upX.value = 0; oreille.upY.value = 1; oreille.upZ.value = 0;
  }
  for (const e of empreintes) {
    if (!e.voix) continue;
    const age = ((t - e.naissance) % DUREE_TEMPS + DUREE_TEMPS) % DUREE_TEMPS;
    if (age < 0.25 && t - (e.dernierJeu || -99) > DUREE_TEMPS - 1) {
      e.dernierJeu = t;
      const source = voixCtx.createBufferSource();
      source.buffer = e.voix;
      const panner = voixCtx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 1.2;
      if (panner.positionX) {
        panner.positionX.value = e.point.x;
        panner.positionY.value = e.point.y;
        panner.positionZ.value = e.point.z;
      } else panner.setPosition(e.point.x, e.point.y, e.point.z);
      source.connect(panner).connect(voixCtx.destination);
      source.start();
    }
  }
}

// ----- Clipping : couper la scène au doigt, révéler l'intérieur -----
// Plan de coupe réel du moteur 3D, face à ton regard : le curseur avance
// la lame dans la scène. L'export 3D ne garde que le morceau visible.
renderer.localClippingEnabled = true;
const planCoupe = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
let coupeActive = false, coupeSens = 1, coupeProfondeur = 0;
function appliquerCoupe() {
  const plans = coupeActive ? [planCoupe] : null;
  scene.traverse((o) => {
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    mats.forEach((m) => { m.clippingPlanes = plans; m.clipShadows = true; });
  });
}
function majPlanCoupe() {
  if (!coupeActive) return;
  const regard = new THREE.Vector3();
  camera.getWorldDirection(regard); // de la caméra vers la scène
  const point = controls.target.clone()
    .addScaledVector(regard, coupeProfondeur * 1.6);
  planCoupe.normal.copy(regard).multiplyScalar(coupeSens);
  planCoupe.constant = -planCoupe.normal.dot(point);
}
function brancherCoupe() {
  const bouton = document.querySelector('#coupe');
  bouton.onclick = () => {
    coupeActive = !coupeActive;
    window.__prismeCoupeActive = coupeActive;
    bouton.setAttribute('aria-pressed', String(coupeActive));
    bouton.textContent = coupeActive ? 'Coupe en cours — touche pour arrêter' : 'Commencer à couper';
    majPlanCoupe(); appliquerCoupe();
    dire(coupeActive
      ? 'La lame est dans la scène : glisse « Profondeur de la coupe » pour révéler l\'intérieur.'
      : 'Coupe arrêtée, toute la scène est visible.');
  };
  document.querySelector('#coupe-profondeur').oninput = (e) => {
    coupeProfondeur = e.target.value / 100;
    document.querySelector('#coupe-v').textContent =
      coupeProfondeur === 0 ? 'au centre'
      : coupeProfondeur < 0 ? 'près de toi' : 'au fond';
    if (!coupeActive) bouton.click();
    majPlanCoupe();
  };
  document.querySelector('#coupe-sens').onclick = () => {
    coupeSens *= -1;
    if (!coupeActive) bouton.click();
    majPlanCoupe();
    dire('Tu gardes l\'autre côté de la coupe.');
  };
  document.querySelector('#coupe-tout').onclick = () => {
    coupeActive = false; window.__prismeCoupeActive = false;
    coupeProfondeur = 0; coupeSens = 1;
    document.querySelector('#coupe-profondeur').value = 0;
    bouton.setAttribute('aria-pressed', 'false');
    bouton.textContent = 'Commencer à couper';
    appliquerCoupe();
    dire('↩ Toute la scène est revenue.');
  };
}
