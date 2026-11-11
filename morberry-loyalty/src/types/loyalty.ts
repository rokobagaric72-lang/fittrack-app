export interface Reward {
  id: string;
  /** e.g. "Deine nächste Bowl geht auf uns!" — configured in the admin area. */
  title: string;
  description: string;
  /** Optional product photo. Falls back to the built-in bowl illustration. */
  imageUrl?: string;
}

export interface WalletPassInfo {
  /** True only when the server can issue a real, signed Apple Wallet pass. */
  available: boolean;
}

export type CardEvent = 'welcome' | 'stamp' | 'unlocked' | 'redeem' | 'void' | 'qr_revoked' | null;

export interface LoyaltyCard {
  cardId: string;
  memberNumber: string;
  stamps: number;
  totalStamps: number;
  round: number;
  rewardStatus: 'collecting' | 'ready';
  reward: Reward;
  rewardsRedeemed: number;
  lastStampAt: string | null;
  lastEvent: CardEvent;
  updatedAt: string;
  walletPass: WalletPassInfo;
}

export interface PublicConfig {
  stampsPerReward: number;
  reward: { title: string; description: string };
  walletEnabled: boolean;
  demoMode: boolean;
  promotion: { name: string; multiplier: number } | null;
}

/** Where the displayed card comes from. */
export type CardSource = 'server' | 'cached' | 'preview';

/* ---------- staff / admin ---------- */
export interface Transaction {
  id: string;
  cardId: string;
  type: 'stamp' | 'redeem' | 'void';
  amount: number;
  round: number;
  at: string;
  actor: string;
  method: 'qr' | 'wallet_qr' | 'manual' | 'welcome' | 'staff' | 'legacy';
  promotionId?: string;
  rewardTitle?: string;
  voidedAt?: string;
  voidedBy?: string;
  refId?: string;
  memberNumber?: string;
  cardExists?: boolean;
}

export interface RewardRecord {
  id: string;
  cardId: string;
  round: number;
  title: string;
  unlockedAt: string;
  redeemedAt: string | null;
  redeemedBy: string | null;
}

export interface WalletStatus {
  enabled: boolean;
  passIssued: boolean;
  lastDownloadedAt: string | null;
  registeredDevices: number;
}

export interface CustomerDetail {
  card: LoyaltyCard;
  createdAt: string;
  qrVersion: number;
  transactions: Transaction[];
  rewards: RewardRecord[];
  wallet: WalletStatus | null;
  scan?: { kind: 'rotating' | 'wallet'; expiresAt: number | null };
}

export interface User {
  username: string;
  role: 'staff' | 'admin';
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface Promotion {
  id?: string;
  name: string;
  multiplier: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
}

export interface Settings {
  stampsPerReward: number;
  welcomeStamps: number;
  reward: { id: string; title: string; description: string; imageUrl: string | null };
  maxStampsPerVisit: number;
  duplicateWindowSeconds: number;
  voidWindowMinutes: number;
  promotions: Promotion[];
}

export interface Stats {
  customers: number;
  activeCustomers30d: number;
  returningCustomers: number;
  stampsIssued: number;
  stampsToday: number;
  rewardsRedeemed: number;
  rewardsOpen: number;
  activePromotion: Promotion | null;
}

export interface AuditEntry {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string | null;
  details?: Record<string, unknown>;
}
