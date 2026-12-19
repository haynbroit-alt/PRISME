import {defineConfig} from 'vite';
// Moteur 3D servi par le même site que PRISME (pas de CDN au démarrage :
// un seul endroit à charger, gardé en cache, wifi lent respecté).
// Spark (lieux 3D) reste chargé seulement au premier besoin.
export default defineConfig({base:'./',build:{target:'esnext',rollupOptions:{
  external:['@sparkjsdev/spark'],
  output:{manualChunks(id){ if(id.includes('node_modules/three/build/')||id.includes('controls/OrbitControls')) return 'moteur3d'; }}
}}});
