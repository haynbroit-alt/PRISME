// Audit licences CI (rapport §2.4) : bloque les dépendances interdites en commercial.
import { readFileSync, existsSync } from 'node:fs';
const FORBIDDEN = ['@strudel/web','strudel','openmvs','nvdiffrast','nvdiffrec','@mediabunny/mp3-encoder'];
let bad = [];
for (const f of ['package.json','apps/mobile/package.json']) {
  if (!existsSync(f)) continue;
  const deps = { ...JSON.parse(readFileSync(f,'utf8')).dependencies };
  for (const d of Object.keys(deps)) if (FORBIDDEN.includes(d)) bad.push(`${f}: ${d}`);
}
if (bad.length) { console.error('Licences interdites:', bad); process.exit(1); }
console.log('Audit licences OK : aucune dépendance AGPL/non-commerciale déclarée.');
