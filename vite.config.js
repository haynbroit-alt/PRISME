import {defineConfig} from 'vite';
export default defineConfig({base:'./',build:{target:'esnext',rollupOptions:{external:['three','three/addons/controls/OrbitControls.js','@sparkjsdev/spark']}}});
