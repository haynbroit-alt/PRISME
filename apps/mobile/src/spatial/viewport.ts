// ISpatialViewport : interface unique du rendu, repli WebGL2 si WebGPU instable (rapport PRISME §2.2).
export interface ISpatialViewport {
  loadSplat(urlOrFile: string): Promise<{ gaussians: number }>;
  setUniform(name: string, value: number): void; // curseurs bornés 0..1, jamais de WGSL libre
  dispose(): void;
}
// Moteurs réels déclarés (versions vérifiées npm le 2026-12-19) :
// react-native-webgpu 0.28.0 MIT (Dawn : Metal iOS / Vulkan Android)
// @shopify/react-native-skia 2.14.0 MIT (Graphite, zéro-copie avec WebGPU)
// three 0.187.0 MIT (GaussianSplat + SPZLoader, WebGPURenderer)
// @sparkjsdev/spark 2.4.0 MIT (repli WebGL2, 98 %+ appareils)
// gaussian-splat-lite 1.11.1 Apache-2.0 (streaming LOD RAD/SOG/LCC2, SplatEdit SDF)
// Formats : .ply .spz .sog .splat .ksplat aujourd'hui ; .4dgs Apache-2.0 et .glb KHR_gaussian_splatting en pipeline.
export const SPLAT_BUDGET = { midRange: 500_000, flagship: 3_000_000 } as const;
