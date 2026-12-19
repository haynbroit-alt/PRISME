// PRISME — Studio vidéo : transformer une vidéo en dessin animé, en direct,
// dans le téléphone. Aucun envoi, aucune clé, aucun contournement.
// Moteur : WebGL (shader maison) + MediaRecorder, API gratuites du navigateur.
// Outils distillés PRISME (fabriqués ici, testés le 2026-12-19 sur 5 vraies
// vidéos libres : cinéma, rue sombre, cascade, visage, mouvement rapide) :
//  1. « Œil automatique » : mesure la lumière moyenne, relève les ombres en
//     douceur. Avant, une rue sombre devenait 100 % noire en dessin animé.
//  2. « Zones plates » (Kuwahara distillé) : chaque zone prend la couleur
//     moyenne de son quartier le plus homogène = vrais aplats de dessin
//     animé, contours gardés, bruit de compression effacé.
//  3. Balayage avant/après + parade des effets : le spectacle en un toucher.

const $ = (s) => document.querySelector(s);
let direMinuteur = null;
const dire = (t) => { const s = $('#status'); s.textContent = t;
  s.classList.toggle('visible', !!t); clearTimeout(direMinuteur);
  if (t) direMinuteur = setTimeout(() => s.classList.remove('visible'), 3500); };
const EXEMPLE_BASE = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.';
// Qualite selon le wifi mesure : 240p = 0,41 Mbps, 480p = 1,3 Mbps,
// 720p = 2,26 Mbps (verifie le 2026-12-19). Wifi lent : ca joue quand meme.
function exempleSelonWifi() {
  const debit = navigator.connection && navigator.connection.downlink;
  // Wifi inconnu ou lent (capture Lhassan : vidéo qui n'arrive pas) :
  // on commence léger, ça joue, plutôt que beau mais bloqué.
  if (!debit || debit < 4) return EXEMPLE_BASE + '240p.vp9.webm';
  if (debit > 9) return EXEMPLE_BASE + '720p.vp9.webm';
  return EXEMPLE_BASE + '480p.vp9.webm';
}
const EXEMPLE = exempleSelonWifi();

const video = document.createElement('video');
video.playsInline = true;
video.crossOrigin = 'anonymous';
video.loop = true;
video.preload = 'auto'; // la vidéo arrive avant le toucher Lecture

const toile = document.createElement('canvas');
toile.id = 'video-toile';
toile.hidden = true;
toile.setAttribute('aria-label', 'Ta vidéo transformée');
document.body.appendChild(toile);
const gl = toile.getContext('webgl', { preserveDrawingBuffer: true });

let effet = 'dessin';
let texteFlottant = '';
let urlObjetVideo = null;
let musique = null;

const VERT = `attribute vec2 p; varying vec2 v;
void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = `
precision mediump float;
varying vec2 v;
uniform sampler2D img;
uniform sampler2D masque;
uniform vec2 taille;
uniform float effet;
uniform float temps;
uniform float ratio;
uniform float gain;       // oeil automatique : exposition mesuree
uniform float balayage;   // 0..1 : avant/apres, 1 = tout transforme
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 poster(vec3 c, float n){ return floor(c * (n - 1.0) + 0.5) / (n - 1.0); }
vec3 saturer(vec3 c, float k){ float g = lum(c); return clamp(g + (c - g) * k, 0.0, 1.0); }
vec3 oeil(vec3 c){
  // Exposition filmique douce : ombres relevees, hautes lumieres protegees.
  vec3 o = 1.0 - exp(-c * gain * 1.35);
  float norm = (1.0 - exp(-1.35 * gain));
  return clamp(o / norm * (0.55 + 0.45 / min(gain, 2.0)), 0.0, 1.0);
}
vec3 brut(vec2 u){ return texture2D(img, u).rgb; }
// Zones plates : moyenne + variance d'un quartier 3x3 espace de pas pixels.
void quartier(vec2 u, vec2 centre, vec2 pas, out vec3 moy, out float var){
  vec3 s = vec3(0.0); vec3 s2 = vec3(0.0);
  for (int j = -1; j <= 1; j++)
    for (int i = -1; i <= 1; i++){
      vec3 c = oeil(brut(u + centre + vec2(float(i), float(j)) * pas));
      s += c; s2 += c * c;
    }
  moy = s / 9.0;
  vec3 vv = max(s2 / 9.0 - moy * moy, 0.0);
  var = vv.r + vv.g + vv.b;
}
vec3 zonesPlates(vec2 u, vec2 pas){
  vec3 m0; float v0; quartier(u, vec2(-pas.x, -pas.y) * 1.5, pas, m0, v0);
  vec3 m1; float v1; quartier(u, vec2( pas.x, -pas.y) * 1.5, pas, m1, v1);
  vec3 m2; float v2; quartier(u, vec2(-pas.x,  pas.y) * 1.5, pas, m2, v2);
  vec3 m3; float v3; quartier(u, vec2( pas.x,  pas.y) * 1.5, pas, m3, v3);
  vec3 best = m0; float bv = v0;
  if (v1 < bv) { best = m1; bv = v1; }
  if (v2 < bv) { best = m2; bv = v2; }
  if (v3 < bv) { best = m3; bv = v3; }
  return best;
}
void main(){
  vec2 uv = vec2(v.x, 1.0 - v.y);
  float ecran = taille.x / taille.y;
  float film = ratio;
  vec2 u = uv;
  if (ecran > film) { u.y = (uv.y - 0.5) * film / ecran + 0.5; }
  else { u.x = (uv.x - 0.5) * ecran / film + 0.5; }
  vec2 uOrig = u;
  if (effet > 7.5 && effet < 8.5) { u.x = abs(u.x - 0.5) * 2.0; }
  if (effet > 8.5 && effet < 9.5) {
    vec2 c = u - 0.5;
    float a = atan(c.y, c.x);
    float r = length(c);
    a = abs(mod(a, 1.047) - 0.523);
    u = 0.5 + vec2(cos(a), sin(a)) * r;
  }
  if (effet > 6.5 && effet < 7.5) {
    vec2 grille = vec2(90.0, 160.0);
    u = floor(u * grille) / grille;
  }
  vec3 source = brut(u);
  vec3 c = oeil(source);
  // Pas en pixels de l'image source affichee : zones d'environ 6 px ecran.
  vec2 pas = vec2(2.2 / taille.x, 2.2 / taille.y);
  float bord = 0.0;
  if (effet < 3.5 || effet > 9.5) {
    vec2 e = pas * 1.4;
    float gx = lum(oeil(brut(u + vec2(e.x, 0.0)))) - lum(oeil(brut(u - vec2(e.x, 0.0))));
    float gy = lum(oeil(brut(u + vec2(0.0, e.y)))) - lum(oeil(brut(u - vec2(0.0, e.y))));
    bord = clamp(length(vec2(gx, gy)) * 2.4, 0.0, 1.0);
  }
  if (effet < 0.5) {                                   // normal, juste l'oeil
  } else if (effet < 1.5) {                            // dessin anime
    vec3 plat = saturer(zonesPlates(u, pas), 1.28);
    c = mix(plat, poster(plat, 9.0), 0.28);
    float m = smoothstep(0.20, 0.56, bord) * 0.9;
    c = mix(c, vec3(0.05), m);
  } else if (effet < 2.5) {                            // bande dessinee
    vec3 plat = zonesPlates(u, pas);
    float g = max(lum(plat), 0.01);
    float bandes = floor(g * 5.0 + 0.5) / 5.0;        // bandes de lumiere, teinte gardee
    c = saturer(clamp(plat * (bandes / g), 0.0, 1.0), 1.35);
    vec2 cellule = mod(gl_FragCoord.xy, 7.0) - 3.0;   // trame de points ronde
    c *= 0.92 + 0.08 * step(dot(cellule, cellule), 7.0);
    float m = smoothstep(0.20, 0.56, bord) * 0.9;
    c = mix(c, vec3(0.02), m);
  } else if (effet < 3.5) {                            // peinture
    c = saturer(zonesPlates(u, pas * 1.8), 1.22);
    float m = smoothstep(0.30, 0.66, bord) * 0.55;
    c = mix(c, vec3(0.06), m);
  } else if (effet < 4.5) {                            // noir et blanc cinema
    float g = lum(c);
    g = clamp((g - 0.5) * 1.25 + 0.5, 0.0, 1.0);
    float vignette = 1.0 - 0.45 * pow(length(v - 0.5) * 1.6, 2.0);
    c = vec3(g) * vignette;
  } else if (effet < 5.5) {                            // nuit doree
    c = saturer(c, 1.15);
    c = vec3(c.r * 1.15, c.g * 0.95, c.b * 0.62);
    c += vec3(0.10, 0.06, 0.0) * (1.0 - lum(c));
  } else if (effet < 6.5) {                            // thermique
    float g = lum(c);
    c = mix(vec3(0.05, 0.0, 0.35), vec3(0.9, 0.15, 0.05), smoothstep(0.0, 0.55, g));
    c = mix(c, vec3(1.0, 0.85, 0.2), smoothstep(0.55, 1.0, g));
  } else if (effet < 7.5) {                            // pixel
    c = saturer(poster(c, 8.0), 1.2);
  } else if (effet > 9.5) {                            // personne en dessin, fond vivant
    float pers = texture2D(masque, u).r;
    vec3 plat = saturer(zonesPlates(u, pas), 1.35);
    vec3 dessinPers = mix(plat, poster(plat, 9.0), 0.28);
    dessinPers = mix(dessinPers, vec3(0.05), smoothstep(0.20, 0.56, bord) * 0.9);
    vec3 fond = oeil(brut(u + vec2(pas.x * 6.0, 0.0)) * 0.35
                   + brut(u - vec2(pas.x * 6.0, 0.0)) * 0.35
                   + brut(u + vec2(0.0, pas.y * 6.0)) * 0.15
                   + brut(u - vec2(0.0, pas.y * 6.0)) * 0.15);
    fond = saturer(fond, 1.5) * vec3(0.75, 0.85, 1.15);   // fond nuit bleue
    float halo = smoothstep(0.25, 0.5, pers) * (1.0 - smoothstep(0.5, 0.75, pers));
    c = mix(fond, dessinPers, smoothstep(0.35, 0.65, pers));
    c = mix(c, vec3(1.0, 0.78, 0.4), halo * 0.55);        // contour dore
  } else {                                             // miroir, kaleidoscope
    c = saturer(c, 1.25);
  }
  // Balayage avant/apres du spectacle : l'original a gauche, le dessin a
  // droite, une ligne doree traverse l'ecran.
  if (balayage < 0.999) {
    float front = balayage * 1.15 - 0.075;
    float melange = smoothstep(front - 0.012, front + 0.012, v.x);
    vec3 avant = brut(uOrig);
    c = mix(avant, c, melange);
    float ligne = 1.0 - smoothstep(0.0, 0.006, abs(v.x - front));
    c = mix(c, vec3(1.0, 0.78, 0.4), ligne * 0.9);
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

let programme = null, texture = null, textureMasque = null, uMasque = null, uEffet = null, uTaille = null, uTemps = null, uRatio = null, uGain = null, uBalayage = null;
let gainOeil = 1, balayage = 1, parade = null, boucleSegment = null;
function initGL() {
  if (!gl || programme) return !!programme;
  const compiler = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  programme = gl.createProgram();
  gl.attachShader(programme, compiler(gl.VERTEX_SHADER, VERT));
  gl.attachShader(programme, compiler(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(programme);
  gl.useProgram(programme);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(programme, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  uEffet = gl.getUniformLocation(programme, 'effet');
  uTaille = gl.getUniformLocation(programme, 'taille');
  uTemps = gl.getUniformLocation(programme, 'temps');
  uRatio = gl.getUniformLocation(programme, 'ratio');
  uGain = gl.getUniformLocation(programme, 'gain');
  uBalayage = gl.getUniformLocation(programme, 'balayage');
  uMasque = gl.getUniformLocation(programme, 'masque');
  textureMasque = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, textureMasque);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array([255, 255, 255, 255]));   // sans masque : tout en dessin
  gl.activeTexture(gl.TEXTURE0);
  return true;
}
const EFFETS = { normal: 0, dessin: 1, bd: 2, peinture: 3, cinema: 4, doree: 5, thermique: 6, pixel: 7, miroir: 8, kaleido: 9, personne: 10 };
let ratioFilm = 16 / 9;

let boucleDessin = false;
let echelleQualite = 1, tempsImage = 0, derniereMesureOeil = 0;
const toileOeil = document.createElement('canvas');
toileOeil.width = 32; toileOeil.height = 18;
function mesurerLumiere() {
  // Oeil automatique : lumiere moyenne sur une miniature, 2 fois par seconde.
  try {
    const x = toileOeil.getContext('2d', { willReadFrequently: true });
    x.drawImage(video, 0, 0, 32, 18);
    const d = x.getImageData(0, 0, 32, 18).data;
    let somme = 0;
    for (let i = 0; i < d.length; i += 4) somme += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const moy = somme / (d.length / 4) / 255;
    const cible = Math.min(3.4, Math.max(1, 0.34 / Math.max(moy, 0.01)));
    gainOeil += (cible - gainOeil) * 0.35;   // doux, jamais de saut de lumiere
  } catch (_) { /* lien protege : le repli prend le relais */ }
}
function dessiner() {
  if (toile.hidden) { boucleDessin = false; return; }
  // Seulement quand une vraie image video arrive : batterie et fluidite.
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(dessiner);
  else requestAnimationFrame(dessiner);
  if (!gl || video.readyState < 2) return;
  const debut = performance.now();
  const dpr = Math.min(window.devicePixelRatio || 1, 2) * echelleQualite;
  let w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  const pixelsMax = 1700000;                  // plafond net mais tenable
  if (w * h > pixelsMax) { const k = Math.sqrt(pixelsMax / (w * h)); w = Math.round(w * k); h = Math.round(h * k); }
  if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; gl.viewport(0, 0, w, h); }
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
  } catch (_) {
    repliVideoNormale();
    return;
  }
  if (debut - derniereMesureOeil > 500) { derniereMesureOeil = debut; mesurerLumiere(); }
  gl.uniform1f(uEffet, EFFETS[effet] ?? 1);
  gl.uniform2f(uTaille, w, h);
  gl.uniform1f(uTemps, debut / 1000);
  gl.uniform1f(uRatio, ratioFilm);
  gl.uniform1f(uGain, gainOeil);
  gl.uniform1f(uBalayage, balayage);
  gl.uniform1i(gl.getUniformLocation(programme, 'img'), 0);
  gl.uniform1i(uMasque, 1);
  if (effet === 'personne') majMasque();
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (texteFlottant) dessinerTexte();
  // Qualite adaptative : si le telephone rame, on baisse la finesse en
  // douceur ; si tout va bien, on la remonte. Jamais sous 0,55.
  tempsImage = tempsImage * 0.92 + (performance.now() - debut) * 0.08;
  if (tempsImage > 26 && echelleQualite > 0.55) { echelleQualite = Math.max(0.55, echelleQualite - 0.15); tempsImage = 0; }
  else if (tempsImage > 0 && tempsImage < 9 && echelleQualite < 1) { echelleQualite = Math.min(1, echelleQualite + 0.1); tempsImage = 0; }
}
// Repli honnete : lien sans autorisation de transformation -> la video joue
// quand meme, en normal, au lieu d'un ecran noir.
let repliActif = false;
function repliVideoNormale() {
  if (repliActif) return;
  repliActif = true;
  toile.hidden = true;
  toileTexte.hidden = true;
  video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:1;background:#000';
  document.body.appendChild(video);
  dire('Ce lien laisse regarder mais pas transformer (protection du site). Ta vidéo joue en normal. Pour la transformer, charge le fichier depuis ton téléphone.');
}
function quitterRepli() {
  if (!repliActif) return;
  repliActif = false;
  video.removeAttribute('style');
  video.remove();
}
// Texte flottant : dessiné sur une petite toile posée par-dessus, et brûlé
// dans l'export via la toile de composition.
const toileTexte = document.createElement('canvas');
toileTexte.id = 'video-texte';
toileTexte.hidden = true;
document.body.appendChild(toileTexte);
function dessinerTexte() {
  const w = innerWidth, h = innerHeight;
  if (toileTexte.width !== w || toileTexte.height !== h) { toileTexte.width = w; toileTexte.height = h; }
  const x = toileTexte.getContext('2d');
  x.clearRect(0, 0, w, h);
  const taille = Math.max(30, Math.round(w * 0.085));
  x.font = '800 ' + taille + 'px sans-serif';
  x.textAlign = 'center';
  x.shadowColor = '#000'; x.shadowBlur = 16;
  x.fillStyle = '#ffc766';
  const y = h * 0.30 + Math.sin(performance.now() / 600) * 8;
  x.fillText(texteFlottant, w / 2, y, w * 0.92);
}

function dessinerUneFois() {
  // En pause, requestVideoFrameCallback ne tourne plus : on force une image
  // pour que effet, texte et balayage se voient tout de suite.
  if (toile.hidden || !gl || video.readyState < 2) return;
  const etaitCachee = false;
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    gl.uniform1f(uEffet, EFFETS[effet] ?? 1);
    gl.uniform2f(uTaille, toile.width, toile.height);
    gl.uniform1f(uRatio, ratioFilm);
    gl.uniform1f(uGain, gainOeil);
    gl.uniform1f(uBalayage, balayage);
    gl.uniform1i(uMasque, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (texteFlottant) dessinerTexte();
  } catch (_) { /* image protegee : le repli a deja parle */ }
}
let lectureAvantPause = false;
let videoDansScene = false; // fond | scène 3D : un seul endroit à la fois
function signalerVideoVisible(nouvelle = false) {
  document.body.classList.add('creation-video');
  dispatchEvent(new CustomEvent('prisme-video-visible', { detail: { nouvelle } }));
}
function montrerVideo(nom) {
  videoDansScene = false;
  window.__prismeMatiereEnPauseDouce?.(); // un seul son à la fois
  quitterRepli();
  let glOk = false;
  try { glOk = initGL(); } catch (_) { glOk = false; }
  if (!glOk) { dire("Ton téléphone n'a pas pu démarrer l'image vidéo. Ferme les autres applications, puis réessaie."); return; }
  toile.hidden = false;
  toileTexte.hidden = !texteFlottant;
  document.body.classList.add('mode-video');
  signalerVideoVisible(true); // nouvelle création : ordre clair, couches garées
  lectureAvantPause = true;
  video.play().catch(() => dire('Touche Lecture pour démarrer la vidéo.'));
  if (!boucleDessin) { boucleDessin = true; dessiner(); }
  dire(nom + ' — choisis un effet : dessin animé, bande dessinée, peinture…');
}
window.__prismeCacherVideo = () => cacherVideo();
// Un seul son à la fois : pause douce, image gardée en fond,
// reprise exacte au retour dans Vidéo.
window.__prismeVideoPauseDouce = () => {
  if (!video.paused) lectureAvantPause = true;
  video.pause();
};
window.__prismeEtatVideo = () => ({
  active: !!derniereSourceVideo, visible: !toile.hidden || repliActif,
  lecture: !video.paused, temps: video.currentTime, effet,
  nom: derniereSourceVideo?.nom || null,
});
// ORDRE INTÉRIEUR : changer d'outil ne cache jamais la vidéo.
// Elle reste le fond de la création, les ajouts vivent dessus,
// et revenir dans Vidéo retrouve temps, effet, clip et lecture.
window.__prismeVideoReste = () => {
  if (!derniereSourceVideo || videoDansScene) return false;
  if (repliActif) { signalerVideoVisible(); return true; }
  toile.hidden = false;
  toileTexte.hidden = !texteFlottant;
  document.body.classList.add('mode-video');
  signalerVideoVisible();
  if (!boucleDessin) { boucleDessin = true; dessiner(); }
  dessinerUneFois();
  return true;
};
window.__prismeRemontrerVideo = () => {
  if (!window.__prismeVideoReste()) return;
  if (lectureAvantPause && video.paused) video.play().catch(() => {});
};
function cacherVideo(options = {}) {
  // Seulement sur action explicite (vidéo posée dans la scène 3D).
  // Jamais parce qu'on change de module ou qu'on ajoute quelque chose.
  arreterParade();
  if (!options.garderSegment) boucleSegment = null;
  if (toile.hidden && !repliActif) return;
  lectureAvantPause = options.garderLecture ? true : !video.paused;
  quitterRepli();
  if (!options.garderLecture) video.pause();
  toile.hidden = true;
  toileTexte.hidden = true;
  document.body.classList.remove('mode-video', 'creation-video');
  dispatchEvent(new CustomEvent('prisme-video-cachee'));
}

video.addEventListener('loadedmetadata', () => {
  if (video.videoWidth) ratioFilm = video.videoWidth / video.videoHeight;
  const s = $('#video-curseur');
  if (s && isFinite(video.duration)) s.max = Math.floor(video.duration * 10);
});
video.addEventListener('timeupdate', () => {
  const s = $('#video-curseur');
  if (s && document.activeElement !== s) s.value = Math.floor(video.currentTime * 10);
  const t = $('#video-temps');
  if (t && isFinite(video.duration)) {
    const f = (x) => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
    t.textContent = f(video.currentTime) + ' / ' + f(video.duration);
  }
});
let repliEssayePour = null;
video.addEventListener('error', () => {
  if (toile.hidden && !repliActif) return;
  const srcActuelle = video.currentSrc || video.src;
  if (/^https?:\/\//.test(srcActuelle) && repliEssayePour !== srcActuelle && video.crossOrigin) {
    // Lien sans autorisation de transformation : on reessaie en lecture simple.
    repliEssayePour = srcActuelle;
    video.removeAttribute('crossorigin');
    video.src = srcActuelle;
    video.load();
    repliVideoNormale();
    video.play().catch(() => {});
    return;
  }
  const code = video.error && video.error.code;
  if (code === 3) dire("Cette vidéo est dans un format que ton téléphone ne sait pas lire ici (souvent les vidéos iPhone récentes). Filme en mode compatible, ou convertis-la en MP4, puis recharge-la.");
  else if (code === 2) dire("Le wifi a coupé pendant la vidéo. Vérifie ta connexion, puis touche Lecture.");
  else dire("Je n'ai pas pu lire cette vidéo. Vérifie le lien ou le fichier, puis réessaie.");
});
let attenteAffichee = false;
video.addEventListener('waiting', () => {
  if (toile.hidden || attenteAffichee) return;
  attenteAffichee = true;
  const enLigne = /^https?:\/\//.test(video.currentSrc || video.src || '');
  dire(enLigne
    ? 'La vidéo arrive… je garde la dernière image, ça repart tout seul.'
    : 'La vidéo se prépare… une seconde.');
  // Relance douce si le navigateur reste bloqué en attente.
  setTimeout(() => { if (!video.paused && video.readyState < 3) video.play().catch(() => {}); }, 4000);
});
video.addEventListener('playing', () => { attenteAffichee = false;
  const b = document.querySelector('#video-lecture'); if (b) b.textContent = 'Pause'; });
video.addEventListener('pause', () => { attenteAffichee = false;
  const b = document.querySelector('#video-lecture'); if (b) b.textContent = 'Lecture'; });
video.addEventListener('timeupdate', () => {
  if (boucleSegment && video.currentTime > boucleSegment.fin) video.currentTime = boucleSegment.debut;
});

function chargerSource(src, nom) {
  boucleSegment = null; arreterParade();
  clipDebut = clipFin = null; majClip();
  texteFlottant = ''; // nouvelle création claire : l'ancien texte est garé
  document.querySelector('#clip-boucle')?.setAttribute('aria-pressed', 'false');
  video.crossOrigin = 'anonymous'; // le repli sans CORS ne contamine pas la suite
  repliEssayePour = null;
  video.src = src;
  video.load();
  montrerVideo(nom);
}

// Le bouton « Charger » unique (main.js) envoie ici les vidéos.
let derniereSourceVideo = null;
window.__prismeChargerVideo = (src, nom) => {
  derniereSourceVideo = { src, nom };
  chargerSource(src, nom);
};
window.__prismeDerniereVideo = () => derniereSourceVideo;
$('#video-exemple').onclick = () => window.__prismeSpectacleVideo();

window.__prismeLienPlateforme = (u) => lienPlateforme(u);
function lienPlateforme(u) {
  let hote = '';
  try { hote = new URL(u).hostname.toLowerCase(); } catch (_) { return null; }
  const est = (d) => hote === d || hote.endsWith('.' + d);
  if (est('youtube.com') || est('youtu.be')) return 'YouTube';
  if (est('tiktok.com')) return 'TikTok';
  if (est('instagram.com') || est('facebook.com')) return 'Instagram/Facebook';
  return null;
}
$('#video-lien-ok').onclick = () => {
  const u = ($('#video-lien').value || '').trim();
  if (!u) { dire('Colle d\'abord un lien vidéo.'); return; }
  const plateforme = lienPlateforme(u);
  if (plateforme) {
    dire(plateforme + ' bloque la transformation directe, et je ne contourne pas leurs règles. Solution légale et gratuite : si c\'est TA vidéo, télécharge-la depuis ' +
      plateforme + ' (bouton Télécharger de l\'application), puis touche « Charger ma vidéo ». Sinon, colle un lien direct de fichier .mp4 ou .webm libre.');
    return;
  }
  if (!/^https?:\/\//i.test(u)) { dire('Ce lien ne commence pas par https:// — vérifie-le.'); return; }
  window.__prismeChargerVideo(u, 'Vidéo du lien, transformée en direct');
};


// ---------- Spectacle en un toucher : balayage + parade des effets ----------
function choisirEffet(nom, silencieux) {
  effet = nom;
  document.querySelectorAll('[data-veffet]').forEach((x) =>
    x.setAttribute('aria-pressed', String(x.dataset.veffet === nom)));
  if (!silencieux) dire('Effet : ' + nom + '.');
}
function arreterParade() { if (parade) { clearInterval(parade); parade = null; } balayage = 1; }
function lancerParade() {
  arreterParade();
  const debut = performance.now();
  const ordre = ['dessin', 'bd', 'peinture', 'kaleido', 'dessin'];
  let etape = 0;
  choisirEffet('dessin', true);
  balayage = 0;
  parade = setInterval(() => {
    const t = (performance.now() - debut) / 1000;
    if (t < 2.6) { balayage = Math.min(1, t / 2.6); return; }  // avant -> apres
    balayage = 1;
    const nouvelle = Math.min(ordre.length - 1, Math.floor((t - 2.6) / 3.2));
    if (nouvelle !== etape) {
      etape = nouvelle;
      choisirEffet(ordre[etape], true);
      dire(['Dessin animé', 'Bande dessinée', 'Peinture', 'Kaléidoscope', 'Dessin animé — à toi : charge ta vidéo !'][etape]);
      if (etape === ordre.length - 1) arreterParade();
    }
  }, 50);
}
window.__prismeSpectacleVideo = () => {
  window.__prismeChargerVideo(EXEMPLE,
    'Spectacle : un vrai film libre devient dessin animé sous tes yeux');
  boucleSegment = { debut: 418, fin: 446 };   // le moment d'action du film
  const sourceSpectacle = video.src;
  const aller = () => { if (video.src === sourceSpectacle) { try { video.currentTime = 418; } catch (_) {} } };
  if (video.readyState >= 1) aller();
  else video.addEventListener('loadedmetadata', aller, { once: true });
  lancerParade();
};
const boutonSpectacle = document.getElementById('video-spectacle');
if (boutonSpectacle) boutonSpectacle.onclick = () => {
  if (derniereSourceVideo && !toile.hidden) { boucleSegment = null; lancerParade(); }
  else window.__prismeSpectacleVideo();
};

// ---------- Personne en dessin : MediaPipe, Apache-2.0, charge a la demande ----------
// Rien au demarrage : le moteur (plusieurs Mo) ne descend que si Lhassan
// touche l'effet. Ensuite le navigateur le garde en cache.
let segmenter = null, segmenterEnCours = false, dernierMasque = 0;
const toileMasque = document.createElement('canvas');
async function assurerSegmenter() {
  if (segmenter || segmenterEnCours) return;
  segmenterEnCours = true;
  dire('Je prépare la découpe de la personne (moteur gratuit MediaPipe, une seule fois, gardé ensuite sur ton téléphone)…');
  try {
    const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/vision_bundle.mjs');
    const fichiers = await vision.FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm');
    const modeles = [
      'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
      'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite'];
    let derniereErreur = null;
    for (const modele of modeles) {
      for (const delegate of ['GPU', 'CPU']) {
        try {
          segmenter = await vision.ImageSegmenter.createFromOptions(fichiers, {
            baseOptions: { modelAssetPath: modele, delegate },
            runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false });
          break;
        } catch (e) { derniereErreur = e; }
      }
      if (segmenter) break;
    }
    if (!segmenter) throw derniereErreur || new Error('segmenter');
    if (effet === 'personne') dire('Personne en dessin animé, fond en nuit bleue, contour doré. Filme quelqu\'un !');
  } catch (_) {
    if (effet === 'personne') {
      effet = 'dessin'; choisirEffet('dessin', true);
      dire("La découpe de la personne n'a pas pu se préparer ici (wifi ou téléphone). Le dessin animé continue, rien n'est cassé.");
    }
  } finally { segmenterEnCours = false; }
}
function majMasque() {
  const maintenant = performance.now();
  if (!segmenter || maintenant - dernierMasque < 66 || video.readyState < 2) return;
  dernierMasque = maintenant;
  try {
    segmenter.segmentForVideo(video, maintenant, (resultat) => {
      const masques = resultat && resultat.confidenceMasks;
      if (!masques || !masques.length) return;
      const m = masques.length > 1 ? masques[masques.length - 1] : masques[0];
      const w = m.width, h = m.height;
      const valeurs = m.getAsFloat32Array();
      // Auto-inversion distillee : la personne est plutot au centre.
      let centre = 0, coins = 0, nc = 0, nk = 0;
      for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
        const val = valeurs[y * w + x];
        if (x > w * 0.35 && x < w * 0.65 && y > h * 0.25 && y < h * 0.75) { centre += val; nc++; }
        else if (x < w * 0.15 || x > w * 0.85) { coins += val; nk++; }
      }
      const inverser = nc && nk && (centre / nc) < (coins / nk);
      if (toileMasque.width !== w || toileMasque.height !== h) { toileMasque.width = w; toileMasque.height = h; }
      const ctx = toileMasque.getContext('2d');
      const image = ctx.createImageData(w, h);
      for (let i = 0; i < valeurs.length; i++) {
        const val = inverser ? 1 - valeurs[i] : valeurs[i];
        const o = i * 4, v255 = Math.round(Math.min(1, Math.max(0, val)) * 255);
        image.data[o] = v255; image.data[o + 1] = v255; image.data[o + 2] = v255; image.data[o + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textureMasque);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toileMasque);
      gl.activeTexture(gl.TEXTURE0);
      masques.forEach((x) => { try { x.close(); } catch (_) {} });
    });
  } catch (_) { /* une image ratee ne casse rien */ }
}

document.querySelectorAll('[data-veffet]').forEach((b) => {
  b.onclick = () => {
    arreterParade();
    document.querySelectorAll('[data-veffet]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    effet = b.dataset.veffet;
    if (effet === 'personne') assurerSegmenter();
    if (video.paused) dessinerUneFois();
    if (toile.hidden) dire('Effet prêt : ' + b.textContent.trim() + '. Charge une vidéo pour le voir.');
    else dire('Effet : ' + b.textContent.trim() + '.');
  };
});
$('#video-lecture').onclick = (e) => {
  if (!video.src) { dire('Charge d\'abord une vidéo.'); return; }
  if (video.paused) { lectureAvantPause = true; video.play().catch(() => dire('Touche encore Lecture.')); }
  else { lectureAvantPause = false; video.pause(); }
};
$('#video-curseur').oninput = (e) => { if (video.src && isFinite(video.duration)) video.currentTime = Math.min(e.target.value / 10, video.duration); };
$('#video-boucle').onclick = (e) => {
  video.loop = !video.loop;
  e.currentTarget.setAttribute('aria-pressed', String(video.loop));
  dire(video.loop ? 'Boucle activée : la vidéo recommence toute seule.' : 'Boucle arrêtée.');
};
$('#video-vitesse').oninput = (e) => {
  video.playbackRate = e.target.value / 100;
  $('#video-vitesse-v').textContent = video.playbackRate === 1 ? 'normale'
    : video.playbackRate < 1 ? 'ralenti' : 'accéléré';
};
$('#video-texte-ok').onclick = () => {
  texteFlottant = ($('#video-texte-input').value || '').trim().slice(0, 40);
  toileTexte.hidden = !texteFlottant || toile.hidden;
  if (video.paused) dessinerUneFois();
  dire(texteFlottant ? 'Ton texte flotte sur la vidéo : « ' + texteFlottant + ' ».' : 'Texte enlevé.');
};
$('#video-retour').onclick = () => {
  // Retour = fermer le panneau, pas faire disparaître la vidéo :
  // elle reste le fond, la scène 3D vit dessus, rien n'est perdu.
  dispatchEvent(new CustomEvent('prisme-retour-creation'));
};
$('#video-dans-scene').onclick = () => {
  if (!window.__prismeVideoDansScene) { dire("La scène 3D n'est pas prête."); return; }
  if (!video.src || video.readyState < 2) { dire('Charge d’abord une vidéo, puis mets-la dans la scène.'); return; }
  const pose = window.__prismeVideoDansScene(video);
  if (!pose) return;
  videoDansScene = true;
  cacherVideo({ garderLecture: true, garderSegment: true });
  dire('Ta vidéo vit maintenant dans la scène 3D, comme un écran de cinéma. Tourne autour !');
};

// Musique générée douce, par-dessus la vidéo (le son d'origine reste).
$('#video-musique').onclick = (e) => {
  if (musique) {
    const m = musique; musique = null;
    m.gain.gain.linearRampToValueAtTime(0, m.ctx.currentTime + 0.5);
    setTimeout(() => m.ctx.close(), 600);
    e.currentTarget.lastChild.textContent = ' Musique douce générée';
    return;
  }
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.gain.linearRampToValueAtTime(0.04, ctx.currentTime + 1);
  const dest = ctx.createMediaStreamDestination();
  gain.connect(ctx.destination); gain.connect(dest);
  [261.63, 329.63, 392, 523.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = freq;
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) { pan.pan.value = -0.6 + i * 0.4; osc.connect(pan); pan.connect(gain); }
    else osc.connect(gain);
    osc.start();
  });
  ctx.resume().catch(() => {});
  musique = { ctx, gain, dest };
  e.currentTarget.lastChild.textContent = ' Arrêter la musique';
  dire('Musique générée en direct, par-dessus ta vidéo.');
};

function telecharger(url, nom) {
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
}
function toileComposee() {
  const c = document.createElement('canvas');
  const k = Math.min(1, 1440 / Math.max(toile.width, toile.height));
  c.width = Math.round(toile.width * k); c.height = Math.round(toile.height * k);
  const x = c.getContext('2d');
  x.drawImage(toile, 0, 0, c.width, c.height);
  if (texteFlottant && !toileTexte.hidden) x.drawImage(toileTexte, 0, 0, c.width, c.height);
  x.font = 'bold ' + Math.max(24, Math.round(c.width * 0.03)) + 'px sans-serif';
  x.textAlign = 'right'; x.shadowColor = '#000'; x.shadowBlur = 10;
  x.fillStyle = '#ffc766';
  x.fillText('PRISME', c.width - 24, c.height - 24);
  return c;
}
$('#video-photo').onclick = () => {
  if (toile.hidden || video.readyState < 2) { dire('Charge d\'abord une vidéo et attends la première image.'); return; }
  toileComposee().toBlob((blob) => {
    if (!blob) { dire("La photo a échoué. Réessaie."); return; }
    telecharger(URL.createObjectURL(blob), 'prisme-video-photo.jpg');
    dire('Photo de ta vidéo transformée, gardée dans tes téléchargements.');
  }, 'image/jpeg', 0.92);
};

let clipDebut = null, clipFin = null;
const fmtClip = (x) => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
function majClip() {
  const el = document.querySelector('#clip-etat');
  if (el) el.textContent = clipDebut === null
    ? 'Clip : aucun morceau choisi. Va au meilleur moment, touche « Début du clip », puis « Fin du clip ».'
    : 'Ton clip : de ' + fmtClip(clipDebut) + ' à ' + (clipFin === null ? 'la fin' : fmtClip(clipFin)) +
      (clipFin !== null ? ' (' + Math.max(1, Math.round(clipFin - clipDebut)) + ' s)' : '') + '.';
}
document.querySelector('#clip-debut').onclick = () => {
  clipDebut = video.currentTime;
  if (clipFin !== null && clipFin <= clipDebut) {
    clipFin = null; boucleSegment = null;
    document.querySelector('#clip-boucle')?.setAttribute('aria-pressed', 'false');
  }
  if (clipDebut !== null && clipFin !== null) boucleSegment = { debut: clipDebut, fin: clipFin };
  majClip(); dire('Début du clip à ' + fmtClip(clipDebut) + '. Avance jusqu’à la fin du meilleur moment, puis « Fin du clip ».');
};
document.querySelector('#clip-fin').onclick = () => {
  if (clipDebut === null) { dire('Touche d’abord « Début du clip » au meilleur moment.'); return; }
  clipFin = Math.min(Math.max(video.currentTime, clipDebut + 1), isFinite(video.duration) ? video.duration : Infinity);
  boucleSegment = { debut: clipDebut, fin: clipFin };
  video.currentTime = clipDebut; video.play().catch(() => {});
  document.querySelector('#clip-boucle').setAttribute('aria-pressed', 'true');
  majClip(); dire('Clip gardé : ' + Math.round(clipFin - clipDebut) + ' secondes, il rejoue en boucle.' +
    (clipFin - clipDebut > 30 ? ' L\'export gardera les 30 premières secondes.' : ' « Exporter mon clip » pour le garder en fichier.'));
};
document.querySelector('#clip-boucle').onclick = (e) => {
  if (clipDebut === null || clipFin === null) { dire('Choisis d’abord le début et la fin de ton clip.'); return; }
  const actif = !boucleSegment;
  boucleSegment = actif ? { debut: clipDebut, fin: clipFin } : null;
  e.currentTarget.setAttribute('aria-pressed', String(actif));
  if (actif) { video.currentTime = clipDebut; video.play().catch(() => {}); }
  dire(actif ? 'Ton clip rejoue en boucle.' : 'Boucle du clip arrêtée.');
};
document.querySelector('#clip-tout').onclick = () => {
  clipDebut = clipFin = null; boucleSegment = null; majClip();
  document.querySelector('#clip-boucle').setAttribute('aria-pressed', 'false');
  dire('Toute la vidéo, comme avant.');
};
document.querySelector('#clip-export').onclick = () => {
  if (clipDebut === null) { dire('Choisis d’abord le début de ton clip.'); return; }
  const sourceExport = video.src;
  const lancer = () => {
    if (video.src !== sourceExport) return; // source changée : pas d'export surprise
    document.querySelector('#video-export').click();
  };
  if (Math.abs(video.currentTime - clipDebut) < 0.05) { lancer(); return; }
  video.addEventListener('seeked', lancer, { once: true });
  setTimeout(() => video.removeEventListener('seeked', lancer), 8000);
  video.currentTime = clipDebut;
};
window.__prismeDureeClip = () => {
  if (clipDebut !== null && clipFin !== null)
    return Math.min(30, Math.max(1, Math.round(clipFin - clipDebut)));
  if (clipDebut !== null && isFinite(video.duration))
    return Math.min(30, Math.max(1, Math.round(video.duration - clipDebut)));
  return 6;
};
let exportEnCours = false;
$('#video-export').onclick = (e) => {
  if (exportEnCours) return;
  if (toile.hidden || video.readyState < 2) { dire('Charge d\'abord une vidéo et attends la première image.'); return; }
  if (!window.MediaRecorder || !toile.captureStream) {
    dire("Ton navigateur ne sait pas enregistrer la vidéo. Prends une photo, ou essaie avec Chrome.");
    return;
  }
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) { dire("Aucun format vidéo connu ici. Prends une photo à la place."); return; }
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  const toileExport = document.createElement('canvas');
  const kExport = Math.min(1, 1280 / Math.max(toile.width, toile.height));
  toileExport.width = Math.round(toile.width * kExport);
  toileExport.height = Math.round(toile.height * kExport);
  const peindreExport = () => {
    const x = toileExport.getContext('2d');
    x.drawImage(toile, 0, 0, toileExport.width, toileExport.height);
    if (texteFlottant && !toileTexte.hidden) x.drawImage(toileTexte, 0, 0, toileExport.width, toileExport.height);
    x.font = 'bold ' + Math.max(24, Math.round(toileExport.width * 0.03)) + 'px sans-serif';
    x.textAlign = 'right'; x.shadowColor = '#000'; x.shadowBlur = 10;
    x.fillStyle = '#ffc766';
    x.fillText('PRISME', toileExport.width - 24, toileExport.height - 24);
  };
  peindreExport();
  const minuteurExport = setInterval(peindreExport, 33);
  const flux = toileExport.captureStream(30);
  // Le son : celui de la vidéo si le navigateur le donne, plus la musique générée.
  try {
    const sonVideo = video.captureStream ? video.captureStream() : null;
    sonVideo?.getAudioTracks().forEach((t) => flux.addTrack(t));
  } catch (_) { /* export sans le son d'origine, dit plus bas */ }
  if (musique) musique.dest.stream.getAudioTracks().forEach((t) => flux.addTrack(t));
  const rec = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 5_000_000 });
  const morceaux = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) morceaux.push(ev.data); };
  const bouton = e.currentTarget;
  rec.onerror = () => {
    clearInterval(minuteurExport);
    exportEnCours = false; bouton.disabled = false;
    bouton.textContent = 'Enregistrer (6 s)';
    dire("L'export a échoué sur ce téléphone. Prends une photo de l'image à la place.");
  };
  rec.onstop = async () => {
    clearInterval(minuteurExport);
    exportEnCours = false;
    bouton.disabled = false;
    bouton.textContent = 'Enregistrer (6 s)';
    const blob = new Blob(morceaux, { type });
    const fichier = new File([blob], 'prisme-video.' + ext, { type });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: 'Ma vidéo PRISME' });
        dire('Vidéo transformée partagée (' + ext.toUpperCase() + ').');
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') { dire('Partage annulé, rien n\'a été gardé.'); return; }
      }
    }
    const urlExport = URL.createObjectURL(blob);
    telecharger(urlExport, fichier.name);
    setTimeout(() => URL.revokeObjectURL(urlExport), 4000);
    dire('Vidéo transformée gardée dans tes téléchargements (' + ext.toUpperCase() +
      (ext === 'webm' ? ' : format WebM, se lit sur Android et dans Chrome' : '') + ').');
  };
  exportEnCours = true;
  bouton.disabled = true;
  const vitesseAvant = video.playbackRate;
  const pauseAvant = video.paused;
  video.playbackRate = 1;
  const restaurerVitesse = () => {
    video.playbackRate = vitesseAvant;
    if (pauseAvant) video.pause(); // ta pause manuelle est respectée
  };
  rec.addEventListener('stop', restaurerVitesse, { once: true });
  rec.addEventListener('error', restaurerVitesse, { once: true });
  if (video.paused) video.play().catch(() => {});
  rec.start();
  let reste = window.__prismeDureeClip();
  bouton.textContent = 'J\'exporte… ' + reste;
  dire('J\'exporte ' + reste + ' secondes de ta vidéo transformée. Ne touche à rien.');
  const minuteur = setInterval(() => {
    reste -= 1;
    if (reste <= 0) { clearInterval(minuteur); rec.stop(); }
    else bouton.textContent = 'J\'exporte… ' + reste;
  }, 1000);
};
