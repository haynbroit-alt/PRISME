// IA local-first (rapport §1.4) : cascade honnête, aucun appel payant sans crédits.
// 1) iOS : Apple Foundation Models si disponible sur l'appareil (gratuit, hors-ligne).
// 2) Android : Gemini Nano / ML Kit GenAI via AICore si disponible (gratuit, hors-ligne).
// 3) Repli gratuit universel : règles locales ci-dessous (zéro réseau, zéro dépense).
// 4) Cloud (Decart/fal.ai/Daydream) : uniquement si l'utilisateur a des crédits et confirme.
export type AiTier = 'apple-foundation' | 'gemini-nano' | 'local-rules' | 'cloud-credits';
export function pickTier(platform: string, nativeAvailable: boolean): AiTier {
  if (nativeAvailable && platform === 'ios') return 'apple-foundation';
  if (nativeAvailable && platform === 'android') return 'gemini-nano';
  return 'local-rules';
}
const EFFECTS: Record<string,string> = { doré:'nuit-doree', or:'nuit-doree', thermique:'thermal', chaleur:'thermal', grain:'grain', cinéma:'grain', inverse:'invert', noir:'mono', blanc:'mono' };
export function effectFromSpeech(text: string): string {
  const t = text.toLowerCase();
  for (const k of Object.keys(EFFECTS)) if (t.includes(k)) return EFFECTS[k];
  return 'none';
}
