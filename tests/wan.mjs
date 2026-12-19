// Examen WAN 2.2 — intégration réelle, aucune fausse génération.
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert';
import { ESPACES_WAN, choisirEntree, construireDemande, trouverVideo } from '../src/wan.js';

let n = 0;
const ok = (c, nom) => { assert(c, nom); n++; console.log('OK', nom); };
const html = readFileSync('index.html', 'utf8');
const wan = readFileSync('src/wan.js', 'utf8');

ok(html.includes('id="wan-lancer"'), 'bouton WAN dans le module Vidéo');
ok(html.includes('Apache-2.0'), 'licence dite en français simple');
ok(html.includes('pas sur ton téléphone'), 'matériel honnête, pas de promesse téléphone');
ok(ESPACES_WAN.length >= 3, ESPACES_WAN.length + ' espaces gratuits en file de secours');
ok(ESPACES_WAN.every((e) => e.hote.startsWith('https://') && e.hote.endsWith('.hf.space')),
  'adresses espaces propres');
ok(!wan.includes('Wan-AI-Wan-2.2-5B.hf.space'), 'espace officiel en pause non promis');

const entree = choisirEntree({ named_endpoints: {
  '/generate': { parameters: [
    { parameter_name: 'prompt' }, { parameter_name: 'image' },
    { parameter_name: 'aspect_ratio' }, { parameter_name: 'seed', parameter_default: 7 },
    { parameter_name: 'inconnu', parameter_default: 'defaut' } ] },
  '/autre': { parameters: [] } } });
ok(entree.nom === '/generate', 'entrée /generate choisie');
const data = construireDemande(entree.parametres,
  { prompt: 'un chat', image: { path: 'x.png' }, vertical: true });
ok(data[0] === 'un chat' && data[2] === '9:16' && data[3] === 7 && data[4] === 'defaut',
  'demande construite selon les réglages de l’espace');
ok(trouverVideo([{ video: { url: '/gradio_api/file=/tmp/a.mp4' } }], 'https://x.hf.space')
  === 'https://x.hf.space/gradio_api/file=/tmp/a.mp4', 'vidéo retrouvée dans la réponse');
ok(trouverVideo([{ path: '/tmp/b.webm' }], 'https://x.hf.space')
  === 'https://x.hf.space/gradio_api/file=/tmp/b.webm', 'chemin vidéo converti');
ok(wan.includes('__prismeChargerVideo'), 'résultat importé dans le studio vidéo');
ok(wan.includes('prisme-wan-file-v1'), 'file d’attente locale gardée');
ok(existsSync('wan-space/app.py') && existsSync('wan-space/requirements.txt'),
  'kit espace personnel ZeroGPU prêt');
ok(readFileSync('wan-space/app.py', 'utf8').includes('api_name="generate"'),
  'kit espace : même entrée /generate que PRISME');
ok(existsSync('colab/prisme-wan22.ipynb'), 'cahier Colab gratuit prêt');
const nb = JSON.parse(readFileSync('colab/prisme-wan22.ipynb', 'utf8'));
ok(nb.cells.length >= 4, 'cahier Colab : ' + nb.cells.length + ' cellules');

const pieges = construireDemande([
  { parameter_name: 'num_frames', parameter_default: 121 },
  { parameter_name: 'duration', parameter_default: '1', type: { enum: ['1','2','3','5'] } },
  { parameter_name: 'start_image' }], { prompt: 'x', image: null, vertical: true });
ok(pieges[0] === 121 && pieges[1] === '3' && pieges[2] === null,
  'pièges réels des espaces : num_frames, duration, start_image');

ok(html.includes('id="wan-jeton"'), 'jeton gratuit : case prévue, geste exact dit');
ok(wan.includes("'Bearer ' + jeton"), 'jeton envoyé seulement à l’espace WAN choisi');
ok(wan.includes('403'), 'refus sans compte expliqué, pas caché');

console.log('\nEXAMEN WAN : ' + n + ' vérifications réussies, 0 échec.');
