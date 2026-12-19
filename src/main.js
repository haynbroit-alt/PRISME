// PRISME — ton lieu devient 3D.
// Moteur : Spark (MIT, World Labs) + Three.js (MIT). Vrai fichier Gaussian
// Splatting, rien de simulé présenté comme réel. Le fichier de l'utilisateur
// reste sur son téléphone : il n'est jamais envoyé.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SparkRenderer, SplatMesh } from '@sparkjsdev/spark';

const $ = (s) => document.querySelector(s);
const statusEl = $('#status');
const SAMPLE_URL = 'https://sparkjs.dev/assets/splats/butterfly.spz';
const SAMPLE_NAME = "le papillon d'exemple (vraie scène 3D publique Spark)";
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
$('#aide-ok').onclick = () => { $('#aide').hidden = true; };

// ---------- Moteur 3D ----------
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true });
} catch (e) {
  montrerErreur("Ton téléphone n'a pas pu démarrer la 3D (WebGL). Essaie de fermer les autres applications, puis recharge la page.");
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
        ? "Je n'ai pas pu lire ton fichier. Vérifie que c'est bien un fichier 3D (.ply, .spz, .splat, .ksplat ou .sog) exporté par KIRI Engine, puis réessaie."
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

$('#file').onchange = (e) => {
  const f = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const nomBas = f.name.toLowerCase();
  if (!EXTENSIONS.some((ext) => nomBas.endsWith(ext))) {
    montrerErreur('« ' + f.name + ' » n\'est pas un fichier 3D que je sais ouvrir. Il faut un fichier .ply, .spz, .splat, .ksplat ou .sog, par exemple exporté par KIRI Engine.');
    return;
  }
  if (f.size === 0) {
    montrerErreur('Ce fichier est vide. Réexporte-le depuis KIRI Engine, puis réessaie.');
    return;
  }
  if (f.size > TAILLE_MAX) {
    montrerErreur('Ce fichier est trop gros pour ton téléphone (' +
      Math.round(f.size / 1024 / 1024) + ' Mo). Exporte une version plus légère depuis KIRI Engine.');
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
  ajouterObjet(m, 'Anneau de lumière posé. Tourne autour !');
};
$('#sphere').onclick = () => {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 32, 32),
    new THREE.MeshBasicMaterial({ color: 0x2ee6c8, wireframe: true }));
  m.position.copy(controls.target).add(new THREE.Vector3(0.8, 0.5, 0));
  ajouterObjet(m, 'Boule magique posée.');
};
$('#stars').onclick = () => {
  const n = 600;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = (Math.random() - 0.5) * 14;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.035 }));
  p.position.copy(controls.target);
  ajouterObjet(p, "Pluie d'étoiles posée.");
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
  telecharger(c.toDataURL('image/png'), 'prisme-photo.png');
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
