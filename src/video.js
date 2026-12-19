// PRISME — Studio vidéo : transformer une vidéo en dessin animé, en direct,
// dans le téléphone. Aucun envoi, aucune clé, aucun contournement.
// Moteur : WebGL (shader maison) + MediaRecorder, API gratuites du navigateur.

const $ = (s) => document.querySelector(s);
const dire = (t) => { $('#status').textContent = t; };
const EXEMPLE = 'https://upload.wikimedia.org/wikipedia/commons/transcoded/c/c0/Big_Buck_Bunny_4K.webm/Big_Buck_Bunny_4K.webm.480p.vp9.webm';

const video = document.createElement('video');
video.playsInline = true;
video.crossOrigin = 'anonymous';
video.loop = true;
video.preload = 'metadata';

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
uniform vec2 taille;
uniform float effet;
uniform float temps;
uniform float ratio;
float lum(vec3 c){ return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 poster(vec3 c, float n){ return floor(c * n) / (n - 1.0); }
void main(){
  vec2 uv = vec2(v.x, 1.0 - v.y);
  // Cadrage "remplir l'écran" sans déformer
  float ecran = taille.x / taille.y;
  float film = ratio;
  vec2 u = uv;
  if (ecran > film) { u.y = (uv.y - 0.5) * film / ecran + 0.5; }
  else { u.x = (uv.x - 0.5) * ecran / film + 0.5; }
  if (effet > 7.5 && effet < 8.5) { u.x = abs(u.x - 0.5) * 2.0; }        // miroir
  if (effet > 8.5) {                                                      // kaléidoscope
    vec2 c = u - 0.5;
    float a = atan(c.y, c.x);
    float r = length(c);
    a = abs(mod(a, 1.047) - 0.523);
    u = 0.5 + vec2(cos(a), sin(a)) * r;
  }
  if (effet > 6.5 && effet < 7.5) {                                      // pixel
    vec2 grille = vec2(90.0, 160.0);
    u = floor(u * grille) / grille;
  }
  vec3 c = texture2D(img, u).rgb;
  vec2 px = vec2(1.5 / taille.x, 1.5 / taille.y);
  float bord = 0.0;
  if (effet < 2.5) {                                                     // contours
    float gx = lum(texture2D(img, u + vec2(px.x, 0.0)).rgb)
             - lum(texture2D(img, u - vec2(px.x, 0.0)).rgb);
    float gy = lum(texture2D(img, u + vec2(0.0, px.y)).rgb)
             - lum(texture2D(img, u - vec2(0.0, px.y)).rgb);
    bord = clamp(length(vec2(gx, gy)) * 3.2, 0.0, 1.0);
  }
  if (effet < 0.5) {                                                     // normal
  } else if (effet < 1.5) {                                              // dessin animé
    c = poster(c, 6.0);
    c = mix(c, vec3(0.05), smoothstep(0.35, 0.8, bord));
  } else if (effet < 2.5) {                                              // bande dessinée
    c = poster(c, 4.0);
    float trame = step(0.5, fract((v.x + v.y) * 90.0));
    c *= 0.88 + 0.12 * trame;
    c = mix(c, vec3(0.02), smoothstep(0.25, 0.7, bord));
  } else if (effet < 3.5) {                                              // peinture
    vec3 flou = c;
    flou += texture2D(img, u + vec2(px.x * 3.0, 0.0)).rgb;
    flou += texture2D(img, u - vec2(px.x * 3.0, 0.0)).rgb;
    flou += texture2D(img, u + vec2(0.0, px.y * 3.0)).rgb;
    flou += texture2D(img, u - vec2(0.0, px.y * 3.0)).rgb;
    c = poster(flou / 5.0, 8.0) * 1.08;
  } else if (effet < 4.5) {                                              // noir et blanc cinéma
    float g = lum(c);
    g = clamp((g - 0.5) * 1.25 + 0.5, 0.0, 1.0);
    float vignette = 1.0 - 0.45 * pow(length(v - 0.5) * 1.6, 2.0);
    c = vec3(g) * vignette;
  } else if (effet < 5.5) {                                              // nuit dorée
    c = poster(c, 10.0);
    c = vec3(c.r * 1.15, c.g * 0.95, c.b * 0.62);
    c += vec3(0.10, 0.06, 0.0) * (1.0 - lum(c));
  } else if (effet < 6.5) {                                              // thermique
    float g = lum(c);
    c = mix(vec3(0.05, 0.0, 0.35), vec3(0.9, 0.15, 0.05), smoothstep(0.0, 0.55, g));
    c = mix(c, vec3(1.0, 0.85, 0.2), smoothstep(0.55, 1.0, g));
  } else if (effet < 7.5) {                                              // pixel
    c = poster(c, 8.0);
  }
  gl_FragColor = vec4(c, 1.0);
}`;

let programme = null, texture = null, uEffet = null, uTaille = null, uTemps = null, uRatio = null;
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
  return true;
}
const EFFETS = { normal: 0, dessin: 1, bd: 2, peinture: 3, cinema: 4, doree: 5, thermique: 6, pixel: 7, miroir: 8, kaleido: 9 };
let ratioFilm = 16 / 9;

let boucleDessin = false;
function dessiner() {
  if (toile.hidden) { boucleDessin = false; return; }
  requestAnimationFrame(dessiner);
  if (!gl || video.readyState < 2) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // netteté écran
  const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (toile.width !== w || toile.height !== h) { toile.width = w; toile.height = h; gl.viewport(0, 0, w, h); }
  try {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
  } catch (_) {
    toile.hidden = true;
    dire("Ce lien vidéo bloque la transformation (protection du site). Charge le fichier depuis ton téléphone, ça marchera.");
    return;
  }
  gl.uniform1f(uEffet, EFFETS[effet] ?? 1);
  gl.uniform2f(uTaille, w, h);
  gl.uniform1f(uTemps, performance.now() / 1000);
  gl.uniform1f(uRatio, ratioFilm);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (texteFlottant) dessinerTexte();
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

function montrerVideo(nom) {
  if (!initGL()) { dire("Ton téléphone n'a pas pu démarrer l'image vidéo (WebGL)."); return; }
  toile.hidden = false;
  toileTexte.hidden = !texteFlottant;
  document.body.classList.add('mode-video');
  video.play().catch(() => dire('Touche ▶️ Lecture pour démarrer la vidéo.'));
  if (!boucleDessin) { boucleDessin = true; dessiner(); }
  dire(nom + ' — choisis un effet : dessin animé, bande dessinée, peinture…');
}
window.__prismeCacherVideo = () => cacherVideo();
function cacherVideo() {
  if (toile.hidden) return;
  video.pause();
  toile.hidden = true;
  toileTexte.hidden = true;
  document.body.classList.remove('mode-video');
  dire('Retour à la scène 3D.');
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
video.addEventListener('error', () => {
  if (toile.hidden) return;
  dire("Je n'ai pas pu lire cette vidéo. Vérifie le lien ou le fichier, puis réessaie.");
});

function chargerSource(src, nom) {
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
$('#video-exemple').onclick = () =>
  window.__prismeChargerVideo(EXEMPLE, 'Exemple libre : Big Buck Bunny (Blender Foundation, CC-BY), transformé en dessin animé');

window.__prismeLienPlateforme = (u) => lienPlateforme(u);
function lienPlateforme(u) {
  if (/youtube\.com|youtu\.be/i.test(u)) return 'YouTube';
  if (/tiktok\.com/i.test(u)) return 'TikTok';
  if (/instagram\.com|facebook\.com/i.test(u)) return 'Instagram/Facebook';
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

document.querySelectorAll('[data-veffet]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-veffet]').forEach((x) =>
      x.setAttribute('aria-pressed', String(x === b)));
    effet = b.dataset.veffet;
    if (toile.hidden) dire('Effet prêt : ' + b.textContent.trim() + '. Charge une vidéo pour le voir.');
    else dire('Effet : ' + b.textContent.trim() + '.');
  };
});
$('#video-lecture').onclick = (e) => {
  if (video.paused) { video.play(); e.currentTarget.textContent = '⏸️ Pause'; }
  else { video.pause(); e.currentTarget.textContent = '▶️ Lecture'; }
};
$('#video-curseur').oninput = (e) => { video.currentTime = e.target.value / 10; };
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
  dire(texteFlottant ? 'Ton texte flotte sur la vidéo : « ' + texteFlottant + ' ».' : 'Texte enlevé.');
};
$('#video-retour').onclick = cacherVideo;
$('#video-dans-scene').onclick = () => {
  if (!window.__prismeVideoDansScene) { dire("La scène 3D n'est pas prête."); return; }
  window.__prismeVideoDansScene(video);
  cacherVideo();
  dire('Ta vidéo vit maintenant dans la scène 3D, comme un écran de cinéma. Tourne autour !');
};

// Musique générée douce, par-dessus la vidéo (le son d'origine reste).
$('#video-musique').onclick = (e) => {
  if (musique) {
    const m = musique; musique = null;
    m.gain.gain.linearRampToValueAtTime(0, m.ctx.currentTime + 0.5);
    setTimeout(() => m.ctx.close(), 600);
    e.currentTarget.textContent = '🎵 Musique générée';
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
  musique = { ctx, gain, dest };
  e.currentTarget.textContent = '⏸️ Arrêter la musique';
  dire('Musique générée en direct, par-dessus ta vidéo.');
};

function telecharger(url, nom) {
  const a = document.createElement('a');
  a.href = url; a.download = nom;
  document.body.appendChild(a); a.click(); a.remove();
}
function toileComposee() {
  const c = document.createElement('canvas');
  c.width = toile.width; c.height = toile.height;
  const x = c.getContext('2d');
  x.drawImage(toile, 0, 0);
  if (texteFlottant && !toileTexte.hidden) x.drawImage(toileTexte, 0, 0, c.width, c.height);
  x.font = 'bold ' + Math.max(24, Math.round(c.width * 0.03)) + 'px sans-serif';
  x.textAlign = 'right'; x.shadowColor = '#000'; x.shadowBlur = 10;
  x.fillStyle = '#ffc766';
  x.fillText('PRISME', c.width - 24, c.height - 24);
  return c;
}
$('#video-photo').onclick = () => {
  if (toile.hidden) { dire('Charge d\'abord une vidéo.'); return; }
  toileComposee().toBlob((blob) => {
    if (!blob) { dire("La photo a échoué. Réessaie."); return; }
    telecharger(URL.createObjectURL(blob), 'prisme-video-photo.png');
    dire('Photo de ta vidéo transformée, gardée dans tes téléchargements.');
  }, 'image/png');
};

let exportEnCours = false;
$('#video-export').onclick = (e) => {
  if (exportEnCours) return;
  if (toile.hidden) { dire('Charge d\'abord une vidéo.'); return; }
  if (!window.MediaRecorder || !toile.captureStream) {
    dire("Ton navigateur ne sait pas enregistrer la vidéo. Prends une photo, ou essaie avec Chrome.");
    return;
  }
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
  const type = types.find((t) => MediaRecorder.isTypeSupported(t));
  if (!type) { dire("Aucun format vidéo connu ici. Prends une photo à la place."); return; }
  const ext = type.includes('mp4') ? 'mp4' : 'webm';
  const toileExport = document.createElement('canvas');
  toileExport.width = toile.width; toileExport.height = toile.height;
  const peindreExport = () => {
    const x = toileExport.getContext('2d');
    x.drawImage(toile, 0, 0);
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
  const rec = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 6_000_000 });
  const morceaux = [];
  rec.ondataavailable = (ev) => { if (ev.data.size) morceaux.push(ev.data); };
  const bouton = e.currentTarget;
  rec.onstop = async () => {
    clearInterval(minuteurExport);
    exportEnCours = false;
    bouton.disabled = false;
    bouton.textContent = '🎥 Enregistrer ma vidéo transformée (6 s)';
    const blob = new Blob(morceaux, { type });
    const fichier = new File([blob], 'prisme-video.' + ext, { type });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: 'Ma vidéo PRISME' });
        dire('Vidéo transformée partagée (' + ext.toUpperCase() + ').');
        return;
      } catch (_) { /* annulé : téléchargement */ }
    }
    telecharger(URL.createObjectURL(blob), fichier.name);
    dire('Vidéo transformée gardée dans tes téléchargements (' + ext.toUpperCase() +
      (ext === 'webm' ? ' : ton navigateur ne fait pas de vidéo ici, le vidéo se lit partout sur Android' : '') + ').');
  };
  exportEnCours = true;
  bouton.disabled = true;
  if (video.paused) video.play();
  rec.start();
  let reste = 6;
  bouton.textContent = '🔴 J\'exporte… ' + reste;
  dire('J\'exporte 6 secondes de ta vidéo transformée. Ne touche à rien.');
  const minuteur = setInterval(() => {
    reste -= 1;
    if (reste <= 0) { clearInterval(minuteur); rec.stop(); }
    else bouton.textContent = '🔴 J\'exporte… ' + reste;
  }, 1000);
};
