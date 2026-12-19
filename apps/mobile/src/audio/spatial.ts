// Audio spatial HRTF (rapport §1.4) : PannerNode HRTF, distance inverse, lissage 20 ms anti-zipper.
export function makeSpatialVoice(ctx: AudioContext, x=0, y=0, z=-2): PannerNode {
  const p = ctx.createPanner();
  p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
  p.positionX.setTargetAtTime(x, ctx.currentTime, 0.02);
  p.positionY.setTargetAtTime(y, ctx.currentTime, 0.02);
  p.positionZ.setTargetAtTime(z, ctx.currentTime, 0.02);
  return p;
}
// Tone.js 15.1.22 MIT : synthèse locale. Strudel exclu (AGPL-3.0).
