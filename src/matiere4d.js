// PRISME — MATIÈRE-TEMPS : ingénierie maison, avant-gardiste et honnête.
//
// Ce qui existe déjà (vérifié par recherche le 2026-12-19) : la vidéo
// volumétrique multi-caméras + GPU (4DV.ai, Open4DGS, CaptureStudio),
// qui reconstruit un vrai volume depuis plusieurs caméras synchronisées.
// Ce qui est nouveau ICI : une seule vidéo ordinaire, dans le navigateur du
// téléphone, sans serveur, devient une matière vivante où LE TEMPS EST UN
// AXE PHYSIQUE : chaque image passée reste derrière la présente, en couche
// de points colorés. On tourne autour au doigt pendant qu'elle joue, on
// étale ou on écrase le temps, le mouvement creuse la matière, le son la
// déforme. Ce n'est pas une reconstruction volumétrique multi-caméras et
// PRISME ne le prétend pas : c'est une sculpture du temps, réelle, calculée
// image par image depuis ta vraie vidéo. Aucune dépendance nouvelle :
// Three.js MIT + API du navigateur.

import * as THREE from 'three';

const $ = (s) => document.querySelector(s);
let direMinuteur = null;
const dire = (t) => { const s = $('#status'); s.textContent = t;
  s.classList.toggle('visible', !!t); clearTimeout(direMinuteur);
  if (t) direMinuteur = setTimeout(() => s.classList.remove('visible'), 3500); };
const EXEMPLE_BASE = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.';
const EXEMPLE = EXEMPLE_BASE + (((navigator.connection?.downlink ?? 0) < 2.5) ? '240p.vp9.webm' : '480p.vp9.webm'); // wifi inconnu = léger

const LARGEUR = 192, HAUTEUR = 108, PAS = 2;          // échantillonnage
const COUCHES_MAX = 32; // 32 x 130 ms = 4,16 s, couvre tout le curseur                               // images passées gardées
const INTERVALLE = 130;                               // ms entre deux couches

const video = document.createElement('video');
video.playsInline = true;
video.crossOrigin = 'anonymous';
video.loop = true;
video.preload = 'metadata';

const toileEchantillon = document.createElement('canvas');
toileEchantillon.width = LARGEUR;
toileEchantillon.height = HAUTEUR;
const ex = toileEchantillon.getContext('2d', { willReadFrequently: true });

let groupe = null;          // THREE.Group dans la scène PRISME
let couches = [];           // [{ points, naissance }]
let imagePrecedente = null; // luminance précédente, pour le mouvement
let minuteur = null;
let etalement = 1;          // distance entre couches de temps
let profondeur = 1;         // relief par la lumière
let taillePoints = 0.028;
let secondesVisibles = 3;    // sculpter le temps : passé visible
let sonDeforme = false;
let analyseur = null, niveauSon = 0, ctxSon = null;
let urlObjet = null;
let matiereActive = false; // seulement sur action explicite, jamais ressuscitee
let lectureVoulueMatiere = false;

function scene() { return window.__prismeScene; }

function viderCouches() {
  couches.forEach((c) => {
    groupe?.remove(c.points);
    c.points.geometry.dispose();
    c.points.material.dispose();
  });
  couches = []; imagePrecedente = null;
}
function assurerGroupe() {
  const s = scene();
  if (!s) return false;
  if (!groupe) {
    groupe = new THREE.Group();
    groupe.userData.matiere = true;
    groupe.userData.nomCreation = 'matiere';
    groupe.position.copy(s.controls.target);
  }
  if (!groupe.parent) { s.creations.add(groupe); window.__prismeMajBarreCreations?.(); }
  return true;
}

function capturerCouche() {
  if (!matiereActive) return;
  if (video.readyState < 2 || video.paused) return;
  if (!assurerGroupe()) return;
  // Proportions gardées : recadrage centré, jamais d'image écrasée.
  const rv = (video.videoWidth || 16) / (video.videoHeight || 9);
  const rc = LARGEUR / HAUTEUR;
  let sw = video.videoWidth, sh = video.videoHeight, sx = 0, sy = 0;
  if (rv > rc) { sw = sh * rc; sx = (video.videoWidth - sw) / 2; }
  else { sh = sw / rc; sy = (video.videoHeight - sh) / 2; }
  ex.drawImage(video, sx, sy, sw, sh, 0, 0, LARGEUR, HAUTEUR);
  let pixels;
  try {
    pixels = ex.getImageData(0, 0, LARGEUR, HAUTEUR).data;
  } catch (_) {
    arreter();
    dire("Ce lien vidéo bloque la matière du temps (protection du site). Charge le fichier depuis ton téléphone, ça marchera.");
    return;
  }
  const cols = Math.floor(LARGEUR / PAS), lignes = Math.floor(HAUTEUR / PAS);
  const n = cols * lignes;
  // Réserve de couches : on réécrit dans les mêmes tampons, zéro déchet
  // mémoire toutes les 130 ms, le téléphone respire.
  let couche = couches.length >= COUCHES_MAX ? couches.shift() : null;
  const positions = couche ? couche.points.geometry.attributes.position.array : new Float32Array(n * 3);
  const couleurs = couche ? couche.points.geometry.attributes.color.array : new Float32Array(n * 3);
  const luminance = new Float32Array(n);
  let i = 0;
  for (let y = 0; y < lignes; y++) {
    for (let x = 0; x < cols; x++, i++) {
      const p = ((y * PAS) * LARGEUR + x * PAS) * 4;
      let r = pixels[p] / 255, g = pixels[p + 1] / 255, b = pixels[p + 2] / 255;
      // Dessin animé volumétrique : œil doux + couleurs plates arrondies.
      // Avant : une vidéo sombre devenait noire (plancher sans arrondi).
      const plat = (c) => Math.floor(Math.pow(c, 0.82) * 5 + 0.5) / 5;
      r = plat(r); g = plat(g); b = plat(b);
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      luminance[i] = lum;
      const mouvement = imagePrecedente ? Math.abs(lum - imagePrecedente[i]) : 0;
      positions[i * 3] = (x / cols - 0.5) * 3.4;
      positions[i * 3 + 1] = (0.5 - y / lignes) * 1.9;
      // Le relief : la lumière avance, le mouvement creuse, le son déforme.
      positions[i * 3 + 2] = (lum - 0.5) * 0.55 * profondeur
        + mouvement * 2.4
        + (sonDeforme ? Math.sin(x * 0.35 + performance.now() / 140) * niveauSon * 0.5 : 0);
      couleurs[i * 3] = r; couleurs[i * 3 + 1] = g; couleurs[i * 3 + 2] = b;
    }
  }
  imagePrecedente = luminance;
  if (couche) {
    couche.points.geometry.attributes.position.needsUpdate = true;
    couche.points.geometry.attributes.color.needsUpdate = true;
    couche.naissance = performance.now();
    couches.push(couche);
  } else {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    const mat = new THREE.PointsMaterial({
      size: taillePoints, vertexColors: true, transparent: true, opacity: 1,
      depthWrite: false,
    });
    const points = new THREE.Points(geo, mat);
    groupe.add(points);
    couches.push({ points, naissance: performance.now() });
  }
  placerCouches();
}

let pauseDepuis = null;
function placerCouches() {
  // Horloge gelée en pause : la matière ne s'efface plus toute seule.
  const maintenant = pauseDepuis || performance.now();
  couches.forEach((c, idx) => {
    const age = (maintenant - c.naissance) / 1000;
    const rang = couches.length - 1 - idx;
    c.points.position.z = -rang * 0.14 * etalement;
    const visible = age <= secondesVisibles;
    c.points.visible = visible;
    c.points.material.opacity = visible
      ? Math.max(0.12, 1 - (age / Math.max(secondesVisibles, 0.1)) * 0.85)
      : 0;
    c.points.material.size = taillePoints * (1 + rang * 0.02);
  });
}

function boucleSon() {
  if (!analyseur) return;
  const donnees = new Uint8Array(analyseur.frequencyBinCount);
  analyseur.getByteFrequencyData(donnees);
  let somme = 0;
  for (let i = 0; i < donnees.length; i++) somme += donnees[i];
  niveauSon = somme / donnees.length / 255;
  if (sonDeforme) requestAnimationFrame(boucleSon);
}

function demarrer(nom) {
  matiereActive = true;
  lectureVoulueMatiere = true;
  window.__prismeVideoPauseDouce?.(); // un seul son à la fois
  if (!assurerGroupe()) { dire("La scène 3D n'est pas prête."); return; }
  if (pauseDepuis) { // reprise : décaler les naissances, rien ne s'efface
    const decalage = performance.now() - pauseDepuis;
    couches.forEach((c) => { c.naissance += decalage; });
    pauseDepuis = null;
  }
  const b = document.querySelector('#matiere-lecture');
  if (b) b.textContent = 'Pause';
  video.play().catch(() => dire('Touche Lecture pour démarrer.'));
  if (minuteur) clearInterval(minuteur);
  minuteur = setInterval(() => { capturerCouche(); placerCouches(); }, INTERVALLE);
  dire(nom + ' devient matière du temps : le présent devant, le passé derrière en couches de lumière. Tourne autour avec ton doigt pendant qu\'elle joue.');
}
function arreter() {
  video.pause();
  if (!pauseDepuis) pauseDepuis = performance.now();
  if (minuteur) { clearInterval(minuteur); minuteur = null; }
  const b = document.querySelector('#matiere-lecture');
  if (b) b.textContent = 'Lecture';
}
window.__prismeCacherMatiere = arreter;
// ORDRE INTÉRIEUR : quitter Temps n'arrête plus la matière.
// Les couches restent dans la scène ; pause douce seulement quand
// un autre son prend le devant, reprise exacte au retour.
window.__prismeMatiereReste = () => matiereActive && couches.length > 0;
window.__prismeMatiereEnPauseDouce = () => {
  if (matiereActive && !video.paused) { const v = lectureVoulueMatiere; arreter(); lectureVoulueMatiere = v; }
};
window.__prismeMatiereReprendre = () => {
  if (matiereActive && lectureVoulueMatiere && video.paused && couches.length) demarrer('La matière');
};
window.__prismeEffacerMatiere = () => {
  matiereActive = false; lectureVoulueMatiere = false;
  arreter(); viderCouches();
  if (groupe && groupe.parent) groupe.parent.remove(groupe);
};
video.addEventListener('error', () => {
  arreter();
  dire('Je n’ai pas pu lire cette vidéo en matière du temps. Charge le fichier depuis ton téléphone, ou vérifie ton wifi.');
});
video.addEventListener('waiting', () => {
  if (!pauseDepuis) pauseDepuis = performance.now(); // couches vraiment gardées
  if (minuteur) dire('La vidéo arrive… wifi lent, la matière garde ses couches.');
});
video.addEventListener('playing', () => {
  if (pauseDepuis && lectureVoulueMatiere) {
    const decalage = performance.now() - pauseDepuis;
    couches.forEach((c) => { c.naissance += decalage; });
    pauseDepuis = null;
  }
});

// Le bouton « Charger » unique (main.js) envoie ici les vidéos en matière du temps.
window.__prismeChargerMatiere = (src, nom) => {
  viderCouches(); pauseDepuis = null;
  if (groupe) { const sc = scene(); if (sc) groupe.position.copy(sc.controls.target); }
  video.src = src; video.load();
  demarrer(nom);
};
$('#matiere-exemple').onclick = () => {
  viderCouches(); pauseDepuis = null;
  if (groupe) { const sc = scene(); if (sc) groupe.position.copy(sc.controls.target); }
  video.src = EXEMPLE; video.load();
  const sourceExemple = video.src;
  const aller = () => { if (video.src === sourceExemple) { try { video.currentTime = 418; } catch (_) {} } };
  if (video.readyState >= 1) aller();
  else video.addEventListener('loadedmetadata', aller, { once: true });
  demarrer('Le film libre Big Buck Bunny (CC-BY), au moment d\'action');
};
$('#matiere-lecture').onclick = (e) => {
  if (!video.src) { dire('Charge d’abord une vidéo en matière du temps, ou touche Film d’exemple.'); return; }
  if (video.paused) { demarrer('La matière'); }
  else { arreter(); lectureVoulueMatiere = false; dire('Matière en pause : tourne autour du temps figé.'); }
};
$('#matiere-etalement').oninput = (e) => {
  etalement = e.target.value / 100;
  $('#matiere-etalement-v').textContent = etalement < 0.6 ? 'temps écrasé' : etalement > 1.6 ? 'temps très étalé' : 'normal';
  placerCouches();
};
$('#matiere-sculpter').oninput = (e) => {
  secondesVisibles = e.target.value / 10;
  $('#matiere-sculpter-v').textContent = secondesVisibles.toFixed(1).replace('.', ',') + ' s de passé';
  placerCouches();
};
$('#matiere-profondeur').oninput = (e) => {
  profondeur = e.target.value / 100;
  $('#matiere-profondeur-v').textContent = profondeur < 0.6 ? 'plat' : profondeur > 1.6 ? 'très creusé' : 'normal';
};
$('#matiere-taille').oninput = (e) => {
  taillePoints = e.target.value / 1000;
  placerCouches();
};
$('#matiere-son').onclick = (e) => {
  sonDeforme = !sonDeforme;
  e.currentTarget.setAttribute('aria-pressed', String(sonDeforme));
  if (sonDeforme && !analyseur) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      ctxSon = ctx;
      const source = ctx.createMediaElementSource(video);
      analyseur = ctx.createAnalyser();
      analyseur.fftSize = 256;
      source.connect(analyseur);
      analyseur.connect(ctx.destination);
    } catch (_) {
      sonDeforme = false;
      dire("Le son de cette vidéo ne peut pas déformer la matière ici. La matière continue sans lui.");
      return;
    }
  }
  if (sonDeforme) { ctxSon?.resume?.().catch(() => {}); boucleSon(); }
  dire(sonDeforme ? 'Le son déforme la matière : plus c\'est fort, plus elle ondule.' : 'Le son ne déforme plus la matière.');
};
$('#matiere-effacer').onclick = () => {
  arreter();
  matiereActive = false;
  viderCouches();
  dire('Matière effacée. La scène 3D reste.');
};
$('#matiere-photo').onclick = () => {
  const s = scene();
  if (!s) return;
  if (!couches.length) { dire('Charge d\'abord une vidéo en matière du temps.'); return; }
  s.renderer.render(s.scene, s.camera);
  const a = document.createElement('a');
  a.href = s.renderer.domElement.toDataURL('image/png');
  a.download = 'prisme-matiere-4d.png';
  document.body.appendChild(a); a.click(); a.remove();
  dire('Photo de ta matière du temps gardée dans tes téléchargements.');
};
let exportMatiere = false;
$('#matiere-export').onclick = (e) => {
  const s = scene();
  if (!s || exportMatiere) return;
  if (!couches.length) { dire('Charge d\'abord une vidéo en matière du temps.'); return; }
  if (!window.MediaRecorder || !s.renderer.domElement.captureStream) {
    dire("Ton navigateur ne sait pas filmer la matière. Prends une photo à la place.");
    return;
  }
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) { dire('Aucun format vidéo connu ici. Prends une photo.'); return; }
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  const rec = new MediaRecorder(s.renderer.domElement.captureStream(30),
    { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const morceaux = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) morceaux.push(ev.data); };
  const bouton = e.currentTarget;
  rec.onerror = () => {
    exportMatiere = false; bouton.disabled = false;
    bouton.textContent = 'Filmer (6 s)';
    dire("Le filmage a échoué sur ce téléphone. Prends une photo à la place.");
  };
  rec.onstop = () => {
    exportMatiere = false;
    bouton.disabled = false;
    bouton.textContent = 'Filmer (6 s)';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(morceaux, { type }));
    a.download = 'prisme-matiere-4d.' + ext;
    document.body.appendChild(a); a.click(); a.remove();
    dire('Vidéo de ta matière du temps gardée (' + ext.toUpperCase() + ').');
  };
  exportMatiere = true;
  bouton.disabled = true;
  rec.start();
  let reste = 6;
  bouton.textContent = 'Je filme… ' + reste + ' — tourne autour !';
  const minuteurExport = setInterval(() => {
    reste -= 1;
    if (reste <= 0) { clearInterval(minuteurExport); rec.stop(); }
    else bouton.textContent = 'Je filme… ' + reste + ' — tourne autour !';
  }, 1000);
};
