// Cloud plafonné (rapport §1.3) : code prêt à brancher, AUCUNE clé dans le dépôt.
// Chaque appel exige : crédits suffisants + confirmation utilisateur + clé fournie par le serveur (Workers).
export const PROVIDERS = {
  decartRestyle: { model:'lucy-restyle-2', usdPerSecond:0.01 },
  decartLucy:    { model:'lucy-2.6',       usdPerSecond:0.02 },
  falTreillis:   { model:'trellis',        usdPerAsset:0.02 },
  daydreamScope: { transport:'webrtc',       note:'StreamDiffusionV2 + VACE, serveur GPU requis' },
} as const;
export function estimateCredits(usd: number): number { return Math.ceil(usd / 0.05); }
