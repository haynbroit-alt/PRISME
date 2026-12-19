import {defineConfig} from 'vite';
// Moteur 3D servi par le même site que PRISME (pas de CDN au démarrage :
// un seul endroit à charger, gardé en cache, wifi lent respecté).
// Spark (lieux 3D) reste chargé seulement au premier besoin.
import { readdirSync, writeFileSync } from 'node:fs';
const precache={name:'prisme-precache',closeBundle(){
  const fichiers=[]; const marcher=(d,p='')=>{for(const e of readdirSync(d,{withFileTypes:true})){
    if(e.isDirectory()) marcher(d+'/'+e.name,p+e.name+'/');
    else if(!e.name.endsWith('.map')&&!e.name.includes('lieu3d')&&!['sw.js','_headers','precache.json'].includes(e.name)) fichiers.push('./'+p+e.name);}};
  marcher('dist'); writeFileSync('dist/precache.json',JSON.stringify(fichiers));}};
export default defineConfig({base:'./',plugins:[precache],build:{target:'es2020',rollupOptions:{
  output:{manualChunks(id){ if(id.includes('@sparkjsdev')) return 'lieu3d'; if(id.includes('node_modules/three/build/')||id.includes('controls/OrbitControls')) return 'moteur3d'; }}
}}});
