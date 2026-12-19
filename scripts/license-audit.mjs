// Audit licences + anti-jargon (dossier PRISME) : bloque les dépendances interdites
// (Inria non commercial, OpenSplat/Open4DGS/Strudel AGPL, FFmpeg GPL) et le jargon dans l'interface.
import { readFileSync, existsSync } from 'node:fs';
const FORBIDDEN = ['@strudel/web','strudel','openmvs','nvdiffrast','nvdiffrec','@mediabunny/mp3-encoder','opensplat','open4dgs','ffmpeg','libx264','inria'];
let bad = [];
for (const f of ['package.json','apps/mobile/package.json']) {
  if (!existsSync(f)) continue;
  const deps = { ...JSON.parse(readFileSync(f,'utf8')).dependencies };
  for (const d of Object.keys(deps)) if (FORBIDDEN.some(x=>d.toLowerCase().includes(x))) bad.push(`${f}: ${d}`);
}
const JARGON = ['gaussian splatting','point cloud','shader','keyframe','timeline','polygon','relighting','codec','inference','credits','crédits'];
const ui = readFileSync('index.html','utf8').toLowerCase();
for (const j of JARGON) if (ui.includes(j)) bad.push(`index.html jargon: ${j}`);
if (bad.length) { console.error('Audit refusé:', bad); process.exit(1); }
console.log('Audit OK : aucune dépendance interdite, aucun jargon dans l interface.');
