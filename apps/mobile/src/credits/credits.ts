// Crédits anti-déficit (rapport §5.1) : jamais d'illimité cloud, rentable même à 100 % de consommation.
export const PLANS = {
  free:   { priceEur: 0,     credits: 0,   cloud: false },
  pro:    { priceEur: 12.99, credits: 100, cloud: true },
  studio: { priceEur: 29.99, credits: 320, cloud: true },
  topup:  { priceEur: 9.99,  credits: 100, cloud: true },
} as const;
// Coûts plafond par action (rapport) : scan rapide ~0,10 $ ; objet 3D ~0,08 $ ;
// Decart restyle 0,01 $/s ; lucy-2.6 0,02 $/s. 1 crédit = 0,05 $ de coût plafond maximum.
export const ACTION_COST_CREDITS = { scan: 2, object3d: 2, restyleSecond: 1, lucySecond: 2 } as const;
export class CreditWallet {
  constructor(private balance: number) {}
  canAfford(cost: number): boolean { return this.balance >= cost; }
  spend(cost: number): boolean { if (!this.canAfford(cost)) return false; this.balance -= cost; return true; }
  get remaining(): number { return this.balance; }
}
// RevenueCat (react-native-purchases 12.4.0 MIT) : code prêt, clés stores requises avant activation.
// Aucun achat n'est actif tant que les comptes développeur et les produits stores n'existent pas.
