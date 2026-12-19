// PRISME — ton lieu devient 3D.
// Moteur : Spark (MIT, World Labs) + Three.js (MIT). Vrai fichier Gaussian
// Splatting, rien de simulé présenté comme réel. Le fichier de l'utilisateur
// reste sur son téléphone : il n'est jamais envoyé.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';
import './video.js';
import './matiere4d.js';

const $ = (s) => document.querySelector(s);
const statusEl = $('#status');
const SAMPLE_URL = 'https://sparkjs.dev/assets/splats/butterfly.spz';
const SAMPLE_NAME = "le papillon d'exemple, une vraie scène 3D";
const EXTENSIONS = ['.spz', '.ply', '.splat', '.ksplat', '.sog'];
const TAILLE_MAX = 400 * 1024 * 1024; // 400 Mo : au-delà, le téléphone souffre.

function dire(texte) { statusEl.textContent = texte; }

// ---------- Erreurs claires ----------
let derniereAction = null;
function montrerErreur(message, reessayer) {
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

// ---------- Aide du premier écran ----------
function ouvrirModule(nom){document.querySelector('#modes button[data-m="'+nom+'"]')?.click();}
$('#aide-ok').onclick = () => { $('#aide').hidden = true; ouvrirModule('capturer'); };
$('#aide-exemple').onclick = () => { $('#aide').hidden = true; ouvrirModule('explorer'); };
$('#aide-video').onclick = () => { $('#aide').hidden = true; ouvrirModule('video'); };
$('#capturer-fichier').onclick = () => $('#file').click();
$('#animer-voyage').onclick = () => $('#tour').click();
$('#animer-presentation').onclick = () => $('#presentation').click();
// Local d'abord : garder l'application sur le téléphone, mode avion après la 1re ouverture.
navigator.storage?.persist?.().catch(()=>{});
addEventListener('offline',()=>dire('Sans Internet : PRISME continue sur ton téléphone.'));

// ---------- Moteur 3D ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  montrerErreur("Ton téléphone n'a pas pu démarrer la 3D. Essaie de fermer les autres applications, puis recharge la page.");
  throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.domElement.className = 'scene';
document.body.appendChild(renderer.domElement);
window.__prismePret = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050914);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 1000);
camera.position.set(0, 0.4, 3.2);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
scene.add(new SparkRenderer({ renderer }));

const creations = new THREE.Group();
scene.add(creations);
window.__prismeScene = { scene, camera, controls, creations, renderer };

renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  montrerErreur("La 3D s'est arrêtée, le téléphone manquait de mémoire. Ferme les autres applications, puis recharge la page.",
    () => location.reload());
});

// ---------- Chargement honnête, avec pourcentage ----------
let splat = null;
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
    const centre = boite.getCenter(new THREE.Vector3());
    const taille = boite.getSize(new THREE.Vector3()).length();
    if (isFinite(taille) && taille > 0) {
      controls.target.copy(centre);
      camera.position.set(centre.x, centre.y + taille * 0.18, centre.z + taille * 0.85);
      camera.near = Math.max(taille / 1000, 0.01);
      camera.far = taille * 50;
      camera.updateProjectionMatrix();
    }
  } catch (_) { /* la scène reste affichée, cadrage par défaut */ }
}

async function charger(url, nom, estFichierUtilisateur) {
  const numero = ++chargementEnCours;
  montrerChargement(nom);
  dire('Chargement de ' + nom + '…');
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
  try {
    await nouveau.initialized;
  } catch (err) {
    cacherChargement();
    nouveau.dispose?.();
    if (numero !== chargementEnCours) return;
    montrerErreur(
      estFichierUtilisateur
        ? "Je n'ai pas pu lire ton fichier. Vérifie que c'est bien un fichier 3D créé par KIRI Engine, puis réessaie."
        : "Je n'ai pas pu charger la scène d'exemple. C'est sûrement ton wifi : vérifie ta connexion, puis réessaie.",
      () => charger(url, nom, estFichierUtilisateur));
    dire("Le chargement a échoué. Rien n'est cassé, tu peux réessayer.");
    return;
  }
  if (numero !== chargementEnCours) { nouveau.dispose?.(); return; }
  if (splat) { scene.remove(splat); splat.dispose?.(); }
  splat = nouveau;
  scene.add(splat);
  appliquerTaille();
  appliquerTemps();
  cadrer(splat);
  cacherChargement();
  dire('Prêt : ' + nom + '. Glisse pour tourner, pince pour zoomer.');
}

// ---------- Onglets ----------
document.querySelectorAll('#modes button').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('#modes button').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll('#panel section').forEach((s) => {
      s.hidden = s.dataset.s !== b.dataset.m;
    });
  };
});

// ---------- Regarder ----------
$('#sample').onclick = () => charger(SAMPLE_URL, SAMPLE_NAME, false);
lireLienScene();

$('#file').onchange = (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const nomBas = f.name.toLowerCase();
  if (!EXTENSIONS.some((ext) => nomBas.endsWith(ext))) {
    montrerErreur('« ' + f.name + ' » n\'est pas un fichier 3D que je sais ouvrir. Il faut un fichier 3D, par exemple créé par KIRI Engine.');
    return;
  }
  if (f.size === 0) {
    montrerErreur('Ce fichier est vide. Recrée-le depuis KIRI Engine, puis réessaie.');
    return;
  }
  if (f.size > TAILLE_MAX) {
    montrerErreur('Ce fichier est trop gros pour ton téléphone (' +
      Math.round(f.size / 1024 / 1024) + ' Mo). Crée une version plus légère depuis KIRI Engine.');
    return;
  }
  if (urlObjet) URL.revokeObjectURL(urlObjet);
  urlObjet = URL.createObjectURL(f);
  charger(urlObjet, 'ton lieu « ' + f.name + ' »', true);
};

let aLEnvers = true;
$('#flip').onclick = () => {
  if (!splat) { dire("Attends que la scène soit chargée."); return; }
  aLEnvers = !aLEnvers;
  splat.quaternion.set(aLEnvers ? 1 : 0, 0, 0, aLEnvers ? 0 : 1);
  dire(aLEnvers ? 'Scène retournée.' : 'Scène à l\'endroit.');
  cadrer(splat);
};

let voyage = false;
$('#tour').onclick = (e) => {
  voyage = !voyage;
  controls.enabled = !voyage;
  e.currentTarget.textContent = voyage ? '⏸️ Arrêter le voyage' : '🎬 Voyage tout seul';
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
  renderer.domElement.style.filter = (base + ' ' + effetActuel).trim();
  $('#hue-v').textContent = $('#hue').value + '°';
  $('#sat-v').textContent = $('#sat').value + ' %';
  $('#bright-v').textContent = $('#bright').value + ' %';
}
let facteurTaille = 1;
function appliquerTaille() {
  $('#scale-v').textContent = $('#scale').value + ' %';
  facteurTaille = $('#scale').value / 100;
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
  dire('Tout est remis comme avant.');
};

// ---------- Créer ----------
function ajouterObjet(objet, message) {
  if (creations.children.length >= 30) {
    dire("Tu as déjà beaucoup de créations. Efface-les pour recommencer.");
    return;
  }
  objet.userData.naissance = tempsActuel;
  objet.userData.positionDepart = objet.position.clone();
  creations.add(objet);
  dire(message);
}
$('#ring').onclick = () => {
  const m = new THREE.Mesh(
    new THREE.TorusGeometry(1.1, 0.03, 16, 120),
    new THREE.MeshBasicMaterial({ color: 0xffc766 }));
  m.rotation.x = Math.PI / 2.4;
  m.position.copy(controls.target);
  creationsNoms.push('anneau'); ajouterObjet(m, 'Anneau de lumière posé. Tourne autour !');
};
$('#sphere').onclick = () => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0x2ee6c8, wireframe: true }));
  m.position.copy(controls.target).add(new THREE.Vector3(0.8, 0.5, 0));
  creationsNoms.push('sphere'); ajouterObjet(m, 'Boule magique posée.');
};
$('#stars').onclick = () => {
  const n = 600;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 14;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035 }));
  p.position.copy(controls.target);
  creationsNoms.push('etoiles'); ajouterObjet(p, "Pluie d'étoiles posée.");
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
  ajouterObjet(sp, 'Ton mot « ' + texte + ' » est dans la scène.');
};
$('#clearobj').onclick = () => {
  creations.children.slice().forEach((o) => {
    o.geometry?.dispose?.();
    if (o.material) { o.material.map?.dispose?.(); o.material.dispose?.(); }
    creations.remove(o);
  });
  dire('Tes créations sont effacées. La vraie scène reste.');
};

// ---------- Ambiance ----------
const CIELS = { aube: 0x2a1a3a, midi: 0x87b5d9, crepuscule: 0x3a1630, nuit: 0x050914 };
document.querySelectorAll('[data-sky]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-sky]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    scene.background = new THREE.Color(CIELS[b.dataset.sky]);
    dire('Ciel : ' + b.textContent.trim() + '.');
  };
});

let audio = null;
$('#sound').onclick = (e) => {
  if (audio) {
    const a = audio; audio = null;
    a.gain.gain.linearRampToValueAtTime(0, a.ctx.currentTime + 0.6);
    setTimeout(() => a.ctx.close(), 700);
    e.currentTarget.textContent = '🎵 Musique douce';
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
  e.currentTarget.textContent = '⏸️ Arrêter la musique';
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
  rec.onstop = () => {
    enregistrement = false;
    bouton.disabled = false;
    bouton.textContent = '🎥 Filmer 6 secondes';
    telecharger(URL.createObjectURL(new Blob(morceaux, { type })),
      'prisme-video.' + ext);
    dire('Vidéo gardée dans tes téléchargements.');
  };
  enregistrement = true;
  bouton.disabled = true;
  rec.start();
  let reste = 6;
  bouton.textContent = '🔴 Je filme… ' + reste;
  dire('Je filme. Tourne lentement avec ton doigt.');
  const minuteur = setInterval(() => {
    reste -= 1;
    if (reste <= 0) { clearInterval(minuteur); rec.stop(); }
    else bouton.textContent = '🔴 Je filme… ' + reste;
  }, 1000);
};


// ---------- Le Temps 4D : la 3D, plus le temps ----------
// Rapport 4D : temps continu sans images fixes, chaque élément a une
// naissance, une durée et un mouvement ; l'audio spatial est calé sur
// l'horloge de scène. Ici la vraie scène 3D vit sur une horloge de 12 s.
const DUREE_TEMPS = 12;
let tempsActuel = 0;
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
    const v = facteurTaille * (0.82 + 0.18 * courbeNaissance(t)) * respiration;
    splat.scale.set(v, v, v);
    splat.rotation.y = Math.sin(t / 3) * 0.12;
  }
  creations.children.forEach((o) => {
    const age = t - (o.userData.naissance || 0);
    const vivant = age >= 0 && age <= DUREE_TEMPS;
    o.visible = vivant;
    if (vivant && o.userData.positionDepart) {
      o.position.copy(o.userData.positionDepart);
      o.position.y += Math.sin(age * 1.2) * 0.08;
      const echelle = Math.min(age / 0.8, 1);
      o.scale.setScalar(Math.max(echelle, 0.01));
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
  e.currentTarget.textContent = tempsLecture ? '⏸️ Pause du temps' : '▶️ Lecture du temps';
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
  $('#temps-lecture').textContent = '⏸️ Pause du temps';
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
  creationsNoms.push(nom);
  ajouterObjet(objet, message);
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
  scene.background = new THREE.Color(CIELS[nom]);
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
$('#annuler').onclick = () => {
  const dernier = creations.children[creations.children.length - 1];
  if (!dernier) { dire('Rien à annuler.'); return; }
  creations.remove(dernier);
  creationsNoms.pop();
  dire('Dernière création enlevée.');
};

// ----- Parler en français simple : règles locales, honnêtes -----
function comprendre(phraseBrute) {
  const p = ' ' + phraseBrute.toLowerCase().normalize('NFD')
    .replace(/[̀-ͯ]/g, '') + ' ';
  const faites = [];
  const si = (mots, action, nom) => {
    if (mots.some((m) => p.includes(m))) { action(); faites.push(nom); }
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
  si(['nuit'], () => choisirCiel('nuit'), 'ciel de nuit');
  si(['etoile'], faireEtoiles, 'pluie d\'étoiles');
  si(['anneau'], faireAnneau, 'anneau de lumière');
  si(['boule', 'sphere'], faireSphere, 'boule magique');
  si(['porte'], () => $('#porte').click(), 'porte de lumière');
  si(['repere'], () => $('#repere').click(), 'repère');
  si(['plus grand', 'agrandi'], () => { $('#scale').value = Math.min(250, +$('#scale').value + 40); appliquerTaille(); }, 'plus grand');
  si(['plus petit', 'retreci'], () => { $('#scale').value = Math.max(30, +$('#scale').value - 40); appliquerTaille(); }, 'plus petit');
  si(['plus de lumiere', 'plus clair'], () => { $('#bright').value = Math.min(200, +$('#bright').value + 30); appliquerFiltre(); }, 'plus de lumière');
  si(['couleur'], () => { $('#hue').value = Math.round(Math.random() * 360); appliquerFiltre(); }, 'nouvelle couleur');
  si(['musique', 'son'], () => { if (!audio) $('#sound').click(); }, 'musique douce');
  si(['voyage', 'tourne tout seul', 'cinema'], () => { if (!voyage) $('#tour').click(); }, 'voyage cinéma');
  si(['temps', '4d', 'lecture'], () => { if (!tempsLecture) $('#temps-lecture').click(); }, 'le temps 4D');
  si(['photo'], () => $('#photo').click(), 'photo gardée');
  si(['tout remettre', 'recommence'], () => $('#reset').click(), 'tout remis comme avant');
  const mot = phraseBrute.match(/ecris?\s+(.+)/i) || phraseBrute.match(/mot\s+(.+)/i);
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
let dessine = false;
function pointCroquis(e) {
  const r = croquis.getBoundingClientRect();
  const t = e.touches ? e.touches[0] : e;
  return { x: (t.clientX - r.left) / r.width, y: (t.clientY - r.top) / r.height };
}
function debutDessin(e) {
  e.preventDefault(); dessine = true;
  const p = pointCroquis(e); pointsDessin.push(p);
  cx.beginPath(); cx.moveTo(p.x * croquis.width, p.y * croquis.height);
}
function bougeDessin(e) {
  if (!dessine) return;
  e.preventDefault();
  const p = pointCroquis(e); pointsDessin.push(p);
  cx.lineTo(p.x * croquis.width, p.y * croquis.height); cx.stroke();
}
croquis.addEventListener('pointerdown', debutDessin);
croquis.addEventListener('pointermove', bougeDessin);
addEventListener('pointerup', () => { dessine = false; });
$('#croquis-effacer').onclick = () => {
  cx.clearRect(0, 0, croquis.width, croquis.height);
  pointsDessin = [];
  dire('Dessin effacé.');
};
$('#croquis-3d').onclick = () => {
  if (pointsDessin.length < 3) { dire('Dessine d\'abord quelque chose dans le cadre, avec ton doigt.'); return; }
  const points3d = pointsDessin.map((p) => new THREE.Vector3(
    (p.x - 0.5) * 3.2, (0.5 - p.y) * 1.8, Math.sin(p.x * 6) * 0.25));
  const courbe = new THREE.CatmullRomCurve3(points3d);
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(courbe, Math.min(points3d.length * 2, 300), 0.025, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc766 }));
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
$('#presentation').onclick = () => {
  document.body.classList.add('presentation');
  if (!voyage) $('#tour').click();
  dire('');
};
renderer.domElement.addEventListener('pointerdown', () => {
  if (document.body.classList.contains('presentation')) {
    document.body.classList.remove('presentation');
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
    creations: creationsNoms.slice(-12),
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
window.__prismeVideoDansScene = (videoEl) => {
  const texture = new THREE.VideoTexture(videoEl);
  texture.colorSpace = THREE.SRGBColorSpace;
  const ratio = videoEl.videoWidth && videoEl.videoHeight
    ? videoEl.videoWidth / videoEl.videoHeight : 16 / 9;
  const ecran = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 2.4 / ratio),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  ecran.position.copy(controls.target).add(new THREE.Vector3(0, 0.4, 0));
  creationsNoms.push('video');
  ajouterObjet(ecran, 'Ta vidéo est dans la scène 3D.');
  videoEl.play().catch(() => {});
};

// ---------- Boucle ----------
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
const horloge = new THREE.Clock();
let dernierInstant = 0;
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
    const angle = t / 4;
    camera.position.set(
      centre.x + Math.sin(angle) * rayon,
      centre.y + Math.sin(t / 2.2) * rayon * 0.12 + rayon * 0.15,
      centre.z + Math.cos(angle) * rayon);
    camera.lookAt(centre);
  } else {
    controls.update();
  }
  creations.rotation.y = Math.sin(t / 6) * 0.04;
  renderer.render(scene, camera);
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

appliquerFiltre();
charger(SAMPLE_URL, SAMPLE_NAME, false);
lireLienScene();
