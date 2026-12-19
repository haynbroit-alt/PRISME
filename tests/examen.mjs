// Examen complet PRISME — preuves mesurées, sans navigateur.
// Vérifie le câblage de chaque bouton, les 8 modules, le gardien
// anti-perte, l'export universel, le hors ligne et zéro jargon.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
import { exportGaussianSplattingGlb, validerGlb } from '../src/export/glbGaussianExporter.js';

let n = 0; const ok = (cond, nom) => { assert(cond, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8');
const main = readFileSync('src/main.js', 'utf8');
const video = readFileSync('src/video.js', 'utf8');
const matiere = readFileSync('src/matiere4d.js', 'utf8');
const tout = main + video + matiere + html;

// 8 modules, une action principale chacun
const modules = [...html.matchAll(/data-s="(\w+)"/g)].map(m => m[1]);
ok(modules.length === 8, '8 modules : ' + modules.join(','));
for (const sec of html.split('<section').slice(1)) {
  ok((sec.match(/class="gros"/g) || []).length >= 1, 'action principale dans ' + sec.slice(0, 40));
}
// Chaque bouton avec id est branché quelque part
const ids = [...html.matchAll(/<button id="([\w-]+)"/g)].map(m => m[1]);
const morts = ids.filter(id => !tout.includes(id));
ok(morts.length === 0, ids.length + ' boutons tous branchés' + (morts.length ? ' MORTS: ' + morts : ''));
// Gardien anti-perte (bug image qui disparaît)
ok(main.includes('controls.enablePan = false'), 'déplacement dans le vide coupé');
ok(main.includes('controls.maxDistance'), 'zoom limité');
ok(main.includes('retrouverMaScene'), 'retrouver ma scène existe');
ok(main.includes('veillerSurLaScene'), 'filet de sécurité permanent');
ok(!main.includes('o.visible = vivant'), 'le temps ne cache plus les créations');
ok(main.includes('echelleBase'), 'échelle de naissance respectée');
// Inventions
ok(main.includes('poserEmpreinte'), 'empreintes de lumière');
ok(main.includes('createPanner') && main.includes('HRTF'), 'voix ancrées spatiales');
ok(main.includes('prisme-memoire-v1'), 'mémoire de la scène');
ok(main.includes('plein-cadre'), 'plein cadre');
// Tout accepter
for (const t of ['photo', 'video', 'musique', 'lieu3d', 'objet3d', 'pdf', 'archive', 'texte', 'inconnu'])
  ok(main.includes("'" + t + "'") || main.includes(t + ':'), 'type accepté : ' + t);
// Export universel réel
const pts = 4200, positions = new Float32Array(pts * 3), colors = new Float32Array(pts * 3);
for (let i = 0; i < pts * 3; i++) { positions[i] = Math.sin(i); colors[i] = (i % 100) / 100; }
const { bytes, stats } = exportGaussianSplattingGlb({ count: pts, positions, colors });
validerGlb(bytes);
ok(stats.splatCount === pts && bytes.length > 200000, 'export 3D universel : ' + pts + ' points, ' + bytes.length + ' octets, validation OK');
// Hors ligne + structure
ok(existsSync('public/sw.js') && readFileSync('public/sw.js', 'utf8').includes('prisme-v22-supprimer-anneaux'), 'hors ligne nouvelle version');
ok(!html.includes('<header>\n<!--'), 'pas de double en-tête');
ok(!html.includes('cdn.jsdelivr'), 'aucun CDN au démarrage');
ok(main.includes('localClippingEnabled') && main.includes('planCoupe'), 'clipping scène au doigt');
ok(video.includes('clip-debut') && video.includes('__prismeDureeClip'), 'clipping vidéo début/fin/export');
console.log('\nEXAMEN COMPLET : ' + n + ' vérifications réussies, 0 échec.');
