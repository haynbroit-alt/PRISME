// Shaders TSL nodaux en langage naturel (rapport §1.4) : bibliothèque de nœuds validés,
// l'IA assemble, l'utilisateur ajuste 2-3 curseurs bornés. Jamais de WGSL brut libre.
export interface ShaderNode { id: string; label: string; uniforms: { name: string; min: number; max: number; value: number }[] }
export const SHADER_NODES: ShaderNode[] = [
  { id:'grain', label:'Grain cinéma', uniforms:[{name:'intensity',min:0,max:1,value:0.35}] },
  { id:'nuit-doree', label:'Nuit dorée', uniforms:[{name:'warmth',min:0,max:1,value:0.7},{name:'glow',min:0,max:1,value:0.4}] },
  { id:'thermal', label:'Thermique', uniforms:[{name:'mix',min:0,max:1,value:1}] },
  { id:'halftone', label:'Halftone', uniforms:[{name:'scale',min:0,max:1,value:0.5}] },
];
export function clampUniform(n: ShaderNode, name: string, v: number): number {
  const u = n.uniforms.find(x=>x.name===name); if(!u) return 0;
  return Math.min(u.max, Math.max(u.min, v));
}
