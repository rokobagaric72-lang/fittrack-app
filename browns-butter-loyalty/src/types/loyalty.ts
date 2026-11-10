export interface Reward {
  /** Stable identifier of the reward, configured in the backend. */
  id: string;
  /** Short, catchy title — e.g. "Your next treat is on us!" */
  title: string;
  /** What the customer actually receives — e.g. "One signature cookie of your choice". */
  description: string;
  /** Optional product photo. Falls back to the built-in cookie illustration. */
  imageUrl?: string;
}

export interface WalletPassInfo {
  /** True only when a real, signed Apple Wallet pass can be issued by the backend. */
  available: boolean;
  /** URL of the signed .pkpass file (served with application/vnd.apple.pkpass). */
  url?: string;
}

export interface LoyaltyCard {
  cardId: string;
  stamps: number;
  totalStamps: number;
  reward: Reward;
  walletPass: WalletPassInfo;
  updatedAt: string;
}

/** Where the currently displayed card data comes from. */
export type CardSource = 'server' | 'preview';
