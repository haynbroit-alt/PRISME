// Porte 1 : zéro jargon dans l'interface, confidentialité (aucun traceur).
import { readFileSync } from 'node:fs';
const JARGON=['gaussian splatting','point cloud','shader','keyframe','timeline','polygon','relighting','codec','inference','npu','quantization','spherical harmonics'];
const ui=readFileSync('index.html','utf8').toLowerCase();
const bad=JARGON.filter(j=>new RegExp('\\b'+j.replace(/ /g,'\\s+')+'\\b').test(ui));
const TRACEURS=['google-analytics','gtag(','facebook pixel','mixpanel','segment.io'];
bad.push(...TRACEURS.filter(t=>ui.includes(t)).map(t=>'traceur: '+t));
if(bad.length){console.error('Anti-jargon refusé:',bad);process.exit(1);}
console.log('Anti-jargon OK : interface en français simple, aucun traceur.');
